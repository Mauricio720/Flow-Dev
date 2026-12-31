import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { githubRepositoryAuthorizations, mapChatRequests, mapEntities, projects } from "../src/infra/database/schema";
import { githubResponse, repository } from "./fixture";
import { changes, consultProject, readEntity, readFile, readingWorld, searchFiles, startReading } from "./project-reading-support";

type Visibility = typeof repository.visibility;

async function withoutAuthorization(visibility: Visibility, options: { archived?: boolean } = {}) {
  const consulted: string[] = [];
  const context = await readingWorld({ answer: (request) => consultProject(request, async (client) => {
    consulted.push(await readFile(client, "src/web/page.tsx"), await searchFiles(client, "server"));
    return changes([readEntity("API", { path: "src/api/server.ts" })]);
  }) });
  const { state } = context.world;
  await state.database.delete(githubRepositoryAuthorizations).where(eq(githubRepositoryAuthorizations.userId, context.world.ana.userId));
  await state.database.update(projects).set({ repositoryVisibility: visibility });
  const identity = { ...repository, visibility, archived: false };
  state.fetcher.mockImplementation(async (url) => githubResponse(String(url), identity));
  const archive = () => state.fetcher.mockImplementation(async (url) => githubResponse(String(url), { ...identity, archived: true }));
  if (options.archived) archive();
  return { ...context, consulted, archive };
}

describe("project reading without a GitHub authorization", () => {
  it("CA-17 reads a public repository and saves the map without sending a credential", async () => {
    const { world, worker, github, consulted } = await withoutAuthorization("public");
    await startReading(world);
    await worker.tick();
    expect(await world.state.database.select().from(mapChatRequests)).toMatchObject([{ state: "done", reason: null }]);
    expect(await world.state.database.select().from(mapEntities)).toMatchObject([{ name: "API", state: "identified" }]);
    expect(consulted.map((answer) => JSON.parse(answer).status)).toEqual(["done", "done"]);
    expect(github.mock.calls.length).toBeGreaterThan(0);
    for (const [, init] of github.mock.calls) expect(init?.headers).not.toHaveProperty("authorization");
  });

  it("CA-17 lists the files of the commit once, no matter how many searches run", async () => {
    const { world, worker, github } = await withoutAuthorization("public");
    await startReading(world);
    await worker.tick();
    const paths = github.mock.calls.map(([url]) => new URL(String(url)).pathname);
    expect(paths.filter((path) => path.includes("/git/trees/"))).toHaveLength(1);
    expect(paths).not.toContain("/search/code");
  });

  it.each<Visibility>(["private", "internal"])("CA-17 refuses a repository with %s visibility", async (visibility) => {
    const { world, worker, github, requests } = await withoutAuthorization(visibility);
    await startReading(world).catch(() => undefined);
    await worker.tick();
    expect(github).not.toHaveBeenCalled();
    expect(requests).toEqual([]);
    expect(await world.state.database.select().from(mapEntities)).toEqual([]);
  });

  it("CA-17 refuses the reading of a public repository archived before or after the request", async () => {
    const before = await withoutAuthorization("public", { archived: true });
    await expect(startReading(before.world)).rejects.toThrow();
    const after = await withoutAuthorization("public");
    await startReading(after.world);
    after.archive();
    await after.worker.tick();
    expect(after.requests).toEqual([]);
    expect(await after.world.state.database.select().from(mapChatRequests)).toMatchObject([{ state: "failed", reason: "repository_archived" }]);
  });
});
