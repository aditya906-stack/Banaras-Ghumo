import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const updateGoalSchema = z.object({
  status: z.enum(['ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
  title: z.string().min(1).optional(),
  description: z.string().optional().nullable(),
  timeframe: z.enum(['WEEKLY', 'MONTHLY', 'CUSTOM']).optional(),
  endDate: z.string().optional().nullable(),
});

function serializeGoal(goal: any) {
  return {
    ...goal,
    startDate: goal.startDate.toISOString(),
    endDate: goal.endDate?.toISOString() ?? null,
    createdAt: goal.createdAt.toISOString(),
    updatedAt: goal.updatedAt.toISOString(),
    creator: goal.creator
      ? {
          ...goal.creator,
          createdAt: goal.creator.createdAt.toISOString(),
          updatedAt: goal.creator.updatedAt.toISOString(),
          lastCompletedAt: goal.creator.lastCompletedAt?.toISOString() ?? null,
        }
      : undefined,
    tasks: goal.tasks
      ? goal.tasks.map((t: any) => ({
          ...t,
          deadline: t.deadline?.toISOString() ?? null,
          startedAt: t.startedAt?.toISOString() ?? null,
          completedAt: t.completedAt?.toISOString() ?? null,
          createdAt: t.createdAt.toISOString(),
          updatedAt: t.updatedAt.toISOString(),
          assignee: t.assignee
            ? {
                ...t.assignee,
                createdAt: t.assignee.createdAt.toISOString(),
                updatedAt: t.assignee.updatedAt.toISOString(),
                lastCompletedAt: t.assignee.lastCompletedAt?.toISOString() ?? null,
              }
            : undefined,
          category: t.category ?? undefined,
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
        }))
      : undefined,
  };
}

// GET /api/goals/[id]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const goal = await db.goal.findUnique({
      where: { id },
      include: {
        creator: true,
        tasks: {
          include: {
            assignee: true,
            category: true,
            checklists: true,
            _count: { select: { checklists: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
        _count: { select: { tasks: true } },
      },
    });

    if (!goal) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    // Enrich tasks with completedChecklists count
    const enrichedGoal = {
      ...goal,
      tasks: goal.tasks.map((t) => ({
        ...t,
        completedChecklists: t.checklists.filter((c) => c.isCompleted).length,
      })),
    };

    return NextResponse.json(serializeGoal(enrichedGoal));
  } catch (error) {
    console.error('Get goal error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/goals/[id] - Update goal status
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const data = updateGoalSchema.parse(body);

    const existing = await db.goal.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    const updateData: any = { ...data };
    if (data.endDate !== undefined) {
      updateData.endDate = data.endDate ? new Date(data.endDate) : null;
    }

    const goal = await db.goal.update({
      where: { id },
      data: updateData,
      include: {
        creator: true,
        tasks: {
          include: { assignee: true, category: true },
        },
        _count: { select: { tasks: true } },
      },
    });

    return NextResponse.json(serializeGoal(goal));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    console.error('Update goal error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/goals/[id] - Archive goal
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const existing = await db.goal.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Goal not found' }, { status: 404 });
    }

    const goal = await db.goal.update({
      where: { id },
      data: { status: 'ARCHIVED' },
      include: {
        creator: true,
        _count: { select: { tasks: true } },
      },
    });

    return NextResponse.json(serializeGoal(goal));
  } catch (error) {
    console.error('Archive goal error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
