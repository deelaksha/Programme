/**
 * Graph lab: a deterministic model of the lesson's C graph programs (lib/lessons/graphs.ts). The C below is the exact
 * code of those programs; the model replays it step by step on a small graph and produces the program's output text.
 * Neighbour order rules (the same as the C): a vertex's list is in input order, and an undirected edge A B is appended
 * to A's list and then to B's; the matrix is filled row by row from the lists, so a later parallel edge overwrites an
 * earlier one; Dijkstra breaks ties between equal distances in favour of the earlier letter.
 * tests/unit/graphLab.test.cjs compiles the lesson's programs and checks that the model's output equals theirs exactly.
 */

export const C_HEAD = `#include <stdio.h>
#include <stdlib.h>

#define MAXV 26                 /* vertices are the letters A to Z */

struct edge {
    int to;                     /* the neighbour: 0 for A, 1 for B, ... */
    int w;                      /* the weight, 1 when the input has none */
    struct edge *next;
};

struct graph {
    int n;                      /* vertices A .. A + n - 1 */
    int directed;
    int edges;                  /* edges read from the input */
    struct edge *head[MAXV];    /* each vertex's list, in input order */
    struct edge *tail[MAXV];
};
`;

export const C_ADD_ARC = `/* Appends "from -> to" to the end of from's list. */
static int add_arc(struct graph *g, int from, int to, int w)
{
    struct edge *e = malloc(sizeof *e);
    if (e == NULL)
        return -1;
    e->to = to;
    e->w = w;
    e->next = NULL;
    if (g->tail[from] != NULL)
        g->tail[from]->next = e;
    else
        g->head[from] = e;
    g->tail[from] = e;
    return 0;
}
`;

export const C_READ_GRAPH = `/* Line 1: "n kind start", e.g. "5 u A" (kind d = directed, u = not;
   start may be left out: A). Then one edge per line: "A B" or "A B 4".
   Returns the start vertex, or -1 for bad input. */
static int read_graph(struct graph *g)
{
    char line[80], kind, start = 'A', a, b;
    int n, w;
    *g = (struct graph){ 0 };
    if (fgets(line, sizeof line, stdin) == NULL
        || sscanf(line, "%d %c %c", &n, &kind, &start) < 2
        || n < 1 || n > MAXV || start < 'A' || start >= 'A' + n)
        return -1;
    g->n = n;
    g->directed = (kind == 'd');
    while (fgets(line, sizeof line, stdin) != NULL) {
        int got = sscanf(line, " %c %c %d", &a, &b, &w);
        if (got == EOF)
            continue;           /* a blank line */
        if (got < 2)
            return -1;
        if (got == 2)
            w = 1;
        if (a < 'A' || a >= 'A' + n || b < 'A' || b >= 'A' + n)
            return -1;
        if (add_arc(g, a - 'A', b - 'A', w) != 0)
            return -1;
        if (!g->directed && add_arc(g, b - 'A', a - 'A', w) != 0)
            return -1;
        g->edges++;
    }
    return start - 'A';
}
`;

export const C_FREE_GRAPH = `/* Frees every list node. */
static void free_graph(struct graph *g)
{
    for (int v = 0; v < g->n; v++) {
        struct edge *e = g->head[v];
        while (e != NULL) {
            struct edge *next = e->next;
            free(e);
            e = next;
        }
        g->head[v] = g->tail[v] = NULL;
    }
}
`;

export const C_BFS = `static long examined, pushes;   /* counters: what the search costs */

/* Breadth-first search from s. Afterwards dist[v] is the fewest edges
   from s to v (-1: unreachable) and parent[v] the vertex before v. */
static void bfs(const struct graph *g, int s, int dist[], int parent[])
{
    int queue[MAXV], head = 0, tail = 0;  /* each vertex enters once */
    for (int v = 0; v < g->n; v++) {
        dist[v] = -1;
        parent[v] = -1;
    }
    dist[s] = 0;
    queue[tail++] = s;
    pushes++;
    while (head < tail) {
        int u = queue[head++];
        printf("visit %c (dist %d)\\n", 'A' + u, dist[u]);
        for (const struct edge *e = g->head[u]; e != NULL; e = e->next) {
            examined++;
            if (dist[e->to] == -1) {
                dist[e->to] = dist[u] + 1;
                parent[e->to] = u;
                queue[tail++] = e->to;
                pushes++;
            }
        }
    }
}
`;

