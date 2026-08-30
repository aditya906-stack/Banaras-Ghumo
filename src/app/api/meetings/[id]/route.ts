import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const updateMeetingSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  date: z.string().min(1).optional(),
  time: z.string().min(1).optional(),
  location: z.string().optional(),
  agenda: z.string().optional(),
  status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']).optional(),
  attendeeIds: z.array(z.string()).optional(),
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

// GET /api/meetings/[id] — Get a single meeting
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const meeting = await db.meeting.findUnique({
      where: { id },
      include: meetingInclude,
    });

    if (!meeting) {
      return NextResponse.json({ error: 'Meeting not found' }, { status: 404 });
    }

    return NextResponse.json(serializeMeeting(meeting));
  } catch (error) {
    console.error('Get meeting error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// PUT /api/meetings/[id] — Update a meeting
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const data = updateMeetingSchema.parse(body);
    const { attendeeIds, ...meetingFields } = data;

    const existing = await db.meeting.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Meeting not found' }, { status: 404 });
    }

    // Sync attendees if attendeeIds is provided
    if (attendeeIds !== undefined) {
      const currentAttendees = await db.meetingAttendee.findMany({
        where: { meetingId: id },
        select: { userId: true },
      });

      const currentIds = new Set(currentAttendees.map((a) => a.userId));
      const newIds = new Set(attendeeIds);

      // Remove attendees not in the new list
      const toRemove = currentAttendees.filter((a) => !newIds.has(a.userId));
      if (toRemove.length > 0) {
        await db.meetingAttendee.deleteMany({
          where: {
            meetingId: id,
            userId: { in: toRemove.map((a) => a.userId) },
          },
        });
      }

      // Add new attendees not in the current list
      const toAdd = attendeeIds.filter((uid) => !currentIds.has(uid));
      if (toAdd.length > 0) {
        await db.meetingAttendee.createMany({
          data: toAdd.map((userId) => ({
            meetingId: id,
            userId,
            status: 'pending',
          })),
        });
      }
    }

    const meeting = await db.meeting.update({
      where: { id },
      data: meetingFields,
      include: meetingInclude,
    });

    return NextResponse.json(serializeMeeting(meeting));
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Update meeting error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// DELETE /api/meetings/[id] — Delete a meeting
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const existing = await db.meeting.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Meeting not found' }, { status: 404 });
    }

    await db.meeting.delete({ where: { id } });

    return NextResponse.json({ message: 'Meeting deleted successfully' });
  } catch (error) {
    console.error('Delete meeting error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
