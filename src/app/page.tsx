'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { ROWS, RowLetter, buildRowSlots, getDrawPool, getAllAvailable } from '@/lib/seatLayout';

type OccupiedType = 'normal' | 'child' | 'special';

// ─────────────────────────────────────────────
// Inline SeatGrid (avoids import path issues in preview)
// ─────────────────────────────────────────────
function SeatGrid({
  occupied,
  highlightKey,
  stageExt,
}: {
  occupied: Record<string, OccupiedType>;
  highlightKey: string | null;
  stageExt: boolean;
}) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <div style={{ minWidth: 'max-content' }}>
        {ROWS.map(row => {
          const slots = buildRowSlots(row as RowLetter, stageExt);
          return (
            <div key={row} style={{ display: 'flex', alignItems: 'center', gap: 3, marginBottom: 4 }}>
              {/* Row label */}
              <div style={{
                fontFamily: "'Share Tech Mono', monospace",
                fontSize: 12, color: '#7a7060',
                width: 18, textAlign: 'center', flexShrink: 0,
              }}>{row}</div>

              {slots.map((slot, i) => {
                if (slot.isGap) {
                  return <div key={i} style={{ width: 30, height: 22, flexShrink: 0 }} />;
                }
                const key = slot.key;
                const occ = occupied[key];
                const isHL = key === highlightKey;

                let bg = '#1a1a2e';
                let border = '1px solid #2a2a45';
                let shadow = 'inset 0 1px 0 rgba(255,255,255,.04)';
                let transform = 'none';
                let animation = 'none';

                if (isHL) {
                  bg = '#ff2d55';
                  border = '1px solid rgba(255,45,85,.9)';
                  shadow = '0 0 12px rgba(255,45,85,.9)';
                  transform = 'scale(1.2)';
                } else if (occ === 'child') {
                  bg = '#c8a000';
                  border = '1px solid rgba(200,160,0,.7)';
                  shadow = '0 0 6px rgba(200,160,0,.5)';
                } else if (occ === 'special') {
                  bg = '#7b00c8';
                  border = '1px solid rgba(123,0,200,.7)';
                  shadow = '0 0 6px rgba(123,0,200,.5)';
                } else if (occ === 'normal') {
                  bg = '#c84b00';
                  border = '1px solid rgba(200,75,0,.7)';
                  shadow = '0 0 6px rgba(200,75,0,.5)';
                }

                return (
                  <div
                    key={i}
                    title={key}
                    style={{
                      width: 30, height: 22,
                      borderRadius: '3px 3px 2px 2px',
                      background: bg,
                      border,
                      boxShadow: shadow,
                      transform,
                      flexShrink: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      transition: 'all .08s',
                      position: 'relative',
                      zIndex: isHL ? 2 : 1,
                    }}
                  >
                    <span style={{
                      fontFamily: "'Share Tech Mono', monospace",
                      fontSize: 8,
                      color: occ || isHL ? 'rgba(255,255,255,.85)' : '#3a3a5a',
                      lineHeight: 1,
                      userSelect: 'none',
                    }}>
                      {slot.seatNumber}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────
export default function Home() {
  const [occupied, setOccupied] = useState<Record<string, OccupiedType>>({});
  const [history, setHistory] = useState<Array<{ key: string; type: OccupiedType }>>([]);
  const [childMode, setChildMode] = useState(false);
  const [specialMode, setSpecialMode] = useState(false);
  const [stageExt, setStageExt] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [highlightKey, setHighlightKey] = useState<string | null>(null);
  const [resultKey, setResultKey] = useState<string | null>(null);
  const [resultType, setResultType] = useState<OccupiedType | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [rollingDisplay, setRollingDisplay] = useState<string>('— —');

  const animRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const highlightRef = useRef<string | null>(null);

  const availableCount = getAllAvailable(occupied, stageExt).length;
  const drawnCount = Object.keys(occupied).length;

  // ── draw logic ──────────────────────────────
  const draw = useCallback(() => {
    if (isDrawing) return;
    const pool = getDrawPool(occupied, stageExt, childMode, specialMode);
    if (pool.length === 0) return;

    setIsDrawing(true);
    setShowModal(false);

    const chosen = pool[Math.floor(Math.random() * pool.length)];
    const type: OccupiedType = childMode ? 'child' : specialMode ? 'special' : 'normal';

    // All available keys for random flashing (including pool + others)
    const allAvail = getAllAvailable(occupied, stageExt);

    // Animation: ~3 seconds total
    // Fast phase: 0–1.5s  → ~60ms intervals
    // Mid phase:  1.5–2.3s → ~120ms intervals
    // Slow phase: 2.3–3.0s → ~220ms intervals
    const schedule: number[] = [];
    let t = 0;
    while (t < 800) { schedule.push(t); t += 100 + Math.random() * 60; }
   // while (t < 2350) { schedule.push(t); t += 110 + Math.random() * 30; }
  //  while (t < 3000) { schedule.push(t); t += 200 + Math.random() * 60; }

    schedule.forEach((time, idx) => {
      const isLast = idx === schedule.length - 1;
      animRef.current = setTimeout(() => {
        if (isLast) {
          // Land
          highlightRef.current = null;
          setHighlightKey(null);
          setRollingDisplay(chosen);
          setOccupied(prev => ({ ...prev, [chosen]: type }));
          setHistory(prev => [...prev, { key: chosen, type }]);
          setResultKey(chosen);
          setResultType(type);
         
          setIsDrawing(false);
          // confetti
          triggerConfetti();
        } else {
          const rnd = allAvail[Math.floor(Math.random() * allAvail.length)];
          highlightRef.current = rnd;
          setHighlightKey(rnd);
          setRollingDisplay(rnd);
        }
      }, time);
    });
  }, [isDrawing, occupied, stageExt, childMode, specialMode]);

  // ── reset ────────────────────────────────────
  const reset = useCallback(() => {
    if (animRef.current) clearTimeout(animRef.current);
    setOccupied({});
    setHistory([]);
    setHighlightKey(null);
    setResultKey(null);
    setResultType(null);
    setRollingDisplay('— —');
    setIsDrawing(false);
    setShowModal(false);
  }, []);

  // ── keyboard ─────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isDrawing) { e.preventDefault(); draw(); }
      if (e.code === 'Escape') setShowModal(false);
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [draw, isDrawing]);

  // ── mutually exclusive toggles ────────────────
  const handleChildToggle = (v: boolean) => { setChildMode(v); if (v) setSpecialMode(false); };
  const handleSpecialToggle = (v: boolean) => { setSpecialMode(v); if (v) setChildMode(false); };

  const canDraw = !isDrawing && getDrawPool(occupied, stageExt, childMode, specialMode).length > 0;

  // badge label
  const badgeLabel = resultType === 'child' ? '♥ Child Seat' : resultType === 'special' ? '★ Special Seat' : 'Standard Seat';
  const badgeColor = resultType === 'child' ? '#c8a000' : resultType === 'special' ? '#a04de0' : '#ff8c42';

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;900&family=Rajdhani:wght@400;500;600;700&family=Share+Tech+Mono&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body {
          background: #050508;
          font-family: 'Rajdhani', sans-serif;
          color: #e8e0d0;
          min-height: 100vh;
        }
        body::before {
          content: '';
          position: fixed; inset: 0;
          background: repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,.07) 2px, rgba(0,0,0,.07) 4px);
          pointer-events: none; z-index: 9998;
        }
        .toggle-track {
          position: absolute; inset: 0; border-radius: 22px;
          cursor: pointer; transition: background .3s, border-color .3s;
        }
        .toggle-track::after {
          content: ''; position: absolute;
          width: 16px; height: 16px; border-radius: 50%;
          top: 2px; left: 2px;
          transition: transform .3s, background .3s;
        }
        @keyframes pulse-chosen {
          0%,100% { box-shadow: 0 0 8px rgba(255,107,0,.6); }
          50% { box-shadow: 0 0 20px rgba(255,107,0,1), 0 0 35px rgba(255,107,0,.4); }
        }
        @keyframes modal-in {
          from { transform: scale(.88); opacity: 0; }
          to   { transform: scale(1);   opacity: 1; }
        }
        @keyframes seat-flash {
          from { transform: scale(1.4); opacity: 0; }
          to   { transform: scale(1);   opacity: 1; }
        }
        #confetti-canvas {
          position: fixed; inset: 0; pointer-events: none; z-index: 9997;
        }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #2a2840; border-radius: 2px; }
      `}</style>

      <canvas id="confetti-canvas" />

      <div style={{ maxWidth: 1060, margin: '0 auto', padding: '18px 16px 60px' }}>

        {/* ── HEADER ── */}
        <header style={{ textAlign: 'center', padding: '18px 0 14px' }}>
         
          <h1 style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 'clamp(1.8rem, 5vw, 3rem)',
            fontWeight: 900,
            background: 'linear-gradient(135deg, #c9a84c 0%, #f0cc6e 40%, #ff2d55 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
            lineHeight: 1.1, letterSpacing: -1,
          }}>JKT48 Theatre Seat Roulette</h1>
          <div style={{ fontSize: 11, letterSpacing: 4, color: '#7a7060', textTransform: 'uppercase', marginTop: 5 }}>
            JKT48 FIGHT
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12, justifyContent: 'center' }}>
            <span style={{ height: 1, width: 70, background: 'linear-gradient(90deg,transparent,#c9a84c)' }} />
            <span style={{ color: '#c9a84c', fontSize: 11 }}>❧</span>
            <span style={{ height: 1, width: 70, background: 'linear-gradient(90deg,#c9a84c,transparent)' }} />
          </div>
        </header>

        {/* ── CONTROL BAR ── */}
        <div style={{
          background: '#0d0d18', border: '1px solid #2a2840', borderRadius: 12,
          padding: '16px 22px', marginTop: 16, position: 'relative', overflow: 'hidden',
        }}>
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 2,
            background: 'linear-gradient(90deg,transparent,#c9a84c,transparent)',
          }} />

          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 24px' }}>

            {/* Toggles */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px 22px', alignItems: 'center', flex: 1 }}>
              <Toggle
                id="child" label="Mode Anak" sub=""
                checked={childMode} onChange={handleChildToggle}
                activeColor="#c8a000" activeBg="#1a1500"
              />
              <Toggle
                id="special" label="Seat Terbaik" sub=""
                checked={specialMode} onChange={handleSpecialToggle}
                activeColor="#a04de0" activeBg="#0f001a"
              />
              <Toggle
                id="stage" label="Cara Meminum Ramune" sub="ada stage extension"
                checked={stageExt} onChange={setStageExt}
                activeColor="#00c8ff" activeBg="#00101a"
              />
            </div>

            {/* Divider */}
            <div style={{ width: 1, height: 40, background: '#2a2840', flexShrink: 0 }} />

            {/* Stats */}
            <div style={{ display: 'flex', gap: 12, flexShrink: 0 }}>
              <StatBox num={drawnCount} label="Drawn" />
              <StatBox num={availableCount} label="Available" />
            </div>

            {/* Divider */}
            <div style={{ width: 1, height: 40, background: '#2a2840', flexShrink: 0 }} />

            {/* Buttons */}
            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexShrink: 0 }}>
              <button
                onClick={draw}
                disabled={!canDraw}
                style={{
                  padding: '11px 32px', border: 'none', borderRadius: 8,
                  background: canDraw
                    ? 'linear-gradient(135deg, #5c1a00, #9c3200)'
                    : 'linear-gradient(135deg,#1a1a20,#252530)',
                  color: canDraw ? '#f0cc6e' : '#7a7060',
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 17, fontWeight: 700, cursor: canDraw ? 'pointer' : 'not-allowed',
                  letterSpacing: 1, position: 'relative', overflow: 'hidden',
                  boxShadow: canDraw ? '0 0 22px rgba(180,60,0,.35), inset 0 1px 0 rgba(255,200,100,.15)' : 'none',
                  transition: 'all .2s',
                }}
              >
                🎲 Draw Seat
              </button>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 9, color: '#7a7060', letterSpacing: 2, textTransform: 'uppercase' }}>or SPACE</div>
              </div>
              <button
                onClick={reset}
                style={{
                  padding: '10px 18px', border: '1px solid #2a2840', borderRadius: 6,
                  background: 'transparent', color: '#7a7060',
                  fontFamily: "'Rajdhani', sans-serif",
                  fontSize: 12, letterSpacing: 2, textTransform: 'uppercase',
                  cursor: 'pointer', transition: 'all .2s',
                }}
                onMouseEnter={e => { (e.target as HTMLElement).style.borderColor = '#ff2d55'; (e.target as HTMLElement).style.color = '#ff2d55'; }}
                onMouseLeave={e => { (e.target as HTMLElement).style.borderColor = '#2a2840'; (e.target as HTMLElement).style.color = '#7a7060'; }}
              >
                ↺ Reset
              </button>
            </div>
          </div>
        </div>

        {/* ── RESULT DISPLAY ── */}
       <div style={{
  background: '#0d0d18', 
  border: '1px solid #2a2840', 
  borderRadius: 12,
  padding: '14px 22px', 
  marginTop: 14,
  display: 'flex', 
  flexDirection: 'column', // Stack elements vertically
  alignItems: 'center',    // Center horizontally
  justifyContent: 'center', // Center vertically
  gap: 12,                 // Adjusted gap for vertical spacing
  position: 'relative', 
  overflow: 'hidden', 
  minHeight: 120,          // Increased height to accommodate the stack
}}>
  {/* Top Accent Line */}
  <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg,transparent,#ff2d55,transparent)' }} />
  
  {/* Label */}
  <div style={{ fontSize: 10, letterSpacing: 3, color: '#7a7060', textTransform: 'uppercase', flexShrink: 0 }}>
    Seat Terpilih
  </div>
  
  {/* Main Value */}
  <div style={{
    fontFamily: "'Share Tech Mono', monospace",
    fontSize:  56,
    color: isDrawing ? '#c9a84c' : (resultKey ? '#ff2d55' : '#7a7060'),
    textShadow: isDrawing ? '0 0 16px rgba(201,168,76,.6)' : (resultKey ? '0 0 22px rgba(255,45,85,.6)' : 'none'),
    letterSpacing: 4, 
    textAlign: 'center', // Added to ensure text inside its own box is centered
    transition: 'all .1s',
  }}>
    {rollingDisplay}
  </div>
  

 

         
          
          </div>
          
        

        {/* ── SEAT MAP ── */}
        <div style={{
          background: '#0d0d18', border: '1px solid #2a2840', borderRadius: 12,
          padding: '20px 22px', marginTop: 14, position: 'relative', overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg,transparent,#00c8ff,transparent)' }} />

          {/* Stage */}
          <div style={{ textAlign: 'center', marginBottom: 18 }}>
            <div style={{
              display: 'inline-block',
              background: 'linear-gradient(180deg,#0f1a2a,#08111e)',
              border: '1px solid rgba(0,200,255,.3)', borderBottom: 'none',
              borderRadius: '6px 6px 0 0', padding: '6px 48px',
              fontFamily: "'Share Tech Mono', monospace",
              fontSize: 11, letterSpacing: 6, color: '#00c8ff',
              textTransform: 'uppercase',
              boxShadow: '0 0 28px rgba(0,200,255,.15), inset 0 0 20px rgba(0,200,255,.05)',
            }}>STAGE</div>
            <div style={{
              height: 8, width: '50%', margin: '0 auto 10px',
              background: 'linear-gradient(90deg,transparent,rgba(0,200,255,.18),transparent)',
              borderRadius: '0 0 4px 4px',
            }} />
          </div>

          <SeatGrid occupied={occupied} highlightKey={highlightKey} stageExt={stageExt} />

          {/* Legend */}
          <div style={{
            display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 16,
            paddingTop: 14, borderTop: '1px solid #2a2840',
          }}>
            {[
              { color: '#1a1a2e', border: '#2a2a45', label: 'Available' },
              { color: '#c84b00', border: '#c84b00', label: 'Occupied' },
              { color: '#c8a000', border: '#c8a000', label: 'Seat Anak' },
              { color: '#7b00c8', border: '#7b00c8', label: 'Seat Terbaik' },
            ].map(l => (
              <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                <div style={{ width: 16, height: 12, borderRadius: 2, background: l.color, border: `1px solid ${l.border}` }} />
                <span style={{ fontSize: 10, color: '#7a7060', letterSpacing: 1, textTransform: 'uppercase' }}>{l.label}</span>
              </div>
            ))}
          </div>
        </div>
         {/* History */}
          
          <div style={{
          background: '#0d0d18', border: '1px solid #2a2840', borderRadius: 12,
          padding: '20px 22px', marginTop: 14, position: 'relative', overflow: 'hidden',
        }}>
          {/* Top Accent Line */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: 'linear-gradient(90deg,transparent,#c84b00,transparent)' }} />
          
          {/* Header Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{
              fontFamily: "'Playfair Display', serif", fontSize: 20,
              color: '#e8e0d0', margin: 0, letterSpacing: 1,
            }}>
              Draw History
            </h2>
            <div style={{ fontSize: 11, color: '#7a7060', letterSpacing: 2, textTransform: 'uppercase' }}>
              Total: <span style={{ color: '#f0cc6e', fontFamily: "'Share Tech Mono', monospace", fontSize: 13 }}>{history.length}</span>
            </div>
          </div>

          {/* Logs Container (Scrollable) */}
          <div style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '8px 6px',
            maxHeight: 140, // Membatasi tinggi agar bisa di-scroll
            overflowY: 'auto',
            paddingRight: 4, // Ruang untuk scrollbar
          }}>
            {history.length === 0 ? (
              <div style={{ width: '100%', textAlign: 'center', padding: '20px 0', fontSize: 12, color: '#5a5040', fontStyle: 'italic' }}>
                Belum ada seat yang diundi...
              </div>
            ) : (
              history.map((h, i) => (
                <span key={i} style={{
                  fontFamily: "'Share Tech Mono', monospace", fontSize: 13,
                  padding: '4px 12px', borderRadius: 20,
                  background: h.type === 'child' ? 'rgba(200,160,0,.15)' : h.type === 'special' ? 'rgba(123,0,200,.15)' : 'rgba(200,75,0,.15)',
                  border: `1px solid ${h.type === 'child' ? 'rgba(200,160,0,.35)' : h.type === 'special' ? 'rgba(123,0,200,.35)' : 'rgba(200,75,0,.35)'}`,
                  color: h.type === 'child' ? '#f0cc6e' : h.type === 'special' ? '#d88cff' : '#ffb480',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {h.key}
                </span>
              ))
            )}
          </div>
        </div>
      </div>
      

      {/* ── MODAL ── */}
      {showModal && resultKey && (
        <div
          onClick={() => setShowModal(false)}
          style={{
            position: 'fixed', inset: 0, background: 'rgba(0,0,0,.82)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            zIndex: 1000, animation: 'modal-in .25s ease forwards',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: '#0f0f18', border: '1px solid #2a2840', borderRadius: 16,
              padding: '40px 64px', textAlign: 'center', position: 'relative', overflow: 'hidden',
              animation: 'modal-in .3s ease forwards',
            }}
          >
            <div style={{
              position: 'absolute', inset: 0,
              background: 'radial-gradient(ellipse at center, rgba(255,107,0,.1), transparent 70%)',
              pointerEvents: 'none',
            }} />
            <div style={{ fontSize: 10, letterSpacing: 5, color: '#7a7060', textTransform: 'uppercase' }}>Seat Drawn</div>
            <div style={{
              fontFamily: "'Share Tech Mono', monospace",
              fontSize: 80, color: '#ff2d55',
              textShadow: '0 0 40px rgba(255,45,85,.8), 0 0 80px rgba(255,45,85,.3)',
              lineHeight: 1, margin: '10px 0',
              animation: 'seat-flash .35s ease forwards',
            }}>{resultKey}</div>
            <div style={{ fontSize: 13, letterSpacing: 3, color: badgeColor, marginBottom: 18 }}>{badgeLabel}</div>
            <button
              onClick={() => setShowModal(false)}
              style={{
                fontSize: 11, letterSpacing: 2, color: '#7a7060', textTransform: 'uppercase',
                cursor: 'pointer', padding: '8px 20px',
                border: '1px solid #2a2840', borderRadius: 4, background: 'none',
                transition: 'all .2s',
              }}
            >✕ Close</button>
          </div>
        </div>
      )}
    </>
  );
}

// ─────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────
function Toggle({
  id, label, sub, checked, onChange, activeColor, activeBg,
}: {
  id: string; label: string; sub: string;
  checked: boolean; onChange: (v: boolean) => void;
  activeColor: string; activeBg: string;
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
      <div>
        <div style={{ fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: '#e8e0d0', whiteSpace: 'nowrap' }}>{label}</div>
        <div style={{ fontSize: 9, color: '#7a7060', marginTop: 1 }}>{sub}</div>
      </div>
      <label htmlFor={id} style={{ position: 'relative', width: 42, height: 22, flexShrink: 0, cursor: 'pointer', display: 'block' }}>
        <input
          id={id} type="checkbox" checked={checked}
          onChange={e => onChange(e.target.checked)}
          style={{ opacity: 0, width: 0, height: 0, position: 'absolute' }}
        />
        <div style={{
          position: 'absolute', inset: 0, borderRadius: 22,
          background: checked ? activeBg : '#111120',
          border: `1px solid ${checked ? activeColor : '#2a2840'}`,
          transition: 'all .3s',
        }}>
          <div style={{
            position: 'absolute',
            width: 16, height: 16, borderRadius: '50%',
            top: 2, left: checked ? 22 : 2,
            background: checked ? activeColor : '#3a3850',
            transition: 'left .3s, background .3s',
          }} />
        </div>
      </label>
    </div>
  );
}

function StatBox({ num, label }: { num: number; label: string }) {
  return (
    <div style={{
      background: '#07070f', border: '1px solid #2a2840',
      borderRadius: 6, padding: '8px 14px', textAlign: 'center',
    }}>
      <div style={{ fontFamily: "'Share Tech Mono', monospace", fontSize: 22, color: '#f0cc6e', lineHeight: 1 }}>{num}</div>
      <div style={{ fontSize: 9, color: '#7a7060', letterSpacing: 1.5, marginTop: 3, textTransform: 'uppercase' }}>{label}</div>
    </div>
  );
}

// ─────────────────────────────────────────────
// Confetti
// ─────────────────────────────────────────────
function triggerConfetti() {
  const canvas = document.getElementById('confetti-canvas') as HTMLCanvasElement | null;
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const pieces = Array.from({ length: 70 }, () => ({
    x: Math.random() * canvas.width,
    y: -10,
    r: Math.random() * 6 + 3,
    d: Math.random() * 4 + 2,
    color: ['#c9a84c','#ff2d55','#00c8ff','#ff6b00','#f0cc6e','#a04de0'][Math.floor(Math.random()*6)],
    tiltAngle: 0,
    tiltSpeed: Math.random() * 0.1 + 0.05,
  }));

  let frame = 0;
  function loop() {
    ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
    pieces.forEach(p => {
      p.tiltAngle += p.tiltSpeed;
      p.y += p.d;
      p.x += Math.sin(p.tiltAngle) * 2;
      const tilt = Math.sin(p.tiltAngle) * 15;
      ctx!.beginPath();
      ctx!.lineWidth = p.r / 2;
      ctx!.strokeStyle = p.color;
      ctx!.moveTo(p.x + tilt + p.r / 4, p.y);
      ctx!.lineTo(p.x + tilt, p.y + tilt + p.r / 4);
      ctx!.stroke();
    });
    frame++;
    if (frame < 90) requestAnimationFrame(loop);
    else ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
  }
  loop();
}
