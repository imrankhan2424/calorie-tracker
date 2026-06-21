import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { calculateBMI, bmiCategory, graceMessage } from '../lib/utils';
import { calculateGoal, saveProfile } from '../lib/api';
import { LoadingSpinner } from '../components/SkeletonList';
import ErrorState from '../components/ErrorState';

const ACTIVITY_OPTIONS = [
  { value: 'sedentary',         label: 'Sedentary',         desc: 'Little/no exercise' },
  { value: 'moderately_active', label: 'Moderately Active', desc: '3–5 days/week' },
  { value: 'highly_active',     label: 'Highly Active',     desc: '6–7 days/week' },
];

export default function GoalSetup({ onProfileSaved }) {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    weight_kg:      '',
    height_cm:      '',
    age:            '',
    sex:            'male',
    activity_level: 'moderately_active',
  });

  const [step, setStep]   = useState('form');    // 'form' | 'calculating' | 'review' | 'saving' | 'error'
  const [goalData, setGoalData] = useState(null);
  const [bmi, setBmi]     = useState(null);
  const [error, setError] = useState(null);
  const [lastAction, setLastAction] = useState(null);

  const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

  const isFormValid = () => {
    const { weight_kg, height_cm, age } = form;
    return weight_kg > 0 && height_cm > 0 && age > 0;
  };

  const handleCalculate = async () => {
    const computedBmi = calculateBMI(Number(form.weight_kg), Number(form.height_cm));
    setBmi(computedBmi);
    setStep('calculating');
    setError(null);
    setLastAction('calculate');

    try {
      const result = await calculateGoal({
        bmi:           computedBmi,
        activityLevel: form.activity_level,
        age:           Number(form.age),
        sex:           form.sex,
      });
      setGoalData(result);
      setStep('review');
    } catch (err) {
      setError(graceMessage(err, 'Goal calculation'));
      setStep('error');
    }
  };

  const handleSave = async () => {
    setStep('saving');
    setError(null);
    setLastAction('save');
    try {
      await saveProfile({
        weight_kg:      Number(form.weight_kg),
        height_cm:      Number(form.height_cm),
        age:            Number(form.age),
        sex:            form.sex,
        activity_level: form.activity_level,
        bmi,
        goal_calories:  goalData.calories,
        goal_protein:   goalData.protein,
        goal_carbs:     goalData.carbs,
        goal_fat:       goalData.fat,
        goal_reasoning: goalData.reasoning,
      });
      if (onProfileSaved) onProfileSaved();
      navigate('/');
    } catch (err) {
      setError(graceMessage(err, 'Saving profile'));
      setStep('error');
    }
  };

  const handleRetry = () => {
    if (lastAction === 'calculate') {
      handleCalculate();
    } else if (lastAction === 'save') {
      handleSave();
    }
  };

  const inputProps = (key, type = 'number') => ({
    id:        `goal-${key}`,
    type,
    className: 'input-field',
    value:     form[key],
    onChange:  set(key),
    min:       type === 'number' ? 1 : undefined,
    step:      type === 'number' ? 'any' : undefined,
    required:  true,
  });

  return (
    <div id="app-shell">
      {/* Background glows */}
      <div className="glow-lime" style={{ top: '-80px', right: '-60px' }} />
      <div className="glow-cyan" style={{ bottom: '10%', left: '-40px' }} />

      <div
        className="screen"
        style={{ padding: '0 0 32px', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}
      >
        {/* Header */}
        <div style={{ padding: '40px 24px 28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
            <div
              style={{
                width: '36px', height: '36px', borderRadius: '10px',
                background: '#C6F135', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '18px',
              }}
              aria-hidden="true"
            >
              ⚡
            </div>
            <span style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '1.1rem', color: '#C6F135' }}>
              CalTrack
            </span>
          </div>
          <h1 style={{ fontFamily: '"Space Grotesk"', fontWeight: 800, fontSize: '1.75rem', color: '#EFFAE0', margin: '0 0 8px' }}>
            {step === 'review' ? 'Your Goal' : 'Set Your Goal'}
          </h1>
          <p style={{ fontFamily: '"Inter"', fontSize: '0.875rem', color: '#C4CDB6', margin: 0, lineHeight: 1.6 }}>
            {step === 'review'
              ? 'Gemini calculated this from your profile — review before saving.'
              : 'Tell us about yourself so Gemini can calculate your daily calorie goal.'}
          </p>
        </div>

        <div style={{ padding: '0 20px', flex: 1 }}>

          {/* ─── FORM ─────────────────────────────────────────────── */}
          {(step === 'form' || step === 'calculating' || step === 'saving') && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '480px', margin: '0 auto', width: '100%' }}>

              {/* Weight */}
              <div>
                <label htmlFor="goal-weight_kg" style={{ display: 'block', fontFamily: '"Inter"', fontSize: '0.8125rem', fontWeight: 500, color: '#C4CDB6', marginBottom: '6px' }}>
                  Weight (kg)
                </label>
                <input {...inputProps('weight_kg')} placeholder="e.g. 75" />
              </div>

              {/* Height */}
              <div>
                <label htmlFor="goal-height_cm" style={{ display: 'block', fontFamily: '"Inter"', fontSize: '0.8125rem', fontWeight: 500, color: '#C4CDB6', marginBottom: '6px' }}>
                  Height (cm)
                </label>
                <input {...inputProps('height_cm')} placeholder="e.g. 175" />
              </div>

              {/* Age */}
              <div>
                <label htmlFor="goal-age" style={{ display: 'block', fontFamily: '"Inter"', fontSize: '0.8125rem', fontWeight: 500, color: '#C4CDB6', marginBottom: '6px' }}>
                  Age
                </label>
                <input {...inputProps('age')} placeholder="e.g. 30" />
              </div>

              {/* Sex */}
              <div>
                <p style={{ fontFamily: '"Inter"', fontSize: '0.8125rem', fontWeight: 500, color: '#C4CDB6', marginBottom: '8px' }}>
                  Sex
                </p>
                <div className="toggle-group">
                  {['male', 'female'].map(s => (
                    <button
                      key={s}
                      className={`toggle-option ${form.sex === s ? 'active' : ''}`}
                      onClick={() => setForm(f => ({ ...f, sex: s }))}
                      aria-pressed={form.sex === s}
                      id={`sex-${s}`}
                    >
                      {s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Activity level */}
              <div>
                <p style={{ fontFamily: '"Inter"', fontSize: '0.8125rem', fontWeight: 500, color: '#C4CDB6', marginBottom: '8px' }}>
                  Activity Level
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {ACTIVITY_OPTIONS.map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => setForm(f => ({ ...f, activity_level: opt.value }))}
                      aria-pressed={form.activity_level === opt.value}
                      id={`activity-${opt.value}`}
                      style={{
                        background: form.activity_level === opt.value ? 'rgba(198,241,53,0.08)' : '#1C2117',
                        border:     `1px solid ${form.activity_level === opt.value ? 'rgba(198,241,53,0.4)' : '#2A3122'}`,
                        borderRadius: '10px',
                        padding: '12px 14px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        cursor: 'pointer',
                        transition: 'all 0.15s',
                        textAlign: 'left',
                      }}
                    >
                      <span style={{ fontFamily: '"Inter"', fontWeight: 600, fontSize: '0.9rem', color: form.activity_level === opt.value ? '#C6F135' : '#EFFAE0' }}>
                        {opt.label}
                      </span>
                      <span style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#6E7860' }}>
                        {opt.desc}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* BMI preview */}
              {form.weight_kg && form.height_cm && (
                <div
                  style={{
                    background: '#1C2117',
                    border: '1px solid #2A3122',
                    borderRadius: '10px',
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span style={{ fontFamily: '"Inter"', fontSize: '0.8125rem', color: '#C4CDB6' }}>BMI (calculated)</span>
                  <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontWeight: 700, fontSize: '1rem', color: '#EFFAE0' }}>
                    {calculateBMI(Number(form.weight_kg), Number(form.height_cm))}
                    <span style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#6E7860', fontWeight: 400 }}>
                      {' '}· {bmiCategory(calculateBMI(Number(form.weight_kg), Number(form.height_cm)))}
                    </span>
                  </span>
                </div>
              )}

              {/* Calculate button */}
              {step === 'calculating' ? (
                <LoadingSpinner label="Gemini is calculating your goal…" />
              ) : (
                <button
                  className="btn-primary"
                  onClick={handleCalculate}
                  disabled={!isFormValid() || step === 'saving'}
                  id="btn-calculate-goal"
                >
                  Calculate My Goal
                </button>
              )}
            </div>
          )}

          {/* ─── ERROR ─────────────────────────────────────────────── */}
          {step === 'error' && (
            <div style={{ maxWidth: '480px', margin: '0 auto', width: '100%' }}>
              <ErrorState message={error} onRetry={handleRetry} />
              <button className="btn-secondary" onClick={() => setStep('form')} style={{ marginTop: '8px' }}>
                Edit Profile
              </button>
            </div>
          )}

          {/* ─── REVIEW ────────────────────────────────────────────── */}
          {step === 'review' && goalData && (
            <div className="setup-grid" style={{ animation: 'slideUp 0.3s ease-out' }}>
              
              {/* Left Column: Stats Summary Card */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <p className="label-caps" style={{ margin: 0 }}>Your Stats</p>
                  <div className="divider" />
                  
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div>
                      <p className="label-caps" style={{ margin: '0 0 2px', fontSize: '0.6rem' }}>Weight</p>
                      <p style={{ margin: 0, fontFamily: '"Space Grotesk"', fontWeight: 700, color: '#EFFAE0' }}>{form.weight_kg} kg</p>
                    </div>
                    <div>
                      <p className="label-caps" style={{ margin: '0 0 2px', fontSize: '0.6rem' }}>Height</p>
                      <p style={{ margin: 0, fontFamily: '"Space Grotesk"', fontWeight: 700, color: '#EFFAE0' }}>{form.height_cm} cm</p>
                    </div>
                    <div>
                      <p className="label-caps" style={{ margin: '0 0 2px', fontSize: '0.6rem' }}>Age</p>
                      <p style={{ margin: 0, fontFamily: '"Space Grotesk"', fontWeight: 700, color: '#EFFAE0' }}>{form.age} years</p>
                    </div>
                    <div>
                      <p className="label-caps" style={{ margin: '0 0 2px', fontSize: '0.6rem' }}>Sex</p>
                      <p style={{ margin: 0, fontFamily: '"Space Grotesk"', fontWeight: 700, color: '#EFFAE0' }}>
                        {form.sex.charAt(0).toUpperCase() + form.sex.slice(1)}
                      </p>
                    </div>
                  </div>
                  
                  <div className="divider" />
                  <div>
                    <p className="label-caps" style={{ margin: '0 0 2px', fontSize: '0.6rem' }}>Activity Level</p>
                    <p style={{ margin: 0, fontFamily: '"Inter"', fontWeight: 600, color: '#C4CDB6', fontSize: '0.875rem' }}>
                      {ACTIVITY_OPTIONS.find(o => o.value === form.activity_level)?.label || form.activity_level}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column: Goal calculations & reasoning */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Calorie goal big number */}
                <div
                  className="card"
                  style={{ textAlign: 'center', padding: '24px', position: 'relative', overflow: 'hidden' }}
                >
                  <div className="glow-lime" style={{ top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: '200px', height: '200px', opacity: 0.5 }} />
                  <p className="label-caps" style={{ marginBottom: '8px' }}>Daily Calorie Goal</p>
                  <p className="num-xl" style={{ color: '#C6F135', margin: '0 0 4px' }}>
                    {goalData.calories.toLocaleString()}
                  </p>
                  <p style={{ fontFamily: '"Inter"', fontSize: '0.8rem', color: '#6E7860', margin: 0 }}>kcal / day</p>
                </div>

                {/* Macros */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
                  {[
                    { label: 'Protein', value: goalData.protein, color: '#22E3DA', unit: 'g' },
                    { label: 'Carbs',   value: goalData.carbs,   color: '#C6F135', unit: 'g' },
                    { label: 'Fat',     value: goalData.fat,     color: '#E8C547', unit: 'g' },
                  ].map(m => (
                    <div key={m.label} className="card" style={{ textAlign: 'center', padding: '14px 8px' }}>
                      <p className="label-caps" style={{ marginBottom: '6px' }}>{m.label}</p>
                      <p className="num-md" style={{ color: m.color, margin: 0 }}>
                        {m.value}
                        <span style={{ fontFamily: '"Inter"', fontSize: '0.7rem', color: '#6E7860', fontWeight: 400 }}>{m.unit}</span>
                      </p>
                    </div>
                  ))}
                </div>

                {/* BMI */}
                {bmi && (
                  <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontFamily: '"Inter"', fontSize: '0.875rem', color: '#C4CDB6' }}>BMI</span>
                    <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontWeight: 700, fontSize: '1rem', color: '#EFFAE0' }}>
                      {bmi}
                      <span style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#6E7860', fontWeight: 400 }}> · {bmiCategory(bmi)}</span>
                    </span>
                  </div>
                )}

                {/* Reasoning */}
                {goalData.reasoning && (
                  <div className="card" style={{ borderColor: 'rgba(198,241,53,0.15)' }}>
                    <p className="label-caps" style={{ marginBottom: '8px', color: '#C6F135' }}>Why this goal?</p>
                    <p style={{ fontFamily: '"Inter"', fontSize: '0.85rem', color: '#C4CDB6', margin: 0, lineHeight: 1.6 }}>
                      {goalData.reasoning}
                    </p>
                  </div>
                )}

                {/* Action buttons */}
                <button
                  className="btn-primary"
                  onClick={handleSave}
                  disabled={step === 'saving'}
                  id="btn-save-goal"
                >
                  {step === 'saving' ? 'Saving…' : 'Save & Start Tracking'}
                </button>

                <button className="btn-secondary" onClick={() => setStep('form')} id="btn-edit-profile-back">
                  Edit Profile
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
