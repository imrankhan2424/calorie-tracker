import React, { useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { fileToBase64, localDateString, sumMacros, graceMessage } from '../lib/utils';
import { analyzePhoto, saveLogs } from '../lib/api';
import FoodItemCard from '../components/FoodItemCard';
import { LoadingSpinner } from '../components/SkeletonList';
import ErrorState from '../components/ErrorState';
import BottomNav from '../components/BottomNav';

let itemIdCounter = 0;
function newId() { return `item-${++itemIdCounter}`; }

function emptyManualItem() {
  return {
    id:         newId(),
    foodName:   '',
    grams:      100,
    calories:   0,
    protein:    0,
    carbs:      0,
    fat:        0,
    source:     'manual-edit',
    confidence: 'manual',
    isManual:   true,
  };
}

export default function AddFood() {
  const navigate   = useNavigate();
  const fileRef    = useRef(null);
  const cameraRef  = useRef(null);

  const [step,     setStep]     = useState('capture');  // 'capture' | 'analyzing' | 'confirm' | 'saving' | 'error'
  const [items,    setItems]    = useState([]);
  const [error,    setError]    = useState(null);
  const [lastPhoto, setLastPhoto] = useState(null);     // kept for retry
  const [preview,  setPreview]  = useState(null);       // image preview URL
  const [savError, setSavError] = useState(null);

  // ── Photo processing ─────────────────────────────────────────
  const processFile = useCallback(async (file) => {
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreview(objectUrl);
    setStep('analyzing');
    setError(null);

    try {
      const { base64, mimeType } = await fileToBase64(file);
      setLastPhoto({ base64, mimeType, file });
      const result = await analyzePhoto({ base64, mimeType });
      const mapped = (result.items || []).map(item => ({
        id:         newId(),
        foodName:   item.foodName,
        grams:      item.estimatedGrams,
        calories:   item.calories,
        protein:    item.protein,
        carbs:      item.carbs,
        fat:        item.fat,
        source:     'ai-estimated',
        confidence: item.confidence || 'medium',
        isManual:   false,
      }));
      setItems(mapped.length > 0 ? mapped : [emptyManualItem()]);
      setStep('confirm');
    } catch (err) {
      setError(graceMessage(err, 'Photo analysis'));
      setStep('error');
    }
  }, []);

  const handleFileChange  = (e) => processFile(e.target.files?.[0]);
  const handleCameraChange = (e) => processFile(e.target.files?.[0]);

  const handleRetryAnalysis = () => {
    if (lastPhoto?.file) {
      processFile(lastPhoto.file);
    } else {
      setStep('capture');
    }
  };

  // ── Item edits ───────────────────────────────────────────────
  const handleChange = useCallback((id, changes) => {
    setItems(prev => prev.map(item => item.id === id ? { ...item, ...changes } : item));
  }, []);

  const handleRemove = useCallback((id) => {
    setItems(prev => {
      const next = prev.filter(item => item.id !== id);
      return next.length > 0 ? next : prev; // keep at least one slot
    });
  }, []);

  const handleAddManual = () => {
    setItems(prev => [...prev, emptyManualItem()]);
  };

  // ── Save ─────────────────────────────────────────────────────
  const handleSave = async () => {
    const validItems = items.filter(item => item.foodName?.trim());
    if (validItems.length === 0) return;

    setSavError(null);
    setStep('saving');

    const local_date = localDateString();
    const payload = validItems.map(item => ({
      local_date,
      food_name:  item.foodName,
      grams:      Number(item.grams),
      calories:   Number(item.calories),
      protein:    Number(item.protein),
      carbs:      Number(item.carbs),
      fat:        Number(item.fat),
      source:     item.source     || 'ai-estimated',
      confidence: item.confidence || 'medium',
    }));

    try {
      await saveLogs(payload);
      navigate('/');
    } catch (err) {
      setSavError(graceMessage(err, 'Saving'));
      setStep('confirm');
    }
  };

  const totals = sumMacros(items.map(i => ({
    calories: Number(i.calories) || 0,
    protein:  Number(i.protein)  || 0,
    carbs:    Number(i.carbs)    || 0,
    fat:      Number(i.fat)      || 0,
  })));

  return (
    <div id="app-shell">
      <div className="glow-cyan" style={{ top: '5%', right: '-40px', opacity: 0.4 }} />

      <div className="screen">

        {/* ── CAPTURE ──────────────────────────────────────────── */}
        {step === 'capture' && (
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100dvh - 80px)' }}>
            {/* Header */}
            <div style={{ padding: '24px 20px 20px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button className="btn-ghost" onClick={() => navigate('/')} aria-label="Go back">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m15 18-6-6 6-6"/>
                </svg>
              </button>
              <h1 style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '1.25rem', color: '#EFFAE0', margin: 0 }}>
                Add Food
              </h1>
            </div>

            {/* Upload area */}
            <div style={{ padding: '0 20px', flex: 1, display: 'flex', flexDirection: 'column', gap: '12px', justifyContent: 'center' }}>
              {/* Camera button */}
              <button
                id="btn-take-photo"
                className="btn-primary"
                onClick={() => cameraRef.current?.click()}
                style={{ gap: '10px' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                  <circle cx="12" cy="13" r="4"/>
                </svg>
                Take Photo
              </button>

              <input
                ref={cameraRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={handleCameraChange}
                aria-hidden="true"
              />

              {/* Upload button */}
              <button
                id="btn-upload-photo"
                className="btn-secondary"
                onClick={() => fileRef.current?.click()}
                style={{ gap: '10px' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="17 8 12 3 7 8"/>
                  <line x1="12" y1="3" x2="12" y2="15"/>
                </svg>
                Upload from Gallery
              </button>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileChange}
                aria-hidden="true"
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', margin: '4px 0' }}>
                <div style={{ flex: 1, height: '1px', background: '#2A3122' }} />
                <span style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#6E7860' }}>or</span>
                <div style={{ flex: 1, height: '1px', background: '#2A3122' }} />
              </div>

              {/* Manual entry */}
              <button
                id="btn-add-manually"
                className="btn-secondary"
                onClick={() => {
                  setItems([emptyManualItem()]);
                  setStep('confirm');
                }}
                style={{ gap: '10px' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
                Add Manually
              </button>
            </div>
          </div>
        )}

        {/* ── ANALYZING ────────────────────────────────────────── */}
        {step === 'analyzing' && (
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100dvh - 80px)' }}>
            <div style={{ padding: '24px 20px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <h1 style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '1.25rem', color: '#EFFAE0', margin: 0 }}>
                Analyzing…
              </h1>
            </div>

            {preview && (
              <div style={{ padding: '20px', display: 'flex', justifyContent: 'center' }}>
                <img
                  src={preview}
                  alt="Food being analyzed"
                  style={{ maxWidth: '100%', maxHeight: '220px', borderRadius: '14px', objectFit: 'cover', border: '1px solid #2A3122' }}
                />
              </div>
            )}

            <LoadingSpinner label="Gemini is identifying your food…" />
          </div>
        )}

        {/* ── ERROR ───────────────────────────────────────────── */}
        {step === 'error' && (
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100dvh - 80px)' }}>
            <div style={{ padding: '24px 20px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button className="btn-ghost" onClick={() => setStep('capture')} aria-label="Go back">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m15 18-6-6 6-6"/>
                </svg>
              </button>
              <h1 style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '1.25rem', color: '#EFFAE0', margin: 0 }}>
                Add Food
              </h1>
            </div>

            <ErrorState message={error} onRetry={handleRetryAnalysis} />

            <div style={{ padding: '0 20px' }}>
              <button
                className="btn-secondary"
                id="btn-fallback-manual"
                onClick={() => {
                  setItems([emptyManualItem()]);
                  setStep('confirm');
                }}
              >
                Add Manually Instead
              </button>
            </div>
          </div>
        )}

        {/* ── CONFIRM ─────────────────────────────────────────── */}
        {(step === 'confirm' || step === 'saving') && (
          <div>
            {/* Header */}
            <div style={{ padding: '24px 20px 16px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button className="btn-ghost" onClick={() => setStep('capture')} aria-label="Go back">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="m15 18-6-6 6-6"/>
                </svg>
              </button>
              <div>
                <h1 style={{ fontFamily: '"Space Grotesk"', fontWeight: 700, fontSize: '1.25rem', color: '#EFFAE0', margin: 0 }}>
                  Confirm Items
                </h1>
                <p style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#6E7860', margin: '2px 0 0' }}>
                  Edit portions or remove items before saving
                </p>
              </div>
            </div>

            <div className="responsive-grid" style={{ padding: '0 16px' }}>
              {/* Left Column: Image preview + Totals Box (visible on desktop) */}
              <div style={{ position: 'sticky', top: '96px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {preview && (
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <img
                      src={preview}
                      alt="Analyzed meal"
                      style={{ width: '100%', maxHeight: '240px', borderRadius: '12px', objectFit: 'cover', border: '1px solid #2A3122' }}
                    />
                  </div>
                )}
                
                {/* Desktop-only Totals & Actions Box */}
                <div className="card hide-on-mobile" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div>
                    <p className="label-caps" style={{ margin: '0 0 4px' }}>Running Total</p>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'baseline' }}>
                      <span className="num-lg" style={{ color: '#EFFAE0' }}>
                        {totals.calories}
                        <span style={{ fontFamily: '"Inter"', fontSize: '0.9rem', color: '#6E7860', fontWeight: 400 }}> kcal</span>
                      </span>
                    </div>
                  </div>
                  
                  <div style={{ display: 'flex', gap: '12px', fontSize: '0.8rem', flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', color: '#22E3DA', fontWeight: 600 }}>
                      Protein: {totals.protein}g
                    </span>
                    <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', color: '#C6F135', fontWeight: 600 }}>
                      Carbs: {totals.carbs}g
                    </span>
                    <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', color: '#E8C547', fontWeight: 600 }}>
                      Fat: {totals.fat}g
                    </span>
                  </div>

                  <button
                    id="btn-save-logs-desktop"
                    className="btn-primary"
                    onClick={handleSave}
                    disabled={step === 'saving' || items.every(i => !i.foodName?.trim())}
                    style={{ marginTop: '8px' }}
                  >
                    {step === 'saving' ? 'Saving…' : 'Save'}
                  </button>

                  {savError && (
                    <div style={{ marginTop: '4px' }}>
                      <ErrorState message={savError} onRetry={handleSave} compact />
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Editable food cards */}
              <div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {items.map(item => (
                    <FoodItemCard
                      key={item.id}
                      item={item}
                      onChange={handleChange}
                      onRemove={handleRemove}
                      isManual={item.isManual}
                    />
                  ))}

                  {/* Add item button */}
                  <button
                    id="btn-add-item"
                    onClick={handleAddManual}
                    style={{
                      background: 'transparent',
                      border: '1px dashed #2A3122',
                      borderRadius: '14px',
                      padding: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      cursor: 'pointer',
                      color: '#6E7860',
                      fontFamily: '"Inter"',
                      fontSize: '0.875rem',
                      transition: 'border-color 0.15s, color 0.15s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = '#C6F135'; e.currentTarget.style.color = '#C6F135'; }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = '#2A3122'; e.currentTarget.style.color = '#6E7860'; }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="12" y1="5" x2="12" y2="19"/>
                      <line x1="5" y1="12" x2="19" y2="12"/>
                    </svg>
                    Add missed item
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile-only sticky bottom bar */}
            <div
              className="hide-on-desktop"
              style={{
                position: 'fixed',
                bottom: '0',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '100%',
                maxWidth: '430px',
                background: '#0A0D08',
                borderTop: '1px solid #2A3122',
                padding: '14px 20px',
                display: 'flex',
                gap: '12px',
                alignItems: 'center',
                backdropFilter: 'blur(12px)',
                zIndex: 90,
              }}
            >
              {/* Totals */}
              <div style={{ flex: 1 }}>
                <p className="label-caps" style={{ margin: '0 0 2px' }}>Total</p>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'baseline' }}>
                  <span className="num-md" style={{ color: '#EFFAE0' }}>
                    {totals.calories}
                    <span style={{ fontFamily: '"Inter"', fontSize: '0.7rem', color: '#6E7860', fontWeight: 400 }}> kcal</span>
                  </span>
                  <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontSize: '0.7rem', color: '#22E3DA' }}>
                    P{totals.protein}
                  </span>
                  <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontSize: '0.7rem', color: '#C6F135' }}>
                    C{totals.carbs}
                  </span>
                  <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontSize: '0.7rem', color: '#E8C547' }}>
                    F{totals.fat}
                  </span>
                </div>
              </div>

              {/* Save button */}
              <button
                id="btn-save-logs"
                className="btn-primary"
                onClick={handleSave}
                disabled={step === 'saving' || items.every(i => !i.foodName?.trim())}
                style={{ width: 'auto', padding: '12px 24px' }}
              >
                {step === 'saving' ? 'Saving…' : 'Save'}
              </button>
            </div>

            {/* Save error (Mobile) */}
            {savError && (
              <div className="hide-on-desktop" style={{ padding: '16px 16px 96px' }}>
                <ErrorState message={savError} onRetry={handleSave} compact />
              </div>
            )}

            {/* Spacer */}
            <div style={{ height: '100px' }} />
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
