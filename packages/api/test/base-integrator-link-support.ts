import { readFile, symlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { expect } from "vitest";
import { divergentWorld, ignoreLocally, writeInto } from "./base-integrator-support";

const KEPT = "keep me\n";
type World = Awaited<ReturnType<typeof divergentWorld>>;

export function bringing(files: string[]) {
  return divergentWorld(async (path) => { for (const file of files) await writeInto(path, file, "base\n"); });
}

type Link = { at: string; folder: string; files: string[] };

export async function linkTo(world: World, { at, folder, files }: Link) {
  const target = join(folder === "cache" ? world.path : world.root, folder);
  if (folder === "cache") await ignoreLocally(world, "cache/\n");
  for (const file of files) await writeInto(target, file, KEPT);
  await symlink(target, join(world.path, at));
  return files.map((file) => join(target, file));
}

export async function expectKept(files: string[]) {
  for (const file of files) expect(await readFile(file, "utf8")).toBe(KEPT);
}

export const WORK_SHAPES = [
  { label: "a file", brought: ["thing/x.txt"], prepare: (world: World) => writeFile(join(world.path, "thing"), "work\n").then((): string[] => []) },
  { label: "a link to an ignored folder", brought: ["thing/x.txt"], prepare: (world: World) => linkTo(world, { at: "thing", folder: "cache", files: ["x.txt"] }) },
  { label: "a link to a folder outside", brought: ["thing/x.txt"], prepare: (world: World) => linkTo(world, { at: "thing", folder: "outside", files: ["x.txt"] }) },
  { label: "a link and the base file is deeper", brought: ["thing/deep/x.txt"], prepare: (world: World) => linkTo(world, { at: "thing", folder: "outside", files: ["deep/x.txt"] }) },
  { label: "a link and the base brings ignore rules", brought: ["thing/.gitignore", "thing/x.txt"], prepare: (world: World) => linkTo(world, { at: "thing", folder: "outside", files: [".gitignore", "x.txt"] }) },
  { label: "a link and the session adds ignore rules", brought: ["thing/x.txt"], prepare: (world: World) => linkTo(world, { at: "thing", folder: "outside", files: [".gitignore", "x.txt"] }), act: (world: World) => writeInto(world.path, "thing/.gitignore", "session\n") },
  { label: "a folder and the base brings a file", brought: ["thing"], prepare: (world: World) => writeInto(world.path, "thing/x.txt", "work\n").then((): string[] => []) },
];

export const SWAPPED_FOLDERS = [
  { label: "an ignored folder", folder: "cache", at: "thing" },
  { label: "a folder outside", folder: "outside", at: "thing" },
  { label: "a folder outside, over work files", folder: "outside", at: "kept" },
];
