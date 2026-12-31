import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { AgentKind } from "../../application/agents/agentTypes";

const RESOURCES_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "resources", "agents");
const SECTION_SEPARATOR = "\n\n---\n\n";
const MAX_COMPREHENSION_BYTES = 100 * 1024;

type InstructedAgent = Exclude<AgentKind, "skill_human">;

const INSTRUCTION_FILES: Record<InstructedAgent, Array<{ file: string; title?: string }>> = {
  issue_author: [
    { file: "rules.md" },
    { file: "SKILL.md" },
    { file: "boundaries.md", title: "Boundaries" },
    { file: "examples.md", title: "Examples" },
  ],
  planning: [{ file: "rules.md" }, { file: "SKILL.md" }],
  system_design: [{ file: "rules.md" }, { file: "SKILL.md" }],
};

const AGENT_DIRECTORY: Record<InstructedAgent, string> = { issue_author: "issue-author", planning: "planning", system_design: "system-design" };

function readSection(input: { root: string; agent: InstructedAgent; entry: { file: string; title?: string } }) {
  const { root, agent, entry } = input;
  const text = readFileSync(join(root, AGENT_DIRECTORY[agent], entry.file), "utf8").trim();
  return entry.title ? `## ${entry.title}\n\n${text}` : text;
}

export function loadInstructions(agent: InstructedAgent, root = RESOURCES_ROOT) {
  return INSTRUCTION_FILES[agent].map((entry) => readSection({ root, agent, entry })).join(SECTION_SEPARATOR);
}

export function loadProjectReadingInstructions(root = RESOURCES_ROOT) {
  return readFileSync(join(root, AGENT_DIRECTORY.system_design, "reading.md"), "utf8").trim();
}

export function loadComprehensionInstructions(stage: "reading" | "composing", root = RESOURCES_ROOT) {
  const directory = join(root, "skill-human");
  const text = ["rules.md", `${stage}.md`].map((file) => readFileSync(join(directory, file), "utf8").trim()).join(SECTION_SEPARATOR);
  if (Buffer.byteLength(text, "utf8") > MAX_COMPREHENSION_BYTES) throw new Error("Comprehension instructions exceed 100 KB.");
  return text;
}
