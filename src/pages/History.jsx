import React, { useState, useEffect, useCallback } from 'react';
import { getLogsRange, getLogs } from '../lib/api';
import { localDateString, formatLocalDate, groupLogsByPhoto, sumMacros, graceMessage } from '../lib/utils';
import MealGroup from '../components/MealGroup';
import BottomNav from '../components/BottomNav';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { SkeletonLogList } from '../components/SkeletonList';

function dateAddDays(dateStr, days) {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-CA');
}

export default function History() {
  const [selectedDate, setSelectedDate] = useState(localDateString());
  const [logs,    setLogs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [hasAnyLogs, setHasAnyLogs] = useState(null); // null = unknown

  const today = localDateString();

  const fetchForDate = useCallback(async (date) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getLogs(date);
      setLogs(data.logs || []);
      if (hasAnyLogs === null && (data.logs || []).length > 0) {
        setHasAnyLogs(true);
      }
    } catch (err) {
      setError(graceMessage(err, 'Loading history'));
    } finally {
      setLoading(false);
    }
  }, [hasAnyLogs]);

  // Check if any logs exist at all (for empty state)
  const checkHasAnyLogs = useCallback(async () => {
    try {
      const from = dateAddDays(today, -365);
      const data = await getLogsRange(from, today);
      setHasAnyLogs((data.logs || []).length > 0);
    } catch {
      setHasAnyLogs(false);
    }
  }, [today]);

  useEffect(() => {
    fetchForDate(selectedDate);
  }, [selectedDate]);

  useEffect(() => {
    checkHasAnyLogs();
  }, []);

  const handleDeleteItem = useCallback((id) => {
    setLogs(prev => prev.filter(l => l.id !== id));
  }, []);

  const goToPrev = () => setSelectedDate(d => dateAddDays(d, -1));
  const goToNext = () => {
    const next = dateAddDays(selectedDate, 1);
    if (next <= today) setSelectedDate(next);
  };

  const isToday    = selectedDate === today;
  const groups     = groupLogsByPhoto(logs);
  const totals     = sumMacros(logs);
  const dateLabel  = formatLocalDate(selectedDate);

  return (
    <div id="app-shell">
      <div className="glow-lime" style={{ top: '-60px', left: '-60px', opacity: 0.3 }} />

      <div className="screen">
        {/* Header */}
        <div style={{ padding: '20px 20px 0' }}>
          <p className="label-caps" style={{ margin: '0 0 4px' }}>History</p>
          <h1 style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '1.4rem', color: '#EFFAE0', margin: '0 0 16px' }}>
            Past Days
          </h1>
        </div>

        {/* ─── RESPONSIVE GRID WRAPPER ─────────────────────────── */}
        <div className="responsive-grid">
          {/* Left Column: Date Navigator & Daily Summary */}
          <div>
            {/* Date navigator */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0',
                background: '#1C2117',
                borderRadius: '12px',
                border: '1px solid #2A3122',
                overflow: 'hidden',
                margin: '16px 0',
              }}
            >
              <button
                className="btn-ghost"
                onClick={goToPrev}
                aria-label="Previous day"
                style={{ borderRadius: 0, padding: '12px 16px', borderRight: '1px solid #2A3122' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m15 18-6-6 6-6"/>
                </svg>
              </button>

              <div style={{ flex: 1, textAlign: 'center', padding: '12px' }}>
                <p style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '0.9375rem', color: '#EFFAE0', margin: 0 }}>
                  {dateLabel}
                </p>
                <p style={{ fontFamily: '"Inter"', fontSize: '0.7rem', color: '#6E7860', margin: '2px 0 0' }}>
                  {selectedDate}
                </p>
              </div>

              <button
                className="btn-ghost"
                onClick={goToNext}
                aria-label="Next day"
                disabled={isToday}
                style={{
                  borderRadius: 0,
                  padding: '12px 16px',
                  borderLeft: '1px solid #2A3122',
                  opacity: isToday ? 0.3 : 1,
                  cursor: isToday ? 'not-allowed' : 'pointer',
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m9 18 6-6-6-6"/>
                </svg>
              </button>
            </div>

            {/* Daily totals summary (shown when there are logs) */}
            {!loading && !error && logs.length > 0 && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr 1fr 1fr',
                  gap: '8px',
                  animation: 'fadeIn 0.2s ease-out',
                }}
                aria-label={`${dateLabel} totals: ${totals.calories} calories`}
              >
                {[
                  { label: 'Calories', value: totals.calories, color: '#EFFAE0', unit: '' },
                  { label: 'Protein',  value: totals.protein,  color: '#22E3DA', unit: 'g' },
                  { label: 'Carbs',    value: totals.carbs,    color: '#C6F135', unit: 'g' },
                  { label: 'Fat',      value: totals.fat,      color: '#E8C547', unit: 'g' },
                ].map(m => (
                  <div key={m.label} className="card" style={{ textAlign: 'center', padding: '10px 6px' }}>
                    <p className="label-caps" style={{ marginBottom: '4px', fontSize: '0.55rem' }}>{m.label}</p>
                    <p style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontWeight: 700, fontSize: '0.875rem', color: m.color, margin: 0 }}>
                      {m.value}{m.unit}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Log List */}
          <div>
            {loading && <SkeletonLogList rows={4} />}

            {!loading && error && (
              <ErrorState message={error} onRetry={() => fetchForDate(selectedDate)} compact />
            )}

            {!loading && !error && hasAnyLogs === false && (
              <EmptyState
                icon="📅"
                title="Nothing logged yet"
                message="Your history will show up here once you start tracking meals."
              />
            )}

            {!loading && !error && hasAnyLogs !== false && logs.length === 0 && (
              <EmptyState
                icon="🍽️"
                title={`Nothing logged on ${dateLabel}`}
                message="No food was logged on this day."
              />
            )}

            {!loading && !error && groups.map(group => (
              <MealGroup
                key={group.photo_group_id}
                group={group}
                onDeleteItem={handleDeleteItem}
              />
            ))}
          </div>
        </div>

        <div style={{ height: '32px' }} />
      </div>

      <BottomNav />
    </div>
  );
}
