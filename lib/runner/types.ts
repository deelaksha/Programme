/** One response shape for every runner (local gcc, Compiler Explorer, self-hosted Docker). */
export type RunnerName = 'local' | 'godbolt' | 'remote';

export type RunRequest = {
  code: string; stdin: string; args: string[];
  /** a multi-file program: every .c file is compiled and linked (code is then ignored) */
  files?: { name: string; code: string }[];
  /** compile with AddressSanitizer and UndefinedBehaviorSanitizer */
  sanitize?: boolean;
  /** files placed in the program's working directory before it runs (the file workspace) */
  dataFiles?: { name: string; content: string }[];
  /** gdb commands, for a debugging session */
  commands?: string[];
  /** batch mode: compile once, run once per input (exercise test cases) */
  inputs?: { stdin: string; args: string[] }[];
};

/** A file in the working directory after the run. */
export type OutFile = { name: string; size: number; kind: 'created' | 'changed' | 'unchanged' | 'removed' | 'directory'; content?: string; hex?: string; truncated?: boolean };

/** One step of a multi-file build: a file compiled to an object file, or the link. */
export type BuildStep = { stage: 'compile' | 'link'; file: string; cmd: string; ok: boolean; output: string };

export type RunResult =
  | { stage: 'compile'; ok: false; diagnostics: string; ms: number; runner: RunnerName; steps?: BuildStep[] }
  | {
      stage: 'run'; ok: true; runner: RunnerName;
      warnings: string; stdout: string; stderr: string;
      /** Process exit status; 128 + N when killed by signal N. */
      exitCode: number | null;
      /** e.g. 'SIGFPE' when the program was killed by a signal (not set for timeouts). */
      signal: string | null;
      timedOut: boolean; truncated: boolean; ms: number;
      outFiles?: OutFile[];
      steps?: BuildStep[];
    }
  | {
      stage: 'error'; message: string; runner?: RunnerName;
      /** the runner itself failed (unreachable, busy, no compiler): says nothing about the learner's code */
      infra?: boolean;
      /** the learner pressed Stop */
      cancelled?: boolean;
    };

/** Events streamed by POST /api/batch, one JSON object per line. */
export type BatchEvent =
  | { type: 'compiled'; warnings: string }
  | { type: 'result'; index: number; result: RunResult }
  /** the final event: the compile error or runner error if the batch did not run to the end */
  | { type: 'done'; result?: RunResult };

/** What the editor shows before a run: who executes the code. */
export type RunnerInfo = { runner: RunnerName; label: string; thirdParty: boolean; url?: string;
  /** what this runner can do besides compile-and-run (for 'remote', as the runner itself reported it) */
  can: { trace: boolean; files: boolean; sanitize: boolean; gdb: boolean; workspace: boolean };
  /** batch: one compile for all test cases (otherwise one compile per test, done by the server) */
  batch: boolean;
  /** false when the configured runner did not answer its capability check */
  reachable: boolean;
  /** why a capability is missing, for the learner */
  note?: string };

/** A gdb session transcript. */
export type GdbResult = { stage: 'gdb'; transcript: string; warnings: string } | { stage: 'compile'; ok: false; diagnostics: string; ms: number; runner: RunnerName } | { stage: 'error'; message: string };

/** A live gdb recording of the learner's own program (same shape as the recorded traces in public/traces). */
export type TraceResult =
  | { stage: 'trace'; trace: { steps: unknown[]; truncated: boolean; out: string; status: number | null; env?: string; warnings?: string } }
  | { stage: 'compile'; ok: false; diagnostics: string; ms: number; runner: RunnerName }
  | { stage: 'error'; message: string };
