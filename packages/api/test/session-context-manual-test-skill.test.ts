import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { FLOW_DEV_SKILLS } from "../src/application/terminal/sessionContext";
import { FileSessionContextBuilder } from "../src/infra/terminal/fileSessionContextBuilder";

const SESSION_ID = "11111111-1111-4111-8111-111111111111";
const folders: string[] = [];

afterEach(async () => {
  await Promise.all(folders.splice(0).map((folder) => rm(folder, { recursive: true, force: true })));
});

describe("manual test guide session skill", () => {
  it("copies manual-test-guide into the prepared session context", async () => {
    const state = await temporary("manual-test-state-");
    const home = await temporary("manual-test-home-");
    const skills = await temporary("manual-test-skills-");
    for (const skill of FLOW_DEV_SKILLS) {
      await mkdir(join(skills, skill), { recursive: true });
      await writeFile(join(skills, skill, "SKILL.md"), `---\nname: ${skill}\n---\n${skill}`);
    }
    const builder = new FileSessionContextBuilder({ XDG_STATE_HOME: state, HOME: home, FLOW_DEV_SKILLS_DIR: skills });
    const paths = await builder.prepare(SESSION_ID);
    const copied = await readFile(join(paths.contextDir, "skills", "manual-test-guide", "SKILL.md"), "utf8");
    expect(copied).toBe("---\nname: manual-test-guide\n---\nmanual-test-guide");
  });

  it("keeps the Claude and agent skill files identical", async () => {
    const claudeSkill = await readFile(new URL("../../../.claude/skills/manual-test-guide/SKILL.md", import.meta.url), "utf8");
    const agentSkill = await readFile(new URL("../../../.agents/skills/manual-test-guide/SKILL.md", import.meta.url), "utf8");
    expect(claudeSkill).toBe(agentSkill);
  });
});

async function temporary(prefix: string) {
  const folder = await mkdtemp(join(tmpdir(), prefix));
  folders.push(folder);
  return folder;
}
