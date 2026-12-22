import { Sidebar } from '@/components/Sidebar';
import { ViewControls } from '@/components/ViewControls';

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <Sidebar />
      <ViewControls withFocus />
      <main className="main">{children}</main>
    </div>
  );
}
