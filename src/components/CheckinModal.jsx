import React, { useState, useCallback } from 'react';
import { requestCheckin } from '../lib/api';
import { graceMessage } from '../lib/utils';
import { LoadingSpinner } from './SkeletonList';
import ErrorState from './ErrorState';

export default function CheckinModal({ logs, profile, onClose }) {
  const [state, setState] = useState('idle'); // 'idle' | 'loading' | 'done' | 'error'
  const [data, setData]   = useState(null);
  const [error, setError] = useState(null);

  const run = useCallback(async () => {
    setState('loading');
    setError(null);
    try {
      const result = await requestCheckin({ logs, profile });
      setData(result);
      setState('done');
    } catch (err) {
      setError(graceMessage(err, 'Check-in'));
      setState('error');
    }
  }, [logs, profile]);

  // Auto-run on first open
  React.useEffect(() => { run(); }, []);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label="Check-in" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-sheet">
        <div className="modal-handle" />

        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 20px 16px' }}>
          <div>
            <h2 style={{ fontFamily: '"Space Grotesk"', fontSize: '1.25rem', fontWeight: 700, color: '#EFFAE0', margin: 0 }}>
              Check-in
            </h2>
            <p style={{ fontFamily: '"Inter"', fontSize: '0.8rem', color: '#6E7860', margin: '4px 0 0' }}>
              AI read on your eating pattern
            </p>
          </div>
          <button className="btn-ghost" onClick={onClose} aria-label="Close check-in">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="divider" />

        {/* Content */}
        <div style={{ padding: '16px 20px 0' }}>
          {state === 'loading' && (
            <LoadingSpinner label="Analyzing your eating history…" />
          )}

          {state === 'error' && (
            <ErrorState message={error} onRetry={run} />
          )}

          {state === 'done' && data && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', animation: 'fadeIn 0.3s ease-out' }}>

              {/* Summary */}
              <div className="card">
                <p className="label-caps" style={{ marginBottom: '8px' }}>Summary</p>
                <p style={{ fontFamily: '"Inter"', fontSize: '0.9rem', color: '#EFFAE0', lineHeight: 1.6, margin: 0 }}>
                  {data.summary}
                </p>
              </div>

              {/* Observations */}
              {data.observations?.length > 0 && (
                <div className="card">
                  <p className="label-caps" style={{ marginBottom: '10px' }}>Observations</p>
                  <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {data.observations.map((obs, i) => (
                      <li key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                        <span style={{ color: '#C6F135', flexShrink: 0, marginTop: '2px' }}>→</span>
                        <span style={{ fontFamily: '"Inter"', fontSize: '0.85rem', color: '#C4CDB6', lineHeight: 1.5 }}>
                          {obs}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Logging gaps */}
              {data.loggingGaps?.length > 0 && (
                <div
                  className="card"
                  style={{ borderColor: 'rgba(255,59,59,0.2)', background: 'rgba(255,59,59,0.04)' }}
                >
                  <p className="label-caps" style={{ marginBottom: '10px', color: '#FF3B3B' }}>Logging Gaps</p>
                  <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {data.loggingGaps.map((gap, i) => (
                      <li key={i} style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
                        <span style={{ color: '#FF3B3B', flexShrink: 0, marginTop: '2px' }}>·</span>
                        <span style={{ fontFamily: '"Inter"', fontSize: '0.85rem', color: '#C4CDB6', lineHeight: 1.5 }}>
                          {gap}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Suggestion */}
              {data.suggestion && (
                <div
                  className="card"
                  style={{ borderColor: 'rgba(198,241,53,0.2)', background: 'rgba(198,241,53,0.04)' }}
                >
                  <p className="label-caps" style={{ marginBottom: '8px', color: '#C6F135' }}>This Week</p>
                  <p style={{ fontFamily: '"Inter"', fontSize: '0.9rem', color: '#EFFAE0', lineHeight: 1.6, margin: 0 }}>
                    {data.suggestion}
                  </p>
                </div>
              )}

              {/* Re-run */}
              <button
                className="btn-secondary"
                onClick={run}
                style={{ marginTop: '4px' }}
              >
                Refresh Check-in
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