export const C_PRINT_PATH = `/* Prints the path s -> ... -> v by following parent[] back from v. */
static void print_path(const int parent[], int v)
{
    if (parent[v] != -1) {
        print_path(parent, parent[v]);
        printf(" -> ");
    }
    printf("%c", 'A' + v);
}
`;

export const C_DFS = `static long examined;           /* edges looked at */
static int tick;                /* the clock: +1 at every enter and leave */

/* Depth-first search: go as deep as possible from u before backing up.
   disc[v] == 0 means v has not been discovered yet. */
static void dfs(const struct graph *g, int u, int depth,
                int disc[], int fin[], int parent[])
{
    disc[u] = ++tick;
    printf("%*senter %c (time %d)\\n", 2 * depth, "", 'A' + u, disc[u]);
    for (const struct edge *e = g->head[u]; e != NULL; e = e->next) {
        examined++;
        if (disc[e->to] == 0) {
            parent[e->to] = u;
            dfs(g, e->to, depth + 1, disc, fin, parent);
        }
    }
    fin[u] = ++tick;
    printf("%*sleave %c (time %d)\\n", 2 * depth, "", 'A' + u, fin[u]);
}
`;

export const C_DIJKSTRA = `#define INF INT_MAX             /* "no path found yet" */

static long examined, updates, scanned;

/* Dijkstra's algorithm, the simple O(V*V) version: V rounds, each scans
   every vertex for the closest unsettled one. Weights must be >= 0. */
static void dijkstra(const struct graph *g, int s, int dist[], int parent[])
{
    int done[MAXV] = { 0 };     /* settled: its distance is final */
    for (int v = 0; v < g->n; v++) {
        dist[v] = INF;
        parent[v] = -1;
    }
    dist[s] = 0;
    for (int round = 0; round < g->n; round++) {
        int u = -1;
        for (int v = 0; v < g->n; v++) {
            scanned++;
            if (!done[v] && dist[v] != INF && (u == -1 || dist[v] < dist[u]))
                u = v;
        }
        if (u == -1)
            break;              /* the rest are unreachable */
        done[u] = 1;
        printf("settle %c (dist %d)\\n", 'A' + u, dist[u]);
        for (const struct edge *e = g->head[u]; e != NULL; e = e->next) {
            examined++;
            if (!done[e->to] && dist[u] + e->w < dist[e->to]) {
                dist[e->to] = dist[u] + e->w;
                parent[e->to] = u;
                updates++;
                printf("  %c: %d via %c\\n", 'A' + e->to, dist[e->to], 'A' + u);
            }
        }
    }
}
`;

export const C_FILL_MATRIX = `/* Fills the n x n matrix m (all 0 to begin with) from the lists:
   m[v * n + w] is the weight of the edge v -> w, 0 if there is none. */
static void fill_matrix(const struct graph *g, int *m)
{
    for (int v = 0; v < g->n; v++)
        for (const struct edge *e = g->head[v]; e != NULL; e = e->next)
            m[v * g->n + e->to] = e->w;     /* row v, column e->to */
}
`;

/** The whole input reader, exactly as every program in the lesson starts. */
export const C_READER = [C_HEAD, C_ADD_ARC, C_READ_GRAPH, C_FREE_GRAPH].join('\n');

/* ───── input ───── */
export const MAX_VERTICES = 8;   // A..H: what the diagram lays out
export const MAX_EDGES = 16;
export const letter = (v: number) => String.fromCharCode(65 + v);

export type Edge = { a: number; b: number; w: number };
export type Graph = { n: number; directed: boolean; start: number; edges: Edge[] };
export type Arc = { to: number; w: number; edge: number };

/**
 * Parses "A B 4, A C 1, C B" (commas or new lines between edges; the weight is optional and defaults to 1).
 * n is one more than the highest letter used by an edge or the start vertex.
 */
