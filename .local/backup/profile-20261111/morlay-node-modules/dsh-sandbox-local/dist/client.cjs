window.__ModuleLoader__.load({
	id: "@morlay/dsh-sandbox-local",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		// src/client/locales.ts
		const zh = {
			access: "额外可写根与拒绝项",
			accessHint: "一行一条：`rw <路径>` 追加可写根，`r- <路径>` 只读，`-- <路径>` 拒绝；支持环境变量模板与 glob（`rw` 项必须是具体路径）。改完当场生效。"
		};
		const en = {
			access: "Extra writable roots and refusals",
			accessHint: "One entry per line: `rw <path>` grants a writable root, `r- <path>` makes it read-only, `-- <path>` denies it; env templates and globs work (`rw` entries must name a concrete path). Edits apply immediately."
		};
		// src/client/index.ts
		const SANDBOX_NS = "sandbox-local";
		const FIELDS = ["access"];
		const NS = "settings.sandbox-local";
		const inject = ["locale"];
		function apply(ctx) {
			const t = ctx.locale.bind(NS);
			ctx.effect(() => ctx.locale.register(NS, {
				zh,
				en
			}), "sandbox-local: field locale");
			ctx.inject(["schemaFormHints"], (scope) => scope.effect(() => {
				const hints = scope.schemaFormHints;
				const offs = FIELDS.map((key) => hints.describe(SANDBOX_NS, [key], () => ({
					label: t(key),
					hint: t("accessHint")
				})));
				return () => {
					for (const off of offs) off();
				};
			}, "sandbox-local: field wording"));
		}
		exports.NS = NS;
		exports.SANDBOX_NS = SANDBOX_NS;
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});
