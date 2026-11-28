import type { CriteriaRecord } from "../../database/dao/criteriaDao";
import type { CriteriaState, CriteriaView } from "../../terminal/acceptanceCriteria";
import type { TerminalSessionStatus } from "../../terminal/terminalSessionStatus";
import { criteriaState } from "../tasks/criteriaRules";

function buildView(record: CriteriaRecord, content: string, state: CriteriaState): CriteriaView {
  return {
    id: record.id,
    path: record.path,
    version: record.artifactVersion,
    markdown: content,
    state,
    decidedBy: record.decidedByName,
    decidedAt: record.decidedAt?.toISOString() ?? null,
    adjustment: record.adjustment,
    proposedAt: record.proposedAt.toISOString(),
  };
}

export function toCriteriaView(record: CriteriaRecord, content: string, sessionStatus: TerminalSessionStatus): CriteriaView {
  return buildView(record, content, criteriaState(record.status, sessionStatus));
}

export function toDecidedCriteriaView(record: CriteriaRecord, content: string): CriteriaView {
  return buildView(record, content, record.status);
}
