import { CourseShell } from '@/components/CourseShell';

export const metadata = { title: 'Playground · Learn C', description: 'Write, run, step through and debug any C program: templates, keyboard input, arguments, live gdb recordings, memory view, multi-file builds and sanitizers.', alternates: { canonical: '/playground' } };

export default function PlaygroundLayout({ children }: { children: React.ReactNode }) {
  return <CourseShell>{children}</CourseShell>;
}
