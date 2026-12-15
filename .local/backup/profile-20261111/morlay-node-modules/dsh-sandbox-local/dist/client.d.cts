import { Context } from "@deepseek-ai/cordis";
declare const zh: {
  readonly access: "额外可写根与拒绝项";
  readonly accessHint: "一行一条：`rw <路径>` 追加可写根，`r- <路径>` 只读，`-- <路径>` 拒绝；支持环境变量模板与 glob（`rw` 项必须是具体路径）。改完当场生效。";
  readonly ipc: "本地 IPC 端点";
  readonly ipcHint: "一行一条：`all` 隐藏全部命名组（`gpg`、`ssh`、`session-bus`、`docker`、`podman`、`containerd`、`libvirt`），也可写 `socket:<路径>` / `dir:<路径>`；支持环境变量模板。只有 bwrap runner 能生效，其他 runner 会告警。改完当场生效。";
};
type SandboxFieldLocaleKey = keyof typeof zh;
export declare const SANDBOX_NS = "sandbox-local";
export declare const NS = "settings.sandbox-local";
declare module "@deepseek-ai/dsh-client-ui-slots" {
  interface LocaleNamespaceMap {
    "settings.sandbox-local": SandboxFieldLocaleKey;
  }
}
export declare const inject: string[];
export declare function apply(ctx: Context): void;
export {};