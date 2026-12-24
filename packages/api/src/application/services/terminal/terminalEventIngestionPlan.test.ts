import { describe, expect, it } from "vitest";
import type { LockedSession } from "../../database/dao/terminalEventDao";
import type { SummarizedHookEvent } from "./hookEventSummarizer";
import { planIngestion } from "./terminalEventIngestion";

const NOW = new Date("2026-11-23T14:32:00Z");
const FOLDER = "docs/specs/login";

function sessionOf(overrides: Partial<LockedSession> = {}): LockedSession {
  return { id: "s1", purpose: "plan_item", status: "running", checkoutPath: "/work/shop", activeSkill: null, startedAt: NOW, captureFolder: FOLDER, ...overrides };
}

function editOf(path: string): SummarizedHookEvent {
  return { events: [{ kind: "file_edit", summary: path, path, skill: null }], claudeSessionId: null, endReason: null, captureTrigger: null };
}

const skillsOf = (session: LockedSession, path: string) => planIngestion({ session, summarized: editOf(path), now: NOW }).events.map((event) => event.skill);

describe("planIngestion in a plan session", () => {
  it("V-39a attributes a Markdown edit inside the task folder to the plan when no skill is active", () => {
    expect(skillsOf(sessionOf(), "docs/specs/login/task_01.md")).toEqual(["plano-de-execucao"]);
  });

  it("V-39b leaves an edit outside the folder, or of another type, without a skill", () => {
    expect(skillsOf(sessionOf(), "README.md")).toEqual([null]);
    expect(skillsOf(sessionOf(), "docs/specs/outra/spec.md")).toEqual([null]);
    expect(skillsOf(sessionOf(), "docs/specs/login-old/task_01.md")).toEqual([null]);
    expect(skillsOf(sessionOf(), "docs/specs/login/notas.txt")).toEqual([null]);
  });

  it("V-39c leaves the edit without a skill in a session that is not from a plan", () => {
    expect(skillsOf(sessionOf({ captureFolder: null }), "docs/specs/login/task_01.md")).toEqual([null]);
  });

  it("V-39d keeps the active skill, and does not change the active skill of the session", () => {
    const plan = planIngestion({ session: sessionOf({ activeSkill: "spec-to-tasks" }), summarized: editOf("docs/specs/login/task_02.md"), now: NOW });
    expect(plan.events.map((event) => event.skill)).toEqual(["spec-to-tasks"]);
    const noSkill = planIngestion({ session: sessionOf(), summarized: editOf("docs/specs/login/task_02.md"), now: NOW });
    expect(noSkill.changes).not.toHaveProperty("activeSkill");
  });

  it.each(["qa", "qa_execute"] as const)("V-13h keeps %s Markdown edits as captured artifacts without plan attribution", (purpose) => {
    const path = purpose === "qa" ? "docs/qa/etapa.md" : "docs/qa/reports/2026-11-29-login-rodada-1.md";
    const plan = planIngestion({ session: sessionOf({ purpose }), summarized: editOf(path), now: NOW });
    expect(plan.events).toEqual([{ kind: "file_edit", summary: path, path, skill: null }]);
  });

  it.each(["regression", "regression_execute"] as const)("V-08b keeps %s Markdown edits out of plan attribution", (purpose) => {
    const path = "docs/specs/login/regressao/2026-11-29-rodada-1.md";
    const plan = planIngestion({ session: sessionOf({ purpose }), summarized: editOf(path), now: NOW });
    expect(plan.events).toEqual([{ kind: "file_edit", summary: path, path, skill: null }]);
  });

  it("keeps the Flow Dev skill active when the agent loads a helper skill before editing", () => {
    const summarized: SummarizedHookEvent = { events: [{ kind: "skill", summary: "claude-api", path: null, skill: "claude-api" }, { kind: "file_edit", summary: "docs/specs/perfil/spec.md", path: "docs/specs/perfil/spec.md", skill: null }], claudeSessionId: null, endReason: null, captureTrigger: null };
    const plan = planIngestion({ session: sessionOf({ purpose: "route", activeSkill: "spec-writer", captureFolder: null }), summarized, now: NOW });
    expect(plan.events.map((event) => event.skill)).toEqual(["claude-api", "spec-writer"]);
    expect(plan.changes).not.toHaveProperty("activeSkill");
  });
});
