import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Task, Activity } from '@/lib/models';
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
    const status = searchParams.get('status') || '';
    const assignedTo = searchParams.get('assignedTo') || '';
    const priority = searchParams.get('priority') || '';

    const filter: any = {};

    if (authUser.role !== 'admin') {
      filter.assignedTo = authUser.userId;
    } else if (assignedTo) {
      filter.assignedTo = assignedTo;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;

    const tasks = await Task.find(filter)
      .populate('assignedTo', 'id name email')
      .populate('lead', 'id name')
      .populate('client', 'id name company')
      .sort({ createdAt: -1 })
      .lean();

    return Response.json({ tasks: tasks.map(formatRecord) });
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
    const { title, description, status, priority, dueDate, assignedTo, leadId, clientId } = body;

    if (!title) {
      return Response.json({ error: 'Title is required' }, { status: 400 });
    }

    const assignToId = authUser.role === 'admin' ? (assignedTo || authUser.userId) : authUser.userId;

    const data: any = {
      title,
      description: description || '',
      status: status || 'pending',
      priority: priority || 'medium',
      dueDate: dueDate || null,
      assignedTo: assignToId,
    };
    if (leadId) data.lead = leadId;
    if (clientId) data.client = clientId;

    const task = await Task.create(data);

    const populatedTask = await Task.findById(task._id)
      .populate('assignedTo', 'id name email')
      .populate('lead', 'id name')
      .populate('client', 'id name company')
      .lean();

    await Activity.create({
      type: 'task_created',
      description: `Task "${task.title}" was created`,
      user: authUser.userId,
      task: task._id,
      lead: leadId || null,
      client: clientId || null,
    });

    return Response.json({ task: formatRecord(populatedTask) }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
