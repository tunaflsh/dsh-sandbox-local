Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
// \0rolldown/runtime.js
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
	if (from && typeof from === "object" || typeof from === "function") for (var keys = __getOwnPropNames(from), i = 0, n = keys.length, key; i < n; i++) {
		key = keys[i];
		if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
			get: ((k) => from[k]).bind(null, key),
			enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
		});
	}
	return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
	value: mod,
	enumerable: true
}) : target, mod));
let _deepseek_ai_dsh_fs = require("@deepseek-ai/dsh-fs");
let _deepseek_ai_dsh_fs_local = require("@deepseek-ai/dsh-fs-local");
let _deepseek_ai_schemastery = require("@deepseek-ai/schemastery");
_deepseek_ai_schemastery = __toESM(_deepseek_ai_schemastery, 1);
let node_fs_promises = require("node:fs/promises");
let node_path = require("node:path");
let _deepseek_ai_dsh_sandbox = require("@deepseek-ai/dsh-sandbox");
let _deepseek_ai_dsh_sandbox_local = require("@deepseek-ai/dsh-sandbox-local");
// src/config.ts
const localized = (text) => text;
const Config = _deepseek_ai_schemastery.default.object({
	access: _deepseek_ai_schemastery.default.union([_deepseek_ai_schemastery.default.array(_deepseek_ai_schemastery.default.string()), _deepseek_ai_schemastery.default.string()]).default([]).description(localized({
		zh: "额外可写根、拒绝项与设备绑定，一行一条：`rw <路径>` 追加可写根，`r- <路径>` 只读，`dev <路径>` 绑定设备，`-- <路径>` 拒绝；路径可用环境变量模板与 glob（`rw` 项必须是具体路径）。改它当场生效（沙箱规则每次按当前值重算），不用重挂这一行。",
		en: "Extra writable roots, refusals and device binds, one entry per line: `rw <path>` grants a writable root, `r- <path>` makes it read-only, `dev <path>` binds a device, `-- <path>` denies it; env templates and globs work (`rw` entries must name a concrete path). Edits take effect on the next rule compile without remounting the row."
	})).volatile(),
	presets: _deepseek_ai_schemastery.default.dict(_deepseek_ai_schemastery.default.object({
		access: _deepseek_ai_schemastery.default.union([_deepseek_ai_schemastery.default.array(_deepseek_ai_schemastery.default.string()), _deepseek_ai_schemastery.default.string()]).description(localized({
			zh: "这个预设自己的规则（与顶层 `access` 同语法）。同一个路径/模式会覆盖基线里的同名条目（可放开也可收紧）；没提到的条目照旧继承。",
			en: "This preset's own rules (same syntax as the top-level `access`). An entry overrides the baseline entry with the same path/pattern (loosen or tighten); unmentioned baseline entries stay inherited."
		})),
		hostPid: _deepseek_ai_schemastery.default.boolean().description(localized({
			zh: "覆盖顶层 `hostPid`：`true` 让这个预设的 bwrap 子进程留在调用方的 PID namespace 里，`false` 强制回私有 PID namespace；不写就继承顶层默认。开启后 `systemctl --user`、`niri` 等按宿主 PID 认人的工具才能用；代价是沙箱里的命令能看见、并能给同 UID 的宿主进程（包括 DSH 自己）发信号。",
			en: "Overrides the top-level `hostPid`: `true` keeps this preset's bwrap subprocesses in the caller's (host) PID namespace, `false` forces a private one; unset inherits the deployment default. When on, tools that identify peers by host PID — `systemctl --user`, `niri` — work; the cost is that sandboxed commands can see, and signal, same-UID host processes (including DSH itself)."
		}))
	})).default({}).volatile().description(localized({
		zh: "按权限预设的规则，键是 `/permission <名>` 里的预设名（例如 `my-custom-preset`）。顶层 `access` 是部署基线、每个预设都吃；这里写的条目只对当前会话选中的那个预设生效，**同一个路径/模式的条目覆盖基线里的同名条目**（可放开也可收紧），其余基线照旧继承。子代理沿父会话继承预设。`hostPid` 覆盖顶层的同名默认值；不写就继承。改名 / 改值当场生效，不用重挂这一行；改预设表本身（`/permission` 认识哪些名字）归上游 `permission-presets` 那一行的 `presets`。",
		en: "Rules per permission preset, keyed by the name used with `/permission <name>` (for example `my-custom-preset`). The top-level `access` is the deployment baseline every preset eats; entries here apply only while a session is on that preset, and an entry with the same path/pattern overrides the baseline entry (loosen or tighten); the rest of the baseline stays inherited. Subagents inherit the parent session's preset. `hostPid` overrides the top-level default; unset inherits it. Edits take effect on the next rule compile without remounting; which names `/permission` knows stays owned by the upstream `permission-presets` row config."
	})),
	hostPid: _deepseek_ai_schemastery.default.boolean().default(false).description(localized({
		zh: "部署默认的 PID namespace：`true` 让 bwrap 子进程留在调用方（宿主）的 PID namespace 里，`false`（默认）创建私有 PID namespace。预设自己的 `hostPid` 覆盖它。开启后 `systemctl --user`、`niri` 等按宿主 PID 认人的工具才能用；代价是沙箱能看见、并能给同 UID 的宿主进程（包括 DSH 自己）发信号。只影响 bwrap，别的 runner 本来就没有这层隔离。改值当场生效。",
		en: "Deployment PID namespace default: `true` keeps bwrap subprocesses in the caller's (host) PID namespace, `false` (default) creates a private one. A preset's own `hostPid` overrides it. When on, tools that identify peers by host PID — `systemctl --user`, `niri` — work; the cost is that the sandbox can see, and signal, same-UID host processes (including DSH itself). bwrap only; other runners never created a private PID namespace. Edits apply immediately."
	})).volatile(),
	runnerCommand: _deepseek_ai_schemastery.default.array(_deepseek_ai_schemastery.default.string()).default([]).disabled().description(localized({
		zh: "沙箱 runner 的启动命令；空数组表示按平台自带的链去选。改它要重挂这一行。",
		en: "Runner command for confined subprocesses; an empty array picks the platform chain. Edits apply on remount."
	})).volatile(),
	runnerFailureSignatures: _deepseek_ai_schemastery.default.array(_deepseek_ai_schemastery.default.string()).default([]).disabled().description(localized({
		zh: "runner 命令「用不了」的判定片段，与 `runnerCommand` 成对出现。",
		en: "Fragments that mark the runner command unusable; declared together with `runnerCommand`."
	})).volatile(),
	probeTimeoutMs: _deepseek_ai_schemastery.default.natural().default(5e3).disabled().description(localized({
		zh: "探测 runner 可用性的超时（毫秒）。",
		en: "Timeout in ms for probing whether the runner works."
	})).volatile(),
	cwd: _deepseek_ai_schemastery.default.string().default(process.cwd()).disabled().description(localized({
		zh: "相对路径的基准目录；默认是启动这个进程时的工作目录。",
		en: "Base directory for relative paths; defaults to the process working directory."
	})).volatile(),
	diffBasisMaxBytes: _deepseek_ai_schemastery.default.number().default(10485760).disabled().description(localized({
		zh: "覆盖写差异的单侧字节上限（默认 10 MiB）。",
		en: "Per-side byte cap for overwrite diffs (10 MiB by default)."
	})).volatile()
});
function upstreamConfigOf(config) {
	return {
		runnerCommand: [...config.runnerCommand.get()],
		runnerFailureSignatures: [...config.runnerFailureSignatures.get()],
		probeTimeoutMs: config.probeTimeoutMs.get(),
		cwd: config.cwd.get(),
		diffBasisMaxBytes: config.diffBasisMaxBytes.get()
	};
}
// src/containment.ts
const MISSING_CODES = /* @__PURE__ */ new Set(["ENOENT", "ENOTDIR"]);
async function statIfPresent(path) {
	try {
		return await (0, node_fs_promises.stat)(path, { bigint: true });
	} catch (error) {
		const code = error.code;
		if (code !== void 0 && MISSING_CODES.has(code)) return void 0;
		throw error;
	}
}
function comparablePath(path, caseSensitive) {
	return caseSensitive ? path : path.toLowerCase();
}
function isLexicallyUnder(path, root, caseSensitive) {
	const comparableTarget = comparablePath(path, caseSensitive);
	const comparableRoot = comparablePath(root, caseSensitive);
	if (comparableTarget === comparableRoot) return true;
	const prefix = comparableRoot.endsWith(node_path.sep) ? comparableRoot : comparableRoot + node_path.sep;
	return comparableTarget.startsWith(prefix);
}
function sameIdentity(left, right) {
	return left.dev === right.dev && left.ino === right.ino;
}
async function isPathUnder(path, root, caseSensitive = process.platform !== "win32") {
	if (isLexicallyUnder(path, root, caseSensitive)) return true;
	const rootInfo = await statIfPresent(root);
	if (rootInfo === void 0) return false;
	let ancestor = path;
	for (;;) {
		const ancestorInfo = await statIfPresent(ancestor);
		if (ancestorInfo !== void 0 && sameIdentity(ancestorInfo, rootInfo)) return true;
		const parent = (0, node_path.dirname)(ancestor);
		if (parent === ancestor) return false;
		ancestor = parent;
	}
}
// src/rules.ts
const ENV_TEMPLATE = /\{\{\s*env\.([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g;
const ACCESS_LINE = /^(rw|r-|--|dev)(?:\s+(.*))?$/u;
const GLOB_META = /[*?[]/;
const REGEX_META = /[\\^$+.(){}|]/;
function expandEnvTemplates(value, env) {
	return value.replace(ENV_TEMPLATE, (_match, name) => {
		const resolved = env[name];
		if (resolved === void 0 || resolved.length === 0) throw new Error(`sandbox rules: "${value}" references the unset environment variable "${name}"`);
		return resolved;
	});
}
function globToRegexSource(pattern) {
	let source = "";
	for (let index = 0; index < pattern.length; index += 1) {
		const char = pattern[index];
		if (char === "*") {
			if (pattern[index + 1] === "*") {
				index += 1;
				if (pattern[index + 1] === "/") {
					index += 1;
					source += "(.*/)?";
				} else source += ".*";
			} else source += "[^/]*";
			continue;
		}
		if (char === "?") {
			source += "[^/]";
			continue;
		}
		if (char === "[") {
			const close = pattern.indexOf("]", index + 1);
			if (close === -1) {
				source += "\\[";
				continue;
			}
			const body = pattern.slice(index + 1, close);
			if (body.length === 0) {
				source += "\\[\\]";
				index = close;
				continue;
			}
			source += body.startsWith("!") ? `[^${body.slice(1)}]` : `[${body}]`;
			index = close;
			continue;
		}
		source += REGEX_META.test(char) ? `\\${char}` : char;
	}
	return source;
}
function isEmptyRules(rules) {
	return rules.allowRoots.length === 0 && rules.readOnlySubtrees.length === 0 && rules.readOnlyPatterns.length === 0 && rules.denySubtrees.length === 0 && rules.denyPatterns.length === 0 && rules.devices.length === 0;
}
function withoutAllowRoots(rules) {
	return rules.allowRoots.length === 0 ? rules : {
		...rules,
		allowRoots: []
	};
}
function parseAccess(input) {
	const lines = (input === void 0 ? [] : typeof input === "string" ? [input] : [...input]).flatMap((value) => value.split(/\r?\n/u)).map((line) => line.trim()).filter((line) => line.length > 0);
	const allowWrite = [];
	const readOnly = [];
	const deny = [];
	const devices = [];
	for (const line of lines) {
		const match = ACCESS_LINE.exec(line);
		if (match === null) throw new Error(`sandbox rules: access entry ${JSON.stringify(line)} must start with "rw " (write), "r- " (read-only), "dev " (device) or "-- " (deny)`);
		const rule = (match[2] ?? "").trim();
		if (rule.length === 0) throw new Error(`sandbox rules: access entry ${JSON.stringify(line)} carries no path`);
		if (match[1] === "rw") allowWrite.push(rule);
		else if (match[1] === "r-") readOnly.push(rule);
		else if (match[1] === "dev") devices.push(rule);
		else deny.push(rule);
	}
	return {
		allowWrite,
		readOnly,
		deny,
		devices
	};
}
function ruleSourceOf(access, env) {
	const parsed = parseAccess(access);
	const expand = (values) => values.flatMap((value) => {
		try {
			return [expandEnvTemplates(value, env)];
		} catch {
			return [];
		}
	});
	return {
		allowWrite: expand(parsed.allowWrite),
		readOnly: expand(parsed.readOnly),
		deny: expand(parsed.deny),
		devices: expand(parsed.devices)
	};
}
function absolutize(value, workspaceRoot) {
	return (0, node_path.isAbsolute)(value) ? value : (0, node_path.resolve)(workspaceRoot, value);
}
function compilePaths(values, workspaceRoot) {
	const subtrees = [];
	const patterns = [];
	for (const value of values) {
		const absolute = absolutize(value, workspaceRoot);
		if (GLOB_META.test(value)) {
			const pattern = `^${globToRegexSource(absolute)}$`;
			patterns.push({
				source: pattern,
				regex: new RegExp(pattern)
			});
		} else subtrees.push((0, _deepseek_ai_dsh_sandbox.canonicalPath)(absolute));
	}
	return {
		subtrees,
		patterns
	};
}
function compileRules(source, workspaceRoot) {
	const allowRoots = [];
	for (const value of source.allowWrite) {
		if (GLOB_META.test(value)) throw new Error(`sandbox rules: rw entry "${value}" must name a concrete path, not a glob`);
		allowRoots.push((0, _deepseek_ai_dsh_sandbox.canonicalPath)(absolutize(value, workspaceRoot)));
	}
	const readOnly = compilePaths(source.readOnly, workspaceRoot);
	const deny = compilePaths(source.deny, workspaceRoot);
	return {
		allowRoots,
		readOnlySubtrees: readOnly.subtrees,
		readOnlyPatterns: readOnly.patterns,
		denySubtrees: deny.subtrees,
		denyPatterns: deny.patterns,
		devices: source.devices.map((value) => (0, _deepseek_ai_dsh_sandbox.canonicalPath)(absolutize(value, workspaceRoot)))
	};
}
function writableRootsWith(rules, policy) {
	const roots = (0, _deepseek_ai_dsh_sandbox.writableRoots)(policy);
	return policy.mode === "workspace-write" ? [...roots, ...rules.allowRoots] : roots;
}
function isUnder$1(path, root) {
	if (path === root) return true;
	return path.startsWith(root.endsWith(node_path.sep) ? root : `${root}${node_path.sep}`);
}
function matches(canonicalTarget, subtrees, patterns) {
	for (const subtree of subtrees) if (isUnder$1(canonicalTarget, subtree)) return true;
	return patterns.some((pattern) => pattern.regex.test(canonicalTarget));
}
function isDenied(rules, canonicalTarget) {
	return matches(canonicalTarget, rules.denySubtrees, rules.denyPatterns);
}
function isReadOnly(rules, canonicalTarget) {
	return matches(canonicalTarget, rules.readOnlySubtrees, rules.readOnlyPatterns);
}
// src/presets.ts
/** The optional permission-preset service; absent in headless deployments. */
function permissionPresetsOf(ctx) {
	return ctx.get.bind(ctx)("permissionPresets");
}
/** The session's own permission preset, or `undefined` when it cannot be read yet. */
function ownPreset(ctx, session) {
	const presets = permissionPresetsOf(ctx);
	if (presets === void 0) return void 0;
	try {
		return presets.current(session);
	} catch {
		return;
	}
}
/** Guard against a malformed lineage (a cycle would otherwise recurse forever). */
const MAX_LINEAGE_DEPTH = 16;
/**
* The preset a session should use for sandbox-local rules. A delegated subagent follows its
* `parentSession` chain so it inherits the delegating session's preset (the child's own projection is
* usually `custom`: delegation pins approval to `never`, which matches no configured preset). A fork is
* not a subagent — `origin` must be `'subagent'`, per the Session header contract — and a child whose
* parent is no longer live keeps its own preset (usually the baseline).
* @param ctx - the plugin context (sessions and permission presets are optional services).
* @param session - the session whose rules are being resolved.
* @param seen - ids already visited on this chain (cycle guard).
* @returns the inherited or own preset name, or `undefined` for the baseline.
*/
function currentPreset(ctx, session, seen = /* @__PURE__ */ new Set()) {
	const { origin, parentSession } = session.header;
	if (origin !== "subagent" || parentSession === void 0) return ownPreset(ctx, session);
	if (seen.has(session.id) || seen.size >= MAX_LINEAGE_DEPTH) return ownPreset(ctx, session);
	seen.add(session.id);
	const parent = ctx.get("sessions")?.get(parentSession);
	return parent === void 0 ? ownPreset(ctx, session) : currentPreset(ctx, parent, seen);
}
/**
* The current preset for a session id, resolved through the session store.
* @param ctx - the plugin context (the sessions and permission-preset services are optional services).
* @param sessionId - the session carried by `SandboxExecutionPolicy.sessionId`.
* @returns the preset name, or `undefined` for agentless calls and unreadable services.
*/
function currentPresetOf(ctx, sessionId) {
	if (sessionId === void 0) return void 0;
	const session = ctx.get("sessions")?.get(sessionId);
	return session === void 0 ? void 0 : currentPreset(ctx, session);
}
/**
* A per-session rule resolver for the runtime-context text (which has the session but no policy).
* @param ctx - the plugin context.
* @param catalog - the configured layers.
* @returns the effective rule source for one session.
*/
function sessionRuleSourceOf(ctx, catalog) {
	return (session) => catalog.sourceFor(currentPreset(ctx, session));
}
/**
* Identity of one access entry for override purposes: the expanded path/pattern text with duplicate and
* trailing slashes removed. A preset that re-declares this key replaces the baseline entries with the
* same key (whatever their kind — `--` / `r-` / `rw` / `dev`).
*/
function ruleKey(value) {
	const collapsed = value.trim().replace(/\/{2,}/gu, "/").replace(/^\.\//u, "");
	return collapsed.length > 1 ? collapsed.replace(/\/+$/u, "") : collapsed;
}
/** Drop every entry whose rule key is overridden by the preset layer. */
function withoutKeys(source, keys) {
	if (keys.size === 0) return source;
	const keep = (values) => values.filter((value) => !keys.has(ruleKey(value)));
	return {
		allowWrite: keep(source.allowWrite),
		readOnly: keep(source.readOnly),
		deny: keep(source.deny),
		devices: keep(source.devices)
	};
}
/** First occurrence wins: preset entries repeat baseline lines often enough to matter in the prompt text. */
function unique(values) {
	const seen = /* @__PURE__ */ new Set();
	const result = [];
	for (const value of values) {
		if (seen.has(value)) continue;
		seen.add(value);
		result.push(value);
	}
	return result;
}
/** Resolves the volatile config layers into rule sources, once per call (edits apply on the next compile). */
var AccessCatalog = class {
	layers;
	env;
	constructor(layers, env = process.env) {
		this.layers = layers;
		this.env = env;
	}
	/** The deployment baseline every preset eats. */
	baseline() {
		return ruleSourceOf(this.layers().access, this.env);
	}
	/**
	* The effective rules for one preset: the baseline, minus every entry the preset re-declares (same rule
	* key, any kind), plus the preset's own entries. A preset can therefore loosen a baseline `--` / `r-`
	* or tighten a baseline `rw`; entries it does not mention stay inherited.
	* @param preset - the current preset name; `undefined`/`custom`/an unknown name eats the baseline alone.
	* @returns the merged rule source.
	*/
	sourceFor(preset) {
		const layers = this.layers();
		const entry = preset !== void 0 && Object.hasOwn(layers.presets, preset) ? layers.presets[preset] : void 0;
		if (entry === void 0) return ruleSourceOf(layers.access, this.env);
		const baseline = ruleSourceOf(layers.access, this.env);
		const extra = ruleSourceOf(entry.access, this.env);
		const kept = withoutKeys(baseline, new Set([
			...extra.allowWrite,
			...extra.readOnly,
			...extra.deny,
			...extra.devices
		].map(ruleKey)));
		return {
			allowWrite: unique([...kept.allowWrite, ...extra.allowWrite]),
			readOnly: unique([...kept.readOnly, ...extra.readOnly]),
			deny: unique([...kept.deny, ...extra.deny]),
			devices: unique([...kept.devices, ...extra.devices])
		};
	}
	/** Baseline plus each configured preset's effective source (the degraded-capability warning surface). */
	sources() {
		const layers = this.layers();
		return [ruleSourceOf(layers.access, this.env), ...Object.keys(layers.presets).map((preset) => this.sourceFor(preset))];
	}
	/**
	* The read entry's fail-closed deny set: baseline plus every preset's additional `--` entries.
	* Preset overrides do NOT apply here: the read entry has no session, so dropping a denial one preset
	* overrides would let every other preset read it. Reads stay conservative (see the read-entry debt).
	* @returns a rule source with only denies (read has no write/read-only/device effect).
	*/
	readSource() {
		const layers = this.layers();
		const baseline = ruleSourceOf(layers.access, this.env);
		const extras = Object.values(layers.presets).flatMap((entry) => ruleSourceOf(entry.access, this.env).deny);
		return {
			allowWrite: [],
			readOnly: [],
			deny: unique([...baseline.deny, ...extras]),
			devices: []
		};
	}
};
/** Compiles and caches rule sources per workspace + preset; a volatile edit invalidates by key. */
var RuleRuntime = class {
	catalog;
	compiled = /* @__PURE__ */ new Map();
	constructor(catalog) {
		this.catalog = catalog;
	}
	/**
	* The effective compiled rules for one session preset.
	* @param workspaceRoot - the session workspace the relative rule paths resolve against.
	* @param preset - the session's current preset name, when known.
	* @returns the compiled rules.
	*/
	rulesFor(workspaceRoot, preset) {
		const source = this.catalog.sourceFor(preset);
		return this.cached(`${workspaceRoot}\u0000${preset ?? ""}\u0000${JSON.stringify(source)}`, source, workspaceRoot);
	}
	/**
	* The compiled deny set the read entry enforces (no session is available there).
	* @param workspaceRoot - the deployment workspace root the relative rule paths resolve against.
	* @returns the compiled union deny rules.
	*/
	readRulesFor(workspaceRoot) {
		const source = this.catalog.readSource();
		return this.cached(`${workspaceRoot}\u0000\u0001read\u0000${JSON.stringify(source)}`, source, workspaceRoot);
	}
	cached(key, source, workspaceRoot) {
		const hit = this.compiled.get(key);
		if (hit !== void 0) return hit;
		const compiled = compileRules(source, workspaceRoot);
		this.compiled.set(key, compiled);
		return compiled;
	}
};
// src/fs.ts
var ConfigurableFileSystem = class extends _deepseek_ai_dsh_fs_local.LocalFileSystem {
	rules;
	static inject = ["sandboxPolicy"];
	defaultMode;
	constructor(ctx, config, rules) {
		super(ctx, upstreamConfigOf(config));
		this.rules = rules;
		this.defaultMode = ctx.sandboxPolicy.defaultMode;
	}
	get sandboxMode() {
		return this.defaultMode;
	}
	async resolve(path, opts) {
		return super.resolve(path, opts);
	}
	async readText(target, signal) {
		this.assertReadable(target);
		return super.readText(target, signal);
	}
	async streamText(target, signal) {
		this.assertReadable(target);
		return super.streamText(target, signal);
	}
	async readBytes(target, signal, maxBytes) {
		this.assertReadable(target);
		return super.readBytes(target, signal, maxBytes);
	}
	async readByteRange(target, range, signal) {
		this.assertReadable(target);
		return super.readByteRange(target, range, signal);
	}
	async listDir(target, signal) {
		this.assertReadable(target);
		return super.listDir(target, signal);
	}
	async writeText(target, content, expected, signal, sandboxPolicy) {
		return super.writeText(await this.checkedTarget(target, sandboxPolicy), content, expected, signal);
	}
	async editText(target, edit, expected, signal, sandboxPolicy) {
		return super.editText(await this.checkedTarget(target, sandboxPolicy), edit, expected, signal);
	}
	assertReadable(target) {
		if (isDenied(this.rules.readRulesFor(this.ctx.sandboxPolicy.resolve().workspaceRoot), target.targetKey)) throw new _deepseek_ai_dsh_fs.FsError(`cannot access "${target.displayPath}": file access denied by the configured "--" rules`, "FS_SANDBOX_DENIED");
	}
	assertNotDenied(rules, canonicalTarget, displayPath) {
		if (!isDenied(rules, canonicalTarget)) return;
		throw new _deepseek_ai_dsh_fs.FsError(`cannot access "${displayPath}": file access denied by the configured "--" rules`, "FS_SANDBOX_DENIED");
	}
	assertWritable(rules, canonicalTarget, displayPath) {
		this.assertNotDenied(rules, canonicalTarget, displayPath);
		if (!isReadOnly(rules, canonicalTarget)) return;
		throw new _deepseek_ai_dsh_fs.FsError(`cannot write "${displayPath}": path is read-only by the configured "r-" rule`, "FS_SANDBOX_DENIED");
	}
	async checkedTarget(target, sandboxPolicy) {
		const policy = sandboxPolicy ?? this.ctx.sandboxPolicy.resolve();
		const preset = currentPresetOf(this.ctx, policy.sessionId);
		const rules = this.rules.rulesFor(policy.workspaceRoot, preset);
		this.assertWritable(rules, target.targetKey, target.displayPath);
		const { mode } = policy;
		if (mode === "danger-full-access") return target;
		if (mode === "read-only") throw new _deepseek_ai_dsh_fs.FsError(`cannot write "${target.displayPath}": file access denied under read-only mode`, "FS_SANDBOX_DENIED");
		const fresh = await super.resolve(target.displayPath);
		this.assertWritable(rules, fresh.targetKey, fresh.displayPath);
		for (const root of writableRootsWith(rules, policy)) if (await isPathUnder(fresh.targetKey, root)) return fresh;
		throw new _deepseek_ai_dsh_fs.FsError(`cannot write "${target.displayPath}": file access denied under workspace-write mode`, "FS_SANDBOX_DENIED");
	}
};
// src/policy.ts
const SANDBOX_POLICY_CONTEXT = "sandbox:policy";
const APPROVAL_POLICY_CONTEXT = "approval:policy";
function renderPolicyContext(policy, rules, universalDenies = []) {
	const base = (() => {
		switch (policy.mode) {
			case "read-only": return "文件策略：只读——不能修改任何文件。别因此拒绝必需的修改：照常尝试工具，按它的拒绝与升级指引行动。";
			case "workspace-write": return `文件策略：workspace-write——可改会话工作区 ${JSON.stringify(policy.workspaceRoot)} 下的文件，部分平台临时目录同样可写。`;
			case "danger-full-access": return "文件策略：全权——文件改动不再受限。";
		}
	})();
	const hidden = policy.mode === "danger-full-access" ? "" : " 部分宿主路径与本地 IPC 端点可能被沙箱隐藏（空目录、/dev/null 或拒绝）；这是策略，不是文件缺失，任务确需时按升级指引申请。";
	const extras = [];
	if (rules.allowWrite.length > 0) extras.push(`额外可写：${rules.allowWrite.join("、")}。`);
	if (rules.readOnly.length > 0) extras.push(`只读（不可写）：${rules.readOnly.join("、")}。`);
	if (rules.deny.length > 0) extras.push(`拒绝（读写都拒）：${rules.deny.join("、")}。`);
	const shared = universalDenies.filter((rule) => !rules.deny.includes(rule));
	if (shared.length > 0) extras.push(`所有预设共同拒绝读取：${shared.join("、")}。`);
	return extras.length === 0 ? `${base}${hidden}` : `${base}${hidden} ${extras.join("")}`;
}
const APPROVAL_ASK_TEXT = "审批策略：ask——需要审批的操作会询问用户；没有可用的应答者时直接失败。";
const APPROVAL_NEVER_TEXT = "审批提示已禁用：需要审批的操作一律自动拒绝——不要请求沙箱升级（不要设 sandbox_permissions）。";
function renderApprovalContext(policy) {
	return policy === "never" ? APPROVAL_NEVER_TEXT : APPROVAL_ASK_TEXT;
}
function effectiveApprovalPolicy(approval, session) {
	return approval.overrideOf(session) ?? approval.config.policy ?? "ask";
}
function registerPolicyContext(scope, rulesOf, resolve, universalDenies) {
	const prompt = scope.get("systemPrompt");
	if (prompt === void 0) return;
	prompt.context({
		name: SANDBOX_POLICY_CONTEXT,
		order: prompt.getContextOrder("SANDBOX_POLICY"),
		text: (context) => {
			const session = context.agent?.session;
			return session === void 0 ? "" : renderPolicyContext(resolve(session), rulesOf(session), universalDenies());
		}
	});
}
function registerApprovalContext(scope) {
	const prompt = scope.get("systemPrompt");
	if (prompt === void 0) return;
	prompt.context({
		name: APPROVAL_POLICY_CONTEXT,
		order: prompt.getContextOrder("APPROVAL_POLICY"),
		text: (context) => {
			const agent = context.agent;
			if (agent === void 0) return "";
			const approval = agent.ctx.get("approval");
			return approval === void 0 ? "" : renderApprovalContext(effectiveApprovalPolicy(approval, agent.session));
		}
	});
}
function installRuntimeContexts(ctx, rulesOf, resolve, universalDenies = () => []) {
	const installed = /* @__PURE__ */ new WeakSet();
	const install = (agent) => {
		if (installed.has(agent)) return;
		installed.add(agent);
		registerPolicyContext(agent.ctx, rulesOf, resolve, universalDenies);
		registerApprovalContext(agent.ctx);
	};
	ctx.on("agent/created", ({ agent }) => {
		install(agent);
	});
	for (const agent of ctx.get("agents")?.list() ?? []) install(agent);
}
// src/dialects.ts
const SEPARATOR = "--";
function isUnder(path, root) {
	if (path === root) return true;
	return path.startsWith(root.endsWith(node_path.sep) ? root : `${root}${node_path.sep}`);
}
function separatorIndex(argv) {
	const index = argv.indexOf(SEPARATOR);
	if (index === -1) throw new Error("sandbox rules: the confined argv carries no `--` separator to extend");
	return index;
}
function dialectOf(argv) {
	const separator = argv.indexOf(SEPARATOR);
	const runner = separator === -1 ? argv : argv.slice(0, separator);
	if (runner.includes("-p")) return "seatbelt";
	if (runner[0] === "bwrap") return "bwrap";
	if (runner.includes("--workspace")) return "windows-acl";
	if (runner.includes("--ro") || runner.includes("--rw")) return "landlock";
}
/**
* Drop bwrap's `--unshare-pid` so the confined command keeps the caller's PID namespace.
*
* The upstream profile hardcodes the flag; this is the only seam that can undo it. The separator is the
* boundary — arguments after `--` belong to the command and are never inspected. Non-bwrap dialects pass
* through unchanged (they never created a private PID namespace to begin with).
*
* Keeping the caller's namespace is an isolation opt-out: the command can see and signal same-UID host
* processes. `--unshare-all` / `--pidns` cannot be split safely here, so they fail loud instead of silently
* keeping a private (or a foreign) namespace.
* @param argv - the confined argv returned by the upstream provider.
* @returns the same argv with every runner-side `--unshare-pid` removed.
*/
function keepCallerPidNamespace(argv) {
	if (dialectOf(argv) !== "bwrap") return [...argv];
	const separator = separatorIndex(argv);
	const runner = argv.slice(0, separator);
	const pinned = runner.find((arg) => arg === "--unshare-all" || arg === "--pidns");
	if (pinned !== void 0) throw new Error(`sandbox: hostPid cannot be honored because the bwrap runner uses ${pinned}; list the individual --unshare-* flags instead, without --unshare-pid or --pidns`);
	return [...runner.filter((arg) => arg !== "--unshare-pid"), ...argv.slice(separator)];
}
function sbplString(value) {
	return `"${value.replaceAll("\\", String.raw`\\`).replaceAll("\"", String.raw`\"`)}"`;
}
function sbplRegexBody(source) {
	if (source.includes("\"")) throw new Error(`sandbox rules: deny pattern ${JSON.stringify(source)} cannot be expressed in a Seatbelt profile`);
	return source;
}
function extendSeatbelt(argv, rules) {
	const index = argv.indexOf("-p");
	const profile = index === -1 ? void 0 : argv[index + 1];
	if (profile === void 0) throw new Error("sandbox rules: the Seatbelt runner argv carries no `-p` profile to extend");
	const extended = `${profile} ${[
		...rules.allowRoots.map((root) => `(allow file-write* (subpath ${sbplString(root)}))`),
		...rules.readOnlySubtrees.map((path) => `(deny file-write* (subpath ${sbplString(path)}))`),
		...rules.readOnlyPatterns.map((pattern) => `(deny file-write* (regex #"${sbplRegexBody(pattern.source)}"))`),
		...rules.denySubtrees.map((path) => `(deny file-read* file-write* (subpath ${sbplString(path)}))`),
		...rules.denyPatterns.map((pattern) => `(deny file-read* file-write* (regex #"${sbplRegexBody(pattern.source)}"))`)
	].join(" ")}`;
	return [
		...argv.slice(0, index + 1),
		extended,
		...argv.slice(index + 2)
	];
}
async function extendBwrap(argv, rules) {
	const separator = separatorIndex(argv);
	const additions = [];
	for (const root of rules.allowRoots) additions.push("--bind-try", root, root);
	for (const path of rules.readOnlySubtrees) additions.push("--ro-bind-try", path, path);
	for (const path of rules.devices) additions.push("--dev-bind-try", path, path);
	const directories = [];
	const others = [];
	for (const path of rules.denySubtrees) {
		let canonical;
		try {
			canonical = await (0, node_fs_promises.realpath)(path);
		} catch {
			continue;
		}
		try {
			if ((await (0, node_fs_promises.stat)(canonical)).isDirectory()) directories.push(canonical);
			else others.push(canonical);
		} catch {
			continue;
		}
	}
	const outermost = directories.filter((path) => !directories.some((other) => other !== path && isUnder(path, other)));
	for (const directory of outermost.sort((left, right) => left.length - right.length || left.localeCompare(right))) additions.push("--tmpfs", directory, "--remount-ro", directory);
	for (const path of others.filter((other) => !outermost.some((directory) => isUnder(other, directory))).sort((left, right) => left.localeCompare(right))) additions.push("--ro-bind", "/dev/null", path);
	return [
		...argv.slice(0, separator),
		...additions,
		...argv.slice(separator)
	];
}
function extendLandlock(argv, rules) {
	const separator = separatorIndex(argv);
	const additions = rules.allowRoots.flatMap((root) => ["--rw", root]);
	return [
		...argv.slice(0, separator),
		...additions,
		...argv.slice(separator)
	];
}
async function extendConfinedArgv(argv, rules) {
	if (isEmptyRules(rules)) return [...argv];
	const dialect = dialectOf(argv);
	if (dialect === void 0) throw new Error("sandbox rules: cannot extend an unrecognized sandbox runner argv; drop allowWrite/deny or configure a bwrap-compatible runnerCommand");
	switch (dialect) {
		case "seatbelt": return extendSeatbelt(argv, rules);
		case "bwrap": return extendBwrap(argv, rules);
		case "landlock": return extendLandlock(argv, rules);
		case "windows-acl": return [...argv];
	}
}
// src/sandbox.ts
var ConfigurableSandboxProvider = class extends _deepseek_ai_dsh_sandbox_local.LocalSandboxProvider {
	config;
	rules;
	constructor(ctx, config, rules) {
		super(ctx, upstreamConfigOf(config));
		this.config = config;
		this.rules = rules;
	}
	async confine(argv, policy, signal) {
		const confined = await super.confine(argv, policy, signal);
		const preset = currentPresetOf(this.ctx, policy.sessionId);
		const wrapped = this.hostPidOf(preset) ? keepCallerPidNamespace(confined.argv) : confined.argv;
		const rules = this.rules.rulesFor(policy.workspaceRoot, preset);
		const effective = policy.mode === "workspace-write" ? rules : withoutAllowRoots(rules);
		if (isEmptyRules(effective)) return wrapped === confined.argv ? confined : {
			...confined,
			argv: wrapped
		};
		return {
			...confined,
			argv: await extendConfinedArgv(wrapped, effective)
		};
	}
	/** The preset's `hostPid` override, falling back to the deployment default (default: private). */
	hostPidOf(preset) {
		const presets = this.config.presets.get();
		return (preset !== void 0 && Object.hasOwn(presets, preset) ? presets[preset] : void 0)?.hostPid ?? this.config.hostPid.get();
	}
};
// src/index.ts
const name = "sandbox-local";
const inject = ["sandboxPolicy"];
function warnAboutDegradedRules(ctx, sources) {
	const grants = sources.some((source) => source.allowWrite.length > 0);
	const readOnly = sources.some((source) => source.readOnly.length > 0);
	const denials = sources.some((source) => source.deny.length > 0);
	if (!grants && !readOnly && !denials) return;
	if (process.platform === "darwin") return;
	if (readOnly || denials) ctx.logger.warn(`sandbox-local: "r-" / "--" entries cannot be fully enforced for confined subprocesses on ${process.platform} (Seatbelt enforces both; bwrap binds the path read-only, so "--" degrades to write-only; Landlock and the Windows ACL runner cannot express a subpath rule at all) — tools that read through ctx.fs stay covered`);
	if (grants && process.platform === "win32") ctx.logger.warn("sandbox-local: \"rw\" entries cannot be granted to confined subprocesses on win32; ctx.fs covers the extra roots, the Windows ACL runner does not");
}
function apply(ctx, config) {
	const catalog = new AccessCatalog(() => ({
		access: config.access.get(),
		presets: config.presets.get()
	}));
	const runtime = new RuleRuntime(catalog);
	warnAboutDegradedRules(ctx, catalog.sources());
	new ConfigurableSandboxProvider(ctx, config, runtime);
	new ConfigurableFileSystem(ctx, config, runtime);
	installRuntimeContexts(ctx, sessionRuleSourceOf(ctx, catalog), (session) => ctx.sandboxPolicy.resolve({ session }), () => catalog.readSource().deny);
}
exports.Config = Config;
exports.apply = apply;
exports.inject = inject;
exports.name = name;
