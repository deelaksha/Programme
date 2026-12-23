/** One response shape for every runner (local gcc, Compiler Explorer, self-hosted Docker). */
export type RunnerName = 'local' | 'godbolt' | 'remote';

export type RunRequest = { code: string; stdin: string; args: string[] };

export type RunResult =
  | { stage: 'compile'; ok: false; diagnostics: string; ms: number; runner: RunnerName }
  | {
      stage: 'run'; ok: true; runner: RunnerName;
      warnings: string; stdout: string; stderr: string;
      /** Process exit status; 128 + N when killed by signal N. */
      exitCode: number | null;
      /** e.g. 'SIGFPE' when the program was killed by a signal (not set for timeouts). */
      signal: string | null;
      timedOut: boolean; truncated: boolean; ms: number;
    }
  | { stage: 'error'; message: string; runner?: RunnerName };

/** What the editor shows before a run: who executes the code. */
export type RunnerInfo = { runner: RunnerName; label: string; thirdParty: boolean; url?: string };
