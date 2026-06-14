import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import { Lead, Client, Task } from '@/lib/models';
import { getAuthUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const authUser = await getAuthUser(request);
    if (!authUser) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const isAdmin = authUser.role === 'admin';

    // MongoDB aggregation does NOT auto-cast strings like Mongoose find/countDocuments,
    // so we must convert to ObjectId explicitly for aggregation $match stages.
    const userObjectId = new mongoose.Types.ObjectId(authUser.userId);
    const leadFilter = isAdmin ? {} : { assignedTo: userObjectId };
    const clientFilter = isAdmin ? {} : { managedBy: userObjectId };
    const taskFilter = isAdmin ? {} : { assignedTo: userObjectId };

    // Use aggregation for lead status breakdown (more efficient than .find().lean())
    const [leadAgg, clientCounts, pendingTaskCounts] = await Promise.all([
      Lead.aggregate([
        { $match: leadFilter },
        { $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          totalCount: [{ $count: 'total' }],
        }},
      ]),
      Client.countDocuments(clientFilter),
      Task.countDocuments({ status: { $in: ['pending', 'in_progress'] }, ...taskFilter }),
    ]);

    const leadsByStatus: Record<string, number> = {};
    for (const row of leadAgg[0].byStatus) {
      leadsByStatus[row._id] = row.count;
    }
    const totalLeads = leadAgg[0].totalCount[0]?.total || 0;

    return Response.json({
      leads: totalLeads,
      clients: clientCounts,
      pendingTasks: pendingTaskCounts,
      leadsByStatus,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
