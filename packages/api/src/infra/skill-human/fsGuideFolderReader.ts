import { readdir, realpath, stat } from "node:fs/promises";
import { isAbsolute, join, relative, sep } from "node:path";
import type { GuideEntry, GuideFolderReader } from "../../application/services/skill-human/guideTypes";
import { FsCheckoutFileReader } from "../terminal/fsCheckoutFileReader";
import { runGit } from "../terminal/gitCommands";
import { guideSpecPaths } from "./guideSpecPaths";

const GROUPS = [".agents", ".claude"];
const MARKDOWN = ".md";
const SKILL_FILE = "SKILL.md";

export class FsGuideFolderReader implements GuideFolderReader {
  private readonly files = new FsCheckoutFileReader();

  async list(folder: string): Promise<GuideEntry[]> {
    const root = await realpath(folder);
    const instructions = await instructionPaths(root);
    const groups = await Promise.all(GROUPS.map((group) => entriesInGroup(root, group)));
    return [...instructions, ...groups.flat()].sort((left, right) => left.path.localeCompare(right.path));
  }

  async listSpecs(folder: string): Promise<string[]> {
    const root = await realpath(folder);
    const result = await runGit(root, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);
    return result.ok ? guideSpecPaths(result.stdout.split("\0").filter(Boolean)) : [];
  }

  read(folder: string, path: string) {
    return this.files.read({ checkoutPath: folder, path });
  }
}

async function instructionPaths(root: string): Promise<GuideEntry[]> {
  const result = await runGit(root, ["ls-files", "-z", "--cached", "--others", "--exclude-standard"]);
  const listed = result.ok ? result.stdout.split("\0").filter((path) => ["AGENTS.md", "CLAUDE.md"].includes(path.split("/").at(-1) ?? "")) : [];
  const paths = [...new Set([...listed, "AGENTS.md", "CLAUDE.md", ".claude/CLAUDE.md"])];
  const existing = (await Promise.all(paths.map(async (path) => await isInsideFile(root, join(root, path)) ? path : null))).filter((path): path is string => path !== null);
  return existing.map((path) => ({ type: "instruction", path }));
}

async function entriesInGroup(root: string, group: string): Promise<GuideEntry[]> {
  const base = join(root, group);
  if (!(await isInsideDirectory(root, base))) return [];
  const [rules, skills] = await Promise.all([walkMarkdown(root, join(base, "rules"), "rule"), listSkills(root, join(base, "skills"))]);
  return [...rules, ...skills];
}

async function walkMarkdown(root: string, directory: string, type: GuideEntry["type"]): Promise<GuideEntry[]> {
  if (!(await isInsideDirectory(root, directory))) return [];
  const children = await readdir(directory, { withFileTypes: true });
  const result: GuideEntry[] = [];
  for (const child of children) {
    const path = join(directory, child.name);
    if (child.isDirectory() || child.isSymbolicLink() && await isInsideDirectory(root, path)) result.push(...await walkMarkdown(root, path, type));
    else if ((child.isFile() || child.isSymbolicLink() && (await isInsideFile(root, path)) && (await stat(path)).isFile()) && child.name.endsWith(MARKDOWN) && await isInsideFile(root, path)) result.push({ type, path: relative(root, path).split(sep).join("/") });
  }
  return result;
}

async function listSkills(root: string, directory: string): Promise<GuideEntry[]> {
  if (!(await isInsideDirectory(root, directory))) return [];
  const children = await readdir(directory, { withFileTypes: true });
  const result: GuideEntry[] = [];
  for (const child of children) {
    const skill = join(directory, child.name);
    if (!(await isInsideDirectory(root, skill))) continue;
    const path = join(skill, SKILL_FILE);
    if (await isInsideFile(root, path)) result.push({ type: "skill", path: relative(root, path).split(sep).join("/") });
  }
  return result;
}

async function isInsideDirectory(root: string, path: string) { return await isInsideFile(root, path) && (await stat(path)).isDirectory(); }
async function isInsideFile(root: string, path: string) {
  try { const actual = await realpath(path); const fromRoot = relative(root, actual); return !fromRoot.startsWith("..") && !isAbsolute(fromRoot); } catch { return false; }
}
