import { runGit } from "../terminal/gitCommands";

const HEAD_LINE = /^([0-9a-f]{40,64})\trefs\/pull\/(\d+)\/head$/;
const LOCALE = { LC_ALL: "C" };

export type PullRequestHeadsInput = { checkoutRoot: string; remote: string; numbers: number[]; remainingMs: () => number };

const headRef = (number: number) => `refs/pull/${number}/head`;

export async function fetchPullRequestHeads(input: PullRequestHeadsInput): Promise<Map<number, string>> {
  const listed = await runGit(input.checkoutRoot, ["ls-remote", input.remote, ...input.numbers.map(headRef)], input.remainingMs(), LOCALE);
  if (!listed.ok) throw new Error("Pull request heads unavailable");
  const heads = new Map(listed.stdout.split("\n").flatMap(headOf));
  if (heads.size === 0) return heads;
  const refs = [...heads.keys()].map(headRef);
  const fetched = await runGit(input.checkoutRoot, ["fetch", "--no-tags", "--no-write-fetch-head", input.remote, ...refs], input.remainingMs(), LOCALE);
  if (!fetched.ok) throw new Error("Pull request heads could not be fetched");
  return heads;
}

function headOf(line: string): [number, string][] {
  const match = HEAD_LINE.exec(line);
  return match ? [[Number(match[2]), match[1]!]] : [];
}
