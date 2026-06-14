import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { User, Lead, Client, Task } from '@/lib/models';
import { getAuthUser, hashPassword } from '@/lib/auth';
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

    if (authUser.role !== 'admin' && authUser.userId !== id) {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const user = await User.findById(id)
      .select('-password')
      .lean();

    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    return Response.json({ user: formatRecord(user) });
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
    if (authUser.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();

    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.email !== undefined) updateData.email = body.email.toLowerCase();
    if (body.role !== undefined) updateData.role = body.role;
    if (body.password !== undefined && body.password.trim() !== '') updateData.password = await hashPassword(body.password);

    const user = await User.findByIdAndUpdate(id, updateData, { new: true })
      .select('-password')
      .lean();

    return Response.json({ user: formatRecord(user) });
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
    if (authUser.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const { id } = await params;
    const user = await User.findById(id).lean();
    if (!user) {
      return Response.json({ error: 'User not found' }, { status: 404 });
    }

    await User.findByIdAndDelete(id);

    // Clean up orphaned references
    await Lead.updateMany({ assignedTo: id }, { $set: { assignedTo: null } });
    await Task.updateMany({ assignedTo: id }, { $set: { assignedTo: null } });
    await Client.updateMany({ managedBy: id }, { $set: { managedBy: null } });

    return Response.json({ message: 'User deleted' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