export function parseGraph(text: string, directed: boolean, start: string): Graph | { error: string } {
  const items = text.split(/[,\n]/).map(s => s.trim()).filter(Boolean);
  if (items.length > MAX_EDGES) return { error: `At most ${MAX_EDGES} edges in the lab.` };
  const edges: Edge[] = [];
  const last = String.fromCharCode(64 + MAX_VERTICES);
  for (const it of items) {
    const m = /^([A-Za-z])\s+([A-Za-z])(?:\s+(-?\d{1,2}))?$/.exec(it);
    if (!m) return { error: `"${it}": write an edge as two letters and an optional weight, e.g. A B 4.` };
    const a = m[1].toUpperCase().charCodeAt(0) - 65, b = m[2].toUpperCase().charCodeAt(0) - 65;
    if (a >= MAX_VERTICES || b >= MAX_VERTICES) return { error: `"${it}": the lab draws vertices A to ${last} only.` };
    if (a === b) return { error: `"${it}": an edge from a vertex to itself (a self-loop) is not supported by the lab.` };
    const w = m[3] === undefined ? 1 : Number(m[3]);
    if (w === 0) return { error: `"${it}": use a non-zero weight; the matrix uses 0 for "no edge".` };
    edges.push({ a, b, w });
  }
  const s = start.trim().toUpperCase();
  if (!/^[A-Z]$/.test(s) || s.charCodeAt(0) - 65 >= MAX_VERTICES) return { error: `The start vertex must be a letter from A to ${last}.` };
  const st = s.charCodeAt(0) - 65;
  const n = Math.max(st, ...edges.flatMap(e => [e.a, e.b])) + 1;
  return { n, directed, start: st, edges };
}

/** The same graph as the C programs' standard input. */
export function toStdin(g: Graph): string {
  return `${g.n} ${g.directed ? 'd' : 'u'} ${letter(g.start)}\n` + g.edges.map(e => `${letter(e.a)} ${letter(e.b)} ${e.w}\n`).join('');
}

/** The adjacency lists add_arc builds: input order; an undirected edge A B goes on A's list, then on B's. */
export function buildLists(g: Graph): Arc[][] {
  const adj: Arc[][] = Array.from({ length: g.n }, () => []);
  g.edges.forEach((e, i) => {
    adj[e.a].push({ to: e.b, w: e.w, edge: i });
    if (!g.directed) adj[e.b].push({ to: e.a, w: e.w, edge: i });
  });
  return adj;
}

/* ───── steps ───── */
export type VState = 'new' | 'frontier' | 'done';
export type Step = {
  line: number;                       // 0-based line of `code`
  note: string;
  cur: number | null;                 // the vertex being worked on
  edge: number | null;                // index into g.edges of the edge being looked at
  arc: [number, number] | null;       // its direction in this step
  frontier: number[];
  state: VState[];
  cols: { name: string; vals: string[] }[];
  counters: [string, number][];
  out: string;                        // everything printed so far
  lists?: Arc[][];                    // lists built so far (list preset)
  matrix?: number[][];                // the matrix so far (matrix preset)
};
export type Run = { code: string; frontierName: string; steps: Step[]; output: string };

const lineOf = (code: string, text: string) => {
  const i = code.split('\n').findIndex(l => l.includes(text));
  if (i < 0) throw new Error(`graphLab: no line containing ${text}`);
  return i;
};
const pathTo = (parent: number[], v: number): string => (parent[v] === -1 ? letter(v) : `${pathTo(parent, parent[v])} -> ${letter(v)}`);
const show = (x: number, none: number, txt = '-') => (x === none ? txt : String(x));
const showV = (x: number) => (x === -1 ? '-' : letter(x));

