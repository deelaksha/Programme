import type { Block, Lesson } from '../lessons';
import { stringPages } from './build-your-own/strings';
import { memoryPages } from './build-your-own/memory';
import { numberPages } from './build-your-own/numbers';

const intro: Block[] = [
  { t: 'p', text: 'The standard library is not magic. `strlen`, `strcpy`, `memmove` and `atoi` are ordinary C functions built from loops, pointers and bytes, the same tools you already know. Writing them yourself is one of the best ways to understand **pointer movement**, **the `\'\\0\'` terminator**, **buffer sizes** and **edge cases**, and it is a classic exercise in interviews and embedded work, where you sometimes have no library at all.' },
  { t: 'p', text: 'Every page follows the same plan:' },
  { t: 'list', items: [
    '**Problem**: what the function must do, and what the caller promises.',
    '**Algorithm**: the idea in a few steps, before any code.',
    '**Initial memory state**: the bytes before the call.',
    '**Implementation**: an editable, runnable program. The functions have their own names (`my_strlen`, `str_copy`, `mem_move`…): a program must not define its own `strlen`, because names of the standard library are reserved ([[reserved-identifiers]]).',
    '**Step by step**: the build-it-yourself lab runs the same code one line at a time. Change the strings, the destination size and `n`, and watch every pointer move, every byte change and every variable update. An access past the end of an array is not simulated: the lab stops and explains why.',
    '**Final result**, **edge cases** (empty strings, `n == 0`, overlap, `INT_MIN`, "not found") and a **comparison with the standard function** (what the real one does that this one does not).',
    '**Exercise**: a related function to write yourself. It is checked by compiling your program with gcc and also by calling **your function directly** with test inputs, so printing the right text is not enough.',
  ] },
  { t: 'note', tone: 'tip', title: 'Before you start', text: 'These pages use [[c-string|C strings]], [[pointer-arithmetic]], [[pointer-params]] and [[size-t]]. The library functions themselves are documented on their reference cards, for example [[fn:strlen]] and [[fn:memcpy-memmove]].' },
  { t: 'visual', name: 'implLab', preset: 'strlen' },
];

const realWorld: Block[] = [
  { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
  { t: 'p', text: 'In everyday programs you should call the standard functions: they are tested, and they are usually much faster than a byte loop (glibc\'s `strlen` and `memcpy` read 8, 16 or 32 bytes at a time with special CPU instructions). Writing your own still matters in several places:' },
  { t: 'uses', items: [
    { icon: 'Cpu', title: 'Freestanding code', text: 'Boot loaders, firmware and small microcontrollers often run without a C library ([[hosted-freestanding]]). The first thing such a project writes is its own `memset`, `memcpy` and integer printing.' },
    { icon: 'Bug', title: 'Reading bugs', text: 'Knowing that `strcpy` copies until `\'\\0\'` and never checks the size is what lets you spot an overflow in a code review.' },
    { icon: 'Wrench', title: 'Variants the library lacks', text: 'Case-insensitive comparison, counting occurrences, a bounded append that reports truncation, conversion to any base: all are small changes to the functions on these pages.' },
    { icon: 'GraduationCap', title: 'Interviews', text: '"Write strcpy", "write atoi", "write memmove" and "write binary search" are among the most common C interview questions. The edge cases listed on each page are what interviewers look for.' },
  ] },
];

export const lesson: Lesson = {
  id: 'build-your-own',
  group: 'Practice',
  title: 'Practice: build the standard functions yourself',
  icon: 'PencilRuler',
  color: '#1864ab',
  tagline: 'Write strlen, strcpy, strcmp, strstr, memcpy, memmove, memset, atoi, integer printing, binary search and character tests yourself, and watch every pointer move.',
  minutes: 180,
  keyPoints: [
    'A string function walks with a pointer or an index until it reaches `\'\\0\'`; a memory function walks exactly `n` bytes and ignores `\'\\0\'`.',
    'Copying a string means copying the terminator too. `strcpy` and `strcat` are never told the size of the destination: the caller must check it.',
    '`strncpy` writes exactly `n` bytes and leaves the destination without a terminator when the source is too long.',
    'When source and destination overlap, copy backwards if the destination is after the source: that is what `memmove` does, and why `memcpy` must not be used there.',
    'Compare bytes as `unsigned char`; only the sign of a comparison result is meaningful.',
    'Converting numbers: build `atoi` with an overflow check, and print an `int` through an `unsigned` magnitude so that `INT_MIN` works.',
    'Binary search halves a window `[lo, hi)` and needs sorted input; `lo + (hi - lo) / 2` avoids overflow.',
    'Name your versions differently from the standard ones: library names are reserved.',
  ],
  blocks: [...intro, ...stringPages, ...memoryPages, ...numberPages, ...realWorld],
};
