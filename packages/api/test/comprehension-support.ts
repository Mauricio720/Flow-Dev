import { closeTaskFixture, taskFixture } from "./task-api-support";
import { DrizzleComprehensionDao } from "../src/infra/database/dao/comprehension/drizzleComprehensionDao";

export async function comprehensionSetup() {
  const fixture = await taskFixture();
  const dao = new DrizzleComprehensionDao(fixture.database);
  const textRequest = { projectId: fixture.project.id, profile: "skill", sourceHash: "c".repeat(64), contractVersion: 1, files: [{ path: "SKILL.md", text: "Do this." }], unread: [], sourceType: "project-guide", sourceRef: "cmVm", hostId: "casa:ana", requestedBy: fixture.ownerId };
  return { fixture, dao, textRequest, close: closeTaskFixture };
}
