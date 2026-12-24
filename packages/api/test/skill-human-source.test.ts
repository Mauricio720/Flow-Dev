import { afterEach, describe, expect, it } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ProjectAccessService } from "../src/application/services/access/projectAccessService";
import { VerifiedCheckoutReader } from "../src/application/services/projects/verifiedCheckoutReader";
import { ProjectGuideCatalog } from "../src/application/services/skill-human/projectGuideCatalog";
import { ProjectGuideSource } from "../src/application/services/skill-human/projectGuideSource";
import { DrizzleAccessDao } from "../src/infra/database/dao/drizzleAccessDao";
import { DrizzleLocalCheckoutDao } from "../src/infra/database/dao/projects/drizzleLocalCheckoutDao";
import { DrizzleProjectDao } from "../src/infra/database/dao/projects/drizzleProjectDao";
import { FsGuideFolderReader } from "../src/infra/skill-human/fsGuideFolderReader";
import { cleanGuideFolders, guideFolder } from "./skill-human-support";
import { closeTaskFixture, taskFixture } from "./task-api-support";

afterEach(async () => { await closeTaskFixture(); await cleanGuideFolders(); });

describe("ProjectGuideSource", () => {
  it("resolves a member source from their verified local folder and rejects refs outside the catalog", async () => {
    const setup = await taskFixture();
    const root = await guideFolder();
    await put(root, "AGENTS.md", "Project guidance.");
    await new DrizzleLocalCheckoutDao(setup.database).save({ userId: setup.ownerId, projectId: setup.project.id, path: root, verifiedAt: new Date() });
    const source = makeSource(setup.database);
    const items = await source.list({ userId: setup.ownerId }, setup.project.id);
    expect(items.map((item) => item.name)).toEqual(["AGENTS.md"]);
    expect((await source.resolve({ userId: setup.ownerId }, { projectId: setup.project.id, ref: items[0]!.ref })).files).toEqual([{ path: "AGENTS.md", text: "Project guidance." }]);
    await expect(source.resolve({ userId: setup.ownerId }, { projectId: setup.project.id, ref: Buffer.from("package.json").toString("base64url") })).rejects.toMatchObject({ reason: "source_missing" });
  });

  it("refuses members without a checkout and leaves unavailable project errors intact", async () => {
    const setup = await taskFixture();
    const source = makeSource(setup.database);
    await expect(source.list({ userId: setup.ownerId }, setup.project.id)).rejects.toMatchObject({ reason: "source_forbidden" });
    await expect(source.list({ userId: setup.ownerId }, "00000000-0000-4000-8000-000000000000")).rejects.toThrow();
  });
});

function makeSource(database: Awaited<ReturnType<typeof taskFixture>>["database"]) {
  const access = new ProjectAccessService(new DrizzleProjectDao(database), new DrizzleAccessDao(database));
  const checkouts = new VerifiedCheckoutReader({ checkouts: new DrizzleLocalCheckoutDao(database), verifier: { verify: async (path: string) => ({ path, branch: "main", detachedSha: null, dirty: false }) } });
  return new ProjectGuideSource(access, checkouts, new ProjectGuideCatalog(new FsGuideFolderReader()));
}

async function put(root: string, path: string, text: string) {
  const fullPath = join(root, path);
  await mkdir(join(fullPath, ".."), { recursive: true });
  await writeFile(fullPath, text);
}
