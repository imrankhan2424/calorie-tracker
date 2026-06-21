/**
 * api/profile.js — Vercel serverless function
 * GET  /api/profile   → read single profile row
 * POST /api/profile   → upsert (full overwrite) profile row
 *
 * Uses SUPABASE_URL + SUPABASE_SERVICE_KEY from process.env ONLY.
 * Never called from the browser directly — only via this proxy.
 */
import { createClient } from '@supabase/supabase-js';

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) {
    throw new Error('Supabase env vars not configured');
  }
  return createClient(url, key);
}

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || null;

function setCORS(res) {
  const origin = ALLOWED_ORIGIN || '*'; // tightened via env in production
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  setCORS(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  try {
    const supabase = getSupabase();

    if (req.method === 'GET') {
      const { data, error } = await supabase
        .from('profile')
        .select('*')
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return res.status(200).json({ profile: data });
    }

    if (req.method === 'POST') {
      const body = req.body;
      const {
        weight_kg, height_cm, age, sex, activity_level,
        bmi, goal_calories, goal_protein, goal_carbs, goal_fat, goal_reasoning,
      } = body;

      // Check if a profile row already exists
      const { data: existing } = await supabase
        .from('profile')
        .select('id')
        .limit(1)
        .maybeSingle();

      let result;
      if (existing?.id) {
        // Update the existing row (full overwrite)
        result = await supabase
          .from('profile')
          .update({
            weight_kg, height_cm, age, sex, activity_level,
            bmi, goal_calories, goal_protein, goal_carbs, goal_fat, goal_reasoning,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id)
          .select()
          .single();
      } else {
        // Insert first row
        result = await supabase
          .from('profile')
          .insert({
            weight_kg, height_cm, age, sex, activity_level,
            bmi, goal_calories, goal_protein, goal_carbs, goal_fat, goal_reasoning,
          })
          .select()
          .single();
      }

      if (result.error) throw result.error;
      return res.status(200).json({ profile: result.data });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[/api/profile]', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
