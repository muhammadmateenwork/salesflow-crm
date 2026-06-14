import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { User } from '@/lib/models';
import { getAuthUser, hashPassword } from '@/lib/auth';
import { formatRecord } from '@/lib/format';

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const authUser = await getAuthUser(request);
    if (!authUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Admins see full user data, sales reps see minimal data (name, id, role only)
    // This is needed for assignment dropdowns in leads/clients/tasks pages
    const isAdmin = authUser.role === 'admin';
    const projection = isAdmin ? '-password' : '_id name role';

    const users = await User.find({})
      .select(projection)
      .sort({ createdAt: -1 })
      .lean();

    return Response.json({ users: users.map(formatRecord) });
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
    if (authUser.role !== 'admin') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const { name, email, password, role } = body;

    if (!name || !email || !password) {
      return Response.json({ error: 'Name, email, and password are required' }, { status: 400 });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return Response.json({ error: 'Email already exists' }, { status: 409 });
    }

    const hashedPassword = await hashPassword(password);
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role: role || 'sales',
    });

    const { password: _, ...userObj } = user.toObject();
    return Response.json({ user: formatRecord(userObj) }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
