import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { ComprehensionController } from "../src/controllers/comprehensionController";
import type { SessionPrincipal } from "../src/context";
import { createComprehensionRouter } from "../src/routers/comprehension";
import { comprehensionRequests, projectAgentSettings } from "../src/infra/database/schema";
import { closeComprehensionWorld, comprehensionWorld, linkFolder, putFile, removeFile, SKILL_PATH, SKILL_TEXT, type ComprehensionWorld } from "./comprehension-service-support";

afterEach(closeComprehensionWorld);

const UNKNOWN_REQUEST = "00000000-0000-4000-8000-000000000000";

const routerOf = (world: ComprehensionWorld) => createComprehensionRouter(new ComprehensionController(world.service));
const callerOf = (world: ComprehensionWorld, actor: SessionPrincipal | null) => routerOf(world).createCaller({ principal: actor, requestId: "comprehension-test" });

async function failureBody(world: ComprehensionWorld, path: string, input: unknown) {
  const request = new Request(`http://localhost/api/trpc/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
  const response = await fetchRequestHandler({ endpoint: "/api/trpc", req: request, router: routerOf(world), createContext: () => ({ principal: world.ana, requestId: "http" }) });
  return ((await response.json()) as { error: { message: string; data: { reason: string } } }).error;
}

describe("comprehension router", () => {
  it("V-06e separates an unknown project, a member without folder and a missing session", async () => {
    const world = await comprehensionWorld();
    const callsOf = (caller: ReturnType<typeof callerOf>) => [() => caller.view(world.input), () => caller.generate(world.input), () => caller.cancel({ ...world.input, requestId: UNKNOWN_REQUEST })];
    const outsider = callerOf(world, world.carla);
    const withoutFolder = callerOf(world, world.bruno);
    const anonymous = callerOf(world, null);
    for (const call of callsOf(outsider)) await expect(call()).rejects.toMatchObject({ code: "NOT_FOUND" });
    for (const call of callsOf(withoutFolder)) await expect(call()).rejects.toMatchObject({ code: "FORBIDDEN", cause: { reason: "source_forbidden" } });
    for (const call of callsOf(anonymous)) await expect(call()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("V-06f sends each refusal reason with a message in Portuguese", async () => {
    const world = await comprehensionWorld();
    const folder = await linkFolder(world, world.ana.userId);
    const queued = await callerOf(world, world.ana).generate(world.input);
    await world.database.update(comprehensionRequests).set({ state: "running" }).where(eq(comprehensionRequests.id, queued.id));
    expect(await failureBody(world, "cancel", { ...world.input, requestId: queued.id })).toMatchObject({ message: "Este pedido não está mais na fila.", data: { reason: "request_not_queued" } });
    await world.database.insert(projectAgentSettings).values({ projectId: world.project.id, agent: "skill_human", provider: "codex", model: "gpt-retired", effort: "low", updatedBy: world.admin.userId });
    expect(await failureBody(world, "generate", world.input)).toMatchObject({ message: "O modelo salvo para o Skill Human não está disponível. Revise em Configurações.", data: { reason: "agent_settings_invalid" } });
    await putFile(folder, SKILL_PATH, `${SKILL_TEXT}${"a".repeat(200 * 1024)}`);
    expect(await failureBody(world, "generate", world.input)).toMatchObject({ message: "Este arquivo passa de 200 KB.", data: { reason: "source_too_large" } });
    await removeFile(folder, SKILL_PATH);
    expect(await failureBody(world, "generate", world.input)).toMatchObject({ message: "Este arquivo não existe mais", data: { reason: "source_missing" } });
  });
});
