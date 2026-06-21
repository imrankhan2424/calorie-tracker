import React from 'react';

/**
 * ErrorState — grace message + retry button.
 * Used for all API failures — never shows raw error codes/stack traces.
 */
export default function ErrorState({ message, onRetry, compact = false }) {
  if (compact) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '12px 16px',
          background: 'rgba(255,59,59,0.06)',
          border: '1px solid rgba(255,59,59,0.15)',
          borderRadius: '10px',
          margin: '8px 16px',
        }}
        role="alert"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FF3B3B" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span style={{ fontFamily: '"Inter"', fontSize: '0.8125rem', color: '#C4CDB6', flex: 1 }}>
          {message}
        </span>
        {onRetry && (
          <button
            className="btn-ghost"
            onClick={onRetry}
            style={{ color: '#C6F135', fontSize: '0.8125rem', fontWeight: 600, padding: '4px 8px', whiteSpace: 'nowrap' }}
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '16px',
        padding: '48px 32px',
        textAlign: 'center',
      }}
      role="alert"
    >
      <div
        style={{
          width: '56px',
          height: '56px',
          borderRadius: '16px',
          background: 'rgba(255,59,59,0.1)',
          border: '1px solid rgba(255,59,59,0.2)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
        aria-hidden="true"
      >
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FF3B3B" strokeWidth="2">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      </div>

      <div>
        <p style={{ fontFamily: '"Inter"', fontSize: '0.9375rem', color: '#EFFAE0', margin: '0 0 6px', fontWeight: 500 }}>
          Something went wrong
        </p>
        <p style={{ fontFamily: '"Inter"', fontSize: '0.8125rem', color: '#C4CDB6', margin: 0, lineHeight: 1.5 }}>
          {message}
        </p>
      </div>

      {onRetry && (
        <button className="btn-secondary" onClick={onRetry} style={{ maxWidth: '200px' }}>
          Try again
        </button>
      )}
    </div>
  );
}
