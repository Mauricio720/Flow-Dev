import { describe, expect, it } from "vitest";
import { artifactOf } from "@/test/execution";
import { MANIFEST_ID, setOf, specOf, taskOf, viewOf } from "@/test/taskSet";
import { sessionDocuments, type SessionDocumentsInput } from "./sessionDocumentsModel";

const TASK_ID = "task";
const SPEC = artifactOf({ updatedAt: "2026-11-22T10:00:00.000Z" });
const MANIFEST = artifactOf({ id: MANIFEST_ID, path: "docs/specs/login/_tasks.md", updatedAt: "2026-11-22T11:00:00.000Z" });
const TASK = artifactOf({ id: taskOf("01").artifactId!, path: "docs/specs/login/task_01.md", updatedAt: "2026-11-22T12:00:00.000Z" });
const REVIEW = artifactOf({ id: "review", path: "docs/revisao.md", updatedAt: "2026-11-22T13:00:00.000Z" });
const QA = artifactOf({ id: "qa", path: "docs/qa.md", updatedAt: "2026-11-22T14:00:00.000Z" });
const NOTES = artifactOf({ id: "notes", path: "docs/notas.md", updatedAt: "2026-11-22T15:00:00.000Z" });

function documentsOf(patch: Partial<SessionDocumentsInput> = {}) {
  return sessionDocuments({ taskId: TASK_ID, artifacts: [SPEC, MANIFEST, TASK, REVIEW, QA, NOTES], view: viewOf(setOf([taskOf("01")]), [specOf()]), reviewRounds: [], qaRounds: [], executionRounds: [], ...patch });
}

describe("CA-06 session documents", () => {
  it("lists every document from the newest to the oldest with the right reading", () => {
    const documents = documentsOf({
      reviewRounds: [{ number: 1, reportPath: REVIEW.path, reportVersionId: "v1" }, { number: 2, reportPath: REVIEW.path, reportVersionId: "v2" }],
      qaRounds: [{ number: 1, reportPath: QA.path, reportVersionId: "v3" }],
    });
    expect(documents.map((item) => [item.label, item.document])).toEqual([
      ["notas.md", null],
      ["QA · rodada 1", { kind: "report", taskId: TASK_ID, id: "v3" }],
      ["Revisão · rodada 2", { kind: "report", taskId: TASK_ID, id: "v2" }],
      ["Tarefa 01", { kind: "task", taskId: TASK_ID, id: TASK.id }],
      ["Conjunto de tarefas", { kind: "tasks", taskId: TASK_ID }],
      ["Spec", { kind: "spec", taskId: TASK_ID, id: SPEC.id }],
    ]);
  });

  it("opens in text what has no experience: a report without a captured version and files before the task set is read", () => {
    const documents = documentsOf({ artifacts: [REVIEW, SPEC], view: null, reviewRounds: [{ number: 1, reportPath: REVIEW.path, reportVersionId: null }] });
    expect(documents.map((item) => [item.label, item.document])).toEqual([["revisao.md", null], ["spec.md", null]]);
  });

  it("changes the revision when the file gets a new version", () => {
    const [first] = documentsOf({ artifacts: [SPEC] });
    const [second] = documentsOf({ artifacts: [{ ...SPEC, versions: 2 }] });
    expect(first!.revision).not.toBe(second!.revision);
  });

  it("CA-20 names the criteria and the execution review and keeps other files in text", () => {
    const criteria = artifactOf({ id: "criteria", path: "docs/specs/login/criterios.md", versions: 3, updatedAt: "2026-11-22T16:00:00.000Z" });
    const stray = artifactOf({ id: "stray", path: "docs/criterios.md", updatedAt: "2026-11-22T09:00:00.000Z" });
    const executionRounds = [{ round: 1, reportPath: REVIEW.path, reportVersionId: "v1" }, { round: 2, reportPath: REVIEW.path, reportVersionId: "v2" }];
    const documents = documentsOf({ artifacts: [criteria, REVIEW, stray], view: null, executionRounds });
    expect(documents.map((item) => [item.label, item.document, item.version])).toEqual([
      ["Critérios de aceite", { kind: "criteria", taskId: TASK_ID, id: "criteria" }, "3"],
      ["Revisão da execução · rodada 2", { kind: "report", taskId: TASK_ID, id: "v2" }, "v2"],
      ["criterios.md", null, stray.updatedAt],
    ]);
  });
});
