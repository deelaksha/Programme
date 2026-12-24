import type { Lesson } from '../lessons';
import { C_READER, C_FILL_MATRIX, C_BFS, C_PRINT_PATH, C_DFS, C_DIJKSTRA } from '../graphLab';

/*
 * Every program on these pages reads the same input from stdin, so a tryThis can change the graph:
 *   line 1: "n kind start", e.g. "6 u A" (n vertices A.., d = directed, u = undirected; start optional, default A)
 *   then one edge per line: "A B" (weight 1) or "A B 4".
 * The shared reader and the BFS, DFS, Dijkstra and matrix functions live in lib/graphLab.ts, so the lab shows exactly
 * this C; tests/unit/graphLab.test.cjs runs these examples and compares their output with the lab's model.
 */

const prog = (...parts: string[]) => parts.join('\n');
const LIMITS_READER = C_READER.replace('#include <stdlib.h>\n', '#include <stdlib.h>\n#include <limits.h>             /* INT_MAX */\n');

const REP_MAIN = `int main(void)
{
    struct graph g;
    if (read_graph(&g) < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    int n = g.n;
    long arcs = 0;
    printf("%d vertices, %d edges, %s\\n", n, g.edges,
           g.directed ? "directed" : "undirected");

    printf("adjacency lists (neighbour:weight):\\n");
    for (int v = 0; v < n; v++) {
        printf("%c:", 'A' + v);
        for (const struct edge *e = g.head[v]; e != NULL; e = e->next) {
            printf(" %c:%d", 'A' + e->to, e->w);
            arcs++;
        }
        printf("\\n");
    }

    int *m = calloc((size_t)n * n, sizeof *m);  /* n*n cells, all 0 */
    if (m == NULL) {
        free_graph(&g);
        return 1;
    }
    fill_matrix(&g, m);
    printf("adjacency matrix (row = from, 0 = no edge):\\n ");
    for (int c = 0; c < n; c++)
        printf("%4c", 'A' + c);
    printf("\\n");
    for (int r = 0; r < n; r++) {
        printf("%c", 'A' + r);
        for (int c = 0; c < n; c++)
            printf("%4d", m[r * n + c]);
        printf("\\n");
    }

    printf("matrix: %d x %d cells x %zu bytes = %zu bytes\\n", n, n,
           sizeof *m, (size_t)n * n * sizeof *m);
    printf("lists:  %ld nodes x %zu bytes = %zu bytes\\n", arcs,
           sizeof(struct edge), (size_t)arcs * sizeof(struct edge));
    printf("        + head and tail arrays: %zu bytes\\n",
           sizeof g.head + sizeof g.tail);
    free(m);
    free_graph(&g);
    return 0;
}
`;

const BFS_MAIN = `int main(void)
{
    struct graph g;
    int dist[MAXV], parent[MAXV];
    int s = read_graph(&g);
    if (s < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    bfs(&g, s, dist, parent);
    for (int v = 0; v < g.n; v++) {
        if (dist[v] == -1) {
            printf("%c: unreachable\\n", 'A' + v);
            continue;
        }
        printf("%c: dist %d, path ", 'A' + v, dist[v]);
        print_path(parent, v);
        printf("\\n");
    }
    printf("edges examined %ld, queue pushes %ld\\n", examined, pushes);
    free_graph(&g);
    return 0;
}
`;

const DFS_MAIN = `int main(void)
{
    struct graph g;
    int disc[MAXV] = { 0 }, fin[MAXV] = { 0 }, parent[MAXV];
    int s = read_graph(&g);
    if (s < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    for (int v = 0; v < g.n; v++)
        parent[v] = -1;
    dfs(&g, s, 0, disc, fin, parent);
    for (int v = 0; v < g.n; v++) {
        if (disc[v] == 0)
            printf("%c: not reached\\n", 'A' + v);
        else
            printf("%c: discovered %d, finished %d, parent %c\\n", 'A' + v,
                   disc[v], fin[v], parent[v] == -1 ? '-' : 'A' + parent[v]);
    }
    printf("edges examined %ld\\n", examined);
    free_graph(&g);
    return 0;
}
`;

const DIJ_MAIN = `int main(void)
{
    struct graph g;
    int dist[MAXV], parent[MAXV];
    int s = read_graph(&g);
    if (s < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    dijkstra(&g, s, dist, parent);
    for (int v = 0; v < g.n; v++) {
        if (dist[v] == INF) {
            printf("%c: unreachable\\n", 'A' + v);
            continue;
        }
        printf("%c: dist %d, path ", 'A' + v, dist[v]);
        print_path(parent, v);
        printf("\\n");
    }
    printf("edges examined %ld, updates %ld, vertices scanned %ld\\n",
           examined, updates, scanned);
    free_graph(&g);
    return 0;
}
`;

const DFS_STACK = `static int order_len;
static char order[MAXV + 1];    /* the visit order, as letters */

/* The recursive version, as on the previous page, without the printing. */
static void dfs_rec(const struct graph *g, int u, int seen[])
{
    seen[u] = 1;
    order[order_len++] = (char)('A' + u);
    for (const struct edge *e = g->head[u]; e != NULL; e = e->next)
        if (!seen[e->to])
            dfs_rec(g, e->to, seen);
}

/* Depth-first with an explicit stack instead of the call stack. A vertex
   may be pushed several times; it is visited the first time it is popped.
   Returns the largest number of entries the stack held. */
static int dfs_stack(const struct graph *g, int s, int seen[])
{
    int arcs = g->directed ? g->edges : 2 * g->edges;
    int *stack = malloc(((size_t)arcs + 1) * sizeof *stack);
    int top = 0, most = 0;
    if (stack == NULL)
        return -1;
    stack[top++] = s;
    while (top > 0) {
        if (top > most)
            most = top;
        int u = stack[--top];
        if (seen[u])
            continue;           /* a stale entry: already visited */
        seen[u] = 1;
        order[order_len++] = (char)('A' + u);
        for (const struct edge *e = g->head[u]; e != NULL; e = e->next)
            if (!seen[e->to])
                stack[top++] = e->to;
    }
    free(stack);
    return most;
}

int main(void)
{
    struct graph g;
    int seen[MAXV] = { 0 };
    int s = read_graph(&g);
    if (s < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    dfs_rec(&g, s, seen);
    order[order_len] = '\\0';
    printf("recursive:      %s\\n", order);

    for (int v = 0; v < g.n; v++)
        seen[v] = 0;
    order_len = 0;
    int most = dfs_stack(&g, s, seen);
    order[order_len] = '\\0';
    printf("explicit stack: %s (stack held at most %d)\\n", order, most);
    free_graph(&g);
    return 0;
}
`;

const CYCLE = `enum { WHITE, GREY, BLACK };    /* not seen, on the current path, finished */

/* Depth-first search that reports the first edge leading back to a
   vertex still on the current path (GREY): that edge closes a cycle. */
static int has_cycle(const struct graph *g, int u, int colour[])
{
    colour[u] = GREY;
    for (const struct edge *e = g->head[u]; e != NULL; e = e->next) {
        if (colour[e->to] == GREY) {
            printf("cycle: the edge %c -> %c goes back to %c\\n",
                   'A' + u, 'A' + e->to, 'A' + e->to);
            return 1;
        }
        if (colour[e->to] == WHITE && has_cycle(g, e->to, colour))
            return 1;
    }
    colour[u] = BLACK;          /* everything reachable from u is done */
    return 0;
}

int main(void)
{
    struct graph g;
    int colour[MAXV] = { 0 };   /* all WHITE */
    if (read_graph(&g) < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    int found = 0;
    for (int v = 0; v < g.n && !found; v++)   /* every start, not just A */
        if (colour[v] == WHITE)
            found = has_cycle(&g, v, colour);
    if (!found)
        printf("no cycle\\n");
    free_graph(&g);
    return 0;
}
`;

