import { expect, it } from "vitest";
import { mapCaseWorld } from "./application-map-case-support";
import { callProcedure } from "./application-map-procedure-support";
import { mapState, realCaller, seedPersonMap } from "./application-map-router-support";

async function otherPerson() {
  const world = await mapCaseWorld();
  const seed = await seedPersonMap(world, world.ana.userId, { queued: true });
  return { world, target: { ...seed, projectId: world.project.id }, bruno: realCaller(world, world.admin.userId) };
}

it("V-08e shows another person none of the conversation, not even to an administrator", async () => {
  const { target, bruno } = await otherPerson();
  await expect(bruno.chat({ projectId: target.projectId })).resolves.toEqual({ messages: [], requests: [], nextCursor: null, active: null, removal: null });
});

it.each(["cancel", "retry", "confirmRemoval", "discardRemoval"] as const)("V-08e answers NOT_FOUND to %s of another person's request and changes nothing", async (procedure) => {
  const { world, target, bruno } = await otherPerson();
  const before = await mapState(world);
  await expect(callProcedure(bruno, procedure, target)).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(await mapState(world)).toEqual(before);
});
