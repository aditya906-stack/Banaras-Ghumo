import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const toggleSchema = z.object({
  isCompleted: z.boolean(),
});

// PUT /api/checklist/[id] - Toggle checklist item
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const { isCompleted } = toggleSchema.parse(body);

    const existing = await db.taskChecklist.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Checklist item not found' }, { status: 404 });
    }

    const item = await db.taskChecklist.update({
      where: { id },
      data: { isCompleted },
    });

    return NextResponse.json({
      ...item,
      createdAt: item.createdAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    console.error('Update checklist error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/checklist/[id]
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const existing = await db.taskChecklist.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Checklist item not found' }, { status: 404 });
    }

    await db.taskChecklist.delete({ where: { id } });

    return NextResponse.json({ message: 'Checklist item deleted' });
  } catch (error) {
    console.error('Delete checklist error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
