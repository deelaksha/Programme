import { FileCode2, Info, Printer, Quote, Ruler, ScanLine } from 'lucide-react';

type Props = {
  name: string; kind: 'char' | 'int' | 'float' | 'bool'; bytes: number; range: string;
  printf: string; scanf?: string; literal: string; header?: string; note?: string;
};

const KIND_LABEL = { char: 'character type', int: 'integer type', float: 'floating-point type', bool: 'boolean type' };

/** Fact sheet for one C data type: size drawn as bytes, plus range and how to print/read/write it. */
export function TypeCard(p: Props) {
  const rows: [typeof Ruler, string, string | undefined][] = [
    [Ruler, 'Range', p.range],
    [Printer, 'printf', p.printf],
    [ScanLine, 'scanf', p.scanf],
    [Quote, 'Literal', p.literal],
    [FileCode2, 'Header', p.header],
  ];
  return (
    <div className={`typecard k-${p.kind}`}>
      <div className="tc-head">
        <code className="tc-name">{p.name}</code>
        <span className="tc-kind">{KIND_LABEL[p.kind]}</span>
      </div>
      <div className="tc-size">
        <div className="tc-bytes">{Array.from({ length: p.bytes }, (_, i) => <span key={i} />)}</div>
        <span><b>{p.bytes}</b> byte{p.bytes > 1 ? 's' : ''} · {p.bytes * 8} bits</span>
      </div>
      <dl className="tc-facts">
        {rows.filter(r => r[2]).map(([I, k, v]) => (
          <div key={k}><dt><I size={14} /> {k}</dt><dd>{v}</dd></div>
        ))}
      </dl>
      {p.note && <p className="tc-note"><Info size={14} /> {p.note}</p>}
    </div>
  );
}
