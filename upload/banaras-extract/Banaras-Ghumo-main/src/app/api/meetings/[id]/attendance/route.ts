import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const updateAttendanceSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  status: z.enum(['pending', 'in', 'out']),
  individualConclusion: z.string().optional(),
});

// PUT /api/meetings/[id]/attendance — Update attendee attendance
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const { userId, status, individualConclusion } = updateAttendanceSchema.parse(body);

    const attendee = await db.meetingAttendee.findUnique({
      where: { meetingId_userId: { meetingId: id, userId } },
    });

    if (!attendee) {
      return NextResponse.json(
        { error: 'Attendee not found for this meeting' },
        { status: 404 }
      );
    }

    // Build update data: if status is 'out' and individualConclusion is provided, save it
    const updateData: {
      status: string;
      individualConclusion?: string | null;
    } = { status };

    if (status === 'out' && individualConclusion !== undefined) {
      updateData.individualConclusion = individualConclusion;
    }

    const updated = await db.meetingAttendee.update({
      where: { meetingId_userId: { meetingId: id, userId } },
      data: updateData,
    });

    // Check if ALL attendees for this meeting have status 'out'
    if (status === 'out') {
      const allAttendees = await db.meetingAttendee.findMany({
        where: { meetingId: id },
        select: { status: true },
      });

      const allOut = allAttendees.length > 0 && allAttendees.every((a) => a.status === 'out');
      if (allOut) {
        await db.meeting.update({
          where: { id },
          data: { status: 'completed' },
        });
      }
    }

    return NextResponse.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      );
    }
    console.error('Update attendance error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
