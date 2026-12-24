/**
 * Routing-table lab: a binary prefix trie over IPv4 addresses, as built by the C program of the routing-table project
 * (lib/projects/routing-table.ts). `runProgram` reproduces that program's whole output for a given stdin; `buildSteps`
 * turns a route list and a few operations into one step per decision of insert, lookup and delete_route.
 * tests/unit/routeLab.test.cjs compiles the project's C and checks that both agree with it exactly.
 */

/** insert, lookup and delete_route exactly as they appear in the project solution. */
export const CODE = `/* Adds net/len via hop. Returns 0 if added, 1 if an existing route was
   replaced, -1 if out of memory. */
static int insert(struct node *root, uint32_t net, int len, const char *hop)
{
    struct node *n = root;
    for (int i = 0; i < len; i++) {
        int b = bit(net, i);
        if (n->child[b] == NULL) {
            n->child[b] = new_node();
            if (n->child[b] == NULL)
                return -1;
        }
        n = n->child[b];
    }
    int replaced = n->has_route;
    n->has_route = 1;
    snprintf(n->hop, sizeof n->hop, "%s", hop);
    return replaced;
}

/* Longest-prefix match: the deepest node on addr's path holding a route.
   Returns it and its depth in *len, or NULL if no route covers addr. */
static const struct node *lookup(const struct node *root, uint32_t addr,
                                 int *len)
{
    const struct node *n = root, *best = NULL;
    for (int i = 0; n != NULL; i++) {
        if (n->has_route) {
            best = n;
            *len = i;
        }
        if (i == 32)
            break;
        n = n->child[bit(addr, i)];
    }
    return best;
}

/* Removes net/len and frees the nodes left empty. Returns 1 if the route
   existed, 0 if not. The root is never freed. */
static int delete_route(struct node *root, uint32_t net, int len)
{
    struct node *path[33];
    struct node *n = root;
    for (int i = 0; i < len; i++) {
        path[i] = n;
        n = n->child[bit(net, i)];
        if (n == NULL)
            return 0;
    }
    if (!n->has_route)
        return 0;
    n->has_route = 0;
    for (int i = len; i > 0; i--) {     /* prune upwards */
        if (n->has_route || n->child[0] != NULL || n->child[1] != NULL)
            break;
        path[i - 1]->child[bit(net, i - 1)] = NULL;
        free_node(n);
        n = path[i - 1];
    }
    return 1;
}`;
export const CODE_LINES = CODE.split('\n');

/** Index of the first line containing `text` at or after the line that contains `fn`. */
function line(fn: string, text: string): number {
  const start = CODE_LINES.findIndex(l => l.includes(fn));
  const i = CODE_LINES.findIndex((l, k) => k >= start && l.includes(text));
  if (start < 0 || i < 0) throw new Error(`routeLab: no line "${text}" in ${fn}`);
  return i;
}
const LN = {
  insFollow: line('int insert(', 'int b = bit(net, i);'),
  insNew: line('int insert(', 'n->child[b] = new_node();'),
  insSet: line('int insert(', 'n->has_route = 1;'),
  insReturn: line('int insert(', 'return replaced;'),
  lkCheck: line('*lookup(', 'if (n->has_route) {'),
  lkBest: line('*lookup(', 'best = n;'),
  lkStop32: line('*lookup(', 'if (i == 32)'),
  lkDown: line('*lookup(', 'n = n->child[bit(addr, i)];'),
  lkReturn: line('*lookup(', 'return best;'),
  delDown: line('int delete_route(', 'n = n->child[bit(net, i)];'),
  delMissing: line('int delete_route(', 'return 0;'),
  delNoRoute: line('int delete_route(', 'if (!n->has_route)'),
  delClear: line('int delete_route(', 'n->has_route = 0;'),
  delKeep: line('int delete_route(', 'break;'),
  delFree: line('int delete_route(', 'free_node(n);'),
  delReturn: line('int delete_route(', 'return 1;'),
};

/* ---------- addresses ---------- */

export const mask = (len: number) => (len === 0 ? 0 : (0xffffffff << (32 - len)) >>> 0);
export const bitOf = (a: number, i: number) => (a >>> (31 - i)) & 1;
export const fmtAddr = (a: number) => [24, 16, 8, 0].map(s => (a >>> s) & 255).join('.');
export const binary = (a: number) => Array.from({ length: 32 }, (_, i) => (i > 0 && i % 8 === 0 ? '.' : '') + bitOf(a, i)).join('');
const pathOf = (net: number, len: number) => Array.from({ length: len }, (_, i) => bitOf(net, i)).join('');
const netOf = (path: string) => [...path].reduce((a, b, i) => (a | (Number(b) << (31 - i))) >>> 0, 0);

