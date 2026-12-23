import type { Metadata } from 'next';
import './globals.css';
import { SearchDialog } from '@/components/Search';
import { SITE_URL } from '@/lib/site';
import { PREFS_SCRIPT } from '@/components/ViewControls';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'Learn C — the complete core C course, interactive',
  description: 'An interactive C17 course from your first program to pointers, structures, dynamic memory, files and debugging: runnable examples, step-by-step traces, practice programs checked with gcc, and guided projects.',
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Learn C', title: 'Learn C by running it', description: 'The complete core C course: runnable examples, step-through traces, practice programs and guided projects.', url: '/' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} /></head>
      <body>{children}<SearchDialog /></body>
    </html>
  );
}
