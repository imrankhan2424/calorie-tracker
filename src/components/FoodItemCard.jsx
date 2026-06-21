import React, { useState, useRef, useCallback } from 'react';
import { recalculateItem } from '../lib/api';
import { graceMessage } from '../lib/utils';

/**
 * FoodItemCard — editable card for a single detected food item on the confirmation screen.
 * Editing any field triggers a Gemini recalculation for that item only.
 * Shows per-item loading indicator while recalculation is in flight.
 */
export default function FoodItemCard({ item, onChange, onRemove, isManual = false }) {
  const [recalcError, setRecalcError] = useState(null);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const debounceRef = useRef(null);

  const handleFieldChange = useCallback((field, value) => {
    // Immediate optimistic update
    onChange(item.id, { [field]: value });

    // Recalculate when grams or name changes (and value is valid)
    if ((field === 'grams' || field === 'foodName') && !isManual) {
      clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(async () => {
        const newGrams    = field === 'grams'    ? Number(value) : Number(item.grams);
        const newFoodName = field === 'foodName' ? value : item.foodName;
        if (!newGrams || newGrams <= 0 || !newFoodName) return;

        setIsRecalculating(true);
        setRecalcError(null);
        try {
          const result = await recalculateItem({ foodName: newFoodName, grams: newGrams });
          onChange(item.id, {
            calories: result.calories,
            protein:  result.protein,
            carbs:    result.carbs,
            fat:      result.fat,
            source:   'ai-estimated',
          });
        } catch (err) {
          setRecalcError(graceMessage(err, "Couldn't recalculate that item"));
        } finally {
          setIsRecalculating(false);
        }
      }, 800); // debounce 800ms to avoid firing on every keystroke
    } else if (field === 'calories' || field === 'protein' || field === 'carbs' || field === 'fat') {
      // Manual macro edit — mark source as manual-edit
      onChange(item.id, { source: 'manual-edit', confidence: 'manual' });
    }
  }, [item, onChange, isManual]);

  const inputStyle = {
    width: '100%',
    background: '#0A0D08',
    border: '1px solid #2A3122',
    borderRadius: '8px',
    padding: '8px 10px',
    color: '#EFFAE0',
    fontFamily: '"Space Grotesk", sans-serif',
    fontVariantNumeric: 'tabular-nums',
    fontSize: '0.875rem',
    fontWeight: 600,
    outline: 'none',
    transition: 'border-color 0.15s',
  };

  const labelStyle = {
    fontFamily: '"Inter"',
    fontSize: '0.6rem',
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: '#6E7860',
    marginBottom: '4px',
    display: 'block',
  };

  return (
    <div
      style={{
        background: '#141810',
        border: '1px solid #2A3122',
        borderRadius: '14px',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        position: 'relative',
        animation: 'slideUp 0.2s ease-out',
      }}
    >
      {/* Recalculating overlay */}
      {isRecalculating && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '14px',
            background: 'rgba(10,13,8,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10,
          }}
          aria-live="polite"
          aria-label="Recalculating nutrition…"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#C6F135" strokeWidth="2.5" style={{ animation: 'spin 1s linear infinite' }}>
              <line x1="12" y1="2" x2="12" y2="6"/>
              <line x1="12" y1="18" x2="12" y2="22"/>
              <line x1="4.93" y1="4.93" x2="7.76" y2="7.76"/>
              <line x1="16.24" y1="16.24" x2="19.07" y2="19.07"/>
              <line x1="2" y1="12" x2="6" y2="12"/>
              <line x1="18" y1="12" x2="22" y2="12"/>
              <line x1="4.93" y1="19.07" x2="7.76" y2="16.24"/>
              <line x1="16.24" y1="7.76" x2="19.07" y2="4.93"/>
            </svg>
            <span style={{ fontFamily: '"Inter"', fontSize: '0.8rem', color: '#C6F135' }}>
              Recalculating…
            </span>
          </div>
        </div>
      )}

      {/* Header row: name + remove button */}
      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <label style={labelStyle} htmlFor={`name-${item.id}`}>Food name</label>
          <input
            id={`name-${item.id}`}
            type="text"
            value={item.foodName}
            style={{ ...inputStyle, fontFamily: '"Inter"', fontSize: '0.9rem' }}
            onChange={(e) => handleFieldChange('foodName', e.target.value)}
            onFocus={(e) => (e.target.style.borderColor = '#C6F135')}
            onBlur={(e)  => (e.target.style.borderColor = '#2A3122')}
            aria-label="Food name"
          />
        </div>
        <button
          className="btn-danger"
          onClick={() => onRemove(item.id)}
          aria-label={`Remove ${item.foodName}`}
          style={{ flexShrink: 0, marginTop: '18px' }}
        >
          Remove
        </button>
      </div>

      {/* Grams + confidence badge */}
      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
        <div style={{ flex: 1 }}>
          <label style={labelStyle} htmlFor={`grams-${item.id}`}>Grams</label>
          <input
            id={`grams-${item.id}`}
            type="number"
            min="1"
            value={item.grams}
            style={inputStyle}
            onChange={(e) => handleFieldChange('grams', e.target.value)}
            onFocus={(e) => (e.target.style.borderColor = '#C6F135')}
            onBlur={(e)  => (e.target.style.borderColor = '#2A3122')}
            aria-label="Portion in grams"
          />
        </div>
        {item.confidence && !isManual && (
          <div
            style={{
              padding: '8px 10px',
              background: '#1C2117',
              borderRadius: '8px',
              border: '1px solid #2A3122',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              flexShrink: 0,
            }}
          >
            <span className={`conf-dot conf-${item.confidence}`} />
            <span style={{ fontFamily: '"Inter"', fontSize: '0.7rem', color: '#6E7860', textTransform: 'capitalize' }}>
              {item.confidence}
            </span>
          </div>
        )}
      </div>

      {/* Macro fields */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '8px' }}>
        {[
          { key: 'calories', label: 'Calories', color: '#EFFAE0' },
          { key: 'protein',  label: 'Protein',  color: '#22E3DA' },
          { key: 'carbs',    label: 'Carbs',    color: '#C6F135' },
          { key: 'fat',      label: 'Fat',      color: '#E8C547' },
        ].map(({ key, label, color }) => (
          <div key={key}>
            <label style={{ ...labelStyle, color: color + '99' }} htmlFor={`${key}-${item.id}`}>
              {label}
            </label>
            <input
              id={`${key}-${item.id}`}
              type="number"
              min="0"
              value={item[key]}
              style={{ ...inputStyle, color, fontSize: '0.8125rem' }}
              onChange={(e) => handleFieldChange(key, Number(e.target.value))}
              onFocus={(e) => (e.target.style.borderColor = color)}
              onBlur={(e)  => (e.target.style.borderColor = '#2A3122')}
              aria-label={`${label} in ${key === 'calories' ? 'kcal' : 'grams'}`}
            />
          </div>
        ))}
      </div>

      {/* Recalc error */}
      {recalcError && (
        <p style={{ fontFamily: '"Inter"', fontSize: '0.75rem', color: '#FF3B3B', margin: 0 }}>
          {recalcError}
        </p>
      )}

      {/* Manual badge */}
      {isManual && (
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <span className="pill" style={{ background: 'rgba(34,227,218,0.1)', color: '#22E3DA', border: '1px solid rgba(34,227,218,0.2)', fontSize: '0.65rem' }}>
            Added manually
          </span>
        </div>
      )}
    </div>
  );
}
