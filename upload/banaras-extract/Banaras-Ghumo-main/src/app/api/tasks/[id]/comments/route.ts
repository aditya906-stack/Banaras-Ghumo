import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const createCommentSchema = z.object({
  content: z.string().min(1),
  userId: z.string().min(1),
});

// GET /api/tasks/[id]/comments
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const comments = await db.comment.findMany({
      where: { taskId: id },
      include: { user: true },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json(
      comments.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
        user: {
          ...c.user,
          createdAt: c.user.createdAt.toISOString(),
          updatedAt: c.user.updatedAt.toISOString(),
          lastCompletedAt: c.user.lastCompletedAt?.toISOString() ?? null,
        },
      }))
    );
  } catch (error) {
    console.error('Get comments error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/tasks/[id]/comments
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const { content, userId } = createCommentSchema.parse(body);

    const task = await db.task.findUnique({ where: { id } });
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const comment = await db.comment.create({
      data: {
        content,
        taskId: id,
        userId,
      },
      include: { user: true },
    });

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'COMMENT_ADDED',
        description: `Commented on task: ${task.title}`,
        userId,
        goalId: task.goalId,
        taskId: id,
      },
    });

    return NextResponse.json(
      {
        ...comment,
        createdAt: comment.createdAt.toISOString(),
        user: {
          ...comment.user,
          createdAt: comment.user.createdAt.toISOString(),
          updatedAt: comment.user.updatedAt.toISOString(),
          lastCompletedAt: comment.user.lastCompletedAt?.toISOString() ?? null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    console.error('Create comment error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
