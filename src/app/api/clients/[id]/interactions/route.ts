import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Client, Interaction, Activity } from '@/lib/models';
import { getAuthUser } from '@/lib/auth';
import { formatRecord } from '@/lib/format';

export async function POST(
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
    const body = await request.json();
    const { type, note } = body;

    if (!type || !note) {
      return Response.json({ error: 'Type and note are required' }, { status: 400 });
    }

    const client = await Client.findById(id).lean();
    if (!client) {
      return Response.json({ error: 'Client not found' }, { status: 404 });
    }

    const managedById = client.managedBy?.toString();
    if (authUser.role !== 'admin' && managedById !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Interaction.create({
      type,
      note,
      client: id,
      date: new Date(),
    });

    await Activity.create({
      type: 'interaction_added',
      description: `Interaction "${type}" added to client "${client.name}"`,
      user: authUser.userId,
      client: id,
    });

    // Get updated client with populated relations and interactions
    const populatedClient = await Client.findById(id)
      .populate('managedBy', 'id name email')
      .lean();

    const interactions = await Interaction.find({ client: id })
      .sort({ date: -1 })
      .lean();

    const clientWithInteractions = { ...populatedClient, interactions };

    return Response.json({ client: formatRecord(clientWithInteractions) });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