/** Four decimal numbers 0-255 separated by dots, no leading zeros (parse_addr). */
export function parseAddr(s: string): number | null {
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(s);
  if (!m) return null;
  let a = 0;
  for (const p of m.slice(1)) {
    if (p.length > 3 || (p.length > 1 && p[0] === '0') || Number(p) > 255) return null;
    a = ((a << 8) | Number(p)) >>> 0;
  }
  return a;
}

/** parse_prefix: 0 valid, 1 bad address, 2 bad length or no slash, 3 host bits set. */
export function parsePrefix(s: string): { err: 0 | 1 | 2 | 3; net: number; len: number } {
  const slash = s.indexOf('/');
  const net = parseAddr(slash < 0 ? s : s.slice(0, slash));
  if (net === null) return { err: 1, net: 0, len: 0 };
  if (slash < 0) return { err: 2, net, len: 0 };
  const m = /^(\d{1,2})$/.exec(s.slice(slash + 1));
  if (!m || Number(m[1]) > 32) return { err: 2, net, len: 0 };
  const len = Number(m[1]);
  return { err: (net & ~mask(len)) >>> 0 ? 3 : 0, net, len };
}

/* ---------- the trie and the linear oracle ---------- */

/** A trie node is named by its path from the root: '' is the root, '0' its child[0], '01' that node's child[1]... */
export type Snapshot = [path: string, hop: string | null][];
type Route = { net: number; len: number; hop: string };

export class Table {
  trie = new Map<string, string | null>([['', null]]);
  routes: Route[] = [];
  allocs = 1;
  frees = 0;
  get nodes() { return this.trie.size; }
  snapshot(): Snapshot { return [...this.trie.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)); }

  /** The events of insert(): for each bit, whether the child existed. Returns 1 when a route was replaced. */
  insert(net: number, len: number, hop: string, ev?: (e: InsertEvent) => void): number {
    let p = '';
    for (let i = 0; i < len; i++) {
      const b = bitOf(net, i), q = p + b, made = !this.trie.has(q);
      if (made) { this.trie.set(q, null); this.allocs++; }
      ev?.({ k: 'step', i, b, made, path: q });
      p = q;
    }
    const replaced = this.trie.get(p) != null ? 1 : 0;
    const old = this.trie.get(p) ?? null;
    this.trie.set(p, hop);
    ev?.({ k: 'set', path: p, replaced: !!replaced, old });
    return replaced;
  }

  /** lookup(): every node visited, and the best route so far. */
  walk(addr: number): { visits: Visit[]; best: string | null } {
    const visits: Visit[] = [];
    let p: string | null = '', best: string | null = null;
    for (let i = 0; p !== null; i++) {
      const hop = this.trie.get(p) ?? null;
      if (hop !== null) best = p;
      if (i === 32) { visits.push({ depth: i, path: p, hop, best, bit: -1, next: null }); break; }
      const b = bitOf(addr, i), q: string = p + b, next: string | null = this.trie.has(q) ? q : null;
      visits.push({ depth: i, path: p, hop, best, bit: b, next });
      p = next;
    }
    return { visits, best };
  }

  /** delete_route(): the walk down, then each node examined on the way up. */
  remove(net: number, len: number, ev?: (e: DeleteEvent) => void): boolean {
    let p = '';
    for (let i = 0; i < len; i++) {
      const q = p + bitOf(net, i);
      if (!this.trie.has(q)) { ev?.({ k: 'missing', i, path: q, parent: p }); return false; }
      ev?.({ k: 'down', i, path: q });
      p = q;
    }
    if (this.trie.get(p) == null) { ev?.({ k: 'noroute', path: p }); return false; }
    const old = this.trie.get(p)!;
    this.trie.set(p, null);
    ev?.({ k: 'clear', path: p, old });
    for (let i = len; i > 0; i--) {
      if (this.trie.get(p) != null || this.trie.has(p + '0') || this.trie.has(p + '1')) { ev?.({ k: 'keep', path: p }); break; }
      this.trie.delete(p); this.frees++;
      ev?.({ k: 'free', path: p });
      p = p.slice(0, -1);
    }
    return true;
  }

  /** The oracle: every route is tried; the longest one that matches wins (linear_lookup). */
  linear(addr: number): number {
    let best = -1;
    this.routes.forEach((r, i) => { if (((addr & mask(r.len)) >>> 0) === r.net && (best < 0 || r.len > this.routes[best].len)) best = i; });
    return best;
  }
  find(net: number, len: number) { return this.routes.findIndex(r => r.net === net && r.len === len); }
  agree(addr: number): boolean {
    const { best } = this.walk(addr), k = this.linear(addr);
    if (best === null || k < 0) return best === null && k < 0;
    return best.length === this.routes[k].len && this.trie.get(best) === this.routes[k].hop;
  }
}
export type InsertEvent = { k: 'step'; i: number; b: number; made: boolean; path: string } | { k: 'set'; path: string; replaced: boolean; old: string | null };
export type DeleteEvent = { k: 'missing'; i: number; path: string; parent: string } | { k: 'down'; i: number; path: string } | { k: 'noroute'; path: string }
  | { k: 'clear'; path: string; old: string } | { k: 'keep'; path: string } | { k: 'free'; path: string };
