import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Client, Lead, Activity } from '@/lib/models';
import { getAuthUser } from '@/lib/auth';
import { formatRecord } from '@/lib/format';

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const authUser = await getAuthUser(request);
    if (!authUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';

    const filter: any = {};

    if (authUser.role !== 'admin') {
      filter.managedBy = authUser.userId;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
      ];
    }

    const clients = await Client.find(filter)
      .populate('managedBy', 'id name email')
      .sort({ createdAt: -1 })
      .lean();

    // After fetching clients list, get lead counts via aggregation
    const clientIds = clients.map(c => c._id);
    const leadCounts = await Lead.aggregate([
      { $match: { client: { $in: clientIds } } },
      { $group: { _id: '$client', count: { $sum: 1 } } },
    ]);
    const leadCountMap = new Map(leadCounts.map(r => [r._id.toString(), r.count]));
    const clientsWithLeads = clients.map(c => formatRecord({ ...c, leadCount: leadCountMap.get(c._id.toString()) || 0 }));

    return Response.json({ clients: clientsWithLeads });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const authUser = await getAuthUser(request);
    if (!authUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, email, phone, company, address, managedBy } = body;

    if (!name || !email) {
      return Response.json({ error: 'Name and email are required' }, { status: 400 });
    }

    const managerId = authUser.role === 'admin' ? (managedBy || authUser.userId) : authUser.userId;

    const client = await Client.create({
      name,
      email,
      phone: phone || '',
      company: company || '',
      address: address || '',
      managedBy: managerId,
    });

    const populatedClient = await Client.findById(client._id)
      .populate('managedBy', 'id name email')
      .lean();

    await Activity.create({
      type: 'client_created',
      description: `Client "${client.name}" was created`,
      user: authUser.userId,
      client: client._id,
    });

    return Response.json({ client: formatRecord(populatedClient) }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
