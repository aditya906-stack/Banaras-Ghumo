import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const updateNoticeSchema = z.object({
  title: z.string().min(1).optional(),
  content: z.string().min(1).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
  isActive: z.boolean().optional(),
});

const creatorSelect = {
  select: {
    id: true,
    name: true,
    email: true,
    role: true,
    avatar: true,
  },
} as const;

function serializeNotice(notice: any) {
  return {
    ...notice,
    createdAt: notice.createdAt.toISOString(),
    updatedAt: notice.updatedAt.toISOString(),
    creator: notice.creator ?? null,
  };
}

// PUT /api/notices/[id] — Update a notice
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const data = updateNoticeSchema.parse(body);

    const existing = await db.notice.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Notice not found' }, { status: 404 });
    }

    const notice = await db.notice.update({
      where: { id },
      data,
      include: { creator: creatorSelect },
    });

    return NextResponse.json(serializeNotice(notice));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Update notice error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/notices/[id] — Delete a notice
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const existing = await db.notice.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Notice not found' }, { status: 404 });
    }

    await db.notice.delete({ where: { id } });

    return NextResponse.json({ message: 'Notice deleted successfully' });
  } catch (error) {
    console.error('Delete notice error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
