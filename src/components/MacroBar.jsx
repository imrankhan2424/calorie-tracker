import React from 'react';

/**
 * MacroBar — segmented progress bar for protein/carbs/fat.
 * Shows actual vs goal with color-coded segments.
 */
function MacroSegment({ label, value, goal, color, colorClass }) {
  const pct = goal > 0 ? Math.min((value / goal) * 100, 100) : 0;

  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '6px' }}>
        <span className="label-caps" style={{ fontSize: '0.6rem' }}>{label}</span>
        <span style={{ fontFamily: '"Space Grotesk", sans-serif', fontVariantNumeric: 'tabular-nums', fontSize: '0.75rem', fontWeight: 600, color: '#EFFAE0' }}>
          {value}<span style={{ color: '#6E7860', fontWeight: 400 }}>/{goal}g</span>
        </span>
      </div>
      {/* Track */}
      <div style={{ height: '5px', borderRadius: '3px', background: '#1C2117', overflow: 'hidden' }}>
        <div
          className={colorClass}
          style={{
            height: '100%',
            width: `${pct}%`,
            borderRadius: '3px',
            transition: 'width 0.5s ease',
          }}
        />
      </div>
    </div>
  );
}

export default function MacroBar({ totals, goals }) {
  const { protein = 0, carbs = 0, fat = 0 } = totals;
  const { goal_protein = 0, goal_carbs = 0, goal_fat = 0 } = goals;

  return (
    <div
      style={{
        display: 'flex',
        gap: '16px',
        padding: '14px 0 4px',
      }}
      aria-label={`Macros: protein ${protein}g of ${goal_protein}g, carbs ${carbs}g of ${goal_carbs}g, fat ${fat}g of ${goal_fat}g`}
    >
      <MacroSegment
        label="Protein"
        value={protein}
        goal={goal_protein}
        colorClass="macro-protein"
      />
      <MacroSegment
        label="Carbs"
        value={carbs}
        goal={goal_carbs}
        colorClass="macro-carbs"
      />
      <MacroSegment
        label="Fat"
        value={fat}
        goal={goal_fat}
        colorClass="macro-fat"
      />
    </div>
  );
}