const COMPONENTS = `/* Gives every vertex reachable from u the component number id. */
static void mark(const struct graph *g, int u, int id, int comp[])
{
    comp[u] = id;
    for (const struct edge *e = g->head[u]; e != NULL; e = e->next)
        if (comp[e->to] == -1)
            mark(g, e->to, id, comp);
}

int main(void)
{
    struct graph g;
    int comp[MAXV];
    if (read_graph(&g) < 0 || g.directed) {
        printf("need an undirected graph\\n");
        free_graph(&g);
        return 1;
    }
    for (int v = 0; v < g.n; v++)
        comp[v] = -1;
    int count = 0;
    for (int v = 0; v < g.n; v++)
        if (comp[v] == -1)
            mark(&g, v, count++, comp);   /* a new search: a new part */
    printf("%d connected component%s\\n", count, count == 1 ? "" : "s");
    for (int id = 0; id < count; id++) {
        printf("component %d:", id + 1);
        for (int v = 0; v < g.n; v++)
            if (comp[v] == id)
                printf(" %c", 'A' + v);
        printf("\\n");
    }
    free_graph(&g);
    return 0;
}
`;

const BELLMAN_FORD = `#define INF INT_MAX

/* Bellman-Ford: relax every edge, V - 1 times. Works with negative
   weights; one more pass that still improves something means a
   negative cycle (then no shortest path exists). */
static int bellman_ford(const struct graph *g, int s, int dist[], int parent[])
{
    for (int v = 0; v < g->n; v++) {
        dist[v] = INF;
        parent[v] = -1;
    }
    dist[s] = 0;
    for (int pass = 1; pass <= g->n; pass++) {
        int changed = 0;
        for (int u = 0; u < g->n; u++) {
            if (dist[u] == INF)
                continue;       /* nothing to extend from u yet */
            for (const struct edge *e = g->head[u]; e != NULL; e = e->next)
                if (dist[u] + e->w < dist[e->to]) {
                    dist[e->to] = dist[u] + e->w;
                    parent[e->to] = u;
                    changed = 1;
                }
        }
        printf("pass %d:", pass);
        for (int v = 0; v < g->n; v++)
            if (dist[v] == INF)
                printf(" %c=INF", 'A' + v);
            else
                printf(" %c=%d", 'A' + v, dist[v]);
        printf("\\n");
        if (!changed)
            return 0;           /* stable: these are the shortest paths */
        if (pass == g->n)
            return -1;          /* still improving after V - 1 passes */
    }
    return 0;
}

int main(void)
{
    struct graph g;
    int dist[MAXV], parent[MAXV];
    int s = read_graph(&g);
    if (s < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    if (bellman_ford(&g, s, dist, parent) != 0) {
        printf("negative cycle: no shortest paths\\n");
        free_graph(&g);
        return 0;
    }
    for (int v = 0; v < g.n; v++) {
        if (dist[v] == INF) {
            printf("%c: unreachable\\n", 'A' + v);
            continue;
        }
        printf("%c: dist %d, path ", 'A' + v, dist[v]);
        print_path(parent, v);
        printf("\\n");
    }
    free_graph(&g);
    return 0;
}
`;

const TOPO = `/* Kahn's algorithm. An edge "A B" means A must come before B.
   Repeatedly take a vertex with no unfinished prerequisites. order[]
   receives the vertices; the return value is how many were placed. */
static int topo_sort(const struct graph *g, int order[])
{
    int indeg[MAXV] = { 0 };    /* prerequisites not yet placed */
    int head = 0, tail = 0;     /* order[] doubles as the queue */
    for (int v = 0; v < g->n; v++)
        for (const struct edge *e = g->head[v]; e != NULL; e = e->next)
            indeg[e->to]++;
    for (int v = 0; v < g->n; v++)
        if (indeg[v] == 0)
            order[tail++] = v;
    while (head < tail) {
        int u = order[head++];
        for (const struct edge *e = g->head[u]; e != NULL; e = e->next)
            if (--indeg[e->to] == 0)
                order[tail++] = e->to;
    }
    return tail;
}

int main(void)
{
    struct graph g;
    int order[MAXV];
    if (read_graph(&g) < 0 || !g.directed) {
        printf("need a directed graph\\n");
        free_graph(&g);
        return 1;
    }
    int placed = topo_sort(&g, order);
    printf("order:");
    for (int i = 0; i < placed; i++)
        printf(" %c", 'A' + order[i]);
    printf("\\n");
    if (placed < g.n)
        printf("cycle: %d of %d could not be placed\\n", g.n - placed, g.n);
    free_graph(&g);
    return placed < g.n;
}
`;

const MEASURE = `#include <stdio.h>
#include <stdlib.h>

/* A ring of n vertices: v is joined to v+1, and n-1 to 0. BFS from 0
   runs twice, on a matrix and on lists, counting what each looks at. */

static long bfs_matrix(const unsigned char *m, int n, int *dist, int *q)
{
    long checks = 0;
    int head = 0, tail = 0;
    for (int v = 0; v < n; v++)
        dist[v] = -1;
    dist[0] = 0;
    q[tail++] = 0;
    while (head < tail) {
        int u = q[head++];
        for (int v = 0; v < n; v++) {       /* the whole row of u */
            checks++;
            if (m[(size_t)u * n + v] && dist[v] == -1) {
                dist[v] = dist[u] + 1;
                q[tail++] = v;
            }
        }
    }
    return checks;
}

/* nb[2*u] and nb[2*u+1] are the two neighbours of u. */
static long bfs_lists(const int *nb, int n, int *dist, int *q)
{
    long checks = 0;
    int head = 0, tail = 0;
    for (int v = 0; v < n; v++)
        dist[v] = -1;
    dist[0] = 0;
    q[tail++] = 0;
    while (head < tail) {
        int u = q[head++];
        for (int k = 0; k < 2; k++) {       /* only u's neighbours */
            int v = nb[2 * u + k];
            checks++;
            if (dist[v] == -1) {
                dist[v] = dist[u] + 1;
                q[tail++] = v;
            }
        }
    }
    return checks;
}

int main(void)
{
    const int sizes[] = { 10, 100, 1000, 3000 };
    printf("%6s %12s %10s %12s %8s %5s\\n", "V", "matrix B", "lists B",
           "matrix chk", "list chk", "far");
    for (int i = 0; i < 4; i++) {
        int n = sizes[i];
        unsigned char *m = calloc((size_t)n * n, 1);
        int *nb = malloc(2 * (size_t)n * sizeof *nb);
        int *dist = malloc((size_t)n * sizeof *dist);
        int *q = malloc((size_t)n * sizeof *q);
        if (!m || !nb || !dist || !q) {
            printf("out of memory at V = %d\\n", n);
            free(m), free(nb), free(dist), free(q);
            return 1;
        }
        for (int v = 0; v < n; v++) {
            int w = (v + 1) % n;
            m[(size_t)v * n + w] = m[(size_t)w * n + v] = 1;
            nb[2 * v] = w;
            nb[2 * w + 1] = v;
        }
        long cm = bfs_matrix(m, n, dist, q);
        int far = dist[n / 2];
        long cl = bfs_lists(nb, n, dist, q);
        if (dist[n / 2] != far)
            printf("the two searches disagree!\\n");
        printf("%6d %12zu %10zu %12ld %8ld %5d\\n", n, (size_t)n * n,
               2 * (size_t)n * sizeof *nb, cm, cl, far);
        free(m), free(nb), free(dist), free(q);
    }
    return 0;
}
`;

