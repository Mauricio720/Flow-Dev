import { realpath, stat } from "node:fs/promises";
import { isAbsolute, join, posix, relative, sep } from "node:path";
import type { CheckoutChangedFiles } from "../../application/terminal/checkoutChangedFiles";
import { runGit } from "./gitCommands";

const MARKDOWN_SUFFIX = ".md";
const PARENT_SEGMENT = "..";
const ENTRY_SEPARATOR = "\0";
const STATUS_PREFIX_LENGTH = 3;
const RENAME_OR_COPY = /^[RC]/;
const STATUS_ARGUMENTS = ["status", "--porcelain=v1", "-z", "--untracked-files=all"];

function changedPaths(output: string): string[] {
  const entries = output.split(ENTRY_SEPARATOR).filter((entry) => entry.length > 0);
  const paths: string[] = [];
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index]!;
    paths.push(entry.slice(STATUS_PREFIX_LENGTH));
    if (RENAME_OR_COPY.test(entry)) index += 1;
  }
  return paths;
}

async function modifiedSince(file: string, since: Date): Promise<boolean> {
  try {
    const info = await stat(file);
    return info.isFile() && info.mtime >= since;
  } catch {
    return false;
  }
}

function insideCheckout(checkout: string, file: string): string | null {
  const path = relative(checkout, file);
  if (path.length === 0 || path.startsWith(PARENT_SEGMENT) || isAbsolute(path)) return null;
  return path.split(sep).join(posix.sep);
}

export class GitCheckoutChangedFiles implements CheckoutChangedFiles {
  async markdownChangedSince(input: { checkoutPath: string; since: Date }): Promise<string[]> {
    const top = await runGit(input.checkoutPath, ["rev-parse", "--show-toplevel"]);
    const status = await runGit(input.checkoutPath, STATUS_ARGUMENTS);
    if (!top.ok || !status.ok) return [];
    const root = top.stdout.trim();
    const checkout = await realpath(input.checkoutPath).catch(() => input.checkoutPath);
    const files = changedPaths(status.stdout).filter((path) => path.endsWith(MARKDOWN_SUFFIX)).map((path) => join(root, path));
    const recent = await Promise.all(files.map(async (file) => ((await modifiedSince(file, input.since)) ? insideCheckout(checkout, file) : null)));
    return recent.filter((path): path is string => path !== null).sort();
  }
}
