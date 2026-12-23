'use client';

import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';

const SPEEDS = [{ ms: 1400, label: 'Slow' }, { ms: 700, label: 'Normal' }, { ms: 300, label: 'Fast' }];

/**
 * The one control bar every step-by-step visual uses: play/pause, back, next, restart, speed and a slider.
 * Arrow keys step when the bar has focus. Playback stops at the last step; with reduced motion it does not autoplay.
 */
export function StepControls({ step, count, onStep, label = 'Step' }: { step: number; count: number; onStep: (i: number) => void; label?: string }) {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const last = Math.max(0, count - 1);

  useEffect(() => {
    if (!playing) return;
    if (step >= last) { setPlaying(false); return; }
    const t = setTimeout(() => onStep(step + 1), SPEEDS[speed].ms);
    return () => clearTimeout(t);
  }, [playing, step, last, speed, onStep]);

  const play = () => {
    if (step >= last) onStep(0);
    setPlaying(p => !p);
  };
  return (
    <div className="stepbar" role="group" aria-label={`${label} controls`}
      onKeyDown={e => {
        if (e.key === 'ArrowRight' && step < last) { e.preventDefault(); onStep(step + 1); }
        if (e.key === 'ArrowLeft' && step > 0) { e.preventDefault(); onStep(step - 1); }
      }}>
      <button className="ghost" onClick={() => { setPlaying(false); onStep(0); }} disabled={step === 0} aria-label="Restart"><RotateCcw size={14} /></button>
      <button className="ghost" onClick={() => { setPlaying(false); onStep(step - 1); }} disabled={step === 0} aria-label="Previous step"><ChevronLeft size={15} /></button>
      <button className="stepbar-play" onClick={play} disabled={count < 2} aria-label={playing ? 'Pause' : step >= last ? 'Replay' : 'Play'}>
        {playing ? <Pause size={14} /> : <Play size={14} />} <span>{playing ? 'Pause' : step >= last && count > 1 ? 'Replay' : 'Play'}</span>
      </button>
      <button className="ghost" onClick={() => { setPlaying(false); onStep(step + 1); }} disabled={step >= last} aria-label="Next step"><ChevronRight size={15} /></button>
      <span className="stepbar-count" aria-live="polite">{label} {Math.min(step + 1, count)} of {count}</span>
      <input type="range" min={0} max={last} value={Math.min(step, last)} onChange={e => { setPlaying(false); onStep(+e.target.value); }} aria-label={label} />
      <label className="stepbar-speed">Speed{' '}
        <select value={speed} onChange={e => setSpeed(+e.target.value)}>{SPEEDS.map((s, i) => <option key={s.label} value={i}>{s.label}</option>)}</select>
      </label>
    </div>
  );
}
