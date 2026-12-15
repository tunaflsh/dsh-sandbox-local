import { describe, expect, test } from "@morlay/zephyr/testing";
import { currentPresetOf } from "../presets.ts";
import { loadRules } from "./support/fake-sandbox-file.ts";

describe("permission presets", () => {
  test("a preset adds its access entries after the baseline", async () => {
    const { rules, dispose } = await loadRules(`
      access = ["rw /tmp"]
      [presets.gpu]
      access = ["rw /datasets", "-- /models"]
    `);
    try {
      expect(rules.source()).toEqual({ allowWrite: ["/tmp"], readOnly: [], deny: [], devices: [] });
      expect(rules.sourceFor("gpu")).toEqual({
        allowWrite: ["/tmp", "/datasets"],
        readOnly: [],
        deny: ["/models"],
        devices: [],
      });
      expect(rules.sourceFor("other")).toEqual({
        allowWrite: ["/tmp"],
        readOnly: [],
        deny: [],
        devices: [],
      });
    } finally {
      await dispose();
    }
  });

  test("the read entry unions every preset's deny rules", async () => {
    const { rules, dispose } = await loadRules(`
      access = ["-- /secrets"]
      [presets.gpu]
      access = ["-- /models"]
      [presets.other]
      access = ["-- /private"]
    `);
    try {
      expect(rules.readSource()).toEqual({
        allowWrite: [],
        readOnly: [],
        deny: ["/secrets", "/models", "/private"],
        devices: [],
      });
    } finally {
      await dispose();
    }
  });

  test("a preset re-declaring a baseline entry overrides it", async () => {
    const { rules, dispose } = await loadRules(`
      access = ["-- /secrets", "rw /tmp"]
      [presets.open]
      access = ["rw /secrets"]
    `);
    try {
      expect(rules.sourceFor("open")).toEqual({
        allowWrite: ["/tmp", "/secrets"],
        readOnly: [],
        deny: [],
        devices: [],
      });
    } finally {
      await dispose();
    }
  });

  test("a subagent follows its parent session's preset", () => {
    const sessions = new Map<string, { id: string; header: Record<string, unknown> }>([
      ["parent", { id: "parent", header: {} }],
      ["child", { id: "child", header: { origin: "subagent", parentSession: "parent" } }],
      [
        "grandchild",
        { id: "grandchild", header: { origin: "subagent", parentSession: "child" } },
      ],
    ]);
    const ctx = {
      get(name: string) {
        if (name === "permissionPresets") {
          return {
            current: (session: { id: string }) => (session.id === "parent" ? "gpu" : "custom"),
          };
        }
        if (name === "sessions") return { get: (id: string) => sessions.get(id) };
        return undefined;
      },
    };
    expect(currentPresetOf(ctx, "parent")).toBe("gpu");
    expect(currentPresetOf(ctx, "child")).toBe("gpu");
    expect(currentPresetOf(ctx, "grandchild")).toBe("gpu");
  });

  test("hostPid is a top-level default and can be overridden per preset", async () => {
    const { rules, dispose } = await loadRules(`
      hostPid = false
      [presets.host]
      hostPid = true
      [presets.isolated]
      access = ["-- /secrets"]
    `);
    try {
      expect(rules.hostPidFor("host")).toBe(true);
      expect(rules.hostPidFor("isolated")).toBe(false);
      expect(rules.hostPidFor("other")).toBe(false);
    } finally {
      await dispose();
    }
  });

  test("device entries merge by rule key", async () => {
    const { rules, dispose } = await loadRules(`
      access = ["dev /dev/dri"]
      [presets.gpu]
      access = ["dev /dev/nvidia0"]
    `);
    try {
      expect(rules.sourceFor("gpu").devices).toEqual(["/dev/dri", "/dev/nvidia0"]);
    } finally {
      await dispose();
    }
  });

  test("a preset with an unknown field degrades the whole file", async () => {
    const { rules, warns, dispose } = await loadRules(`
      access = ["rw /tmp"]
      [presets.gpu]
      bogus = true
    `);
    try {
      expect(rules.source()).toEqual({ allowWrite: [], readOnly: [], deny: [], devices: [] });
      expect(warns).toHaveLength(1);
      expect(warns[0]).toContain("unknown field");
    } finally {
      await dispose();
    }
  });
});
