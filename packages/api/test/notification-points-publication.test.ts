import { afterEach, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { taskPublications } from "../src/infra/database/schema";
import { PublicationFinisher } from "../src/application/services/publication/publicationFinisher";
import { PublicationStep } from "../src/application/services/publication/publicationStep";
import { DrizzlePublicationDao } from "../src/infra/database/dao/publication/drizzlePublicationDao";
import { DrizzleReviewCycleWorkerDao } from "../src/infra/database/dao/review/drizzleReviewCycleWorkerDao";
import { DrizzleSessionControlDao } from "../src/infra/database/dao/terminal/drizzleSessionControlDao";
import { machineIdentity } from "../src/infra/terminal/machineIdentity";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { PUBLICATION_NOW, publicationStepWorld } from "./publication-step-support";
import { realRecorder, recordedDeliveries } from "./support/notificationPoints";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const PR_URL = "https://github.com/acme/app/pull/57";

async function publicationWithNotifications() {
  const world = await publicationStepWorld();
  const database = world.work.setup.database;
  const publications = new DrizzlePublicationDao(database);
  const finisher = new PublicationFinisher({ publications, controls: new DrizzleSessionControlDao(database), files: world.files, log: { finished: () => {} }, notifications: realRecorder(database) });
  const step = new PublicationStep({ publications, sessions: new DrizzleReviewCycleWorkerDao(database), files: world.files, loader: { taskContext: async () => ({ issueNumber: 41, issue: null, repository: { owner: "acme", name: "app" }, checkoutRoot: world.folder, checkoutPath: world.folder, mode: "worktree" }) }, finisher, hostId: machineIdentity(), now: () => PUBLICATION_NOW });
  return { world, database, step };
}

describe("publication notification points", () => {
  it("V-07g records EV-11 with the pull request address when the publication opens it", async () => {
    const { world, database, step } = await publicationWithNotifications();
    await world.writeReport(world.publication.id, `status: OPENED\nurl: ${PR_URL}`);
    await world.completeTurn();
    await step.run();
    const [saved] = await database.select().from(taskPublications).where(eq(taskPublications.id, world.publication.id));
    expect(saved!.state).toBe("opened");
    expect((await recordedDeliveries(database)).map((row) => [row.kind, row.content, row.refs])).toEqual([["EV-11", expect.objectContaining({ pullRequestUrl: PR_URL, issueNumber: 41 }), { publicationId: world.publication.id }]]);
  });

  it("V-07h records EV-16 when the publication is blocked", async () => {
    const { world, database, step } = await publicationWithNotifications();
    await world.writeReport(world.publication.id, "status: BLOCKED\nreason: branch protegida");
    await world.completeTurn();
    await step.run();
    expect((await recordedDeliveries(database)).map((row) => [row.kind, row.refs, row.content.detail])).toEqual([["EV-16", { publicationId: world.publication.id }, { kind: "text", text: "branch protegida" }]]);
  });
});
