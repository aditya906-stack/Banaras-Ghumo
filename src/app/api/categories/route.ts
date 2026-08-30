import { NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';

// GET /api/categories
export async function GET() {
  try {
    await ensureDb();
    const categories = await db.category.findMany({
      orderBy: { name: 'asc' },
    });

    return NextResponse.json(categories);
  } catch (error) {
    console.error('Get categories error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
