import { readFlatFrontmatter } from "../tasks-set/flatFrontmatter";

export type AgentTextParts = { verdict: string | null; body: string };

export function splitAgentText(raw: string): AgentTextParts {
  const frontmatter = readFlatFrontmatter(raw);
  if (!frontmatter) return { verdict: null, body: raw };
  const rawVerdict = frontmatter.data.verdict;
  const verdict = typeof rawVerdict === "string" ? rawVerdict.trim() || null : null;
  return { verdict, body: frontmatter.body };
}
