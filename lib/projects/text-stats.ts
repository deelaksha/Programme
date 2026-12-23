import type { Block } from '../lessons';

/* Guided project 6: text statistics. Same layout as calculator.ts. */

const SOLUTION = `#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAXWORD 64      /* longest stored word: 63 characters + '\\0' */
#define MAXUNIQUE 1000  /* most different words counted */

struct word_count {
    char word[MAXWORD];
    int count;
};

static struct word_count table[MAXUNIQUE];
static int nunique = 0;
static int table_full = 0;

/* Adds one occurrence of word (already in lower case) to the table. */
static void count_word(const char *word)
{
    for (int i = 0; i < nunique; i++) {
        if (strcmp(table[i].word, word) == 0) {
            table[i].count++;
            return;
        }
    }
    if (nunique == MAXUNIQUE) {
        table_full = 1;
        return;
    }
    strcpy(table[nunique].word, word);
    table[nunique].count = 1;
    nunique++;
}

/* qsort order: higher count first; equal counts in alphabetical order. */
static int by_count(const void *pa, const void *pb)
{
    const struct word_count *a = pa;
    const struct word_count *b = pb;
    if (a->count != b->count)
        return a->count < b->count ? 1 : -1;
    return strcmp(a->word, b->word);
}

int main(void)
{
    long lines = 0, words = 0, chars = 0, letters = 0, digits = 0, sentences = 0;
    long word_chars = 0;            /* total length of all words */
    int words_in_sentence = 0;      /* words since the last . ! or ? */
    char word[MAXWORD];             /* the word being read, in lower case */
    char shown[MAXWORD];            /* the same word as it appears in the text */
    char longest[MAXWORD] = "";
    long longest_len = 0;
    long len = 0;                   /* length of the current word; 0 = not in a word */
    int last = '\\n';
    int c;

    do {
        c = getchar();
        if (c != EOF) {
            chars++;
            last = c;
            if (c == '\\n')
                lines++;
        }
        if (c != EOF && isalnum((unsigned char)c)) {
            if (isalpha((unsigned char)c))
                letters++;
            else
                digits++;
            if (len < MAXWORD - 1) {
                word[len] = (char)tolower((unsigned char)c);
                shown[len] = (char)c;
            }
            len++;
            continue;
        }
        if (len > 0) {              /* a word has just ended */
            long stored = len < MAXWORD - 1 ? len : MAXWORD - 1;
            word[stored] = '\\0';
            shown[stored] = '\\0';
            words++;
            words_in_sentence++;
            word_chars += len;
            if (len > longest_len) {
                longest_len = len;
                strcpy(longest, shown);
            }
            count_word(word);
            len = 0;
        }
        if ((c == '.' || c == '!' || c == '?') && words_in_sentence > 0) {
            sentences++;
            words_in_sentence = 0;
        }
    } while (c != EOF);

    if (chars > 0 && last != '\\n')
        lines++;                    /* last line without a newline */
    if (words_in_sentence > 0)
        sentences++;                /* text after the last . ! or ? */

    printf("lines: %ld\\n", lines);
    printf("words: %ld\\n", words);
    printf("characters: %ld\\n", chars);
    printf("letters: %ld\\n", letters);
    printf("digits: %ld\\n", digits);
    printf("sentences: %ld\\n", sentences);
    if (words == 0) {
        printf("longest word: (none)\\n");
        printf("average word length: 0.00\\n");
        printf("top words: (none)\\n");
        return 0;
    }
    printf("longest word: %s (%ld characters)\\n", longest, longest_len);
    printf("average word length: %.2f\\n", (double)word_chars / (double)words);

    qsort(table, (size_t)nunique, sizeof table[0], by_count);
    printf("top words:\\n");
    for (int i = 0; i < nunique && i < 5; i++)
        printf("  %d. %s %d\\n", i + 1, table[i].word, table[i].count);
    if (table_full)
        printf("note: more than %d different words; later new words were not counted\\n", MAXUNIQUE);
    return 0;
}`;

