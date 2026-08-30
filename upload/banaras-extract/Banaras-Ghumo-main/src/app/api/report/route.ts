import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';

// GET /api/report?goalId=X&period=week|month
export async function GET(request: NextRequest) {
  try {
    await ensureDb();
    const { searchParams } = new URL(request.url);
    const goalId = searchParams.get('goalId');
    const period = searchParams.get('period') || 'week';

    // Calculate date range
    const now = new Date();
    const periodStart = new Date();
    if (period === 'week') {
      periodStart.setDate(now.getDate() - 7);
    } else {
      periodStart.setMonth(now.getMonth() - 1);
    }

    // Goal stats
    const goalWhere: any = { status: { not: 'ARCHIVED' } };
    if (goalId) goalWhere.id = goalId;

    const totalGoals = await db.goal.count({ where: goalWhere });
    const completedGoals = await db.goal.count({
      where: { ...goalWhere, status: 'COMPLETED' },
    });

    // Task stats
    const taskWhere: any = {};
    if (goalId) taskWhere.goalId = goalId;

    const allTasks = await db.task.findMany({
      where: taskWhere,
      include: { assignee: true, category: true, goal: true },
    });

    const totalTasks = allTasks.length;
    const completedTasks = allTasks.filter((t) => t.status === 'COMPLETED');
    const periodCompleted = completedTasks.filter(
      (t) => t.completedAt && t.completedAt >= periodStart
    );

    // Avg completion time (in hours)
    let avgTimePerTask = 0;
    const tasksWithTimes = completedTasks.filter(
      (t) => t.startedAt && t.completedAt
    );
    if (tasksWithTimes.length > 0) {
      const totalTime = tasksWithTimes.reduce((sum, t) => {
        return sum + (t.completedAt!.getTime() - t.startedAt!.getTime());
      }, 0);
      avgTimePerTask = Math.round(totalTime / tasksWithTimes.length / (1000 * 60 * 60) * 10) / 10;
    }

    // Per-member progress
    const users = await db.user.findMany({
      orderBy: { name: 'asc' },
    });

    const members = users.map((user) => {
      const assigned = allTasks.filter((t) => t.assigneeId === user.id);
      const memberCompleted = assigned.filter((t) => t.status === 'COMPLETED');
      const inProgress = assigned.filter((t) => t.status === 'IN_PROGRESS');
      const pending = assigned.filter((t) => t.status === 'TODO');
      const points = memberCompleted.reduce((sum, t) => sum + t.weightage * 10, 0);

      return {
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        avatar: user.avatar,
        streak: user.streak,
        assigned: assigned.length,
        completed: memberCompleted.length,
        pending: pending.length,
        inProgress: inProgress.length,
        completionRate: assigned.length
          ? Math.round((memberCompleted.length / assigned.length) * 100)
          : 0,
        points,
      };
    });

    // Goals with task counts
    const goals = goalId
      ? await db.goal.findMany({
          where: { id: goalId },
          include: {
            creator: true,
            _count: { select: { tasks: true } },
          },
        })
      : await db.goal.findMany({
          where: { status: { not: 'ARCHIVED' } },
          include: {
            creator: true,
            _count: { select: { tasks: true } },
          },
          orderBy: { createdAt: 'desc' },
        });

    const serializedGoals = goals.map((g) => ({
      ...g,
      startDate: g.startDate.toISOString(),
      endDate: g.endDate?.toISOString() ?? null,
      createdAt: g.createdAt.toISOString(),
      updatedAt: g.updatedAt.toISOString(),
      creator: {
        ...g.creator,
        createdAt: g.creator.createdAt.toISOString(),
        updatedAt: g.creator.updatedAt.toISOString(),
        lastCompletedAt: g.creator.lastCompletedAt?.toISOString() ?? null,
      },
    }));

    const report = {
      totalGoals,
      completedGoals,
      goalCompletionRate: totalGoals
        ? Math.round((completedGoals / totalGoals) * 100)
        : 0,
      totalTasks,
      completedTasks: completedTasks.length,
      taskCompletionRate: totalTasks
        ? Math.round((completedTasks.length / totalTasks) * 100)
        : 0,
      avgTimePerTask,
      periodCompleted: periodCompleted.length,
      members,
      goals: serializedGoals,
    };

    return NextResponse.json(report);
  } catch (error) {
    console.error('Get report error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
