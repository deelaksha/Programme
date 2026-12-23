import type { Block } from '../lessons';

/* Guided project 3: an address book with validated phone numbers and e-mail addresses. Same layout as calculator.ts. */

const SOLUTION = `#include <ctype.h>
#include <stdio.h>
#include <string.h>

#define MAX_CONTACTS 50
#define NAME_LEN 32                 /* 31 characters + '\\0' */
#define PHONE_LEN 17                /* '+', 15 digits and '\\0' */
#define EMAIL_LEN 64                /* 63 characters + '\\0' */

struct contact {
    char name[NAME_LEN];
    char phone[PHONE_LEN];
    char email[EMAIL_LEN];
};

struct book {
    struct contact items[MAX_CONTACTS];   /* kept in alphabetical order of name */
    int count;
};

/* Copies src into a buffer of size dst_size if it fits. Returns 1 on success, 0 if it is too long. */
static int copy_text(char *dst, size_t dst_size, const char *src)
{
    size_t len = strlen(src);
    if (len >= dst_size)
        return 0;
    memcpy(dst, src, len + 1);
    return 1;
}

/* A phone number: an optional '+', then 7 to 15 digits and nothing else. */
static int valid_phone(const char *s)
{
    if (*s == '+')
        s++;
    size_t digits = 0;
    for (; *s != '\\0'; s++) {
        if (!isdigit((unsigned char)*s))
            return 0;
        digits++;
    }
    return digits >= 7 && digits <= 15;
}

/* A simple e-mail check: exactly one '@' with text before it, and a '.' after it
   that is neither right after the '@' nor the last character. */
static int valid_email(const char *s)
{
    const char *at = strchr(s, '@');
    if (at == NULL || at == s || strchr(at + 1, '@') != NULL)
        return 0;
    const char *dot = strrchr(at + 1, '.');
    return dot != NULL && dot != at + 1 && dot[1] != '\\0';
}

/* Returns the index of the contact with exactly this name, or -1. */
static int find_index(const struct book *b, const char *name)
{
    for (int i = 0; i < b->count; i++)
        if (strcmp(b->items[i].name, name) == 0)
            return i;
    return -1;
}

static void print_contact(const struct contact *c)
{
    printf("%-15s %-16s %s\\n", c->name, c->phone, c->email);
}

static void cmd_add(struct book *b, const char *args)
{
    char name[64], phone[64], email[128], extra;
    struct contact c;
    if (sscanf(args, "%63s %63s %127s %c", name, phone, email, &extra) != 3) {
        printf("error: usage: add NAME PHONE EMAIL\\n");
        return;
    }
    if (!copy_text(c.name, sizeof c.name, name)) {
        printf("error: name longer than %d characters\\n", NAME_LEN - 1);
        return;
    }
    if (!valid_phone(phone)) {
        printf("error: invalid phone '%s' (optional +, then 7 to 15 digits)\\n", phone);
        return;
    }
    copy_text(c.phone, sizeof c.phone, phone);     /* fits: at most '+' and 15 digits */
    if (!valid_email(email) || !copy_text(c.email, sizeof c.email, email)) {
        printf("error: invalid email '%s'\\n", email);
        return;
    }
    if (find_index(b, c.name) >= 0) {
        printf("error: %s already exists\\n", c.name);
        return;
    }
    if (b->count == MAX_CONTACTS) {
        printf("error: contact list is full (%d contacts)\\n", MAX_CONTACTS);
        return;
    }
    /* find the place that keeps the list in order, and move the later contacts up one place */
    int pos = b->count;
    while (pos > 0 && strcmp(b->items[pos - 1].name, c.name) > 0) {
        b->items[pos] = b->items[pos - 1];
        pos--;
    }
    b->items[pos] = c;
    b->count++;
    printf("added %s\\n", c.name);
}

static void cmd_list(const struct book *b)
{
    for (int i = 0; i < b->count; i++)
        print_contact(&b->items[i]);
    printf("%d contact%s\\n", b->count, b->count == 1 ? "" : "s");
}

/* Prints every contact whose name contains the text. */
static void cmd_find(const struct book *b, const char *args)
{
    char text[64], extra;
    if (sscanf(args, "%63s %c", text, &extra) != 1) {
        printf("error: usage: find TEXT\\n");
        return;
    }
    int found = 0;
    for (int i = 0; i < b->count; i++) {
        if (strstr(b->items[i].name, text) != NULL) {
            print_contact(&b->items[i]);
            found++;
        }
    }
    if (found == 0)
        printf("no contact matches '%s'\\n", text);
}

static void cmd_delete(struct book *b, const char *args)
{
    char name[64], extra;
    if (sscanf(args, "%63s %c", name, &extra) != 1) {
        printf("error: usage: delete NAME\\n");
        return;
    }
    int i = find_index(b, name);
    if (i < 0) {
        printf("error: no contact named %s\\n", name);
        return;
    }
    for (int j = i; j < b->count - 1; j++)
        b->items[j] = b->items[j + 1];
    b->count--;
    printf("deleted %s\\n", name);
}

/* update NAME phone NUMBER  or  update NAME email ADDRESS */
static void cmd_update(struct book *b, const char *args)
{
    char name[64], field[16], value[128], extra;
    if (sscanf(args, "%63s %15s %127s %c", name, field, value, &extra) != 3
        || (strcmp(field, "phone") != 0 && strcmp(field, "email") != 0)) {
        printf("error: usage: update NAME phone|email VALUE\\n");
        return;
    }
    int i = find_index(b, name);
    if (i < 0) {
        printf("error: no contact named %s\\n", name);
        return;
    }
    struct contact *c = &b->items[i];
    if (strcmp(field, "phone") == 0) {
        if (!valid_phone(value)) {
            printf("error: invalid phone '%s' (optional +, then 7 to 15 digits)\\n", value);
            return;
        }
        copy_text(c->phone, sizeof c->phone, value);
    } else {
        if (!valid_email(value) || !copy_text(c->email, sizeof c->email, value)) {
            printf("error: invalid email '%s'\\n", value);
            return;
        }
    }
    printf("updated %s\\n", name);
}

int main(void)
{
    static struct book book;        /* static: starts empty (count 0) */
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';

        char cmd[16];
        int pos = 0;
        if (sscanf(line, "%15s%n", cmd, &pos) != 1)
            continue;                       /* empty or blank line */
        const char *args = line + pos;

        if (strcmp(cmd, "quit") == 0)
            break;
        if (strcmp(cmd, "add") == 0)
            cmd_add(&book, args);
        else if (strcmp(cmd, "list") == 0)
            cmd_list(&book);
        else if (strcmp(cmd, "find") == 0)
            cmd_find(&book, args);
        else if (strcmp(cmd, "delete") == 0)
            cmd_delete(&book, args);
        else if (strcmp(cmd, "update") == 0)
            cmd_update(&book, args);
        else
            printf("error: unknown command '%s'\\n", cmd);
    }
    printf("bye\\n");
    return 0;
}`;

