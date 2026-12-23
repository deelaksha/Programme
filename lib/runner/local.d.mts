import type { RunRequest, RunResult } from './types';

export declare const LIMITS: { maxCode: number; maxOut: number; compileMs: number; runMs: number; maxArgs: number };
export declare const GCC_FLAGS: string[];
export declare function runLocal(req: RunRequest): Promise<RunResult>;
export declare function parseRequest(body: unknown): { req: RunRequest; error?: undefined; status?: undefined } | { req?: undefined; error: string; status: number };
