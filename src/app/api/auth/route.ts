import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

function serializeUser(u: any) {
  const { password: _, ...rest } = u;
  return {
    ...rest,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
    lastCompletedAt: u.lastCompletedAt?.toISOString() ?? null,
  };
}

// POST /api/auth - Login with password
export async function POST(request: NextRequest) {
  try {
    await ensureDb();
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    const user = await db.user.findUnique({ where: { email } });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (user.password && user.password !== password) {
      return NextResponse.json({ error: 'Wrong password' }, { status: 401 });
    }

    return NextResponse.json(serializeUser(user));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 });
    }
    console.error('Login error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// GET /api/auth - List all users (NO password exposed)
export async function GET() {
  try {
    await ensureDb();
    const users = await db.user.findMany({ orderBy: { createdAt: 'asc' } });
    return NextResponse.json(users.map(serializeUser));
  } catch (error) {
    console.error('List users error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
