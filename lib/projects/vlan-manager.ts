import type { Block } from '../lessons';

/* Guided project 10: a VLAN configuration manager with save and load. Same layout as calculator.ts. */

const SOLUTION = `#include <ctype.h>
#include <stdio.h>
#include <string.h>

#define MAXVLANS 64
#define MAXPORTS 16      /* member ports per VLAN */
#define MAXNAME 33       /* VLAN names: 32 characters + '\\0' */
#define MAXPORTNAME 16   /* port names: 15 characters + '\\0' */
#define MAXLINE 128

struct member {
    char port[MAXPORTNAME];
    int tagged;          /* 1 = tagged, 0 = untagged */
};

struct vlan {
    int id;
    char name[MAXNAME];
    struct member ports[MAXPORTS];
    int nports;
};

struct table {
    struct vlan vlans[MAXVLANS];   /* kept sorted by id */
    int n;
};

/* Parses a VLAN ID: 1 to 4 digits, from 1 to 4094 (0 and 4095 are reserved). */
static int parse_id(const char *s, int *id)
{
    int value = 0, digits = 0;
    for (; *s != '\\0'; s++) {
        if (!isdigit((unsigned char)*s) || ++digits > 4)
            return 0;
        value = value * 10 + (*s - '0');
    }
    if (digits == 0 || value < 1 || value > 4094)
        return 0;
    *id = value;
    return 1;
}

static struct vlan *find_vlan(struct table *t, int id)
{
    for (int i = 0; i < t->n; i++)
        if (t->vlans[i].id == id)
            return &t->vlans[i];
    return NULL;
}

static int find_port(const struct vlan *v, const char *port)
{
    for (int i = 0; i < v->nports; i++)
        if (strcmp(v->ports[i].port, port) == 0)
            return i;
    return -1;
}

/* Runs one "vlan add|del" or "port add|del" command on t.
   Writes a message into msg and returns 0 on success, 1 on error. */
static int execute(struct table *t, char *line, char *msg, size_t size)
{
    char *words[6];
    int n = 0;
    for (char *w = strtok(line, " \\t\\n"); w != NULL && n < 6; w = strtok(NULL, " \\t\\n"))
        words[n++] = w;
    int id;

    if (n >= 2 && strcmp(words[0], "vlan") == 0 && strcmp(words[1], "add") == 0) {
        if (n != 4) { snprintf(msg, size, "usage: vlan add ID NAME"); return 1; }
        if (!parse_id(words[2], &id)) { snprintf(msg, size, "VLAN ID must be from 1 to 4094 (0 and 4095 are reserved)"); return 1; }
        if (find_vlan(t, id) != NULL) { snprintf(msg, size, "VLAN %d already exists", id); return 1; }
        if (strlen(words[3]) >= MAXNAME) { snprintf(msg, size, "name longer than %d characters", MAXNAME - 1); return 1; }
        if (t->n == MAXVLANS) { snprintf(msg, size, "too many VLANs (limit %d)", MAXVLANS); return 1; }
        int pos = t->n;
        while (pos > 0 && t->vlans[pos - 1].id > id) {   /* shift larger IDs up: the table stays sorted */
            t->vlans[pos] = t->vlans[pos - 1];
            pos--;
        }
        struct vlan *v = &t->vlans[pos];
        v->id = id;
        strcpy(v->name, words[3]);
        v->nports = 0;
        t->n++;
        snprintf(msg, size, "VLAN %d (%s) added", id, v->name);
        return 0;
    }
    if (n >= 2 && strcmp(words[0], "vlan") == 0 && strcmp(words[1], "del") == 0) {
        if (n != 3) { snprintf(msg, size, "usage: vlan del ID"); return 1; }
        if (!parse_id(words[2], &id)) { snprintf(msg, size, "VLAN ID must be from 1 to 4094 (0 and 4095 are reserved)"); return 1; }
        struct vlan *v = find_vlan(t, id);
        if (v == NULL) { snprintf(msg, size, "VLAN %d does not exist", id); return 1; }
        int i = (int)(v - t->vlans);
        for (; i < t->n - 1; i++)                         /* close the gap */
            t->vlans[i] = t->vlans[i + 1];
        t->n--;
        snprintf(msg, size, "VLAN %d deleted", id);
        return 0;
    }
    if (n >= 2 && strcmp(words[0], "port") == 0 && strcmp(words[1], "add") == 0) {
        if (n != 5) { snprintf(msg, size, "usage: port add PORT ID tagged|untagged"); return 1; }
        const char *port = words[2];
        if (strlen(port) >= MAXPORTNAME) { snprintf(msg, size, "port name longer than %d characters", MAXPORTNAME - 1); return 1; }
        if (!parse_id(words[3], &id)) { snprintf(msg, size, "VLAN ID must be from 1 to 4094 (0 and 4095 are reserved)"); return 1; }
        int tagged;
        if (strcmp(words[4], "tagged") == 0) tagged = 1;
        else if (strcmp(words[4], "untagged") == 0) tagged = 0;
        else { snprintf(msg, size, "mode must be tagged or untagged"); return 1; }
        struct vlan *v = find_vlan(t, id);
        if (v == NULL) { snprintf(msg, size, "VLAN %d does not exist", id); return 1; }
        if (find_port(v, port) >= 0) { snprintf(msg, size, "%s is already a member of VLAN %d", port, id); return 1; }
        if (!tagged) {
            for (int i = 0; i < t->n; i++) {
                int k = find_port(&t->vlans[i], port);
                if (k >= 0 && !t->vlans[i].ports[k].tagged) {
                    snprintf(msg, size, "%s is already untagged in VLAN %d", port, t->vlans[i].id);
                    return 1;
                }
            }
        }
        if (v->nports == MAXPORTS) { snprintf(msg, size, "VLAN %d has too many ports (limit %d)", id, MAXPORTS); return 1; }
        strcpy(v->ports[v->nports].port, port);
        v->ports[v->nports].tagged = tagged;
        v->nports++;
        snprintf(msg, size, "%s added to VLAN %d (%s)", port, id, tagged ? "tagged" : "untagged");
        return 0;
    }
    if (n >= 2 && strcmp(words[0], "port") == 0 && strcmp(words[1], "del") == 0) {
        if (n != 4) { snprintf(msg, size, "usage: port del PORT ID"); return 1; }
        if (!parse_id(words[3], &id)) { snprintf(msg, size, "VLAN ID must be from 1 to 4094 (0 and 4095 are reserved)"); return 1; }
        struct vlan *v = find_vlan(t, id);
        if (v == NULL) { snprintf(msg, size, "VLAN %d does not exist", id); return 1; }
        int k = find_port(v, words[2]);
        if (k < 0) { snprintf(msg, size, "%s is not a member of VLAN %d", words[2], id); return 1; }
        for (; k < v->nports - 1; k++)
            v->ports[k] = v->ports[k + 1];
        v->nports--;
        snprintf(msg, size, "%s removed from VLAN %d", words[2], id);
        return 0;
    }
    snprintf(msg, size, "unknown command");
    return 1;
}

static void show(const struct table *t)
{
    if (t->n == 0)
        printf("no VLANs\\n");
    for (int i = 0; i < t->n; i++) {
        const struct vlan *v = &t->vlans[i];
        printf("VLAN %d %s:", v->id, v->name);
        if (v->nports == 0)
            printf(" no ports");
        for (int k = 0; k < v->nports; k++)
            printf("%s %s %s", k > 0 ? "," : "", v->ports[k].port, v->ports[k].tagged ? "tagged" : "untagged");
        printf("\\n");
    }
}

/* Accepts plain file names in the working directory: letters, digits, '.', '_', '-'. */
static int valid_filename(const char *s)
{
    size_t len = strlen(s);
    if (len == 0 || len > 63 || s[0] == '.')
        return 0;
    for (; *s != '\\0'; s++)
        if (!isalnum((unsigned char)*s) && *s != '.' && *s != '_' && *s != '-')
            return 0;
    return 1;
}

/* Writes the table as commands that load can run again. */
static void save(const struct table *t, const char *file)
{
    FILE *f = fopen(file, "w");
    if (f == NULL) {
        printf("cannot write '%s'\\n", file);
        return;
    }
    for (int i = 0; i < t->n; i++)
        fprintf(f, "vlan add %d %s\\n", t->vlans[i].id, t->vlans[i].name);
    for (int i = 0; i < t->n; i++)
        for (int k = 0; k < t->vlans[i].nports; k++)
            fprintf(f, "port add %s %d %s\\n", t->vlans[i].ports[k].port, t->vlans[i].id,
                    t->vlans[i].ports[k].tagged ? "tagged" : "untagged");
    if (ferror(f) | fclose(f))     /* | not ||: fclose must always run */
        printf("error while writing '%s'\\n", file);
    else
        printf("saved %d VLAN%s to %s\\n", t->n, t->n == 1 ? "" : "s", file);
}

/* Replaces the table with the file's contents, but only if the whole file is valid. */
static void load(struct table *t, const char *file)
{
    static struct table tmp;       /* static: too large to be comfortable on the stack */
    char line[MAXLINE], msg[100];
    int lineno = 0;
    FILE *f = fopen(file, "r");
    if (f == NULL) {
        printf("cannot open '%s'; configuration unchanged\\n", file);
        return;
    }
    tmp.n = 0;
    while (fgets(line, sizeof line, f) != NULL) {
        lineno++;
        if (strchr(line, '\\n') == NULL && !feof(f)) {
            printf("%s line %d: line too long; configuration unchanged\\n", file, lineno);
            fclose(f);
            return;
        }
        if (strspn(line, " \\t\\n") == strlen(line))
            continue;                                     /* blank line */
        if (execute(&tmp, line, msg, sizeof msg) != 0) {
            printf("%s line %d: %s; configuration unchanged\\n", file, lineno, msg);
            fclose(f);
            return;
        }
    }
    fclose(f);
    *t = tmp;
    printf("loaded %d VLAN%s from %s\\n", t->n, t->n == 1 ? "" : "s", file);
}

int main(void)
{
    static struct table config;    /* static: starts empty (all zero) */
    char line[MAXLINE], copy[MAXLINE], msg[100];
    int lineno = 0;

    while (fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        if (strchr(line, '\\n') == NULL && !feof(stdin)) {
            printf("line %d: line too long\\n", lineno);
            int c;
            while ((c = getchar()) != '\\n' && c != EOF)
                ;
            continue;
        }
        strcpy(copy, line);                               /* execute changes the line it splits */
        char *cmd = strtok(copy, " \\t\\n");
        if (cmd == NULL)
            continue;                                     /* blank line */
        char *arg = strtok(NULL, " \\t\\n");
        char *extra = strtok(NULL, " \\t\\n");

        if (strcmp(cmd, "quit") == 0)
            break;
        if (strcmp(cmd, "show") == 0) {
            show(&config);
        } else if (strcmp(cmd, "save") == 0 || strcmp(cmd, "load") == 0) {
            if (arg == NULL || extra != NULL)
                printf("line %d: usage: %s FILE\\n", lineno, cmd);
            else if (!valid_filename(arg))
                printf("line %d: file name: 1 to 63 letters, digits, '.', '_' or '-', not starting with '.'\\n", lineno);
            else if (cmd[0] == 's')
                save(&config, arg);
            else
                load(&config, arg);
        } else if (execute(&config, line, msg, sizeof msg) != 0) {
            printf("line %d: %s\\n", lineno, msg);
        } else {
            printf("%s\\n", msg);
        }
    }
    printf("bye\\n");
    return 0;
}`;

