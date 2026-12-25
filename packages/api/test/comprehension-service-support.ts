import { execFileSync } from "node:child_process";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { and, eq } from "drizzle-orm";
import type { ExperienceContent } from "../src/application/comprehension/experienceContent";
import type { ComprehensionClaim } from "../src/application/database/dao/comprehensionWorkerDao";
import { DrizzleComprehensionDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionDao";
import { DrizzleComprehensionWorkerDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionWorkerDao";
import { DrizzleLocalCheckoutDao } from "../src/infra/database/dao/projects/drizzleLocalCheckoutDao";
import { createComprehensionService, type ComprehensionOptions } from "../src/infra/comprehensionComposition";
import { comprehensionExperiences, comprehensionImages, comprehensionRequests, users } from "../src/infra/database/schema";
import { fixture, type Fixture } from "./fixture";
import { cleanGuideFolders, guideFolder } from "./skill-human-support";

export const HOST_ID = "notebook:ana";
export const SKILL_PATH = ".agents/skills/demo/SKILL.md";
export const SKILL_TEXT = "---\nname: demo\ndescription: Demo\n---\n# Demo\n\nSempre rode os testes.\n";
export const SKILL_REF = Buffer.from(SKILL_PATH).toString("base64url");

let state: Fixture | undefined;

export async function closeComprehensionWorld() {
  await state?.close();
  state = undefined;
  await cleanGuideFolders();
}

export async function comprehensionWorld(options: ComprehensionOptions = {}) {
  state = await fixture();
  const project = await state.project();
  const [bruno, carla] = await state.database.insert(users).values([{ name: "Bruno", email: "bruno@test.invalid" }, { name: "Carla", email: "carla@test.invalid" }]).returning();
  for (const user of [state.member, bruno!]) await state.permissions.assign(user.id, project.id, state.admin.id);
  const database = state.database;
  const service = createComprehensionService(database, { hostId: HOST_ID, ...options });
  const world = { state, database, project, service, ana: { userId: state.member.id }, bruno: { userId: bruno!.id }, carla: { userId: carla!.id }, admin: { userId: state.admin.id } };
  return { ...world, input: { projectId: project.id, sourceType: "project-guide", ref: SKILL_REF } };
}

export type ComprehensionWorld = Awaited<ReturnType<typeof comprehensionWorld>>;

export async function linkFolder(world: ComprehensionWorld, userId: string, files: Record<string, string> = { [SKILL_PATH]: SKILL_TEXT }) {
  const folder = await guideFolder();
  execFileSync("git", ["remote", "add", "origin", "git@github.com:acme/private.git"], { cwd: folder });
  for (const [path, text] of Object.entries(files)) await putFile(folder, path, text);
  await new DrizzleLocalCheckoutDao(world.database, HOST_ID).save({ userId, projectId: world.project.id, path: folder, verifiedAt: new Date() });
  return folder;
}

export async function putFile(folder: string, path: string, text: string) {
  await mkdir(dirname(join(folder, path)), { recursive: true });
  await writeFile(join(folder, path), text);
}

export function removeFile(folder: string, path: string) {
  return rm(join(folder, path));
}

export function experienceContent(statement = "Rode os testes.", illustrations: string[] = []): ExperienceContent {
  const unit = { id: "u1", role: "rules", statement, kind: "rule" as const, force: "obligation" as const, conditions: [], exceptions: [], basis: "explicit" as const, evidence: [{ path: "SKILL.md", excerpt: "Sempre rode os testes." }] };
  const drawings = illustrations.map((key) => ({ id: key, depth: "functional" as const, title: key, unitIds: ["u1"], type: "illustration" as const, key, purpose: `Explicar ${key}`, scene: `Cena ${key}` }));
  return { version: 1, units: [unit], blocks: [{ id: "b1", depth: "overview", title: "Regra", unitIds: ["u1"], type: "text", body: statement }, ...drawings] };
}

export async function completeQueuedText(world: ComprehensionWorld, content = experienceContent()) {
  const claim = (await new DrizzleComprehensionWorkerDao(world.database).claim({ hostId: HOST_ID, kind: "text" }))!;
  await seedLegacyExperience(world, claim, content);
  return claim;
}

async function seedLegacyExperience(world: ComprehensionWorld, claim: ComprehensionClaim, content: ExperienceContent) {
  const { experienceId, projectId, sourceType, sourceRef, requestedBy } = claim;
  const report = { requiredUnits: 1, discardedUnits: 0, missingRoles: [], uncovered: [], unread: [], locations: {} };
  await world.database.update(comprehensionExperiences).set({ content, report, contractVersion: 1, agent: "claude", model: "sonnet", effort: "low", generatedAt: new Date() }).where(eq(comprehensionExperiences.id, experienceId));
  const drawings = content.blocks.flatMap((block) => block.type === "illustration" ? [{ experienceId, sourceType, sourceRef, kind: "illustration", illustrationKey: block.key, hostId: HOST_ID, requestedBy }] : []);
  if (drawings.length) await world.database.insert(comprehensionRequests).values(drawings);
  await new DrizzleComprehensionDao(world.database).recordOpening({ userId: requestedBy!, projectId, sourceType, sourceRef }, experienceId);
  await world.database.update(comprehensionRequests).set({ state: "ready", finishedAt: new Date(), leaseUntil: null }).where(eq(comprehensionRequests.id, claim.requestId));
}

export async function dropIllustrationRequests(world: ComprehensionWorld, experienceId: string) {
  await world.database.delete(comprehensionRequests).where(and(eq(comprehensionRequests.experienceId, experienceId), eq(comprehensionRequests.kind, "illustration")));
}

export async function seedImage(world: ComprehensionWorld, experienceId: string, key: string) {
  const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 7]);
  const [row] = await world.database.insert(comprehensionImages).values({ experienceId, illustrationKey: key, altText: `Imagem ${key}`, sizeBytes: bytes.length, sha256: "0".repeat(64), content: bytes }).returning({ id: comprehensionImages.id });
  return { id: row!.id, bytes };
}
