import React, { useEffect, useRef } from 'react';
import { ringMetrics, deltaLabel } from '../lib/utils';

const RADIUS = 78;
const STROKE_WIDTH = 10;
const LAP_STROKE_WIDTH = 5;
const SIZE = (RADIUS + STROKE_WIDTH) * 2 + 4;
const CX = SIZE / 2;
const CY = SIZE / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * CalorieRing — SVG circular progress ring.
 * - 0–100%: lime gradient stroke
 * - >100%:  full red ring + second lap (dashed, thinner) showing overflow
 * - Animates stroke-dashoffset transitions smoothly
 * - Center shows calorie total and "X kcal over/under" pill
 */
export default function CalorieRing({ total = 0, goal = 2000 }) {
  const primaryRef = useRef(null);
  const lapRef = useRef(null);

  const metrics = ringMetrics(total, goal, RADIUS);
  const isOver  = metrics.isOver;

  // Animate stroke transitions
  useEffect(() => {
    if (primaryRef.current) {
      const dash = metrics.primaryDash;
      primaryRef.current.style.strokeDashoffset = CIRCUMFERENCE - dash;
    }
    if (lapRef.current) {
      const dash = metrics.lapDash || 0;
      lapRef.current.style.strokeDashoffset = CIRCUMFERENCE - dash;
    }
  }, [metrics.primaryDash, metrics.lapDash]);

  const delta     = deltaLabel(total, goal);
  const isUnder   = !isOver;
  const glowColor = isOver ? 'rgba(255,59,59,0.3)' : 'rgba(198,241,53,0.2)';
  const remaining = Math.max(0, goal - total);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 0,
        position: 'relative',
      }}
      aria-label={`Calorie ring: ${total} of ${goal} calories consumed. ${delta}`}
      role="img"
    >
      {/* Ambient glow behind ring */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: `${SIZE * 0.8}px`,
          height: `${SIZE * 0.8}px`,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
          transition: 'background 0.6s ease',
          pointerEvents: 'none',
        }}
      />

      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        style={{ overflow: 'visible' }}
      >
        <defs>
          <linearGradient id="limeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="#C6F135" />
            <stop offset="100%" stopColor="#8FE010" />
          </linearGradient>
          <linearGradient id="dangerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%"   stopColor="#FF3B3B" />
            <stop offset="100%" stopColor="#E62E2E" />
          </linearGradient>
          {isOver && (
            <filter id="dangerGlow">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          )}
        </defs>

        {/* Track (background ring) */}
        <circle
          cx={CX}
          cy={CY}
          r={RADIUS}
          fill="none"
          stroke="#1C2117"
          strokeWidth={STROKE_WIDTH}
        />

        {/* Primary fill ring */}
        <circle
          ref={primaryRef}
          cx={CX}
          cy={CY}
          r={RADIUS}
          fill="none"
          stroke={isOver ? 'url(#dangerGrad)' : 'url(#limeGrad)'}
          strokeWidth={STROKE_WIDTH}
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={CIRCUMFERENCE}
          style={{
            transform: 'rotate(-90deg)',
            transformOrigin: `${CX}px ${CY}px`,
            transition: 'stroke-dashoffset 0.6s ease, stroke 0.4s ease',
            filter: isOver ? 'url(#dangerGlow)' : 'none',
          }}
        />

        {/* Overflow lap ring (second pass, dashed + thinner) */}
        {isOver && (
          <circle
            ref={lapRef}
            cx={CX}
            cy={CY}
            r={RADIUS + LAP_STROKE_WIDTH + 2}
            fill="none"
            stroke="url(#dangerGrad)"
            strokeWidth={LAP_STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={`${CIRCUMFERENCE * 0.06} ${CIRCUMFERENCE * 0.04}`}
            strokeDashoffset={CIRCUMFERENCE}
            style={{
              transform: 'rotate(-90deg)',
              transformOrigin: `${CX}px ${CY}px`,
              transition: 'stroke-dashoffset 0.6s ease',
              opacity: 0.7,
            }}
          />
        )}
      </svg>

      {/* Center content — positioned absolutely over the ring */}
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '2px',
          pointerEvents: 'none',
          width: `${RADIUS * 1.4}px`,
        }}
      >
        <span
          className="num-xl"
          style={{ color: isOver ? '#FF3B3B' : '#EFFAE0', transition: 'color 0.4s ease' }}
          aria-hidden="true"
        >
          {total.toLocaleString()}
        </span>
        <span
          className="label-caps"
          style={{ color: '#6E7860' }}
          aria-hidden="true"
        >
          kcal
        </span>

        {/* Delta pill */}
        <span
          className={`pill ${isOver ? 'pill-danger' : 'pill-under'}`}
          style={{ marginTop: '6px', fontSize: '0.7rem', transition: 'all 0.4s ease' }}
          aria-hidden="true"
        >
          {isUnder ? `${remaining.toLocaleString()} left` : delta}
        </span>
      </div>
    </div>
  );
}