export type Visit = { depth: number; path: string; hop: string | null; best: string | null; bit: number; next: string | null };

/** print_match */
export const match = (addr: number, len: number, hop: string | null) => (hop === null ? 'no route' : `${fmtAddr((addr & mask(len)) >>> 0)}/${len} via ${hop}`);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- the whole program ---------- */

export const MAXROUTES = 1000;
const MAXHOP = 32;

/** One command of the program. Prints exactly what the C program prints for that line. */
export type Hooks = { ins?: (e: InsertEvent) => void; del?: (e: DeleteEvent) => void };
export function command(t: Table, words: string[], lineno: number, out: string[], hooks: Hooks = {}): void {
  const w = words, n = w.length;
  if (n === 0 || w[0][0] === '#') return;
  const isAdd = w[0] === 'add', isDel = w[0] === 'del', isLookup = w[0] === 'lookup', isWhy = w[0] === 'why', isCheck = w[0] === 'check';
  if (isAdd || isDel) {
    const args = n - 1;
    const hop = isAdd && args === 3 && w[2] === 'via' ? w[3] : isAdd && args === 2 && w[2] !== 'via' ? w[2] : null;
    if ((isAdd && hop === null) || (isDel && args !== 1)) { out.push(`line ${lineno}: usage: ${isAdd ? 'add PREFIX/LEN [via] NEXTHOP' : 'del PREFIX/LEN'}`); return; }
    const { err, net, len } = parsePrefix(w[1]);
    if (err === 1) { out.push(`line ${lineno}: bad address in '${w[1]}' (four numbers 0-255)`); return; }
    if (err === 2) { out.push(`line ${lineno}: bad prefix '${w[1]}' (ADDRESS/LEN, LEN 0 to 32)`); return; }
    if (err === 3) { out.push(`line ${lineno}: ${w[1]} has host bits set (the network is ${fmtAddr((net & mask(len)) >>> 0)}/${len})`); return; }
    if (isAdd && hop!.length >= MAXHOP) { out.push(`line ${lineno}: next hop longer than ${MAXHOP - 1} characters`); return; }
    let k = t.find(net, len);
    const p = `${fmtAddr(net)}/${len}`;
    if (isAdd) {
      if (k < 0 && t.routes.length === MAXROUTES) { out.push(`line ${lineno}: table full (${MAXROUTES} routes)`); return; }
      const before = t.nodes;
      if (t.insert(net, len, hop!, hooks.ins) === 1) out.push(`${p}: replaced via ${t.routes[k].hop} with via ${hop}`);
      else { out.push(`${p} via ${hop} added (${plural(t.nodes - before, 'new node')})`); k = t.routes.length; t.routes.push({ net, len, hop: hop! }); }
      t.routes[k].hop = hop!;
    } else {
      const before = t.nodes;
      if (!t.remove(net, len, hooks.del)) { out.push(`${p}: no such route`); return; }
      out.push(`${p} deleted (${plural(before - t.nodes, 'node')} pruned)`);
      const last = t.routes.pop()!;
      if (k < t.routes.length) t.routes[k] = last;
    }
    return;
  }
  if (isLookup || isWhy || (isCheck && n !== 1)) {
    if (n !== 2) { out.push(`line ${lineno}: usage: ${w[0]} ${isCheck ? '[ADDRESS]' : 'ADDRESS'}`); return; }
    const addr = parseAddr(w[1]);
    if (addr === null) { out.push(`line ${lineno}: bad address '${w[1]}' (four numbers 0-255)`); return; }
    if (isWhy) out.push(...why(t, addr));
    else if (isCheck) {
      const { best } = t.walk(addr), k = t.linear(addr);
      out.push(`check ${fmtAddr(addr)}: trie ${match(addr, best?.length ?? 0, best === null ? null : t.trie.get(best)!)}, linear ${match(addr, k >= 0 ? t.routes[k].len : 0, k >= 0 ? t.routes[k].hop : null)}: ${t.agree(addr) ? 'agree' : 'DISAGREE'}`);
    } else {
      const { best } = t.walk(addr);
      out.push(`${fmtAddr(addr)} -> ${match(addr, best?.length ?? 0, best === null ? null : t.trie.get(best)!)}`);
    }
    return;
  }
  if (isCheck && n === 1) { out.push(checkAll(t)); return; }
  if (w[0] === 'show' && n === 1) {
    out.push(`table: ${plural(t.routes.length, 'route')}, ${plural(t.nodes, 'node')}`);
    for (const [p, hop] of t.snapshot()) if (hop !== null) out.push(`  ${fmtAddr(netOf(p))}/${p.length} via ${hop}`);
    return;
  }
  out.push(`line ${lineno}: unknown command '${w[0]}'`);
}

