const COMMIT_SHA = "c".repeat(40);
const COMMIT_PATH = /^\/repos\/[^/]+\/[^/]+\/commits\/main$/;
const TREE_PATH = new RegExp(`^/repos/[^/]+/[^/]+/git/trees/${COMMIT_SHA}$`);

export const PROJECT_FILES = ["README.md", "package.json", "apps/web/page.tsx", "apps/api/server.ts", "apps/api/orders.ts"];

export function answerProjectFiles(path: string) {
  if (COMMIT_PATH.test(path)) return { sha: COMMIT_SHA };
  if (TREE_PATH.test(path)) return { sha: COMMIT_SHA, truncated: false, tree: PROJECT_FILES.map((file) => ({ type: "blob", path: file })) };
  return null;
}
