import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const updateTaskSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  priority: z.enum(['URGENT', 'HIGH', 'MEDIUM', 'LOW']).optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']).optional(),
  weightage: z.number().int().min(1).optional(),
  deadline: z.string().optional().nullable(),
  assigneeId: z.string().min(1).optional(),
  categoryId: z.string().optional().nullable(),
  isRecurring: z.boolean().optional(),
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
    comments: t.comments?.map((c: any) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
      user: c.user
        ? {
            ...c.user,
            createdAt: c.user.createdAt.toISOString(),
            updatedAt: c.user.updatedAt.toISOString(),
            lastCompletedAt: c.user.lastCompletedAt?.toISOString() ?? null,
          }
        : undefined,
    })),
    attachments: t.attachments?.map((a: any) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
      user: a.user
        ? {
            ...a.user,
            createdAt: a.user.createdAt.toISOString(),
            updatedAt: a.user.updatedAt.toISOString(),
            lastCompletedAt: a.user.lastCompletedAt?.toISOString() ?? null,
          }
        : undefined,
    })),
    checklists: t.checklists?.map((c: any) => ({
      ...c,
      createdAt: c.createdAt.toISOString(),
    })),
    _count: t._count
      ? {
          ...t._count,
          completedChecklists: t.completedChecklists ?? 0,
        }
      : undefined,
  };
}

// GET /api/tasks/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const task = await db.task.findUnique({
      where: { id },
      include: {
        comments: {
          include: { user: true },
          orderBy: { createdAt: 'asc' },
        },
        attachments: {
          include: { user: true },
          orderBy: { createdAt: 'desc' },
        },
        checklists: {
          orderBy: { createdAt: 'asc' },
        },
        assignee: true,
        creator: true,
        category: true,
        goal: true,
        _count: { select: { checklists: true } },
      },
    });

    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const completedChecklists = await db.taskChecklist.count({
      where: { taskId: id, isCompleted: true },
    });

    return NextResponse.json(serializeTask({ ...task, completedChecklists }));
  } catch (error) {
    console.error('Get task error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/tasks/[id] - Update task
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const data = updateTaskSchema.parse(body);

    const existing = await db.task.findUnique({
      where: { id },
      include: { goal: true },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const updateData: any = { ...data };

    // Handle deadline conversion
    if (data.deadline !== undefined) {
      updateData.deadline = data.deadline ? new Date(data.deadline) : null;
    }

    // Handle status transitions
    if (data.status === 'IN_PROGRESS' && existing.status !== 'IN_PROGRESS') {
      updateData.startedAt = new Date();

      await db.activityLog.create({
        data: {
          action: 'TASK_STARTED',
          description: `Started task: ${existing.title}`,
          userId: existing.assigneeId,
          goalId: existing.goalId,
          taskId: id,
        },
      });
    }

    if (data.status === 'COMPLETED' && existing.status !== 'COMPLETED') {
      updateData.completedAt = new Date();

      // Log activity
      await db.activityLog.create({
        data: {
          action: 'TASK_COMPLETED',
          description: `Completed task: ${existing.title}`,
          userId: existing.assigneeId,
          goalId: existing.goalId,
          taskId: id,
        },
      });

      // Notify manager
      const manager = await db.user.findFirst({ where: { role: 'MANAGER' } });
      if (manager) {
        await db.notification.create({
          data: {
            message: `Task completed: ${existing.title}`,
            ntype: 'TASK_COMPLETED',
            userId: manager.id,
            taskId: id,
          },
        });
      }

      // Update user streak
      const user = await db.user.findUnique({ where: { id: existing.assigneeId } });
      if (user) {
        const now = new Date();
        const yesterday = new Date(now);
        yesterday.setDate(yesterday.getDate() - 1);

        // Check if lastCompletedAt is within the same 24hr window as yesterday
        const isYesterday =
          user.lastCompletedAt &&
          user.lastCompletedAt >= new Date(yesterday.setHours(0, 0, 0, 0)) &&
          user.lastCompletedAt < new Date(now.setHours(0, 0, 0, 0));

        if (isYesterday) {
          await db.user.update({
            where: { id: existing.assigneeId },
            data: { streak: { increment: 1 }, lastCompletedAt: new Date() },
          });
        } else {
          await db.user.update({
            where: { id: existing.assigneeId },
            data: { streak: 1, lastCompletedAt: new Date() },
          });
        }
      }
    }

    // Handle reassignment
    if (data.assigneeId && data.assigneeId !== existing.assigneeId) {
      const newAssignee = await db.user.findUnique({ where: { id: data.assigneeId } });

      await db.activityLog.create({
        data: {
          action: 'TASK_REASSIGNED',
          description: `Reassigned task "${existing.title}" to ${newAssignee?.name ?? 'Unknown'}`,
          userId: existing.assigneeId,
          goalId: existing.goalId,
          taskId: id,
        },
      });

      // Notify new assignee
      await db.notification.create({
        data: {
          message: `Task reassigned to you: ${existing.title}`,
          ntype: 'TASK_REASSIGNED',
          userId: data.assigneeId,
          taskId: id,
        },
      });
    }

    const task = await db.task.update({
      where: { id },
      data: updateData,
      include: {
        assignee: true,
        creator: true,
        category: true,
        goal: true,
      },
    });

    return NextResponse.json(serializeTask(task));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    console.error('Update task error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/tasks/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const task = await db.task.findUnique({ where: { id } });
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    await db.task.delete({ where: { id } });

    return NextResponse.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
