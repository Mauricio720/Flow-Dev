import { render, within } from "@testing-library/react";
import { vi } from "vitest";
import { detailWith, sessionOf } from "@/test/execution";
import { qaOf } from "@/test/qa";
import { taskApi } from "@/test/taskApi";
import { AGENTS } from "@/test/terminal";
import { QaStage } from "@/features/issues/assigned-work/components/QaStage";
import { SessionDialogScope } from "@/features/issues/assigned-work/components/SessionDialogScope";
import { useQaTab } from "@/features/issues/assigned-work/hooks/useQaTab";
import type { ExecutionSession } from "@/features/issues/assigned-work/executionContract";
import type { QaCycleView } from "@/features/issues/assigned-work/qaContract";

export function serveQa(cycle: QaCycleView | null) {
  taskApi.qa.get.query.mockResolvedValue(qaOf(cycle));
}

function Panel({ sessions, reader }: { sessions: ExecutionSession[]; reader: boolean }) {
  const detail = detailWith(sessions);
  const stage = useQaTab({ projectId: detail.task.projectId, taskId: detail.task.id });
  return <QaStage detail={detail} agents={AGENTS} reader={reader} stage={stage} refresh={vi.fn(async () => undefined)} />;
}

export function mountQa(sessions: ExecutionSession[] = [], reader = false) {
  const detail = detailWith(sessions);
  return render(
    <SessionDialogScope scope={{ projectId: detail.task.projectId, taskId: detail.task.id }} sessions={sessions} reader={reader}>
      <Panel sessions={sessions} reader={reader} />
    </SessionDialogScope>,
  );
}

export const qaSessionOf = (patch: Partial<ExecutionSession> = {}) => sessionOf({ runtime: "flow_dev", purpose: "qa", ...patch });
export const buttonNames = (root: HTMLElement | Document = document) => within(root as HTMLElement).queryAllByRole("button").map((button) => button.textContent);
