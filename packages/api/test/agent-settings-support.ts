import { afterEach, expect } from "vitest";
import { TRPCError } from "@trpc/server";
import { fixture, type Fixture } from "./fixture";
import { createProjectsRouter } from "../src/routers/projects";
import { AgentSettingsController } from "../src/controllers/agentSettingsController";
import { AgentSettingsService } from "../src/application/services/projects/agentSettingsService";
import { DrizzleAgentSettingsDao } from "../src/infra/database/dao/projects/drizzleAgentSettingsDao";

let state: Fixture | undefined;
afterEach(async () => { await state?.close(); state = undefined; });

export async function setup() {
  state = await fixture();
  const project = await state.project();
  const service = new AgentSettingsService(new DrizzleAgentSettingsDao(state.database), state.dao, state.permissions);
  const router = createProjectsRouter(state.controller, new AgentSettingsController(service));
  const caller = (userId: string) => router.createCaller({ principal: { userId }, requestId: "integration" });
  await state.permissions.assign(state.member.id, project.id, state.admin.id);
  return { state, project, caller };
}

export const planningCodex = { agent: "planning" as const, provider: "codex" as const, model: "gpt-6.1-sol", effort: "medium" as const, expectedVersion: 0 };

export async function failureOf(promise: Promise<unknown>) {
  const error = await promise.then(() => null, (caught: unknown) => caught);
  expect(error).toBeInstanceOf(TRPCError);
  return error as TRPCError;
}
