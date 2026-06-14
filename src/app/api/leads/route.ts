import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Lead, Activity } from '@/lib/models';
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
    const status = searchParams.get('status') || '';
    const assignedTo = searchParams.get('assignedTo') || '';

    const filter: any = {};

    if (authUser.role !== 'admin') {
      filter.assignedTo = authUser.userId;
    } else if (assignedTo) {
      filter.assignedTo = assignedTo;
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } },
      ];
    }

    const leads = await Lead.find(filter)
      .populate('assignedTo', 'id name email')
      .populate('client', 'id name company')
      .sort({ createdAt: -1 })
      .lean();

    return Response.json({ leads: leads.map(formatRecord) });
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
    const { name, email, phone, company, status, value, source, notes, assignedTo, clientId } = body;

    if (!name || !email) {
      return Response.json({ error: 'Name and email are required' }, { status: 400 });
    }

    const assignToId = authUser.role === 'admin' ? (assignedTo || authUser.userId) : authUser.userId;

    const lead = await Lead.create({
      name,
      email,
      phone: phone || '',
      company: company || '',
      status: status || 'new',
      value: value || 0,
      source: source || '',
      notes: notes || '',
      assignedTo: assignToId,
      client: clientId || null,
    });

    const populatedLead = await Lead.findById(lead._id)
      .populate('assignedTo', 'id name email')
      .populate('client', 'id name company')
      .lean();

    await Activity.create({
      type: 'lead_created',
      description: `Lead "${lead.name}" was created`,
      user: authUser.userId,
      lead: lead._id,
    });

    return Response.json({ lead: formatRecord(populatedLead) }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
