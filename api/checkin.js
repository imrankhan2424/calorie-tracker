/**
 * api/checkin.js — Vercel serverless function
 * POST { logs: [...], profile: {...} }
 * → Sends full log history + goal to Gemini for an on-demand check-in read
 * → Returns { summary, observations: [], loggingGaps: [], suggestion }
 *
 * User-triggered only — never called automatically on save.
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

    const { logs = [], profile } = req.body;
    if (!profile) return res.status(400).json({ error: 'Missing profile data' });

    const { goal_calories, goal_protein, goal_carbs, goal_fat } = profile;

    // Summarize logs by day for the prompt (keep payload manageable)
    const byDay = {};
    for (const log of logs) {
      const d = log.local_date;
      if (!byDay[d]) byDay[d] = { calories: 0, protein: 0, carbs: 0, fat: 0, items: [] };
      byDay[d].calories += log.calories;
      byDay[d].protein  += log.protein;
      byDay[d].carbs    += log.carbs;
      byDay[d].fat      += log.fat;
      byDay[d].items.push(log.food_name);
    }

    const daySummaries = Object.entries(byDay)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, data]) => (
        `${date}: ${data.calories} kcal (protein ${data.protein}g, carbs ${data.carbs}g, fat ${data.fat}g) — ${[...new Set(data.items)].join(', ')}`
      ))
      .join('\n');

    const totalDays = logs.length > 0
      ? Math.ceil((new Date(logs[logs.length - 1]?.local_date) - new Date(logs[0]?.local_date)) / 86400000) + 1
      : 0;
    const loggedDays = Object.keys(byDay).length;

    const prompt = `You are an honest, direct nutrition coach helping a user who is tracking calories for fat loss.

Daily goal: ${goal_calories} kcal (protein ${goal_protein}g, carbs ${goal_carbs}g, fat ${goal_fat}g)

Logged data by day (${loggedDays} days logged out of ${totalDays} total days in the tracking period):
${daySummaries || 'No data logged yet.'}

Analyze the user's eating patterns honestly. If they are frequently over their calorie goal, say so plainly — do not soften or omit it. If they have days with no logs, call out the gap explicitly (e.g. "no logs for the last 3 days").

Return ONLY a valid JSON object:
{
  "summary": "<2-3 sentence plain summary of overall pattern — honest about surpluses>",
  "observations": [
    "<specific observation 1>",
    "<specific observation 2>",
    "<specific observation 3>"
  ],
  "loggingGaps": [
    "<gap or consistency issue observed, e.g. 'No logs on 2026-06-18 and 2026-06-19'>"
  ],
  "suggestion": "<one clear, actionable suggestion for this week>"
}`;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.4,
      },
    });

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const cleaned = stripFences(text);

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      return res.status(502).json({ error: "Couldn't generate check-in. Please try again." });
    }

    const { summary, observations, loggingGaps, suggestion } = parsed;
    return res.status(200).json({
      summary:     summary     || '',
      observations: Array.isArray(observations) ? observations : [],
      loggingGaps:  Array.isArray(loggingGaps)  ? loggingGaps  : [],
      suggestion:  suggestion  || '',
    });
  } catch (err) {
    console.error('[/api/checkin]', err);
    return res.status(500).json({ error: err.message || 'Check-in failed. Try again.' });
  }
}
