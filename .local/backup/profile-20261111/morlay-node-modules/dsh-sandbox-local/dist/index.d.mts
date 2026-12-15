import { Context } from "@deepseek-ai/cordis";
import { Volatile } from "@deepseek-ai/cosmokit";
import z from "@deepseek-ai/schemastery";
import { Config as Config$1 } from "@deepseek-ai/dsh-fs-local";
import { Config as Config$2 } from "@deepseek-ai/dsh-sandbox-local";
export interface Config extends Config$2, Config$1 {
  access?: string | string[];
  ipc?: string | string[];
}
interface ResolvedConfig extends Omit<Config, "access" | "ipc" | "runnerCommand" | "runnerFailureSignatures" | "probeTimeoutMs" | "cwd" | "diffBasisMaxBytes"> {
  readonly access: Volatile<string | string[]>;
  readonly ipc: Volatile<string | string[]>;
  readonly runnerCommand: Volatile<readonly string[]>;
  readonly runnerFailureSignatures: Volatile<readonly string[]>;
  readonly probeTimeoutMs: Volatile<number>;
  readonly cwd: Volatile<string>;
  readonly diffBasisMaxBytes: Volatile<number>;
}
export declare const Config: z<Config, ResolvedConfig>;
export declare const name = "sandbox-local";
export declare const inject: string[];
export declare function apply(ctx: Context, config: ResolvedConfig): void;
export type { ResolvedConfig };