import { describe, expect, it } from "vitest";
import { manualTestScript } from "./manualTestScript";

describe("manualTestScript", () => {
  it("prints each command, stops on failure, and leaves an interactive shell", () => {
    const script = manualTestScript(["pnpm install", "pnpm --dir packages/api db:migrate", "pnpm dev"]);
    expect(script).toContain("set -u");
    expect(script.indexOf("Passo 1 de 3: pnpm install")).toBeLessThan(script.indexOf("Passo 2 de 3: pnpm --dir packages/api db:migrate"));
    expect(script).toContain("Falhou no passo 2 de 3: pnpm --dir packages/api db:migrate");
    expect(script).toContain("  exec bash\nfi");
    expect(script.endsWith("exec bash\n")).toBe(true);
  });
  it("keeps shell metacharacters literal in the displayed command", () => {
    const script = manualTestScript(["printf '%s' $(rm -rf ~)"]);
    expect(script).toContain("$(rm -rf ~)");
    expect(script).toContain("if printf '%s' $(rm -rf ~); then");
  });
});
