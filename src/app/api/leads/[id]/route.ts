import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Lead, Task, Activity } from '@/lib/models';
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
    const lead = await Lead.findById(id)
      .populate('assignedTo', 'id name email')
      .populate('client', 'id name company')
      .lean();

    if (!lead) {
      return Response.json({ error: 'Lead not found' }, { status: 404 });
    }

    const assignedToId = lead.assignedTo && typeof lead.assignedTo === 'object'
      ? (lead.assignedTo as any)._id?.toString() || (lead.assignedTo as any).id
      : lead.assignedTo?.toString();

    if (authUser.role !== 'admin' && assignedToId !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    return Response.json({ lead: formatRecord(lead) });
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
    const existingLead = await Lead.findById(id).lean();
    if (!existingLead) {
      return Response.json({ error: 'Lead not found' }, { status: 404 });
    }

    const existingAssignedTo = existingLead.assignedTo?.toString();
    if (authUser.role !== 'admin' && existingAssignedTo !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const oldStatus = existingLead.status;

    const updateData: any = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.email !== undefined) updateData.email = body.email;
    if (body.phone !== undefined) updateData.phone = body.phone;
    if (body.company !== undefined) updateData.company = body.company;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.value !== undefined) updateData.value = body.value;
    if (body.source !== undefined) updateData.source = body.source;
    if (body.notes !== undefined) updateData.notes = body.notes;
    if (body.assignedTo !== undefined) updateData.assignedTo = body.assignedTo;
    if (body.clientId !== undefined) updateData.client = body.clientId || null;

    const lead = await Lead.findByIdAndUpdate(id, updateData, { new: true })
      .populate('assignedTo', 'id name email')
      .populate('client', 'id name company')
      .lean();

    if (body.status && body.status !== oldStatus) {
      await Activity.create({
        type: 'lead_status_changed',
        description: `Lead "${lead!.name}" status changed from ${oldStatus} to ${body.status}`,
        user: authUser.userId,
        lead: id,
      });
    } else {
      await Activity.create({
        type: 'lead_updated',
        description: `Lead "${lead!.name}" was updated`,
        user: authUser.userId,
        lead: id,
      });
    }

    return Response.json({ lead: formatRecord(lead) });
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
    const lead = await Lead.findById(id).lean();
    if (!lead) {
      return Response.json({ error: 'Lead not found' }, { status: 404 });
    }

    // Sales reps can only delete their own leads
    if (authUser.role !== 'admin' && lead.assignedTo?.toString() !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Lead.findByIdAndDelete(id);

    // Clean up orphaned references
    await Task.updateMany({ lead: id }, { $set: { lead: null } });
    await Activity.updateMany({ lead: id }, { $set: { lead: null } });

    await Activity.create({
      type: 'lead_deleted',
      description: `Lead "${lead.name}" was deleted`,
      user: authUser.userId,
    });

    return Response.json({ message: 'Lead deleted' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
