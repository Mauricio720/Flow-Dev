import { runGit, runGitListing, runGitWithInput } from "../terminal/gitCommands";

const REF_PREFIX = "refs/flow-dev/integracao/";

export type IntegrationRefName = "antes" | "tentativa";

export function integrationRef(id: string, name: IntegrationRefName) {
  return `${REF_PREFIX}${id}/${name}`;
}

export async function saveIntegrationRef(input: { path: string; id: string; name: IntegrationRefName; commit: string }) {
  const result = await runGit(input.path, ["update-ref", integrationRef(input.id, input.name), input.commit]);
  return result.ok;
}

export async function discardIntegrationRefs(path: string, ids: string[]) {
  if (ids.length === 0) return;
  const listed = await runGitListing(path, ["for-each-ref", "--format=%(refname)", REF_PREFIX]);
  if (!listed.ok) throw new Error(listed.stderr || "Integration backups could not be listed");
  const prefixes = new Set(ids.map((id) => `${REF_PREFIX}${id}`));
  const owned = listed.stdout.split("\n").filter((ref) => prefixes.has(ref.slice(0, ref.lastIndexOf("/"))));
  if (owned.length === 0) return;
  const removed = await runGitWithInput(path, ["update-ref", "--stdin"], owned.map((ref) => `delete ${ref}\n`).join(""));
  if (!removed.ok) throw new Error(removed.stderr || "Integration backups could not be removed");
}
