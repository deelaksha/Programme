'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { CornerDownLeft, Search as SearchIcon, X } from 'lucide-react';
import { grouped, search, type Entry } from '@/lib/search';

const OPEN_EVENT = 'clearn:search';

/** Opens the search dialog from anywhere (buttons, menus). */
export const openSearch = () => window.dispatchEvent(new Event(OPEN_EVENT));

let indexPromise: Promise<Entry[]> | null = null;
const loadIndex = () => {
  indexPromise ??= fetch('/search-index.json').then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .catch(e => { indexPromise = null; throw e; });
  return indexPromise;
};

export function SearchButton({ compact = false }: { compact?: boolean }) {
  const [mac, setMac] = useState(false);
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), []);
  return (
    <button className={`search-btn ${compact ? 'compact' : ''}`} onClick={openSearch} aria-label={compact ? 'Search' : undefined} title="Search the course (Ctrl+K)" aria-keyshortcuts="Control+K Meta+K">
      <SearchIcon size={15} aria-hidden /> {!compact && <span className="lbl">Search</span>}
      {!compact && <kbd aria-hidden>{mac ? '⌘' : 'Ctrl'} K</kbd>}
    </button>
  );
}

/** The Ctrl/Cmd+K dialog. Mounted once in the root layout. */
export function SearchDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [index, setIndex] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const show = () => { returnFocus.current = document.activeElement as HTMLElement; setOpen(true); };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); show(); }
      else if (e.key === '/' && !open && !(e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) { e.preventDefault(); show(); }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener(OPEN_EVENT, show);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener(OPEN_EVENT, show); };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    setFailed(false);
    loadIndex().then(setIndex, () => setFailed(true));
    requestAnimationFrame(() => inputRef.current?.select());
    document.body.classList.add('editor-open');
    return () => document.body.classList.remove('editor-open');
  }, [open]);

  const groups = useMemo(() => (index && q.trim() ? grouped(search(index, q)) : []), [index, q]);
  const flat = groups.flatMap(g => g.items);
  useEffect(() => setSel(0), [q]);
  useEffect(() => { listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [sel]);

  function close() {
    setOpen(false);
    returnFocus.current?.focus?.();
  }
  function go(e: Entry) {
    setOpen(false);
    router.push(e.h);
  }
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(s + 1, flat.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter' && flat[sel]) { e.preventDefault(); go(flat[sel]); }
    else if (e.key === 'Tab') e.preventDefault();   // focus stays in the dialog
  }

  if (!open) return null;
  let i = -1;
  return (
    <div className="search-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
      <div className="search-dialog" role="dialog" aria-modal="true" aria-label="Search the course" onKeyDown={onKeyDown}>
        <div className="search-input">
          <SearchIcon size={18} aria-hidden />
          <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} placeholder="Search lessons, functions, specifiers, types… e.g. printf, %zu, <<"
            role="combobox" aria-expanded={flat.length > 0} aria-controls="search-results" aria-activedescendant={flat[sel] ? `sr-${sel}` : undefined}
            aria-autocomplete="list" autoComplete="off" spellCheck={false} />
          <button className="search-close" onClick={close} aria-label="Close search"><X size={16} /></button>
        </div>
        <div className="search-results" id="search-results" role="listbox" ref={listRef} aria-label="Results">
          {failed ? <p className="search-empty">Search could not be loaded. Check your connection and try again.</p>
            : !index ? <p className="search-empty">Loading…</p>
            : !q.trim() ? <p className="search-empty">Type a name, symbol or topic. Punctuation works: <code>%zu</code>, <code>|</code>, <code>&lt;&lt;</code>, <code>#include</code>.</p>
            : !flat.length ? <p className="search-empty">Nothing matches <b>{q}</b>.</p>
            : groups.map(g => (
              <div key={g.kind} role="group" aria-label={g.kind}>
                <div className="search-group">{g.kind}</div>
                {g.items.map(e => {
                  i++;
                  const n = i;
                  return (
                    <div key={e.h + e.t} id={`sr-${n}`} role="option" aria-selected={n === sel} className="search-item"
                      onMouseMove={() => setSel(n)} onClick={() => go(e)}>
                      <span className="search-title">{e.t}</span>
                      <span className="search-sub">{e.s}</span>
                      {n === sel && <CornerDownLeft size={14} className="search-enter" aria-hidden />}
                    </div>
                  );
                })}
              </div>
            ))}
        </div>
        <div className="search-foot" aria-hidden><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
      </div>
    </div>
  );
}
