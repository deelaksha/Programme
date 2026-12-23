/*
 * nonet: runs a command with no network access.
 *   nonet <command> [args...]
 * Sets no_new_privs and installs a seccomp filter that makes socket() fail with EACCES for every
 * address family except AF_UNIX, then execs the command. The filter is inherited by every child,
 * so a learner's program (or the program gdb starts) cannot open a network connection.
 * Unknown architectures are refused rather than run unfiltered.
 * Built by runner/Dockerfile:  gcc -O2 -static -o /usr/local/bin/nonet runner/nonet.c
 */
#include <errno.h>
#include <linux/audit.h>
#include <linux/filter.h>
#include <linux/seccomp.h>
#include <stddef.h>
#include <stdio.h>
#include <sys/prctl.h>
#include <sys/socket.h>
#include <sys/syscall.h>
#include <unistd.h>

#if defined(__x86_64__)
#define ARCH AUDIT_ARCH_X86_64
#elif defined(__aarch64__)
#define ARCH AUDIT_ARCH_AARCH64
#else
#error "nonet: unsupported architecture"
#endif

int main(int argc, char **argv)
{
    if (argc < 2) {
        fputs("usage: nonet command [args...]\n", stderr);
        return 2;
    }
    /* Relative jumps: (jt, jf) count instructions to skip after the jump. */
    struct sock_filter filter[] = {
        BPF_STMT(BPF_LD | BPF_W | BPF_ABS, offsetof(struct seccomp_data, arch)),
        BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, ARCH, 1, 0),                 /* right architecture?  */
        BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_KILL_PROCESS),
        BPF_STMT(BPF_LD | BPF_W | BPF_ABS, offsetof(struct seccomp_data, nr)),
#if defined(__x86_64__)
        BPF_JUMP(BPF_JMP | BPF_JGE | BPF_K, 0x40000000, 0, 1),           /* x32 ABI bypass?      */
        BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_KILL_PROCESS),
#endif
        BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, __NR_socket, 2, 0),          /* socket → check domain */
        BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, __NR_socketpair, 1, 0),      /* socketpair → same     */
        BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_ALLOW),                     /* anything else         */
        BPF_STMT(BPF_LD | BPF_W | BPF_ABS, offsetof(struct seccomp_data, args[0])),
        BPF_JUMP(BPF_JMP | BPF_JEQ | BPF_K, AF_UNIX, 0, 1),
        BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_ALLOW),                     /* AF_UNIX               */
        BPF_STMT(BPF_RET | BPF_K, SECCOMP_RET_ERRNO | (EACCES & SECCOMP_RET_DATA)),
    };
    struct sock_fprog prog = { .len = sizeof filter / sizeof filter[0], .filter = filter };
    if (prctl(PR_SET_NO_NEW_PRIVS, 1, 0, 0, 0) != 0) { perror("nonet: no_new_privs"); return 126; }
    if (syscall(SYS_seccomp, SECCOMP_SET_MODE_FILTER, 0, &prog) != 0) { perror("nonet: seccomp"); return 126; }
    execvp(argv[1], argv + 1);
    perror("nonet: exec");
    return 127;
}
