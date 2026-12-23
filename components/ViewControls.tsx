'use client';

import { useEffect, useState } from 'react';
import { Focus, Moon, Sun, Type } from 'lucide-react';

/** Applies saved theme/focus before first paint (rendered in <head>) to avoid a flash. */
export const PREFS_SCRIPT = `try{var d=document.documentElement,t=localStorage.getItem('clearn:theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))d.dataset.theme='dark';if(localStorage.getItem('clearn:focus')==='1')d.dataset.focus='1';var z=localStorage.getItem('clearn:codesize');if(z)d.style.setProperty('--code-size',z+'px')}catch(e){}`;

const CODE_SIZES = [12, 14, 16, 18];

export function ViewControls({ withFocus = false, inline = false }: { withFocus?: boolean; inline?: boolean }) {
  const [dark, setDark] = useState(false);
  const [focus, setFocus] = useState(false);
  const [size, setSize] = useState(14);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark');
    setFocus(document.documentElement.dataset.focus === '1');
    setSize(Number(localStorage.getItem('clearn:codesize')) || 14);
  }, []);

  function cycleSize() {
    const next = CODE_SIZES[(CODE_SIZES.indexOf(size) + 1) % CODE_SIZES.length];
    setSize(next);
    document.documentElement.style.setProperty('--code-size', `${next}px`);
    localStorage.setItem('clearn:codesize', String(next));
  }

  function toggleDark() {
    const next = !dark;
    setDark(next);
    if (next) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
    localStorage.setItem('clearn:theme', next ? 'dark' : 'light');
  }
  function toggleFocus() {
    const next = !focus;
    setFocus(next);
    if (next) document.documentElement.dataset.focus = '1'; else delete document.documentElement.dataset.focus;
    localStorage.setItem('clearn:focus', next ? '1' : '0');
  }

  return (
    <div className={`view-controls ${inline ? 'inline' : ''}`}>
      {withFocus && (
        <button onClick={toggleFocus} aria-pressed={focus} title={focus ? 'Exit focus mode' : 'Focus mode: hide side panels'}>
          <Focus size={16} /> <span className="lbl">{focus ? 'Exit focus' : 'Focus'}</span>
        </button>
      )}
      <button onClick={cycleSize} title={`Code font size: ${size}px (click to change)`} aria-label={`Code font size ${size} pixels, change`}>
        <Type size={16} /> <span className="lbl">{size}px</span>
      </button>
      <button onClick={toggleDark} aria-pressed={dark} title={dark ? 'Switch to light theme' : 'Switch to dark theme'}>
        {dark ? <Sun size={16} /> : <Moon size={16} />} <span className="lbl">{dark ? 'Light' : 'Dark'}</span>
      </button>
    </div>
  );
}