export const vlanManager: Block[] = [
  { t: 'h', slug: 'vlan-manager', text: 'Project 10: VLAN configuration manager', id: 'project-vlan-manager' },
  { t: 'p', text: '**Problem statement.** A switch divides its ports into VLANs (virtual LANs). Each VLAN has a number from 1 to 4094 and a name; a port can carry several VLANs **tagged** (each frame carries an 802.1Q tag with the VLAN number), but it can belong **untagged** to only one VLAN, because an untagged frame has nothing that says which VLAN it is in. Write a small command interpreter that keeps such a VLAN table in an array of structs, enforces these rules, shows the table, and saves it to and loads it from a text file.' },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'Commands, one per line: `vlan add ID NAME`, `vlan del ID`, `port add PORT ID tagged|untagged`, `port del PORT ID`, `show`, `save FILE`, `load FILE`, `quit`. The end of input works like `quit`; both print `bye`.',
    'VLAN IDs are from 1 to 4094 (0 and 4095 are reserved) and unique; a name is one word of at most 32 characters; a port name has at most 15 characters. At most 64 VLANs and 16 ports per VLAN.',
    'A port may be a member of a VLAN only once, and untagged in only one VLAN. Deleting a VLAN removes its memberships.',
    'Each successful command prints a confirmation; each error prints `line N: message` and changes nothing.',
    '`show` lists the VLANs in order of ID, each with its ports in the order they were added, or `no VLANs`.',
    '`save FILE` writes the table as commands (`vlan add ...`, then `port add ...`) to a file in the working directory. `load FILE` reads such a file and replaces the table, but only if every line in it is valid: after any error, the current configuration stays unchanged.',
    'File names may contain only letters, digits, `.`, `_` and `-`, and must not start with `.`, so that the program cannot write outside the working directory.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Structs inside structs, arrays of structs and passing them by pointer: [[struct-basics]], [[struct-arrays]], [[structs-functions]].',
    'Splitting a command line into words and comparing them: [[text-processing]], [[string-compare]].',
    'Opening, writing and reading text files, and handling failures: [[fopen-fclose]], [[text-files]], [[file-errors]].',
    'Formatting messages into a buffer with `snprintf`: [[fn:snprintf]].',
    'Keeping each function to one job: [[function-design]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Command', 'Output'], rows: [
    ['`vlan add 10 users`', '`VLAN 10 (users) added`'],
    ['`vlan add 4095 x`', '`line N: VLAN ID must be from 1 to 4094 (0 and 4095 are reserved)`'],
    ['`port add Ethernet0 10 untagged`', '`Ethernet0 added to VLAN 10 (untagged)`'],
    ['`port add Ethernet0 20 untagged`', '`line N: Ethernet0 is already untagged in VLAN 10`'],
    ['`port add Ethernet0 20 tagged`', '`Ethernet0 added to VLAN 20 (tagged)`'],
    ['`show`', '`VLAN 10 users: Ethernet0 untagged` and `VLAN 20 servers: Ethernet0 tagged`'],
    ['`save vlans.cfg`', '`saved 2 VLANs to vlans.cfg`'],
    ['`load missing.cfg`', '`cannot open \'missing.cfg\'; configuration unchanged`'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc. The tests that save a file load it again in the same run.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Design the data.** `struct member` holds a port name and a `tagged` flag; `struct vlan` holds an ID, a name and an array of members with a count; `struct table` holds the array of VLANs and its count. Putting the whole table in one struct lets `load` build a second table and copy it with one assignment.',
    '**Split the line.** Collect up to six words with `strtok`. The number of words tells you at once whether the command has the right number of arguments.',
    '**Validate before changing anything.** Check every argument (ID range, name length, mode, existence, the untagged rule, the limits) and return an error message before the first change to the table. That is what makes "an error changes nothing" true.',
    '**Keep the VLANs sorted.** When adding, move every VLAN with a larger ID one place up, then insert the new one in the gap: `show` and `save` are then sorted without extra work. Deleting moves the later VLANs one place down.',
    '**Return messages instead of printing them.** `execute` writes its message into a buffer with `snprintf` and returns 0 or 1. The interactive loop prints the message; `load` uses the same function for each line of the file and prints only errors, with the file name and line number.',
    '**Save** commands that `load` can run again. Check `ferror` and the result of `fclose`: a full disk shows up only there.',
    '**Load into a temporary table** and copy it into the real one only after the whole file has been read without errors.',
  ] },
  { t: 'code', caption: 'A saved file', code: `vlan add 10 users
vlan add 20 servers
port add Ethernet0 10 untagged
port add Ethernet4 10 tagged
port add Ethernet4 20 untagged` },
  { t: 'exercise', id: 'project-vlan-manager-ex', solutionStdin: 'vlan add 10 users\nvlan add 20 servers\nport add Ethernet0 10 untagged\nport add Ethernet0 20 untagged\nport add Ethernet0 20 tagged\nshow\nsave vlans.cfg\nvlan del 10\nload vlans.cfg\nshow\nload missing.cfg\nquit\n', kind: 'complete', level: 'hard', title: 'Build the VLAN manager',
    task: 'Complete `vlan del` and `port add` in `execute`, then `save` and `load`. Parsing IDs, `vlan add`, `port del`, `show` and the command loop are already written. The tests cover normal use, every rule violation, saving and loading again in the same run, and loading a file that does not exist.',
    starter: `#include <ctype.h>
#include <stdio.h>
#include <string.h>

#define MAXVLANS 64
#define MAXPORTS 16      /* member ports per VLAN */
#define MAXNAME 33       /* VLAN names: 32 characters + '\\0' */
#define MAXPORTNAME 16   /* port names: 15 characters + '\\0' */
#define MAXLINE 128

struct member {
    char port[MAXPORTNAME];
    int tagged;          /* 1 = tagged, 0 = untagged */
};

struct vlan {
    int id;
    char name[MAXNAME];
    struct member ports[MAXPORTS];
    int nports;
};

struct table {
    struct vlan vlans[MAXVLANS];   /* kept sorted by id */
    int n;
};

/* Parses a VLAN ID: 1 to 4 digits, from 1 to 4094 (0 and 4095 are reserved). */
static int parse_id(const char *s, int *id)
{
    int value = 0, digits = 0;
    for (; *s != '\\0'; s++) {
        if (!isdigit((unsigned char)*s) || ++digits > 4)
            return 0;
        value = value * 10 + (*s - '0');
    }
    if (digits == 0 || value < 1 || value > 4094)
        return 0;
    *id = value;
    return 1;
}

static struct vlan *find_vlan(struct table *t, int id)
{
    for (int i = 0; i < t->n; i++)
        if (t->vlans[i].id == id)
            return &t->vlans[i];
    return NULL;
}

static int find_port(const struct vlan *v, const char *port)
{
    for (int i = 0; i < v->nports; i++)
        if (strcmp(v->ports[i].port, port) == 0)
            return i;
    return -1;
}

/* Runs one "vlan add|del" or "port add|del" command on t.
   Writes a message into msg and returns 0 on success, 1 on error. */
static int execute(struct table *t, char *line, char *msg, size_t size)
{
    char *words[6];
    int n = 0;
    for (char *w = strtok(line, " \\t\\n"); w != NULL && n < 6; w = strtok(NULL, " \\t\\n"))
        words[n++] = w;
    int id;

    if (n >= 2 && strcmp(words[0], "vlan") == 0 && strcmp(words[1], "add") == 0) {
        if (n != 4) { snprintf(msg, size, "usage: vlan add ID NAME"); return 1; }
        if (!parse_id(words[2], &id)) { snprintf(msg, size, "VLAN ID must be from 1 to 4094 (0 and 4095 are reserved)"); return 1; }
        if (find_vlan(t, id) != NULL) { snprintf(msg, size, "VLAN %d already exists", id); return 1; }
        if (strlen(words[3]) >= MAXNAME) { snprintf(msg, size, "name longer than %d characters", MAXNAME - 1); return 1; }
        if (t->n == MAXVLANS) { snprintf(msg, size, "too many VLANs (limit %d)", MAXVLANS); return 1; }
        int pos = t->n;
        while (pos > 0 && t->vlans[pos - 1].id > id) {   /* shift larger IDs up: the table stays sorted */
            t->vlans[pos] = t->vlans[pos - 1];
            pos--;
        }
        struct vlan *v = &t->vlans[pos];
        v->id = id;
        strcpy(v->name, words[3]);
        v->nports = 0;
        t->n++;
        snprintf(msg, size, "VLAN %d (%s) added", id, v->name);
        return 0;
    }
    /* TODO: "vlan del ID": check the arguments, find the VLAN, remove it by moving
       the later VLANs down one place */
    /* TODO: "port add PORT ID tagged|untagged": check the arguments and that the VLAN exists;
       refuse a port that is already a member of this VLAN, or (for untagged) a port that is
       untagged in any VLAN; check the limit, then append the member */
    if (n >= 2 && strcmp(words[0], "port") == 0 && strcmp(words[1], "del") == 0) {
        if (n != 4) { snprintf(msg, size, "usage: port del PORT ID"); return 1; }
        if (!parse_id(words[3], &id)) { snprintf(msg, size, "VLAN ID must be from 1 to 4094 (0 and 4095 are reserved)"); return 1; }
        struct vlan *v = find_vlan(t, id);
        if (v == NULL) { snprintf(msg, size, "VLAN %d does not exist", id); return 1; }
        int k = find_port(v, words[2]);
        if (k < 0) { snprintf(msg, size, "%s is not a member of VLAN %d", words[2], id); return 1; }
        for (; k < v->nports - 1; k++)
            v->ports[k] = v->ports[k + 1];
        v->nports--;
        snprintf(msg, size, "%s removed from VLAN %d", words[2], id);
        return 0;
    }
    snprintf(msg, size, "unknown command");
    return 1;
}

static void show(const struct table *t)
{
    if (t->n == 0)
        printf("no VLANs\\n");
    for (int i = 0; i < t->n; i++) {
        const struct vlan *v = &t->vlans[i];
        printf("VLAN %d %s:", v->id, v->name);
        if (v->nports == 0)
            printf(" no ports");
        for (int k = 0; k < v->nports; k++)
            printf("%s %s %s", k > 0 ? "," : "", v->ports[k].port, v->ports[k].tagged ? "tagged" : "untagged");
        printf("\\n");
    }
}

/* Accepts plain file names in the working directory: letters, digits, '.', '_', '-'. */
static int valid_filename(const char *s)
{
    size_t len = strlen(s);
    if (len == 0 || len > 63 || s[0] == '.')
        return 0;
    for (; *s != '\\0'; s++)
        if (!isalnum((unsigned char)*s) && *s != '.' && *s != '_' && *s != '-')
            return 0;
    return 1;
}

/* Writes the table as commands that load can run again. */
static void save(const struct table *t, const char *file)
{
    /* TODO: open file for writing; write one "vlan add ID NAME" line per VLAN, then one
       "port add PORT ID MODE" line per member; check for errors; print a message */
    (void)t;
    printf("save %s: not written yet\\n", file);
}

/* Replaces the table with the file's contents, but only if the whole file is valid. */
static void load(struct table *t, const char *file)
{
    /* TODO: open file (report a missing file), run every non-blank line with execute on a
       separate (static) table, stop at the first error; copy it into *t only at the end */
    (void)t;
    printf("load %s: not written yet\\n", file);
}

int main(void)
{
    static struct table config;    /* static: starts empty (all zero) */
    char line[MAXLINE], copy[MAXLINE], msg[100];
    int lineno = 0;

    while (fgets(line, sizeof line, stdin) != NULL) {
        lineno++;
        if (strchr(line, '\\n') == NULL && !feof(stdin)) {
            printf("line %d: line too long\\n", lineno);
            int c;
            while ((c = getchar()) != '\\n' && c != EOF)
                ;
            continue;
        }
        strcpy(copy, line);                               /* execute changes the line it splits */
        char *cmd = strtok(copy, " \\t\\n");
        if (cmd == NULL)
            continue;                                     /* blank line */
        char *arg = strtok(NULL, " \\t\\n");
        char *extra = strtok(NULL, " \\t\\n");

        if (strcmp(cmd, "quit") == 0)
            break;
        if (strcmp(cmd, "show") == 0) {
            show(&config);
        } else if (strcmp(cmd, "save") == 0 || strcmp(cmd, "load") == 0) {
            if (arg == NULL || extra != NULL)
                printf("line %d: usage: %s FILE\\n", lineno, cmd);
            else if (!valid_filename(arg))
                printf("line %d: file name: 1 to 63 letters, digits, '.', '_' or '-', not starting with '.'\\n", lineno);
            else if (cmd[0] == 's')
                save(&config, arg);
            else
                load(&config, arg);
        } else if (execute(&config, line, msg, sizeof msg) != 0) {
            printf("line %d: %s\\n", lineno, msg);
        } else {
            printf("%s\\n", msg);
        }
    }
    printf("bye\\n");
    return 0;
}`,
    solution: SOLUTION,
    tests: [
      { label: 'add, show and delete', stdin: 'show\nvlan add 20 servers\nvlan add 10 users\nport add Ethernet0 10 untagged\nport add Ethernet4 10 tagged\nport add Ethernet4 20 untagged\nport add Ethernet0 20 tagged\nshow\nport del Ethernet4 10\nvlan del 20\nshow\nquit\nshow\n' },
      { label: 'rule violations', stdin: 'vlan add 10 users\nvlan add 10 again\nvlan add 0 zero\nvlan add 4095 reserved\nvlan add 12a bad\nvlan add 30 abcdefghijklmnopqrstuvwxyz1234567\nvlan add 40\nport add Ethernet0 10 untagged\nvlan add 20 servers\nport add Ethernet0 20 untagged\nport add Ethernet0 10 tagged\nport add Ethernet8 99 tagged\nport add Ethernet8 20 trunk\nport add VeryLongPortName0 20 tagged\nport del Ethernet8 20\nvlan del 30\nfrobnicate\nshow\n' },
      { label: 'save, change, load again', stdin: 'vlan add 10 users\nvlan add 20 servers\nport add Ethernet0 10 untagged\nport add Ethernet4 10 tagged\nport add Ethernet4 20 untagged\nsave saved-vlans.cfg\nvlan del 10\nvlan add 30 guests\nshow\nload saved-vlans.cfg\nshow\n' },
      { label: 'missing file and bad names', stdin: 'vlan add 7 seven\nload missing.cfg\nshow\nsave ../escape.cfg\nsave .hidden\nload\n' },
      { label: 'reads commands until quit or end of input', stdin: 'quit\nshow\n' },
      { label: 'adds a VLAN', stdin: 'vlan add 10 users\nvlan add 4094 last\nvlan add 1 first\n' },
      { label: 'shows VLANs in ID order', stdin: 'show\nvlan add 20 servers\nvlan add 10 users\nshow\n' },
      { label: 'rejects bad and duplicate VLAN IDs', stdin: 'vlan add 0 zero\nvlan add 4095 reserved\nvlan add 12a bad\nvlan add -5 neg\nvlan add 10 a\nvlan add 10 b\nshow\n' },
      { label: 'checks names and argument counts', stdin: 'vlan add 30 abcdefghijklmnopqrstuvwxyz1234567\nvlan add 31 abcdefghijklmnopqrstuvwxyz123456\nvlan add 40\nvlan add 41 a b\nvlan\nfrobnicate\nshow\n' },
      { label: 'deletes a VLAN', stdin: 'vlan add 10 a\nvlan add 20 b\nvlan del 10\nvlan del 10\nvlan del 4095\nshow\n' },
      { label: 'adds tagged and untagged ports', stdin: 'vlan add 10 users\nport add Ethernet0 10 untagged\nport add Ethernet4 10 tagged\nport add Ethernet8 10 both\nport add Ethernet8 99 tagged\nshow\n' },
      { label: 'one untagged VLAN per port, no duplicate members', stdin: 'vlan add 10 a\nvlan add 20 b\nport add Ethernet0 10 untagged\nport add Ethernet0 20 untagged\nport add Ethernet0 20 tagged\nport add Ethernet0 10 tagged\nshow\n' },
      { label: 'removes ports and memberships', stdin: 'vlan add 10 a\nvlan add 20 b\nport add Ethernet0 10 untagged\nport add Ethernet0 20 tagged\nport del Ethernet0 10\nport del Ethernet0 10\nport add Ethernet0 20 untagged\nvlan del 20\nshow\n' },
      { label: 'enforces the limits', stdin: 'vlan add 10 a\nport add Ethernet0123456789 10 tagged\nport add Ethernet012345678 10 tagged\nport add p0 10 tagged\nport add p1 10 tagged\nport add p2 10 tagged\nport add p3 10 tagged\nport add p4 10 tagged\nport add p5 10 tagged\nport add p6 10 tagged\nport add p7 10 tagged\nport add p8 10 tagged\nport add p9 10 tagged\nport add p10 10 tagged\nport add p11 10 tagged\nport add p12 10 tagged\nport add p13 10 tagged\nport add p14 10 tagged\nport add p15 10 tagged\nport add p16 10 tagged\nshow\n' },
      { label: 'saves and loads the table', stdin: 'vlan add 10 users\nvlan add 20 servers\nport add Ethernet0 10 untagged\nport add Ethernet4 20 tagged\nsave m.cfg\nvlan del 10\nshow\nload m.cfg\nshow\n' },
      { label: 'refuses unsafe file names and missing files', stdin: 'vlan add 7 seven\nload missing.cfg\nsave ../escape.cfg\nsave .hidden\nsave a/b\nload\nsave x y\nshow\n' },
    ],
    milestones: [
      { title: 'Reads commands until quit or end of input', tests: [4] },
      { title: 'Adds a VLAN', tests: [5] },
      { title: 'Shows VLANs in ID order', tests: [6] },
      { title: 'Rejects bad and duplicate VLAN IDs', tests: [7] },
      { title: 'Checks names and argument counts', tests: [8] },
      { title: 'Deletes a VLAN', tests: [9] },
      { title: 'Adds tagged and untagged ports', tests: [10] },
      { title: 'One untagged VLAN per port, no duplicate members', tests: [11] },
      { title: 'Removes ports and memberships', tests: [12] },
      { title: 'Enforces the limits', tests: [13] },
      { title: 'Saves and loads the table', tests: [14] },
      { title: 'Refuses unsafe file names and missing files', tests: [15] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3] },
    ],
    hints: ['For the untagged rule, loop over all VLANs and use `find_port` on each; only an untagged membership blocks the new one.', 'In `load`, close the file on every path out of the function, including the error paths.', '`*t = tmp;` copies a whole struct, arrays inside it included.'] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['`load` of a file that does not exist', 'prints `cannot open \'NAME\'; configuration unchanged`', '`fopen` returns `NULL`; the table is not touched ([[file-errors]])'],
    ['a file with an invalid line, such as a port in a VLAN that the file does not create', 'prints `FILE line N: message; configuration unchanged`', 'the file is loaded into a temporary table, which is thrown away at the first error'],
    ['`save ../x` or `save .hidden`', 'refuses the file name', 'only plain names in the working directory are allowed'],
    ['a port added untagged to a second VLAN', 'refused, naming the VLAN where it is already untagged', 'an untagged frame cannot say which of two VLANs it belongs to'],
    ['`vlan del` of a VLAN with ports', 'deletes the VLAN and its memberships', 'the members are stored inside the VLAN struct, so they go with it'],
    ['a 17th port in one VLAN, or a 65th VLAN', 'refused with the limit in the message', 'fixed-size arrays; nothing is written past their end'],
    ['a command line longer than 127 characters', 'prints `line too long` and skips the rest of it', 'no `\\n` in the buffer and the input has not ended ([[line-input]])'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Add `port mode PORT ID tagged|untagged` to change a membership without deleting it.',
    'Accept ranges such as `vlan add 100-110 lab`, creating one VLAN per ID with a numbered name.',
    'Write the save file to a temporary name and `rename` it at the end, so that a failed save never leaves half a file.',
    'Store the VLANs in a 4096-entry lookup array indexed by ID for constant-time access, keeping the sorted list for `show`.',
    'Allocate the member lists with `malloc` and `realloc` so that there is no limit of 16 ports ([[calloc-realloc]]).',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
