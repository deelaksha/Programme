import { LayoutLab } from '@/components/LayoutLab';
export default function P() {
  return <main style={{ maxWidth: 900, margin: '0 auto', padding: 12 }}>{['padding', 'reorder', 'union', 'network'].map(p => <LayoutLab key={p} preset={p} />)}</main>;
}
