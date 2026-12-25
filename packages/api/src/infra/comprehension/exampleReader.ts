import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { literalPanes } from "../../application/comprehension/composition/literalPanes";
import type { ExperienceContentV2 } from "../../application/comprehension/contract/content";
import type { ExperienceReportV2 } from "../../application/comprehension/contract/report";
import { COMPREHENSION_EXAMPLES, type ExampleEntry } from "../../application/comprehension/examples/exampleCatalog";
import type { ComprehensionExample, ExampleSummary } from "../../application/comprehension/examples/exampleTypes";
import type { SourceFile } from "../../application/comprehension/comprehensionSource";
import { DOCUMENT_PROFILES } from "../../application/comprehension/profiles";
import { SKILL_HUMAN_PROFILES } from "../../application/services/skill-human/skillHumanProfiles";

const EXAMPLES_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "resources", "comprehension-examples");
const IMAGE_EXTENSION = ".png";
const IMAGE_DATA_PREFIX = "data:image/png;base64,";

export async function listComprehensionExamples(): Promise<ExampleSummary[]> {
  const summaries = await Promise.all(COMPREHENSION_EXAMPLES.map(readSummary));
  return summaries.filter((summary): summary is ExampleSummary => summary !== null);
}

export async function readComprehensionExample(id: string): Promise<ComprehensionExample | null> {
  const entry = COMPREHENSION_EXAMPLES.find((item) => item.id === id);
  const summary = entry ? await readSummary(entry) : null;
  if (!entry || !summary) return null;
  const folder = join(EXAMPLES_ROOT, entry.id);
  const [{ files }, content, report, images] = await Promise.all([readJson<{ files: SourceFile[] }>(folder, "source.json"), readJson<ExperienceContentV2>(folder, "content.json"), readJson<ExperienceReportV2>(folder, "report.json"), readImages(folder)]);
  const profile = [...DOCUMENT_PROFILES, ...SKILL_HUMAN_PROFILES].find((item) => item.id === entry.profile);
  return { ...summary, roles: profile?.roles ?? [], files, unread: report.unread, content, report, literalPanes: literalPanes(content, files), images };
}

async function readSummary(entry: ExampleEntry): Promise<ExampleSummary | null> {
  try {
    const meta = await readJson<Omit<ExampleSummary, "profile">>(join(EXAMPLES_ROOT, entry.id), "meta.json");
    return { ...meta, id: entry.id, profile: entry.profile };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

async function readJson<Value>(folder: string, name: string) {
  return JSON.parse(await readFile(join(folder, name), "utf8")) as Value;
}

async function readImages(folder: string) {
  const names = (await readdir(folder)).filter((name) => name.endsWith(IMAGE_EXTENSION));
  const entries = await Promise.all(names.map(async (name) => [name.slice(0, -IMAGE_EXTENSION.length), `${IMAGE_DATA_PREFIX}${(await readFile(join(folder, name))).toString("base64")}`] as const));
  return Object.fromEntries(entries);
}
