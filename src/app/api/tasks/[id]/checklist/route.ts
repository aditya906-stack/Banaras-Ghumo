import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const createChecklistSchema = z.object({
  title: z.string().min(1),
});

// POST /api/tasks/[id]/checklist
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const { title } = createChecklistSchema.parse(body);

    const task = await db.task.findUnique({ where: { id } });
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const item = await db.taskChecklist.create({
      data: {
        title,
        taskId: id,
      },
    });

    return NextResponse.json(
      {
        ...item,
        createdAt: item.createdAt.toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    console.error('Create checklist item error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
