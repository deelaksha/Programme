/** Starting programs for the playground. Each compiles without warnings (checked by tests/unit/playground.test.cjs). */
export type Template = { id: string; title: string; code: string; stdin?: string };

export const TEMPLATES: Template[] = [
  { id: 'empty', title: 'Empty program', code: `int main(void)
{
    return 0;
}
` },
  { id: 'hello', title: 'Hello, world', code: `#include <stdio.h>

int main(void)
{
    printf("Hello, world!\\n");
    return 0;
}
` },
  { id: 'variables', title: 'Variables and types', code: `#include <stdio.h>

int main(void)
{
    int age = 21;
    double height = 1.75;
    char initial = 'A';
    printf("age %d, height %.2f m, initial %c\\n", age, height, initial);
    printf("sizes: int %zu, double %zu, char %zu bytes\\n", sizeof age, sizeof height, sizeof initial);
    return 0;
}
` },
  { id: 'operators', title: 'Operators', code: `#include <stdio.h>

int main(void)
{
    int a = 17, b = 5;
    printf("%d + %d = %d\\n", a, b, a + b);
    printf("%d / %d = %d, remainder %d\\n", a, b, a / b, a % b);
    printf("%d / %d as double = %.2f\\n", a, b, (double)a / b);
    printf("a & b = %d, a | b = %d, a ^ b = %d, a << 2 = %d\\n", a & b, a | b, a ^ b, a << 2);
    printf("a > b && b > 0 is %d\\n", a > b && b > 0);
    return 0;
}
` },
  { id: 'conditions', title: 'Conditions', stdin: '73\n', code: `#include <stdio.h>

int main(void)
{
    int score;
    if (scanf("%d", &score) != 1) {
        printf("not a number\\n");
        return 1;
    }
    if (score >= 90)
        printf("grade A\\n");
    else if (score >= 70)
        printf("grade B\\n");
    else if (score >= 50)
        printf("grade C\\n");
    else
        printf("fail\\n");
    return 0;
}
` },
  { id: 'loops', title: 'Loops', code: `#include <stdio.h>

int main(void)
{
    int sum = 0;
    for (int i = 1; i <= 5; i++) {
        sum += i;
        printf("i = %d, sum = %d\\n", i, sum);
    }
    int n = 3;
    while (n > 0) {
        printf("countdown %d\\n", n);
        n--;
    }
    return 0;
}
` },
  { id: 'functions', title: 'Functions', code: `#include <stdio.h>

int square(int x)
{
    return x * x;
}

void greet(const char *name)
{
    printf("Hello, %s!\\n", name);
}

int main(void)
{
    greet("Ada");
    for (int i = 1; i <= 3; i++)
        printf("%d squared is %d\\n", i, square(i));
    return 0;
}
` },
  { id: 'recursion', title: 'Recursion', code: `#include <stdio.h>

unsigned long factorial(unsigned n)
{
    if (n <= 1)
        return 1;
    return n * factorial(n - 1);
}

int main(void)
{
    printf("4! = %lu\\n", factorial(4));
    return 0;
}
` },
  { id: 'arrays', title: 'Arrays', code: `#include <stdio.h>

int main(void)
{
    int marks[5] = { 72, 88, 95, 60, 81 };
    int best = marks[0];
    for (int i = 1; i < 5; i++)
        if (marks[i] > best)
            best = marks[i];
    printf("best mark %d\\n", best);

    int grid[2][3] = { { 1, 2, 3 }, { 4, 5, 6 } };
    for (int r = 0; r < 2; r++) {
        for (int c = 0; c < 3; c++)
            printf("%d ", grid[r][c]);
        printf("\\n");
    }
    return 0;
}
` },
  { id: 'strings', title: 'Strings', stdin: 'Ada Lovelace\n', code: `#include <stdio.h>
#include <string.h>
#include <ctype.h>

int main(void)
{
    char name[64];
    if (fgets(name, sizeof name, stdin) == NULL)
        return 1;
    name[strcspn(name, "\\n")] = '\\0';
    printf("\\"%s\\" has %zu characters\\n", name, strlen(name));
    for (size_t i = 0; name[i] != '\\0'; i++)
        name[i] = (char)toupper((unsigned char)name[i]);
    printf("upper case: %s\\n", name);
    return 0;
}
` },
  { id: 'pointers', title: 'Pointers', code: `#include <stdio.h>

void swap(int *a, int *b)
{
    int t = *a;
    *a = *b;
    *b = t;
}

int main(void)
{
    int x = 3, y = 7;
    int *p = &x;
    *p = 10;
    printf("x = %d, y = %d\\n", x, y);
    swap(&x, &y);
    printf("after swap: x = %d, y = %d\\n", x, y);
    return 0;
}
` },
  { id: 'structures', title: 'Structures', code: `#include <stdio.h>

struct point {
    int x;
    int y;
};

struct rect {
    struct point corner;
    int width, height;
};

int area(const struct rect *r)
{
    return r->width * r->height;
}

int main(void)
{
    struct rect r = { { 2, 3 }, 10, 4 };
    printf("corner (%d, %d), area %d\\n", r.corner.x, r.corner.y, area(&r));
    printf("sizeof(struct rect) = %zu bytes\\n", sizeof r);
    return 0;
}
` },
  { id: 'dynamic-memory', title: 'Dynamic memory', code: `#include <stdio.h>
#include <stdlib.h>

int main(void)
{
    size_t n = 4;
    int *a = malloc(n * sizeof *a);
    if (a == NULL)
        return 1;
    for (size_t i = 0; i < n; i++)
        a[i] = (int)(i * i);

    int *bigger = realloc(a, 2 * n * sizeof *a);
    if (bigger == NULL) {
        free(a);
        return 1;
    }
    a = bigger;
    for (size_t i = n; i < 2 * n; i++)
        a[i] = (int)(i * i);
    for (size_t i = 0; i < 2 * n; i++)
        printf("%d ", a[i]);
    printf("\\n");
    free(a);
    return 0;
}
` },
  { id: 'files', title: 'Files', code: `#include <stdio.h>

int main(void)
{
    FILE *f = fopen("notes.txt", "w");
    if (f == NULL) {
        perror("notes.txt");
        return 1;
    }
    fprintf(f, "first line\\nsecond line\\n");
    fclose(f);

    f = fopen("notes.txt", "r");
    if (f == NULL) {
        perror("notes.txt");
        return 1;
    }
    char line[100];
    int n = 0;
    while (fgets(line, sizeof line, f) != NULL)
        printf("%d: %s", ++n, line);
    fclose(f);
    remove("notes.txt");
    return 0;
}
` },
];

/** The multi-file starting project (main.c, calculator.c, calculator.h). */
export const MULTI_FILE: { name: string; code: string }[] = [
  { name: 'main.c', code: `#include <stdio.h>
#include "calculator.h"

int main(void)
{
    printf("2 + 3 = %d\\n", add(2, 3));
    printf("7 - 10 = %d\\n", subtract(7, 10));
    printf("calls so far: %d\\n", calls());
    return 0;
}
` },
  { name: 'calculator.h', code: `#ifndef CALCULATOR_H
#define CALCULATOR_H

int add(int a, int b);
int subtract(int a, int b);
int calls(void);

#endif
` },
  { name: 'calculator.c', code: `#include "calculator.h"

static int count;   /* private to this file: static gives it internal linkage */

int add(int a, int b)
{
    count++;
    return a + b;
}

int subtract(int a, int b)
{
    count++;
    return a - b;
}

int calls(void)
{
    return count;
}
` },
];
