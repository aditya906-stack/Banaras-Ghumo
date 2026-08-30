import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const createNoticeSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  content: z.string().min(1, 'Content is required'),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),
  createdBy: z.string().min(1, 'Creator ID is required'),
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

// GET /api/notices — List all active notices
export async function GET() {
  try {
    await ensureDb();
    const notices = await db.notice.findMany({
      where: { isActive: true },
      include: { creator: creatorSelect },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(notices.map(serializeNotice));
  } catch (error) {
    console.error('Get notices error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/notices — Create a new notice
export async function POST(request: NextRequest) {
  try {
    await ensureDb();
    const body = await request.json();
    const { title, content, priority, createdBy } = createNoticeSchema.parse(body);

    const notice = await db.notice.create({
      data: { title, content, priority, createdBy },
      include: { creator: creatorSelect },
    });

    return NextResponse.json(serializeNotice(notice), { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Create notice error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
