import type { Metadata } from 'next';
import './globals.css';
import { SearchDialog } from '@/components/Search';
import { SITE_URL } from '@/lib/site';
import { PREFS_SCRIPT } from '@/components/ViewControls';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Learn C — headers, main and data types',
  description: 'Interactive C programming lessons with editable, runnable examples: headers, main, bits and bytes, every basic data type and conversions.',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Learn C', title: 'Learn C by running it', description: 'Interactive C lessons with editable, runnable examples.', url: '/' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} /></head>
      <body>{children}<SearchDialog /></body>
    </html>
  );
}