/* 50 adds fill the list; the 51st is refused. */
const FULL = Array.from({ length: 51 }, (_, i) => `add P${i + 1} 555${1000 + i} p${i + 1}@example.org\n`).join('') + 'find P5\n';

export const contacts: Block[] = [
  { t: 'h', slug: 'contacts', text: 'Project 3: Contact management', id: 'project-contacts' },
  { t: 'p', text: '**Problem statement.** Write an address book that keeps up to 50 contacts, each with a name, a phone number and an e-mail address, and is driven by commands read from standard input, one per line. The program keeps the contacts in alphabetical order as they are added, finds contacts by part of their name, updates a phone number or e-mail address, and deletes contacts. Phone numbers and e-mail addresses are checked before they are stored; every problem produces a one-line `error:` message and the program continues.' },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'A `struct contact` holds a name (up to 31 characters), a phone number and an e-mail address (up to 63 characters) in fixed-size `char` arrays; an array of 50 of them and a count form the address book.',
    'The name is one word without spaces and identifies the contact: it must be unique, and the comparison is case-sensitive (`ana` and `Ana` are different). Write `Cara_Lee` for a two-part name.',
    'A valid phone number is an optional `+` followed by 7 to 15 digits, and nothing else.',
    'A valid e-mail address (a deliberately simple check) has exactly one `@` with at least one character before it, and a `.` after the `@` that is neither directly after the `@` nor the last character.',
    'Commands: `add NAME PHONE EMAIL`, `list`, `find TEXT`, `update NAME phone NUMBER`, `update NAME email ADDRESS`, `delete NAME`, `quit`.',
    '`list` prints the contacts in alphabetical order and then the count (`3 contacts`, `1 contact`). `find TEXT` prints every contact whose name contains `TEXT`, or `no contact matches \'TEXT\'`.',
    'Empty lines are ignored; `quit` or the end of input stops the program, which then prints `bye`.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Structures with array members, and an array of structures: [[struct-basics]], [[struct-arrays]].',
    'Passing the address book to functions by pointer: [[structs-functions]], [[arrow-operator]].',
    'Reading and splitting command lines: [[line-input]], [[input-validation]].',
    'Testing characters with `isdigit`: [[fn:ctype-tests]].',
    'Searching inside strings with `strchr`, `strrchr` and `strstr`: [[fn:strchr]], [[text-processing]].',
    'Comparing and copying strings: [[string-compare]], [[string-copy]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input line', 'Output'], rows: [
    ['`add Ana 5551234 ana@mail.example.com`', '`added Ana`'],
    ['`add Ben +441632960123 ben@example.org`', '`added Ben`'],
    ['`add Dan 12345 d@x.com`', '`error: invalid phone \'12345\' (optional +, then 7 to 15 digits)`'],
    ['`add Dan 1234567 dx.com`', '`error: invalid email \'dx.com\'`'],
    ['`add Ana 7654321 a@b.org`', '`error: Ana already exists`'],
    ['`find a`', 'every contact whose name contains a lower-case `a`'],
    ['`update Ana phone +15550001111`', '`updated Ana`'],
    ['`update Ana fax 123`', '`error: usage: update NAME phone|email VALUE`'],
    ['`delete Zed`', '`error: no contact named Zed`'],
    ['`list`', 'one row per contact, alphabetical, then `2 contacts`'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Define the data.** `struct contact { char name[32]; char phone[17]; char email[64]; };` The phone array holds a `+`, 15 digits and the `\'\\0\'`. The address book is `struct book { struct contact items[50]; int count; };`, declared `static` in `main` so that it starts empty.',
    '**Read commands.** As in Project 2: `fgets`, remove the newline, `sscanf(line, "%15s%n", cmd, &pos)` for the command word, then call one function per command with the rest of the line.',
    '**Read the words into large buffers first.** `sscanf(args, "%63s %63s %127s %c", name, phone, email, &extra)` must return 3. The buffers are larger than the fields, so that a word that is too long is detected and reported instead of being silently cut.',
    '**Copy with a length check.** `copy_text(dst, size, src)` returns 0 if `strlen(src) >= size`; otherwise it copies the string with its `\'\\0\'` using `memcpy`. A single helper keeps every copy in the program safe.',
    '**Validate the phone number.** Skip one leading `+`, then walk the string: every character must pass `isdigit((unsigned char)c)` (the cast avoids undefined behaviour for negative `char` values), and count the digits.',
    '**Validate the e-mail address.** `strchr(s, \'@\')` finds the first `@`; it must exist, not be the first character, and `strchr(at + 1, \'@\')` must find no second one. Then `strrchr(at + 1, \'.\')` finds the last dot after the `@`.',
    '**Keep the array sorted.** To insert, start at the end and move each contact whose name is greater (`strcmp(...) > 0`) one place up, then store the new contact in the gap. `list` then needs no sorting.',
    '**Find, update, delete.** `find_index` compares whole names with `strcmp`; `find` uses `strstr` to match part of a name. `delete` moves the later contacts down one place, which keeps the order.',
  ] },
  { t: 'code', caption: 'Inserting in alphabetical order', code: `int pos = b->count;
while (pos > 0 && strcmp(b->items[pos - 1].name, c.name) > 0) {
    b->items[pos] = b->items[pos - 1];   /* move the greater name up one place */
    pos--;
}
b->items[pos] = c;
b->count++;` },
  { t: 'exercise', id: 'project-contacts-ex', solutionStdin: 'add Ben +441632960123 ben@example.org\nadd Ana 5551234 ana@mail.example.com\nadd Dan 12345 d@x.com\nadd Dan 1234567 dx.com\nfind a\nupdate Ana phone +15550001111\nlist\nquit\n', kind: 'complete', level: 'medium', title: 'Build the address book',
    task: 'Complete `valid_phone`, `valid_email`, the insertion in `cmd_add`, and `cmd_find`, so that every test passes. The other commands are written. The tests cover normal use, every kind of invalid phone number and e-mail address, unknown names and a full address book.',
    starter: `#include <ctype.h>
#include <stdio.h>
#include <string.h>

#define MAX_CONTACTS 50
#define NAME_LEN 32                 /* 31 characters + '\\0' */
#define PHONE_LEN 17                /* '+', 15 digits and '\\0' */
#define EMAIL_LEN 64                /* 63 characters + '\\0' */

struct contact {
    char name[NAME_LEN];
    char phone[PHONE_LEN];
    char email[EMAIL_LEN];
};

struct book {
    struct contact items[MAX_CONTACTS];   /* kept in alphabetical order of name */
    int count;
};

/* Copies src into a buffer of size dst_size if it fits. Returns 1 on success, 0 if it is too long. */
static int copy_text(char *dst, size_t dst_size, const char *src)
{
    size_t len = strlen(src);
    if (len >= dst_size)
        return 0;
    memcpy(dst, src, len + 1);
    return 1;
}

/* A phone number: an optional '+', then 7 to 15 digits and nothing else. */
static int valid_phone(const char *s)
{
    /* TODO */
    (void)s;
    return 1;
}

/* Exactly one '@' with text before it, and a '.' after it
   that is neither right after the '@' nor the last character. */
static int valid_email(const char *s)
{
    /* TODO: use strchr and strrchr */
    (void)s;
    return 1;
}

/* Returns the index of the contact with exactly this name, or -1. */
static int find_index(const struct book *b, const char *name)
{
    for (int i = 0; i < b->count; i++)
        if (strcmp(b->items[i].name, name) == 0)
            return i;
    return -1;
}

static void print_contact(const struct contact *c)
{
    printf("%-15s %-16s %s\\n", c->name, c->phone, c->email);
}

static void cmd_add(struct book *b, const char *args)
{
    char name[64], phone[64], email[128], extra;
    struct contact c;
    if (sscanf(args, "%63s %63s %127s %c", name, phone, email, &extra) != 3) {
        printf("error: usage: add NAME PHONE EMAIL\\n");
        return;
    }
    if (!copy_text(c.name, sizeof c.name, name)) {
        printf("error: name longer than %d characters\\n", NAME_LEN - 1);
        return;
    }
    if (!valid_phone(phone)) {
        printf("error: invalid phone '%s' (optional +, then 7 to 15 digits)\\n", phone);
        return;
    }
    copy_text(c.phone, sizeof c.phone, phone);     /* fits: at most '+' and 15 digits */
    if (!valid_email(email) || !copy_text(c.email, sizeof c.email, email)) {
        printf("error: invalid email '%s'\\n", email);
        return;
    }
    if (find_index(b, c.name) >= 0) {
        printf("error: %s already exists\\n", c.name);
        return;
    }
    if (b->count == MAX_CONTACTS) {
        printf("error: contact list is full (%d contacts)\\n", MAX_CONTACTS);
        return;
    }
    /* TODO: insert c at its alphabetical place */
    printf("added %s\\n", c.name);
}

static void cmd_list(const struct book *b)
{
    for (int i = 0; i < b->count; i++)
        print_contact(&b->items[i]);
    printf("%d contact%s\\n", b->count, b->count == 1 ? "" : "s");
}

/* Prints every contact whose name contains the text. */
static void cmd_find(const struct book *b, const char *args)
{
    /* TODO: find TEXT, using strstr; "no contact matches 'TEXT'" if none */
    (void)b; (void)args;
}

static void cmd_delete(struct book *b, const char *args)
{
    char name[64], extra;
    if (sscanf(args, "%63s %c", name, &extra) != 1) {
        printf("error: usage: delete NAME\\n");
        return;
    }
    int i = find_index(b, name);
    if (i < 0) {
        printf("error: no contact named %s\\n", name);
        return;
    }
    for (int j = i; j < b->count - 1; j++)
        b->items[j] = b->items[j + 1];
    b->count--;
    printf("deleted %s\\n", name);
}

/* update NAME phone NUMBER  or  update NAME email ADDRESS */
static void cmd_update(struct book *b, const char *args)
{
    char name[64], field[16], value[128], extra;
    if (sscanf(args, "%63s %15s %127s %c", name, field, value, &extra) != 3
        || (strcmp(field, "phone") != 0 && strcmp(field, "email") != 0)) {
        printf("error: usage: update NAME phone|email VALUE\\n");
        return;
    }
    int i = find_index(b, name);
    if (i < 0) {
        printf("error: no contact named %s\\n", name);
        return;
    }
    struct contact *c = &b->items[i];
    if (strcmp(field, "phone") == 0) {
        if (!valid_phone(value)) {
            printf("error: invalid phone '%s' (optional +, then 7 to 15 digits)\\n", value);
            return;
        }
        copy_text(c->phone, sizeof c->phone, value);
    } else {
        if (!valid_email(value) || !copy_text(c->email, sizeof c->email, value)) {
            printf("error: invalid email '%s'\\n", value);
            return;
        }
    }
    printf("updated %s\\n", name);
}

int main(void)
{
    static struct book book;        /* static: starts empty (count 0) */
    char line[256];
    while (fgets(line, sizeof line, stdin) != NULL) {
        line[strcspn(line, "\\n")] = '\\0';

        char cmd[16];
        int pos = 0;
        if (sscanf(line, "%15s%n", cmd, &pos) != 1)
            continue;                       /* empty or blank line */
        const char *args = line + pos;

        if (strcmp(cmd, "quit") == 0)
            break;
        if (strcmp(cmd, "add") == 0)
            cmd_add(&book, args);
        else if (strcmp(cmd, "list") == 0)
            cmd_list(&book);
        else if (strcmp(cmd, "find") == 0)
            cmd_find(&book, args);
        else if (strcmp(cmd, "delete") == 0)
            cmd_delete(&book, args);
        else if (strcmp(cmd, "update") == 0)
            cmd_update(&book, args);
        else
            printf("error: unknown command '%s'\\n", cmd);
    }
    printf("bye\\n");
    return 0;
}`,
    solution: SOLUTION,
    tests: [
      { label: 'normal use', stdin: 'add Ben +441632960123 ben@example.org\nadd Ana 5551234 ana@mail.example.com\nadd Cara_Lee 0201234567 cara@uni.ac.uk\nlist\nfind a\nfind Ben\nupdate Ana phone +15550001111\nupdate Ben email ben.b@example.org\ndelete Cara_Lee\nlist\nquit\n' },
      { label: 'invalid phone numbers and e-mail addresses', stdin: 'add Dan 12345 d@x.com\nadd Dan 12a4567 d@x.com\nadd Dan ++1234567 d@x.com\nadd Dan 1234567890123456 d@x.com\nadd Dan 1234567 dx.com\nadd Dan 1234567 d@@x.com\nadd Dan 1234567 @x.com\nadd Dan 1234567 d@.com\nadd Dan 1234567 d@x.\nadd Dan 1234567\nadd Dan 1234567 d@x.com\nlist\n' },
      { label: 'unknown names and bad commands', stdin: 'add Dan 1234567 d@x.com\nadd Dan 7654321 e@y.org\nfind Zed\ndelete Zed\nupdate Zed phone 1234567\nupdate Dan fax 123\nupdate Dan phone 12\nupdate Dan email nobody\ncall Dan\n\nlist\n' },
      { label: 'empty and full address book', stdin: 'list\nfind A\n' + FULL },
      { label: 'reads commands until quit or end of input', stdin: '\n  \ncall Dan\nquit\nlist\n' },
      { label: 'adds and lists contacts', stdin: 'list\nadd Ana 5551234 ana@mail.example.com\nlist\nadd Ben +441632960123 ben@example.org\nlist\n' },
      { label: 'rejects malformed add commands and values that do not fit', stdin: 'add\nadd Dan\nadd Dan 1234567\nadd Dan 1234567 d@x.com extra\nadd NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN 1234567 d@x.com\nadd NNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN 1234567 d@x.com\nadd Eve 1234567 aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@x.com\nadd Fay 1234567 aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa@x.com\nlist\n' },
      { label: 'checks phone numbers', stdin: 'add A 123456 a@x.com\nadd B 1234567 b@x.com\nadd C 123456789012345 c@x.com\nadd D 1234567890123456 d@x.com\nadd E +1234567 e@x.com\nadd F + f@x.com\nadd G 1+234567 g@x.com\nadd H 123-4567 h@x.com\nlist\n' },
      { label: 'checks e-mail addresses', stdin: 'add A 1234567 a@b.c\nadd B 1234567 b@x..com\nadd C 1234567 c.x@y.org\nadd D 1234567 dx.com\nadd E 1234567 e@x@y.com\nadd F 1234567 @x.com\nadd G 1234567 g@.com\nadd H 1234567 h@x.\nadd I 1234567 i@xcom\nlist\n' },
      { label: 'rejects a duplicate name', stdin: 'add Dan 1234567 d@x.com\nadd Dan 7654321 e@y.org\nadd Dan 12 e@y.org\nadd dan 7654321 e@y.org\nlist\n' },
      { label: 'keeps contacts in alphabetical order', stdin: 'add Mia 1111111 m@x.com\nadd Bob 2222222 b@x.com\nadd zoe 3333333 z@x.com\nadd Zed 4444444 zz@x.com\nadd Ann 5555555 a@x.com\nadd Kim 6666666 k@x.com\nlist\n' },
      { label: 'finds contacts by part of the name', stdin: 'add Ana 1111111 a@x.com\nadd Ben 2222222 b@x.com\nadd Cara_Lee 3333333 c@x.com\nfind a\nfind Ben\nfind A\nfind e\nfind x\nfind\nfind a b\n' },
      { label: 'updates a phone number or e-mail address', stdin: 'add Ana 1111111 a@x.com\nupdate Ana phone +15550001111\nupdate Ana email ana@new.org\nlist\nupdate Ana phone 12\nupdate Ana email nobody\nupdate Ana fax 123\nupdate Ana phone\nupdate Ana phone 1234567 x\nupdate Zed email z@x.com\nlist\n' },
      { label: 'deletes a contact, keeping the order', stdin: 'add Ana 1111111 a@x.com\nadd Ben 2222222 b@x.com\nadd Cara 3333333 c@x.com\ndelete Ben\nlist\ndelete Ben\ndelete ana\ndelete\ndelete Ana Cara\ndelete Ana\ndelete Cara\nlist\n' },
    ],
    milestones: [
      { title: 'Reads commands until quit or end of input', tests: [4] },
      { title: 'Adds and lists contacts', tests: [5] },
      { title: 'Rejects malformed add commands and values that do not fit', tests: [6] },
      { title: 'Checks phone numbers', tests: [7] },
      { title: 'Checks e-mail addresses', tests: [8] },
      { title: 'Rejects a duplicate name', tests: [9] },
      { title: 'Keeps contacts in alphabetical order', tests: [10] },
      { title: 'Finds contacts by part of the name', tests: [11] },
      { title: 'Updates a phone number or e-mail address', tests: [12] },
      { title: 'Deletes a contact, keeping the order', tests: [13] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3] },
    ],
    hints: [
      'In `valid_phone`, the loop `for (; *s != \'\\0\'; s++)` walks the string with the pointer itself.',
      'In `valid_email`, `dot[1]` is the character after the dot: it must not be `\'\\0\'`.',
      'In `cmd_find`, count the matches, so that you know whether to print the "no contact matches" line.',
    ] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['the 51st `add`', '`error: contact list is full (50 contacts)`', 'the count is checked before anything is moved or written ([[struct-arrays]])'],
    ['a name of 32 to 63 characters', '`error: name longer than 31 characters`', '`copy_text` refuses to copy a string that does not fit ([[string-copy]])'],
    ['`add Dan 1234567 d@x..com`', 'accepted', 'the check is deliberately simple: it only looks at the last dot; real address validation is far more complicated'],
    ['`add Dan 1234567 d@x.com` twice', '`error: Dan already exists` the second time', 'names identify contacts, so they must be unique'],
    ['`add dan ...` when `Dan` exists', 'accepted as a different contact, listed after the upper-case names', '`strcmp` compares character codes, and all upper-case letters come before the lower-case ones in ASCII ([[string-compare]])'],
    ['`find a`', 'matches `Ana` and `Cara_Lee` but not `Ben`', '`strstr` is case-sensitive'],
    ['`update Dan email nobody`', '`error: invalid email \'nobody\'`; the old address is kept', 'the new value is checked before it is copied over the old one'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Make names and searches case-insensitive by comparing `tolower` of each character.',
    'Allow names with spaces by putting the name last on the line (`add 5551234 ana@x.org Ana Silva`).',
    'Store several phone numbers per contact, each with a label such as `home` or `mobile`.',
    'Save the address book to a file and load it at start-up, as in Project 5.',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