const DEGREE_SOL = `/* The number of edges leaving v: the length of v's list. */
static int out_degree(const struct graph *g, int v)
{
    int d = 0;
    for (const struct edge *e = g->head[v]; e != NULL; e = e->next)
        d++;
    return d;
}

int main(void)
{
    struct graph g;
    if (read_graph(&g) < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    int best = 0;
    for (int v = 0; v < g.n; v++) {
        printf("%c: %d\\n", 'A' + v, out_degree(&g, v));
        if (out_degree(&g, v) > out_degree(&g, best))
            best = v;
    }
    printf("most connected: %c\\n", 'A' + best);
    free_graph(&g);
    return 0;
}
`;

const DEGREE_STARTER = `/* The number of edges leaving v: the length of v's list. */
static int out_degree(const struct graph *g, int v)
{
    /* TODO: walk v's list from g->head[v] and count the nodes */
    (void)g;
    (void)v;
    return 0;
}

int main(void)
{
    struct graph g;
    if (read_graph(&g) < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    int best = 0;
    for (int v = 0; v < g.n; v++) {
        printf("%c: %d\\n", 'A' + v, out_degree(&g, v));
        if (out_degree(&g, v) > out_degree(&g, best))
            best = v;
    }
    printf("most connected: %c\\n", 'A' + best);
    free_graph(&g);
    return 0;
}
`;

const DEGREE_HARNESS = `int main(void)
{
    struct graph g;
    if (read_graph(&g) < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    for (int v = 0; v < g.n; v++)
        printf("out_degree(%c) = %d\\n", 'A' + v, out_degree(&g, v));
    free_graph(&g);
    return 0;
}
`;

const HOPS_SOL = `/* The fewest edges on a path from s to t, or -1 if there is none. */
static int hops(const struct graph *g, int s, int t)
{
    int dist[MAXV], queue[MAXV], head = 0, tail = 0;
    for (int v = 0; v < g->n; v++)
        dist[v] = -1;
    dist[s] = 0;
    queue[tail++] = s;
    while (head < tail) {
        int u = queue[head++];
        if (u == t)
            return dist[u];
        for (const struct edge *e = g->head[u]; e != NULL; e = e->next)
            if (dist[e->to] == -1) {
                dist[e->to] = dist[u] + 1;
                queue[tail++] = e->to;
            }
    }
    return -1;
}

int main(void)
{
    struct graph g;
    int s = read_graph(&g);
    if (s < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    int t = g.n - 1;            /* the last vertex */
    int h = hops(&g, s, t);
    if (h < 0)
        printf("%c to %c: unreachable\\n", 'A' + s, 'A' + t);
    else
        printf("%c to %c: %d hop%s\\n", 'A' + s, 'A' + t, h, h == 1 ? "" : "s");
    free_graph(&g);
    return 0;
}
`;

const HOPS_STARTER = `/* The fewest edges on a path from s to t, or -1 if there is none. */
static int hops(const struct graph *g, int s, int t)
{
    /* TODO: breadth-first search from s; stop when t comes out of the
       queue. Return -1 when the queue empties without reaching t. */
    (void)g;
    (void)s;
    (void)t;
    return -1;
}

int main(void)
{
    struct graph g;
    int s = read_graph(&g);
    if (s < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    int t = g.n - 1;            /* the last vertex */
    int h = hops(&g, s, t);
    if (h < 0)
        printf("%c to %c: unreachable\\n", 'A' + s, 'A' + t);
    else
        printf("%c to %c: %d hop%s\\n", 'A' + s, 'A' + t, h, h == 1 ? "" : "s");
    free_graph(&g);
    return 0;
}
`;

const HOPS_HARNESS = `int main(void)
{
    struct graph g;
    int s = read_graph(&g);
    if (s < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    for (int t = 0; t < g.n; t++)
        printf("hops(%c, %c) = %d\\n", 'A' + s, 'A' + t, hops(&g, s, t));
    free_graph(&g);
    return 0;
}
`;

const CYCLE_STARTER = `/* Depth-first search that reports an edge leading back to a vertex
   already seen: that edge closes a cycle. */
static int has_cycle(const struct graph *g, int u, int seen[])
{
    seen[u] = 1;
    for (const struct edge *e = g->head[u]; e != NULL; e = e->next) {
        if (seen[e->to]) {
            printf("cycle: the edge %c -> %c goes back to %c\\n",
                   'A' + u, 'A' + e->to, 'A' + e->to);
            return 1;
        }
        if (has_cycle(g, e->to, seen))
            return 1;
    }
    return 0;
}

int main(void)
{
    struct graph g;
    int seen[MAXV] = { 0 };
    if (read_graph(&g) < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    int found = 0;
    for (int v = 0; v < g.n && !found; v++)   /* every start, not just A */
        if (!seen[v])
            found = has_cycle(&g, v, seen);
    if (!found)
        printf("no cycle\\n");
    free_graph(&g);
    return 0;
}
`;

const TOPO_SOL = `/* Kahn's algorithm, always taking the earliest letter that is ready.
   An edge "A B" means A must come before B. order[] receives the
   vertices; the return value is how many were placed. */
static int topo_sort(const struct graph *g, int order[])
{
    int indeg[MAXV] = { 0 }, placed[MAXV] = { 0 }, count = 0;
    for (int v = 0; v < g->n; v++)
        for (const struct edge *e = g->head[v]; e != NULL; e = e->next)
            indeg[e->to]++;
    while (count < g->n) {
        int u = -1;
        for (int v = 0; v < g->n && u == -1; v++)
            if (!placed[v] && indeg[v] == 0)
                u = v;          /* the earliest ready letter */
        if (u == -1)
            break;              /* nothing is ready: a cycle */
        placed[u] = 1;
        order[count++] = u;
        for (const struct edge *e = g->head[u]; e != NULL; e = e->next)
            indeg[e->to]--;
    }
    return count;
}

int main(void)
{
    struct graph g;
    int order[MAXV];
    if (read_graph(&g) < 0 || !g.directed) {
        printf("need a directed graph\\n");
        free_graph(&g);
        return 1;
    }
    int placed = topo_sort(&g, order);
    printf("order:");
    for (int i = 0; i < placed; i++)
        printf(" %c", 'A' + order[i]);
    printf("\\n");
    if (placed < g.n)
        printf("cycle: %d of %d could not be placed\\n", g.n - placed, g.n);
    free_graph(&g);
    return placed < g.n;
}
`;

const TOPO_HARNESS = `int main(void)
{
    struct graph g;
    int order[MAXV];
    if (read_graph(&g) < 0) {
        printf("bad input\\n");
        free_graph(&g);
        return 1;
    }
    int placed = topo_sort(&g, order);
    printf("topo_sort placed %d:", placed);
    for (int i = 0; i < placed; i++)
        printf(" %c", 'A' + order[i]);
    printf("\\n");
    free_graph(&g);
    return 0;
}
`;

const QUIZ_BFS = `#include <stdio.h>

int main(void)
{
    /* undirected: A-B, A-D, B-C, C-D, C-E */
    const int m[5][5] = {
        { 0, 1, 0, 1, 0 },
        { 1, 0, 1, 0, 0 },
        { 0, 1, 0, 1, 1 },
        { 1, 0, 1, 0, 0 },
        { 0, 0, 1, 0, 0 },
    };
    int dist[5] = { 0, -1, -1, -1, -1 }, q[5], head = 0, tail = 0;
    q[tail++] = 0;
    while (head < tail) {
        int u = q[head++];
        printf("%c", 'A' + u);
        for (int v = 0; v < 5; v++)
            if (m[u][v] && dist[v] == -1) {
                dist[v] = dist[u] + 1;
                q[tail++] = v;
            }
    }
    printf(" %d\\n", dist[4]);
    return 0;
}
`;

