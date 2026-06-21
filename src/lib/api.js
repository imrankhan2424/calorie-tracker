/**
 * lib/api.js — Browser-side API wrappers.
 * Only calls /api/* endpoints — NEVER imports keys or calls Gemini/Supabase directly.
 */
import { apiFetch } from './utils';

// ─── Profile ─────────────────────────────────────────────────────────────────
export async function getProfile() {
  return apiFetch('/api/profile');
}

export async function saveProfile(data) {
  return apiFetch('/api/profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
}

// ─── Goal calculation ─────────────────────────────────────────────────────────
export async function calculateGoal({ bmi, activityLevel, age, sex }) {
  return apiFetch('/api/calculate-goal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ bmi, activityLevel, age, sex }),
  });
}

// ─── Logs ─────────────────────────────────────────────────────────────────────
export async function getLogs(localDate) {
  return apiFetch(`/api/logs?local_date=${localDate}`);
}

export async function getLogsRange(from, to) {
  return apiFetch(`/api/logs?from=${from}&to=${to}`);
}

export async function getAllLogs() {
  return apiFetch('/api/logs?all=true');
}

export async function saveLogs(items) {
  return apiFetch('/api/logs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
}

export async function deleteLog(id) {
  return apiFetch(`/api/logs?id=${id}`, { method: 'DELETE' });
}

// ─── Food analysis ────────────────────────────────────────────────────────────
export async function analyzePhoto({ base64, mimeType }) {
  return apiFetch('/api/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base64, mimeType }),
  });
}

// ─── Item recalculation ───────────────────────────────────────────────────────
export async function recalculateItem({ foodName, grams }) {
  return apiFetch('/api/recalculate-item', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ foodName, grams }),
  });
}

// ─── Check-in ─────────────────────────────────────────────────────────────────
export async function requestCheckin({ logs, profile }) {
  return apiFetch('/api/checkin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ logs, profile }),
  });
}

// ─── Export ───────────────────────────────────────────────────────────────────
export async function fetchExportData() {
  return apiFetch('/api/export');
}
