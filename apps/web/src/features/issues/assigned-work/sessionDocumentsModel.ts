import type { WorkDocumentRef } from "@flow-dev/api/schemas/workDocument";
import type { ExecutionArtifact } from "./executionContract";
import type { ExecutionReviewRound } from "./executionReviewContract";
import type { TaskSetView } from "./taskSetContract";
import { openedDocument, openedVersion } from "./taskDocumentModel";

export type ReportRound = { number: number; reportPath: string | null; reportVersionId: string | null };
export type ExecutionRound = Pick<ExecutionReviewRound, "round" | "reportPath" | "reportVersionId">;
export type SessionDocument = { id: string; label: string; path: string; updatedAt: string; revision: string; version: string; document: WorkDocumentRef | null };
export type SessionDocumentsInput = { taskId: string; artifacts: ExecutionArtifact[]; view: TaskSetView | null; reviewRounds: readonly ReportRound[]; qaRounds: readonly ReportRound[]; executionRounds: readonly ExecutionRound[] };

type Reading = Pick<SessionDocument, "label" | "document" | "version">;

const SPEC_LABEL = "Spec";
const TASK_SET_LABEL = "Conjunto de tarefas";
const TASK_LABEL = "Tarefa";
const REVIEW_LABEL = "Revisão";
const QA_LABEL = "QA";
const EXECUTION_REVIEW_LABEL = "Revisão da execução";
const CRITERIA_LABEL = "Critérios de aceite";
const CRITERIA_PATH_PATTERN = /^docs\/specs\/[a-z0-9-]{1,60}\/criterios\.md$/;
const TASK_NUMBER_PATTERN = /task_(\d{2})\.md$/;

const fileName = (path: string) => path.split("/").at(-1) ?? path;

function latestRound(rounds: readonly ReportRound[], path: string) {
  const reported = rounds.filter((round) => round.reportPath === path && round.reportVersionId !== null);
  return reported.toSorted((left, right) => right.number - left.number)[0] ?? null;
}

function reportReading({ taskId, reviewRounds, qaRounds, executionRounds }: SessionDocumentsInput, path: string): Reading | null {
  const execution = executionRounds.map(({ round, ...report }) => ({ ...report, number: round }));
  const sources = [{ name: REVIEW_LABEL, rounds: reviewRounds }, { name: EXECUTION_REVIEW_LABEL, rounds: execution }, { name: QA_LABEL, rounds: qaRounds }];
  const found = sources.map(({ name, rounds }) => ({ name, round: latestRound(rounds, path) })).find(({ round }) => round !== null);
  if (!found?.round?.reportVersionId) return null;
  const { number, reportVersionId } = found.round;
  return { label: `${found.name} · rodada ${number}`, version: reportVersionId, document: { kind: "report", taskId, id: reportVersionId } };
}

function criteriaReading({ taskId }: SessionDocumentsInput, { id, path, versions }: ExecutionArtifact): Reading | null {
  if (!CRITERIA_PATH_PATTERN.test(path)) return null;
  return { label: CRITERIA_LABEL, version: String(versions), document: { kind: "criteria", taskId, id } };
}

function specReading({ taskId, view }: SessionDocumentsInput, artifactId: string): Reading | null {
  const spec = view?.specs.find((item) => item.artifactId === artifactId);
  return spec ? { label: SPEC_LABEL, version: spec.updatedAt, document: { kind: "spec", taskId, id: artifactId } } : null;
}

function taskReading({ taskId, view, artifacts }: SessionDocumentsInput, { id, path }: ExecutionArtifact): Reading | null {
  if (!view?.set) return null;
  const document = openedDocument({ taskId, set: view.set, artifacts, artifactId: id });
  if (!document) return null;
  const number = TASK_NUMBER_PATTERN.exec(path)?.[1];
  const label = document.kind === "tasks" ? TASK_SET_LABEL : [TASK_LABEL, number].filter(Boolean).join(" ");
  return { label, version: openedVersion({ set: view.set, artifacts, artifactId: id }), document };
}

function textReading({ path, updatedAt }: ExecutionArtifact): Reading {
  return { label: fileName(path), version: updatedAt, document: null };
}

export function sessionDocuments(input: SessionDocumentsInput): SessionDocument[] {
  const documents = input.artifacts.map((artifact) => {
    const reading = reportReading(input, artifact.path) ?? criteriaReading(input, artifact) ?? specReading(input, artifact.id) ?? taskReading(input, artifact) ?? textReading(artifact);
    return { id: artifact.id, path: artifact.path, updatedAt: artifact.updatedAt, revision: String(artifact.versions), ...reading };
  });
  return documents.toSorted((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt));
}
