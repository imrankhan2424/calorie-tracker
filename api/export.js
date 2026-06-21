/**
 * api/export.js — Vercel serverless function
 * GET /api/export
 * → Returns versioned JSON: { version: 1, exportedAt, profile, logs }
 *
 * Browser triggers download via Blob + createObjectURL (no streaming needed at personal scale).
 */
import { createClient } from '@supabase/supabase-js';

const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || null;

function setCORS(res) {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function getSupabase() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) throw new Error('Supabase env vars not configured');
  return createClient(url, key);
}

export default async function handler(req, res) {
  setCORS(res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const supabase = getSupabase();

    const [profileResult, logsResult] = await Promise.all([
      supabase.from('profile').select('*').limit(1).maybeSingle(),
      supabase.from('logs').select('*').order('logged_at', { ascending: true }),
    ]);

    if (profileResult.error) throw profileResult.error;
    if (logsResult.error)   throw logsResult.error;

    const exportData = {
      version:    1,
      exportedAt: new Date().toISOString(),
      profile:    profileResult.data || null,
      logs:       logsResult.data   || [],
    };

    return res.status(200).json(exportData);
  } catch (err) {
    console.error('[/api/export]', err);
    return res.status(500).json({ error: err.message || 'Export failed. Try again.' });
  }
}