/* The representation program: lists, then the matrix filled from them, then the byte counts. */
function representationOutput(g: Graph, adj: Arc[][]): string {
  const n = g.n;
  let o = `${n} vertices, ${g.edges.length} edges, ${g.directed ? 'directed' : 'undirected'}\nadjacency lists (neighbour:weight):\n`;
  let arcs = 0;
  for (let v = 0; v < n; v++) { o += `${letter(v)}:${adj[v].map(a => ` ${letter(a.to)}:${a.w}`).join('')}\n`; arcs += adj[v].length; }
  const m = matrixOf(g, adj);
  o += 'adjacency matrix (row = from, 0 = no edge):\n ' + Array.from({ length: n }, (_, c) => letter(c).padStart(4)).join('') + '\n';
  for (let r = 0; r < n; r++) o += letter(r) + m[r].map(x => String(x).padStart(4)).join('') + '\n';
  o += `matrix: ${n} x ${n} cells x 4 bytes = ${n * n * 4} bytes\n`;
  o += `lists:  ${arcs} nodes x 16 bytes = ${arcs * 16} bytes\n        + head and tail arrays: 416 bytes\n`;
  return o;
}
function matrixOf(g: Graph, adj: Arc[][]): number[][] {
  const m = Array.from({ length: g.n }, () => new Array<number>(g.n).fill(0));
  adj.forEach((l, v) => l.forEach(a => { m[v][a.to] = a.w; }));
  return m;
}

function listRun(g: Graph): Run {
  const code = [C_ADD_ARC, C_READ_GRAPH].join('\n');
  const adj = buildLists(g), out = representationOutput(g, adj);
  const lists: Arc[][] = Array.from({ length: g.n }, () => []);
  const steps: Step[] = [];
  let nodes = 0;
  const state = () => new Array<VState>(g.n).fill('new');
  const push = (line: number, note: string, cur: number | null, edge: number | null, arc: [number, number] | null, o = '') =>
    steps.push({ line, note, cur, edge, arc, frontier: [], state: state(), cols: [], counters: [['edges read', edge === null ? (steps.length ? g.edges.length : 0) : edge + 1], ['nodes (malloc)', nodes], ['bytes in nodes', nodes * 16]], out: o, lists: lists.map(l => l.slice()), matrix: matrixOf(g, lists) });
  push(lineOf(code, 'g->n = n;'), `The first line says ${g.n} vertices (A to ${letter(g.n - 1)}), ${g.directed ? 'directed' : 'undirected'}. Every list starts empty (NULL).`, null, null, null);
  g.edges.forEach((e, i) => {
    nodes++; lists[e.a].push({ to: e.b, w: e.w, edge: i });
    push(lineOf(code, "add_arc(g, a - 'A', b - 'A', w)"), `Edge ${letter(e.a)} ${letter(e.b)} ${e.w}: a new node ${letter(e.b)}:${e.w} is appended to ${letter(e.a)}'s list${lists[e.a].length > 1 ? ` after ${lists[e.a].length - 1} earlier node${lists[e.a].length > 2 ? 's' : ''}` : ''}.`, e.a, i, [e.a, e.b]);
    if (!g.directed) {
      nodes++; lists[e.b].push({ to: e.a, w: e.w, edge: i });
      push(lineOf(code, "add_arc(g, b - 'A', a - 'A', w)"), `Undirected, so the same edge also goes on ${letter(e.b)}'s list: node ${letter(e.a)}:${e.w}. One edge, two nodes.`, e.b, i, [e.b, e.a]);
    }
  });
  push(lineOf(code, "return start - 'A';"), `End of input: ${g.edges.length} edge${g.edges.length === 1 ? '' : 's'}, ${nodes} list node${nodes === 1 ? '' : 's'} of 16 bytes. The program then prints the lists, fills the matrix and prints both.`, null, null, null, out);
  return { code, frontierName: '', steps, output: out };
}

