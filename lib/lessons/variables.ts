import type { Lesson } from '../lessons';
import { variablesAssessment } from '../assessments/variables';

export const lesson: Lesson = {
    id: 'variables',
    group: 'Data representation',
    title: 'Variables, literals and constants',
    icon: 'Variable',
    color: '#5c940d',
    tagline: 'What really happens when you declare, set, read and change a variable.',
    minutes: 18,
    keyPoints: [
      "A declaration reserves `sizeof(type)` bytes (for a local: typically in the function's stack frame, or only in a register when optimised). The name exists only for the compiler; the machine code uses the address.",
      "An uninitialised local has an indeterminate value (in practice, whatever bytes were left there); reading it is undefined behaviour. Globals and `static` variables start at 0.",
      "Assignment **stores**: the value is converted to the variable's type, then written as bytes.",
      "Using a variable **loads** its bytes into a CPU register. `int y = x;` copies; the two are independent afterwards.",
      "`x = x + 1`, `x += 1` and `x++` are all load → modify → store; gcc compiles them to the same instructions, so none is faster.",
      "A variable lives inside the `{ }` block where it is declared.",
      "Literals have types (`42` int, `3.14` double, `'A'` int); `const`, `enum` and `typedef` have their own keyword pages.",
    ],
    blocks: [
      { t: 'p', text: 'A **variable** is a named piece of memory. Its **type** fixes how many bytes it uses and how their bits are read ([[why-types]]); its **name** lets you refer to it. This lesson follows one variable through its life: declared, initialised, assigned, read and changed, and shows what the compiler and CPU do at each step.' },
      { t: 'code', caption: 'Declare, initialise, assign', code: `int count;            // declaration: reserves memory (value unknown!)
int total = 0;        // declaration + initialisation
total = 15;           // assignment: change the value later
int a = 1, b = 2, c;  // several variables of one type on one line` },

      { t: 'h', slug: 'declaration-reserving-bytes', text: 'Declaration: reserving bytes', id: 'declaration' },
      { t: 'p', text: 'A declaration such as `int count;` tells the compiler two things: a name, and its type. For a variable declared inside a function (a **local** variable) the compiler then reserves `sizeof(int)` bytes for it (4 on x86-64 Linux), typically in the function\'s **stack frame**: a block of memory that each running function gets for its locals and gives back when it returns. (The C standard never mentions a stack; it is how gcc and most compilers implement locals, and with optimisation a local may live only in a register.)' },
      { t: 'visual', name: 'syntaxExplorer', preset: 'declaration' },
      { t: 'p', text: 'The name is a compile-time convenience. While compiling, the compiler keeps a table from each name to a location, for example "`count` is 8 bytes below the frame base". In the generated machine code there is no `count` at all, only that location. Here is what gcc (without optimisation, on x86-64) produces for two locals:' },
      { t: 'code', caption: 'int count = 7;  int copy = count;  compiled by gcc -O0', code: `movl   $7, -8(%rbp)       # count lives at frame base - 8: store 7 there
movl   -8(%rbp), %eax     # load count into the register eax
movl   %eax, -4(%rbp)     # copy lives at frame base - 4: store eax there` },
      { t: 'p', text: 'Reserving stack bytes costs nothing per variable: gcc adds up the sizes of all locals and moves the stack pointer once when the function starts. (Declaring a name without reserving memory, as header files do for functions, is the subject of [[declaration-vs-definition]].)' },
      { t: 'p', text: 'Step through the machine below: watch a declaration reserve bytes, an initialisation store a value into them, and `int y = x` load from one variable and store into another. Change the values and the type to see the bytes change.' },
      { t: 'visual', name: 'intMachine', preset: 'assign' },

      { t: 'h', slug: 'initialisation-and-garbage-values', text: 'Initialisation and garbage values', id: 'initialization' },
      { t: 'p', text: '**Initialising** means giving a variable its first value in the declaration: `int total = 0;`. For a local, this is simply a store into the freshly reserved bytes, done every time the declaration is reached.' },
      { t: 'sub', text: 'Uninitialised locals hold garbage' },
      { t: 'p', text: 'Reserving stack bytes does not clear them. The stack is reused all the time: the bytes your new variable gets were last used by some earlier function call, and they still hold whatever it left there. So `int count;` has an unpredictable value, called **garbage**. Formally its value is *indeterminate*, and using it is undefined behaviour: the compiler may assume it never happens and produce surprising code. gcc `-Wall` warns: *\'count\' is used uninitialized*.' },
      { t: 'sub', text: 'Globals and static variables start at zero' },
      { t: 'p', text: 'Variables declared outside every function, or marked `static` ([[kw:static]]), are not on the stack. They exist for the whole run of the program, and C guarantees they start at **0** if you give no initialiser. On Linux they are placed in a section of the program (`.bss`) that the operating system fills with zero bytes when it loads the program, so this costs nothing at run time.' },
      { t: 'example', id: 'variables-15', edge: true, title: "Which variables start at zero?", explain: "Variables with **static storage** (file scope, or marked `static`) are set to 0 automatically. Ordinary locals are not: without `= 0`, `local` would hold leftover garbage, reading it is undefined behaviour, and gcc `-Wall` warns that it *is used uninitialized*. That is why this program initialises it.",
        code: `#include <stdio.h>

int global_count;                // file scope: always starts at 0

int main(void)
{
    static int calls;            // static: also starts at 0
    int local = 0;               // local: garbage unless you set it

    printf("global_count = %d\\n", global_count);
    printf("calls        = %d\\n", calls);
    printf("local        = %d\\n", local);
    return 0;
}
`, tryThis: ["Remove = 0 from local and read gcc's warning (the value printed may be anything)."] },

      { t: 'h', slug: 'assignment-store', text: 'Assignment: store', id: 'assignment' },
      { t: 'p', text: 'An assignment `x = expression;` happens in three steps:' },
      { t: 'list', items: [
        '**Evaluate** the right-hand side, usually into a CPU register.',
        '**Convert** the result to the type of `x` if it has a different type ([[implicit-conversion]]): a `double` going into an `int` loses its fraction ([[float-to-int]]), an `int` going into a 1-byte type keeps only its low byte ([[narrowing]]).',
        '**Store**: write `sizeof x` bytes to x\'s address, replacing the old bytes completely. The old value is gone.',
      ] },
      { t: 'p', text: 'The `=` is an operator, and an assignment is itself an expression whose value is the value just stored. That is why `a = b = 5;` works: `b = 5` runs first and its value, 5, is then stored in `a`.' },
      { t: 'example', id: 'variables-20', title: 'Assignment converts, then stores', stdin: '3.99 300',
        explain: 'The double 3.99 is converted to int before the store, so `i` gets 3 (the fraction is dropped, not rounded). 300 does not fit in an `unsigned char` (0 to 255), so only its low byte is stored: 300 − 256 = 44.',
        code: `#include <stdio.h>

int main(void)
{
    double d;
    int big;
    if (scanf("%lf %d", &d, &big) != 2)
        return 1;

    int i;
    unsigned char small;
    i = d;                       // double -> int: fraction dropped
    small = big;                 // int -> 1 byte: low 8 bits kept

    printf("i     = %d\\n", i);
    printf("small = %d\\n", small);

    int a, b;
    a = b = i;                   // b = i first, then a = (value of b = i)
    printf("a = %d, b = %d\\n", a, b);
    return 0;
}
`, tryThis: ['Try -3.99 300. Does the conversion round towards zero or downwards?', 'Try 1.5 256 and 1.5 511.'] },

      { t: 'h', slug: 'reading-a-variable-load', text: 'Reading a variable: load', id: 'reading-a-variable' },
      { t: 'p', text: 'Whenever a variable\'s name appears in an expression (other than on the left of `=`), the program **loads** its value: the CPU reads `sizeof x` bytes from x\'s address into a register, and the type decides how those bits are interpreted. Arithmetic then happens in registers, never directly "inside the name".' },
      { t: 'p', text: 'Reading does not change the variable. And `int y = x;` is a load from x followed by a store into y: y receives a **copy** of the bytes. After that the two variables have nothing to do with each other.' },
      { t: 'example', id: 'variables-24', title: 'A copy is independent', stdin: '7',
        explain: '`y = x` copied the value 7. Changing `x` afterwards rewrites only x\'s bytes, so `y` keeps 7 while `x` becomes 70.',
        code: `#include <stdio.h>

int main(void)
{
    int x;
    if (scanf("%d", &x) != 1)
        return 1;

    int y = x;                   // load x, store a copy into y
    x = x * 10;                  // changes x only

    printf("x = %d\\n", x);
    printf("y = %d\\n", y);
    return 0;
}
`, tryThis: ['Swap the two middle lines (change x first, then copy). What does y hold now?'] },

      { t: 'h', slug: 'changing-a-variable-read-modify-write', text: 'Changing a variable: read-modify-write', id: 'read-modify-write' },
      { t: 'p', text: 'To change a variable based on its current value, the program does three things: **load** the old value into a register, **modify** it there (add, multiply…), **store** the result back. C has three ways to write the most common case:' },
      { t: 'table', head: ['Code', 'Means', 'Steps'], rows: [
        ['`x = x + 5;`', 'add 5 to x', 'load x → add 5 → store x'],
        ['`x += 5;`', 'same, shorter (also `-=`, `*=`, `/=`, `%=`)', 'load x → add 5 → store x'],
        ['`x++;` or `++x;`', 'add 1 (`x--` / `--x` subtract 1)', 'load x → add 1 → store x'],
      ] },
      { t: 'p', text: 'On x86-64, gcc often emits a single instruction for this, `addl $5, -8(%rbp)`, but inside the CPU it is still a read of memory, an addition and a write. If the result does not fit the type, an `int` overflows ([[signed-overflow]]) and an unsigned type wraps around ([[unsigned-wraparound]]). Step through it in the machine, with your own values:' },
      { t: 'visual', name: 'intMachine', preset: 'modify' },
      { t: 'example', id: 'variables-30', title: 'Three ways to add', stdin: '10 5',
        explain: 'Starting at 10 with step 5: `x = x + step` gives 15, `x += step` gives 20, `x++` gives 21. Each line loads the current x, changes it, and stores it back.',
        code: `#include <stdio.h>

int main(void)
{
    int x, step;
    if (scanf("%d %d", &x, &step) != 2)
        return 1;

    x = x + step;                // load, add, store
    printf("x = x + step -> %d\\n", x);
    x += step;                   // same steps, shorter to write
    printf("x += step    -> %d\\n", x);
    x++;                         // add 1
    printf("x++          -> %d\\n", x);
    return 0;
}
`, tryThis: ['Change x += step to x *= step.', 'Try a negative step: 10 -3.'] },
      { t: 'example', id: 'variables-31', edge: true, title: 'x++ or ++x?', stdin: '5',
        explain: 'Predict first. Both add 1 to the variable, but the **expression** has a different value. `a++` gives the value *before* the increment (5) and `++b` the value *after* (6). After both lines, `a` and `b` are 6. As a statement on its own, `x++;` and `++x;` are identical.',
        code: `#include <stdio.h>

int main(void)
{
    int start;
    if (scanf("%d", &start) != 1)
        return 1;

    int a = start, b = start;
    int r1 = a++;                // r1 = old a, then a = a + 1
    int r2 = ++b;                // b = b + 1, then r2 = new b

    printf("r1 = %d, a = %d\\n", r1, a);
    printf("r2 = %d, b = %d\\n", r2, b);
    return 0;
}
`, tryThis: ['Change ++ to -- in both lines.'] },

      { t: 'h', slug: 'naming-rules', text: 'Naming rules' },
      { t: 'table', head: ['Rule', 'Valid', 'Invalid'], rows: [
        ['Start with a letter or `_`', '`count`, `_tmp`', '`2count`'],
        ['Only letters, digits and `_`', '`max_value`, `x2`', '`max-value`, `my var`, `price$`'],
        ['Case-sensitive', '`total` and `Total` are different', '–'],
        ['Not a keyword', '`integer`, `returnValue`', '`int`, `return`, `float`'],
      ] },
      { t: 'code', caption: 'All C17 keywords (you cannot use these as names)', code: `auto      break     case      char      const     continue  default
do        double    else      enum      extern    float     for
goto      if        inline    int       long      register  restrict
return    short     signed    sizeof    static    struct    switch
typedef   union     unsigned  void      volatile  while
_Alignas  _Alignof  _Atomic   _Bool     _Complex  _Generic  _Imaginary
_Noreturn _Static_assert      _Thread_local` },
      { t: 'p', text: 'Names starting with `_` and a capital letter, or with two underscores, are reserved for the compiler and library. Avoid them in your own code.' },

      { t: 'h', slug: 'scope-where-a-variable-exists', text: 'Scope: where a variable exists', id: 'scope' },
      { t: 'p', text: 'A variable declared inside `{ }` exists only inside those braces (**block scope**). One declared outside every function exists for the whole file (**file scope**, often called a global). An inner variable with the same name hides the outer one.' },
      { t: 'p', text: 'Scope is a compile-time rule about where a *name* can be used. For locals it matches what happens in memory: the bytes of a block\'s variables belong to the stack frame only while the block runs, and may be reused afterwards.' },
      { t: 'p', text: 'Scope is one of three separate properties of a declaration. The lesson [[lesson:scope-linkage]] covers all four kinds of scope, the four storage durations and linkage, with a lab where you change storage classes and watch which values survive between calls.' },
      { t: 'example', id: 'variables-39', title: 'Block scope and shadowing', explain: 'The inner `x` is a brand-new variable. When its block ends, the outer `x` is visible again.',
        code: `#include <stdio.h>

int global = 100;               // file scope: visible in every function below

int main(void)
{
    int x = 1;                  // block scope: lives inside main
    {
        int x = 2;              // a NEW x that hides the outer one
        printf("inner x = %d\\n", x);
    }
    printf("outer x = %d\\n", x);
    printf("global  = %d\\n", global);
    return 0;
}
`, tryThis: ['Try to print the inner x after its closing brace. Read the error.'] },
      { t: 'example', id: 'variables-40', edge: true, title: "Which total does the loop change?", explain: "The `int total = 0;` inside the loop body is a **new** variable that hides the outer one and is re-created (at 0) on every pass. All the additions go into it and vanish at the closing brace, so the outer `total` stays **0**. Likewise the loop's own `int i` leaves the outer `i` at 100. gcc's `-Wshadow` (not part of `-Wall`) warns about both.",
        code: `#include <stdio.h>

int main(void)
{
    int i = 100;
    for (int i = 0; i < 3; i++)         // a new i, local to the loop
        printf("loop i = %d\\n", i);
    printf("after loop, i = %d\\n", i);

    int total = 0;
    for (int k = 1; k <= 3; k++) {
        int total = 0;                  // shadows the outer total!
        total += k;
    }
    printf("total = %d (expected 6)\\n", total);
    return 0;
}
`, tryThis: ["Delete the word int inside the second loop and run again."] },

      { t: 'h', slug: 'literals-values-written-in-code', text: 'Literals: values written in code' },
      { t: 'p', text: 'A **literal** is a value typed directly into the source. Literals have types too, and a prefix or suffix changes that type. Each kind has its own page:' },
      { t: 'table', head: ['Literal', 'Type', 'Details'], rows: [
        ['`42`', '`int`', '[[esc:decimal-int]]'],
        ['`42u`', '`unsigned int`', '[[esc:unsigned-suffix]]'],
        ['`42L` / `42LL`', '`long` / `long long`', '[[esc:long-suffix]]'],
        ['`0x2A`', '`int` (42)', '[[esc:hex-literal]]'],
        ['`052`', '`int` (42: a leading 0 means octal!)', '[[esc:octal-literal]]'],
        ['`3.14`', '`double`', '[[esc:double-literal]]'],
        ['`3.14f`', '`float`', '[[esc:float-literal]]'],
        ['`3.14L`', '`long double`', '[[esc:long-double-literal]]'],
        ['`1e6`', '`double`', '[[esc:scientific]]'],
        ['`\'A\'`', '`int` (yes, in C)', '[[esc:char-literal]]'],
        ['`"hi"`', '`char[3]`', '[[esc:string-literal]]'],
      ] },
      { t: 'example', id: 'variables-44', title: 'Literal types revealed by sizeof', explain: '`sizeof` ([[sizeof]]) shows the size of each literal\'s type: 4, 8, 4, 8, 16, 4 (a character literal is an int), 3 (h, i and the hidden `\\0`). `010` prints 8 because it is octal.',
        code: `#include <stdio.h>

int main(void)
{
    printf("sizeof 42     = %zu\\n", sizeof 42);
    printf("sizeof 42LL   = %zu\\n", sizeof 42LL);
    printf("sizeof 3.14f  = %zu\\n", sizeof 3.14f);
    printf("sizeof 3.14   = %zu\\n", sizeof 3.14);
    printf("sizeof 3.14L  = %zu\\n", sizeof 3.14L);
    printf("sizeof 'A'    = %zu\\n", sizeof 'A');
    printf("sizeof \\"hi\\"   = %zu\\n", sizeof "hi");
    printf("010 = %d (octal!)\\n", 010);
    return 0;
}
` },

      { t: 'h', slug: 'constants-const-and-define', text: 'Constants: const and #define' },
      { t: 'p', text: 'Use a constant for a value that must not change, such as a tax rate or a limit. `const` ([[kw:const]]) makes a typed variable that the compiler refuses to assign to. `#define` makes a **macro**: the preprocessor replaces the name with its text before compilation, so it has no type and ignores `{ }` scope.' },
      { t: 'example', id: 'variables-47', title: 'const and #define', explain: '`MAX_STUDENTS` is replaced by `40` before compilation. `TAX_RATE` and `year` are real variables that the compiler refuses to let you change.',
        code: `#include <stdio.h>

#define MAX_STUDENTS 40          // macro: plain text replacement
const double TAX_RATE = 0.18;    // typed, read-only variable

int main(void)
{
    const int year = 2026;
    printf("max students: %d\\n", MAX_STUDENTS);
    printf("tax rate    : %.2f\\n", TAX_RATE);
    printf("year        : %d\\n", year);
    // year = 2027;              // remove the // to see the error
    return 0;
}
`, tryThis: ['Uncomment year = 2027; and run. Read the error message.'] },

      { t: 'h', slug: 'enum-and-typedef', text: 'enum and typedef' },
      { t: 'p', text: '`enum` ([[kw:enum]]) gives names to a set of related integer constants, counting up from 0 unless you set a value. `typedef` ([[kw:typedef]]) gives an existing type a second name; it does not create a new type. `size_t` ([[size-t]]) and `uint8_t` are typedefs from the standard headers.' },
      { t: 'example', id: 'variables-50', title: 'Named constants and type names', explain: '`WED` is just the int 2 and `HIGH` is 10 because we set it. `byte` is another name for `unsigned char`, so it is 1 byte.',
        code: `#include <stdio.h>

enum Weekday { MON, TUE, WED, THU, FRI, SAT, SUN };   // 0, 1, 2, ...
enum Level   { LOW = 1, MEDIUM = 5, HIGH = 10 };
typedef unsigned char byte;

int main(void)
{
    enum Weekday today = WED;
    enum Level   l     = HIGH;
    byte         b     = 200;

    printf("WED = %d, SUN = %d\\n", today, SUN);
    printf("HIGH = %d\\n", l);
    printf("b = %d (%zu byte)\\n", b, sizeof(byte));
    return 0;
}
` },

      { t: 'h', slug: 'type-qualifiers', text: 'Type qualifiers' },
      { t: 'p', text: 'A **qualifier** added to a type changes how the variable may be used, not how its bits are stored. Each has its own keyword page.' },
      { t: 'table', head: ['Qualifier', 'Meaning', 'Typical use'], rows: [
        ['[[kw:const|const]]', 'Read-only after initialisation', 'Fixed values, read-only function parameters'],
        ['[[kw:volatile|volatile]]', 'May change outside the program\'s control; always re-read it', 'Hardware registers, signal flags'],
        ['[[kw:restrict|restrict]]', 'Promise: this pointer is the only way to reach that memory', 'Fast library functions like `memcpy`'],
        ['[[kw:atomic|_Atomic]]', 'Read-modify-write happens as one indivisible step', 'Counters shared between threads'],
      ] },

      ...variablesAssessment,

      { t: 'h', slug: 'real-world-use', text: 'Real-world use' },
      { t: 'uses', items: [{"icon": "Settings", "title": "Configuration limits", "text": "Servers define limits like `#define MAX_CLIENTS 1024` or `const int TIMEOUT_MS = 3000` in one place instead of scattering numbers."}, {"icon": "TrafficCone", "title": "State machines", "text": "Traffic lights, vending machines and network connections track their state with an `enum` such as `CONNECTING`, `OPEN`, `CLOSED`."}, {"icon": "ShieldCheck", "title": "Security bugs", "text": "Reading uninitialised stack memory has leaked passwords and keys: the garbage was data left by an earlier function. Initialising every local closes that hole."}, {"icon": "Tags", "title": "Readable APIs", "text": "POSIX uses typedefs like `pid_t` (process id) and `time_t` (timestamp) so the purpose of a value is clear from its type."}] },
      { t: 'example', id: 'variables-56', title: "Traffic-light controller", explain: "An `enum` names the states, `const` arrays hold fixed timings, and `#define` sets how many cycles to run.",
        code: `#include <stdio.h>

#define CYCLES 2

enum Light { RED, GREEN, YELLOW };
const char *const NAMES[]   = { "RED", "GREEN", "YELLOW" };
const int         SECONDS[] = { 30, 25, 5 };      // how long each light stays on

int main(void)
{
    enum Light light = RED;
    int clock = 0;

    for (int step = 0; step < 3 * CYCLES; step++) {
        printf("t=%3d s  %-6s for %2d s\\n", clock, NAMES[light], SECONDS[light]);
        clock += SECONDS[light];
        light = (light + 1) % 3;                  // RED -> GREEN -> YELLOW -> RED
    }
    return 0;
}
`, tryThis: ["Add a fourth state, RED_AMBER, between RED and GREEN (update NAMES, SECONDS and the % 3)."] },
    ],
  };
