/**
 * lib/utils.js — Pure utility functions (no API keys, no secrets)
 * All date/time logic uses the browser's local timezone (Intl detected).
 */

// ─── BMI ────────────────────────────────────────────────────────────────────
export function calculateBMI(weightKg, heightCm) {
  const heightM = heightCm / 100;
  return parseFloat((weightKg / (heightM * heightM)).toFixed(1));
}

export function bmiCategory(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25)   return 'Normal weight';
  if (bmi < 30)   return 'Overweight';
  return 'Obese';
}

// ─── Date helpers ────────────────────────────────────────────────────────────
/** Returns the user's local date as 'YYYY-MM-DD' */
export function localDateString(date = new Date()) {
  // Use browser's detected timezone (Intl) — works correctly wherever the user is
  return date.toLocaleDateString('en-CA'); // en-CA gives YYYY-MM-DD
}

/** Format a timestamptz string as "1:05 PM" in local time */
export function formatTime(isoString) {
  const d = new Date(isoString);
  return d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

/** Format a local_date 'YYYY-MM-DD' string for display */
export function formatLocalDate(localDateStr) {
  // Parse as local date (append T00:00 to avoid UTC offset shift)
  const d = new Date(localDateStr + 'T00:00:00');
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (localDateStr === localDateString(today))     return 'Today';
  if (localDateStr === localDateString(yesterday)) return 'Yesterday';

  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month:   'short',
    day:     'numeric',
  });
}

// ─── Meal time buckets ───────────────────────────────────────────────────────
/**
 * Infers meal label from a timestamp.
 * Before 11am → Breakfast
 * 11am–4pm   → Lunch
 * 4pm–9pm    → Dinner
 * else        → Snack
 */
export function mealLabel(isoString) {
  const d = new Date(isoString);
  const h = d.getHours();
  if (h < 11)  return 'Breakfast';
  if (h < 16)  return 'Lunch';
  if (h < 21)  return 'Dinner';
  return 'Snack';
}

// ─── Calorie ring math ──────────────────────────────────────────────────────
/**
 * Returns ring stroke values for the SVG calorie ring.
 * Handles 0–100% (lime) and overflow laps (red).
 */
export function ringMetrics(total, goal, radius = 80) {
  const circumference = 2 * Math.PI * radius;
  const pct = goal > 0 ? total / goal : 0;
  const isOver = pct > 1;

  if (!isOver) {
    return {
      isOver: false,
      primaryPct: pct,
      primaryDash: pct * circumference,
      primaryGap: circumference,
      lapPct: 0,
      lapDash: 0,
      lapGap: circumference,
    };
  }

  // Overflow: primary ring full, lap ring shows the excess
  const lapPct = pct - 1; // e.g. 0.3 = 30% into second lap
  return {
    isOver: true,
    primaryPct: 1,
    primaryDash: circumference,
    primaryGap: circumference,
    lapPct: Math.min(lapPct, 1), // cap lap display at 1 full extra lap
    lapDash: Math.min(lapPct, 1) * circumference,
    lapGap: circumference,
    extraLaps: Math.floor(lapPct), // for showing additional laps if needed
  };
}

// ─── Surplus/deficit label ───────────────────────────────────────────────────
/** Spec-consistent wording: always "X kcal over" or "X kcal under" */
export function deltaLabel(total, goal) {
  const delta = Math.round(total - goal);
  if (delta > 0) return `${delta} kcal over`;
  return `${Math.abs(delta)} kcal under`;
}

// ─── Group logs by photo_group_id ───────────────────────────────────────────
/**
 * Accepts flat logs array, returns array of meal groups:
 * [ { photo_group_id, meal, items: [], totalCals, firstAt } ]
 * Sorted by time of the group's first item (ascending).
 */
export function groupLogsByPhoto(logs) {
  const map = {};
  for (const log of logs) {
    const gid = log.photo_group_id;
    if (!map[gid]) {
      map[gid] = {
        photo_group_id: gid,
        firstAt: log.logged_at,
        items: [],
        totalCals: 0,
      };
    }
    map[gid].items.push(log);
    map[gid].totalCals += log.calories;
    if (log.logged_at < map[gid].firstAt) {
      map[gid].firstAt = log.logged_at;
    }
  }

  return Object.values(map)
    .map(g => ({
      ...g,
      meal: mealLabel(g.firstAt),
      items: g.items.sort((a, b) =>
        new Date(a.logged_at) - new Date(b.logged_at)
      ),
    }))
    .sort((a, b) => new Date(a.firstAt) - new Date(b.firstAt));
}

// ─── Macro totals ────────────────────────────────────────────────────────────
export function sumMacros(logs) {
  return logs.reduce(
    (acc, l) => ({
      calories: acc.calories + l.calories,
      protein:  acc.protein  + l.protein,
      carbs:    acc.carbs    + l.carbs,
      fat:      acc.fat      + l.fat,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

// ─── Image to base64 ─────────────────────────────────────────────────────────
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // Strip the data URL prefix to get pure base64
      const result = reader.result;
      const base64 = result.split(',')[1];
      resolve({ base64, mimeType: file.type || 'image/jpeg' });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ─── Fetch wrapper with 15s timeout ─────────────────────────────────────────
export async function apiFetch(url, options = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(timeout);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      throw new Error(err.error || `HTTP ${res.status}`);
    }
    return res.json();
  } catch (err) {
    clearTimeout(timeout);
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Check your connection and try again.');
    }
    throw err;
  }
}

// ─── API helper: grace error message ─────────────────────────────────────────
export function graceMessage(err, context = 'That request') {
  if (!navigator.onLine) {
    return 'No internet connection — check your network and try again.';
  }
  const msg = err?.message || '';
  if (msg.includes('timed out')) return `${context} timed out. Try again.`;
  return `${context} failed. Check your connection and try again.`;
}

// ─── CSV export ───────────────────────────────────────────────────────────────
export function logsToCSV(logs) {
  const header = ['Date', 'Time', 'Food Name', 'Grams', 'Calories', 'Protein (g)', 'Carbs (g)', 'Fat (g)', 'Source', 'Confidence'];
  const rows = logs.map(l => [
    l.local_date,
    formatTime(l.logged_at),
    `"${l.food_name.replace(/"/g, '""')}"`,
    l.grams,
    l.calories,
    l.protein,
    l.carbs,
    l.fat,
    l.source,
    l.confidence,
  ]);
  return [header, ...rows].map(r => r.join(',')).join('\n');
}

export function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
