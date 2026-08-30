import { NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const TEST_MODELS = [
  'gemini-3.6-flash',
  'gemini-2.0-flash',
  'gemini-2.5-flash-preview-05-20',
  'gemini-2.5-flash-preview-04-17',
  'gemini-1.5-flash-8b',
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
];

// GET /api/test-gemini — Test which Gemini model works
export async function GET() {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY environment variable is not set', results: [] },
      { status: 500 }
    );
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const results: Array<{ model: string; success: boolean; response?: string; error?: string }> = [];

  for (const modelName of TEST_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent('Say hello in one word');

      const response = result.response;
      let text: string | null = null;

      if (response.candidates && response.candidates[0]?.content?.parts?.[0]?.text) {
        text = response.candidates[0].content.parts[0].text;
      } else if (result.text) {
        text = result.text();
      }

      if (text) {
        results.push({ model: modelName, success: true, response: text });
      } else {
        results.push({ model: modelName, success: false, error: 'No text in response' });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({ model: modelName, success: false, error: message });
    }
  }

  return NextResponse.json({ results });
}
