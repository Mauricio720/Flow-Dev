export const PLANNING_SKILL = "spec-to-tasks";
export const MANIFEST_NAME = "_tasks.md";

const TASK_FILE_PATTERN = /^task_\d{2}\.md$/;

export function isPlanFile(name: string) {
  return name === MANIFEST_NAME || TASK_FILE_PATTERN.test(name);
}
