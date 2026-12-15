// 按权限预设的追加规则（`sandbox.toml` 的 `presets.<名>.access`）：
//
// - 顶层 `access` 是部署基线，每个预设都吃；`presets.<名>.access` 按 rule key 覆盖基线里的同名条目
//   （`rw` / `r-` / `--` 算同一个 key），没提到的基线条目照旧继承——预设既能放开也能收紧。
// - 有会话的入口（子进程 `confine` 与写面）用这个会话当前预设的合成规则；当前预设读
//   `ctx.permissionPresets.current(session)`；子代理沿 `parentSession` 继承父会话的预设。
// - 读入口拿不到会话：取所有来源的拒绝并集，任一预设声明的 `--` 对所有预设的读取都生效。
//
// `permission-presets` 不是本包的依赖：headless 部署可以没有它。
import { hasMethodOf, propertyOf, serviceNamedOf, stringOf } from "./shape.ts";
import { ruleSourceOf, type RuleSource, type SkippedAccessEntry } from "./rules.ts";

/** One preset's additional entries. */
export interface PresetAccessEntries {
  readonly access?: readonly string[];
  readonly hostPid?: boolean;
}

/** The two config layers this module resolves. */
export interface AccessLayers {
  readonly access: readonly string[] | undefined;
  readonly presets: Readonly<Record<string, PresetAccessEntries>>;
  readonly hostPid?: boolean;
}

interface PermissionPresetServiceLike {
  current(session: unknown): string;
}

interface SessionStoreLike {
  get(id: unknown): unknown;
}

function isPermissionPresetService(value: unknown): value is PermissionPresetServiceLike {
  return hasMethodOf(value, "current");
}

function isSessionStore(value: unknown): value is SessionStoreLike {
  return hasMethodOf(value, "get");
}

