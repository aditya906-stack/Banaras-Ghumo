import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const createMeetingSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  date: z.string().min(1, 'Date is required'),
  time: z.string().min(1, 'Time is required'),
  description: z.string().optional(),
  location: z.string().optional(),
  agenda: z.string().optional(),
  status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']).optional(),
  attendeeIds: z.array(z.string()).optional(),
  createdBy: z.string().optional(),
});

const userSelect = {
  select: {
    id: true,
    name: true,
    email: true,
    role: true,
    avatar: true,
  },
} as const;

const meetingInclude = {
  attendees: {
    include: { user: userSelect },
  },
  conclusion: true,
  creator: userSelect,
} as const;

function serializeMeeting(meeting: any) {
  return {
    ...meeting,
    createdAt: meeting.createdAt.toISOString(),
    updatedAt: meeting.updatedAt.toISOString(),
    attendees: meeting.attendees.map((a: any) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
      updatedAt: a.updatedAt.toISOString(),
    })),
    conclusion: meeting.conclusion
      ? {
          ...meeting.conclusion,
          createdAt: meeting.conclusion.createdAt.toISOString(),
          updatedAt: meeting.conclusion.updatedAt.toISOString(),
        }
      : null,
  };
}

// GET /api/meetings — List all meetings
export async function GET() {
  try {
    await ensureDb();
    const meetings = await db.meeting.findMany({
      include: meetingInclude,
      orderBy: [{ date: 'desc' }, { time: 'desc' }],
    });

    return NextResponse.json(meetings.map(serializeMeeting));
  } catch (error) {
    console.error('Get meetings error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/meetings — Create a new meeting
export async function POST(request: NextRequest) {
  try {
    await ensureDb();
    const body = await request.json();
    const { title, date, time, description, location, agenda, status, attendeeIds, createdBy } =
      createMeetingSchema.parse(body);

    const meeting = await db.meeting.create({
      data: {
        title,
        date,
        time,
        description,
        location,
        agenda,
        status,
        createdBy,
        attendees: attendeeIds?.length
          ? {
              create: attendeeIds.map((userId) => ({
                userId,
                status: 'pending',
              })),
            }
          : undefined,
      },
      include: meetingInclude,
    });

    return NextResponse.json(serializeMeeting(meeting), { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Create meeting error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
