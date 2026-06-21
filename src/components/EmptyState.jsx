import React from 'react';

/**
 * EmptyState — on-brand empty state with action prompt.
 * Used for Home (no logs today) and History (no logs ever).
 */
export default function EmptyState({ icon, title, message, action, onAction }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '16px',
        padding: '56px 32px',
        textAlign: 'center',
        animation: 'fadeIn 0.3s ease-out',
      }}
    >
      {/* Icon container */}
      <div
        style={{
          width: '72px',
          height: '72px',
          borderRadius: '20px',
          background: '#141810',
          border: '1px solid #2A3122',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '32px',
        }}
        aria-hidden="true"
      >
        {icon || '🍽️'}
      </div>

      <div>
        <p
          style={{
            fontFamily: '"Inter", sans-serif',
            fontSize: '1rem',
            fontWeight: 600,
            color: '#EFFAE0',
            margin: '0 0 8px',
          }}
        >
          {title}
        </p>
        <p
          style={{
            fontFamily: '"Inter", sans-serif',
            fontSize: '0.875rem',
            color: '#C4CDB6',
            margin: 0,
            lineHeight: 1.6,
            maxWidth: '260px',
          }}
        >
          {message}
        </p>
      </div>

      {action && onAction && (
        <button
          className="btn-primary"
          onClick={onAction}
          style={{ maxWidth: '220px', marginTop: '8px' }}
        >
          {action}
        </button>
      )}
    </div>
  );
}
