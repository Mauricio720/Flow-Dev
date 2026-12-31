import { describe, expect, it, vi } from "vitest";
import { createMapChatService } from "../src/infra/applicationMapComposition";
import { DrizzleMapChatWorkerDao } from "../src/infra/database/dao/application-map/drizzleMapChatWorkerDao";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { applicationMapWorld } from "./application-map-support";

vi.mock("../src/infra/repositoryAccessFactory", () => ({ createRepositoryAccessService: () => ({ requireRead: async () => ({}), requireWrite: async () => ({}) }) }));

describe("application map machine", () => {
  it("leaves a request of the composed service for the worker of this machine", async () => {
    const world = await applicationMapWorld();
    const service = createMapChatService(world.state.database);
    const request = await service.send(world.ana, { projectId: world.project.id, requestKey: "host", message: "Crie API", levelId: null, selected: null });
    const claim = await new DrizzleMapChatWorkerDao(world.state.database).claim(machineIdentity());
    expect(claim).toMatchObject({ requestId: request.requestId, message: "Crie API" });
  });
});
