import Link from 'next/link';
import { SearchButton } from '@/components/Search';

export const metadata = { title: 'Page not found · Learn C', robots: { index: false } };

export default function NotFound() {
  return (
    <main className="status-page">
      <span className="logo">C</span>
      <h1>This page does not exist</h1>
      <p>The link may be old or mistyped. Search for the topic, or start from the course outline.</p>
      <div className="status-actions">
        <SearchButton />
        <Link href="/#lessons" className="btn-primary">Course outline</Link>
      </div>
    </main>
  );
}
