import Link from 'next/link';
import { Dumbbell } from 'lucide-react';
import { PracticeIndex } from '@/components/PracticeIndex';
import { practiceTopics } from '@/lib/practiceIndex';

export const metadata = { title: 'Practice programs · Learn C', description: 'C programs to write yourself, by topic and difficulty, each checked with gcc.', alternates: { canonical: '/practice' } };

export default function PracticePage() {
  const topics = practiceTopics();
  return (
    <div className="types-page">
      <header className="types-hero">
        <span className="types-hero-icon"><Dumbbell size={30} /></span>
        <div>
          <h1>Practice programs</h1>
          <p>{topics.reduce((n, t) => n + t.items.length, 0)} programs to write yourself, grouped by topic and difficulty. Each one is compiled with gcc and run on several test inputs when you press Check; the expected outputs come from running a reference solution. For longer programs that combine several topics, try the <Link href="/projects">guided projects</Link>.</p>
        </div>
      </header>
      <PracticeIndex topics={topics} />
    </div>
  );
}
