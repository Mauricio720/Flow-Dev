import { posix } from "node:path";
import type { CaptureCandidate } from "./artifactCapturePlan";

const ROUTE_PURPOSE = "route";
const SPEC_ROUTES: ReadonlySet<string> = new Set(["prd", "tech_spec"]);
const SPEC_FILE = "spec.md";
const TASKS_MANIFEST_FILE = "_tasks.md";
const TASK_FILE_PATTERN = /^task_\d+\.md$/;
const SPEC_SKILL = "spec-writer";
const TASKS_SKILL = "spec-to-tasks";

export function discoversSpecFiles(session: { purpose: string; route: string }): boolean {
  return session.purpose === ROUTE_PURPOSE && SPEC_ROUTES.has(session.route);
}

function specArtifactSkillOf(path: string): string | null {
  const name = posix.basename(path);
  if (name === SPEC_FILE) return SPEC_SKILL;
  if (name === TASKS_MANIFEST_FILE || TASK_FILE_PATTERN.test(name)) return TASKS_SKILL;
  return null;
}

export function specArtifactCandidates(paths: string[]): CaptureCandidate[] {
  return paths.flatMap((path) => {
    const skill = specArtifactSkillOf(path);
    return skill ? [{ path, skill }] : [];
  });
}
