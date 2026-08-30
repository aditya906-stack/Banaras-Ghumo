import { NextRequest, NextResponse } from 'next/server';
import { db, ensureDb } from '@/lib/db';
import { GoogleGenerativeAI } from '@google/generative-ai';

// POST /api/meetings/[id]/conclusion — Save or generate conclusion
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDb();
    const { id } = await params;
    const body = await request.json();
    const customConclusion = body.customConclusion;

    // If custom conclusion provided, save it directly
    if (customConclusion && customConclusion.trim()) {
      const conclusion = await db.meetingConclusion.upsert({
        where: { meetingId: id },
        update: {
          finalConclusion: customConclusion.trim(),
          isAIGenerated: false,
        },
        create: {
          meetingId: id,
          finalConclusion: customConclusion.trim(),
          isAIGenerated: false,
        },
      });

      return NextResponse.json({
        id: conclusion.id,
        meetingId: conclusion.meetingId,
        finalConclusion: conclusion.finalConclusion,
        isAIGenerated: conclusion.isAIGenerated,
        createdAt: conclusion.createdAt.toISOString(),
        updatedAt: conclusion.updatedAt.toISOString(),
      });
    }

    // Otherwise, try AI generation
    const meeting = await db.meeting.findUnique({
      where: { id },
      include: { attendees: { include: { user: { select: { id: true, name: true } } } } },
    });

    if (!meeting) {
      return NextResponse.json({ error: 'Meeting not found' }, { status: 404 });
    }

    const conclusions = meeting.attendees
      .filter((a) => a.individualConclusion && a.individualConclusion.trim().length > 0)
      .map((a) => ({ name: a.user.name, conclusion: a.individualConclusion }));

    if (conclusions.length === 0 && !meeting.agenda) {
      return NextResponse.json(
        { error: 'No content available to generate a conclusion' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY not configured' },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const models = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-1.5-pro'];

    const prompt = `You are a professional meeting summarizer. Create a clear, well-structured final meeting conclusion.

Meeting Title: ${meeting.title}
Date: ${meeting.date}
Agenda: ${meeting.agenda || 'No specific agenda'}
${conclusions.length > 0 ? `Individual Notes:\n${JSON.stringify(conclusions, null, 2)}` : ''}

Write a comprehensive conclusion with: Key Decisions, Action Items, Discussion Points, and Next Steps.`;

    let conclusionText: string | null = null;

    for (const modelName of models) {
      try {
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(prompt);
        const response = result.response;
        if (response.candidates?.[0]?.content?.parts?.[0]?.text) {
          conclusionText = response.candidates[0].content.parts[0].text;
        } else if (result.text) {
          conclusionText = result.text();
        }
        if (conclusionText) break;
      } catch (err) {
        console.error(`Model ${modelName} failed:`, err);
      }
    }

    if (!conclusionText) {
      return NextResponse.json(
        { error: 'Failed to generate AI conclusion' },
        { status: 500 }
      );
    }

    const conclusion = await db.meetingConclusion.upsert({
      where: { meetingId: id },
      update: { finalConclusion: conclusionText, isAIGenerated: true },
      create: { meetingId: id, finalConclusion: conclusionText, isAIGenerated: true },
    });

    return NextResponse.json({
      id: conclusion.id,
      meetingId: conclusion.meetingId,
      finalConclusion: conclusion.finalConclusion,
      isAIGenerated: conclusion.isAIGenerated,
      createdAt: conclusion.createdAt.toISOString(),
      updatedAt: conclusion.updatedAt.toISOString(),
    });
  } catch (error) {
    console.error('Conclusion error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
