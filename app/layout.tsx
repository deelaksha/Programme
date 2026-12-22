import type { Metadata } from 'next';
import './globals.css';
import { PREFS_SCRIPT } from '@/components/ViewControls';

export const metadata: Metadata = {
  title: 'Learn C — headers, main and data types',
  description: 'Interactive C programming lessons with editable, runnable examples.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} /></head>
      <body>{children}</body>
    </html>
  );
}
