import { NextRequest } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Task, Lead, Activity, NotificationRead } from '@/lib/models';
import { getAuthUser } from '@/lib/auth';
import { NOTIFICATION_LIMIT_PER_CATEGORY, NOTIFICATION_MAX_COUNT, NOTIFICATION_LEAD_WINDOW_MS, NOTIFICATION_LEAD_LIMIT } from '@/lib/config/app';
import { NOTIFICATIONS, TERMS } from '@/lib/config/labels';

interface NotificationItem {
  id: string;
  type: 'task_due' | 'lead_assigned' | 'activity';
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
}

async function buildNotifications(isAdmin: boolean, userId: string): Promise<NotificationItem[]> {
  const userFilter = isAdmin ? {} : { assignedTo: userId };
  const now = new Date();
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  // Run all 4 queries in parallel
  const [overdueTasks, upcomingTasks, recentLeads, recentActivities] = await Promise.all([
    // 1. Overdue tasks
    Task.find({
      status: { $ne: 'completed' },
      dueDate: { $lt: now },
      ...userFilter,
    })
      .populate('assignedTo', 'id name')
      .sort({ dueDate: 1 })
      .limit(NOTIFICATION_LIMIT_PER_CATEGORY)
      .lean(),

    // 2. Tasks due within 24 hours
    Task.find({
      status: { $ne: 'completed' },
      dueDate: { $gte: now, $lte: tomorrow },
      ...userFilter,
    })
      .sort({ dueDate: 1 })
      .limit(NOTIFICATION_LIMIT_PER_CATEGORY)
      .lean(),

    // 3. Recent leads assigned to this user (within last 3 days)
    !isAdmin
      ? Lead.find({
          assignedTo: userId,
          createdAt: { $gte: new Date(Date.now() - NOTIFICATION_LEAD_WINDOW_MS) },
        })
          .sort({ createdAt: -1 })
          .limit(NOTIFICATION_LEAD_LIMIT)
          .lean()
      : Promise.resolve([]),

    // 4. Recent activities involving this user
    Activity.find({
      ...(!isAdmin ? { user: userId } : {}),
      createdAt: { $gte: oneDayAgo },
    })
      .populate('user', 'id name')
      .sort({ createdAt: -1 })
      .limit(NOTIFICATION_LIMIT_PER_CATEGORY)
      .lean(),
  ]);

  const notifications: NotificationItem[] = [];

  // Build overdue task notifications
  for (const task of overdueTasks) {
    notifications.push({
      id: `overdue-${task._id}`,
      type: 'task_due',
      title: NOTIFICATIONS.overdueTask,
      description: `"${task.title}" was due ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'N/A'}`,
      timestamp: task.dueDate ? new Date(task.dueDate).toISOString() : now.toISOString(),
      read: false,
    });
  }

  // Build upcoming task notifications
  for (const task of upcomingTasks) {
    notifications.push({
      id: `upcoming-${task._id}`,
      type: 'task_due',
      title: NOTIFICATIONS.taskDeadlineApproaching,
      description: `"${task.title}" is due soon`,
      timestamp: task.dueDate ? new Date(task.dueDate).toISOString() : now.toISOString(),
      read: false,
    });
  }

  // Build lead assignment notifications
  for (const lead of recentLeads) {
    notifications.push({
      id: `lead-${lead._id}`,
      type: 'lead_assigned',
      title: NOTIFICATIONS.newLeadAssigned,
      description: `"${lead.name}" from ${lead.company || TERMS.unknown} was assigned to you`,
      timestamp: lead.createdAt ? new Date(lead.createdAt).toISOString() : now.toISOString(),
      read: false,
    });
  }

  // Build activity notifications
  for (const activity of recentActivities) {
    notifications.push({
      id: `activity-${activity._id}`,
      type: 'activity',
      title: NOTIFICATIONS.recentActivity,
      description: activity.description,
      timestamp: activity.createdAt ? new Date(activity.createdAt).toISOString() : now.toISOString(),
      read: false,
    });
  }

  // Sort by timestamp (most recent first)
  notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return notifications.slice(0, NOTIFICATION_MAX_COUNT);
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();

    const authUser = await getAuthUser(request);
    if (!authUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isAdmin = authUser.role === 'admin';
    const userId = authUser.userId;

    // Build notifications and check read status in parallel
    const [notifications, readRecords] = await Promise.all([
      buildNotifications(isAdmin, userId),
      // Pre-fetch read records (will be filtered after we know the IDs)
      Promise.resolve(null as unknown), // placeholder, will query after
    ]);

    // Now check which notifications the user has already read
    const notificationIds = notifications.map(n => n.id);
    const actualReadRecords = notificationIds.length > 0
      ? await NotificationRead.find({
          userId,
          notificationId: { $in: notificationIds },
        }).lean()
      : [];

    const readIds = new Set(actualReadRecords.map((r: { notificationId: string }) => r.notificationId));
    notifications.forEach(n => {
      if (readIds.has(n.id)) {
        n.read = true;
      }
    });

    const unreadCount = notifications.filter(n => !n.read).length;

    return Response.json({
      notifications,
      unreadCount,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await connectDB();
    const authUser = await getAuthUser(request);
    if (!authUser) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const userId = authUser.userId;
    const isAdmin = authUser.role === 'admin';

    let idsToMark: string[] = [];

    if (body.markAll) {
      // Mark all current notifications as read — compute them first
      const allNotifications = await buildNotifications(isAdmin, userId);
      idsToMark = allNotifications.map(n => n.id);
    } else if (body.notificationIds && Array.isArray(body.notificationIds)) {
      idsToMark = body.notificationIds;
    }

    if (idsToMark.length > 0) {
      const ops = idsToMark.map(nid => ({
        updateOne: {
          filter: { userId, notificationId: nid },
          update: { $set: { userId, notificationId: nid, readAt: new Date() } },
          upsert: true,
        }
      }));
      await NotificationRead.bulkWrite(ops);
    }

    return Response.json({ success: true, marked: idsToMark.length });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Server error';
    return Response.json({ error: message }, { status: 500 });
  }
}
