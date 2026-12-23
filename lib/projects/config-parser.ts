import type { Block } from '../lessons';

/* Guided project 7: an INI-style configuration parser. Same layout as calculator.ts. */

const SOLUTION = `#include <ctype.h>
#include <stdio.h>
#include <string.h>

#define MAXLINE 120      /* longest accepted line, without the newline */
#define MAXNAME 32       /* section and key names: 31 characters + '\\0' */
#define MAXSETTINGS 100

struct setting {
    char section[MAXNAME];
    char key[MAXNAME];
    char value[MAXLINE + 1];
    int line;            /* where the key was defined */
};

static struct setting settings[MAXSETTINGS];
static int nsettings = 0;

/* Reads one line without its newline. Returns 1, 0 at the end of input,
   or -1 if the line was too long (the rest of it is skipped). */
static int read_line(char *buf, int size)
{
    if (fgets(buf, size, stdin) == NULL)
        return 0;
    size_t len = strcspn(buf, "\\n");
    if (buf[len] == '\\n' || feof(stdin)) {
        buf[len] = '\\0';
        return 1;
    }
    int c;
    while ((c = getchar()) != '\\n' && c != EOF)
        ;
    return -1;
}

/* Removes leading and trailing white space; returns the start of the trimmed text. */
static char *trim(char *s)
{
    while (isspace((unsigned char)*s))
        s++;
    size_t len = strlen(s);
    while (len > 0 && isspace((unsigned char)s[len - 1]))
        s[--len] = '\\0';
    return s;
}

static struct setting *find(const char *section, const char *key)
{
    for (int i = 0; i < nsettings; i++)
        if (strcmp(settings[i].section, section) == 0 && strcmp(settings[i].key, key) == 0)
            return &settings[i];
    return NULL;
}

/* Parses one configuration line. Returns 1 if it reported an error, otherwise 0. */
static int parse_line(char *line, int lineno, char *section)
{
    char *s = trim(line);
    if (*s == '\\0' || *s == '#' || *s == ';')
        return 0;                          /* blank line or comment */

    if (*s == '[') {
        size_t len = strlen(s);
        if (s[len - 1] != ']') {
            printf("line %d: missing ']' in section header\\n", lineno);
            return 1;
        }
        s[len - 1] = '\\0';
        char *name = trim(s + 1);
        if (*name == '\\0') {
            printf("line %d: empty section name\\n", lineno);
            return 1;
        }
        if (strlen(name) >= MAXNAME) {
            printf("line %d: section name longer than %d characters\\n", lineno, MAXNAME - 1);
            return 1;
        }
        strcpy(section, name);
        return 0;
    }

    char *eq = strchr(s, '=');
    if (eq == NULL) {
        printf("line %d: missing '=' (expected key = value)\\n", lineno);
        return 1;
    }
    *eq = '\\0';
    char *key = trim(s);
    char *value = trim(eq + 1);
    if (*key == '\\0') {
        printf("line %d: empty key\\n", lineno);
        return 1;
    }
    if (strlen(key) >= MAXNAME) {
        printf("line %d: key longer than %d characters\\n", lineno, MAXNAME - 1);
        return 1;
    }
    if (section[0] == '\\0') {
        printf("line %d: key '%s' outside any section\\n", lineno, key);
        return 1;
    }
    if (value[0] == '"') {
        size_t len = strlen(value);
        if (len < 2 || value[len - 1] != '"') {
            printf("line %d: unterminated quoted value\\n", lineno);
            return 1;
        }
        value[len - 1] = '\\0';             /* drop the closing quote ... */
        value++;                           /* ... and the opening one */
    }
    const struct setting *old = find(section, key);
    if (old != NULL) {
        printf("line %d: duplicate key '%s' in [%s] (first defined on line %d)\\n",
               lineno, key, section, old->line);
        return 1;
    }
    if (nsettings == MAXSETTINGS) {
        printf("line %d: too many settings (limit %d)\\n", lineno, MAXSETTINGS);
        return 1;
    }
    struct setting *st = &settings[nsettings++];
    strcpy(st->section, section);
    strcpy(st->key, key);
    strcpy(st->value, value);
    st->line = lineno;
    return 0;
}

/* Answers one query line: get section.key */
static void answer(char *line, int lineno)
{
    char *s = trim(line);
    if (*s == '\\0')
        return;
    if (strncmp(s, "get ", 4) != 0) {
        printf("line %d: unknown query (expected: get section.key)\\n", lineno);
        return;
    }
    char *name = trim(s + 4);
    char *dot = strchr(name, '.');
    if (dot == NULL || dot == name || dot[1] == '\\0') {
        printf("line %d: expected section.key\\n", lineno);
        return;
    }
    *dot = '\\0';
    const struct setting *st = find(name, dot + 1);
    if (st == NULL)
        printf("%s.%s: not found\\n", name, dot + 1);
    else
        printf("%s.%s = \\"%s\\"\\n", name, dot + 1, st->value);
}

int main(void)
{
    char line[MAXLINE + 2];                /* the text, '\\n' and '\\0' */
    char section[MAXNAME] = "";            /* the current section; "" before the first */
    int lineno = 0, errors = 0, r;

    while ((r = read_line(line, sizeof line)) != 0) {
        lineno++;
        if (r < 0) {
            printf("line %d: line longer than %d characters\\n", lineno, MAXLINE);
            errors++;
            continue;
        }
        if (strcmp(trim(line), "---") == 0)
            break;
        errors += parse_line(line, lineno, section);
    }

    printf("%d error%s, %d setting%s\\n", errors, errors == 1 ? "" : "s",
           nsettings, nsettings == 1 ? "" : "s");
    for (int i = 0; i < nsettings; i++)
        printf("%s.%s = \\"%s\\"\\n", settings[i].section, settings[i].key, settings[i].value);

    if (r != 0) {                          /* stopped at ---: answer the queries */
        printf("queries:\\n");
        while ((r = read_line(line, sizeof line)) != 0) {
            lineno++;
            if (r < 0)
                printf("line %d: line longer than %d characters\\n", lineno, MAXLINE);
            else
                answer(line, lineno);
        }
    }
    return 0;
}`;

