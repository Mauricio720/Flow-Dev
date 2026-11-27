import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { activeItemOf, progressOf, reviewProgressOf } from "@/test/work";
import { ActiveCounts } from "./ActiveCounts";

const summaryText = () => screen.getByRole("list", { name: "Resumo do trabalho em andamento" }).textContent;

describe("ActiveCounts", () => {
  it("counts ongoing and waiting work", () => {
    const analyzing = activeItemOf({ stage: "in_progress", progress: progressOf({ stageState: "current" }) });
    render(<ActiveCounts items={[analyzing, activeItemOf({ taskId: "t2", stage: "review", progress: progressOf({ stageState: "yours" }) })]} />);
    expect(summaryText()).toBe("1 em andamento1 aguardando ação");
  });

  it("V-06a counts by the current stage, not by the approved planning", () => {
    const running = activeItemOf({ taskId: "t1", stage: "approved", progress: progressOf({ stage: "execution", stageState: "current", session: { agent: "claude", status: "running" } }) });
    const tasks = activeItemOf({ taskId: "t2", stage: "approved", progress: progressOf({ stage: "tasks", stageState: "current", tasks: { completed: 1, total: 4 } }) });
    const approved = activeItemOf({ taskId: "t3", stage: "approved", progress: progressOf({ stage: "planning", stageState: "done" }) });
    render(<ActiveCounts items={[running, tasks, approved]} />);
    expect(summaryText()).toBe("2 em andamento");
  });

  it("V-06b counts waiting caveats and a failed launch", () => {
    const caveats = activeItemOf({ taskId: "t1", stage: "approved", progress: progressOf({ stage: "review", stageState: "yours", review: reviewProgressOf({ state: "caveats" }) }) });
    const failed = activeItemOf({ taskId: "t2", stage: "approved", progress: progressOf({ stage: "execution", stageState: "failed", session: { agent: "codex", status: "launch_failed" } }) });
    render(<ActiveCounts items={[caveats, failed]} />);
    expect(summaryText()).toBe("1 aguardando ação1 com falha");
  });
});
