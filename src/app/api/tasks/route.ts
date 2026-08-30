import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const createTaskSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional().nullable(),
  priority: z.enum(['URGENT', 'HIGH', 'MEDIUM', 'LOW']),
  weightage: z.number().int().min(1).default(1),
  deadline: z.string().optional().nullable(),
  goalId: z.string().min(1),
  assigneeId: z.string().min(1),
  categoryId: z.string().optional().nullable(),
  createdById: z.string().min(1),
  isRecurring: z.boolean().optional().default(false),
  recurringInterval: z.enum(['DAILY', 'WEEKLY', 'MONTHLY']).optional().nullable(),
});

function serializeTask(t: any) {
  return {
    ...t,
    deadline: t.deadline?.toISOString() ?? null,
    startedAt: t.startedAt?.toISOString() ?? null,
    completedAt: t.completedAt?.toISOString() ?? null,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    goal: t.goal
      ? {
          ...t.goal,
          startDate: t.goal.startDate.toISOString(),
          endDate: t.goal.endDate?.toISOString() ?? null,
          createdAt: t.goal.createdAt.toISOString(),
          updatedAt: t.goal.updatedAt.toISOString(),
        }
      : undefined,
    assignee: t.assignee
      ? {
          ...t.assignee,
          createdAt: t.assignee.createdAt.toISOString(),
          updatedAt: t.assignee.updatedAt.toISOString(),
          lastCompletedAt: t.assignee.lastCompletedAt?.toISOString() ?? null,
        }
      : undefined,
    creator: t.creator
      ? {
          ...t.creator,
          createdAt: t.creator.createdAt.toISOString(),
          updatedAt: t.creator.updatedAt.toISOString(),
          lastCompletedAt: t.creator.lastCompletedAt?.toISOString() ?? null,
        }
      : undefined,
    category: t.category ?? undefined,
  };
}

// GET /api/tasks?goalId=X&assigneeId=X&status=X&priority=X&categoryId=X&search=X
export async function GET(request: NextRequest) {
  try {
    await ensureDb();
    const { searchParams } = new URL(request.url);
    const goalId = searchParams.get('goalId');
    const assigneeId = searchParams.get('assigneeId');
    const status = searchParams.get('status');
    const priority = searchParams.get('priority');
    const categoryId = searchParams.get('categoryId');
    const search = searchParams.get('search');

    const where: any = {};

    if (goalId) where.goalId = goalId;
    if (assigneeId) where.assigneeId = assigneeId;
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (categoryId) where.categoryId = categoryId;
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const tasks = await db.task.findMany({
      where,
      include: {
        assignee: true,
        creator: true,
        category: true,
        _count: { select: { checklists: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get completedChecklists count for each task
    const tasksWithCompletedCounts = await Promise.all(
      tasks.map(async (t) => {
        const completedCount = await db.taskChecklist.count({
          where: { taskId: t.id, isCompleted: true },
        });
        return { ...t, completedChecklists: completedCount };
      })
    );

    return NextResponse.json(tasksWithCompletedCounts.map(serializeTask));
  } catch (error) {
    console.error('Get tasks error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/tasks - Create task
export async function POST(request: NextRequest) {
  try {
    await ensureDb();
    const body = await request.json();
    const { title, description, priority, weightage, deadline, goalId, assigneeId, categoryId, createdById, isRecurring, recurringInterval } =
      createTaskSchema.parse(body);

    const task = await db.task.create({
      data: {
        title,
        description: description ?? null,
        priority,
        weightage,
        deadline: deadline ? new Date(deadline) : null,
        goalId,
        assigneeId,
        categoryId: categoryId ?? null,
        createdById,
        isRecurring: isRecurring ?? false,
        recurringInterval: isRecurring ? (recurringInterval ?? null) : null,
      },
      include: {
        assignee: true,
        creator: true,
        category: true,
        goal: true,
      },
    });

    // Log activity: TASK_CREATED
    await db.activityLog.create({
      data: {
        action: 'TASK_CREATED',
        description: `Created task: ${title}`,
        userId: createdById,
        goalId,
        taskId: task.id,
      },
    });

    // Log activity: TASK_ASSIGNED
    await db.activityLog.create({
      data: {
        action: 'TASK_ASSIGNED',
        description: `Assigned task "${title}" to ${task.assignee.name}`,
        userId: createdById,
        goalId,
        taskId: task.id,
      },
    });

    // Create notification for assignee
    await db.notification.create({
      data: {
        message: `You have been assigned a new task: ${title}`,
        ntype: 'TASK_ASSIGNED',
        userId: assigneeId,
        taskId: task.id,
      },
    });

    return NextResponse.json(serializeTask(task), { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    console.error('Create task error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
