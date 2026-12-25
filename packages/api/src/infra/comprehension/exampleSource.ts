import type { SourceFile, UnreadReference } from "../../application/comprehension/comprehensionSource";
import { COMPREHENSION_EXAMPLES } from "../../application/comprehension/examples/exampleCatalog";
import type { ExampleSource } from "../../application/comprehension/examples/exampleTypes";
import { DOCUMENT_PROFILES } from "../../application/comprehension/profiles";
import { SKILL_HUMAN_PROFILES } from "../../application/services/skill-human/skillHumanProfiles";
import { ProjectGuideCatalog } from "../../application/services/skill-human/projectGuideCatalog";
import { maskSecrets } from "../../application/comprehension/secretMask";
import type { GuideFolderReader } from "../../application/services/skill-human/guideTypes";
import { runGit } from "../terminal/gitCommands";

export async function loadExampleSource(input: { root: string; id: string; reader: GuideFolderReader }) {
  const example = COMPREHENSION_EXAMPLES.find((item) => item.id === input.id);
  if (!example) return null;
  const commitResult = await runGit(input.root, ["rev-parse", "HEAD"]);
  if (!commitResult.ok) throw new Error("Não foi possível identificar o commit atual.");
  const changed = await runGit(input.root, ["status", "--porcelain", "--", example.path]);
  if (!changed.ok || changed.stdout.trim()) throw new Error("O documento tem alterações não commitadas.");
  const profile = [...DOCUMENT_PROFILES, ...SKILL_HUMAN_PROFILES].find((item) => item.id === example.profile);
  if (!profile) return null;
  const source = example.hasProductEntry ? await productSource(input, example.path) : await documentSource(input, example.path);
  return source ? { example, profile, ...source, commit: commitResult.stdout.trim() } : null;
}

async function productSource(input: { root: string; reader: GuideFolderReader }, path: string) {
  const items = await new ProjectGuideCatalog(input.reader).items(input.root);
  const item = items.find((candidate) => candidate.paths.includes(path));
  return item ? { files: item.bundle.files, unread: item.bundle.unread } : null;
}

async function documentSource(input: { root: string; reader: GuideFolderReader }, path: string) {
  const result = await input.reader.read(input.root, path);
  if (result.kind !== "content") return null;
  return { files: [{ path, text: maskSecrets(result.content) }], unread: [] };
}
