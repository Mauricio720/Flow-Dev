import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskPublications, taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { PUBLICATION_NOW, publicationStepWorld } from "./publication-step-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("PublicationStep", () => {
  it("V-05b stores OPENED, removes the report, ends the session and logs no report text", async () => {
    const world = await publicationStepWorld();
    const secret = "conteúdo privado do relatório";
    await world.writeReport(world.publication.id, `status: OPENED\nurl: https://github.com/acme/app/pull/57\n\n## Commits\n\n- abc ${secret}`);
    await world.completeTurn();
    await world.step.run();
    const [saved] = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, world.publication.id));
    const [session] = await world.work.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.view.sessionId!));
    expect(saved).toMatchObject({ state: "opened", prUrl: "https://github.com/acme/app/pull/57", finishedAt: PUBLICATION_NOW });
    expect(saved!.report).toContain(secret);
    expect(session!.endRequestedAt).toEqual(PUBLICATION_NOW);
    await expect(readFile(`${world.folder}/.flow-spec/publicacao/${world.publication.id}.md`)).rejects.toMatchObject({ code: "ENOENT" });
    expect(JSON.stringify(world.logs)).not.toContain(secret);
    expect(world.logs[0]).toMatchObject({ event: "publication_finished", fields: { state: "opened", durationMs: expect.any(Number), reason: null } });
  });

  it("V-05c ignores a report belonging to another publication", async () => {
    const world = await publicationStepWorld();
    const otherId = "11111111-1111-4111-8111-111111111111";
    await world.writeReport(otherId, "status: OPENED\nurl: https://github.com/acme/app/pull/57");
    await world.completeTurn();
    await world.step.run();
    const [saved] = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, world.publication.id));
    expect(saved).toMatchObject({ state: "blocked", reason: "A sessão terminou sem relatório de publicação." });
    await expect(readFile(`${world.folder}/.flow-spec/publicacao/${otherId}.md`, "utf8")).resolves.toContain("OPENED");
  });

  it("V-05d treats an existing pull request as opened", async () => {
    const world = await publicationStepWorld();
    await world.writeReport(world.publication.id, "status: OPENED\nurl: https://github.com/acme/app/pull/57");
    await world.completeTurn();
    await world.step.run();
    const nextView = await world.service.start({ ...world.input, requestKey: crypto.randomUUID() });
    await world.writeReport(nextView.id, "status: OPENED\nurl: https://github.com/acme/app/pull/57");
    await world.completeTurn(nextView.sessionId!);
    await world.step.run();
    const [saved] = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, nextView.id));
    expect(saved).toMatchObject({ state: "opened", prUrl: "https://github.com/acme/app/pull/57" });
  });

  it("V-06b blocks a completed turn without a report and requests session end", async () => {
    const world = await publicationStepWorld();
    await world.completeTurn();
    await world.step.run();
    const [saved] = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, world.publication.id));
    const [session] = await world.work.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.view.sessionId!));
    expect(saved).toMatchObject({ state: "blocked", reason: "A sessão terminou sem relatório de publicação." });
    expect(session!.endRequestedAt).toEqual(PUBLICATION_NOW);
  });

  it("V-06c stores a blocked report reason and commit data", async () => {
    const world = await publicationStepWorld();
    await world.writeReport(world.publication.id, "status: BLOCKED\nreason: gh auth status falhou; rode gh auth login\n\n## Commits\n\n- abc123 mudança pronta");
    await world.completeTurn();
    await world.step.run();
    const [saved] = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, world.publication.id));
    expect(saved).toMatchObject({ state: "blocked", reason: "gh auth status falhou; rode gh auth login", report: expect.stringContaining("abc123") });
    expect(JSON.stringify(world.logs)).not.toContain("gh auth status falhou");
    expect(world.logs[0]).toMatchObject({ fields: { reason: "report_blocked" } });
  });
});
