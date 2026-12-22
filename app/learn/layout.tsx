import { CourseShell } from '@/components/CourseShell';

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <CourseShell>{children}</CourseShell>;
}
