import { CourseShell } from '@/components/CourseShell';

export const metadata = { title: 'Visual labs · Learn C', description: 'Every interactive lab, step-through trace and recorded compiler or debugger session in the course, grouped by kind and lesson.', alternates: { canonical: '/labs' } };

export default function LabsLayout({ children }: { children: React.ReactNode }) {
  return <CourseShell>{children}</CourseShell>;
}
