import Link from 'next/link';
import { Hammer } from 'lucide-react';
import { BuildLab } from '@/components/BuildLab';

export const metadata = {
  title: 'Compile and link lab · Learn C',
  description: 'A three-file C project taken through every stage of gcc: preprocessing, compilation, assembly, object files, linking and execution, with nm, readelf and objdump, and the errors each mistake causes.',
  alternates: { canonical: '/labs/build' },
};

/** /labs/build: the compile-and-link lab. */
export default function BuildLabPage() {
  return (
    <div className="types-page">
      <header className="types-hero">
        <span className="types-hero-icon"><Hammer size={30} /></span>
        <div>
          <h1>Compile and link lab</h1>
          <p>Follow <code>main.c</code>, <code>math_utils.c</code> and <code>math_utils.h</code> through all eight stages, from source text to a running program. Pick a scenario to switch on a typical mistake, or edit the files yourself, and see which stage reports it. Background: <Link href="/learn/headers/from-source-code-to-a-program">From source code to a program</Link> and <Link href="/learn/modular-c/separate-compilation-and-object-files">Separate compilation</Link>. Reference platform: gcc on Linux x86-64, C17.</p>
        </div>
      </header>
      <BuildLab />
    </div>
  );
}
