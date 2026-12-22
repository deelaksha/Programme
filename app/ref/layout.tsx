import { CourseShell } from '@/components/CourseShell';

export default function RefLayout({ children }: { children: React.ReactNode }) {
  return <CourseShell>{children}</CourseShell>;
}
