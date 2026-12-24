import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { sessionOf } from "@/test/execution";
import { QA_EXECUTE_SESSION_ID, QA_SESSION_ID, qaCycleOf } from "@/test/qa";
import { REGRESSION_EXECUTE_SESSION_ID, REGRESSION_SESSION_ID, regressionCycleOf } from "@/test/regression";
import { EXECUTE_SESSION_ID, REVIEW_SESSION_ID } from "@/test/review";
import { P, T, approvedDetail } from "@/test/tasks";
import type { ExecutionSession } from "../executionContract";
import { QaSessionButton } from "./QaSessionButton";
import { RegressionSessionButton } from "./RegressionSessionButton";
import { ReviewSessionButton } from "./ReviewSessionButton";
import { SessionDialogScope } from "./SessionDialogScope";

type ButtonProps = { sessions: ExecutionSession[]; onMissing: () => void };

const detailOf = (sessions: ExecutionSession[]) => ({ ...approvedDetail(), execution: { sessions, artifacts: [] } });

const STAGES = [
  {
    stage: "Revisão", previous: sessionOf({ id: REVIEW_SESSION_ID, purpose: "review" }), current: sessionOf({ id: EXECUTE_SESSION_ID, purpose: "review_execute" }),
    button: ({ sessions, onMissing }: ButtonProps) => <ReviewSessionButton detail={detailOf(sessions)} step={{ role: "execute", sessionId: EXECUTE_SESSION_ID, sessionStatus: "running", batch: null }} onMissing={onMissing} />,
  },
  {
    stage: "QA", previous: sessionOf({ id: QA_SESSION_ID, purpose: "qa" }), current: sessionOf({ id: QA_EXECUTE_SESSION_ID, purpose: "qa_execute" }),
    button: ({ sessions, onMissing }: ButtonProps) => <QaSessionButton detail={detailOf(sessions)} cycle={qaCycleOf({ state: "executing", stepRole: "execute", sessions: { qa: QA_SESSION_ID, execute: QA_EXECUTE_SESSION_ID } })} onMissing={onMissing} />,
  },
  {
    stage: "Regressão", previous: sessionOf({ id: REGRESSION_SESSION_ID, purpose: "regression" }), current: sessionOf({ id: REGRESSION_EXECUTE_SESSION_ID, purpose: "regression_execute" }),
    button: ({ sessions, onMissing }: ButtonProps) => <RegressionSessionButton detail={detailOf(sessions)} cycle={regressionCycleOf({ state: "executing", sessions: { regression: REGRESSION_SESSION_ID, execute: REGRESSION_EXECUTE_SESSION_ID } })} onMissing={onMissing} />,
  },
];

describe("stage session buttons", () => {
  it.each(STAGES)("$stage waits for the session of the current step instead of offering the previous one", ({ previous, current, button }) => {
    const onMissing = vi.fn();
    const view = (sessions: ExecutionSession[]) => <SessionDialogScope scope={{ projectId: P, taskId: T }} sessions={sessions} reader={false}>{button({ sessions, onMissing })}</SessionDialogScope>;
    const { rerender } = render(view([previous]));
    expect(screen.queryByRole("button", { name: /^Ver terminal/ })).toBeNull();
    expect(onMissing).toHaveBeenCalledTimes(1);
    rerender(view([current, previous]));
    expect(screen.getByRole("button", { name: /^Ver terminal/ })).toBeTruthy();
  });
});
