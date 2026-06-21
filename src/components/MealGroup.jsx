import React, { useState } from 'react';
import { formatTime } from '../lib/utils';
import { deleteLog } from '../lib/api';

const FOOD_EMOJIS = {
  chicken: '🍗', rice: '🍚', salad: '🥗', beef: '🥩', fish: '🐟', salmon: '🐟',
  egg: '🥚', bread: '🍞', pasta: '🍝', pizza: '🍕', burger: '🍔', sandwich: '🥪',
  soup: '🍲', curry: '🍛', noodle: '🍜', sushi: '🍣', fruit: '🍎', apple: '🍎',
  banana: '🍌', orange: '🍊', yogurt: '🥛', milk: '🥛', cheese: '🧀', butter: '🧈',
  vegetable: '🥦', broccoli: '🥦', carrot: '🥕', potato: '🥔', sweet: '🍠',
  coffee: '☕', tea: '🍵', juice: '🧃', water: '💧', cake: '🎂', cookie: '🍪',
  chocolate: '🍫', ice: '🍦', nuts: '🥜', avocado: '🥑', dal: '🍲', lentil: '🍲',
  roti: '🫓', chapati: '🫓', naan: '🫓', biryani: '🍛', kebab: '🥙',
  hummus: '🥙', falafel: '🧆', shawarma: '🥙', dates: '🌴',
};

function getFoodEmoji(foodName) {
  const lower = foodName.toLowerCase();
  for (const [key, emoji] of Object.entries(FOOD_EMOJIS)) {
    if (lower.includes(key)) return emoji;
  }
  return '🍽️';
}

function ConfidenceDot({ confidence }) {
  return (
    <span
      className={`conf-dot conf-${confidence}`}
      title={`Confidence: ${confidence}`}
      aria-label={`Confidence: ${confidence}`}
    />
  );
}

function LogRow({ item, onDelete, onDeleteSuccess }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  const handleDelete = async () => {
    if (!window.confirm(`Remove "${item.food_name}"?`)) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteLog(item.id);
      onDeleteSuccess(item.id);
    } catch (err) {
      setError('Could not remove. Try again.');
      setDeleting(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '12px',
        padding: '10px 16px',
        borderBottom: '1px solid rgba(42,49,34,0.5)',
      }}
    >
      {/* Food emoji */}
      <div
        style={{
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          background: '#1C2117',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '18px',
          flexShrink: 0,
        }}
      >
        {getFoodEmoji(item.food_name)}
      </div>

      {/* Name + time */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            style={{
              fontFamily: '"Inter", sans-serif',
              fontSize: '0.875rem',
              fontWeight: 500,
              color: '#EFFAE0',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {item.food_name}
          </span>
          <ConfidenceDot confidence={item.confidence} />
        </div>
        <div style={{ display: 'flex', gap: '8px', marginTop: '2px', alignItems: 'center' }}>
          <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontSize: '0.7rem', color: '#6E7860' }}>
            {formatTime(item.logged_at)}
          </span>
          <span style={{ fontSize: '0.7rem', color: '#6E7860' }}>·</span>
          <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontSize: '0.7rem', color: '#6E7860' }}>
            {item.grams}g
          </span>
          <span style={{ fontSize: '0.7rem', color: '#6E7860' }}>·</span>
          <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontSize: '0.7rem', color: '#22E3DA' }}>
            P{item.protein}
          </span>
          <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontSize: '0.7rem', color: '#C6F135' }}>
            C{item.carbs}
          </span>
          <span style={{ fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums', fontSize: '0.7rem', color: '#E8C547' }}>
            F{item.fat}
          </span>
        </div>
        {error && <p style={{ color: '#FF3B3B', fontSize: '0.7rem', margin: '4px 0 0' }}>{error}</p>}
      </div>

      {/* Calories */}
      <span
        className="num-sm"
        style={{ color: '#EFFAE0', flexShrink: 0 }}
        aria-label={`${item.calories} calories`}
      >
        {item.calories}
        <span style={{ fontFamily: '"Inter"', fontSize: '0.65rem', color: '#6E7860', fontWeight: 400 }}> kcal</span>
      </span>

      {/* Delete */}
      {onDelete && (
        <button
          className="btn-ghost"
          onClick={handleDelete}
          disabled={deleting}
          aria-label={`Remove ${item.food_name}`}
          style={{ flexShrink: 0, padding: '4px', opacity: deleting ? 0.4 : 1 }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      )}
    </div>
  );
}

/**
 * MealGroup — displays a group of log items under a meal header.
 * Header: "LUNCH · 3 ITEMS · 550 KCAL"
 */
export default function MealGroup({ group, onDeleteItem, readOnly = false }) {
  return (
    <div style={{ marginBottom: '8px' }}>
      {/* Meal header */}
      <div className="meal-header">
        <span>{group.meal}</span>
        <span style={{ color: '#2A3122' }}>·</span>
        <span>{group.items.length} {group.items.length === 1 ? 'ITEM' : 'ITEMS'}</span>
        <span style={{ color: '#2A3122' }}>·</span>
        <span style={{ color: '#C4CDB6', fontFamily: '"Space Grotesk"', fontVariantNumeric: 'tabular-nums' }}>
          {group.totalCals} KCAL
        </span>
      </div>

      {/* Items */}
      <div style={{ background: '#141810', borderRadius: '12px', overflow: 'hidden', border: '1px solid #2A3122' }}>
        {group.items.map((item) => (
          <LogRow
            key={item.id}
            item={item}
            onDelete={!readOnly ? onDeleteItem : null}
            onDeleteSuccess={onDeleteItem}
          />
        ))}
      </div>
    </div>
  );
}
