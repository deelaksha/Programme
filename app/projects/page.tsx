import { Hammer } from 'lucide-react';
import { ProjectIndex } from '@/components/PracticeIndex';
import { projectEntries } from '@/lib/practiceIndex';

export const metadata = { title: 'Guided projects · Learn C', description: 'Complete C programs built step by step, with test cases checked by gcc.', alternates: { canonical: '/projects' } };

export default function ProjectsPage() {
  const projects = projectEntries();
  return (
    <div className="types-page">
      <header className="types-hero">
        <span className="types-hero-icon" style={{ background: '#364fc7' }}><Hammer size={30} /></span>
        <div>
          <h1>Guided projects</h1>
          <p>{projects.length} complete programs, each with a problem statement, requirements, the concepts it uses, a step-by-step plan, test cases checked by gcc, error scenarios, ideas for improvements and a full working solution you can run and edit.</p>
        </div>
      </header>
      <ProjectIndex projects={projects} />
    </div>
  );
}
