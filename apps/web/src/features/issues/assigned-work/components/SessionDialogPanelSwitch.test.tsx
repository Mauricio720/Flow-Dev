import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sessionOf } from "@/test/execution";
import { SessionDialogPanel } from "./SessionDialogPanel";

const OPUS_MAX_TO_SONNET_HIGH = { previousModel: "opus", previousEffort: "max", chosenModel: "sonnet", chosenEffort: "high" };
const CHOICE_CHANGE = /(Opus|Sonnet|Haiku) · \S+ → /;

function showSession(patch: Parameters<typeof sessionOf>[0]) {
  const session = sessionOf({ status: "ended", userName: "Ana", route: "prd", switchedTo: "direct_execution", ...patch });
  render(<SessionDialogPanel scope={{ projectId: "project", taskId: "task" }} session={session} reader />);
  return screen.getByText(/Ana · PRD → Execução direta/).textContent ?? "";
}

describe("SessionDialogPanel route switch choice", () => {
  it("V-12k shows the previous and the new model and effort of a switched session", () => {
    const history = showSession({ model: "sonnet", effort: "high", switchChoice: OPUS_MAX_TO_SONNET_HIGH });
    expect(history).toContain("Ana · PRD → Execução direta · Opus · Máximo → Sonnet · Alto");
    expect(history.match(/Sonnet · Alto/g)).toHaveLength(1);
  });

  it("V-12k does not invent a change when the switch kept the same model and effort", () => {
    const history = showSession({ model: "opus", effort: "max", switchChoice: { previousModel: "opus", previousEffort: "max", chosenModel: "opus", chosenEffort: "max" } });
    expect(history).toContain("Ana · PRD → Execução direta · Claude Code · Opus · Máximo");
    expect(history).not.toMatch(CHOICE_CHANGE);
  });

  it("V-12k keeps a switch confirmed before the choice existed readable, with the session choice only", () => {
    const history = showSession({ model: "opus", effort: "max", switchChoice: { previousModel: null, previousEffort: null, chosenModel: null, chosenEffort: null } });
    expect(history).toContain("Ana · PRD → Execução direta · Claude Code · Opus · Máximo");
    expect(history).not.toMatch(CHOICE_CHANGE);
  });

  it("CA-04 does not show the working notice for a running session opened in the terminal", () => {
    render(<SessionDialogPanel scope={{ projectId: "project", taskId: "task" }} session={sessionOf({ runtime: "terminal", status: "running" })} reader={false} />);
    expect(screen.getByText("Aberta no terminal")).toBeTruthy();
    expect(screen.queryByText(/está trabalhando…/)).toBeNull();
  });
});
