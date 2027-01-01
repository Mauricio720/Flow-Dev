import { test as base, type Page } from "@playwright/test";
import postgres, { type Sql } from "postgres";
import { E2E_SKIP_REASON, e2eConfigured, e2eDatabaseUrl } from "./environment";
import { MapIssueSeed } from "./mapIssueSeed";
import { MapSeed } from "./mapSeed";
import { ProjectSeed, type SeededUser } from "./seed";
import { WorkMachineSeed } from "./workMachineSeed";
import { WorkSeed } from "./workSeed";
import { signIn } from "./session";

type ProjectFixtures = { seed: ProjectSeed; workSeed: WorkSeed; machineSeed: WorkMachineSeed; mapSeed: MapSeed; mapIssueSeed: MapIssueSeed; db: Sql; signInAs: (page: Page, user: SeededUser) => Promise<void> };

export const test = base.extend<ProjectFixtures>({
  seed: async ({}, provide) => {
    base.skip(!e2eConfigured, E2E_SKIP_REASON);
    const sql = postgres(e2eDatabaseUrl ?? "", { max: 1 });
    const seed = new ProjectSeed(sql);
    await provide(seed);
    await seed.cleanup();
    await sql.end();
  },
  workSeed: async ({}, provide) => {
    base.skip(!e2eConfigured, E2E_SKIP_REASON);
    const sql = postgres(e2eDatabaseUrl ?? "", { max: 1 });
    const work = new WorkSeed(sql);
    await provide(work);
    await work.cleanup();
    await sql.end();
  },
  machineSeed: async ({ db }, provide) => {
    await provide(new WorkMachineSeed(db));
  },
  mapSeed: async ({ db }, provide) => {
    await provide(new MapSeed(db));
  },
  mapIssueSeed: async ({ db }, provide) => {
    await provide(new MapIssueSeed(db));
  },
  db: async ({}, provide) => {
    base.skip(!e2eConfigured, E2E_SKIP_REASON);
    const sql = postgres(e2eDatabaseUrl ?? "", { max: 1 });
    await provide(sql);
    await sql.end();
  },
  signInAs: async ({ baseURL }, provide) => {
    await provide((page, user) => signIn(page.context(), user.sessionToken, baseURL ?? ""));
  },
});

export { expect } from "@playwright/test";
