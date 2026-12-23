import type { Catalog } from './types';

export const CATALOG: Catalog = {
  id: 'escapes-literals',
  title: 'Escapes & literals',
  icon: 'Quote',
  color: '#0c8599',
  blurb: 'The backslash codes for characters you cannot type directly, and the exact way to write numbers, characters and strings in C source.',
  families: [
    // ───── ESCAPE SEQUENCES ─────
    {
      title: 'Escape sequences',
      blurb: 'A backslash followed by a letter or number stands for one special character inside a character or string literal.',
      items: [
        {
          slug: 'newline',
          name: '\\n',
          summary: 'Moves output to the start of the next line.',
          facts: [['Meaning', 'new line'], ['ASCII code', '10'], ['Hex', '0x0A'], ['Also called', 'LF (line feed)']],
          body: [
            { t: 'p', text: 'You cannot press Enter inside a string literal, so C gives you `\\n`. The two characters you type, a backslash and an `n`, become **one** character in the program: the line feed, code 10.' },
            { t: 'p', text: '`printf` does not add a newline for you. If you leave off the final `\\n`, the next output (or your shell prompt) continues on the same line.' },
            { t: 'sub', text: 'What the compiler does with an escape', id: 'escape-translation' },
            { t: 'p', text: 'Escape sequences exist only in your source code. While compiling, gcc reads each character or string literal and replaces every backslash sequence with the single byte it stands for: `"a\\nb"` becomes the 3 bytes 97, 10, 98. For a string it then adds a terminating `\\0` ([[esc:null-char]]) and places the bytes in the program\'s read-only data ([[esc:string-literal]]). When the program runs there is no backslash left anywhere: printf just sees the byte 10.' },
            { t: 'sub', text: 'What the terminal does with byte 10' },
            { t: 'p', text: 'printf puts the byte into stdout\'s buffer. When stdout is a terminal it is line-buffered, so the `\\n` also makes the C library hand the finished line to the operating system ([[streams-buffers]]). The kernel\'s terminal driver (the *tty*) then translates on the way out: with its default `onlcr` setting it turns byte 10 into 13, 10 (carriage return, line feed), so the cursor goes back to column 0 **and** down one row. Without that translation each new line would start below the end of the previous one, like a staircase.' },
            { t: 'p', text: 'Redirect the output to a file and no tty is involved: the file gets exactly one byte, 0x0A, per newline, which is the Linux text-file line ending. On Windows the C library itself writes `\\r\\n` for each `\\n` to a file opened in text mode. Input works the other way round: pressing Enter sends 13, the tty\'s `icrnl` setting turns it into 10, and your program reads `\\n`. [[fn:fgets]] keeps that `\\n` in its buffer, as the edge example below shows.' },
            { t: 'table', head: ['Write', 'Prints', 'Code'], rows: [
              ['`"a\\nb"`', 'a, then b on the next line', '10'],
              ['`"\\n\\n"`', 'two line breaks (one blank line)', '10, 10'],
              ['`\'\\n\'`', 'a single newline character', '10'],
            ] },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Every printf line', text: 'Almost every message a C program prints ends with `\\n` so the next output starts on a fresh line.' },
              { icon: 'FileText', title: 'Text files and logs', text: 'Linux text files, CSV rows and log lines are separated by a single `\\n` byte.' },
            ] },
            { t: 'example', id: 'escapes-literals/newline-9', title: 'Breaking lines', explain: 'Each `\\n` starts a new line, and two in a row leave a blank line. The last line shows that the newline character is really the number 10.',
              code: `#include <stdio.h>

int main(void)
{
    printf("Apples\\nBananas\\nCherries\\n");
    printf("A blank line follows:\\n\\n");
    printf("Done\\n");
    printf("Newline has code %d\\n", '\\n');
    return 0;
}
`, tryThis: ['Remove the \\n after Done and see where the next line ends up.', 'Print all three fruit names with a single printf call.'] },
            { t: 'note', tone: 'warn', title: 'Forward slash does not work', text: '`/n` is just a slash and the letter n. The escape always uses a **backslash** `\\`.' },
            { t: 'example', id: 'escapes-literals/newline-11', edge: true, title: 'Why does "Ana" not equal "Ana"?', explain: '[[fn:fgets]] keeps the Enter key: the buffer holds `Ana` plus a `\\n` (code 10), so `strlen` is 4 and `strcmp` with `"Ana"` is not 0. Cutting the string at the first `\\n` with `strcspn` fixes the comparison.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char buf[32];
    if (fgets(buf, sizeof buf, stdin) == NULL)
        return 1;

    printf("strlen = %zu, last byte = %d\\n", strlen(buf), buf[strlen(buf) - 1]);
    printf("equal to \\"Ana\\"? %s\\n", strcmp(buf, "Ana") == 0 ? "yes" : "no");

    buf[strcspn(buf, "\\n")] = '\\0';      /* cut at the newline */
    printf("after strip: [%s], equal? %s\\n", buf, strcmp(buf, "Ana") == 0 ? "yes" : "no");
    return 0;
}
`, stdin: 'Ana\n', tryThis: ['Change the input to a name longer than 31 characters and see if a newline is still stored.'] },
            { t: 'example', id: 'escapes-literals/newline-12', edge: true, title: 'How many bytes does printf("Hi\\n") write?', explain: '`printf` returns how many characters it wrote. `"Hi\\n"` is 3, because the escape is one byte. `"\\n\\n"` writes 2, and `puts` adds a newline of its own, so `puts("Hi")` prints the same as `printf("Hi\\n")`.',
              code: `#include <stdio.h>

int main(void)
{
    int a = printf("Hi\\n");
    int b = printf("\\n\\n");
    printf("first call wrote %d bytes, second wrote %d\\n", a, b);

    puts("Hi");                       /* puts adds its own \\n */
    printf("Hi\\n");
    return 0;
}
`, tryThis: ['Call puts("Hi\\n") and count the blank lines.'] },
          ],
        },
        {
          slug: 'tab',
          name: '\\t',
          summary: 'Jumps to the next tab stop, usually every 8 columns.',
          facts: [['Meaning', 'horizontal tab'], ['ASCII code', '9'], ['Hex', '0x09']],
          body: [
            { t: 'p', text: '`\\t` inserts one tab character. A terminal shows it by moving the cursor to the next **tab stop**, normally at columns 8, 16, 24 and so on. That makes quick columns easy, as long as every entry is shorter than 8 characters.' },
            { t: 'p', text: 'Inside: the compiler stores `\\t` as the single byte 9 ([[escape-translation]]). The tty normally passes it to the terminal unchanged. The terminal keeps a list of tab stops (every 8 columns unless changed, for example with the `tabs` command) and moves the cursor right to the next one, without writing anything over the cells it skips. In a file the byte stays a single 9, and each program that displays the file picks its own tab width; many editors use 4.' },
            { t: 'table', head: ['Write', 'Prints', 'Code'], rows: [
              ['`"a\\tb"`', 'a, spaces up to column 8, then b', '9'],
              ['`\'\\t\'`', 'one tab character', '9'],
            ] },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Quick tables', text: 'Simple reports and debug output line up columns with `\\t` instead of counting spaces.' },
              { icon: 'Database', title: 'TSV files', text: 'Tab-separated values files (exported by spreadsheets and databases) put a `\\t` between fields.' },
            ] },
            { t: 'example', id: 'escapes-literals/tab-4', title: 'Columns with tabs', explain: 'Short entries line up neatly. `Bartholomew` is 11 characters, past the first tab stop, so its tab jumps to column 16 and that row is pushed out of line. The last line shows the tab between brackets and its code, 9.',
              code: `#include <stdio.h>

int main(void)
{
    printf("Name\\tAge\\tCity\\n");
    printf("Ana\\t31\\tLisbon\\n");
    printf("Tom\\t45\\tOslo\\n");
    printf("Bartholomew\\t7\\tRome\\n");
    printf("[\\t] tab has code %d\\n", '\\t');
    return 0;
}
`, tryThis: ['Add a second \\t after Name in the header row so the long name fits.', 'Replace the tabs with %-12s field widths and compare.'] },
            { t: 'note', tone: 'tip', title: 'Need exact alignment?', text: 'Tabs depend on where the cursor already is. For reliable columns use a field width such as `printf("%-12s", name)`.' },
            { t: 'example', id: 'escapes-literals/tab-6', edge: true, title: 'Same tab, different gap', explain: 'A tab does not insert a fixed number of spaces: it jumps to the next multiple of 8. After 7 characters it adds 1 space, after exactly 8 it adds a full 8, and after 10 it adds 6. A browser output panel may draw tabs differently, so the program also prints the gap it would get in a terminal.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *words[] = { "Seventy", "Eighteen", "Ninetynine" };

    for (int i = 0; i < 3; i++) {
        size_t col = strlen(words[i]);
        size_t gap = 8 - col % 8;          /* spaces to the next stop */
        printf("%s\\tX   (%zu chars, tab = %zu spaces)\\n", words[i], col, gap);
    }
    return 0;
}
`, tryThis: ['Add a word with exactly 16 letters and predict its gap.'] },
            { t: 'example', id: 'escapes-literals/tab-7', edge: true, title: 'Is a tab one character or eight?', explain: 'However wide it looks, `\\t` is one byte, so `"a\\tb"` has length 3. `scanf` and `sscanf` treat a tab as whitespace just like a space, so tab-separated input parses with `"%s %d"`.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("strlen(\\"a\\\\tb\\") = %zu\\n", strlen("a\\tb"));

    char name[16];
    int age;
    int n = sscanf("Ana\\t31", "%15s %d", name, &age);
    printf("fields read: %d, name = %s, age = %d\\n", n, name, age);
    return 0;
}
`, tryThis: ['Put three tabs between Ana and 31 and see if sscanf still reads both fields.'] },
          ],
        },
        {
          slug: 'backslash',
          name: '\\\\',
          summary: 'Writes one real backslash character.',
          facts: [['Meaning', 'backslash'], ['ASCII code', '92'], ['Hex', '0x5C']],
          body: [
            { t: 'p', text: 'Because the backslash starts every escape, a lone `\\` in a string would swallow the next character. To get one real backslash you write two: `\\\\`. The compiler stores just one.' },
            { t: 'p', text: 'Inside: when the compiler scans a literal, a backslash means "the next character is special". `\\\\` is the escape for "a real backslash", stored as the single byte 92 ([[escape-translation]]). The terminal draws byte 92 as `\\`; it has no special meaning there. The last edge example below is a different, earlier step: a backslash at the end of a source line joins the two lines before the code is even split into tokens, so it works outside strings too.' },
            { t: 'table', head: ['Write', 'Prints', 'Code'], rows: [
              ['`"C:\\\\temp"`', 'C:\\temp', '92'],
              ['`\'\\\\\'`', 'one backslash', '92'],
              ['`"\\\\\\\\"`', '\\\\ (two backslashes)', '92, 92'],
            ] },
            { t: 'uses', items: [
              { icon: 'Monitor', title: 'Windows file paths', text: 'A path like `C:\\Users\\ana` must be written `"C:\\\\Users\\\\ana"` in C source.' },
              { icon: 'Settings', title: 'Generating code and regex', text: 'Programs that print regular expressions, JSON or C code need `\\\\` wherever the output contains a backslash.' },
            ] },
            { t: 'example', id: 'escapes-literals/backslash-4', title: 'Printing backslashes', explain: 'Each `\\\\` in the source prints as one `\\`. `strlen` confirms that `"\\\\"` holds a single character, code 92.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("C:\\\\Users\\\\ana\\\\notes.txt\\n");
    printf("One backslash: [\\\\]\\n");
    printf("Backslash has code %d\\n", '\\\\');
    printf("strlen of the literal is %zu\\n", strlen("\\\\"));
    return 0;
}
`, tryThis: ['Print a path with three folders.', 'Print a Windows network path that starts with two backslashes.'] },
            { t: 'note', tone: 'warn', title: 'Single backslash in a path', text: '`"C:\\new"` does not contain a backslash at all: `\\n` is read as a newline. Always double it.' },
            { t: 'example', id: 'escapes-literals/backslash-6', edge: true, title: 'A Windows path with single backslashes', explain: 'It compiles with no warning, because `\\n` and `\\t` are valid escapes. The path loses both backslashes: byte 2 is a newline (10) and byte 6 is a tab (9), so the string has 10 bytes instead of 12.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *bad  = "C:\\new\\table";
    const char *good = "C:\\\\new\\\\table";

    printf("bad  length %zu, good length %zu\\n", strlen(bad), strlen(good));
    printf("bad bytes: ");
    for (size_t i = 0; i < strlen(bad); i++)
        printf("%d ", bad[i]);
    printf("\\ngood: %s\\n", good);
    return 0;
}
`, tryThis: ['Write the path with forward slashes "C:/new/table"; Windows accepts those too.'] },
            { t: 'example', id: 'escapes-literals/backslash-7', edge: true, title: 'A backslash at the very end of a line', explain: 'A `\\` as the last character of a source line joins that line to the next one before anything else is compiled. The string continues straight into `World`, with no newline in it. The same trick lets a macro span several lines.',
              code: `#include <stdio.h>
#include <string.h>

#define SQUARE(x) \\
    ((x) * (x))

int main(void)
{
    const char *s = "Hello \\
World";
    printf("[%s] length %zu\\n", s, strlen(s));
    printf("SQUARE(7) = %d\\n", SQUARE(7));
    return 0;
}
`, tryThis: ['Indent the word World and see the spaces appear inside the string.'] },
          ],
        },
        {
          slug: 'single-quote',
          name: '\\\'',
          summary: 'A single-quote character, needed when writing it as a char literal.',
          facts: [['Meaning', 'single quote'], ['ASCII code', '39'], ['Hex', '0x27']],
          body: [
            { t: 'p', text: 'Character literals are wrapped in single quotes, so the quote itself needs an escape: `\'\\\'\'`. Inside a **string** the single quote is harmless and needs no backslash, although `\\\'` is still allowed there.' },
            { t: 'p', text: 'This escape exists only for the compiler: a character constant runs from one `\'` to the next `\'` that is not escaped, so a quote inside it must be marked. After translation it is the ordinary byte 39 ([[escape-translation]]), and the terminal prints it like any letter.' },
            { t: 'table', head: ['Write', 'Prints', 'Code'], rows: [
              ['`\'\\\'\'`', '\'', '39'],
              ['`"It\'s"`', 'It\'s', '39'],
              ['`"It\\\'s"`', 'It\'s (same)', '39'],
            ] },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Apostrophes in messages', text: 'User-facing text such as `"Can\'t open file"` uses plain single quotes inside the string.' },
              { icon: 'Database', title: 'SQL text', text: 'SQL wraps text values in single quotes, so a C program building `WHERE name = \'Ana\'` has many of them.' },
            ] },
            { t: 'example', id: 'escapes-literals/single-quote-4', title: 'The quote as a character', explain: 'The `char` variable holds the single quote, code 39. In the strings the quote prints the same with or without the backslash.',
              code: `#include <stdio.h>

int main(void)
{
    char quote = '\\'';
    printf("Char: [%c] code %d\\n", quote, quote);
    printf("Plain in a string: It's OK\\n");
    printf("Escaped in a string: It\\'s OK\\n");
    return 0;
}
`, tryThis: ['Remove the backslash from the char literal and read the error.'] },
            { t: 'example', id: 'escapes-literals/single-quote-5', edge: true, title: '\'\\\'\' vs "\'"', explain: 'Both hold the quote character, code 39, but they are different things. The char literal is an `int` (4 bytes); the string is a `char[2]` (the quote plus `\\0`). Inside the string, `\\\'` and a plain `\'` produce exactly the same bytes.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("'\\\\'' = %d, sizeof %zu\\n", '\\'', sizeof '\\'');
    printf("\\"'\\"  = %d, sizeof %zu\\n", "'"[0], sizeof "'");
    printf("same bytes? %s\\n", strcmp("it\\'s", "it's") == 0 ? "yes" : "no");
    return 0;
}
`, tryThis: ['Print sizeof "\\\'\\\'" and predict it first.'] },
            { t: 'example', id: 'escapes-literals/single-quote-6', edge: true, title: 'O\'Brien breaks the SQL', explain: 'SQL ends a text value at a single quote, so `\'O\'Brien\'` would end after `O`. The standard SQL fix is to double every quote, giving `\'O\'\'Brien\'`. In C each quote is just the `char` `\'\\\'\'` (39), so the loop writes it twice.',
              code: `#include <stdio.h>

int main(void)
{
    const char *name = "O'Brien";
    char out[64];
    int j = 0;

    for (int i = 0; name[i] != '\\0'; i++) {
        if (name[i] == '\\'')
            out[j++] = '\\'';            /* double the quote */
        out[j++] = name[i];
    }
    out[j] = '\\0';

    printf("naive: WHERE name = '%s'\\n", name);
    printf("safe:  WHERE name = '%s'\\n", out);
    return 0;
}
`, tryThis: ['Try the name "D\'Arcy O\'Neil".'] },
          ],
        },
        {
          slug: 'double-quote',
          name: '\\"',
          summary: 'Puts a double-quote character inside a string.',
          facts: [['Meaning', 'double quote'], ['ASCII code', '34'], ['Hex', '0x22']],
          body: [
            { t: 'p', text: 'A string literal ends at the next `"`, so a quote *inside* the text must be written `\\"`. As a character literal it needs no escape: `\'"\'` works.' },
            { t: 'p', text: 'Inside: when the compiler splits the source into tokens, a string literal runs from `"` to the next `"` that has no backslash in front. `\\"` tells it "this quote is part of the text"; the compiler stores the byte 34 ([[escape-translation]]) and the terminal draws a plain `"`.' },
            { t: 'table', head: ['Write', 'Prints', 'Code'], rows: [
              ['`"say \\"hi\\""`', 'say "hi"', '34'],
              ['`\'"\'`', '"', '34'],
            ] },
            { t: 'uses', items: [
              { icon: 'Globe', title: 'JSON output', text: 'Every key and text value in JSON is quoted, so `printf` calls that build JSON are full of `\\"`.' },
              { icon: 'FileText', title: 'CSV fields', text: 'CSV wraps fields that contain commas in double quotes, for example `"Lisbon, PT"`.' },
            ] },
            { t: 'example', id: 'escapes-literals/double-quote-4', title: 'Quotes inside strings', explain: 'Each `\\"` prints a plain `"` without ending the string. The last line prints the quote as a `char` and shows its code, 34.',
              code: `#include <stdio.h>

int main(void)
{
    printf("She said \\"hello\\".\\n");
    printf("{\\"name\\": \\"Ana\\", \\"age\\": 31}\\n");
    printf("As a char: %c, code %d\\n", '"', '"');
    return 0;
}
`, tryThis: ['Add a "city" field to the JSON line.'] },
            { t: 'note', tone: 'warn', title: 'Missing backslash', text: '`"She said "hi""` ends the string after `said `, and the compiler then sees `hi` as an unknown name.' },
            { t: 'example', id: 'escapes-literals/double-quote-6', edge: true, title: 'Does \'"\' need a backslash?', explain: 'No. Inside single quotes a double quote is harmless, so `\'"\'` and `\'\\"\'` are the same value, 34. Only a string literal needs `\\"`. `"\\"\\""` holds two quote characters, so its length is 2.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("'\\"'  = %d\\n", '"');
    printf("'\\\\\\"' = %d\\n", '\\"');
    printf("equal? %d\\n", '"' == '\\"');
    printf("strlen of two quotes = %zu\\n", strlen("\\"\\""));
    return 0;
}
`, tryThis: ['Print strlen("\\"\\"\\"") and check your guess.'] },
            { t: 'example', id: 'escapes-literals/double-quote-7', edge: true, title: 'A quote inside a CSV field', explain: 'Wrapping a value in quotes is not enough when the value itself contains `"`: the naive line ends the field early. CSV doubles every quote inside a field, so `say "hi"` becomes `"say ""hi"""`.',
              code: `#include <stdio.h>

int main(void)
{
    const char *text = "say \\"hi\\"";

    printf("naive: 1,\\"%s\\"\\n", text);

    printf("csv:   1,\\"");
    for (int i = 0; text[i] != '\\0'; i++) {
        if (text[i] == '"')
            putchar('"');                 /* double each quote */
        putchar(text[i]);
    }
    printf("\\"\\n");
    return 0;
}
`, tryThis: ['Change the loop to produce JSON instead, writing \\" for each quote.'] },
          ],
        },
        {
          slug: 'null-char',
          name: '\\0',
          summary: 'The zero byte that marks the end of every C string.',
          facts: [['Meaning', 'null character'], ['ASCII code', '0'], ['Hex', '0x00']],
          body: [
            { t: 'p', text: '`\\0` is the character with value 0. C strings have no stored length; instead every string literal gets a hidden `\\0` at the end, and functions like `printf` and `strlen` stop when they reach it.' },
            { t: 'p', text: 'That is why `"Hi"` takes **3** bytes: `H`, `i` and `\\0`. If you put a `\\0` in the middle, the string effectively ends there.' },
            { t: 'p', text: 'Inside: the compiler stores `\\0` as the byte 0, and it adds one more 0 to the end of every string literal by itself ([[escape-translation]]). Neither normally reaches the terminal, because `%s` and `puts` stop at that byte without printing it ([[fmt:s]]). If you do send a 0 byte, for example with `putchar(0)`, terminals ignore it: nothing is drawn and the cursor stays put. In a file it is a real byte: `cat` shows nothing for it, while `od -c` shows `\\0`.' },
            { t: 'table', head: ['Write', 'Bytes stored', 'strlen'], rows: [
              ['`"Hi"`', '72 105 0', '2'],
              ['`""`', '0', '0'],
              ['`"Hello\\0World"`', '12 bytes', '5'],
            ] },
            { t: 'uses', items: [
              { icon: 'MemoryStick', title: 'Ending every string', text: 'Every `char` array passed to `printf("%s")`, `strcpy` or `strlen` must finish with `\\0`.' },
              { icon: 'Network', title: 'Protocols and file formats', text: 'Many binary formats store names as zero-terminated text, and readers scan for the `0x00` byte.' },
            ] },
            { t: 'example', id: 'escapes-literals/null-char-5', title: 'The hidden terminator', explain: '`sizeof` counts 3 bytes for `"Hi"` while `strlen` counts 2 letters, and the loop shows the last byte is 0. In `cut`, printing stops at the embedded `\\0`, even though all 12 bytes are stored.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char word[] = "Hi";
    printf("sizeof = %zu, strlen = %zu\\n", sizeof word, strlen(word));
    for (size_t i = 0; i < sizeof word; i++)
        printf("word[%zu] = %d\\n", i, word[i]);

    char cut[] = "Hello\\0World";
    printf("[%s]\\n", cut);
    printf("sizeof cut = %zu\\n", sizeof cut);
    return 0;
}
`, tryThis: ['Print cut + 6 with %s to see the hidden second word.'] },
            { t: 'note', tone: 'info', title: '\'\\0\' vs \'0\'', text: '`\'\\0\'` is the value 0. `\'0\'` is the digit character, code 48. They are not the same.' },
            { t: 'example', id: 'escapes-literals/null-char-7', edge: true, title: '"" vs "\\0"', explain: 'Both strings are empty as far as `strlen` is concerned (0). But `""` stores 1 byte while `"\\0"` stores 2: your `\\0` plus the one the compiler always adds.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("\\"\\"   sizeof %zu, strlen %zu\\n", sizeof "", strlen(""));
    printf("\\"\\\\0\\" sizeof %zu, strlen %zu\\n", sizeof "\\0", strlen("\\0"));
    printf("\\"a\\\\0\\" sizeof %zu, strlen %zu\\n", sizeof "a\\0", strlen("a\\0"));
    return 0;
}
`, tryThis: ['Predict sizeof "\\0\\0\\0" before running it.'] },
            { t: 'example', id: 'escapes-literals/null-char-8', edge: true, title: 'What is in the rest of the array?', explain: 'When an array is initialised with a shorter string, every remaining byte is set to `\\0`. `char buf[8] = "hi";` holds 104, 105 and then six zeros, so the string is always terminated.',
              code: `#include <stdio.h>

int main(void)
{
    char buf[8] = "hi";

    for (int i = 0; i < 8; i++)
        printf("%d ", buf[i]);
    printf("\\n");
    printf("as a string: %s\\n", buf);
    return 0;
}
`, tryThis: ['Change it to char buf[8] = "abcdefgh"; and look at what is missing.'] },
          ],
        },
        {
          slug: 'carriage-return',
          name: '\\r',
          summary: 'Moves the cursor back to the start of the current line.',
          facts: [['Meaning', 'carriage return'], ['ASCII code', '13'], ['Hex', '0x0D'], ['Also called', 'CR']],
          body: [
            { t: 'p', text: '`\\r` returns the cursor to column 1 **without** moving down. Anything printed after it overwrites what was already on that line. The name comes from typewriters, where the carriage slid back to the left edge.' },
            { t: 'p', text: 'On its own it is mostly used for progress bars. Paired with a newline as `\\r\\n` (CR LF), it is the line ending of Windows text files and of internet protocols like HTTP.' },
            { t: 'p', text: 'Inside: the compiler stores the byte 13 ([[escape-translation]]). The tty passes 13 straight through (its `onlcr` translation only touches byte 10, see [[esc:newline]]), and the terminal moves the cursor to column 0 of the same row. Nothing is erased: the next characters simply overwrite the cells under the cursor. On input the tty turns the 13 sent by the Enter key into 10, so a program reading the keyboard never sees `\\r`. It meets one only in bytes that come from a file or a network connection, such as a text file written on Windows.' },
            { t: 'table', head: ['Write', 'Terminal shows', 'Codes'], rows: [
              ['`"12345\\rAB"`', 'AB345', '13'],
              ['`"line\\r\\n"`', 'line, then a new line', '13, 10'],
            ] },
            { t: 'uses', items: [
              { icon: 'Globe', title: 'HTTP and email', text: 'HTTP headers, SMTP and many other protocols require each line to end with `\\r\\n`.' },
              { icon: 'Clock', title: 'Progress counters', text: 'Printing `"\\r%3d%%"` in a loop redraws a percentage in place instead of filling the screen.' },
            ] },
            { t: 'example', id: 'escapes-literals/carriage-return-5', title: 'Return to the start of the line', explain: 'A terminal shows the second line as `AB345`: after `\\r`, the letters A and B overwrite 1 and 2. The raw output still contains all the characters. The loop shows that an HTTP request line ends with codes 13 and 10.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("Carriage return has code %d\\n", '\\r');
    printf("12345\\rAB\\n");

    char line[] = "GET / HTTP/1.1\\r\\n";
    size_t n = strlen(line);
    printf("Length: %zu\\n", n);
    printf("Last two codes: %d %d\\n", line[n - 2], line[n - 1]);
    return 0;
}
`, tryThis: ['Change AB to ABCDEFG and predict what the terminal shows.'] },
            { t: 'note', tone: 'warn', title: 'Stray \\r from Windows files', text: 'Reading a Windows text file on Linux leaves a `\\r` at the end of every line. Strings then look right but fail to compare equal.' },
            { t: 'example', id: 'escapes-literals/carriage-return-7', edge: true, title: 'A Windows line that never matches', explain: 'The input line ends with `\\r\\n` (codes 13 and 10), as files from Windows do. Removing only `\\n` leaves an invisible `\\r`, so `"yes\\r"` is not `"yes"`. Cutting at the first `\\r` or `\\n` with `strcspn(buf, "\\r\\n")` fixes it.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char buf[32];
    if (fgets(buf, sizeof buf, stdin) == NULL)
        return 1;

    buf[strcspn(buf, "\\n")] = '\\0';
    printf("length %zu, last byte %d, equal? %s\\n",
           strlen(buf), buf[strlen(buf) - 1], strcmp(buf, "yes") == 0 ? "yes" : "no");

    buf[strcspn(buf, "\\r\\n")] = '\\0';
    printf("length %zu, equal? %s\\n", strlen(buf), strcmp(buf, "yes") == 0 ? "yes" : "no");
    return 0;
}
`, stdin: 'yes\r\n', tryThis: ['Feed the input "yes\\n" and check that both lines say yes.'] },
            { t: 'example', id: 'escapes-literals/carriage-return-8', edge: true, title: 'Overwriting a long line with a short one', explain: '`\\r` only moves the cursor back; it does not clear the line. In a terminal `"Loading...\\rDone"` shows `Doneing...`, because the 4 new letters cover only the first 4 old ones. The program shows the raw bytes and simulates the screen, which is why progress counters print trailing spaces.',
              code: `#include <stdio.h>

int main(void)
{
    const char *s = "Loading...\\rDone";
    char screen[32] = "";
    int col = 0, width = 0;

    printf("bytes:");
    for (int i = 0; s[i] != '\\0'; i++) {
        printf(" %d", s[i]);
        if (s[i] == '\\r') {
            col = 0;                      /* back to column 0 */
        } else {
            screen[col++] = s[i];
            if (col > width) width = col;
        }
    }
    screen[width] = '\\0';
    printf("\\nterminal shows: %s\\n", screen);
    return 0;
}
`, tryThis: ['Change the text to "Loading...\\rDone      " and see the leftovers disappear.'] },
          ],
        },
        {
          slug: 'bell-backspace',
          name: '\\a \\b',
          summary: '`\\a` rings the terminal bell; `\\b` moves the cursor one place left.',
          facts: [['Meaning', 'bell / backspace'], ['ASCII code', '7 / 8'], ['Hex', '0x07 / 0x08']],
          body: [
            { t: 'p', text: '`\\a` (alert) asks the terminal to beep or flash. It prints nothing visible. `\\b` (backspace) moves the cursor one column left, so the next character overwrites the previous one. Neither erases anything by itself.' },
            { t: 'p', text: 'Both are old teletype controls. Many web consoles and IDEs ignore them, so a terminal is the place to see their effect.' },
            { t: 'p', text: 'Inside: the compiler stores the bytes 7 and 8 ([[escape-translation]]). Byte 7 makes a terminal emulator play its bell sound or flash the window (a *visual bell*), depending on its settings; the cursor does not move and nothing is drawn. Byte 8 moves the cursor one column left; at column 0 most terminals do nothing. To erase a character on screen a program sends three bytes, `\\b \\b`: left, overwrite with a space, left again. That is exactly what the tty itself echoes when you press Backspace while typing a line of input: it removes the last character from the line it is collecting and sends `\\b \\b` to the screen.' },
            { t: 'table', head: ['Write', 'Terminal shows', 'Code'], rows: [
              ['`"abc\\b\\bX"`', 'aXc', '8'],
              ['`"Ding\\a"`', 'Ding (plus a beep)', '7'],
            ] },
            { t: 'uses', items: [
              { icon: 'TriangleAlert', title: 'Attention signals', text: 'Command-line tools print `\\a` when a long job finishes or input is rejected, so the user hears it.' },
              { icon: 'Terminal', title: 'Spinners', text: 'A loop printing `"\\b|"`, `"\\b/"`, `"\\b-"` draws a spinning cursor in one spot.' },
            ] },
            { t: 'example', id: 'escapes-literals/bell-backspace-5', title: 'Bell and backspace codes', explain: 'The first two lines show the codes, 7 and 8. In a terminal the third line reads `aXc` because two backspaces put X on top of b. The last line may beep.',
              code: `#include <stdio.h>

int main(void)
{
    printf("Bell code: %d\\n", '\\a');
    printf("Backspace code: %d\\n", '\\b');
    printf("abc\\b\\bX\\n");
    printf("Ding!\\a\\n");
    return 0;
}
`, tryThis: ['Use three backspaces instead of two and predict the result.'] },
            { t: 'example', id: 'escapes-literals/bell-backspace-6', edge: true, title: 'Does \\b delete anything?', explain: 'No. `\\b` only moves the cursor one column left; the string still holds every byte (length 4). If nothing is printed afterwards the screen still shows `abc`. To really erase you print `"\\b \\b"`: back, overwrite with a space, back again. The simulation shows both screens.',
              code: `#include <stdio.h>
#include <string.h>

static void show(const char *s)
{
    char screen[16] = "";
    int col = 0, width = 0;
    for (int i = 0; s[i] != '\\0'; i++) {
        if (s[i] == '\\b') { if (col > 0) col--; }
        else { screen[col++] = s[i]; if (col > width) width = col; }
    }
    screen[width] = '\\0';
    printf("length %zu -> screen [%s]\\n", strlen(s), screen);
}

int main(void)
{
    show("abc\\b");
    show("abc\\b \\b");
    return 0;
}
`, tryThis: ['Simulate "abc\\b\\b\\bXY" and predict the screen.'] },
            { t: 'example', id: 'escapes-literals/bell-backspace-7', edge: true, title: 'Which control characters are whitespace?', explain: '`isspace` says yes for tab (9), newline (10), vertical tab (11), form feed (12) and carriage return (13). Bell (7) and backspace (8) are control characters but **not** whitespace, so `scanf("%s")` keeps them inside a word.',
              code: `#include <stdio.h>
#include <ctype.h>

int main(void)
{
    const char codes[] = { '\\a', '\\b', '\\t', '\\n', '\\v', '\\f', '\\r' };
    const char *names[] = { "\\\\a", "\\\\b", "\\\\t", "\\\\n", "\\\\v", "\\\\f", "\\\\r" };

    for (int i = 0; i < 7; i++)
        printf("%s code %2d  iscntrl %d  isspace %d\\n", names[i], codes[i],
               iscntrl(codes[i]) != 0, isspace(codes[i]) != 0);
    return 0;
}
`, tryThis: ['Add the space character \' \' to both arrays.'] },
          ],
        },
        {
          slug: 'hex-escape',
          name: '\\x41',
          summary: 'Writes any byte by its hexadecimal value, here 0x41 = `A`.',
          facts: [['Meaning', 'byte by hex value'], ['Example', '\\x41 is A'], ['Digits', '1 or more hex']],
          body: [
            { t: 'p', text: '`\\x` followed by hex digits gives the character with that code. `\\x41` is 65, the letter `A`; `\\x0A` is the same as `\\n`. It lets you write bytes that have no letter escape.' },
            { t: 'p', text: 'Inside: the compiler reads hex digits after `\\x` for as long as they continue, computes the value (4 bits per digit, [[hexadecimal]]), and stores it as one byte ([[escape-translation]]). The value must fit in an `unsigned char`, 0 to 255; for something like `"\\x141"` gcc reports "hex escape sequence out of range". The terminal then receives any byte you like. Bytes 32 to 126 are printable ASCII. Byte 27 (`\\x1B`, ESC) is special: it tells the terminal that a command follows, so `"\\x1B[31m"` switches the text colour to red instead of printing anything.' },
            { t: 'table', head: ['Write', 'Prints', 'Code'], rows: [
              ['`"\\x48\\x69"`', 'Hi', '72, 105'],
              ['`\'\\x41\'`', 'A', '65'],
              ['`"\\x1B"`', 'ESC (invisible)', '27'],
            ] },
            { t: 'uses', items: [
              { icon: 'Network', title: 'Byte protocols', text: 'Commands for serial devices and network packets are written as `"\\x02\\x10\\xFF"`, one escape per byte.' },
              { icon: 'Palette', title: 'Terminal colours', text: '`"\\x1B[31m"` starts the ANSI sequence that switches terminal text to red.' },
            ] },
            { t: 'example', id: 'escapes-literals/hex-escape-4', title: 'Bytes by hex value', explain: 'The first line spells `Hi!` from codes 0x48, 0x69 and 0x21. The packet is stored as three raw bytes and printed back in hex. Splitting the literal keeps `\\x41` from swallowing the letters that follow.',
              code: `#include <stdio.h>

int main(void)
{
    printf("\\x48\\x69\\x21\\n");

    unsigned char packet[] = "\\x02\\x10\\xFF";
    for (size_t i = 0; i < sizeof packet - 1; i++)
        printf("%02X ", packet[i]);
    printf("\\n");

    printf("\\x41" "BC\\n");
    return 0;
}
`, tryThis: ['Spell your name with hex escapes.'] },
            { t: 'note', tone: 'warn', title: 'Hex escapes are greedy', text: '`"\\x41BC"` is read as one escape `\\x41BC`, which is too big for a char, not `A` followed by `BC`. End the escape by splitting the string: `"\\x41" "BC"`.' },
            { t: 'example', id: 'escapes-literals/hex-escape-6', edge: true, title: 'How many digits can a hex escape have?', explain: 'Any number: the escape reads hex digits until it meets a non-hex character. Leading zeros do not count against the size, so `\\x0000041` is still `A`. Case does not matter either: `\\x7e` and `\\x7E` are both `~`.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("[\\x0000041] length %zu\\n", strlen("\\x0000041"));
    printf("[\\x7e] [\\x7E]\\n");
    printf("[\\x41g] length %zu\\n", strlen("\\x41g"));   /* g is not hex */
    return 0;
}
`, tryThis: ['Replace g with f in the last line and read the compiler warning.'] },
            { t: 'example', id: 'escapes-literals/hex-escape-7', edge: true, title: 'Is "\\xFF"[0] equal to 0xFF?', explain: 'On gcc / x86-64 Linux plain `char` is signed, so the byte 0xFF is stored as -1. Comparing it with `0xFF` (the int 255) is false. Reading it through `unsigned char` gives 255 and the comparison works.',
              code: `#include <stdio.h>

int main(void)
{
    const char *s = "\\xFF";
    int as_char = s[0];
    int as_byte = (unsigned char)s[0];

    printf("as char: %d, == 0xFF? %s\\n", as_char, as_char == 0xFF ? "yes" : "no");
    printf("as byte: %d, == 0xFF? %s\\n", as_byte, as_byte == 0xFF ? "yes" : "no");
    return 0;
}
`, tryThis: ['Try "\\x7F" and "\\x80" and find where the sign flips.'] },
          ],
        },
        {
          slug: 'octal-escape',
          name: '\\101',
          summary: 'Writes a byte by its octal value, here 101 octal = 65 = `A`.',
          facts: [['Meaning', 'byte by octal value'], ['Example', '\\101 is A'], ['Digits', '1 to 3 octal']],
          body: [
            { t: 'p', text: 'A backslash followed by up to three octal digits (0 to 7) gives the character with that code. `\\101` is 1×64 + 0×8 + 1 = 65, the letter `A`. The familiar `\\0` is just the shortest octal escape.' },
            { t: 'p', text: 'Unlike `\\x`, an octal escape stops after three digits, so `"\\1012"` is `A` followed by `2`.' },
            { t: 'p', text: 'Inside: the compiler takes at most three octal digits after the backslash, each worth 3 bits, and stores the value as one byte ([[escape-translation]]). Three digits can reach `\\777` = 511, more than a byte holds, so anything above `\\377` (255) is out of range. `\\033` is the same ESC byte, 27, as `\\x1B`, and the terminal treats it the same way ([[esc:hex-escape]]).' },
            { t: 'table', head: ['Write', 'Prints', 'Code'], rows: [
              ['`"\\101\\102"`', 'AB', '65, 66'],
              ['`\'\\60\'`', '0 (the digit)', '48'],
              ['`"\\033"`', 'ESC (invisible)', '27'],
            ] },
            { t: 'uses', items: [
              { icon: 'Palette', title: 'ANSI colour codes', text: 'Older C code writes the escape character as `\\033`, as in `"\\033[1m"` for bold text.' },
              { icon: 'FileText', title: 'Tool output', text: '`od -c` and many C dumps print non-printable bytes as octal escapes like `\\177`.' },
            ] },
            { t: 'example', id: 'escapes-literals/octal-escape-5', title: 'Bytes by octal value', explain: 'Octal 101, 102 and 103 are 65, 66 and 67, which spell `ABC`. `\\60` is the digit character 0, code 48. The three-digit limit means `\\1012` is `A2`.',
              code: `#include <stdio.h>

int main(void)
{
    printf("\\101\\102\\103\\n");
    printf("\\\\101 has code %d\\n", '\\101');
    printf("\\\\60 is [%c], code %d\\n", '\\60', '\\60');
    printf("\\1012\\n");
    return 0;
}
`, tryThis: ['Work out the octal code for a lower-case a (97) and print it.'] },
            { t: 'note', tone: 'warn', title: 'Only digits 0 to 7', text: '`\\8` and `\\9` are not octal escapes. Stick to digits 0 to 7.' },
            { t: 'example', id: 'escapes-literals/octal-escape-7', edge: true, title: 'A null followed by digits', explain: 'You might expect `"\\0123"` to be a `\\0` and then `123`. But octal escapes take up to three digits, so it is `\\012` (a newline, code 10) followed by `3`. The string has length 2. Split the literal, `"\\0" "123"`, if you really want the zero byte.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *s = "\\0123";
    printf("strlen = %zu, bytes: %d %d\\n", strlen(s), s[0], s[1]);

    const char t[] = "\\0" "123";
    printf("split: sizeof %zu, bytes: %d %d %d %d\\n", sizeof t, t[0], t[1], t[2], t[3]);
    return 0;
}
`, tryThis: ['Print strlen("A\\0123") and predict it first.'] },
            { t: 'example', id: 'escapes-literals/octal-escape-8', edge: true, title: 'Where does "\\18" stop?', explain: '`8` and `9` are not octal digits, so the escape ends just before them. `"\\18"` is code 1 followed by the digit `8` (code 56), and `"\\08"` is a zero byte followed by `8`, which makes its `strlen` 0 even though 3 bytes are stored.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char a[] = "\\18";
    const char b[] = "\\08";

    printf("\\\\18: sizeof %zu, strlen %zu, bytes %d %d\\n", sizeof a, strlen(a), a[0], a[1]);
    printf("\\\\08: sizeof %zu, strlen %zu, bytes %d %d\\n", sizeof b, strlen(b), b[0], b[1]);
    return 0;
}
`, tryThis: ['Try "\\17" and "\\178" and compare their lengths.'] },
          ],
        },
      ],
    },

    // ───── LITERALS ─────
    {
      title: 'Literals',
      blurb: 'How to write fixed values in source code, and how the spelling decides their type.',
      items: [
        {
          slug: 'decimal-int',
          name: '42',
          summary: 'A plain whole number is an `int` if it fits.',
          facts: [['Type', 'int'], ['Value', '42'], ['sizeof', '4 bytes']],
          body: [
            { t: 'p', text: 'Digits with no prefix and no suffix form a **decimal integer literal**. Its type is `int` when the value fits (up to 2147483647 with a 4-byte int). A bigger value automatically gets a larger type such as `long`.' },
            { t: 'p', text: 'A literal is never negative: `-42` is the literal `42` with the minus operator applied.' },
            { t: 'sub', text: 'How the compiler picks a literal\'s type', id: 'literal-types' },
            { t: 'p', text: 'The compiler computes the literal\'s value exactly, then walks down a list of types and takes the **first** one that can hold it ([[size-and-range]]). Which list it uses depends on how you spelled the literal. If no type in the list fits, it is an error.' },
            { t: 'table', head: ['Spelling', 'Candidate types, in order'], rows: [
              ['decimal, no suffix', 'int, long, long long'],
              ['hex, octal or binary, no suffix', 'int, unsigned int, long, unsigned long, long long, unsigned long long'],
              ['`u` (any base)', 'unsigned int, unsigned long, unsigned long long'],
              ['decimal + `l`', 'long, long long'],
              ['hex/octal + `l`', 'long, unsigned long, long long, unsigned long long'],
              ['decimal + `ll`', 'long long'],
              ['hex/octal + `ll`', 'long long, unsigned long long'],
              ['`ul` / `ull` (any base)', 'unsigned long, unsigned long long / unsigned long long'],
            ] },
            { t: 'p', text: 'On gcc / x86-64 Linux `int` is 4 bytes and `long` is 8, so `2147483647` is an `int` and `2147483648` is a `long`. Note that a decimal literal without `u` never becomes unsigned, while a hex one can ([[esc:hex-literal]]). Floating literals follow simpler rules: no suffix means `double`, `f` means `float`, `L` means `long double` ([[esc:double-literal]]).' },
            { t: 'sub', text: 'How the value is stored' },
            { t: 'p', text: 'The value becomes the bits of its type: [[binary]] place values, and [[twos-complement]] when an expression makes it negative. A small constant usually does not even get its own place in memory: gcc puts it inside the machine instruction. `int x = 42;` compiles to an instruction whose bytes end in `2a 00 00 00`, which is 42 as a 4-byte little-endian `int` ([[endianness]]).' },
            { t: 'sub', text: 'Why the type matters' },
            { t: 'p', text: 'The types of the operands decide how the arithmetic is done, before the result is stored anywhere. `7 / 2` is integer division, 3 ([[integer-division]]). `2147483647 + 1` overflows an `int` ([[signed-overflow]]) even if you store the result in a `long long`. A suffix ([[esc:long-suffix]], [[esc:unsigned-suffix]]) or a decimal point ([[esc:double-literal]]) is how you pick a different type.' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`42`', 'int', '42'],
              ['`-42`', 'int (minus applied)', '-42'],
              ['`2147483648`', 'long (too big for int)', '2147483648'],
            ] },
            { t: 'uses', items: [
              { icon: 'ListOrdered', title: 'Counts and sizes', text: 'Array sizes, loop limits and menu options: `int scores[10];`, `i < 100`.' },
              { icon: 'Clock', title: 'Time constants', text: 'Values like `60`, `24` and `1000` appear in every timer and date calculation.' },
            ] },
            { t: 'example', id: 'escapes-literals/decimal-int-12', title: 'Type follows the value', explain: '`42` is a 4-byte `int`. The largest int value still fits in 4 bytes, but one more than that (2147483648) is too big, so the literal becomes an 8-byte `long`.',
              code: `#include <stdio.h>

int main(void)
{
    printf("42 -> %d, sizeof %zu\\n", 42, sizeof 42);
    printf("-42 -> %d\\n", -42);
    printf("2147483647 -> sizeof %zu\\n", sizeof 2147483647);
    printf("2147483648 -> sizeof %zu\\n", sizeof 2147483648);
    return 0;
}
`, tryThis: ['Print sizeof 1000000 and predict the answer first.'] },
            { t: 'note', tone: 'warn', title: 'No leading zeros', text: 'Writing `042` does **not** mean 42. A leading 0 makes it an octal literal, which is 34.' },
            { t: 'example', id: 'escapes-literals/decimal-int-14', edge: true, title: 'Is -2147483648 an int?', explain: 'C has no negative literals: `-2147483648` is the minus operator applied to `2147483648`, which is already too big for `int` and so is a `long`. The result is an 8-byte long. That is why `<limits.h>` defines `INT_MIN` as `(-2147483647 - 1)`, which stays an int.',
              code: `#include <stdio.h>
#include <limits.h>

int main(void)
{
    printf("sizeof -2147483648       = %zu\\n", sizeof -2147483648);
    printf("sizeof (-2147483647 - 1) = %zu\\n", sizeof (-2147483647 - 1));
    printf("sizeof INT_MIN           = %zu, value %d\\n", sizeof INT_MIN, INT_MIN);
    return 0;
}
`, tryThis: ['Print sizeof -2147483647 and explain why it is 4.'] },
            { t: 'example', id: 'escapes-literals/decimal-int-15', edge: true, title: 'Which way does -7 / 2 round?', explain: 'Integer division throws away the fraction **towards zero** ([[integer-division]]), so `7 / 2` is 3 and `-7 / 2` is -3 (not -4). The remainder takes the sign of the left operand: `-7 % 2` is -1, which is why `n % 2 == 1` misses negative odd numbers.',
              code: `#include <stdio.h>

int main(void)
{
    printf(" 7 / 2 = %d,  7 %% 2 = %d\\n", 7 / 2, 7 % 2);
    printf("-7 / 2 = %d, -7 %% 2 = %d\\n", -7 / 2, -7 % 2);
    printf(" 7 / -2 = %d, 7 %% -2 = %d\\n", 7 / -2, 7 % -2);

    int n = -7;
    printf("is -7 odd by n %% 2 == 1? %s\\n", n % 2 == 1 ? "yes" : "no");
    printf("is -7 odd by n %% 2 != 0? %s\\n", n % 2 != 0 ? "yes" : "no");
    return 0;
}
`, tryThis: ['Print -8 / 3 and -8 % 3.'] },
          ],
        },
        {
          slug: 'unsigned-suffix',
          name: '42u',
          summary: 'The `u` suffix makes an integer literal unsigned.',
          facts: [['Type', 'unsigned int'], ['Value', '42'], ['sizeof', '4 bytes'], ['printf', '%u']],
          body: [
            { t: 'p', text: 'Adding `u` or `U` makes the literal `unsigned int`: no negative values, but room up to 4294967295. Arithmetic with it is unsigned too, so going below zero wraps around to a huge number.' },
            { t: 'p', text: 'Inside: `u` switches the compiler to the list of unsigned types ([[literal-types]]): `unsigned int`, then `unsigned long`, then `unsigned long long`. For a value like 42 the stored bits are the same as without the `u` ([[unsigned-representation]]); what changes is how every operation on it behaves. Comparisons and divisions become unsigned, results wrap modulo 2³² ([[unsigned-wraparound]]), and an `int` mixed with it is converted to unsigned first ([[usual-arithmetic-conversions]], [[signed-unsigned-compare]]).' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`42u`', 'unsigned int', '42'],
              ['`4000000000u`', 'unsigned int', '4000000000'],
              ['`4000000000`', 'long', '4000000000'],
              ['`42ul`', 'unsigned long', '42'],
            ] },
            { t: 'uses', items: [
              { icon: 'Cpu', title: 'Bit masks and registers', text: 'Hardware code writes masks like `0x80000000u` so shifts and bitwise operations stay unsigned.' },
              { icon: 'ShieldCheck', title: 'Hashes and checksums', text: 'Hash functions use constants such as `2166136261u` and rely on unsigned wrap-around.' },
            ] },
            { t: 'example', id: 'escapes-literals/unsigned-suffix-4', title: 'Unsigned literals', explain: 'With `u`, 4000000000 fits in a 4-byte unsigned int; without it the literal needs an 8-byte long. `0u - 1` wraps around to the largest unsigned value.',
              code: `#include <stdio.h>

int main(void)
{
    printf("42u -> %u, sizeof %zu\\n", 42u, sizeof 42u);
    printf("4000000000u -> sizeof %zu\\n", sizeof 4000000000u);
    printf("4000000000  -> sizeof %zu\\n", sizeof 4000000000);
    printf("0u - 1 = %u\\n", 0u - 1);
    return 0;
}
`, tryThis: ['Print 0u - 2 and explain the result.'] },
            { t: 'note', tone: 'warn', title: 'Unsigned never goes negative', text: 'A countdown such as `for (unsigned i = 10; i >= 0; i--)` never ends, because `i` wraps from 0 to 4294967295.' },
            { t: 'example', id: 'escapes-literals/unsigned-suffix-6', edge: true, title: 'Is -1 less than 1u?', explain: 'When an `int` meets an `unsigned int`, the int is converted to unsigned first. Writing `-1 < 1u` directly makes gcc warn (`-Wsign-compare`), so the program spells out what it really compares: `(unsigned)-1 < 1u`, which is 4294967295 < 1, false. With `-1L` the comparison is true again, because a `long` can hold every unsigned int, so the `1u` is converted to long instead.',
              code: `#include <stdio.h>

int main(void)
{
    printf("-1 < 1            -> %d\\n", -1 < 1);
    printf("(unsigned)-1 < 1u -> %d   (what -1 < 1u does)\\n", (unsigned)-1 < 1u);
    printf("-1L < 1u          -> %d\\n", -1L < 1u);
    printf("-1 as unsigned = %u\\n", (unsigned)-1);
    return 0;
}
`, tryThis: ['Write -1 < 1u directly and read the compiler warning.'] },
            { t: 'example', id: 'escapes-literals/unsigned-suffix-7', edge: true, title: 'Halving -7 with 2u', explain: 'One `u` turns the whole division unsigned: -7 becomes 4294967289, and half of that is 2147483644. Dividing by plain `2` gives the expected -3. No warning is printed, because `-Wsign-compare` only checks comparisons.',
              code: `#include <stdio.h>

int main(void)
{
    int x = -7;
    printf("x / 2  = %d\\n", x / 2);
    printf("x / 2u = %u\\n", x / 2u);
    return 0;
}
`, tryThis: ['Print x + 0u and explain the number.'] },
          ],
        },
        {
          slug: 'long-suffix',
          name: '42L',
          summary: '`L` makes the literal a `long`, and `LL` a `long long`.',
          facts: [['Type', 'long / long long'], ['Value', '42'], ['sizeof', '8 bytes (64-bit Linux)'], ['printf', '%ld / %lld']],
          body: [
            { t: 'p', text: '`42L` is a `long` and `42LL` is a `long long`. On 64-bit Linux both are 8 bytes; on Windows `long` is only 4. Use a capital `L`, because a small `l` looks like the digit 1.' },
            { t: 'p', text: 'The suffix matters in calculations: the whole expression is done in the widest type present, so one `L` operand is enough to avoid int overflow.' },
            { t: 'p', text: 'Inside: the suffix shortens the compiler\'s list of candidate types ([[literal-types]]): `L` starts at `long`, `LL` at `long long`, so the constant is 64 bits wide. In `1000000L * 1000000` the `int` operand is converted to `long` before multiplying ([[usual-arithmetic-conversions]]), and the CPU does a 64-bit multiply. Without the suffix it does a 32-bit multiply; the overflow ([[signed-overflow]]) has already happened by the time the result is widened for storing.' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`42L`', 'long', '42'],
              ['`42LL`', 'long long', '42'],
              ['`42ULL`', 'unsigned long long', '42'],
            ] },
            { t: 'uses', items: [
              { icon: 'Banknote', title: 'Money in cents', text: 'Totals like `1000000000000LL` cents exceed what an `int` can hold.' },
              { icon: 'Clock', title: 'Timestamps', text: 'Milliseconds since 1970 are around 1.7 trillion, so code writes `1000LL * seconds`.' },
            ] },
            { t: 'example', id: 'escapes-literals/long-suffix-5', title: 'Big products need a long', explain: 'Both suffixed literals take 8 bytes here. Because `1000000L` is long, the multiplication happens in `long` and gives the full trillion.',
              code: `#include <stdio.h>

int main(void)
{
    printf("sizeof 42   = %zu\\n", sizeof 42);
    printf("sizeof 42L  = %zu\\n", sizeof 42L);
    printf("sizeof 42LL = %zu\\n", sizeof 42LL);

    long big = 1000000L * 1000000;
    printf("1000000L * 1000000 = %ld\\n", big);
    return 0;
}
`, tryThis: ['Change the multiplication to use LL and print it with %lld.'] },
            { t: 'note', tone: 'warn', title: 'Suffix in the wrong place', text: 'Assigning to a `long` does not help if both operands are `int`: the overflow happens first.', },
            { t: 'code', caption: 'Overflows as int (the compiler warns)', code: 'long bad = 1000000 * 1000000;   /* int * int overflows */\nlong ok  = 1000000L * 1000000;  /* long * int, fine */' },
            { t: 'example', id: 'escapes-literals/long-suffix-8', edge: true, title: '100000 * 100000', explain: 'Ten billion does not fit in an `int`, and signed overflow is undefined behaviour, so the program never prints the naive `a * a`. `__builtin_mul_overflow` reports that it would overflow. Making one operand `long long` with `1LL *` does the whole product in 64 bits and gives 10000000000.',
              code: `#include <stdio.h>

int main(void)
{
    int a = 100000;
    int r;

    if (__builtin_mul_overflow(a, a, &r))
        printf("a * a overflows an int\\n");

    long long ok = 1LL * a * a;           /* widened before multiplying */
    printf("1LL * a * a = %lld\\n", ok);
    return 0;
}
`, tryThis: ['Write a * a * 1LL instead and think about which multiplication happens first.'] },
            { t: 'example', id: 'escapes-literals/long-suffix-9', edge: true, title: 'Is that 101?', explain: 'With a lower-case suffix, `10l` reads almost exactly like `101`. It is the long value 10 (8 bytes), while `101` is an int one hundred and one. This is why style guides insist on a capital `L`.',
              code: `#include <stdio.h>

int main(void)
{
    long a = 10l;
    int b = 101;

    printf("10l -> %ld (sizeof %zu)\\n", a, sizeof 10l);
    printf("101 -> %d (sizeof %zu)\\n", b, sizeof 101);
    printf("10L -> %ld (sizeof %zu)\\n", 10L, sizeof 10L);
    return 0;
}
`, tryThis: ['Print 10ll and 1011 the same way.'] },
          ],
        },
        {
          slug: 'hex-literal',
          name: '0x2A',
          summary: 'A `0x` prefix writes an integer in base 16.',
          facts: [['Type', 'int'], ['Value', '42'], ['sizeof', '4 bytes'], ['printf', '%x / %X']],
          body: [
            { t: 'p', text: 'After `0x` (or `0X`) the digits are hexadecimal: 0 to 9 and A to F (any case). `0x2A` is 2×16 + 10 = 42. Each hex digit is exactly 4 bits ([[hexadecimal]]), which makes hex the natural way to write bytes and bit patterns.' },
            { t: 'p', text: 'Inside: the compiler turns the digits into a value and then picks the type from the hex/octal list ([[literal-types]]), which includes **unsigned** types. `0xFFFFFFFF` does not fit in `int` but fits in `unsigned int`, so that is its type, while the same value written in decimal skips the unsigned types and becomes a `long`. The bits stored are identical; how they behave in arithmetic is not, as the edge example shows.' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`0x2A`', 'int', '42'],
              ['`0xFF`', 'int', '255'],
              ['`0xFFFFFFFF`', 'unsigned int', '4294967295'],
            ] },
            { t: 'uses', items: [
              { icon: 'Palette', title: 'Colours', text: 'A web colour like `#FF8800` is written `0xFF8800`: one byte each for red, green and blue.' },
              { icon: 'Cpu', title: 'Addresses and registers', text: 'Memory-mapped hardware lives at addresses like `0x40021000`, and its bit masks are written in hex.' },
            ] },
            { t: 'example', id: 'escapes-literals/hex-literal-4', title: 'Taking a colour apart', explain: '`0x2A` and `42` are the same number. The colour `0xFF8800` splits into its three bytes with shifts and the mask `0xFF`, giving 255, 136, 0.',
              code: `#include <stdio.h>

int main(void)
{
    printf("0x2A = %d\\n", 0x2A);
    printf("42 in hex = %x, with prefix = %#X\\n", 42, 42);

    unsigned int orange = 0xFF8800;
    unsigned int r = (orange >> 16) & 0xFF;
    unsigned int g = (orange >> 8) & 0xFF;
    unsigned int b = orange & 0xFF;
    printf("red %u, green %u, blue %u\\n", r, g, b);
    return 0;
}
`, tryThis: ['Try 0x1E90FF (dodger blue).'] },
            { t: 'example', id: 'escapes-literals/hex-literal-5', edge: true, title: 'Same number, different type', explain: '`0xFFFFFFFF` and `4294967295` are equal, but a hex literal may become `unsigned int` when it does not fit in `int`, while a decimal one goes straight to `long`. So the hex version is 4 bytes and wraps to 0 when you add 1; the decimal one is 8 bytes and gives 4294967296.',
              code: `#include <stdio.h>

int main(void)
{
    printf("sizeof 0xFFFFFFFF = %zu\\n", sizeof 0xFFFFFFFF);
    printf("sizeof 4294967295 = %zu\\n", sizeof 4294967295);
    printf("0xFFFFFFFF + 1 = %u\\n", 0xFFFFFFFF + 1);
    printf("4294967295 + 1 = %ld\\n", 4294967295 + 1);
    return 0;
}
`, tryThis: ['Check sizeof 0x7FFFFFFF and sizeof 0x80000000.'] },
            { t: 'example', id: 'escapes-literals/hex-literal-6', edge: true, title: '0x1e3 is not a thousand', explain: 'In a hex literal `e` is a digit (14), so `0x1e3` is 1·256 + 14·16 + 3 = 483. Hex floats use `p` for the exponent instead, and it is a power of **2**: `0x1p3` is 1 × 2³ = 8.0 and `0x1p-1` is 0.5.',
              code: `#include <stdio.h>

int main(void)
{
    printf("0x1e3  = %d\\n", 0x1e3);
    printf("1e3    = %g\\n", 1e3);
    printf("0x1p3  = %g\\n", 0x1p3);
    printf("0x1p-1 = %g\\n", 0x1p-1);
    printf("0xAp2  = %g\\n", 0xAp2);
    return 0;
}
`, tryThis: ['Print 0.1 with %a to see its exact hex-float form.'] },
          ],
        },
        {
          slug: 'octal-literal',
          name: '052',
          summary: 'A leading `0` writes an integer in base 8.',
          facts: [['Type', 'int'], ['Value', '42'], ['sizeof', '4 bytes'], ['printf', '%o']],
          body: [
            { t: 'p', text: 'An integer that starts with `0` is **octal**: digits 0 to 7, each worth a power of 8. `052` is 5×8 + 2 = 42. Each octal digit is exactly 3 bits.' },
            { t: 'p', text: 'Inside: the compiler sees the leading `0` and reads the remaining digits in base 8 ([[number-systems]]); a digit 8 or 9 is a compile error. The type comes from the same list as hex ([[literal-types]]), and the stored bits are the ordinary [[binary]] form of the value. Note that `0` on its own is, strictly speaking, an octal literal too; it is still zero.' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`052`', 'int', '42'],
              ['`010`', 'int', '8'],
              ['`0755`', 'int', '493'],
            ] },
            { t: 'uses', items: [
              { icon: 'Lock', title: 'Unix file permissions', text: '`chmod("run.sh", 0755)` gives rwx to the owner and r-x to everyone else; each digit is one 3-bit group.' },
              { icon: 'FileText', title: 'umask and tar headers', text: 'The default `umask` `022` and the mode fields inside tar archives are octal.' },
            ] },
            { t: 'example', id: 'escapes-literals/octal-literal-4', title: 'Decoding permissions', explain: '`052` is 42, not 52. `0755` is 493 in decimal, and shifting by 3 bits at a time pulls out the owner, group and others digits: 7, 5, 5.',
              code: `#include <stdio.h>

int main(void)
{
    printf("052 = %d\\n", 052);
    printf("010 = %d\\n", 010);

    int perms = 0755;
    printf("0755 = %d in decimal\\n", perms);
    printf("owner %o, group %o, others %o\\n",
           (perms >> 6) & 7, (perms >> 3) & 7, perms & 7);
    return 0;
}
`, tryThis: ['Decode 0644, the usual mode for a text file.'] },
            { t: 'note', tone: 'warn', title: 'The leading-zero trap', text: 'Padding numbers with zeros, like `int month = 08;`, is an error (8 is not an octal digit), and `010` silently means 8.' },
            { t: 'example', id: 'escapes-literals/octal-literal-6', edge: true, title: 'A neatly padded table', explain: 'Padding with zeros to line the numbers up makes `010` and `011` octal: they are 8 and 9, not 10 and 11. `007` is still 7 by luck. (Writing `08` or `09` would not even compile, since 8 and 9 are not octal digits.)',
              code: `#include <stdio.h>

int main(void)
{
    int room[] = { 007, 010, 011, 012 };

    for (int i = 0; i < 4; i++)
        printf("room[%d] = %d\\n", i, room[i]);
    return 0;
}
`, tryThis: ['Remove the leading zeros and compare.'] },
            { t: 'example', id: 'escapes-literals/octal-literal-7', edge: true, title: 'Reading "010" at run time', explain: 'The leading-zero rule also lives in the library. `atoi` and `strtol(s, NULL, 10)` read decimal 10, but `strtol` with base 0 follows C literal rules and gives 8, and so does `scanf("%i")`. A user typing `010` into a `%i` prompt gets 8.',
              code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    const char *s = "010";
    int v = 0;

    printf("atoi          -> %d\\n", atoi(s));
    printf("strtol base10 -> %ld\\n", strtol(s, NULL, 10));
    printf("strtol base 0 -> %ld\\n", strtol(s, NULL, 0));
    if (scanf("%i", &v) == 1)
        printf("scanf %%i      -> %d\\n", v);
    return 0;
}
`, stdin: '010\n', tryThis: ['Change the stdin to 0x10 and see what %i reads.'] },
          ],
        },
        {
          slug: 'binary-literal',
          name: '0b101010',
          summary: 'A `0b` prefix writes an integer bit by bit (GCC/Clang extension, standard in C23).',
          facts: [['Type', 'int'], ['Value', '42'], ['sizeof', '4 bytes'], ['Standard', 'C23 (extension before)']],
          body: [
            { t: 'p', text: 'After `0b` (or `0B`) only 0 and 1 are allowed. `0b101010` is 32 + 8 + 2 = 42. It became official in **C23**; GCC and Clang have accepted it for years and only complain with `-Wpedantic` in older modes.' },
            { t: 'p', text: 'Inside: this is the one literal that looks exactly like the stored bits ([[binary]]). The compiler reads one bit per digit, and the type comes from the same list as hex and octal ([[literal-types]]). Leading zeros change nothing: `0b00101010` is the same `int` 42, still 32 bits wide in memory.' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`0b101010`', 'int', '42'],
              ['`0b1`', 'int', '1'],
              ['`0b11111111`', 'int', '255'],
            ] },
            { t: 'uses', items: [
              { icon: 'ToggleRight', title: 'Flag sets', text: 'Options packed into one byte, like `0b0101` for "bold and underline", read clearly bit by bit.' },
              { icon: 'Cpu', title: 'Microcontroller pins', text: 'Setting pins 0 and 3 of a port is written `PORTB = 0b00001001;` in embedded code.' },
            ] },
            { t: 'example', id: 'escapes-literals/binary-literal-4', title: 'Flags in bits', explain: 'The literal equals 42. Each flag is one bit, so `|` combines them into 5 and `&` tests whether a bit is on.',
              code: `#include <stdio.h>

int main(void)
{
    printf("0b101010 = %d\\n", 0b101010);

    int bold      = 0b001;
    int italic    = 0b010;
    int underline = 0b100;

    int style = bold | underline;
    printf("style = %d\\n", style);
    printf("italic on? %s\\n", (style & italic) ? "yes" : "no");
    printf("underline on? %s\\n", (style & underline) ? "yes" : "no");
    return 0;
}
`, tryThis: ['Add italic to style with |= and print again.'] },
            { t: 'note', tone: 'info', title: 'Portability', text: 'For compilers older than C23 that lack the extension, use hex instead: `0x2A` is the same value.' },
            { t: 'example', id: 'escapes-literals/binary-literal-6', edge: true, title: '0b0101 vs 0101', explain: 'Forget the `b` and the leading 0 still means something: `0101` is an octal literal, 1·64 + 0·8 + 1 = 65. The binary `0b0101` is 5. Both compile without a word from the compiler.',
              code: `#include <stdio.h>

int main(void)
{
    printf("0b0101 = %d\\n", 0b0101);
    printf("0101   = %d\\n", 0101);
    printf("101    = %d\\n", 101);
    return 0;
}
`, tryThis: ['Print 0x0101 as well and compare all four.'] },
            { t: 'example', id: 'escapes-literals/binary-literal-7', edge: true, title: 'The top bit of a byte', explain: '`0b10000000` is 128. Stored in an `unsigned char` it stays 128, but on gcc / x86-64 Linux a `signed char` cannot hold 128, so the conversion gives -128 (implementation-defined). That is why bit masks live in unsigned types.',
              code: `#include <stdio.h>

int main(void)
{
    int bits = 0b10000000;
    unsigned char u = (unsigned char)bits;
    signed char s = (signed char)bits;

    printf("int:           %d\\n", bits);
    printf("unsigned char: %d\\n", u);
    printf("signed char:   %d\\n", s);
    return 0;
}
`, tryThis: ['Try 0b11111111 and predict both char values.'] },
          ],
        },
        {
          slug: 'double-literal',
          name: '3.14',
          summary: 'A number with a decimal point is a `double` by default.',
          facts: [['Type', 'double'], ['Value', '3.14 (approx.)'], ['sizeof', '8 bytes'], ['printf', '%f / %g']],
          body: [
            { t: 'p', text: 'Any literal with a decimal point, and no suffix, has type `double`: 8 bytes, about 15 to 17 significant digits. Most decimal fractions cannot be stored exactly in binary, so `3.14` is really the nearest double to 3.14.' },
            { t: 'sub', text: 'Inside: rounded once, at compile time' },
            { t: 'p', text: 'The compiler converts your decimal text to the **nearest** double while compiling ([[ieee754]]). For `3.14` that is exactly 3.140000000000000124344978758017532527446746826171875 ([[float-precision]]). x86-64 has no instruction that loads a floating constant directly, so gcc puts those 8 bytes in the program\'s read-only data and loads them with an instruction such as `movsd`. The running program never sees the text `3.14`.' },
            { t: 'p', text: 'Why it matters: one `double` operand makes the whole operation a floating one ([[usual-arithmetic-conversions]]), which is how `10.0 / 4` avoids [[integer-division]].' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`3.14`', 'double', '3.14000000000000012...'],
              ['`2.`', 'double', '2.0'],
              ['`.5`', 'double', '0.5'],
            ] },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Science and maths', text: 'Physics constants and `<math.h>` functions like `sqrt` and `sin` all work in `double`.' },
              { icon: 'Thermometer', title: 'Measurements', text: 'Sensor readings such as `36.6` degrees or `9.81` m/s² are naturally written as doubles.' },
            ] },
            { t: 'example', id: 'escapes-literals/double-literal-6', title: 'Not quite exact', explain: '`3.14` is a `double` (8 bytes). Printed with 17 significant digits it shows the tiny storage error, and the classic `0.1 + 0.2` is not exactly 0.3.',
              code: `#include <stdio.h>

int main(void)
{
    printf("sizeof 3.14 = %zu\\n", sizeof 3.14);
    printf("%%f   : %f\\n", 3.14);
    printf("%%.17g: %.17g\\n", 3.14);
    printf("0.1 + 0.2 = %.17g\\n", 0.1 + 0.2);
    printf("10 / 4 = %d, 10.0 / 4 = %g\\n", 10 / 4, 10.0 / 4);
    return 0;
}
`, tryThis: ['Print 1.0 / 3 with %.20f.'] },
            { t: 'note', tone: 'tip', title: 'One decimal point changes the maths', text: '`10 / 4` is integer division (2). Writing `10.0 / 4` makes it a double division (2.5).' },
            { t: 'example', id: 'escapes-literals/double-literal-8', edge: true, title: '1/2 vs 1.0/2', explain: 'Which operands are doubles decides the maths, not the variable on the left. `1 / 2` is integer division, 0, and converting that 0 to double afterwards is too late. One `.0` on either side, or a cast **before** dividing, gives 0.5.',
              code: `#include <stdio.h>

int main(void)
{
    double a = 1 / 2;
    double b = 1.0 / 2;
    double c = 1 / 2.0;
    double d = (double)(1 / 2);
    double e = (double)1 / 2;

    printf("1 / 2           = %g\\n", a);
    printf("1.0 / 2         = %g\\n", b);
    printf("1 / 2.0         = %g\\n", c);
    printf("(double)(1 / 2) = %g\\n", d);
    printf("(double)1 / 2   = %g\\n", e);
    return 0;
}
`, tryThis: ['Compute the average of 3 and 4 stored in int variables.'] },
            { t: 'example', id: 'escapes-literals/double-literal-9', edge: true, title: 'Past the largest double', explain: 'Doubles do not wrap or crash on overflow: `1e308 * 10` becomes `inf`, and the negative side becomes `-inf`. Infinity minus infinity has no answer, so it gives `nan` (`-nan` with glibc on x86-64), and `isnan` confirms it.',
              code: `#include <stdio.h>
#include <math.h>

int main(void)
{
    double big = 1e308;
    double up = big * 10;
    double down = -big * 10;
    double what = up - up;

    printf("1e308 * 10  = %g\\n", up);
    printf("-1e308 * 10 = %g\\n", down);
    printf("inf - inf   = %g, isnan %d\\n", what, isnan(what) != 0);
    return 0;
}
`, tryThis: ['Print 1.0 / up and predict the result.'] },
          ],
        },
        {
          slug: 'float-literal',
          name: '3.14f',
          summary: 'The `f` suffix makes a decimal literal a 4-byte `float`.',
          facts: [['Type', 'float'], ['Value', '3.14 (approx.)'], ['sizeof', '4 bytes'], ['Precision', '~7 digits']],
          body: [
            { t: 'p', text: '`3.14f` (or `3.14F`) is a `float`: half the size of a double, with about 7 significant digits. Without the `f`, a decimal literal is a double, and `float` code then quietly converts back and forth.' },
            { t: 'p', text: 'Inside: with `f` the compiler rounds the text to the nearest `float`, which has a 24-bit mantissa, instead of the nearest double with 53 bits ([[ieee754]]). That is a different number: `3.14f` is exactly 3.1400001049041748046875, while `3.14` is 3.140000000000000124.... In `f == 3.14` the float is widened to double without any change, so two different values are compared and the answer is no ([[float-comparison]]).' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`3.14f`', 'float', '3.1400001...'],
              ['`3.14`', 'double', '3.1400000000000001...'],
              ['`1f`', 'error', 'needs a point: `1.0f`'],
            ] },
            { t: 'uses', items: [
              { icon: 'Gamepad2', title: 'Games and graphics', text: 'GPU and game-engine code uses `float` everywhere, so coordinates are written `0.5f`, `1.0f`.' },
              { icon: 'Music', title: 'Audio processing', text: 'Audio samples are often floats between `-1.0f` and `1.0f`; the suffix avoids slow double maths.' },
            ] },
            { t: 'example', id: 'escapes-literals/float-literal-4', title: 'float vs double', explain: '`3.14f` takes 4 bytes. Shown with 10 decimals, the float is visibly further from 3.14 than the double, so comparing them with `==` gives false.',
              code: `#include <stdio.h>

int main(void)
{
    float f = 3.14f;
    double d = 3.14;
    printf("sizeof 3.14f = %zu, sizeof 3.14 = %zu\\n", sizeof 3.14f, sizeof 3.14);
    printf("float : %.10f\\n", f);
    printf("double: %.10f\\n", d);
    printf("f == 3.14  ? %s\\n", (f == 3.14) ? "yes" : "no");
    printf("f == 3.14f ? %s\\n", (f == 3.14f) ? "yes" : "no");
    return 0;
}
`, tryThis: ['Try 0.5f vs 0.5: halves are exact in binary.'] },
            { t: 'note', tone: 'warn', title: 'Forgetting the f', text: '`f == 3.14` compares a float with a double and is false. Compare floats with float literals, or better, within a small tolerance.' },
            { t: 'example', id: 'escapes-literals/float-literal-6', edge: true, title: 'Adding 1 to 16777216.0f', explain: 'A `float` has 24 bits of precision, so above 16777216 (2²⁴) it cannot store every whole number. Adding 1 rounds straight back to 16777216, and the literal `16777217.0f` itself is stored as 16777216. A double holds these exactly.',
              code: `#include <stdio.h>

int main(void)
{
    float f = 16777216.0f;
    float g = f + 1.0f;
    float h = 16777217.0f;
    double d = 16777217.0;

    printf("f + 1       = %.1f\\n", g);
    printf("16777217.0f = %.1f\\n", h);
    printf("16777217.0  = %.1f\\n", d);
    printf("f + 1 == f? %s\\n", g == f ? "yes" : "no");
    return 0;
}
`, tryThis: ['Start at 16777218.0f and add 2.0f instead.'] },
            { t: 'example', id: 'escapes-literals/float-literal-7', edge: true, title: 'Does 0.1f + 0.2f equal 0.3f?', explain: 'Surprisingly, yes: in `float` the rounding errors of 0.1 and 0.2 happen to cancel, so the sum lands on the same float as `0.3f`. In `double` they do not, and `0.1 + 0.2 == 0.3` is false. Neither result is something to rely on; compare with a tolerance.',
              code: `#include <stdio.h>

int main(void)
{
    float  f = 0.1f + 0.2f;
    double d = 0.1 + 0.2;

    printf("float:  %.9f == 0.3f? %s\\n", f, f == 0.3f ? "yes" : "no");
    printf("double: %.17f == 0.3? %s\\n", d, d == 0.3 ? "yes" : "no");
    return 0;
}
`, tryThis: ['Test 0.1f + 0.7f == 0.8f.'] },
          ],
        },
        {
          slug: 'long-double-literal',
          name: '3.14L',
          summary: 'An `L` suffix on a decimal literal makes it a `long double`.',
          facts: [['Type', 'long double'], ['Value', '3.14 (approx.)'], ['sizeof', '16 bytes (x86-64)'], ['printf', '%Lf']],
          body: [
            { t: 'p', text: '`3.14L` has type `long double`, the widest floating type. On x86-64 Linux it uses 80-bit extended precision (about 19 digits) padded to 16 bytes; on some other systems it is the same as a double.' },
            { t: 'p', text: 'Print it with `%Lf` or `%Lg`; a plain `%f` reads the wrong size ([[fmt:lf-long-double]]).' },
            { t: 'p', text: 'Inside: with `L` the compiler rounds the text to the nearest long double (64-bit mantissa) and stores it in 16 bytes. Without `L` it rounds to the nearest double first. Widening that double to long double later is exact, but it cannot bring back the bits that were already rounded away ([[widening]]), which is what the first edge example shows.' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`3.14L`', 'long double', '3.14 (~19 digits)'],
              ['`1e-30L`', 'long double', '0.000...001'],
            ] },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Precise accumulation', text: 'Summing millions of small terms in a `long double` keeps rounding error lower than a double.' },
              { icon: 'GraduationCap', title: 'Checking results', text: 'Numerical code computes a reference answer in `long double` to test its faster double version.' },
            ] },
            { t: 'example', id: 'escapes-literals/long-double-literal-5', title: 'Extra digits', explain: 'On this x86-64 machine `long double` takes 16 bytes. With 20 decimals, the long double stays closer to 3.14 for several more digits than the double.',
              code: `#include <stdio.h>

int main(void)
{
    long double x = 3.14L;
    double y = 3.14;
    printf("sizeof 3.14L = %zu\\n", sizeof 3.14L);
    printf("long double: %.20Lf\\n", x);
    printf("double     : %.20f\\n", y);
    return 0;
}
`, tryThis: ['Compute 1.0L / 3 and print it with %.20Lf.'] },
            { t: 'note', tone: 'warn', title: 'L means two things', text: 'On an integer, `42L` is a `long`. On a decimal, `3.14L` is a `long double`.' },
            { t: 'example', id: 'escapes-literals/long-double-literal-7', edge: true, title: 'Forgetting the L', explain: '`long double x = 0.1;` stores the **double** 0.1 widened, with the double\'s error already baked in. `0.1L` is rounded to the closer long double. They differ from the 18th decimal place on, so `x == 0.1L` is false.',
              code: `#include <stdio.h>

int main(void)
{
    long double x = 0.1;
    long double y = 0.1L;

    printf("0.1  -> %.20Lf\\n", x);
    printf("0.1L -> %.20Lf\\n", y);
    printf("equal? %s\\n", x == y ? "yes" : "no");
    return 0;
}
`, tryThis: ['Do the same with 0.5 and 0.5L. Why are they equal?'] },
            { t: 'example', id: 'escapes-literals/long-double-literal-8', edge: true, title: '16 bytes, but how many digits?', explain: 'On x86-64 `long double` is the 80-bit x87 format padded to 16 bytes: 64 bits of mantissa versus 53 for a double. 2⁵³ + 1 = 9007199254740993 is the first whole number a double cannot hold; the long double keeps it exactly.',
              code: `#include <stdio.h>
#include <float.h>

int main(void)
{
    printf("mantissa bits: double %d, long double %d\\n", DBL_MANT_DIG, LDBL_MANT_DIG);

    double d = 9007199254740993.0;
    long double ld = 9007199254740993.0L;
    printf("double:      %.0f\\n", d);
    printf("long double: %.0Lf\\n", ld);
    return 0;
}
`, tryThis: ['Write the long double literal without the L and see the 3 disappear.'] },
          ],
        },
        {
          slug: 'scientific',
          name: '1e6',
          summary: 'Scientific notation: `1e6` means 1 × 10⁶, as a `double`.',
          facts: [['Type', 'double'], ['Value', '1000000.0'], ['sizeof', '8 bytes'], ['printf', '%e / %g']],
          body: [
            { t: 'p', text: '`e` (or `E`) means "times ten to the power of". `1e6` is one million, `2.5e-3` is 0.0025. Even with no decimal point, an exponent makes the literal a `double`, not an int.' },
            { t: 'p', text: 'Inside: the compiler computes mantissa × 10^exponent exactly and rounds once to the nearest double ([[ieee754]]). `1e6` happens to be exact; `1e-1` is the same inexact value as `0.1`. Because the result is a double, `1e3 / 7` is a floating division, not [[integer-division]], as the first edge example shows.' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`1e6`', 'double', '1000000'],
              ['`2.5e-3`', 'double', '0.0025'],
              ['`6.022e23`', 'double', '602200000000000000000000'],
              ['`1e6f`', 'float', '1000000'],
            ] },
            { t: 'uses', items: [
              { icon: 'FlaskConical', title: 'Physical constants', text: 'The speed of light `2.998e8` m/s or Avogadro\'s number `6.022e23` would be unreadable written out.' },
              { icon: 'Cpu', title: 'Tolerances and timing', text: 'Small limits like `1e-9` for comparing doubles, or `1e9` nanoseconds per second.' },
            ] },
            { t: 'example', id: 'escapes-literals/scientific-4', title: 'Powers of ten', explain: '`1e6` is an 8-byte double. `%g` prints it compactly, `%e` always in scientific form, and tiny or huge values stay readable with exponents.',
              code: `#include <stdio.h>

int main(void)
{
    printf("sizeof 1e6 = %zu\\n", sizeof 1e6);
    printf("1e6    -> %f\\n", 1e6);
    printf("2.5e-3 -> %g\\n", 2.5e-3);
    printf("light  -> %e m/s\\n", 2.998e8);
    printf("mole   -> %g\\n", 6.022e23);
    return 0;
}
`, tryThis: ['Print 1e-9 with %f and then with %g, and compare.'] },
            { t: 'note', tone: 'warn', title: 'Not a power operator', text: '`1e6` only works with literal digits. To raise a variable to a power use `pow(x, 6)` from `<math.h>`; `x e 6` is not C.' },
            { t: 'example', id: 'escapes-literals/scientific-6', edge: true, title: '1e3 / 7 vs 1000 / 7', explain: '`1e3` looks like a whole number but is a **double**, so `1e3 / 7` is floating-point division (142.857143) while `1000 / 7` is integer division (142). For the same reason `int arr[1e3];` does not compile: an array size must be an integer.',
              code: `#include <stdio.h>

int main(void)
{
    printf("1000 / 7 = %d\\n", 1000 / 7);
    printf("1e3 / 7  = %f\\n", 1e3 / 7);
    printf("sizeof 1000 = %zu, sizeof 1e3 = %zu\\n", sizeof 1000, sizeof 1e3);
    return 0;
}
`, tryThis: ['Store 1e3 / 7 into an int variable and print it.'] },
            { t: 'example', id: 'escapes-literals/scientific-7', edge: true, title: 'Does 1e16 + 1 change anything?', explain: 'At 10¹⁶ the gap between neighbouring doubles is 2, so adding 1 rounds back to the same value and the comparison says equal. Adding 2 does change it. Big counters kept in a `double` silently stop counting.',
              code: `#include <stdio.h>

int main(void)
{
    double big = 1e16;
    double plus1 = big + 1;
    double plus2 = big + 2;

    printf("1e16 + 1 = %.0f, same? %s\\n", plus1, plus1 == big ? "yes" : "no");
    printf("1e16 + 2 = %.0f, same? %s\\n", plus2, plus2 == big ? "yes" : "no");
    return 0;
}
`, tryThis: ['Try 1e15 + 1 and find where counting starts to fail.'] },
          ],
        },
        {
          slug: 'char-literal',
          name: '\'A\'',
          summary: 'One character in single quotes, which is really its number code.',
          facts: [['Type', 'int (in C)'], ['Value', '65'], ['sizeof', '4 bytes'], ['printf', '%c / %d']],
          body: [
            { t: 'p', text: 'A character in single quotes is a **number**: its code in the character set. `\'A\'` is 65, `\'a\'` is 97, `\'0\'` is 48. In C its type is `int` (in C++ it is `char`), and it usually gets stored in a `char` variable.' },
            { t: 'p', text: 'Because characters are numbers you can do arithmetic on them: `\'A\' + 1` is `\'B\'`, and `\'7\' - \'0\'` is the value 7 ([[char-is-a-number]]).' },
            { t: 'p', text: 'Inside: the compiler looks up the character\'s code ([[ascii]]) and the literal simply is that `int`: `\'A\'` and `65` produce identical machine code. Escapes are translated the same way as in strings ([[escape-translation]]), so `\'\\n\'` is 10. Stored into a `char` the value takes 1 byte, and whether a byte above 127 reads back as negative depends on [[char-signedness]].' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`\'A\'`', 'int', '65'],
              ['`\'0\'`', 'int', '48'],
              ['`\'\\n\'`', 'int', '10'],
            ] },
            { t: 'uses', items: [
              { icon: 'ArrowDownUp', title: 'Parsing input', text: 'Converting the text `"472"` to a number uses `c - \'0\'` for each digit character.' },
              { icon: 'Tags', title: 'Menus and commands', text: 'A `switch` on a key press checks cases like `\'q\'` for quit and `\'h\'` for help.' },
            ] },
            { t: 'example', id: 'escapes-literals/char-literal-5', title: 'Characters are numbers', explain: '`\'A\'` is 65 and takes 4 bytes because a char literal is an `int` in C. Adding 1 gives B, and subtracting `\'0\'` turns the digit character 7 into the number 7.',
              code: `#include <stdio.h>

int main(void)
{
    printf("'A' as char %c, as number %d\\n", 'A', 'A');
    printf("sizeof 'A' = %zu\\n", sizeof 'A');
    printf("'A' + 1 = %c\\n", 'A' + 1);
    printf("'7' - '0' = %d\\n", '7' - '0');
    printf("'a' - 'A' = %d\\n", 'a' - 'A');
    return 0;
}
`, tryThis: ['Turn a lower-case letter into upper case by subtracting 32.'] },
            { t: 'note', tone: 'warn', title: 'One character only', text: 'Single quotes hold exactly one character (or one escape). `\'ab\'` is a "multi-character constant": the compiler warns and the value is not useful. For text use double quotes.' },
            { t: 'code', caption: 'Common mistakes (do not do this)', code: "char c = 'ab';      /* warning: multi-character constant */\nchar *s = 'hello';  /* wrong quotes: strings use \"hello\" */" },
            { t: 'example', id: 'escapes-literals/char-literal-8', edge: true, title: '\'9\' + 1', explain: 'Character arithmetic works on codes, not on numbers. `\'0\' + 5` is `\'5\'`, but `\'9\' + 1` is code 58, which is `:`, not "10". Turning 10 into text needs two characters, for example with `sprintf`.',
              code: `#include <stdio.h>

int main(void)
{
    printf("'0' + 5 = %c (%d)\\n", '0' + 5, '0' + 5);
    printf("'9' + 1 = %c (%d)\\n", '9' + 1, '9' + 1);

    char text[4];
    sprintf(text, "%d", 10);
    printf("10 as text: %s (%zu chars)\\n", text, sizeof "10" - 1);
    return 0;
}
`, tryThis: ['Print \'z\' + 1 and \'Z\' + 1.'] },
            { t: 'example', id: 'escapes-literals/char-literal-9', edge: true, title: 'When a char goes negative', explain: 'On gcc / x86-64 Linux plain `char` is signed, so a byte above 127 (like 200, or the first byte of an accented letter in UTF-8) reads back as a negative number: 200 becomes -56. Comparing it with a character code such as `\'\\xC8\'` works, because that literal is -56 too, but comparing with 200 does not.',
              code: `#include <stdio.h>

int main(void)
{
    char c = (char)200;
    int as_int = c;

    printf("char 200 reads as %d\\n", as_int);
    printf("'\\\\xC8' is %d\\n", '\\xC8');
    printf("c == '\\\\xC8'? %s\\n", c == '\\xC8' ? "yes" : "no");
    printf("c == 200?    %s\\n", as_int == 200 ? "yes" : "no");
    printf("as unsigned: %d\\n", (unsigned char)c);
    return 0;
}
`, tryThis: ['Change char c to unsigned char c and run again.'] },
          ],
        },
        {
          slug: 'string-literal',
          name: '"hi"',
          summary: 'Text in double quotes: a fixed array of chars ending in `\\0`.',
          facts: [['Type', 'char[3]'], ['Value', 'h, i, \\0'], ['sizeof', '3 bytes'], ['printf', '%s']],
          body: [
            { t: 'p', text: 'A string literal is an array of `char` that the compiler stores for the whole run of the program. It always has one extra byte, the `\\0` terminator, so `"hi"` has type `char[3]`.' },
            { t: 'sub', text: 'Inside: built at compile time, kept in read-only memory' },
            { t: 'p', text: 'The compiler translates the escapes ([[escape-translation]]), appends the `\\0` ([[esc:null-char]]), and places the bytes in the read-only data section of the program (`.rodata` on gcc / Linux). When the program starts, the operating system maps that section into memory **without** write permission. Using the literal in an expression gives the address of its first byte ([[memory-addresses]]); no copy is made.' },
            { t: 'p', text: 'Read-only really means read-only: writing into a literal makes the CPU fault, and Linux stops the program with a segmentation fault. `char s[] = "hi";` is different: it makes a writable copy of the 3 bytes in the array `s`.' },
            { t: 'p', text: 'You can copy it into your own array (`char s[] = "hi";`) and change that copy, or point at it (`const char *p = "hi";`) and only read it.' },
            { t: 'table', head: ['Literal', 'Type', 'sizeof'], rows: [
              ['`"hi"`', 'char[3]', '3'],
              ['`""`', 'char[1]', '1'],
              ['`"a\\tb"`', 'char[4]', '4'],
            ] },
            { t: 'uses', items: [
              { icon: 'Terminal', title: 'Messages and formats', text: 'Every `printf` format string, error message and prompt is a string literal.' },
              { icon: 'Settings', title: 'Fixed names', text: 'File names, config keys and command names such as `"config.ini"` or `"--help"`.' },
            ] },
            { t: 'example', id: 'escapes-literals/string-literal-7', title: 'Inside a string literal', explain: '`"hi"` takes 3 bytes but has length 2. The loop prints each stored byte, ending with the terminator 0. The array copy can be changed, which turns `hi` into `Hi`.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    printf("sizeof \\"hi\\" = %zu, strlen = %zu\\n", sizeof "hi", strlen("hi"));

    const char *p = "hi";
    for (int i = 0; i < 3; i++)
        printf("p[%d] = %d\\n", i, p[i]);

    char copy[] = "hi";
    copy[0] = 'H';
    printf("copy is now %s\\n", copy);
    return 0;
}
`, tryThis: ['Print sizeof "" and strlen("").'] },
            { t: 'note', tone: 'warn', title: 'Do not modify a literal', text: '`char *p = "hi"; p[0] = \'H\';` compiles but is undefined behaviour and usually crashes. Use `const char *` for pointers to literals, and an array when you need to edit.' },
            { t: 'example', id: 'escapes-literals/string-literal-9', edge: true, title: 'sizeof a pointer vs sizeof an array', explain: 'The same literal gives different sizes depending on how you hold it. The array `a` copies all 6 bytes, so `sizeof a` is 6. `p` is only a pointer to the literal, so `sizeof p` is 8 (on 64-bit Linux) whatever the text. `strlen` gives 5 for both.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    char a[] = "hello";
    const char *p = "hello";

    printf("sizeof a = %zu, strlen a = %zu\\n", sizeof a, strlen(a));
    printf("sizeof p = %zu, strlen p = %zu\\n", sizeof p, strlen(p));
    printf("sizeof \\"hello\\" = %zu\\n", sizeof "hello");
    return 0;
}
`, tryThis: ['Change the text to a much longer one and check that sizeof p stays 8.'] },
            { t: 'example', id: 'escapes-literals/string-literal-10', edge: true, title: 'Two "hi"s, one address?', explain: 'The standard leaves it open whether identical literals share storage. gcc merges them, so the two pointers compare equal here, but another compiler might not. The array copies are separate objects and are never equal as pointers. To compare text, always use `strcmp`.',
              code: `#include <stdio.h>
#include <string.h>

int main(void)
{
    const char *p = "hi";
    const char *q = "hi";
    char a[] = "hi";
    char b[] = "hi";

    printf("p == q (gcc):  %s\\n", p == q ? "same" : "different");
    const char *pa = a, *pb = b;
    printf("a == b:        %s\\n", pa == pb ? "same" : "different");
    printf("strcmp(a, b):  %d\\n", strcmp(a, b));
    return 0;
}
`, tryThis: ['Compile with -fno-merge-constants and run again.'] },
          ],
        },
        {
          slug: 'string-concat',
          name: '"a" "b"',
          summary: 'String literals written next to each other are joined into one.',
          facts: [['Type', 'char[3]'], ['Value', '"ab"'], ['sizeof', '3 bytes'], ['When', 'at compile time']],
          body: [
            { t: 'p', text: 'If two string literals appear side by side with only spaces or newlines between them, the compiler glues them into a single literal. `"a" "b"` is exactly the same as `"ab"`, with one `\\0` at the end.' },
            { t: 'p', text: 'This only works for literals in the source. To join strings at run time you need `strcat` or `snprintf`.' },
            { t: 'p', text: 'Inside: joining is one of the compiler\'s early translation steps. It happens after each piece\'s escapes have been translated ([[escape-translation]]) and before the code is compiled, so the result is one literal with a single `\\0` at the end. The last edge example shows why the order matters.' },
            { t: 'table', head: ['Literal', 'Type', 'Value'], rows: [
              ['`"a" "b"`', 'char[3]', '"ab"'],
              ['`"Hello, " "world"`', 'char[13]', '"Hello, world"'],
              ['`"v" VERSION`', 'char[N]', '"v1.2" if VERSION is "1.2"'],
            ] },
            { t: 'uses', items: [
              { icon: 'FileText', title: 'Long messages', text: 'Help text and SQL queries are split across many source lines without one giant line.' },
              { icon: 'Tags', title: 'Version strings', text: 'Macros join pieces at compile time: `"MyApp v" VERSION " built " __DATE__`.' },
            ] },
            { t: 'example', id: 'escapes-literals/string-concat-5', title: 'Gluing literals', explain: 'The pieces become one string. `sizeof` shows a single terminator (2 letters + 1). The usage text is written over three lines but prints as one block, and the macro is joined into the banner.',
              code: `#include <stdio.h>

#define VERSION "1.2"

int main(void)
{
    printf("sizeof (\\"a\\" \\"b\\") = %zu\\n", sizeof ("a" "b"));

    const char *usage =
        "Usage: tool [options]\\n"
        "  -h  show help\\n"
        "  -v  show version\\n";
    printf("%s", usage);

    printf("MyTool v" VERSION "\\n");
    return 0;
}
`, tryThis: ['Add a -q option line to the usage text.'] },
            { t: 'note', tone: 'warn', title: 'A missing comma', text: 'In `{ "red", "green" "blue" }` the missing comma silently joins two entries into `"greenblue"`, and the array has 2 items instead of 3.' },
            { t: 'example', id: 'escapes-literals/string-concat-7', edge: true, title: 'The missing comma', explain: 'There is no comma between `"green"` and `"blue"`, so they join into `"greenblue"`. The array silently has 3 items instead of 4, and gcc does not warn. Counting with `sizeof` shows the problem.',
              code: `#include <stdio.h>

int main(void)
{
    const char *colors[] = {
        "red",
        "green"
        "blue",
        "yellow",
    };
    size_t n = sizeof colors / sizeof colors[0];

    printf("%zu colors\\n", n);
    for (size_t i = 0; i < n; i++)
        printf("  %s\\n", colors[i]);
    return 0;
}
`, tryThis: ['Add the comma back and count again.'] },
            { t: 'example', id: 'escapes-literals/string-concat-8', edge: true, title: 'Can you build an escape from two pieces?', explain: 'No. Escapes are decoded in each piece **before** the pieces are joined, so `"\\x4" "1"` is the byte 4 followed by the digit `1` (code 49), not `\\x41` = `A`. This is the same rule that makes `"\\x41" "BC"` safe.',
              code: `#include <stdio.h>

int main(void)
{
    const char s[] = "\\x4" "1";
    const char t[] = "\\x41";

    printf("\\"\\\\x4\\" \\"1\\": sizeof %zu, bytes %d %d\\n", sizeof s, s[0], s[1]);
    printf("\\"\\\\x41\\":    sizeof %zu, bytes %d\\n", sizeof t, t[0]);
    return 0;
}
`, tryThis: ['Try "\\\\" "n" and print its length.'] },
          ],
        },
      ],
    },
  ],
};