function isObject(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

interface SessionLike {
  readonly id: string;
  readonly header: {
    readonly origin?: string;
    readonly parentSession?: string;
  };
}

function isSessionLike(value: unknown): value is SessionLike {
  return stringOf(value, "id") !== undefined && isObject(propertyOf(value, "header"));
}

/** The session's own preset name, or `undefined` when it cannot be read yet. */
function ownPreset(ctx: unknown, session: unknown): string | undefined {
  const presets = serviceNamedOf(ctx, "permissionPresets", isPermissionPresetService);
  if (presets === undefined) return undefined;
  try {
    const current = presets.current(session);
    return typeof current === "string" ? current : undefined;
  } catch {
    // 投影还没注册完（激活期）或会话还没有权限事实：回落部署基线。
    return undefined;
  }
}

/** Guard against a malformed lineage (a cycle would otherwise recurse forever). */
const MAX_LINEAGE_DEPTH = 16;

/**
 * The preset a session should use: a delegated subagent follows its `parentSession` chain so it
 * inherits the delegating session's preset. A fork is not a subagent; a dead parent falls back to
 * the child's own preset.
 */
function currentPreset(
  ctx: unknown,
  session: SessionLike,
  seen: Set<string> = new Set(),
): string | undefined {
  const origin = stringOf(propertyOf(session, "header"), "origin");
  const parentSession = stringOf(propertyOf(session, "header"), "parentSession");
  if (origin !== "subagent" || parentSession === undefined) return ownPreset(ctx, session);
  if (seen.has(session.id) || seen.size >= MAX_LINEAGE_DEPTH) return ownPreset(ctx, session);
  seen.add(session.id);
  const parent = serviceNamedOf(ctx, "sessions", isSessionStore)?.get(parentSession);
  return isSessionLike(parent) ? currentPreset(ctx, parent, seen) : ownPreset(ctx, session);
}

/**
 * The current preset for a session id, resolved through the session store.
 * @param ctx - the plugin context.
 * @param sessionId - the session carried by `SandboxExecutionPolicy.sessionId`.
 * @returns the preset name, or `undefined` for agentless calls and unreadable services.
 */
export function currentPresetOf(ctx: unknown, sessionId: string | undefined): string | undefined {
  if (sessionId === undefined) return undefined;
  const sessions = serviceNamedOf(ctx, "sessions", isSessionStore);
  const session = sessions?.get(sessionId);
  return isSessionLike(session) ? currentPreset(ctx, session) : undefined;
}

/** Identity of one access entry for override purposes. */
function ruleKey(value: string): string {
  const collapsed = value.trim().replace(/\/{2,}/gu, "/").replace(/^\.\//u, "");
  return collapsed.length > 1 ? collapsed.replace(/\/+$/u, "") : collapsed;
}

/** Drop every entry whose rule key is overridden by the preset layer. */
function withoutKeys(source: RuleSource, keys: ReadonlySet<string>): RuleSource {
  if (keys.size === 0) return source;
  const keep = (values: readonly string[]): string[] =>
    values.filter((value) => !keys.has(ruleKey(value)));
  return {
    allowWrite: keep(source.allowWrite),
    readOnly: keep(source.readOnly),
    deny: keep(source.deny),
    devices: keep(source.devices),
  };
}

function unique(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    if (seen.has(value)) continue;
    seen.add(value);
    result.push(value);
  }
  return result;
}

/** Resolves the configured layers into rule sources. */
export class AccessCatalog {
  constructor(
    private readonly layers: () => AccessLayers,
    private readonly env: NodeJS.ProcessEnv = process.env,
    private readonly onSkip?: (skipped: SkippedAccessEntry) => void,
  ) {}

  /** The deployment baseline every preset eats. */
  baseline(): RuleSource {
    return ruleSourceOf(this.layers().access, this.env, this.onSkip);
  }

  /**
   * The effective rules for one preset: the baseline minus every entry the preset re-declares
   * (same rule key, any kind), plus the preset's own entries.
   * @param preset - the current preset name; `undefined` / unknown names eat the baseline alone.
   * @returns the merged rule source.
   */
  sourceFor(preset: string | undefined): RuleSource {
    const layers = this.layers();
    const entry =
      preset !== undefined && Object.hasOwn(layers.presets, preset)
        ? layers.presets[preset]
        : undefined;
    const baseline = ruleSourceOf(layers.access, this.env, this.onSkip);
    const extra = ruleSourceOf(entry?.access, this.env, this.onSkip);
    const overridden = new Set(
      [...extra.allowWrite, ...extra.readOnly, ...extra.deny, ...extra.devices].map(ruleKey),
    );
    const kept = withoutKeys(baseline, overridden);
    return {
      allowWrite: unique([...kept.allowWrite, ...extra.allowWrite]),
      readOnly: unique([...kept.readOnly, ...extra.readOnly]),
      deny: unique([...kept.deny, ...extra.deny]),
      devices: unique([...kept.devices, ...extra.devices]),
    };
  }

  /** Baseline plus each configured preset's effective source. */
  sources(): readonly RuleSource[] {
    const layers = this.layers();
    return [
      ruleSourceOf(layers.access, this.env, this.onSkip),
      ...Object.keys(layers.presets).map((preset) => this.sourceFor(preset)),
    ];
  }

  /** The read entry's fail-closed deny set: baseline plus every preset's additional `--` entries. */
  readSource(): RuleSource {
    const layers = this.layers();
    const baseline = ruleSourceOf(layers.access, this.env, this.onSkip);
    const extras = Object.values(layers.presets).flatMap(
      (entry) => ruleSourceOf(entry.access, this.env, this.onSkip).deny,
    );
    return {
      allowWrite: [],
      readOnly: [],
      deny: unique([...baseline.deny, ...extras]),
      devices: [],
    };
  }

  /** The preset's `hostPid` override, falling back to the deployment default (default: private). */
  hostPidFor(preset: string | undefined): boolean {
    const layers = this.layers();
    const entry =
      preset !== undefined && Object.hasOwn(layers.presets, preset)
        ? layers.presets[preset]
        : undefined;
    return entry?.hostPid ?? layers.hostPid ?? false;
  }
}
