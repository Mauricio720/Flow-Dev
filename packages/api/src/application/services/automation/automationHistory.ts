import type { AutomationEventRecord } from "../../database/dao/automationDao";

export const REGRESSION_RERUN_DETAIL = "A Regressão rodou de novo porque o código mudou ou não pôde ser conferido.";

export function automationHistory(events: AutomationEventRecord[]) {
  const resumedAt = events.filter((event) => event.kind === "resumed").at(-1)?.createdAt ?? null;
  const reruns = events.filter((event) => isRerun(event) && (!resumedAt || event.createdAt > resumedAt));
  return { resumedAt, regressionReruns: reruns.length };
}

function isRerun(event: AutomationEventRecord) {
  return event.kind === "retried" && event.stage === "regression" && event.detail === REGRESSION_RERUN_DETAIL;
}