/** The `why` command: the lookup with each decision printed. */
export function why(t: Table, addr: number): string[] {
  const out = [`why ${fmtAddr(addr)} = ${binary(addr)}`];
  const { visits, best } = t.walk(addr);
  for (const v of visits) {
    if (v.hop !== null) out.push(`  /${v.depth} holds ${match(addr, v.depth, v.hop)}: best so far`);
    else if (v.depth === 0) out.push('  /0 root holds no route');
    if (v.bit < 0) { out.push('  all 32 bits used: stop'); break; }
    out.push(`  bit ${v.depth} = ${v.bit} -> ${v.bit ? 'right' : 'left'}${v.next === null ? ': no node, stop' : ''}`);
  }
  out.push(`  result: ${match(addr, best?.length ?? 0, best === null ? null : t.trie.get(best)!)} (${plural(visits.length, 'node')} visited)`);
  return out;
}

function checkAll(t: Table): string {
  let total = 0, bad = 0, firstBad = 0, x = 2463534242;
  const n = t.routes.length;
  for (let i = 0; i < n + 1000; i++) {
    let a: number[];
    if (i < n) {
      const r = t.routes[i], last = (r.net | ~mask(r.len)) >>> 0;
      a = [r.net, last, (r.net - 1) >>> 0, (last + 1) >>> 0];
    } else {
      x = (x ^ (x << 13)) >>> 0; x = (x ^ (x >>> 17)) >>> 0; x = (x ^ (x << 5)) >>> 0;
      a = [x];
    }
    for (const v of a) { total++; if (!t.agree(v) && bad++ === 0) firstBad = v; }
  }
  return bad === 0 ? `check: ${total} addresses, trie and linear search agree on all` : `check: ${bad} of ${total} addresses disagree, first ${fmtAddr(firstBad)}`;
}

/** Runs the whole C program on `stdin` and returns what it prints (fgets with a 256-byte buffer, strtok, at most 5 words). */
export function runProgram(stdin: string): string {
  const t = new Table(), out: string[] = [];
  let pos = 0, lineno = 0;
  while (pos < stdin.length) {
    const nl = stdin.indexOf('\n', pos), text = stdin.slice(pos, nl < 0 ? undefined : nl);
    pos = nl < 0 ? stdin.length : nl + 1;
    lineno++;
    if (text.length >= 255) { out.push(`line ${lineno}: line too long`); continue; }
    command(t, text.split(/[ \t\r]+/).filter(Boolean).slice(0, 5), lineno, out);
  }
  out.push(`freed ${plural(t.nodes, 'node')}`);
  return out.map(l => l + '\n').join('');
}

/* ---------- the lab: one step per decision ---------- */

export type Op = { kind: 'add'; net: number; len: number; hop: string; text: string } | { kind: 'del'; net: number; len: number; text: string } | { kind: 'lookup'; addr: number; text: string };

