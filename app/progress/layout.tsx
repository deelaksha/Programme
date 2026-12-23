import { CourseShell } from '@/components/CourseShell';

export const metadata = { title: 'Your progress · Learn C', description: 'Pages completed, examples run, exercises solved and assessments passed, with what to review next.', alternates: { canonical: '/progress' } };

export default function ProgressLayout({ children }: { children: React.ReactNode }) {
  return <CourseShell>{children}</CourseShell>;
}
