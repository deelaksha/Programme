export type Tok = { cls: string; text: string };

const KEYWORDS = new Set(['return','if','else','for','while','do','switch','case','default','break','continue','goto','sizeof','typedef','struct','union','enum','const','static','extern','volatile','register','inline','restrict','auto','_Static_assert','true','false','NULL']);
const TYPES = new Set(['int','char','short','long','float','double','void','signed','unsigned','_Bool','bool','size_t','int8_t','int16_t','int32_t','int64_t','uint8_t','uint16_t','uint32_t','uint64_t','FILE']);

const RE = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(^[ \t]*#[^\n]*)|("(?:\\.|[^"\\\n])*"?)|('(?:\\.|[^'\\\n])*'?)|(\b(?:0[xX][0-9a-fA-F]+|0[bB][01]+|\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)[uUlLfF]*\b)|([A-Za-z_]\w*)/gm;

/** Tokenises C source for syntax colouring. Concatenated token text always equals the input. */
export function highlightC(src: string): Tok[] {
  const toks: Tok[] = [];
  let last = 0, m: RegExpExecArray | null;
  RE.lastIndex = 0;
  while ((m = RE.exec(src))) {
    if (m.index > last) toks.push({ cls: '', text: src.slice(last, m.index) });
    const t = m[0];
    if (m[1]) toks.push({ cls: 'tk-com', text: t });
    else if (m[2]) toks.push({ cls: 'tk-pre', text: t });
    else if (m[3]) splitFormat(t, toks);
    else if (m[4]) toks.push({ cls: 'tk-chr', text: t });
    else if (m[5]) toks.push({ cls: 'tk-num', text: t });
    else if (KEYWORDS.has(t)) toks.push({ cls: 'tk-kw', text: t });
    else if (TYPES.has(t)) toks.push({ cls: 'tk-type', text: t });
    else if (/^\s*\(/.test(src.slice(RE.lastIndex, RE.lastIndex + 3))) toks.push({ cls: 'tk-fn', text: t });
    else if (/^[A-Z][A-Z0-9_]+$/.test(t)) toks.push({ cls: 'tk-const', text: t });
    else toks.push({ cls: '', text: t });
    last = RE.lastIndex;
  }
  if (last < src.length) toks.push({ cls: '', text: src.slice(last) });
  return toks;
}

/** Colours %d-style format specifiers and \n escapes inside string literals. */
function splitFormat(s: string, toks: Tok[]) {
  const re = /%[-+ #0]*(?:\d+|\*)?(?:\.(?:\d+|\*))?(?:hh|h|ll|l|L|z|j|t)?[diouxXfFeEgGaAcspn%]|\\./g;
  let last = 0, m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) toks.push({ cls: 'tk-str', text: s.slice(last, m.index) });
    toks.push({ cls: m[0][0] === '%' ? 'tk-fmt' : 'tk-esc', text: m[0] });
    last = re.lastIndex;
  }
  if (last < s.length) toks.push({ cls: 'tk-str', text: s.slice(last) });
}
