import { afterEach, describe, expect, it } from "vitest";
import { issueDeletionOperations, taskMachines } from "../src/infra/database/schema";
import { closeIssueDeletion, issueDeletionFixture, seedTask } from "./issue-deletion-support";
import { CASA } from "./two-machines-support";

afterEach(closeIssueDeletion);

describe("V-03f deleting an issue whose work belongs to another machine", () => {
  it("V-03f accepts the request as before", async () => {
    const fixture = await issueDeletionFixture();
    const { database, project } = fixture;
    const member = fixture.member!;
    const taskId = await seedTask(database, { projectId: project.id, authorUserId: member.id });
    await database.insert(taskMachines).values({ taskId, hostId: CASA, assignedBy: member.id });
    const target = { kind: "task" as const, projectId: project.id, taskId };
    const preview = await fixture.caller(member.id).preview(target);
    const started = await fixture.caller(member.id).start({ target, fingerprint: preview.fingerprint, requestKey: crypto.randomUUID() });
    expect(await database.select().from(issueDeletionOperations)).toMatchObject([{ id: started.operationId, taskId }]);
  });
});