function matrixRun(g: Graph): Run {
  const code = C_FILL_MATRIX;
  const adj = buildLists(g), out = representationOutput(g, adj);
  const m = Array.from({ length: g.n }, () => new Array<number>(g.n).fill(0));
  const steps: Step[] = [];
  let writes = 0;
  const push = (line: number, note: string, cur: number | null, edge: number | null, arc: [number, number] | null, o = '') =>
    steps.push({ line, note, cur, edge, arc, frontier: [], state: new Array<VState>(g.n).fill('new'), cols: [], counters: [['cells written', writes], ['matrix cells', g.n * g.n], ['matrix bytes', g.n * g.n * 4]], out: o, lists: adj, matrix: m.map(r => r.slice()) });
  push(lineOf(code, 'static void fill_matrix'), `calloc gave ${g.n} x ${g.n} = ${g.n * g.n} cells, all 0, whatever the number of edges.`, null, null, null);
  adj.forEach((l, v) => l.forEach(a => {
    const old = m[v][a.to];
    m[v][a.to] = a.w; writes++;
    push(lineOf(code, 'm[v * g->n + e->to] = e->w;'), `${letter(v)}'s list has ${letter(a.to)}:${a.w}, so row ${letter(v)}, column ${letter(a.to)} (index ${v} * ${g.n} + ${a.to} = ${v * g.n + a.to}) becomes ${a.w}.${old ? ` It held ${old} from an earlier edge between the same vertices: a matrix keeps only one edge per pair.` : ''}`, v, a.edge, [v, a.to]);
  }));
  push(lineOf(code, 'for (int v = 0; v < g->n; v++)'), `Done: ${writes} cell${writes === 1 ? '' : 's'} written, ${g.n * g.n - new Set(adj.flatMap((l, v) => l.map(a => v * g.n + a.to))).size} still 0. ${g.directed ? 'Directed: row = from, column = to, so the matrix need not be symmetric.' : 'Undirected: every edge was written twice, so the matrix is symmetric.'}`, null, null, null, out);
  return { code, frontierName: '', steps, output: out };
}

function bfsRun(g: Graph): Run {
  const code = C_BFS, adj = buildLists(g), n = g.n, s = g.start;
  const dist = new Array<number>(n).fill(-1), parent = new Array<number>(n).fill(-1), st = new Array<VState>(n).fill('new');
  const queue: number[] = [];
  let head = 0, examined = 0, pushes = 0, out = '';
  const steps: Step[] = [];
  const push = (line: string, note: string, cur: number | null, a: Arc | null, from = -1) =>
    steps.push({ line: lineOf(code, line), note, cur, edge: a ? a.edge : null, arc: a ? [from, a.to] : null, frontier: queue.slice(head), state: st.slice(),
      cols: [{ name: 'dist', vals: dist.map(d => show(d, -1)) }, { name: 'parent', vals: parent.map(showV) }],
      counters: [['edges examined', examined], ['queue pushes', pushes]], out });
  dist[s] = 0; queue.push(s); pushes++; st[s] = 'frontier';
  push('queue[tail++] = s;', `Every dist starts at -1 (not reached). dist[${letter(s)}] = 0 and ${letter(s)} goes into the queue.`, null, null);
  while (head < queue.length) {
    const u = queue[head++];
    st[u] = 'done';
    out += `visit ${letter(u)} (dist ${dist[u]})\n`;
    push('int u = queue[head++];', `Take ${letter(u)} from the front of the queue (dist ${dist[u]}). ${adj[u].length ? `Its list: ${adj[u].map(a => letter(a.to)).join(', ')}.` : 'Its list is empty.'}`, u, null);
    for (const a of adj[u]) {
      examined++;
      if (dist[a.to] === -1) {
        dist[a.to] = dist[u] + 1; parent[a.to] = u; queue.push(a.to); pushes++; st[a.to] = 'frontier';
        push('queue[tail++] = e->to;', `${letter(a.to)} is new: dist[${letter(a.to)}] = ${dist[u]} + 1 = ${dist[a.to]}, parent[${letter(a.to)}] = ${letter(u)}, and it joins the back of the queue.`, u, a, u);
      } else {
        push('if (dist[e->to] == -1) {', `${letter(a.to)} already has dist ${dist[a.to]}: a vertex is queued only the first time it is seen, so it is skipped.`, u, a, u);
      }
    }
  }
  for (let v = 0; v < n; v++) out += dist[v] === -1 ? `${letter(v)}: unreachable\n` : `${letter(v)}: dist ${dist[v]}, path ${pathTo(parent, v)}\n`;
  out += `edges examined ${examined}, queue pushes ${pushes}\n`;
  const lost = dist.filter(d => d === -1).length;
  push('while (head < tail) {', `The queue is empty. ${lost ? `${lost} vertex${lost > 1 ? 'es were' : ' was'} never reached: dist stays -1.` : 'Every vertex was reached.'} Each path is read backwards through parent[].`, null, null);
  return { code, frontierName: 'queue (front first)', steps, output: out };
}

