import type { GdbResult, RunRequest, RunResult, TraceResult } from './types';

export declare const LIMITS: { maxCode: number; maxOut: number; compileMs: number; runMs: number; maxArgs: number };
export declare const GCC_FLAGS: string[];
export declare const SANITIZE_FLAGS: string[];
export declare const TRACE_LIMITS: { maxSteps: number; ms: number };
export declare function runLocal(req: RunRequest): Promise<RunResult>;
export declare function gdbCommandAllowed(cmd: string): boolean;
export declare function gdbLocal(req: RunRequest & { commands: string[] }): Promise<GdbResult>;
export declare function traceLocal(req: RunRequest & { addrs?: boolean }): Promise<TraceResult>;
export declare function parseRequest(body: unknown): { req: RunRequest; error?: undefined; status?: undefined } | { req?: undefined; error: string; status: number };
