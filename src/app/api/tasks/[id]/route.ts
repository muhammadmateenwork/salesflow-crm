import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Task, Activity } from '@/lib/models';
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
    const task = await Task.findById(id)
      .populate('assignedTo', 'id name email')
      .populate('lead', 'id name')
      .populate('client', 'id name company')
      .lean();

    if (!task) {
      return Response.json({ error: 'Task not found' }, { status: 404 });
    }

    const assignedToId = task.assignedTo && typeof task.assignedTo === 'object'
      ? (task.assignedTo as any)._id?.toString() || (task.assignedTo as any).id
      : task.assignedTo?.toString();

    if (authUser.role !== 'admin' && assignedToId !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    return Response.json({ task: formatRecord(task) });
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
    const existingTask = await Task.findById(id).lean();
    if (!existingTask) {
      return Response.json({ error: 'Task not found' }, { status: 404 });
    }

    const existingAssignedTo = existingTask.assignedTo?.toString();
    if (authUser.role !== 'admin' && existingAssignedTo !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const oldStatus = existingTask.status;

    const updateData: any = {};
    if (body.title !== undefined) updateData.title = body.title;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.status !== undefined) updateData.status = body.status;
    if (body.priority !== undefined) updateData.priority = body.priority;
    if (body.dueDate !== undefined) updateData.dueDate = body.dueDate ? new Date(body.dueDate) : null;
    if (body.assignedTo !== undefined) updateData.assignedTo = body.assignedTo;
    if (body.leadId !== undefined) updateData.lead = body.leadId || null;
    if (body.clientId !== undefined) updateData.client = body.clientId || null;

    const task = await Task.findByIdAndUpdate(id, updateData, { new: true })
      .populate('assignedTo', 'id name email')
      .populate('lead', 'id name')
      .populate('client', 'id name company')
      .lean();

    if (body.status && body.status !== oldStatus) {
      await Activity.create({
        type: 'task_status_changed',
        description: `Task "${task!.title}" status changed from ${oldStatus} to ${body.status}`,
        user: authUser.userId,
        task: id,
      });
    } else {
      await Activity.create({
        type: 'task_updated',
        description: `Task "${task!.title}" was updated`,
        user: authUser.userId,
        task: id,
      });
    }

    return Response.json({ task: formatRecord(task) });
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
    const task = await Task.findById(id).lean();
    if (!task) {
      return Response.json({ error: 'Task not found' }, { status: 404 });
    }

    // Sales reps can only delete their own tasks
    if (authUser.role !== 'admin' && task.assignedTo?.toString() !== authUser.userId) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    await Task.findByIdAndDelete(id);

    // Clean up orphaned references
    await Activity.updateMany({ task: id }, { $set: { task: null } });

    await Activity.create({
      type: 'task_deleted',
      description: `Task "${task.title}" was deleted`,
      user: authUser.userId,
    });

    return Response.json({ message: 'Task deleted' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
