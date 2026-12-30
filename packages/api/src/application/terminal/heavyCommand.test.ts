import { describe, expect, it } from "vitest";
import { isHeavyCommand } from "./heavyCommand";

describe("isHeavyCommand", () => {
  it.each([
    "pnpm typecheck",
    "pnpm --dir packages/api exec vitest run src/a.test.ts",
    "cd apps/web && CI=1 pnpm test:e2e login.spec.ts | tail -20",
    "timeout 600 npx playwright test",
    "node_modules/.bin/tsc --noEmit",
    "npm run build",
    "yarn lint",
    "pnpm test:integration",
  ])("queues %s", (command) => expect(isHeavyCommand(command)).toBe(true));

  it.each([
    "git status",
    "grep -rn vitest src",
    "cat playwright.config.ts",
    "pnpm install",
    "pnpm add -D vitest",
    "npx playwright install chromium",
    "pnpm exec vitest --watch",
    "pnpm dev",
    "git commit -m 'test: cobre o build'",
  ])("lets %s run right away", (command) => expect(isHeavyCommand(command)).toBe(false));
});
