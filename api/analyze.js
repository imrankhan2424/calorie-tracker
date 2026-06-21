/**
 * api/analyze.js — Vercel serverless function
 * POST { base64, mimeType }
 * → Sends image to Gemini Vision API
 * → Returns { items: [{ foodName, estimatedGrams, calories, protein, carbs, fat, confidence }] }
 *
 * GEMINI_API_KEY read from process.env only.
 */
import { GoogleGenerativeAI } from '@google/generative-ai';

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || null;

function setCORS(res) {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function stripFences(text) {
  return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
}

export default async function handler(req, res) {
  setCORS(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

    const { base64, mimeType } = req.body;
    if (!base64) return res.status(400).json({ error: 'Missing base64 image data' });

    const prompt = `You are a precise food nutrition analyst. Analyze this food photo and identify every distinct food item visible.

For EACH separate food item, estimate:
- The food name (specific, e.g. "Grilled chicken breast" not just "chicken")
- Estimated weight in grams (based on typical portion appearance)
- Calories, protein, carbs, fat in grams for that specific portion
- Your confidence: "high" (clearly identifiable, common food), "medium" (identifiable but portion estimate is approximate), or "low" (partially hidden, ambiguous, or unusual item)

Return ONLY a valid JSON object — no markdown fences, no explanation:
{
  "items": [
    {
      "foodName": "string",
      "estimatedGrams": <number>,
      "calories": <integer>,
      "protein": <integer>,
      "carbs": <integer>,
      "fat": <integer>,
      "confidence": "high" | "medium" | "low"
    }
  ]
}

If the image contains no identifiable food, return { "items": [] }.
Identify items SEPARATELY — do not merge a plate of rice + chicken into one entry.`;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.2,
      },
    });

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: mimeType || 'image/jpeg',
          data: base64,
        },
      },
    ]);

    const text = result.response.text();
    const cleaned = stripFences(text);

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error('[/api/analyze] JSON parse failure:', cleaned.slice(0, 200));
      return res.status(502).json({
        error: "Couldn't analyze that photo. Try again or add items manually.",
      });
    }

    if (!Array.isArray(parsed?.items)) {
      return res.status(502).json({ error: 'Unexpected response format. Please try again.' });
    }

    return res.status(200).json({ items: parsed.items });
  } catch (err) {
    console.error('[/api/analyze]', err);
    return res.status(500).json({
      error: err.message || "Couldn't analyze that photo. Check your connection and try again.",
    });
  }
}
