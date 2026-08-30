import { NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { DEFAULT_CATEGORIES, GOAL_TEMPLATES_DATA } from '@/lib/types';

// POST /api/seed - Seed database with initial data
export async function POST() {
  try {
    await ensureDb();
    // Delete ALL existing data (clean slate) - order matters for foreign keys
    await db.meetingConclusion.deleteMany({});
    await db.meetingAttendee.deleteMany({});
    await db.meeting.deleteMany({});
    await db.notice.deleteMany({});
    await db.notification.deleteMany({});
    await db.activityLog.deleteMany({});
    await db.attachment.deleteMany({});
    await db.comment.deleteMany({});
    await db.taskChecklist.deleteMany({});
    await db.task.deleteMany({});
    await db.goal.deleteMany({});
    await db.user.deleteMany({});
    await db.category.deleteMany({});
    await db.goalTemplate.deleteMany({});

    // Create users with passwords
    const ankit = await db.user.create({
      data: {
        name: 'Ankit Pandey',
        email: 'ankit@banarasghumo.com',
        role: 'MANAGER',
        avatar: '',
        password: 'ankit@bg01',
        streak: 0,
      },
    });

    const aditya = await db.user.create({
      data: {
        name: 'Aditya Singh',
        email: 'aditya@banarasghumo.com',
        role: 'OPERATIONS_LEAD',
        avatar: '',
        password: 'aditya@bg02',
        streak: 0,
      },
    });

    const yash = await db.user.create({
      data: {
        name: 'Yash Sharma',
        email: 'yash@banarasghumo.com',
        role: 'DEVELOPER',
        avatar: '',
        password: 'yash@bg03',
        streak: 0,
      },
    });

    // Seed categories
    for (const cat of DEFAULT_CATEGORIES) {
      await db.category.create({ data: { name: cat.name, color: cat.color } });
    }

    // Seed goal templates
    for (const tmpl of GOAL_TEMPLATES_DATA) {
      await db.goalTemplate.create({
        data: { name: tmpl.name, description: tmpl.description, tasksJson: JSON.stringify(tmpl.tasks) },
      });
    }

    return NextResponse.json({
      message: 'Database seeded successfully',
      users: [ankit, aditya, yash].map((u) => ({
        ...u,
        createdAt: u.createdAt.toISOString(),
        updatedAt: u.updatedAt.toISOString(),
        lastCompletedAt: u.lastCompletedAt?.toISOString() ?? null,
      })),
    });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ error: 'Failed to seed database' }, { status: 500 });
  }
}
