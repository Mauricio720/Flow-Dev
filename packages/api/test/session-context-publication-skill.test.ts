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

async function temporary(prefix: string) {
  const folder = await mkdtemp(join(tmpdir(), prefix));
  folders.push(folder);
  return folder;
}

async function world() {
  const state = await temporary("state-");
  const home = await temporary("home-");
  const skills = await temporary("skills-");
  for (const skill of FLOW_DEV_SKILLS) {
    await mkdir(join(skills, skill, "references"), { recursive: true });
    await writeFile(join(skills, skill, "SKILL.md"), `---\nname: ${skill}\n---\noriginal ${skill}`);
    await writeFile(join(skills, skill, "references", "guide.md"), "guia");
  }
  const env = { XDG_STATE_HOME: state, HOME: home, FLOW_DEV_SKILLS_DIR: skills };
  return { env, state, home, skills, builder: new FileSessionContextBuilder(env) };
}

describe("FileSessionContextBuilder publication skill", () => {
  it("V-10a copies flow-pull-request into the session plugin", async () => {
    const { builder } = await world();
    const paths = await builder.prepare(SESSION_ID);
    expect(await readFile(join(paths.contextDir, "skills", "flow-pull-request", "SKILL.md"), "utf8")).toContain("original flow-pull-request");
  });

  it("V-10b lists flow-pull-request when its source skill is missing", async () => {
    const { builder, skills } = await world();
    await rm(join(skills, "flow-pull-request", "SKILL.md"));
    expect(await builder.missingSkills()).toEqual(["flow-pull-request"]);
  });

});