function dfsRun(g: Graph): Run {
  const code = C_DFS, adj = buildLists(g), n = g.n;
  const disc = new Array<number>(n).fill(0), fin = new Array<number>(n).fill(0), parent = new Array<number>(n).fill(-1), st = new Array<VState>(n).fill('new');
  const stack: number[] = [];
  let tick = 0, examined = 0, out = '';
  const steps: Step[] = [];
  let deepest = 0;
  const push = (line: string, note: string, cur: number | null, a: Arc | null, from = -1) =>
    steps.push({ line: lineOf(code, line), note, cur, edge: a ? a.edge : null, arc: a ? [from, a.to] : null, frontier: stack.slice(), state: st.slice(),
      cols: [{ name: 'disc', vals: disc.map(d => show(d, 0)) }, { name: 'fin', vals: fin.map(d => show(d, 0)) }, { name: 'parent', vals: parent.map(showV) }],
      counters: [['edges examined', examined], ['deepest call stack', deepest]], out });
  const visit = (u: number, depth: number) => {
    stack.push(u); deepest = Math.max(deepest, stack.length);
    disc[u] = ++tick; st[u] = 'frontier';
    out += `${' '.repeat(2 * depth)}enter ${letter(u)} (time ${disc[u]})\n`;
    push('disc[u] = ++tick;', `dfs(${letter(u)}) starts: discovered at time ${disc[u]}. ${depth ? `The call stack is ${stack.length} deep.` : 'The first call.'}`, u, null);
    for (const a of adj[u]) {
      examined++;
      if (disc[a.to] === 0) {
        parent[a.to] = u;
        push('parent[e->to] = u;', `${letter(a.to)} is undiscovered: parent[${letter(a.to)}] = ${letter(u)}, and dfs goes down into ${letter(a.to)} before looking at the rest of ${letter(u)}'s list.`, u, a, u);
        visit(a.to, depth + 1);
      } else {
        push('if (disc[e->to] == 0) {', `${letter(a.to)} was already discovered (time ${disc[a.to]})${fin[a.to] ? '' : ' and is still on the call stack'}: skip it.`, u, a, u);
      }
    }
    fin[u] = ++tick; st[u] = 'done';
    out += `${' '.repeat(2 * depth)}leave ${letter(u)} (time ${fin[u]})\n`;
    push('fin[u] = ++tick;', `${letter(u)}'s list is used up: finished at time ${fin[u]}. dfs(${letter(u)}) returns${stack.length > 1 ? ` to dfs(${letter(stack[stack.length - 2])})` : ''}.`, u, null);
    stack.pop();
  };
  visit(g.start, 0);
  for (let v = 0; v < n; v++) out += disc[v] === 0 ? `${letter(v)}: not reached\n` : `${letter(v)}: discovered ${disc[v]}, finished ${fin[v]}, parent ${showV(parent[v])}\n`;
  out += `edges examined ${examined}\n`;
  push('static void dfs(', `Back in main. ${disc.filter(d => d === 0).length ? 'The vertices never discovered are not reachable from the start.' : 'Every vertex was discovered.'} The deepest point had ${deepest} call${deepest > 1 ? 's' : ''} on the stack.`, null, null);
  return { code, frontierName: 'call stack (bottom first)', steps, output: out };
}