export const configParser: Block[] = [
  { t: 'h', slug: 'config-parser', text: 'Project 7: Configuration file parser', id: 'project-config-parser' },
  { t: 'p', text: '**Problem statement.** Many programs read their settings from an INI-style text file: `[section]` headers followed by `key = value` lines. Write a parser that reads such a file from standard input, checks every line, reports each error with its line number and keeps going, then prints all valid settings. After a line containing only `---`, the rest of the input is a list of queries of the form `get section.key`, which the program answers from the parsed settings.' },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'Ignore blank lines and comment lines, whose first non-blank character is `#` or `;`. A `#` later in a line is part of the value: only whole lines are comments.',
    '`[name]` starts a section. White space around the line and inside the brackets is removed, so `[ database ]` is the section `database`. Re-opening a section adds more keys to it.',
    '`key = value`: split at the first `=` and trim white space around the key and the value. A value in double quotes keeps its inner spaces; the quotes themselves are removed.',
    'Report these errors as `line N: message` and skip the line: missing `]`, empty section name, missing `=`, empty key, key outside any section, unterminated quote, duplicate key in the same section (the first value is kept), names longer than 31 characters, lines longer than 120 characters, more than 100 settings.',
    'At `---` or the end of input, print the number of errors and settings, then every setting as `section.key = "value"` in the order they were defined.',
    'After `---`, answer each `get section.key` line with `section.key = "value"` or `section.key: not found`; any other non-blank line is an unknown query.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Reading lines with `fgets` and detecting a line that did not fit: [[line-input]], [[fn:fgets]].',
    'Trimming, splitting at a character with `strchr`, and comparing with `strcmp`: [[text-processing]], [[fn:strchr]], [[string-compare]].',
    'An array of structs as the settings table: [[struct-basics]], [[struct-arrays]].',
    'Checking every piece of input before trusting it: [[input-validation]].',
    'Splitting the work into small functions with clear jobs: [[function-design]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input line', 'Result'], rows: [
    ['`[server]`', 'the following keys belong to `server`'],
    ['`port=8080`', 'stored as `server.port = "8080"`'],
    ['`greeting = "  Hello  "`', 'stored with its spaces: `"  Hello  "`'],
    ['`debug = 1` before any section', '`line N: key \'debug\' outside any section`'],
    ['`port = 9090` again in `[server]`', '`line N: duplicate key \'port\' in [server] (first defined on line M)`'],
    ['`verbose`', '`line N: missing \'=\' (expected key = value)`'],
    ['`get server.port` after `---`', '`server.port = "8080"`'],
    ['`get server.user` after `---`', '`server.user: not found`'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Read whole lines safely.** `read_line` calls `fgets` with a buffer of 122 bytes (120 characters, `\\n` and `\'\\0\'`). If there is no `\\n` in the buffer and the input has not ended, the line was too long: read and discard characters up to the newline, and return -1 so that `main` reports it once.',
    '**Trim.** `trim` skips leading white space by moving the pointer forward, and removes trailing white space by writing `\'\\0\'` over it. It returns a pointer into the same buffer, so no copy is needed.',
    '**Classify the line** by its first character: empty, `#` or `;` (ignore), `[` (section header), anything else (a key-value pair).',
    '**Section header.** The last character must be `]`. Overwrite it with `\'\\0\'`, trim the text after `[`, check that it is not empty and fits in 31 characters, and copy it into the current section.',
    '**Key and value.** `strchr(s, \'=\')` finds the first `=`. Write `\'\\0\'` there to end the key, then trim the key and the text after the `=`. Check the key, then remove the surrounding quotes if the value starts with `"`.',
    '**Duplicates.** Before storing, search the table with `find(section, key)`; if the pair exists, report the line where it was first defined.',
    '**Queries.** After `---`, check for `get `, split the name at the first `.` and call `find` again.',
  ] },
  { t: 'code', caption: 'Splitting key = value in place', code: `char *eq = strchr(s, '=');      /* "  port = 8080" -> points at '=' */
*eq = '\\0';                      /* s is now "  port " */
char *key = trim(s);             /* "port" */
char *value = trim(eq + 1);      /* "8080" */` },
  { t: 'exercise', id: 'project-config-parser-ex', solutionStdin: '# web server\n[server]\nhost = example.org\nport = 8080\nport = 9090\n\n[log]\nlevel = "debug "\nfile\n---\nget server.port\nget log.level\nget log.file\n', kind: 'complete', level: 'hard', title: 'Build the configuration parser',
    task: 'Complete `parse_line` so that it handles section headers and `key = value` lines with all the checks from the requirements. Line reading, trimming, the table, the summary and the queries are already written. The tests cover a correct file with queries, every kind of error, overlong lines, and a file without queries.',
    starter: `#include <ctype.h>
#include <stdio.h>
#include <string.h>

#define MAXLINE 120      /* longest accepted line, without the newline */
#define MAXNAME 32       /* section and key names: 31 characters + '\\0' */
#define MAXSETTINGS 100

struct setting {
    char section[MAXNAME];
    char key[MAXNAME];
    char value[MAXLINE + 1];
    int line;            /* where the key was defined */
};

static struct setting settings[MAXSETTINGS];
static int nsettings = 0;

/* Reads one line without its newline. Returns 1, 0 at the end of input,
   or -1 if the line was too long (the rest of it is skipped). */
static int read_line(char *buf, int size)
{
    if (fgets(buf, size, stdin) == NULL)
        return 0;
    size_t len = strcspn(buf, "\\n");
    if (buf[len] == '\\n' || feof(stdin)) {
        buf[len] = '\\0';
        return 1;
    }
    int c;
    while ((c = getchar()) != '\\n' && c != EOF)
        ;
    return -1;
}

/* Removes leading and trailing white space; returns the start of the trimmed text. */
static char *trim(char *s)
{
    while (isspace((unsigned char)*s))
        s++;
    size_t len = strlen(s);
    while (len > 0 && isspace((unsigned char)s[len - 1]))
        s[--len] = '\\0';
    return s;
}

static struct setting *find(const char *section, const char *key)
{
    for (int i = 0; i < nsettings; i++)
        if (strcmp(settings[i].section, section) == 0 && strcmp(settings[i].key, key) == 0)
            return &settings[i];
    return NULL;
}

/* Parses one configuration line. Returns 1 if it reported an error, otherwise 0. */
static int parse_line(char *line, int lineno, char *section)
{
    char *s = trim(line);
    if (*s == '\\0' || *s == '#' || *s == ';')
        return 0;                          /* blank line or comment */
    /* TODO: [section] header: check the closing ']', trim the name, check it is not empty
       and fits, then copy it into section */
    /* TODO: key = value: split at the first '=', trim both sides, check the key
       (not empty, fits, inside a section), remove the quotes around a quoted value,
       reject a duplicate key (use find), then store the setting */
    (void)lineno; (void)section;
    return 0;
}

/* Answers one query line: get section.key */
static void answer(char *line, int lineno)
{
    char *s = trim(line);
    if (*s == '\\0')
        return;
    if (strncmp(s, "get ", 4) != 0) {
        printf("line %d: unknown query (expected: get section.key)\\n", lineno);
        return;
    }
    char *name = trim(s + 4);
    char *dot = strchr(name, '.');
    if (dot == NULL || dot == name || dot[1] == '\\0') {
        printf("line %d: expected section.key\\n", lineno);
        return;
    }
    *dot = '\\0';
    const struct setting *st = find(name, dot + 1);
    if (st == NULL)
        printf("%s.%s: not found\\n", name, dot + 1);
    else
        printf("%s.%s = \\"%s\\"\\n", name, dot + 1, st->value);
}

int main(void)
{
    char line[MAXLINE + 2];                /* the text, '\\n' and '\\0' */
    char section[MAXNAME] = "";            /* the current section; "" before the first */
    int lineno = 0, errors = 0, r;

    while ((r = read_line(line, sizeof line)) != 0) {
        lineno++;
        if (r < 0) {
            printf("line %d: line longer than %d characters\\n", lineno, MAXLINE);
            errors++;
            continue;
        }
        if (strcmp(trim(line), "---") == 0)
            break;
        errors += parse_line(line, lineno, section);
    }

    printf("%d error%s, %d setting%s\\n", errors, errors == 1 ? "" : "s",
           nsettings, nsettings == 1 ? "" : "s");
    for (int i = 0; i < nsettings; i++)
        printf("%s.%s = \\"%s\\"\\n", settings[i].section, settings[i].key, settings[i].value);

    if (r != 0) {                          /* stopped at ---: answer the queries */
        printf("queries:\\n");
        while ((r = read_line(line, sizeof line)) != 0) {
            lineno++;
            if (r < 0)
                printf("line %d: line longer than %d characters\\n", lineno, MAXLINE);
            else
                answer(line, lineno);
        }
    }
    return 0;
}`,
    solution: SOLUTION,
    tests: [
      { label: 'valid file and queries', stdin: '# server settings\n[server]\nhost = example.org\nport=8080\n  greeting = "  Hello, world  "\n\n; database\n[ database ]\nname = shop # not a comment\n---\nget server.port\nget server.greeting\nget database.name\nget database.user\n' },
      { label: 'errors with line numbers', stdin: 'debug = 1\n[app]\nverbose\n= 5\nlevel = 1\nlevel = 2\ntitle = "unfinished\n[]\n[cache\n[app]\nmode = fast\nempty = ""\n---\nget app.level\nget app.empty\nset app.level 3\nget nodot\n' },
      { label: 'line too long', stdin: '[a]\nkey = ' + 'x'.repeat(130) + '\nok = yes\n' },
      { label: 'no queries, no final newline', stdin: '[net]\nmtu = 9100\naddress = "10.0.0.1"' },
      { label: 'empty input', stdin: '' },
      { label: 'reports overlong lines once, keeps the numbering', stdin: '[s]\na = ' + 'v'.repeat(116) + '\nb = ' + 'v'.repeat(117) + '\nc = 3\n---\nget s.' + 'k'.repeat(130) + '\nget s.c\n' },
      { label: 'skips blank and comment lines', stdin: '[s]\n\n   \n# comment\n  ; another = comment\na = 1 # not a comment\n' },
      { label: 'reads section headers', stdin: '[ alpha ]\nx = 1\n[beta]\ny = 2\n  [alpha]  \nz = 3\n' },
      { label: 'rejects bad section headers', stdin: '[ok]\n[open\n[\n[   ]\n[]\n[' + 'n'.repeat(32) + ']\nk = v\n[' + 'n'.repeat(31) + ']\nj = w\n' },
      { label: 'splits key = value and trims both', stdin: '[s]\nport=8080\n  host   =   example.org  \nurl = a=b\nempty =\n' },
      { label: 'removes quotes around a value', stdin: '[s]\na = "  spaced  "\nb = ""\nc = "\nd = "open\ne = say "hi"\n' },
      { label: 'rejects bad keys', stdin: 'debug = 1\n= 2\n[s]\nverbose\n   = x\n' + 'k'.repeat(32) + ' = 1\n' + 'k'.repeat(31) + ' = 2\n' },
      { label: 'rejects duplicate keys, keeps the first', stdin: '[a]\nk = 1\n[b]\nk = 2\n[a]\nk = 3\nK = 4\n' },
      { label: 'stops at 100 settings', stdin: '[s]\n' + Array.from({ length: 102 }, (_, i) => 'k' + i + ' = ' + i).join('\n') + '\n---\nget s.k99\nget s.k100\n' },
      { label: 'answers queries', stdin: '[s]\na = 1\n  ---  \nget s.a\nget s.b\nget x.a\n\n  get   s.a  \nset s.a\nget s\nget .a\nget s.\nget\n' },
    ],
    milestones: [
      { title: 'Reports overlong lines', tests: [5] },
      { title: 'Skips blank and comment lines', tests: [6] },
      { title: 'Reads section headers', tests: [7] },
      { title: 'Rejects bad section headers', tests: [8] },
      { title: 'Splits key = value', tests: [9] },
      { title: 'Removes quotes around values', tests: [10] },
      { title: 'Rejects empty, long and sectionless keys', tests: [11] },
      { title: 'Rejects duplicate keys', tests: [12] },
      { title: 'Stops at 100 settings', tests: [13] },
      { title: 'Answers queries', tests: [14] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3, 4] },
    ],
    hints: ['Check that the key is inside a section only after checking that it is not empty: the error message is then always the most useful one.', 'For a quoted value, `len < 2` means a lone `"`: it cannot be both the opening and the closing quote.'] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['a line longer than 120 characters', 'reports `line longer than 120 characters` once and skips the whole line', '`read_line` sees no `\\n` in the full buffer and discards the rest of the line, so the next line keeps its correct number ([[line-input]])'],
    ['the same key twice in a section', 'reports the duplicate with both line numbers; the first value stays', 'rejecting is safer than silently overwriting a setting'],
    ['`[server]` appears twice', 'no error; later keys join the same section', 'only duplicate keys are errors, not repeated headers'],
    ['`name = shop # sale`', 'the value is `shop # sale`', 'only whole lines are comments; use quotes or remove the text if that is not wanted'],
    ['a section name containing a dot, such as `[a.b]`', '`get a.b.c` answers `a.b.c: not found`', 'the query is split at the first `.`, so it looks for key `b.c` in section `a`'],
    ['more than 100 settings', 'reports `too many settings (limit 100)` for each extra one', 'the table is a fixed-size array; nothing is written past its end'],
    ['no `---` line', 'prints the summary and settings, and no `queries:` heading', 'the end of input also ends the configuration part ([[eof]])'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Read the configuration from a file named on the command line with `fopen`, and the queries from standard input ([[fopen-fclose]], [[file-errors]]).',
    'Support escape sequences such as `\\"` and `\\n` inside quoted values.',
    'Add typed getters: `get_int` that checks the value with `strtol` and reports values that are not numbers ([[fn:strtol-strtod]]).',
    'Allow a comment after the value (`port = 80  # http`) when the `#` is outside quotes.',
    'Store the settings in memory obtained with `malloc`, so that there is no fixed limit ([[malloc-free-usage]]).',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