export type Step = {
  op: number;                  // index into ops; -1 for the starting table
  line: number;                // highlighted line of CODE, -1 for none
  note: string;
  nodes: Snapshot;             // the trie after this step
  current: string | null;      // the node being looked at
  made: string | null;         // node created in this step
  freed: string | null;        // node freed in this step (no longer in nodes)
  addr?: number;               // the address or prefix being walked
  bit: number;                 // its bit examined in this step, -1 for none
  bitsUsed?: number;           // for a prefix: its length
  best?: string | null;        // lookup: the best route so far (node path)
  oracle?: string;             // lookup: the linear oracle's answer
  counters: { nodes: number; allocs: number; frees: number; visited: number };
  output: string[];            // program output so far, for the operations
};

const PREFIX_ERR = ['', 'bad address (four numbers 0-255, like 10.0.0.0)', 'bad prefix (ADDRESS/LEN, LEN 0 to 32)', 'host bits set'];

/** Parses `10.0.0.0/8 via A` or `10.0.0.0/8 A`. */
function parseRouteText(s: string): { net: number; len: number; hop: string } | { error: string } {
  const w = s.trim().split(/\s+/).filter(Boolean);
  const hop = w.length === 3 && w[1] === 'via' ? w[2] : w.length === 2 && w[1] !== 'via' ? w[1] : null;
  if (hop === null) return { error: `"${s.trim()}": write PREFIX/LEN via NEXTHOP` };
  const p = parsePrefix(w[0]);
  if (p.err === 3) return { error: `"${w[0]}" has host bits set: the network is ${fmtAddr((p.net & mask(p.len)) >>> 0)}/${p.len}` };
  if (p.err) return { error: `"${w[0]}": ${PREFIX_ERR[p.err]}` };
  if (!/^[!-~]{1,31}$/.test(hop)) return { error: `next hop "${hop}": 1 to 31 printable characters` };
  return { net: p.net, len: p.len, hop };
}

export function parseRoutes(text: string): { routes: { net: number; len: number; hop: string }[] } | { error: string } {
  const items = text.split(',').map(s => s.trim()).filter(Boolean);
  if (items.length > 12) return { error: 'At most 12 routes.' };
  const routes = [];
  for (const it of items) { const r = parseRouteText(it); if ('error' in r) return r; routes.push(r); }
  return { routes };
}

export function parseOps(text: string): { ops: Op[] } | { error: string } {
  const items = text.split(',').map(s => s.trim()).filter(Boolean);
  if (items.length === 0) return { error: 'Write at least one operation, such as lookup 10.1.2.3.' };
  if (items.length > 8) return { error: 'At most 8 operations.' };
  const ops: Op[] = [];
  for (const it of items) {
    const [cmd, ...rest] = it.split(/\s+/);
    if (cmd === 'lookup') {
      const a = rest.length === 1 ? parseAddr(rest[0]) : null;
      if (a === null) return { error: `"${it}": write lookup ADDRESS, four numbers 0-255 such as 10.1.2.3` };
      ops.push({ kind: 'lookup', addr: a, text: it });
    } else if (cmd === 'add') {
      const r = parseRouteText(rest.join(' '));
      if ('error' in r) return { error: `"${it}": ${r.error}` };
      ops.push({ kind: 'add', ...r, text: it });
    } else if (cmd === 'del') {
      const p = rest.length === 1 ? parsePrefix(rest[0]) : null;
      if (!p) return { error: `"${it}": write del PREFIX/LEN` };
      if (p.err === 3) return { error: `"${it}": host bits set, the network is ${fmtAddr((p.net & mask(p.len)) >>> 0)}/${p.len}` };
      if (p.err) return { error: `"${it}": ${PREFIX_ERR[p.err]}` };
      ops.push({ kind: 'del', net: p.net, len: p.len, text: it });
    } else return { error: `"${it}": an operation is lookup, add or del` };
  }
  return { ops };
}

/** The stdin that makes the C program do the same as the lab: the routes as add commands, then the operations. */
export function toScript(routes: { net: number; len: number; hop: string }[], ops: Op[]): string {
  const add = (r: { net: number; len: number; hop: string }) => `add ${fmtAddr(r.net)}/${r.len} ${r.hop}`;
  return [...routes.map(add), ...ops.map(o => (o.kind === 'add' ? add(o) : o.kind === 'del' ? `del ${fmtAddr(o.net)}/${o.len}` : `lookup ${fmtAddr(o.addr)}`))].map(l => l + '\n').join('');
}

