import { afterEach } from "vitest";
import { MapChatService } from "../src/application/services/application-map/mapChatService";
import { DrizzleMapChatDao } from "../src/infra/database/dao/application-map/drizzleMapChatDao";
import { fixture, repository, type Fixture } from "./fixture";

let state: Fixture | undefined;
afterEach(async () => { await state?.close(); state = undefined; });

export async function applicationMapWorld(hostId = "host-ana") {
  state = await fixture();
  const project = await state.project();
  await state.permissions.assign(state.member.id, project.id, state.admin.id);
  const dao = new DrizzleMapChatDao(state.database, () => new Date("2026-12-30T12:00:00.000Z"));
  const access = { requireRead: async () => repository, requireWrite: async () => repository };
  const service = new MapChatService(dao, access, () => hostId);
  return { state, project, dao, service, ana: { userId: state.member.id }, admin: { userId: state.admin.id } };
}

export function otherRepository() {
  return { ...repository, githubId: "203", nodeId: "R_203", name: "second" };
}
