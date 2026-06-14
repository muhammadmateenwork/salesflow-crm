import { NextRequest } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import { Lead, Client, Task, Activity, User } from '@/lib/models';
import { getAuthUser } from '@/lib/auth';
import { LEAD_STATUS_KEYS } from '@/lib/config/leadStatuses';
import { TASK_STATUS_KEYS } from '@/lib/config/taskStatuses';
import { DASHBOARD } from '@/lib/config/labels';

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const authUser = await getAuthUser(request);
    if (!authUser) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const isAdmin = authUser.role === 'admin';
    // Convert string userId to ObjectId for aggregation $match
    // MongoDB aggregation does NOT auto-cast strings like Mongoose find/countDocuments
    const userObjectId = new mongoose.Types.ObjectId(authUser.userId);
    const leadFilter = isAdmin ? {} : { assignedTo: userObjectId };
    const clientFilter = isAdmin ? {} : { managedBy: userObjectId };
    const taskFilter = isAdmin ? {} : { assignedTo: userObjectId };
    const activityFilter = isAdmin ? {} : { user: userObjectId };

    const now = new Date();

    // ─── Use 4 efficient parallel queries ──────────────────────────────────
    // Each aggregation replaces many individual countDocuments calls

    const [leadAgg, clientAgg, taskAgg, recentActs] = await Promise.all([
      // Lead: status breakdown + won value + counts in ONE aggregation
      Lead.aggregate([
        { $match: leadFilter },
        { $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          wonValue: [{ $match: { status: 'won' } }, { $group: { _id: null, total: { $sum: '$value' } } }],
          totalCount: [{ $count: 'total' }],
        }},
      ]),

      // Client: total count only
      Client.countDocuments(clientFilter),

      // Task: status breakdown + overdue + pending counts
      Task.aggregate([
        { $match: taskFilter },
        { $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          overdue: [{ $match: { status: { $ne: 'completed' }, dueDate: { $lt: now, $ne: null } } }, { $count: 'total' }],
          pending: [{ $match: { status: { $in: ['pending', 'in_progress'] } } }, { $count: 'total' }],
        }},
      ]),

      // Recent activities (lean, no populate)
      Activity.find(activityFilter)
        .sort({ createdAt: -1 })
        .limit(10)
        .lean()
        .then(acts => acts.map(a => ({
          _id: String(a._id), id: String(a._id),
          type: a.type, description: a.description,
          createdAt: a.createdAt, updatedAt: a.updatedAt,
          user: { _id: a.user ? String(a.user) : '', name: '' },
          userId: a.user ? String(a.user) : null,
          leadId: a.lead ? String(a.lead) : null,
          clientId: a.client ? String(a.client) : null,
          taskId: a.task ? String(a.task) : null,
        })))
        .catch(() => []),
    ]);

    // ─── Batch-resolve user names for activities ─────────────────────────
    try {
      const uniqueUserIds = [...new Set(recentActs.map(a => a.userId).filter(Boolean))] as string[];
      if (uniqueUserIds.length > 0) {
        const userObjectIds = uniqueUserIds.map(id => new mongoose.Types.ObjectId(id));
        const users = await User.find({ _id: { $in: userObjectIds } })
          .select('name')
          .lean();
        const nameMap = new Map<string, string>();
        for (const u of users) {
          nameMap.set(String(u._id), u.name);
        }
        for (const act of recentActs) {
          if (act.userId && nameMap.has(act.userId)) {
            act.user.name = nameMap.get(act.userId)!;
          }
        }
      }
    } catch {
      // Non-critical — names will remain empty and the frontend will fall back
    }

    // ─── Process lead results ─────────────────────────────────────────────
    const leadFacet = leadAgg[0];
    const statusBreakdown: Record<string, number> = {};
    for (const s of LEAD_STATUS_KEYS) statusBreakdown[s] = 0;
    for (const row of leadFacet.byStatus) { if (row._id) statusBreakdown[row._id] = row.count; }
    const totalLeads = leadFacet.totalCount[0]?.total || 0;
    const totalWonValue = leadFacet.wonValue[0]?.total || 0;
    const activeDeals = (statusBreakdown['qualified'] || 0) + (statusBreakdown['proposal_sent'] || 0);

    // ─── Process task results ─────────────────────────────────────────────
    const taskFacet = taskAgg[0];
    const taskStatusBreakdown: Record<string, number> = {};
    for (const s of TASK_STATUS_KEYS) taskStatusBreakdown[s] = 0;
    for (const row of taskFacet.byStatus) { if (row._id) taskStatusBreakdown[row._id] = row.count; }
    const overdueTasks = taskFacet.overdue[0]?.total || 0;
    const pendingTasks = taskFacet.pending[0]?.total || 0;
    const totalClients = typeof clientAgg === 'number' ? clientAgg : 0;

    // ─── Activity type breakdown (single lightweight aggregation) ─────────
    let activityTypeBreakdown: Record<string, number> = {};
    try {
      const actAgg = await Activity.aggregate([
        { $match: activityFilter },
        { $group: { _id: '$type', count: { $sum: 1 } } },
      ]);
      activityTypeBreakdown = {};
      for (const row of actAgg) { activityTypeBreakdown[row._id || 'unknown'] = row.count; }
    } catch { activityTypeBreakdown = {}; }

    return Response.json({
      totalLeads, leadsByStatus: statusBreakdown, totalClients, activeDeals,
      pendingTasks, totalWonValue, recentActivities: recentActs,
      trends: {
        revenue: { value: 0, label: DASHBOARD.vsLastMonth, current: totalWonValue },
        leads: { value: 0, label: DASHBOARD.vsLastMonth, current: totalLeads },
        clients: { value: 0, label: DASHBOARD.vsLastMonth, current: totalClients },
        tasks: { value: overdueTasks, label: DASHBOARD.overdue, current: overdueTasks },
      },
      activityTypeBreakdown, taskStatusBreakdown,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    console.error('[DASHBOARD ERROR]', message);
    return Response.json({ error: message }, { status: 500 });
  }
}
