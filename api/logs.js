/**
 * api/logs.js — Vercel serverless function
 * GET    /api/logs?local_date=YYYY-MM-DD  → logs for a specific day
 * GET    /api/logs?from=YYYY-MM-DD&to=YYYY-MM-DD → date range
 * GET    /api/logs?all=true               → all logs (for export/checkin)
 * POST   /api/logs  { items: [...] }      → insert one or more log rows
 * DELETE /api/logs?id=UUID               → delete single row
 *
 * photo_group_id is generated server-side (crypto.randomUUID) at POST time.
 */
import { createClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error('Supabase env vars not configured');
  return createClient(url, key);
}

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || null;

function setCORS(res) {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  setCORS(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  try {
    const supabase = getSupabase();

    // ── GET ────────────────────────────────────────────────────────────────
    if (req.method === 'GET') {
      const { local_date, from, to, all } = req.query;

      let query = supabase.from('logs').select('*').order('logged_at', { ascending: true });

      if (all === 'true') {
        // No filter — return everything (for export/checkin)
      } else if (local_date) {
        query = query.eq('local_date', local_date);
      } else if (from && to) {
        query = query.gte('local_date', from).lte('local_date', to);
      } else {
        return res.status(400).json({ error: 'Missing query params: local_date, from+to, or all=true' });
      }

      const { data, error } = await query;
      if (error) throw error;
      return res.status(200).json({ logs: data });
    }

    // ── POST ───────────────────────────────────────────────────────────────
    if (req.method === 'POST') {
      const { items } = req.body;
      if (!Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'items must be a non-empty array' });
      }

      // Generate server-side photo_group_id for ALL items in this batch
      const photo_group_id = randomUUID();

      const rows = items.map((item, idx) => ({
        // If a single manual item has no siblings, its photo_group_id = its own id
        // We assign group_id here; for manual-only single items, the caller can
        // pass a flag but for simplicity the server always groups the batch.
        photo_group_id: items.length === 1 && item.source === 'manual-edit'
          ? randomUUID() // solo manual item gets its own group id
          : photo_group_id,
        logged_at:  new Date().toISOString(),
        local_date: item.local_date, // computed client-side (browser timezone)
        food_name:  item.food_name,
        grams:      item.grams,
        calories:   item.calories,
        protein:    item.protein,
        carbs:      item.carbs,
        fat:        item.fat,
        source:     item.source     || 'ai-estimated',
        confidence: item.confidence || 'medium',
      }));

      const { data, error } = await supabase.from('logs').insert(rows).select();
      if (error) throw error;
      return res.status(201).json({ logs: data });
    }

    // ── DELETE ─────────────────────────────────────────────────────────────
    if (req.method === 'DELETE') {
      const { id } = req.query;
      if (!id) return res.status(400).json({ error: 'Missing id' });

      const { error } = await supabase.from('logs').delete().eq('id', id);
      if (error) throw error;
      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    console.error('[/api/logs]', err);
    return res.status(500).json({ error: err.message || 'Internal server error' });
  }
}