export const textStats: Block[] = [
  { t: 'h', slug: 'text-stats', text: 'Project 6: Text statistics analyser', id: 'project-text-stats' },
  { t: 'p', text: '**Problem statement.** Write a program that reads any text from standard input and reports what it contains: the number of lines, words, characters, letters, digits and sentences, the longest word, the average word length and the five most frequent words. Word frequencies ignore case, so `The` and `the` are the same word, and words with the same count are listed in alphabetical order.' },
  { t: 'sub', text: 'Requirements' },
  { t: 'list', items: [
    'Read the input one character at a time with `getchar` until `EOF`; the text may be of any length.',
    'A **word** is a run of letters and digits (`isalnum`). Everything else (spaces, punctuation, apostrophes) separates words, so `don\'t` is the two words `don` and `t`.',
    '**Lines** are counted at each `\\n`; a last line without a newline also counts. **Characters** are all bytes read, newlines included.',
    'A **sentence** ends at `.`, `!` or `?` if at least one word came since the previous end, so `...` or `?!` ends only one sentence. Words after the last terminator count as one more sentence.',
    'Print the **longest word** as it appears in the text (the first one if several have the same length) with its length, and the **average word length** with two decimals.',
    'Print the **top 5 words** in lower case with their counts: highest count first, ties in alphabetical order. Store at most 1000 different words of up to 63 characters each; if there are more, print `note: more than 1000 different words; later new words were not counted` after the top words.',
    'For empty input (or input without words), print zeros and `(none)` instead of dividing by zero.',
  ] },
  { t: 'sub', text: 'Concepts you need' },
  { t: 'list', items: [
    'Reading characters until the end of input: [[char-io]] and [[eof]].',
    'Classifying characters with `isalpha`, `isdigit`, `isalnum` and `tolower`, and why the argument is cast to `unsigned char`: [[fn:ctype-tests]], [[fn:toupper-tolower]].',
    'Building strings character by character and terminating them with `\'\\0\'`: [[c-string]], [[text-processing]].',
    'An array of structs as a small table: [[struct-arrays]].',
    'Sorting with `qsort` and a comparison function, comparing words with `strcmp`: [[fn:qsort]], [[string-compare]].',
  ] },
  { t: 'sub', text: 'Input and expected output' },
  { t: 'table', head: ['Input', 'Output (part)'], rows: [
    ['`The cat sat. The dog sat!`', '`words: 6`, `sentences: 2`, top words `sat 2`, `the 2` (a tie, so alphabetical), then `cat 1`, `dog 1`'],
    ['`Wait... what?!`', '`sentences: 2`: each run of terminators ends one sentence'],
    ['`Room 101`', '`letters: 4`, `digits: 3`, `words: 2`'],
    ['two lines, the second without `\\n`', '`lines: 2`'],
    ['empty input', 'all counts `0`, `longest word: (none)`, `average word length: 0.00`, `top words: (none)`'],
  ] },
  { t: 'p', text: 'The exact output for every test input below is recorded by compiling and running the reference solution with gcc.' },
  { t: 'sub', text: 'Step by step' },
  { t: 'list', items: [
    '**Read characters.** Use a `do ... while (c != EOF)` loop around `c = getchar()`. Running the loop body once more with `c == EOF` lets the same code finish a word that ends at the very end of the input.',
    '**Count the simple things.** Every character that is not `EOF` increases `chars`; `\\n` increases `lines`. Remember the last character, so that you can count a final line without a newline after the loop.',
    '**Collect words.** While `isalnum((unsigned char)c)` is true, count the letter or digit, store `tolower(c)` in `word` (and the original character in a second buffer, for printing the longest word) and increase `len`. Store at most 63 characters, but keep counting `len`, so that a very long word still has its true length.',
    '**Finish a word.** When a non-word character arrives and `len > 0`, terminate both buffers with `\'\\0\'`, add `len` to the total, compare it with the longest so far (use `>` so the first one wins a tie) and pass the lower-case word to `count_word`.',
    '**Count words in a table.** `count_word` searches the array of `struct word_count` with `strcmp`; it increases the count of a known word or appends a new one if there is room.',
    '**Sentences.** At `.`, `!` or `?`, count a sentence only if `words_in_sentence > 0`, then reset it. After the loop, a non-zero `words_in_sentence` is an unterminated last sentence.',
    '**Sort and print.** `qsort` with a comparison that returns a negative number when `a` must come first: a higher count first, otherwise `strcmp(a->word, b->word)`. Print the first five entries.',
  ] },
  { t: 'code', caption: 'The comparison function: count first, then alphabetical', code: `static int by_count(const void *pa, const void *pb)
{
    const struct word_count *a = pa;
    const struct word_count *b = pb;
    if (a->count != b->count)
        return a->count < b->count ? 1 : -1;   /* higher count first */
    return strcmp(a->word, b->word);           /* tie: alphabetical */
}` },
  { t: 'exercise', id: 'project-text-stats-ex', solutionStdin: 'The cat sat on the mat. The dog sat too!\nIs it 2024? Yes, it is.\n', kind: 'complete', level: 'medium', title: 'Build the text analyser',
    task: 'Complete `count_word`, `by_count` and the character loop in `main`, then print the longest word and the average word length, so that every test passes. The tests cover ordinary text, ties and mixed case, punctuation and numbers, and empty input.',
    starter: `#include <ctype.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#define MAXWORD 64      /* longest stored word: 63 characters + '\\0' */
#define MAXUNIQUE 1000  /* most different words counted */

struct word_count {
    char word[MAXWORD];
    int count;
};

static struct word_count table[MAXUNIQUE];
static int nunique = 0;

/* Adds one occurrence of word (already in lower case) to the table. */
static void count_word(const char *word)
{
    /* TODO: if word is in the table, increase its count;
       otherwise add it with count 1 (if there is room) */
    (void)word;
}

/* qsort order: higher count first; equal counts in alphabetical order. */
static int by_count(const void *pa, const void *pb)
{
    const struct word_count *a = pa;
    const struct word_count *b = pb;
    /* TODO: compare the counts, then the words */
    (void)a; (void)b;
    return 0;
}

int main(void)
{
    long lines = 0, words = 0, chars = 0, letters = 0, digits = 0, sentences = 0;
    long word_chars = 0;
    char word[MAXWORD];
    long len = 0;                   /* length of the current word; 0 = not in a word */
    int c;

    do {
        c = getchar();
        if (c != EOF)
            chars++;
        /* TODO: count lines; for a letter or digit: count it, store it in word
           (in lower case, at most MAXWORD - 1 characters), increase len and continue */
        if (len > 0) {              /* a word has just ended */
            /* TODO: terminate word, count the word, update the longest word */
            count_word(word);
            len = 0;
        }
        /* TODO: count a sentence at . ! or ? if a word came after the previous one */
    } while (c != EOF);

    printf("lines: %ld\\n", lines);
    printf("words: %ld\\n", words);
    printf("characters: %ld\\n", chars);
    printf("letters: %ld\\n", letters);
    printf("digits: %ld\\n", digits);
    printf("sentences: %ld\\n", sentences);
    /* TODO: longest word, average word length (careful when there are no words) */
    (void)word_chars;

    qsort(table, (size_t)nunique, sizeof table[0], by_count);
    printf("top words:\\n");
    for (int i = 0; i < nunique && i < 5; i++)
        printf("  %d. %s %d\\n", i + 1, table[i].word, table[i].count);
    return 0;
}`,
    solution: SOLUTION,
    tests: [
      { label: 'ordinary text', stdin: 'The quick brown fox jumps over the lazy dog.\nThe dog sleeps. The fox runs away!\n' },
      { label: 'ties are alphabetical, case is ignored', stdin: 'Beta alpha GAMMA beta Alpha gamma delta\n' },
      { label: 'punctuation, numbers, no final newline', stdin: 'Wait... what?! Room 101 is free.\nDon\'t stop' },
      { label: 'empty input', stdin: '' },
      { label: 'counts characters and lines', stdin: '\n\n  \n\t\n' },
      { label: 'counts a last line without a newline', stdin: 'one\ntwo' },
      { label: 'splits words at anything but letters and digits', stdin: 'Room 101, don\'t-stop x2_y3\n' },
      { label: 'keeps the true length of a very long word', stdin: 'a'.repeat(70) + ' b\n' },
      { label: 'longest word and average length', stdin: 'cat bird fish dog\n' },
      { label: 'counts words without regard to case', stdin: 'Go go GO gO stop\n' },
      { label: 'counts sentences', stdin: 'Hi!!! ... Why?! ok. And then\n' },
      { label: 'top five words, ties alphabetical', stdin: 'f e d c b a a b\n' },
      { label: 'stops counting new words after 1000', stdin: Array.from({ length: 1001 }, (_, i) => 'w' + i).join(' ') + ' w5 w5 w1000\n' },
      { label: 'text without words', stdin: '... ?! --\n' },
    ],
    milestones: [
      { title: 'Counts characters and lines', tests: [4] },
      { title: 'Counts a last line without a newline', tests: [5] },
      { title: 'Splits words, counts letters and digits', tests: [6] },
      { title: 'Stores long words safely', tests: [7] },
      { title: 'Finds the longest word and the average length', tests: [8] },
      { title: 'Counts words without regard to case', tests: [9] },
      { title: 'Counts sentences', tests: [10] },
      { title: 'Lists the top five words', tests: [11] },
      { title: 'Stops at 1000 different words', tests: [12] },
      { title: 'Handles text without words', tests: [13] },
      { title: 'Everything together: the full scenarios', tests: [0, 1, 2, 3] },
    ],
    hints: ['Always pass `(unsigned char)c` to the `<ctype.h>` functions: a negative `char` value is undefined behaviour for them.', 'Check `words == 0` before computing the average.'] },
  { t: 'sub', text: 'Error scenarios' },
  { t: 'table', head: ['Situation', 'What the program does', 'Why'], rows: [
    ['`don\'t`', 'counts two words, `don` and `t`', 'an apostrophe is not `isalnum`; treating it as part of a word is one of the improvements below'],
    ['`Pi is 3.14 today.`', 'reports 2 sentences and the words `3` and `14`', 'the decimal point looks exactly like a full stop to this simple rule'],
    ['`café` in UTF-8', 'the word is `caf`; `é` counts as 2 characters but not as a letter', 'in the default "C" locale, the two bytes of `é` are not letters, and `chars` counts bytes, not visible characters'],
    ['a word of 70 letters', 'the longest word is reported with 70 characters but printed as its first 63', 'the buffer holds 63 characters; `len` keeps counting beyond it, so nothing overflows'],
    ['more than 1000 different words', 'prints a note after the top words; later new words are left out of the frequencies', 'the table has a fixed size; all words are still counted in `words` and the average'],
    ['empty input', 'prints zeros and `(none)`', 'the average is computed only when `words > 0`, so there is no division by zero ([[division-by-zero]])'],
  ] },
  { t: 'sub', text: 'Suggested improvements' },
  { t: 'list', items: [
    'Keep apostrophes and hyphens inside words (`don\'t`, `well-known`) when a letter follows them.',
    'Replace the linear search in `count_word` with a hash table, so that large texts stay fast.',
    'Grow the word table with `realloc` instead of stopping at 1000 words ([[calloc-realloc]]).',
    'Take a number on the command line for how many top words to print ([[command-line-args]]).',
    'Read file names as arguments and print the statistics per file and in total, like `wc`.',
  ] },
  { t: 'sub', text: 'Complete working solution' },
  { t: 'p', text: 'The exercise above holds the one reference solution. **Show a solution** reveals it, runs it in a separate editor with a sample input, or loads it into your own editor (your code is kept and can be restored). Seeing or running the solution does not complete the project: your own program passing every test does.' },
];
