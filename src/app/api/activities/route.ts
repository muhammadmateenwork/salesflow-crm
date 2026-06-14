import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Activity } from '@/lib/models';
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
    const limit = parseInt(searchParams.get('limit') || '20');
    const offset = parseInt(searchParams.get('offset') || '0');
    const type = searchParams.get('type') || '';
    const userId = searchParams.get('userId') || '';

    const filter: any = {};

    if (authUser.role !== 'admin') {
      filter.user = authUser.userId;
    } else if (userId) {
      filter.user = userId;
    }

    if (type) {
      filter.type = type;
    }

    const [activities, total] = await Promise.all([
      Activity.find(filter)
        .populate('user', 'id name')
        .populate('lead', 'id name')
        .populate('client', 'id name')
        .populate('task', 'id title')
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit)
        .lean(),
      Activity.countDocuments(filter),
    ]);

    return Response.json({
      activities: activities.map(formatRecord),
      total,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
