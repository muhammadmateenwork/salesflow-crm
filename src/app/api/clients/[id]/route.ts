import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Client, Lead, Interaction, Task, Activity } from '@/lib/models';
import { getAuthUser } from '@/lib/auth';
import { formatRecord } from '@/lib/format';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const authUser = await getAuthUser(request);
    if (!authUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const client = await Client.findById(id)
      .populate('managedBy', 'id name email')
      .lean();

    if (!client) {
      return Response.json({ error: 'Client not found' }, { status: 404 });
    }

    const managedById = client.managedBy && typeof client.managedBy === 'object'
      ? (client.managedBy as any)._id?.toString() || (client.managedBy as any).id
      : client.managedBy?.toString();

    if (authUser.role !== 'admin' && managedById !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Get interactions for this client
    const interactions = await Interaction.find({ client: id })
      .sort({ date: -1 })
      .lean();

    // Get leads for this client
    const leads = await Lead.find({ client: id })
      .populate('assignedTo', 'id name email')
      .populate('client', 'id name company')
      .sort({ createdAt: -1 })
      .lean();

    const clientWithInteractions = { ...client, interactions };

    return Response.json({
      client: formatRecord(clientWithInteractions),
      leads: leads.map((l) => formatRecord(l)),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const authUser = await getAuthUser(request);
    if (!authUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existingClient = await Client.findById(id).lean();
    if (!existingClient) {
      return Response.json({ error: 'Client not found' }, { status: 404 });
    }

    const managedById = existingClient.managedBy?.toString();
    if (authUser.role !== 'admin' && managedById !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const updateData: any = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.company !== undefined) updateData.company = body.company;
    if (body.address !== undefined) updateData.address = body.address;
    if (body.managedBy !== undefined) updateData.managedBy = body.managedBy;

    const client = await Client.findByIdAndUpdate(id, updateData, { new: true })
      .populate('managedBy', 'id name email')
      .lean();

    await Activity.create({
      type: 'client_updated',
      description: `Client "${client!.name}" was updated`,
      user: authUser.userId,
      client: id,
    });

    return Response.json({ client: formatRecord(client) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    const authUser = await getAuthUser(request);
    if (!authUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const client = await Client.findById(id).lean();
    if (!client) {
      return Response.json({ error: 'Client not found' }, { status: 404 });
    }

    // Sales reps can only delete their own clients
    if (authUser.role !== 'admin' && client.managedBy?.toString() !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Client.findByIdAndDelete(id);

    // Clean up orphaned references
    await Lead.updateMany({ client: id }, { $set: { client: null } });
    await Task.updateMany({ client: id }, { $set: { client: null } });
    await Interaction.deleteMany({ client: id });

    await Activity.create({
      type: 'client_deleted',
      description: `Client "${client.name}" was deleted`,
      user: authUser.userId,
    });

    return Response.json({ message: 'Client deleted' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
