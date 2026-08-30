import { NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';

// GET /api/templates
export async function GET() {
  try {
    await ensureDb();
    const templates = await db.goalTemplate.findMany({
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json(
      templates.map((t) => ({
        ...t,
        tasks: JSON.parse(t.tasksJson),
        createdAt: t.createdAt.toISOString(),
      }))
    );
  } catch (error) {
    console.error('Get templates error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
