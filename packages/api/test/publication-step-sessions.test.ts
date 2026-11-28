import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { afterEach, describe, expect, it } from "vitest";
import { taskPublications, taskTerminalSessions } from "../src/infra/database/schema";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders } from "./terminal-support";
import { PUBLICATION_NOW, publicationStepWorld } from "./publication-step-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

describe("PublicationStep session outcomes", () => {
  it("V-06d blocks an ended session without a report", async () => {
    const world = await publicationStepWorld();
    await world.setStatus("ended");
    await world.step.run();
    const [saved] = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, world.publication.id));
    expect(saved).toMatchObject({ state: "blocked", reason: "A sessão foi encerrada antes de publicar." });
  });

  it("V-06f leaves an asking session and its report untouched", async () => {
    const world = await publicationStepWorld();
    const report = "status: OPENED\nurl: https://github.com/acme/app/pull/57";
    await world.writeReport(world.publication.id, report);
    await world.setStatus("asking");
    await world.step.run();
    const [saved] = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, world.publication.id));
    const [session] = await world.work.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.view.sessionId!));
    expect(saved!.state).toBe("publishing");
    expect(session!.endRequestedAt).toBeNull();
    await expect(readFile(`${world.folder}/.flow-spec/publicacao/${world.publication.id}.md`, "utf8")).resolves.toBe(report);
  });

  it("V-06g recovers a completed report after restart and finishes only once", async () => {
    const world = await publicationStepWorld();
    await world.writeReport(world.publication.id, "status: OPENED\nurl: https://github.com/acme/app/pull/57");
    await world.completeTurn();
    await world.createStep().run();
    const [finished] = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, world.publication.id));
    const [session] = await world.work.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.view.sessionId!));
    await world.createStep().run();
    const [after] = await world.work.setup.database.select().from(taskTerminalSessions).where(eq(taskTerminalSessions.id, world.view.sessionId!));
    expect(finished).toMatchObject({ state: "opened", prUrl: "https://github.com/acme/app/pull/57" });
    expect(session!.endRequestedAt).toEqual(PUBLICATION_NOW);
    expect(after!.endRequestedAt).toEqual(PUBLICATION_NOW);
    expect(world.logs.filter(({ event }) => event === "publication_finished")).toHaveLength(1);
  });

  it("V-06i blocks a session that failed to launch with the launch reason", async () => {
    const world = await publicationStepWorld();
    await world.setStatus("launch_failed", "runtime indisponível");
    await world.step.run();
    const [saved] = await world.work.setup.database.select().from(taskPublications).where(eq(taskPublications.id, world.publication.id));
    expect(saved).toMatchObject({ state: "blocked", reason: "Não foi possível abrir a sessão de publicação: runtime indisponível" });
  });
});