export function buildSteps(routes: { net: number; len: number; hop: string }[], ops: Op[]): Step[] {
  const t = new Table(), steps: Step[] = [], output: string[] = [];
  let lineno = 0;
  const words = (r: { net: number; len: number; hop: string }) => ['add', `${fmtAddr(r.net)}/${r.len}`, r.hop];
  for (const r of routes) command(t, words(r), ++lineno, output);
  const startOut = output.length;
  const push = (s: Omit<Step, 'nodes' | 'counters' | 'output' | 'made' | 'freed'> & { made?: string | null; freed?: string | null; visited?: number }) => steps.push({
    made: null, freed: null, ...s, nodes: t.snapshot(),
    counters: { nodes: t.nodes, allocs: t.allocs, frees: t.frees, visited: s.visited ?? 0 }, output: output.slice(startOut),
  });
  push({ op: -1, line: -1, note: `The table holds ${plural(t.routes.length, 'route')} in ${plural(t.nodes, 'node')}. Step through the operations below.`, current: null, bit: -1 });

  ops.forEach((o, oi) => {
    lineno++;
    if (o.kind === 'lookup') {
      const { visits, best } = t.walk(o.addr), k = t.linear(o.addr);
      const oracle = k < 0 ? 'no route' : match(o.addr, t.routes[k].len, t.routes[k].hop);
      const base = { op: oi, addr: o.addr, oracle };
      visits.forEach((v, vi) => {
        const here = v.hop !== null ? `It holds ${match(o.addr, v.depth, v.hop)}: the best match so far. ` : v.depth === 0 ? 'The root holds no route. ' : `No route ends here${v.best !== null ? `; the best is still /${v.best.length}` : ''}. `;
        const where = v.depth === 0 ? 'At the root (depth 0).' : `At depth ${v.depth} (${v.depth} bit${v.depth === 1 ? '' : 's'} matched).`;
        const go = v.bit < 0 ? 'All 32 bits are used: the loop stops.'
          : `Bit ${v.depth} of the address is ${v.bit}, so go ${v.bit ? 'right to child[1]' : 'left to child[0]'}${v.next === null ? ', which is NULL: the walk ends.' : '.'}`;
        push({ ...base, line: v.hop !== null ? LN.lkBest : v.bit < 0 ? LN.lkStop32 : LN.lkDown, note: `${where} ${here}${go}`, current: v.path, bit: v.bit < 0 ? -1 : v.depth, best: v.best, visited: vi + 1 });
      });
      command(t, ['lookup', fmtAddr(o.addr)], lineno, output);
      const res = match(o.addr, best?.length ?? 0, best === null ? null : t.trie.get(best)!);
      push({ ...base, line: LN.lkReturn, note: `lookup returns ${best === null ? 'NULL: no route covers this address' : `the deepest route seen: ${res}`}. The linear search over all ${plural(t.routes.length, 'route')} finds ${oracle}: ${t.agree(o.addr) ? 'they agree' : 'they DISAGREE'}.`, current: best, bit: -1, best, visited: visits.length });
    } else if (o.kind === 'add') {
      const before = t.nodes, base = { op: oi, addr: o.net, bitsUsed: o.len };
      let p = '', replaced = false;
      command(t, words(o), lineno, output, { ins: e => {
        if (e.k === 'step') {
          p = e.path;
          push({ ...base, line: e.made ? LN.insNew : LN.insFollow, note: `Bit ${e.i} of the prefix is ${e.b}: child[${e.b}] ${e.made ? 'is NULL, so new_node() allocates it' : 'exists; follow it'}.`, current: e.path, made: e.made ? e.path : null, bit: e.i });
        } else {
          replaced = e.replaced;
          push({ ...base, line: LN.insSet, note: o.len === 0 ? 'A /0 route uses no bits: it is stored in the root.' : `All ${o.len} bits are used: the route ends at this node.`, current: p, bit: -1 });
        }
      } });
      push({ ...base, line: LN.insReturn, note: replaced ? 'A route already ended at this node: only its next hop changed, and no node was added (insert returns 1).' : `insert returns 0: the route is new, ${plural(t.nodes - before, 'node')} added.`, current: p, bit: -1 });
    } else {
      const before = t.nodes, base = { op: oi, addr: o.net, bitsUsed: o.len };
      let last: DeleteEvent['k'] | null = null;
      command(t, ['del', `${fmtAddr(o.net)}/${o.len}`], lineno, output, { del: e => {
        last = e.k;
        if (e.k === 'down') push({ ...base, line: LN.delDown, note: `Bit ${e.i} of the prefix is ${e.path.at(-1)}: go to child[${e.path.at(-1)}] (depth ${e.i + 1}).`, current: e.path, bit: e.i });
        else if (e.k === 'missing') push({ ...base, line: LN.delMissing, note: `Bit ${e.i} of the prefix is ${e.path.at(-1)}, but child[${e.path.at(-1)}] is NULL: there is no route ${fmtAddr(o.net)}/${o.len}. Nothing changes.`, current: e.parent, bit: e.i });
        else if (e.k === 'noroute') push({ ...base, line: LN.delNoRoute, note: 'The node exists but holds no route: it is only on the way to longer prefixes. Nothing changes.', current: e.path, bit: -1 });
        else if (e.k === 'clear') push({ ...base, line: LN.delClear, note: `The route (via ${e.old}) is cleared. Now prune: walk back up while the node is empty.`, current: e.path, bit: -1 });
        else if (e.k === 'free') push({ ...base, line: LN.delFree, note: `Depth ${e.path.length} holds no route and has no children: the parent's pointer is set to NULL and the node is freed.`, current: e.path.slice(0, -1), freed: e.path, bit: -1 });
        else push({ ...base, line: LN.delKeep, note: `${e.path === '' ? 'The root is never freed' : `Depth ${e.path.length} ${t.trie.get(e.path) != null ? 'still holds a route' : 'still has a child'}`}: pruning stops here.`, current: e.path, bit: -1 });
      } });
      if (last === 'missing' || last === 'noroute') steps[steps.length - 1].output = output.slice(startOut);
      else push({ ...base, line: LN.delReturn, note: `delete_route returns 1: ${plural(before - t.nodes, 'node')} pruned.`, current: null, bit: -1 });
    }
  });
  return steps;
}

