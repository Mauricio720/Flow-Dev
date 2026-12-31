import { sql, eq } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import { mapChatMessages, mapChatRequests, mapEntities } from "../src/infra/database/schema";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { createMapChangeService } from "../src/infra/applicationMapComposition";
import type { MapAgentOutput } from "../src/application/application-map/mapOperations";
import { applicationMapWorld } from "./application-map-support";

const CREATION: MapAgentOutput = { kind: "changes", message: "Criei API.", operations: [{ op: "create_entity", ref: "api", parent: null, fields: { type: "backend", name: "API", technology: null, responsibility: null, state: null, codeRefs: [] } }] };
const ANSWER: MapAgentOutput = { kind: "answer", message: "O mapa está vazio.", operations: [] };

describe("application map cancellation during a write", () => {
  it.each([["changes", CREATION], ["answer", ANSWER]])("writes nothing for %s when the cancellation commits first", async (_, output) => {
    const world = await applicationMapWorld();
    const { database } = world.state;
    await world.service.send(world.ana, { projectId: world.project.id, requestKey: "race", message: "Crie API", levelId: null, selected: null });
    const claim = (await new DrizzleMapChatWorkerDao(database).claim("host-ana"))!;
    const locked = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    const cancelling = database.transaction(async (tx) => {
      await tx.update(mapChatRequests).set({ state: "cancelled", leaseUntil: null }).where(eq(mapChatRequests.id, claim.requestId));
      locked.resolve();
      await release.promise;
    });
    await locked.promise;
    const service = createMapChangeService(database, { repositories: { requireWrite: async () => ({}) } });
    const applying = service.apply({ claim, references: [], choice: { provider: "claude", model: "sonnet", effort: "medium" }, output });
    await vi.waitFor(async () => expect(await database.execute(sql`select 1 from pg_stat_activity where datname = current_database() and wait_event_type = 'Lock'`)).not.toHaveLength(0));
    release.resolve();
    await cancelling;
    expect(await applying).toBe("stale");
    expect(await database.select().from(mapEntities)).toEqual([]);
    expect((await database.select().from(mapChatRequests))[0]?.state).toBe("cancelled");
    expect((await database.select().from(mapChatMessages)).map((row) => row.role)).toEqual(["user"]);
  });
});
