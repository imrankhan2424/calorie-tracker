import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchExportData } from '../lib/api';
import { logsToCSV, downloadBlob, graceMessage } from '../lib/utils';
import BottomNav from '../components/BottomNav';
import ErrorState from '../components/ErrorState';

export default function Settings({ profile, onProfileReset }) {
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(null);

  const handleExportJSON = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const data = await fetchExportData();
      const json = JSON.stringify(data, null, 2);
      const filename = `caltrack-export-${new Date().toISOString().slice(0, 10)}.json`;
      downloadBlob(json, filename, 'application/json');
    } catch (err) {
      setExportError(graceMessage(err, 'Export'));
    } finally {
      setExporting(false);
    }
  };

  const handleExportCSV = async () => {
    setExporting(true);
    setExportError(null);
    try {
      const data = await fetchExportData();
      const csv = logsToCSV(data.logs || []);
      const filename = `caltrack-export-${new Date().toISOString().slice(0, 10)}.csv`;
      downloadBlob(csv, filename, 'text/csv');
    } catch (err) {
      setExportError(graceMessage(err, 'Export'));
    } finally {
      setExporting(false);
    }
  };

  const Section = ({ title, children }) => (
    <div style={{ marginBottom: '24px' }}>
      <p className="label-caps" style={{ margin: '0 0 10px', padding: '0 20px' }}>{title}</p>
      <div style={{ background: '#141810', border: '1px solid #2A3122', borderRadius: '14px', overflow: 'hidden', margin: '0 16px' }}>
        {children}
      </div>
    </div>
  );

  const SettingRow = ({ icon, label, desc, onClick, id, accent = false, disabled = false }) => (
    <button
      id={id}
      onClick={onClick}
      disabled={disabled}
      style={{
        width: '100%',
        background: 'transparent',
        border: 'none',
        borderBottom: '1px solid #2A3122',
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        gap: '14px',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.5 : 1,
        transition: 'background 0.15s',
        textAlign: 'left',
      }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
    >
      <div
        style={{
          width: '36px', height: '36px', borderRadius: '10px',
          background: accent ? 'rgba(198,241,53,0.1)' : '#1C2117',
          border: `1px solid ${accent ? 'rgba(198,241,53,0.2)' : '#2A3122'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '18px', flexShrink: 0,
        }}
      >
        {icon}
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontFamily: '"Inter"', fontSize: '0.9rem', fontWeight: 600, color: accent ? '#C6F135' : '#EFFAE0', margin: 0 }}>
          {label}
        </p>
        {desc && (
          <p style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#6E7860', margin: '2px 0 0' }}>
            {desc}
          </p>
        )}
      </div>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6E7860" strokeWidth="2">
        <path d="m9 18 6-6-6-6"/>
      </svg>
    </button>
  );

  return (
    <div id="app-shell">
      <div className="glow-cyan" style={{ top: '-60px', right: '-60px', opacity: 0.3 }} />

      <div className="screen">
        <div style={{ padding: '20px 20px 0' }}>
          <p className="label-caps" style={{ margin: '0 0 4px' }}>Settings</p>
          <h1 style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '1.4rem', color: '#EFFAE0', margin: '0 0 24px' }}>
            Profile & Data
          </h1>
        </div>

        {/* ─── RESPONSIVE GRID WRAPPER ─────────────────────────── */}
        <div className="responsive-grid">
          {/* Left Column: Profile Card */}
          <div>
            {profile && (
              <div style={{ padding: '0 16px 20px' }}>
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <p style={{ fontFamily: '"Inter"', fontWeight: 700, fontSize: '0.9rem', color: '#EFFAE0', margin: 0 }}>
                      Current Goal
                    </p>
                    <span className="pill pill-lime">Active</span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                    {[
                      { label: 'Calories', value: `${profile.goal_calories} kcal`, color: '#EFFAE0' },
                      { label: 'BMI',      value: `${profile.bmi} (${bmiLabel(profile.bmi)})`, color: '#C4CDB6' },
                      { label: 'Protein',  value: `${profile.goal_protein}g`,  color: '#22E3DA' },
                      { label: 'Carbs',    value: `${profile.goal_carbs}g`,    color: '#C6F135' },
                      { label: 'Fat',      value: `${profile.goal_fat}g`,      color: '#E8C547' },
                      { label: 'Activity', value: actLabel(profile.activity_level), color: '#C4CDB6' },
                    ].map(m => (
                      <div key={m.label}>
                        <p className="label-caps" style={{ marginBottom: '2px' }}>{m.label}</p>
                        <p style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontWeight: 600, fontSize: '0.875rem', color: m.color, margin: 0 }}>
                          {m.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {profile.goal_reasoning && (
                    <p style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#6E7860', margin: '4px 0 0', lineHeight: 1.5, borderTop: '1px solid #2A3122', paddingTop: '10px' }}>
                      {profile.goal_reasoning}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Settings Sections */}
          <div>
            {/* Profile section */}
            <Section title="Profile">
              <SettingRow
                id="btn-edit-profile"
                icon="📊"
                label="Edit Profile & Goal"
                desc="Recalculates your calorie goal via Gemini"
                onClick={() => navigate('/setup')}
                accent
              />
            </Section>

            {/* Export section */}
            <Section title="Export & Backup">
              <SettingRow
                id="btn-export-json"
                icon="📦"
                label="Export as JSON"
                desc="Full data backup — versioned format, easy to restore"
                onClick={handleExportJSON}
                disabled={exporting}
              />
              <SettingRow
                id="btn-export-csv"
                icon="📊"
                label="Export as CSV"
                desc="One row per entry — open in Excel or Sheets"
                onClick={handleExportCSV}
                disabled={exporting}
              />
            </Section>

            {exportError && (
              <div style={{ padding: '0 16px' }}>
                <ErrorState message={exportError} onRetry={handleExportJSON} compact />
              </div>
            )}

            {/* About info */}
            <Section title="About">
              <div style={{ padding: '14px 16px', borderBottom: 'none' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: '"Inter"', fontSize: '0.875rem', color: '#C4CDB6' }}>CalTrack</span>
                  <span style={{ fontFamily: '"Space Grotesk"', fontSize: '0.875rem', color: '#6E7860' }}>v1.0</span>
                </div>
                <p style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#6E7860', margin: '8px 0 0', lineHeight: 1.5 }}>
                  Personal calorie tracker powered by Gemini 2.5 Flash. Data stored in Supabase. Export regularly as a backup.
                </p>
              </div>
            </Section>
          </div>
        </div>

        <div style={{ height: '32px' }} />
      </div>

      <BottomNav />
    </div>
  );
}

function bmiLabel(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25)   return 'Normal';
  if (bmi < 30)   return 'Overweight';
  return 'Obese';
}

function actLabel(level) {
  const map = {
    sedentary:         'Sedentary',
    moderately_active: 'Moderate',
    highly_active:     'Highly Active',
  };
  return map[level] || level;
}
