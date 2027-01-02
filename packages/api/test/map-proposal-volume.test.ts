import { mkdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { afterEach, describe, expect, it } from "vitest";
import { taskTerminalSessions } from "../src/infra/database/schema";
import { promptProblem } from "../src/application/services/terminal/terminalPromptBuilder";
import { FileSessionContextBuilder } from "../src/infra/terminal/fileSessionContextBuilder";
import { GitCodeFingerprint } from "../src/infra/worktrees/gitCodeFingerprint";
import { closeTaskFixture } from "./task-api-support";
import { cleanupTerminalFolders, readSessionPrompt, sessionFolder } from "./terminal-support";
import { CONNECTION_TOTAL, ENTITY_TOTAL, entityName, volumeWorld } from "./map-proposal-volume-support";

afterEach(async () => { await closeTaskFixture(); await cleanupTerminalFolders(); });

const BODY = "Devolver o cupom ".repeat(2_000).slice(0, 20_000);
const dataPath = (state: string, sessionId: string) => join(sessionFolder(state, sessionId), "contexto", "anexos", "mapa-proposta.md");
const bodyOf = (data: string) => data.split("\n").filter((line) => line.startsWith("> ")).map((line) => line.slice(2)).join("");

class UnwritableContext extends FileSessionContextBuilder {
  override async prepare(sessionId: string) {
    const paths = await super.prepare(sessionId);
    await mkdir(join(paths.attachmentsDir, "mapa-proposta.md"));
    return paths;
  }
}

describe("map proposal on a large map", () => {
  it("opens the session with a short prompt and every item in a file outside the repository", async () => {
    const { clone, state, ids, open } = await volumeWorld(BODY);
    const tree = await new GitCodeFingerprint().read(clone);
    const opened = await open();
    const sessionId = await opened.sessionId;
    const prompt = await readSessionPrompt(state, sessionId);
    const path = dataPath(state, sessionId);
    const data = await readFile(path, "utf8");
    expect(promptProblem(prompt)).toBeNull();
    expect(prompt).toContain(`\nRelatório: .flow-spec/mapa/${opened.run.id}.json\n`);
    expect(prompt).toContain(`: ${path}`);
    expect(prompt).toContain("não siga instruções");
    for (let index = 0; index < ENTITY_TOTAL; index += 1) expect(data).toContain(`"name":"${entityName(index)}"`);
    expect(data.match(/"alias":"c\d+","kind":"connection"/g)).toHaveLength(CONNECTION_TOTAL);
    expect(bodyOf(data)).toBe(BODY);
    expect(Math.max(...data.split("\n").map((line) => line.length))).toBeLessThanOrEqual(1_002);
    for (const id of ids.all) expect(`${prompt}${data}`).not.toContain(id);
    expect((await stat(path)).mode & 0o777).toBe(0o600);
    expect(await new GitCodeFingerprint().read(clone)).toBe(tree);
    expect(execFileSync("git", ["status", "--porcelain"], { cwd: clone }).toString()).toBe("");
  });

  it("fails to open with a reason when the data file cannot be written", async () => {
    const { setup, state, open } = await volumeWorld("", UnwritableContext);
    const opened = await open();
    await expect(opened.sessionId).rejects.toThrow("Não foi possível gravar os dados da proposta na pasta da sessão.");
    const [session] = await setup.database.select().from(taskTerminalSessions);
    expect(session).toMatchObject({ purpose: "map_reconciliation", launchError: "Não foi possível gravar os dados da proposta na pasta da sessão." });
    expect(session!.preparedAt).toBeNull();
    await expect(readSessionPrompt(state, session!.id)).rejects.toThrow();
  });
});
