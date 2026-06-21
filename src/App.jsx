import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { getProfile } from './lib/api';
import GoalSetup from './pages/GoalSetup';
import Home      from './pages/Home';
import AddFood   from './pages/AddFood';
import History   from './pages/History';
import Settings  from './pages/Settings';
import { LoadingSpinner } from './components/SkeletonList';

export default function App() {
  const [profile,     setProfile]     = useState(null);
  const [profileLoad, setProfileLoad] = useState(true); // loading state

  const loadProfile = async () => {
    try {
      const data = await getProfile();
      setProfile(data.profile || null);
    } catch {
      // Network error on load — treat as no profile (will show setup)
      setProfile(null);
    } finally {
      setProfileLoad(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handleProfileSaved = () => {
    loadProfile(); // re-fetch after setup saves
  };

  if (profileLoad) {
    return (
      <div id="app-shell" style={{ justifyContent: 'center', alignItems: 'center', display: 'flex', minHeight: '100dvh' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '20px' }}>
          <div
            style={{
              width: '48px', height: '48px', borderRadius: '14px',
              background: '#C6F135', display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: '24px',
              boxShadow: '0 0 24px rgba(198,241,53,0.4)',
            }}
          >
            ⚡
          </div>
          <span style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '1.25rem', color: '#EFFAE0' }}>
            CalTrack
          </span>
          <LoadingSpinner label="Loading…" />
        </div>
      </div>
    );
  }

  // No profile → onboarding
  if (!profile) {
    return (
      <BrowserRouter>
        <Routes>
          <Route path="/setup" element={<GoalSetup onProfileSaved={handleProfileSaved} />} />
          <Route path="*" element={<GoalSetup onProfileSaved={handleProfileSaved} />} />
        </Routes>
      </BrowserRouter>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/"        element={<Home profile={profile} />} />
        <Route path="/add"     element={<AddFood />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<Settings profile={profile} onProfileReset={handleProfileSaved} />} />
        <Route path="/setup"   element={<GoalSetup onProfileSaved={handleProfileSaved} />} />
        <Route path="*"        element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
