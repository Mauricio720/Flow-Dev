import { inspect } from "node:util";
import { expect, it } from "vitest";
import type { CaseWorld } from "./application-map-case-support";
import { githubResponse, repository } from "./fixture";
import { callProcedure, expectAnswer, procedureWorld, PROCEDURES, type Procedure } from "./application-map-procedure-support";
import { CHAT_TEXT, ENTITY_NAME, mapState } from "./application-map-router-support";

const WRITES: readonly Procedure[] = ["send", "startReading", "retry", "confirmRemoval", "movePositions"];
const ACCESS_LOSSES: [string, (world: CaseWorld) => unknown][] = [
  ["removed from the project", (world) => world.state.permissions.remove(world.state.member.id, world.project.id)],
  ["without the repository on GitHub", (world) => world.state.fetcher.mockImplementation(async () => Response.json({ data: { node: null } }))],
];

async function rejection(work: Promise<unknown>) {
  return work.then(() => { throw new Error("The procedure should have been refused."); }, (error: Error & { code: string }) => error);
}

it.each(PROCEDURES)("V-08b answers %s to an administrator without an assignment", async (procedure) => {
  const context = await procedureWorld("admin", procedure);
  expect(await context.world.state.permissions.hasAssignment(context.world.state.admin.id, context.world.project.id)).toBe(false);
  await expectAnswer(context, procedure);
});

it.each(ACCESS_LOSSES.flatMap(([who, lose]) => PROCEDURES.map((procedure) => [procedure, who, lose] as const)))("V-08c denies %s to a person %s without leaking the map", async (procedure, _who, lose) => {
  const { world, caller, target } = await procedureWorld("member", procedure);
  await lose(world);
  const before = await mapState(world);
  const error = await rejection(callProcedure(caller, procedure, target));
  expect(error.code).toBe("NOT_FOUND");
  expect(inspect(error, { depth: 10 })).not.toContain(ENTITY_NAME);
  expect(inspect(error, { depth: 10 })).not.toContain(CHAT_TEXT);
  expect(await mapState(world)).toEqual(before);
});

const archive = (world: CaseWorld) => world.state.fetcher.mockImplementation(async (url) => githubResponse(String(url), { ...repository, archived: true }));

it.each(WRITES)("V-08d refuses %s on an archived repository without recording anything", async (procedure) => {
  const { world, caller, target } = await procedureWorld("member", procedure);
  archive(world);
  const before = await mapState(world);
  expect((await rejection(callProcedure(caller, procedure, target))).code).toBe("PRECONDITION_FAILED");
  expect(await mapState(world)).toEqual(before);
});

it("V-08d still reads an archived repository, with the reason", async () => {
  const { world, caller, target } = await procedureWorld("member", "view");
  archive(world);
  await expect(callProcedure(caller, "view", target)).resolves.toMatchObject({ changed: true, readOnlyReason: "O repositório está arquivado.", entities: [{ name: ENTITY_NAME }] });
  await expect(callProcedure(caller, "history", target)).resolves.toMatchObject({ items: [{ number: 1 }] });
  await expect(callProcedure(caller, "chat", target)).resolves.toMatchObject({ messages: [{ content: CHAT_TEXT }] });
});

it.each(["cancel", "discardRemoval"] as const)("V-08d keeps %s allowed on an archived repository", async (procedure) => {
  const context = await procedureWorld("member", procedure);
  archive(context.world);
  await expectAnswer(context, procedure);
});
