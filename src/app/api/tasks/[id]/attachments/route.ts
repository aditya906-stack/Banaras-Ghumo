import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { z } from 'zod';

const createAttachmentSchema = z.object({
  fileName: z.string().min(1),
  fileData: z.string().min(1),
  fileType: z.string().optional().default('image'),
  uploadedBy: z.string().min(1),
});

// GET /api/tasks/[id]/attachments
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;

    const attachments = await db.attachment.findMany({
      where: { taskId: id },
      include: { user: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(
      attachments.map((a) => ({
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
    console.error('Get attachments error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

// POST /api/tasks/[id]/attachments
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const { fileName, fileData, fileType, uploadedBy } = createAttachmentSchema.parse(body);

    const task = await db.task.findUnique({ where: { id } });
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    const attachment = await db.attachment.create({
      data: {
        fileName,
        fileData,
        fileType,
        taskId: id,
        uploadedBy,
      },
      include: { user: true },
    });

    // Log activity
    await db.activityLog.create({
      data: {
        action: 'ATTACHMENT_UPLOADED',
        description: `Uploaded attachment "${fileName}" to task: ${task.title}`,
        userId: uploadedBy,
        goalId: task.goalId,
        taskId: id,
      },
    });

    return NextResponse.json(
      {
        ...attachment,
        createdAt: attachment.createdAt.toISOString(),
        user: {
          ...attachment.user,
          createdAt: attachment.user.createdAt.toISOString(),
          updatedAt: attachment.user.updatedAt.toISOString(),
          lastCompletedAt: attachment.user.lastCompletedAt?.toISOString() ?? null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid input', details: error.errors }, { status: 400 });
    }
    console.error('Create attachment error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
