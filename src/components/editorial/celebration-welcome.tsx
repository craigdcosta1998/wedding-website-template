'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import styles from './celebrations.module.css';

const colors = ['#c6284f', '#f26b38', '#f4c430', '#52a866', '#22a6a1', '#3977c3', '#8760b5', '#ef6aa6'];
const confettiPieces = Array.from({ length: 80 }, (_, index) => {
  const angle = index * 2.39996;
  const distance = 70 + (index % 8) * 26;
  return {
    delay: (index % 12) * 22,
    duration: 2250 + (index % 5) * 100,
    burstX: Math.cos(angle) * distance,
    burstY: Math.sin(angle) * distance,
    burstSpin: (index % 2 === 0 ? 1 : -1) * (110 + index * 4),
    spin: (index % 2 === 0 ? 1 : -1) * (360 + index * 11),
    color: colors[index % colors.length],
  };
});
const champagneJets = Array.from({ length: 9 }, (_, index) => ({
  angle: -72 + index * 18,
  x: Math.sin((-72 + index * 18) * (Math.PI / 180)) * 105,
  y: -68 - (index % 3) * 14,
  delay: index * 32,
}));
const champagneDrops = Array.from({ length: 7 }, (_, index) => ({
  offset: (index - 3) * 8,
  fall: 72 + (index % 4) * 24,
  delay: index * 48,
}));

export function CelebrationWelcome() {
  const [burst, setBurst] = useState(0);
  const [popped, setPopped] = useState(false);
  const [reducedMotionNotice, setReducedMotionNotice] = useState(false);
  const [bottleOrigin, setBottleOrigin] = useState({ x: 0, y: 0 });
  const [confettiOrigin, setConfettiOrigin] = useState({ x: 0, y: 0 });
  const bottle = useRef<HTMLSpanElement>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const popTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timeout.current) clearTimeout(timeout.current);
    if (popTimeout.current) clearTimeout(popTimeout.current);
    if (noticeTimeout.current) clearTimeout(noticeTimeout.current);
  }, []);

  function celebrate() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setReducedMotionNotice(true);
      if (noticeTimeout.current) clearTimeout(noticeTimeout.current);
      noticeTimeout.current = setTimeout(() => setReducedMotionNotice(false), 3000);
      return;
    }
    setReducedMotionNotice(false);
    if (noticeTimeout.current) clearTimeout(noticeTimeout.current);
    const bounds = bottle.current?.getBoundingClientRect();
    if (bounds) setBottleOrigin({ x: bounds.left + bounds.width * 0.82, y: bounds.top + bounds.height * 0.13 });
    setConfettiOrigin({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    setBurst(previous => previous + 1);
    setPopped(false);
    if (timeout.current) clearTimeout(timeout.current);
    if (popTimeout.current) clearTimeout(popTimeout.current);
    popTimeout.current = setTimeout(() => setPopped(true), 1500);
    timeout.current = setTimeout(() => {
      setBurst(0);
      setPopped(false);
    }, 4450);
  }

  return <>
    <div className={styles.welcomeAction}>
      <button className={styles.celebrationWelcome} type="button" onClick={celebrate}>
        Click to start celebrating early
        <span ref={bottle} className={`${styles.champagneSymbol} ${burst > 0 ? styles.champagneSymbolVibrating : ''}`} aria-hidden="true">
          <svg viewBox="0 0 40 48" focusable="false">
            <defs>
              <linearGradient id="celebration-bottle-glass" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0" stopColor="#0c3929" />
                <stop offset=".4" stopColor="#286748" />
                <stop offset="1" stopColor="#12432f" />
              </linearGradient>
            </defs>
            <g transform="rotate(38 20 24)">
              <path d="M15 14V7c0-2.8 2-4.5 6-4.5S27 4.2 27 7v7c0 3.2 7 5.8 7 11v12.5c0 4-2.2 6-6.2 6H14.2C10.2 43.5 8 41.5 8 37.5V25c0-5.2 7-7.8 7-11Z" fill="url(#celebration-bottle-glass)" stroke="#0a3325" strokeWidth="1.1" />
              <path d="M10.2 28v9c0 2.6 1.4 3.8 4 3.8" fill="none" stroke="#6d9c78" strokeWidth="1" opacity=".6" />
              <path d="M15.5 6h11v8.5h-11z" fill="#c59a4d" stroke="#876634" strokeWidth=".7" />
              <path d="M17 6.4v7.8m3-7.8v7.8m3-7.8v7.8m3-7.8v7.8M15.7 9h10.6m-10.6 2.5h10.6" fill="none" stroke="#ecd58e" strokeWidth=".55" />
              <rect x="11.5" y="23" width="19" height="11" rx="2" fill="#f0e6cc" stroke="#d2bd89" strokeWidth=".7" />
              <path d="M13 25h16" fill="none" stroke="#fff9e9" strokeWidth=".8" opacity=".75" />
              {!popped && <rect className={styles.champagneBottleCork} x="18" y="1" width="6" height="3.8" rx="1.7" fill="#a9784e" stroke="#62432e" strokeWidth=".7" />}
            </g>
          </svg>
        </span>
      </button>
      {reducedMotionNotice && <span className={styles.celebrationStatus} role="status">Celebration started.</span>}
    </div>
    {burst > 0 && <>
      <div key={`confetti-${burst}`} className={styles.confettiLayer} aria-hidden="true">
        {confettiPieces.map((piece, index) => <span key={index} className={styles.confettiPiece} style={{
          left: `${confettiOrigin.x}px`,
          top: `${confettiOrigin.y}px`,
          animationDelay: `${1550 + piece.delay}ms`,
          animationDuration: `${piece.duration}ms`,
          backgroundColor: piece.color,
          '--confetti-burst-x': `${piece.burstX}px`,
          '--confetti-burst-y': `${piece.burstY}px`,
          '--confetti-fall-x': `${(((index * 37 + 13) % 100) / 99) * window.innerWidth - confettiOrigin.x}px`,
          '--confetti-burst-spin': `${piece.burstSpin}deg`,
          '--confetti-spin': `${piece.spin}deg`,
        } as CSSProperties} />)}
      </div>
      <div key={`champagne-${burst}`} className={styles.champagneLayer} aria-hidden="true">
        {champagneJets.map((jet, index) => <span key={index} className={styles.champagneJet} style={{
          left: `${bottleOrigin.x}px`,
          top: `${bottleOrigin.y}px`,
          animationDelay: `${1500 + jet.delay}ms`,
          '--champagne-angle': `${jet.angle}deg`,
          '--champagne-x': `${jet.x}px`,
          '--champagne-y': `${jet.y}px`,
        } as CSSProperties} />)}
        {champagneDrops.map((drop, index) => <span key={`drop-${index}`} className={styles.champagneDrop} style={{
          left: `${bottleOrigin.x + drop.offset}px`,
          top: `${bottleOrigin.y + 18}px`,
          animationDelay: `${1620 + drop.delay}ms`,
          '--champagne-fall': `${drop.fall}px`,
        } as CSSProperties} />)}
        <span className={styles.champagneCork} style={{
          left: `${bottleOrigin.x}px`, top: `${bottleOrigin.y}px`, animationDelay: '1500ms',
        }} />
      </div>
    </>}
  </>;
}
