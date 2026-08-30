import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';

// GET /api/activity?goalId=X&limit=50
export async function GET(request: NextRequest) {
  try {
    await ensureDb();
    const { searchParams } = new URL(request.url);
    const goalId = searchParams.get('goalId');
    const limit = parseInt(searchParams.get('limit') || '50', 10);

    const where: any = {};
    if (goalId) where.goalId = goalId;

    const activities = await db.activityLog.findMany({
      where,
      include: { user: true },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    return NextResponse.json(
      activities.map((a) => ({
        ...a,
        createdAt: a.createdAt.toISOString(),
        user: {
          ...a.user,
          createdAt: a.user.createdAt.toISOString(),
          updatedAt: a.user.updatedAt.toISOString(),
          lastCompletedAt: a.user.lastCompletedAt?.toISOString() ?? null,
        },
      }))
    );
  } catch (error) {
    console.error('Get activity error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
