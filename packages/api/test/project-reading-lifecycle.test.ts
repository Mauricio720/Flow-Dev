import { eq, sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { mapChatRequests, mapEntities, mapRevisions, projectMaps } from "../src/infra/database/schema";
import { cliRunner, fakeCliHome, PROVIDER_CHOICE, PROVIDERS, scenario, useChoice } from "./application-map-cli-support";
import { changes, readEntity, readingWorld, startReading } from "./project-reading-support";

describe("project reading lifecycle", () => {
  it.each(PROVIDERS)("CA-05 reads with the System Design agent chosen in the settings, through %s", async (provider) => {
    const home = await fakeCliHome();
    await scenario(home, { [provider]: { mode: "answer", value: changes([readEntity("API")]) } });
    const { world, worker } = await readingWorld({ runner: cliRunner(home) });
    await useChoice(world, PROVIDER_CHOICE[provider]);
    await startReading(world);
    await worker.tick();
    expect(await world.state.database.select().from(mapChatRequests)).toMatchObject([{ state: "done", ...PROVIDER_CHOICE[provider] }]);
    expect(await world.state.database.select().from(mapEntities)).toMatchObject([{ name: "API" }]);
  });

  it("CA-05 runs only on the machine of the request", async () => {
    const { world, worker, workerFor, requests } = await readingWorld();
    await startReading(world);
    await workerFor("host-bruno").tick();
    expect(requests).toEqual([]);
    await worker.tick();
    expect(requests).toHaveLength(1);
  });

  it("CA-05 saves nothing when the person cancels during the reading", async () => {
    const context = await readingWorld({ answer: async () => {
      const [request] = await context.world.state.database.select().from(mapChatRequests);
      await context.caller.cancel({ projectId: context.world.project.id, requestId: request!.id });
      return changes([readEntity("API")]);
    } });
    await startReading(context.world);
    await context.worker.tick();
    expect(await context.world.state.database.select().from(mapChatRequests)).toMatchObject([{ state: "cancelled" }]);
    expect(await context.world.state.database.select().from(mapEntities)).toEqual([]);
  });

  it("CA-05 repeats a failed reading as a reading", async () => {
    const answers: unknown[] = [{ invalido: true }, changes([readEntity("API")])];
    const { world, worker, caller, requests } = await readingWorld({ answer: () => answers.shift() });
    const first = await startReading(world);
    await worker.tick();
    expect(await world.state.database.select().from(mapChatRequests)).toMatchObject([{ state: "failed", reason: "invalid_output" }]);
    await expect(caller.retry({ projectId: world.project.id, requestId: first.requestId, requestKey: "de-novo" })).resolves.toMatchObject({ context: { kind: "project_reading" } });
    await worker.tick();
    expect(requests.every((request) => request.context !== undefined)).toBe(true);
    expect(await world.state.database.select().from(mapEntities)).toMatchObject([{ name: "API" }]);
  });

  it("CA-07 saves nothing of the reading when another transaction adds an entity first", async () => {
    const release = Promise.withResolvers<void>();
    const saved = { other: Promise.resolve() };
    const context = await readingWorld({ answer: async () => {
      const locked = Promise.withResolvers<void>();
      saved.other = context.world.state.database.transaction(async (tx) => {
        const [map] = await tx.select().from(projectMaps).where(eq(projectMaps.projectId, context.world.project.id)).for("update");
        await tx.insert(mapEntities).values({ mapId: map!.id, type: "backend", name: "De outra pessoa" });
        locked.resolve();
        await release.promise;
      });
      await locked.promise;
      return changes([readEntity("API"), readEntity("Web")]);
    } });
    const { database } = context.world.state;
    const { requestId } = await startReading(context.world);
    const reading = context.worker.tick();
    await vi.waitFor(async () => expect(await database.execute(sql`select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`)).not.toHaveLength(0), { timeout: 5_000 });
    release.resolve();
    await Promise.all([saved.other, reading]);
    expect(await database.select().from(mapEntities)).toMatchObject([{ name: "De outra pessoa" }]);
    expect(await database.select().from(mapRevisions)).toEqual([]);
    expect(await database.select().from(mapChatRequests)).toMatchObject([{ state: "failed", reason: "map_not_empty" }]);
    await expect(context.caller.retry({ projectId: context.world.project.id, requestId, requestKey: "de-novo" })).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
