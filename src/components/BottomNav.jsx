import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const HomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
    <polyline points="9 22 9 12 15 12 15 22"/>
  </svg>
);

const HistoryIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/>
    <polyline points="12 6 12 12 16 14"/>
  </svg>
);

const PlusIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"/>
    <line x1="5" y1="12" x2="19" y2="12"/>
  </svg>
);

const SettingsIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>
);

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const path = location.pathname;

  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <button
        id="nav-home"
        className={`nav-item ${path === '/' ? 'active' : ''}`}
        onClick={() => navigate('/')}
        aria-label="Home"
        aria-current={path === '/' ? 'page' : undefined}
      >
        <HomeIcon />
        <span>Home</span>
      </button>

      <button
        id="nav-history"
        className={`nav-item ${path === '/history' ? 'active' : ''}`}
        onClick={() => navigate('/history')}
        aria-label="History"
        aria-current={path === '/history' ? 'page' : undefined}
      >
        <HistoryIcon />
        <span>History</span>
      </button>

      {/* Center raised Add Food button */}
      <button
        id="nav-add-food"
        className="nav-add"
        onClick={() => navigate('/add')}
        aria-label="Add Food"
      >
        <div className="nav-add-icon">
          <PlusIcon />
        </div>
        <span style={{ color: '#6E7860', marginTop: '2px' }}>Add</span>
      </button>

      <button
        id="nav-settings"
        className={`nav-item ${path === '/settings' ? 'active' : ''}`}
        onClick={() => navigate('/settings')}
        aria-label="Settings"
        aria-current={path === '/settings' ? 'page' : undefined}
      >
        <SettingsIcon />
        <span>Settings</span>
      </button>
    </nav>
  );
}
