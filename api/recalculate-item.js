/**
 * api/recalculate-item.js — Vercel serverless function
 * POST { foodName, grams }
 * → Asks Gemini to re-estimate nutrition for the given food at the given gram weight
 * → Returns { calories, protein, carbs, fat }
 *
 * Called per-item when user edits grams/calories/macros/name on the confirmation screen.
 * Does NOT do proportional math — asks Gemini fresh so it can account for cooking method, etc.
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

    const { foodName, grams } = req.body;
    if (!foodName || grams == null) {
      return res.status(400).json({ error: 'Missing foodName or grams' });
    }

    const prompt = `You are a precise food nutrition analyst. Estimate the nutritional content of the following:

Food: ${foodName}
Portion size: ${grams} grams

Account for typical preparation methods (cooking, oils, sauces) associated with this food. Provide the most accurate estimate you can for this specific portion size.

Return ONLY a valid JSON object:
{
  "calories": <integer>,
  "protein": <integer>,
  "carbs": <integer>,
  "fat": <integer>
}`;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const cleaned = stripFences(text);

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error('[/api/recalculate-item] JSON parse failure:', cleaned);
      return res.status(502).json({
        error: "Couldn't recalculate that item. Please try again.",
      });
    }

    const { calories, protein, carbs, fat } = parsed;
    if (calories == null || protein == null || carbs == null || fat == null) {
      return res.status(502).json({ error: 'Incomplete response from AI. Please try again.' });
    }

    return res.status(200).json({ calories, protein, carbs, fat });
  } catch (err) {
    console.error('[/api/recalculate-item]', err);
    return res.status(500).json({ error: err.message || 'Recalculation failed' });
  }
}