function dijkstraRun(g: Graph): Run {
  const code = C_DIJKSTRA, adj = buildLists(g), n = g.n, s = g.start, INF = 2147483647;
  const dist = new Array<number>(n).fill(INF), parent = new Array<number>(n).fill(-1), done = new Array<boolean>(n).fill(false);
  let examined = 0, updates = 0, scanned = 0, out = '';
  const steps: Step[] = [];
  const front = () => dist.map((d, v) => v).filter(v => !done[v] && dist[v] !== INF).sort((a, b) => dist[a] - dist[b] || a - b);
  const push = (line: string, note: string, cur: number | null, a: Arc | null, from = -1) =>
    steps.push({ line: lineOf(code, line), note, cur, edge: a ? a.edge : null, arc: a ? [from, a.to] : null, frontier: front(),
      state: dist.map((d, v) => (done[v] ? 'done' : d !== INF ? 'frontier' : 'new')),
      cols: [{ name: 'dist', vals: dist.map(d => show(d, INF, '∞')) }, { name: 'parent', vals: parent.map(showV) }, { name: 'done', vals: done.map(x => (x ? '1' : '0')) }],
      counters: [['edges examined', examined], ['updates', updates], ['vertices scanned', scanned]], out });
  dist[s] = 0;
  push('dist[s] = 0;', `Every dist starts at INF (no path yet), then dist[${letter(s)}] = 0.`, null, null);
  for (let round = 0; round < n; round++) {
    let u = -1;
    for (let v = 0; v < n; v++) { scanned++; if (!done[v] && dist[v] !== INF && (u === -1 || dist[v] < dist[u])) u = v; }
    if (u === -1) { push('break;', `Round ${round + 1}: the scan of all ${n} vertices finds no unsettled vertex with a finite dist. The rest are unreachable.`, null, null); break; }
    done[u] = true;
    out += `settle ${letter(u)} (dist ${dist[u]})\n`;
    push('done[u] = 1;', `Round ${round + 1}: a scan of all ${n} vertices picks ${letter(u)}, the unsettled vertex with the smallest dist (${dist[u]}${front().length && dist[front()[0]] === dist[u] ? '; ties go to the earlier letter' : ''}). Its dist is now final.`, u, null);
    for (const a of adj[u]) {
      examined++;
      const t = a.to, cand = dist[u] + a.w;
      if (!done[t] && cand < dist[t]) {
        const old = dist[t];
        dist[t] = cand; parent[t] = u; updates++;
        out += `  ${letter(t)}: ${dist[t]} via ${letter(u)}\n`;
        push('dist[e->to] = dist[u] + e->w;', `${dist[u]} + ${a.w} = ${cand} is less than ${old === INF ? 'INF' : old}: dist[${letter(t)}] = ${cand}, parent[${letter(t)}] = ${letter(u)}.`, u, a, u);
      } else {
        push('if (!done[e->to] && dist[u] + e->w < dist[e->to]) {', done[t]
          ? `${letter(t)} is already settled, so it is never changed again${cand < dist[t] ? `, even though ${dist[u]} + ${a.w} = ${cand} is less than ${dist[t]}: a negative weight broke the rule Dijkstra relies on` : ''}.`
          : `${dist[u]} + ${a.w} = ${cand} is not less than ${dist[t]}: no change.`, u, a, u);
      }
    }
  }
  for (let v = 0; v < n; v++) out += dist[v] === INF ? `${letter(v)}: unreachable\n` : `${letter(v)}: dist ${dist[v]}, path ${pathTo(parent, v)}\n`;
  out += `edges examined ${examined}, updates ${updates}, vertices scanned ${scanned}\n`;
  push('for (int round = 0; round < g->n; round++) {', `Finished after ${scanned} vertex scans (${n} per round): the O(V²) part. A heap would find the closest vertex without scanning them all.`, null, null);
  return { code, frontierName: 'unsettled, closest first', steps, output: out };
}

export type PresetId = 'matrix' | 'list' | 'bfs' | 'dfs' | 'dijkstra';
export const RUNNERS: Record<PresetId, (g: Graph) => Run> = { matrix: matrixRun, list: listRun, bfs: bfsRun, dfs: dfsRun, dijkstra: dijkstraRun };

export const PRESETS: { id: PresetId; title: string; text: string; directed: boolean; start: string }[] = [
  { id: 'list', title: 'Adjacency lists', text: 'A B 4, A C 1, C B 2, B D 5', directed: false, start: 'A' },
  { id: 'matrix', title: 'Adjacency matrix', text: 'A B 4, A C 1, C B 2, B D 5', directed: false, start: 'A' },
  { id: 'bfs', title: 'Breadth-first search', text: 'A B, A C, B D, C D, D E, E F', directed: false, start: 'A' },
  { id: 'dfs', title: 'Depth-first search', text: 'A B, A C, B D, C D, D E, E F', directed: false, start: 'A' },
  { id: 'dijkstra', title: 'Dijkstra', text: 'A B 4, A C 1, C B 2, B D 5, C D 8, D E 3', directed: false, start: 'A' },
];

export function findPreset(id?: string) { return PRESETS.find(p => p.id === id) ?? PRESETS[0]; }

export function run(preset: PresetId, g: Graph): Run { return RUNNERS[preset](g); }
