import React from 'react';

/** Skeleton shimmer rows for the log list */
export function SkeletonLogList({ rows = 4 }) {
  return (
    <div style={{ padding: '0 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} style={{ display: 'flex', gap: '12px', alignItems: 'center', padding: '12px 0' }}>
          <div className="skeleton" style={{ width: '36px', height: '36px', borderRadius: '10px', flexShrink: 0 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div className="skeleton" style={{ height: '14px', width: `${50 + (i % 3) * 20}%`, borderRadius: '4px' }} />
            <div className="skeleton" style={{ height: '10px', width: '40%', borderRadius: '4px' }} />
          </div>
          <div className="skeleton" style={{ width: '48px', height: '18px', borderRadius: '4px', flexShrink: 0 }} />
        </div>
      ))}
    </div>
  );
}

/** Skeleton for the macro bar */
export function SkeletonMacroBar() {
  return (
    <div style={{ display: 'flex', gap: '16px', padding: '14px 0 4px' }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{ flex: 1 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
            <div className="skeleton" style={{ width: '36px', height: '10px', borderRadius: '4px' }} />
            <div className="skeleton" style={{ width: '40px', height: '10px', borderRadius: '4px' }} />
          </div>
          <div className="skeleton" style={{ height: '5px', borderRadius: '3px' }} />
        </div>
      ))}
    </div>
  );
}

/** Generic full-page loading */
export function LoadingSpinner({ label = 'Loading…' }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '16px',
        padding: '60px 24px',
        color: '#6E7860',
      }}
      aria-label={label}
      role="status"
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 24 24"
        fill="none"
        stroke="#C6F135"
        strokeWidth="2.5"
        strokeLinecap="round"
        style={{ animation: 'spin 1.2s linear infinite' }}
        aria-hidden="true"
      >
        <line x1="12" y1="2" x2="12" y2="6"/>
        <line x1="12" y1="18" x2="12" y2="22"/>
        <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/>
        <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
        <line x1="2" y1="12" x2="6" y2="12"/>
        <line x1="18" y1="12" x2="22" y2="12"/>
        <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/>
        <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
      </svg>
      <span style={{ fontFamily: '"Inter"', fontSize: '0.875rem' }}>{label}</span>
    </div>
  );
}