/* ---------- presets ---------- */

export const PRESETS: { id: string; title: string; routes: string; ops: string; about: string }[] = [
  { id: 'basic', title: 'One lookup', routes: '10.0.0.0/8 via A, 192.168.0.0/16 via B', ops: 'lookup 10.20.30.40', about: 'Two routes; the address follows the bits of 10 for 8 levels and finds 10.0.0.0/8.' },
  { id: 'overlap', title: 'Overlapping routes', routes: '10.0.0.0/8 via A, 10.1.0.0/16 via B, 10.1.2.0/24 via C', ops: 'lookup 10.1.2.3, lookup 10.1.3.3, lookup 10.2.0.0', about: 'Three nested routes: each lookup keeps the deepest one it passes.' },
  { id: 'default', title: 'Default route', routes: '0.0.0.0/0 via ISP, 192.168.0.0/16 via LAN', ops: 'lookup 192.168.5.5, lookup 203.0.113.9', about: '0.0.0.0/0 is stored in the root, so every lookup starts with a best match.' },
  { id: 'host', title: 'Host route /32', routes: '198.51.100.0/24 via A, 198.51.100.7/32 via B', ops: 'lookup 198.51.100.7, lookup 198.51.100.8', about: 'A /32 uses all 32 bits: the walk can reach depth 32 and stop there.' },
  { id: 'missing', title: 'Missing route', routes: '10.0.0.0/8 via A', ops: 'lookup 172.16.0.1, del 10.1.0.0/16, del 10.0.0.0/7', about: 'No route covers 172.16.0.1; deleting routes that do not exist changes nothing.' },
  { id: 'replace', title: 'Replace a next hop', routes: '10.0.0.0/8 via A', ops: 'add 10.0.0.0/8 via B, lookup 10.9.9.9', about: 'Adding a prefix that exists replaces its next hop and creates no node.' },
  { id: 'delete', title: 'Delete and prune', routes: '10.0.0.0/8 via A, 10.1.0.0/16 via B, 10.1.2.0/24 via C', ops: 'del 10.1.2.0/24, lookup 10.1.2.3, del 10.0.0.0/8, lookup 10.1.2.3', about: 'Deleting the /24 frees its 8 nodes and the lookup falls back to the /16; deleting the /8 frees nothing, because the /16 still needs the path.' },
];