const QUIZ_DFS = `#include <stdio.h>

/* undirected: A-B, A-D, B-C, C-D, C-E */
static const int m[5][5] = {
    { 0, 1, 0, 1, 0 },
    { 1, 0, 1, 0, 0 },
    { 0, 1, 0, 1, 1 },
    { 1, 0, 1, 0, 0 },
    { 0, 0, 1, 0, 0 },
};
static int seen[5];

static void dfs(int u)
{
    seen[u] = 1;
    printf("%c", 'A' + u);
    for (int v = 0; v < 5; v++)
        if (m[u][v] && !seen[v])
            dfs(v);
}

int main(void)
{
    dfs(0);
    printf("\\n");
    return 0;
}
`;

const REP = prog(C_READER, C_FILL_MATRIX, REP_MAIN);
const BFS = prog(C_READER, C_BFS, C_PRINT_PATH, BFS_MAIN);
const DFS = prog(C_READER, C_DFS, DFS_MAIN);
const DIJ = prog(LIMITS_READER, C_DIJKSTRA, C_PRINT_PATH, DIJ_MAIN);
const DFS_BOTH = prog(C_READER, DFS_STACK);
const CYC = prog(C_READER, CYCLE);
const COMP = prog(C_READER, COMPONENTS);
const BF = prog(LIMITS_READER, C_PRINT_PATH, BELLMAN_FORD);
const TOPO_PROG = prog(C_READER, TOPO);

/* The graphs used on several pages. */
const SCHOOL = '6 u A\nA B\nA C\nB D\nC D\nD E\nE F\n';
const SMALL = '4 u A\nA B 4\nA C 1\nC B 2\nB D 5\n';
const ROUTERS = '5 u A\nA B 4\nA C 1\nC B 2\nB D 5\nC D 8\nD E 3\n';
const NEGATIVE = '4 d A\nA B 2\nA C 3\nC B -2\nB D 1\n';
const COURSES = '6 d\nA B\nA C\nB D\nC D\nD F\nE F\n';

