import { Sidebar } from './Sidebar';
import { ViewControls } from './ViewControls';

/** Sidebar + main column used by every course page. */
export function CourseShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <Sidebar />
      <ViewControls withFocus />
      <main className="main">{children}</main>
    </div>
  );
}
