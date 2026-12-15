import { describe, expect, test } from "@morlay/zephyr/testing";
import { loadRules } from "./support/fake-sandbox-file.ts";

describe("hostPid", () => {
  test("reads the top-level hostPid default", async () => {
    const { rules, dispose } = await loadRules("hostPid = true");
    try {
      expect(rules.hostPidFor(undefined)).toBe(true);
    } finally {
      await dispose();
    }
  });

  test("defaults to a private PID namespace", async () => {
    const { rules, dispose } = await loadRules("access = []");
    try {
      expect(rules.hostPidFor(undefined)).toBe(false);
    } finally {
      await dispose();
    }
  });
});
