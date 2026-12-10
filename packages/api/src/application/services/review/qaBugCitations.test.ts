import { describe, expect, it } from "vitest";
import { citedBugIds } from "./qaBugCitations";

describe("citedBugIds", () => {
  it("V-01a returns valid report citations in first appearance order", () => {
    const report = "Matriz: BUG-20261130-first-bug, BUG-20261130-second-bug. Relato: BUG-20261130-third-bug.";
    expect(citedBugIds(report)).toEqual([
      "BUG-20261130-first-bug",
      "BUG-20261130-second-bug",
      "BUG-20261130-third-bug",
    ]);
  });

  it("V-01b returns a repeated bug ID once", () => {
    expect(citedBugIds("BUG-20261130-first-bug BUG-20261130-first-bug BUG-20261130-first-bug")).toEqual([
      "BUG-20261130-first-bug",
    ]);
  });

  it("V-01c ignores IDs with a short date, uppercase slug, or incomplete date", () => {
    expect(citedBugIds("BUG-001 BUG-20261130-Rodape BUG-2026113-x")).toEqual([]);
  });
});
