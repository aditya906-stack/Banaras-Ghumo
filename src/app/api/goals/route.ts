import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const createGoalSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional().nullable(),
  timeframe: z.enum(['WEEKLY', 'MONTHLY', 'CUSTOM']),
  endDate: z.string().optional().nullable(),
  createdById: z.string().min(1),
  goalTemplateId: z.string().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
  categoryId: z.string().optional().nullable(),
});

// GET /api/goals?userId=X
export async function GET(request: NextRequest) {
  try {
    await ensureDb();
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    let goals;

    if (userId) {
      const user = await db.user.findUnique({ where: { id: userId } });

      if (user?.role !== 'MANAGER' && user?.role !== 'OPERATIONS_LEAD') {
        // Non-manager: only goals where user has tasks
        goals = await db.goal.findMany({
          where: {
            status: { not: 'ARCHIVED' },
            tasks: { some: { assigneeId: userId } },
          },
          include: {
            creator: true,
            tasks: {
              include: {
                assignee: true,
                category: true,
              },
            },
            _count: { select: { tasks: true } },
          },
          orderBy: { createdAt: 'desc' },
        });
      } else {
        goals = await db.goal.findMany({
          where: { status: { not: 'ARCHIVED' } },
          include: {
            creator: true,
            tasks: {
              include: {
                assignee: true,
                category: true,
              },
            },
            _count: { select: { tasks: true } },
          },
          orderBy: { createdAt: 'desc' },
        });
      }
    } else {
      goals = await db.goal.findMany({
        where: { status: { not: 'ARCHIVED' } },
        include: {
          creator: true,
          tasks: {
            include: {
              assignee: true,
              category: true,
            },
          },
          _count: { select: { tasks: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    }

    const serialized = goals.map((g) => ({
      ...g,
      startDate: g.startDate.toISOString(),
      endDate: g.endDate?.toISOString() ?? null,
      createdAt: g.createdAt.toISOString(),
      updatedAt: g.updatedAt.toISOString(),
      creator: g.creator
        ? {
            ...g.creator,
            createdAt: g.creator.createdAt.toISOString(),
            updatedAt: g.creator.updatedAt.toISOString(),
            lastCompletedAt: g.creator.lastCompletedAt?.toISOString() ?? null,
          }
        : undefined,
      tasks: g.tasks.map((t) => ({
        ...t,
        deadline: t.deadline?.toISOString() ?? null,
        startedAt: t.startedAt?.toISOString() ?? null,
        completedAt: t.completedAt?.toISOString() ?? null,
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
        goal: undefined,
        assignee: t.assignee
          ? {
              ...t.assignee,
              createdAt: t.assignee.createdAt.toISOString(),
              updatedAt: t.assignee.updatedAt.toISOString(),
              lastCompletedAt: t.assignee.lastCompletedAt?.toISOString() ?? null,
            }
          : undefined,
        category: t.category ?? undefined,
      })),
    }));

    return NextResponse.json(serialized);
  } catch (error) {
    console.error('Get goals error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/goals - Create goal
export async function POST(request: NextRequest) {
  try {
    await ensureDb();
    const body = await request.json();
    const { title, description, timeframe, endDate, createdById, goalTemplateId, assigneeId, categoryId } =
      createGoalSchema.parse(body);

    const goal = await db.goal.create({
      data: {
        title,
        description: description ?? null,
        timeframe,
        endDate: endDate ? new Date(endDate) : null,
        createdById,
      },
      include: {
        creator: true,
        _count: { select: { tasks: true } },
      },
    });

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'GOAL_CREATED',
        description: `Created goal: ${title}`,
        userId: createdById,
        goalId: goal.id,
      },
    });

    // Auto-generate tasks from template
    if (goalTemplateId && goalTemplateId !== '_none') {
      const template = await db.goalTemplate.findUnique({
        where: { id: goalTemplateId },
      });

      if (template) {
        const tasks = JSON.parse(template.tasksJson) as Array<{
          title: string;
          priority: string;
          category: string;
          weightage: number;
        }>;

        const effectiveAssigneeId = assigneeId || createdById;

        for (const task of tasks) {
          let catId: string | null = categoryId ?? null;
          if (!catId && task.category) {
            const cat = await db.category.findFirst({
              where: { name: task.category },
            });
            if (cat) catId = cat.id;
          }

          await db.task.create({
            data: {
              title: task.title,
              priority: task.priority,
              weightage: task.weightage,
              goalId: goal.id,
              assigneeId: effectiveAssigneeId,
              createdById,
              categoryId: catId,
            },
          });
        }

        // Re-fetch goal with tasks
        const goalWithTasks = await db.goal.findUnique({
          where: { id: goal.id },
          include: {
            creator: true,
            tasks: {
              include: { assignee: true, category: true },
            },
            _count: { select: { tasks: true } },
          },
        });

        if (goalWithTasks) {
          return NextResponse.json({
            ...goalWithTasks,
            startDate: goalWithTasks.startDate.toISOString(),
            endDate: goalWithTasks.endDate?.toISOString() ?? null,
            createdAt: goalWithTasks.createdAt.toISOString(),
            updatedAt: goalWithTasks.updatedAt.toISOString(),
            creator: {
              ...goalWithTasks.creator,
              createdAt: goalWithTasks.creator.createdAt.toISOString(),
              updatedAt: goalWithTasks.creator.updatedAt.toISOString(),
              lastCompletedAt: goalWithTasks.creator.lastCompletedAt?.toISOString() ?? null,
            },
            tasks: goalWithTasks.tasks.map((t) => ({
              ...t,
              deadline: t.deadline?.toISOString() ?? null,
              startedAt: t.startedAt?.toISOString() ?? null,
              completedAt: t.completedAt?.toISOString() ?? null,
              createdAt: t.createdAt.toISOString(),
              updatedAt: t.updatedAt.toISOString(),
            })),
          });
        }
      }
    }

    return NextResponse.json({
      ...goal,
      startDate: goal.startDate.toISOString(),
      endDate: goal.endDate?.toISOString() ?? null,
      createdAt: goal.createdAt.toISOString(),
      updatedAt: goal.updatedAt.toISOString(),
      creator: {
        ...goal.creator,
        createdAt: goal.creator.createdAt.toISOString(),
        updatedAt: goal.creator.updatedAt.toISOString(),
        lastCompletedAt: goal.creator.lastCompletedAt?.toISOString() ?? null,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    console.error('Create goal error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