export const graphs: Lesson = {
  id: 'graphs',
  group: 'Data structures & algorithms',
  title: 'Graphs: BFS, DFS and shortest paths',
  icon: 'Network',
  color: '#0b7285',
  tagline: 'Vertices and edges stored as an adjacency matrix or adjacency lists, searched breadth-first and depth-first, and weighted shortest paths with Dijkstra, each measured by counting what it examines.',
  minutes: 120,
  keyPoints: [
    'A **graph** is a set of vertices joined by edges. Edges may be **directed** (one way) or undirected, and may carry a **weight** (a distance, a cost).',
    'An **adjacency matrix** uses V x V cells whatever the number of edges: 400,000,000 bytes of `int` for 10,000 vertices. **Adjacency lists** use one node per edge end (two per undirected edge) plus one head pointer per vertex: memory proportional to V + E.',
    'The order of each vertex\'s list decides the order of every search. In these programs a list keeps the input order; with head insertion it would be reversed. Distances do not depend on it; visit orders and the chosen path among equals do.',
    '**Breadth-first search** uses a queue and visits vertices in order of distance, so `dist[]` is the fewest edges from the start. `parent[]` records where each vertex was first reached; following it backwards gives the path. A vertex left at -1 is unreachable.',
    '**Depth-first search** goes as deep as possible first, with recursion or an explicit stack (the two give different visit orders). Discovery and finish times, cycle detection (an edge to a vertex still on the current path) and connected components all come from it.',
    'With lists, BFS and DFS examine each list node once: O(V + E). With a matrix every visit scans a whole row: O(V²). Counting the examined edges shows the difference.',
    '**Dijkstra** finds the cheapest paths when every weight is >= 0: settle the closest unsettled vertex, then try to improve its neighbours. The array version scans all vertices each round, O(V²); a heap makes the choice cheaper.',
    'A **negative weight** breaks Dijkstra: a settled vertex can later turn out to have a cheaper path, which Dijkstra never revisits. **Bellman-Ford** relaxes every edge V - 1 times, handles negative weights and detects negative cycles.',
    'A **topological order** lists the vertices of a directed graph so that every edge goes forwards (prerequisites first). It exists only if there is no cycle; Kahn\'s algorithm finds one, or shows that some vertices can never be placed.',
    'Free every list node: walk each list with a saved `next` pointer, exactly as for any linked list.',
  ],
  blocks: [
    { t: 'p', text: 'A school has six classrooms joined by corridors. What is the fewest number of corridors between the entrance (A) and the science lab (F), and which way do you walk? A network of routers asks the same question about links, and a GPS asks it about roads with lengths. None of these is a list or a tree: any room can connect to any other, and there may be several routes, dead ends or loops.' },
    { t: 'p', text: 'A **graph** models exactly that: **vertices** (rooms, routers, people, files) and **edges** between pairs of them (corridors, links, friendships, dependencies). This lesson builds graphs in C and answers questions about them:' },
    { t: 'table', head: ['Question', 'Algorithm', 'Page'], rows: [
      ['How do I store the graph, and how much memory does it take?', 'adjacency matrix or adjacency lists', 'Representing a graph'],
      ['Fewest edges from A to every other vertex, and the path', 'breadth-first search (a queue)', 'Breadth-first search'],
      ['Everything reachable; does a cycle exist; which parts are connected?', 'depth-first search (recursion or a stack)', 'Depth-first search, Cycles and components'],
      ['Cheapest path when edges have lengths', 'Dijkstra (weights >= 0), Bellman-Ford (negative weights)', 'Dijkstra, Negative weights'],
      ['An order that respects every prerequisite', 'topological sort', 'Topological sort'],
    ] },
    { t: 'p', text: 'Every program here reads its graph from standard input in the same small format, so you can change the graph and run again. The first line gives the number of vertices (named A, B, C, ...), `u` for undirected or `d` for directed, and optionally the start vertex. Each further line is one edge, with an optional weight (1 when left out):' },
    { t: 'code', code: '6 u A      6 vertices A..F, undirected, start at A\nA B        a corridor between A and B (weight 1)\nA C\nB D 4      an edge with weight 4\n', caption: 'The input format (the comments are not part of the input)' },
    { t: 'p', text: 'The reading code, shared by every program, is ordinary C you have met before: a structure per edge in a singly linked list ([[self-referential-structs]]), `malloc` and `free` for each node ([[malloc-free-usage]]), and `fgets` with `sscanf` for line-based input ([[fn:sscanf]]). Only the algorithms are new. The cost of each algorithm is measured the way [[lesson:complexity]] does it: the programs count the edges they examine instead of timing themselves.' },
    { t: 'code', code: C_READER, caption: 'The input reader at the top of every program on these pages' },
    { t: 'note', tone: 'info', title: 'The neighbour order rule', text: 'Each vertex\'s list keeps the **input order**: `add_arc` appends at the tail. For an undirected edge `A B`, B is appended to A\'s list and then A to B\'s list. Every search below examines a vertex\'s neighbours in this list order, which is why changing the order of the input lines can change a visit order (but never a distance).' },

    { t: 'h', slug: 'representing-a-graph', text: 'Representing a graph: matrix or lists', id: 'graph-representations' },
    { t: 'p', text: 'There are two standard ways to store which vertices are joined. An **adjacency matrix** is a V x V table: row `v`, column `w` holds the weight of the edge from v to w, or 0 for none. **Adjacency lists** give each vertex a linked list of its neighbours. The program below reads a graph into lists, fills a matrix from them, prints both and measures their memory with `sizeof`.' },
    { t: 'example', id: 'graphs-represent', title: 'The same graph as lists and as a matrix', stdin: SMALL, code: REP,
      explain: 'Four undirected edges become 8 list nodes, because each edge is stored at both ends (A\'s list has B, and B\'s list has A). The matrix is symmetric for the same reason. On the x86-64 Linux machine that recorded this output, `int` is 4 bytes and `struct edge` is 16 (two `int`s and an 8-byte pointer); the program prints what `sizeof` says, not an assumption.',
      tryThis: ['Change `u` to `d` on the first line: each edge is stored once, only at its start, and the matrix is no longer symmetric.', 'Add the line `A D 9`: one more entry in two lists, and two more non-zero cells.', 'Change the first line to `8 u A`: four isolated vertices grow the matrix from 16 to 64 cells (256 bytes) but add no list nodes.'] },
    { t: 'visual', name: 'graphLab', preset: 'list' },
    { t: 'visual', name: 'graphLab', preset: 'matrix' },
    { t: 'table', head: ['', 'Adjacency matrix', 'Adjacency lists'], rows: [
      ['Memory', 'V x V cells, whatever the edges', 'V head pointers + one node per edge end'],
      ['Is there an edge v -> w?', 'one cell: `m[v * n + w]`', 'walk v\'s list'],
      ['All neighbours of v', 'scan the whole row: V cells', 'walk v\'s list: only real neighbours'],
      ['Remove the edge v -> w', 'set one cell to 0', 'unlink the node from v\'s list (for an undirected edge, also from w\'s), as in any linked list'],
      ['Parallel edges (two A B lines)', 'one cell: the later weight wins', 'two nodes: both kept'],
      ['Good for', 'small or dense graphs, constant-time edge tests', 'sparse graphs: most real ones (roads, networks, friendships)'],
    ] },
    { t: 'example', id: 'graphs-represent-parallel', edge: true, title: 'Edge case: two edges between the same vertices', stdin: '3 d A\nA B 4\nA C 1\nA B 7\n', code: REP,
      explain: 'Two parallel edges A -> B (two links between the same pair of routers, say). The list for A keeps both, in input order. The matrix has one cell per pair, so the second write `m[0 * 3 + 1] = 7` overwrites the 4. A program that needs parallel edges, or the cheaper of the two, must decide what to do here; the matrix silently decides for it.' },
    { t: 'example', id: 'graphs-represent-bad', edge: true, title: 'Edge case: an edge to a vertex that does not exist', stdin: '3 u A\nA B\nB Z\n', code: REP,
      explain: '`Z` is not one of the 3 vertices, so `read_graph` returns -1 after A B has already been stored. `main` still calls `free_graph`, which frees the two nodes already allocated: built with `-fsanitize=address`, this run reports no leak. Exit status 1 tells a script the input was rejected.',
      tryThis: ['Change `Z` to `C`: the input is valid again.', 'Change the first line to `30 u A`: more than 26 vertices is rejected before any edge is read.'] },
    { t: 'sub', text: 'Measured: matrix or lists for a sparse graph', id: 'graph-matrix-vs-lists' },
    { t: 'p', text: 'A **sparse** graph has few edges compared with the V² possible pairs. Here each vertex of a ring has exactly two neighbours, and breadth-first search (next page) runs once over a matrix and once over lists, counting every cell or list entry it looks at.' },
    { t: 'example', id: 'graphs-measure', title: 'Bytes and checks: matrix against lists on a ring of V vertices', code: MEASURE,
      explain: 'Both searches find the same farthest distance (column `far`), but the matrix version looks at V cells for each of the V vertices it visits: V² checks and V² bytes. The list version looks at 2 entries per vertex: 2V. Multiplying V by 10 multiplies the matrix columns by 100 and the list columns by 10. This is what O(V²) against O(V + E) means, counted rather than timed.',
      tryThis: ['Add `10000` to `sizes` (and change the loop to 5): the matrix needs 100,000,000 bytes and 10⁸ checks; the lists still need 80,000 bytes. Run it on your machine; the online runner may refuse that much memory.'] },

    { t: 'h', slug: 'breadth-first-search', text: 'Breadth-first search: fewest edges', id: 'graph-bfs' },
    { t: 'p', text: 'To find the fewest corridors from A, explore in rings: first every room one corridor away, then every room two away, and so on. A **queue** (first in, first out; see [[lesson:linear-structures]]) gives exactly that order: a vertex is added at the back when first seen, and the vertex at the front is processed next. Because vertices leave the queue in order of distance, the first time a vertex is seen is along a shortest route.' },
    { t: 'list', items: [
      '`dist[v]` starts at -1, meaning "not seen yet"; the start gets 0.',
      'Take `u` from the front. For each neighbour not yet seen: `dist = dist[u] + 1`, remember `parent[v] = u` (the room you came from), and add it at the back.',
      'Every vertex enters the queue at most once, so an array of `MAXV` entries is enough.',
      'A path is read **backwards**: from v to `parent[v]` to its parent, up to the start. `print_path` recurses first and prints on the way back, so the path comes out forwards.',
    ] },
    { t: 'code', code: C_BFS, caption: 'bfs: dist[] and parent[] from one start' },
    { t: 'visual', name: 'graphLab', preset: 'bfs' },
    { t: 'example', id: 'graphs-bfs', title: 'Fewest corridors from the entrance to every classroom', stdin: SCHOOL, code: BFS,
      explain: 'A is visited at distance 0, then B and C (1), D (2), E (3), F (4). D can be reached through B or through C; it was first seen from B, because B came out of the queue first, so its path goes through B. Each undirected corridor is examined from both ends: 6 edges, 12 edges examined. 6 pushes: each vertex once.',
      tryThis: ['Swap the lines `A B` and `A C`: D\'s path now goes through C. The distances do not change.', 'Add a corridor `A E`: E drops to distance 1, F to 2.', 'Start at F (`6 u F`): the distances are measured from F instead.'] },
    { t: 'example', id: 'graphs-bfs-unreachable', edge: true, title: 'Edge case: one-way links and an unreachable vertex', stdin: '5 d A\nA B\nC A\nB D\n', code: BFS,
      explain: 'Directed edges can only be followed forwards. C has an edge **to** A, but nothing leads from A to C, so C keeps `dist == -1` and is reported unreachable, like E, which has no edges at all. Testing for -1 before printing the path matters: `print_path` would happily print just `C`, as if it were the start.',
      tryThis: ['Add `D C`: now A -> B -> D -> C, and C has distance 3.', 'Make it undirected (`5 u A`): C is one step from A.'] },

    { t: 'h', slug: 'depth-first-search', text: 'Depth-first search: as deep as possible first', id: 'graph-dfs' },
    { t: 'p', text: 'Depth-first search follows one corridor as far as it goes, and backs up only at a dead end or a room it has already seen. Written recursively it is very short: discover `u`, then call `dfs` on each undiscovered neighbour **before** looking at the next one. The call stack ([[call-stack]], [[recursion]]) remembers where to come back to.' },
    { t: 'p', text: 'Two numbers per vertex come out of it: the **discovery** time (when `dfs(u)` starts) and the **finish** time (when it returns, after everything reachable from u is done). They nest like brackets: if v is discovered while u is still open, v also finishes before u. Cycle detection and topological sort (later pages) rely on this.' },
    { t: 'code', code: C_DFS, caption: 'dfs: discovery and finish times' },
    { t: 'visual', name: 'graphLab', preset: 'dfs' },
    { t: 'example', id: 'graphs-dfs', title: 'Depth-first search of the classrooms', stdin: SCHOOL, code: DFS,
      explain: 'The indentation is the depth of recursion. From A the search goes to B, from B to D (A is already discovered), from D to C, which is a dead end (both its neighbours are discovered), back to D, on to E and F. Compare with BFS on the same graph: BFS visited C third, right after B; DFS reaches it fourth, through D. `parent[]` here gives **a** path (A -> B -> D -> C), not the shortest one: that is why fewest-hops questions need BFS.',
      tryThis: ['Swap `A B` and `A C`: the search goes down through C first.', 'Remove `C D`: C becomes a dead end straight from A.'] },
    { t: 'sub', text: 'With an explicit stack instead of recursion', id: 'graph-dfs-stack' },
    { t: 'p', text: 'Recursion depth equals the length of the path being explored, so a long chain of vertices (a million, say) can overflow the call stack. The same idea works with a stack you manage yourself on the heap: pop a vertex, skip it if already visited, otherwise visit it and push its unvisited neighbours. Because a stack gives back the **last** neighbour pushed first, this version explores a vertex\'s neighbours in reverse list order.' },
    { t: 'example', id: 'graphs-dfs-stack', title: 'Recursive and explicit-stack DFS give different orders', stdin: SCHOOL, code: DFS_BOTH,
      explain: 'Both orders are correct depth-first orders; they differ only in which neighbour is tried first. From A, the recursive version goes to B (first in A\'s list), the stack version to C (pushed last, popped first). A vertex can be pushed more than once before it is visited (B is pushed by A and again by D), so the stack is sized for one entry per edge end, not per vertex; the second copy is skipped when popped.',
      tryThis: ['To make the stack version match the recursive order, push each list in reverse. With a singly linked list that needs a small array: try it.', 'Add `A D`, `A E` and `A F`: the stack holds more entries at once.'] },

    { t: 'h', slug: 'cycles-and-components', text: 'Cycles and connected components', id: 'graph-cycles-components' },
    { t: 'sub', text: 'Cycle detection in a directed graph', id: 'graph-cycle-detection' },
    { t: 'p', text: 'In a directed graph, a cycle means you can leave a vertex and come back. A course plan with a cycle (A needs B, B needs A) can never be completed, and a build with circular dependencies cannot be ordered. DFS finds cycles with **three** states per vertex: WHITE (not seen), GREY (its `dfs` call is still running: it is on the current path) and BLACK (finished). An edge to a GREY vertex leads back up the current path: that is a cycle. An edge to a BLACK vertex is not: that vertex was finished earlier along another route.' },
    { t: 'table', head: ['Letter', 'Course'], rows: [['A', 'Programming basics'], ['B', 'Pointers'], ['C', 'Structures'], ['D', 'Linked lists'], ['E', 'Discrete maths'], ['F', 'Graph algorithms']] },
    { t: 'example', id: 'graphs-cycle', title: 'Course prerequisites without a cycle', stdin: COURSES, code: CYC,
      explain: 'An edge `A B` means "A before B". D (linked lists) is reached twice, through B and through C. The second time it is BLACK, finished, so it is correctly not a cycle. The loop in `main` starts a search from every WHITE vertex, because E cannot be reached from A.' },
    { t: 'example', id: 'graphs-cycle-found', edge: true, title: 'Edge case: one more prerequisite closes a loop', stdin: COURSES + 'F B\n', code: CYC,
      explain: 'Someone adds "graph algorithms before pointers". The search goes A -> B -> D -> F while B, D and F are all GREY, and F\'s edge to B points back into the current path: B -> D -> F -> B is a cycle, so no order of these courses can work. A two-state version (seen or not) would wrongly report a cycle on the previous example, at D: that mistake is an exercise on the practice page.' },
    { t: 'sub', text: 'Connected components', id: 'graph-components' },
    { t: 'p', text: 'In an undirected graph, a **connected component** is a group of vertices that can all reach each other. Count them by starting a fresh search from every vertex that no earlier search reached; each fresh start is a new component. Which network segments are cut off from each other, or which groups of students never share a class, are component questions.' },
    { t: 'example', id: 'graphs-components', title: 'Three separate groups in one graph', stdin: '8 u\nA B\nB C\nD E\nF G\nG H\nH F\n', code: COMP,
      explain: '`mark` is DFS that writes a component number instead of times. The search from A reaches B and C; D is unmarked, so a second search starts there; F starts the third. Every vertex is marked exactly once and every list node examined once, so the whole count is O(V + E).',
      tryThis: ['Add `C D`: two components merge, leaving 2.', 'Change the first line to `9 u`: I has no edges and is a component of its own.'] },

    { t: 'h', slug: 'dijkstra-shortest-paths', text: 'Shortest paths with weights: Dijkstra', id: 'graph-dijkstra' },
    { t: 'p', text: 'When links have lengths (milliseconds, kilometres, costs), the fewest edges is not the same as the cheapest path. BFS ignores the weights entirely:' },
    { t: 'example', id: 'graphs-bfs-weights', edge: true, title: 'Edge case: BFS on a weighted graph finds the fewest hops, not the cheapest', stdin: ROUTERS, code: BFS,
      explain: 'BFS says E is 3 hops away, through A -> B -> D -> E. With the weights, that route costs 4 + 5 + 3 = 12. The route A -> C -> B -> D -> E has one more hop but costs 1 + 2 + 5 + 3 = 11. Dijkstra, below, finds it.' },
    { t: 'p', text: '**Dijkstra\'s algorithm** grows a set of **settled** vertices whose cheapest distance is final. Each round it settles the unsettled vertex with the smallest tentative distance, then **relaxes** each of its edges: if going through u is cheaper than the best path known to a neighbour, that neighbour\'s distance and parent are updated. Why is the closest unsettled vertex final? Any other route to it would have to leave the settled set through some vertex that is at least as far away, and with weights >= 0 the rest of that route cannot make it cheaper.' },
    { t: 'code', code: C_DIJKSTRA, caption: 'dijkstra: the O(V²) array version' },
    { t: 'visual', name: 'graphLab', preset: 'dijkstra' },
    { t: 'example', id: 'graphs-dijkstra', title: 'Cheapest routes between routers', stdin: ROUTERS, code: DIJ,
      explain: 'C is settled first after A (distance 1), and the update "B: 3 via C" replaces the direct 4. D is first given 9 via C, then 8 via B. Every round scans all 5 vertices to find the closest one: 25 vertex scans for 5 rounds, the V² part. Ties between equal distances go to the earlier letter, because the scan runs from A and replaces only on a strictly smaller distance.',
      tryThis: ['Change `C B 2` to `C B 9`: B keeps the direct link (4), and the route to E changes.', 'Change the first line to `6 u A`: F is unreachable, the sixth round finds nothing and stops (`break`), and it is reported as unreachable.'] },
    { t: 'note', tone: 'info', title: 'The heap version', text: 'Scanning every vertex each round costs O(V) per round, O(V²) in all, which is fine for dense graphs and small V. For large sparse graphs the closest unsettled vertex is kept in a **binary heap** (a priority queue, built in [[lesson:trees]]): taking the minimum and updating a distance each cost O(log V), giving O((V + E) log V). The relaxation step is exactly the same.' },

    { t: 'h', slug: 'negative-weights', text: 'Negative weights break Dijkstra', id: 'graph-negative-weights' },
    { t: 'p', text: 'Dijkstra\'s argument needs every weight >= 0: going further can never make a path cheaper. A negative weight (a refund, a gain) breaks that, and Dijkstra then returns a wrong answer without any warning:' },
    { t: 'example', id: 'graphs-dijkstra-negative', edge: true, title: 'Edge case: a negative edge, and a confidently wrong answer', stdin: NEGATIVE, code: DIJ,
      explain: 'B (2) is settled before C (3), so its distance is declared final. Only then does C\'s edge `C B -2` show that A -> C -> B costs 3 - 2 = 1, but B is already settled and is never changed again, and neither is D, which was computed from B\'s old distance. The true answers are B = 1 and D = 2. Removing the `!done[e->to]` test does not fix it: B would be updated to 1, but its outgoing edges were already relaxed with the old value, so D would still be wrong.' },
    { t: 'p', text: '**Bellman-Ford** makes no such assumption. It relaxes **every** edge, over and over: after pass k, every path of at most k edges has been found. A shortest path without a cycle has at most V - 1 edges, so V - 1 passes are enough. If a V-th pass still improves something, there is a **negative cycle**: going round it again always lowers the cost, and no shortest path exists. The price is O(V x E) work instead of Dijkstra\'s O(V²).' },
    { t: 'example', id: 'graphs-bellman-ford', title: 'Bellman-Ford on the same graph: the right answer', stdin: NEGATIVE, code: BF,
      explain: 'Pass 1 already finds B = 1 through C: each pass goes through the lists in letter order, so when C\'s list is relaxed, A\'s list has already set C = 3. B\'s list was relaxed earlier in that pass, with B = 2, so D is still 3. Pass 2 carries the improvement on to D = 2. Pass 3 changes nothing, so the program stops early.',
      tryThis: ['Use the input `3 d A`, `A B 1`, `B C -3`, `C B 1`: the cycle B -> C -> B has total weight -2, the distances keep falling every pass, and the program reports a negative cycle.'] },

    { t: 'h', slug: 'topological-sort', text: 'Topological sort: an order that respects prerequisites', id: 'graph-topological-sort' },
    { t: 'p', text: 'In which order can the six courses be taken so that every prerequisite comes first? A **topological order** of a directed graph lists every vertex so that each edge points forwards. **Kahn\'s algorithm** does it by counting: `indeg[v]` is the number of v\'s prerequisites not yet placed. Every vertex with 0 can go now; placing it removes one prerequisite from each of its successors, and those that reach 0 join the queue. The array `order[]` is itself the queue.' },
    { t: 'example', id: 'graphs-topo', title: 'A valid order for the courses', stdin: COURSES, code: TOPO_PROG,
      explain: 'A and E have no prerequisites and are placed first. Placing A frees B and C; D waits for both. F waits for D and E. Several orders are valid (E could come anywhere before F); this one takes vertices in the order they become ready, starting with A and E in letter order. Each vertex is placed once and each edge decreases one counter: O(V + E).',
      tryThis: ['Add `E A` (discrete maths before programming basics): E must now come first.', 'Change `6 d` to `6 u`: the program refuses, since an undirected edge has no direction to respect.'] },
    { t: 'example', id: 'graphs-topo-cycle', edge: true, title: 'Edge case: a cycle means no order exists', stdin: '4 d\nA B\nB C\nC B\nC D\n', code: TOPO_PROG,
      explain: 'B needs C and C needs B, so neither ever reaches 0 prerequisites, and D, which waits for C, is stuck too. The program places what it can and reports how many vertices are left: the same answer as the cycle check, found by counting instead of searching. It exits with status 1.' },

    { t: 'h', slug: 'where-graphs-are-used', text: 'Where graphs are used' },
    { t: 'uses', items: [
      { icon: 'Router', title: 'Routing protocols', text: 'In OSPF every router builds a map of the network\'s links and runs Dijkstra\'s shortest-path-first calculation on it to fill its routing table (RFC 2328, section 16.1).' },
      { icon: 'Hammer', title: 'Build systems', text: '`make` treats targets and prerequisites as a directed graph and builds prerequisites first: a topological order. It reports circular dependencies instead of looping.' },
      { icon: 'Globe', title: 'Social graphs', text: '"People you may know" are friends of friends: vertices at distance 2 in a breadth-first search from you.' },
      { icon: 'Package', title: 'Package managers', text: 'Installing a package means installing its dependencies first, again a topological order; a cycle or a missing dependency is reported before anything is installed.' },
      { icon: 'Database', title: 'Garbage collectors', text: 'A mark phase is a graph search: objects are vertices, pointers are edges, and whatever the search from the roots never reaches is garbage.' },
      { icon: 'GitBranch', title: 'Version control', text: 'Commit history is a directed acyclic graph: each commit points to its parents, and finding the common ancestor of two branches is a search in it.' },
    ] },
    { t: 'p', text: 'The [[lesson:projects]] lesson includes a routing table project: there the question is the reverse one, matching an address to the best route a router already has, using a prefix trie.' },

    { t: 'h', slug: 'graphs-practice-and-assessment', text: 'Practice and assessment' },
    { t: 'p', text: 'Each exercise starts from the same input reader. Tests run your program on several graphs, and the function-level tests call your function directly from a test `main`, so keep the function names and parameters given in the task.' },
    { t: 'exercise', id: 'graphs-ex-degree', kind: 'complete', level: 'easy', title: 'Out-degree: count a vertex\'s neighbours',
      task: 'Complete `out_degree(g, v)` so that it returns the number of edges leaving `v`: the number of nodes in `v`\'s adjacency list. `main` already prints each vertex\'s degree and the most connected vertex (the earliest letter on a tie). In an undirected graph every edge counts at both ends; parallel edges count twice.',
      starter: prog(C_READER, DEGREE_STARTER), solution: prog(C_READER, DEGREE_SOL), harness: DEGREE_HARNESS,
      tests: [
        { stdin: '5 u\nA B\nA C\nA D\nB C\n', label: 'undirected; E has no edges' },
        { stdin: '4 d\nA B\nB C\nC D\nD A\nD B\n', label: 'directed: only outgoing edges count' },
        { stdin: '3 d\nA B\nA C\nA B\n', fn: true, label: 'out_degree with a parallel edge' },
        { stdin: '1 u\n', fn: true, label: 'out_degree of a single vertex, no edges' },
        { stdin: '6 u\nA B\nC D\nE F\nF A\n', fn: true, label: 'out_degree on an undirected graph' },
      ],
      hints: ['Start a pointer at `g->head[v]` and follow `->next` until it is `NULL`, adding 1 per node.', 'The lists already contain both ends of every undirected edge; there is nothing special to do for undirected graphs.'],
      explain: 'The degree is the length of the list. With an adjacency matrix the same question needs a scan of the whole row (V cells) however few neighbours there are; with lists it costs one step per neighbour.' },

    { t: 'exercise', id: 'graphs-ex-hops', kind: 'write', level: 'medium', title: 'Hops between two vertices',
      task: 'Write `static int hops(const struct graph *g, int s, int t)`: the fewest edges on a path from `s` to `t`, `0` when `s == t`, and `-1` when `t` cannot be reached. `main` asks for the hops from the start vertex to the last vertex. Use breadth-first search; you do not need `parent[]`.',
      starter: prog(C_READER, HOPS_STARTER), solution: prog(C_READER, HOPS_SOL), harness: HOPS_HARNESS,
      tests: [
        { stdin: SCHOOL, label: 'the classrooms: A to F' },
        { stdin: '4 d A\nA B\nC D\n', label: 'directed, D unreachable' },
        { stdin: '5 d C\nA B\nC A\nB D\n', fn: true, label: 'hops from C to every vertex (directed)' },
        { stdin: '6 u A\nA B\nB C\nC D\nD E\nE F\nA F\n', fn: true, label: 'a ring: the short way round' },
        { stdin: '3 u B\n', fn: true, label: 'no edges at all' },
      ],
      hints: ['Copy the shape of `bfs`: `dist[]` set to -1, the start at 0 and in the queue, then the loop. The answer is `dist[t]` once the queue is empty.', 'If the first test passes but the ring fails, check that a vertex gets its distance when it is **first** put in the queue, not when it is taken out: a later, longer route must not overwrite it.', 'For `s == t` the answer is 0 without looking at any edge.'],
      explain: 'Breadth-first search reaches vertices in order of distance, so the first distance given to `t` is the smallest. You can stop as soon as `t` leaves the queue (or is first seen); searching the whole graph gives the same answer with more work. Depth-first search would also reach `t`, but along whatever path it happens to take first.' },

    { t: 'exercise', id: 'graphs-ex-cycle', kind: 'fix', level: 'medium', title: 'A cycle check that sees cycles everywhere',
      task: 'This program should print `no cycle` for a directed graph without cycles and name the closing edge otherwise. It reports a cycle for the diamond A -> B, A -> C, B -> D, C -> D, which has none. Fix `has_cycle` so that every test passes. Keep the output format.',
      starter: prog(C_READER, CYCLE_STARTER), solution: CYC,
      tests: [
        { stdin: '4 d\nA B\nA C\nB D\nC D\n', label: 'a diamond: no cycle' },
        { stdin: '4 d\nA B\nB C\nC A\nC D\n', label: 'a real cycle A -> B -> C -> A' },
        { stdin: '5 d\nA B\nC D\nD E\nE C\n', label: 'a cycle not reachable from A' },
        { stdin: '4 d\nB A\nC A\nD A\n', label: 'three edges into A: no cycle' },
        { stdin: COURSES, label: 'the course plan: no cycle' },
      ],
      hints: ['In the diamond, which vertex is reached a second time? Is it on the current path at that moment, or already finished?', 'Two states are not enough. A vertex needs a third state: "its call is still running" (on the path) as opposed to "finished". Only an edge to a vertex that is still on the path closes a cycle.', 'Set the state to finished just before `has_cycle` returns 0.'],
      explain: 'Reaching an already-seen vertex is normal in a directed graph: D is reached through B, finished, and reached again through C. It is a cycle only if the vertex is still on the current path, an ancestor in the recursion. The fix marks a vertex GREY on entry and BLACK on exit, reports an edge to a GREY vertex, and recurses only into WHITE vertices. `main` must start from every WHITE vertex, as before.' },

    { t: 'exercise', id: 'graphs-ex-topo', kind: 'modify', level: 'hard', title: 'Course order: earliest letter first',
      task: 'The program below prints a valid course order with Kahn\'s algorithm, taking ready courses in the order they became ready. Modify `topo_sort` so that whenever several courses are ready it always takes the **earliest letter** (so `A D, B C` gives `A B C D`, not `A B D C`). Keep the function\'s name, parameters and return value: it fills `order[]` and returns how many vertices were placed, fewer than `n` when there is a cycle.',
      starter: TOPO_PROG, solution: prog(C_READER, TOPO_SOL), harness: TOPO_HARNESS,
      tests: [
        { stdin: '4 d\nA D\nB C\n', label: 'two independent chains' },
        { stdin: COURSES, label: 'the course plan' },
        { stdin: '6 d\nA B\nA C\nB D\nC D\nD F\nE F\n', fn: true, label: 'topo_sort on the course plan' },
        { stdin: '5 d\nE A\nD B\nC A\n', fn: true, label: 'topo_sort: later letters first' },
        { stdin: '4 d\nA B\nB C\nC B\nC D\n', fn: true, label: 'topo_sort with a cycle' },
      ],
      hints: ['A FIFO queue gives the order in which courses became ready. You need the smallest ready letter instead: each round, scan the vertices from A for one that is not placed yet and has `indeg == 0`.', 'Keep a `placed[]` array so a vertex is not taken twice. When a scan finds nothing ready, stop: the rest are on or behind a cycle.', 'The scan makes it O(V²), like the simple Dijkstra; a priority queue (a heap) would make it O((V + E) log V).'],
      explain: 'Kahn\'s algorithm allows any ready vertex to go next; the choice only changes which valid order you get. Picking the smallest by scanning is the same idea as the array version of Dijkstra: a priority instead of first-in, first-out. The cycle check still works: a vertex on a cycle never reaches 0.' },

    { t: 'quiz', id: 'graphs-quiz', title: 'Graphs: assessment', questions: [
      { q: 'What does this breadth-first search print? (The neighbours of each vertex are checked in column order A to E.)', code: QUIZ_BFS, output: true,
        options: ['ABDCE 3', 'ABCDE 3', 'ABDCE 2', 'ABCDE 4'], answer: 0,
        why: 'From A the queue receives B and D (distance 1). B adds C (distance 2); D finds C already seen. C adds E at distance 3. The queue order is A B D C E.',
        wrong: ['', 'That takes C before D, but D was queued (from A) before C was queued (from B).', 'E is reached from C, which is at distance 2, so E is at 3.', 'BFS takes D (distance 1) before C (distance 2).'] },
      { q: 'And this depth-first search on the same graph?', code: QUIZ_DFS, output: true,
        options: ['ABDCE', 'ABCDE', 'ADCBE', 'ABCED'], answer: 1,
        why: 'dfs(A) calls dfs(B) first; B\'s first unseen neighbour is C; C\'s first unseen neighbour is D (B is seen); D has nothing new, so C continues with E.',
        wrong: ['That is the breadth-first order.', '', 'A\'s row is scanned from column A, so B (column B) comes before D.', 'C\'s row reaches column D before column E.'] },
      { q: 'A network has 10,000 routers and 30,000 links (undirected). Stored as in this lesson, with 4-byte `int` cells and 16-byte list nodes, how much do the matrix and the list nodes take?',
        options: ['Matrix 400,000,000 bytes; list nodes 960,000 bytes', 'Matrix 40,000 bytes; list nodes 480,000 bytes', 'Both about 1 MB', 'Matrix 1,200,000,000 bytes; list nodes 480,000 bytes'], answer: 0,
        why: 'The matrix has 10,000 x 10,000 = 10⁸ cells of 4 bytes, whatever the number of links. The lists hold each undirected link twice: 60,000 nodes of 16 bytes.' },
      { q: 'You need the fewest hops from one router to every other, ignoring link costs. Which algorithm, and why?',
        options: ['Depth-first search, because it goes deep first', 'Breadth-first search, because vertices leave the queue in order of distance', 'Dijkstra, because BFS can miss shorter paths when there are cycles', 'Topological sort'], answer: 1,
        why: 'BFS discovers every vertex at distance k before any at distance k + 1, so the first time a vertex is seen is along a fewest-edges path. DFS finds a path, not the shortest one. Dijkstra also works (all weights 1) but does more work.' },
      { q: 'Why can Dijkstra\'s algorithm give a wrong answer when an edge has a negative weight?',
        options: ['It overflows `INT_MAX`', 'A vertex is declared final (settled) before a cheaper path through a later vertex is found, and it is never revisited', 'It visits vertices in the wrong order because the queue is FIFO', 'It cannot handle directed edges'], answer: 1,
        why: 'Settling the closest vertex is safe only if no path can get cheaper by going further. With a negative edge it can, so a settled distance may be too large; Bellman-Ford handles this case.' },
      { q: 'In the DFS cycle check, an edge u -> v is found where v is BLACK (finished). What does it mean?',
        options: ['A cycle through u and v', 'Nothing special: v was completely explored earlier, along another route', 'v is unreachable', 'The graph is undirected'], answer: 1,
        why: 'Only an edge to a GREY vertex, one whose call is still on the stack, leads back into the current path. A BLACK vertex has already finished, so u cannot be reachable from it (otherwise u would have been explored inside v\'s call).' },
      { q: 'Edges (A before B): A C, B C, C D, B D. Which is NOT a valid topological order?',
        options: ['A B C D', 'B A C D', 'A C B D', 'All three are valid'], answer: 2,
        why: 'C needs both A and B before it. In A C B D, C comes before B, which breaks the edge B C.' },
      { q: 'An undirected graph is read from 5 input lines (5 edges). How many `struct edge` nodes are allocated, and how many must `free_graph` free?',
        options: ['5 and 5', '10 and 10', '10 and 5', '5 and 10'], answer: 1,
        why: '`read_graph` calls `add_arc` twice per undirected edge, once for each end, and `free_graph` walks every list, so all 10 nodes are freed. Freeing only 5 would leak the other half.' },
    ] },
  ],
};
