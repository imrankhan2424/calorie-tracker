/**
 * api/calculate-goal.js — Vercel serverless function
 * POST { bmi, activityLevel, age, sex }
 * → Calls Gemini 2.5 Flash to compute goal calories + macros
 * → Returns { calories, protein, carbs, fat, reasoning }
 *
 * GEMINI_API_KEY read from process.env only — never exposed to client.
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

    const { bmi, activityLevel, age, sex } = req.body;
    if (!bmi || !activityLevel || !age || !sex) {
      return res.status(400).json({ error: 'Missing required fields: bmi, activityLevel, age, sex' });
    }

    const activityMap = {
      sedentary:         'Sedentary (little or no exercise, desk job)',
      moderately_active: 'Moderately Active (light exercise 3–5 days/week)',
      highly_active:     'Highly Active (hard exercise 6–7 days/week or physical job)',
    };

    const prompt = `You are a certified nutrition assistant. A user wants to know their recommended daily calorie intake and macro split for fat loss.

User profile:
- BMI: ${bmi}
- Age: ${age}
- Sex: ${sex}
- Activity level: ${activityMap[activityLevel] || activityLevel}

Based on this profile, provide a recommended daily calorie target and macro split (protein, carbs, fat in grams) optimized for gradual, sustainable fat loss while preserving muscle mass.

Respond with ONLY a valid JSON object — no markdown, no explanation outside the JSON:
{
  "calories": <integer>,
  "protein": <integer in grams>,
  "carbs": <integer in grams>,
  "fat": <integer in grams>,
  "reasoning": "<2-3 sentence explanation of the recommendation>"
}`;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.3,
      },
    });

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const cleaned = stripFences(text);

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      console.error('[/api/calculate-goal] JSON parse failure:', cleaned);
      return res.status(502).json({
        error: "Couldn't parse Gemini's response. Please try again.",
      });
    }

    // Validate shape
    const { calories, protein, carbs, fat, reasoning } = parsed;
    if (!calories || !protein || !carbs || !fat) {
      return res.status(502).json({ error: 'Unexpected response format from AI. Please try again.' });
    }

    return res.status(200).json({ calories, protein, carbs, fat, reasoning: reasoning || '' });
  } catch (err) {
    console.error('[/api/calculate-goal]', err);
    return res.status(500).json({ error: err.message || 'Goal calculation failed' });
  }
}
