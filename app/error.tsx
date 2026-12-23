'use client';

import Link from 'next/link';
import { useEffect } from 'react';

/** Shown instead of a blank page if something on a page throws while rendering. */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className="status-page" role="alert">
      <span className="logo">C</span>
      <h1>Something went wrong on this page</h1>
      <p>{typeof navigator !== 'undefined' && !navigator.onLine ? 'You seem to be offline. Reconnect and try again.' : 'Try again; if it keeps happening, go back to the course outline.'}</p>
      <div className="status-actions">
        <button className="btn-primary" onClick={reset}>Try again</button>
        <Link href="/#lessons" className="btn-secondary">Course outline</Link>
      </div>
    </main>
  );
}
