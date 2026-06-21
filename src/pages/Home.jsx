import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { localDateString, groupLogsByPhoto, sumMacros, deltaLabel, graceMessage } from '../lib/utils';
import { getLogs, getProfile, getAllLogs } from '../lib/api';
import CalorieRing from '../components/CalorieRing';
import MacroBar from '../components/MacroBar';
import MealGroup from '../components/MealGroup';
import BottomNav from '../components/BottomNav';
import CheckinModal from '../components/CheckinModal';
import EmptyState from '../components/EmptyState';
import ErrorState from '../components/ErrorState';
import { SkeletonLogList, SkeletonMacroBar } from '../components/SkeletonList';

export default function Home({ profile }) {
  const navigate = useNavigate();
  const [logs,     setLogs]     = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);
  const [showCheckin, setShowCheckin] = useState(false);
  const [allLogs,  setAllLogs]  = useState([]);

  const today = localDateString();

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getLogs(today);
      setLogs(data.logs || []);
    } catch (err) {
      setError(graceMessage(err, 'Loading today\'s log'));
    } finally {
      setLoading(false);
    }
  }, [today]);

  const fetchAllLogs = useCallback(async () => {
    try {
      const data = await getAllLogs();
      setAllLogs(data.logs || []);
    } catch {
      // Non-critical — only needed for check-in
    }
  }, []);

  useEffect(() => {
    fetchLogs();
    fetchAllLogs();
  }, [fetchLogs, fetchAllLogs]);

  const handleDeleteItem = useCallback((id) => {
    setLogs(prev => prev.filter(l => l.id !== id));
  }, []);

  const totals = sumMacros(logs);
  const goal   = profile?.goal_calories || 2000;
  const groups = groupLogsByPhoto(logs);
  const isOver = totals.calories > goal;
  const delta  = deltaLabel(totals.calories, goal);

  return (
    <div id="app-shell">
      {/* Background atmosphere */}
      <div
        className="glow-lime"
        style={{
          top: '10%',
          right: '-60px',
          opacity: isOver ? 0 : 0.6,
          transition: 'opacity 0.6s ease',
        }}
      />
      <div
        className="glow-lime"
        style={{
          top: '10%',
          right: '-60px',
          width: '280px',
          height: '280px',
          background: 'radial-gradient(circle, rgba(255,59,59,0.18) 0%, transparent 70%)',
          opacity: isOver ? 0.8 : 0,
          transition: 'opacity 0.6s ease',
        }}
      />
      <div className="glow-cyan" style={{ bottom: '30%', left: '-40px' }} />

      <div className="screen">
        {/* Page header */}
        <div style={{ padding: '20px 20px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <p className="label-caps" style={{ margin: 0 }}>Today</p>
            <h1 style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '1.4rem', color: '#EFFAE0', margin: '2px 0 0' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </h1>
          </div>
          {/* Check-in button */}
          <button
            id="btn-checkin"
            onClick={async () => {
              await fetchAllLogs();
              setShowCheckin(true);
            }}
            style={{
              background: 'rgba(198,241,53,0.08)',
              border: '1px solid rgba(198,241,53,0.2)',
              borderRadius: '10px',
              padding: '8px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              color: '#C6F135',
              fontFamily: '"Inter"',
              fontSize: '0.8rem',
              fontWeight: 600,
              transition: 'background 0.15s',
            }}
            aria-label="Open AI check-in"
          >
            <span>⚡</span>
            Check in
          </button>
        </div>

        {/* ─── RESPONSIVE GRID CONTAINER ─────────────────────────── */}
        <div className="responsive-grid">
          {/* Left Column: Hero Ring & Macros Card */}
          <div>
            <div
              className="card"
              style={{
                position: 'relative',
                overflow: 'hidden',
                boxShadow: isOver
                  ? '0 0 40px 8px rgba(255,59,59,0.15)'
                  : '0 0 40px 8px rgba(198,241,53,0.08)',
                transition: 'box-shadow 0.6s ease',
              }}
            >
              {/* Ring */}
              <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0 8px' }}>
                <CalorieRing total={totals.calories} goal={goal} />
              </div>

              {/* Goal label */}
              <div style={{ textAlign: 'center', marginBottom: '4px' }}>
                <span style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#6E7860' }}>
                  Goal: <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', color: '#C4CDB6' }}>{goal.toLocaleString()}</span> kcal
                </span>
              </div>

              {/* Overflow delta banner */}
              {isOver && (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '8px',
                    background: 'rgba(255,59,59,0.08)',
                    borderTop: '1px solid rgba(255,59,59,0.15)',
                    marginTop: '4px',
                    animation: 'fadeIn 0.3s ease-out',
                  }}
                  role="alert"
                  aria-live="polite"
                >
                  <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontWeight: 700, fontSize: '0.875rem', color: '#FF3B3B' }}>
                    ⚠ {delta}
                  </span>
                </div>
              )}

              <div className="divider" style={{ margin: '12px 0 0' }} />

              {/* Macro bar */}
              {loading ? (
                <SkeletonMacroBar />
              ) : (
                <MacroBar
                  totals={{ protein: totals.protein, carbs: totals.carbs, fat: totals.fat }}
                  goals={{
                    goal_protein: profile?.goal_protein || 0,
                    goal_carbs:   profile?.goal_carbs   || 0,
                    goal_fat:     profile?.goal_fat     || 0,
                  }}
                />
              )}
            </div>
          </div>

          {/* Right Column: Today's Log List */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 0 10px' }}>
              <p className="label-caps" style={{ margin: 0 }}>Today's Log</p>
              {logs.length > 0 && (
                <span className="pill pill-lime" aria-label={`${logs.length} items logged`}>
                  {logs.length} items
                </span>
              )}
            </div>

            {loading && <SkeletonLogList rows={3} />}

            {!loading && error && (
              <ErrorState message={error} onRetry={fetchLogs} compact />
            )}

            {!loading && !error && logs.length === 0 && (
              <EmptyState
                icon="🍽️"
                title="No food logged yet today"
                message="Tap Add Food to get started — Gemini will analyze your photo."
                action="Add Food"
                onAction={() => navigate('/add')}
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

        {/* Spacer for bottom nav */}
        <div style={{ height: '32px' }} />
      </div>

      <BottomNav />

      {/* Check-in modal */}
      {showCheckin && profile && (
        <CheckinModal
          logs={allLogs}
          profile={profile}
          onClose={() => setShowCheckin(false)}
        />
      )}
    </div>
  );
}
