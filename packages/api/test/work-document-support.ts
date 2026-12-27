import { asc, eq } from "drizzle-orm";
import { ComprehensionRegistry } from "../src/application/comprehension/comprehensionRegistry";
import { DOCUMENT_PROFILES } from "../src/application/comprehension/profiles";
import { manifestWith } from "../src/application/services/tasks-set/manifestFixture";
import { createComprehensionService } from "../src/infra/comprehensionComposition";
import { taskArtifactVersions, taskArtifacts, comprehensionExperiences, comprehensionRequests, taskReviewCycles, taskReviewRounds, users } from "../src/infra/database/schema";
import { createWorkDocumentSource } from "../src/infra/workDocumentComposition";
import { WORK_DOCUMENT_SOURCE, workDocumentRef, type WorkDocumentRef } from "../src/schemas/workDocument";
import { readingUnit, steppedCompositionOf } from "./comprehension-knowledge-support";
import { HOST_ID } from "./comprehension-service-support";
import { answer } from "./comprehension-worker-support";
import { publishedTask } from "./planning-support";

export const FOLDER = "docs/specs/login";
export const SPEC_PATH = `${FOLDER}/spec.md`;
export const SPEC_TEXT = "# Login\n\nSempre rode os testes.\n";

export type SavedVersion = { path: string; skill: string; content: string; at?: string };
export type DocumentWorld = Awaited<ReturnType<typeof documentWorld>>;
type Work = { taskId: string; projectId: string };

export async function documentWorld() {
  const setup = await publishedTask();
  const { database, project } = setup;
  const [reader, stranger] = await database.insert(users).values([{ name: "Leitora", email: "leitora@test.invalid" }, { name: "Estranha", email: "estranha@test.invalid" }]).returning();
  await setup.permissions.assign(reader!.id, project.id, setup.readerId);
  for (const user of [reader!, stranger!]) await setup.authorize(user.id);
  const source = createWorkDocumentSource(database, setup.repositoryAccess);
  const service = createComprehensionService(database, { hostId: HOST_ID, registry: new ComprehensionRegistry([source], DOCUMENT_PROFILES) });
  const work = { taskId: setup.taskId, projectId: project.id };
  return { setup, database, project, service, source, work, owner: { userId: setup.ownerId }, reader: { userId: reader!.id }, stranger: { userId: stranger!.id } };
}

export async function saveVersion(world: Pick<DocumentWorld, "database" | "work">, { path, skill, content, at }: SavedVersion, work: Work = world.work) {
  const [found] = (await world.database.select().from(taskArtifacts).where(eq(taskArtifacts.taskId, work.taskId))).filter((row) => row.relativePath === path);
  const [artifact] = found ? [found] : await world.database.insert(taskArtifacts).values({ ...work, relativePath: path }).returning();
  const version = artifact!.latestVersion + 1;
  const [row] = await world.database.insert(taskArtifactVersions).values({ artifactId: artifact!.id, version, skill, content, sha256: String(version).padEnd(64, "0"), byteSize: 1, trigger: "stop", capturedAt: at ? new Date(at) : new Date() }).returning();
  await world.database.update(taskArtifacts).set({ latestVersion: version }).where(eq(taskArtifacts.id, artifact!.id));
  return { artifactId: artifact!.id, versionId: row!.id };
}

export const saveSpec = (world: Pick<DocumentWorld, "database" | "work">, content = SPEC_TEXT, work?: Work) => saveVersion(world, { path: SPEC_PATH, skill: "spec-writer", content }, work);

export async function saveTasks(world: Pick<DocumentWorld, "database" | "work">, tasks: Record<string, string>, skill = "spec-to-tasks") {
  const manifest = await saveVersion(world, { path: `${FOLDER}/_tasks.md`, skill, content: manifestWith({ ids: Object.keys(tasks) }) });
  const saved: Record<string, string> = {};
  for (const [id, content] of Object.entries(tasks)) saved[id] = (await saveVersion(world, { path: `${FOLDER}/${id}.md`, skill, content })).artifactId;
  return { manifestId: manifest.artifactId, tasks: saved };
}

export const CRITERIA_PATH = `${FOLDER}/criterios.md`;
export const saveCriteria = (world: Pick<DocumentWorld, "database" | "work">, content = "# Critérios\n", work?: Work) => saveVersion(world, { path: CRITERIA_PATH, skill: "direct-executor", content }, work);

export async function saveReport(world: DocumentWorld, kind: "review" | "qa" | "regression", content = "# Relatório\n") {
  const { database, work } = world;
  const path = `${FOLDER}/reviews/${kind}-001.md`;
  const { versionId } = await saveVersion(world, { path, skill: "spec-conformance", content });
  const [cycle] = await database.insert(taskReviewCycles).values({ ...work, hostId: HOST_ID, startedBy: world.owner.userId, requestKey: crypto.randomUUID(), reviewerAgent: "claude", reviewerModel: "opus", reviewerEffort: "max", executorAgent: "claude", executorModel: "sonnet", executorEffort: "high", tasksFolder: FOLDER, partial: false, kind, state: "approved" }).returning();
  await database.insert(taskReviewRounds).values({ cycleId: cycle!.id, number: 1, verdict: "approved", reportPath: path, reportVersionId: versionId });
  return { path, versionId };
}

export const inputOf = (world: Pick<DocumentWorld, "work">, document: WorkDocumentRef) => ({ projectId: world.work.projectId, sourceType: WORK_DOCUMENT_SOURCE, ref: workDocumentRef(document) });

export const specInput = (world: Pick<DocumentWorld, "work">, artifactId: string) => inputOf(world, { kind: "spec", taskId: world.work.taskId, id: artifactId });

export function requestsOf(world: Pick<DocumentWorld, "database">) {
  return world.database.select().from(comprehensionRequests).orderBy(asc(comprehensionRequests.createdAt));
}

export async function sourceTextsOf(world: Pick<DocumentWorld, "database">) {
  const rows = await world.database.select({ state: comprehensionRequests.state, ref: comprehensionRequests.sourceRef, files: comprehensionExperiences.sourceFiles }).from(comprehensionRequests).innerJoin(comprehensionExperiences, eq(comprehensionExperiences.id, comprehensionRequests.experienceId)).orderBy(asc(comprehensionRequests.createdAt));
  return rows.map(({ state, ref, files }) => ({ state, ref, text: (files as { files: { text: string }[] }).files.map(({ text }) => text).join("") }));
}

export function specStages(statement = "Rode os testes.") {
  const unit = { ...readingUnit(statement, "Sempre rode os testes."), evidence: [{ path: "spec.md", excerpt: "Sempre rode os testes." }] };
  return { reading: [answer({ units: [unit] })], composing: [answer(steppedCompositionOf(statement))] };
}
