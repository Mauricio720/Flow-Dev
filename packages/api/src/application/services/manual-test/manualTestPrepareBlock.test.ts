import { describe, expect, it } from "vitest";
import { parseManualTestPrepareBlock } from "./manualTestPrepareBlock";

describe("manual test prepare block", () => {
  it("parses one local URL and its one-line preparation steps", () => {
    expect(parseManualTestPrepareBlock("```flow-dev-teste-manual\nurl: http://localhost:3000/settings\n- pnpm install\n- pnpm dev\n```"))
      .toEqual({ url: "http://localhost:3000/settings", steps: ["pnpm install", "pnpm dev"] });
  });

  it("discards the full preparation when it exceeds the step limits", () => {
    const elevenSteps = Array.from({ length: 11 }, (_, index) => `- passo ${index}`).join("\n");
    expect(parseManualTestPrepareBlock(`\`\`\`flow-dev-teste-manual\n${elevenSteps}\n\`\`\``)).toBeNull();
    expect(parseManualTestPrepareBlock(`\`\`\`flow-dev-teste-manual\n- ${"x".repeat(301)}\n\`\`\``)).toBeNull();
  });

  it("accepts only HTTP URLs on loopback hosts", () => {
    expect(parseManualTestPrepareBlock("```flow-dev-teste-manual\nurl: https://evil.com\n- pnpm dev\n```" )).toBeNull();
    expect(parseManualTestPrepareBlock("```flow-dev-teste-manual\nurl: ftp://localhost\n- pnpm dev\n```" )).toBeNull();
    expect(parseManualTestPrepareBlock("```flow-dev-teste-manual\nurl: http://[::1]:3000\n- pnpm dev\n```" )?.url).toBe("http://[::1]:3000/");
    expect(parseManualTestPrepareBlock("```flow-dev-teste-manual\nurl: http://127.0.0.1\n- pnpm dev\n```" )?.url).toBe("http://127.0.0.1/");
  });

  it("discards duplicate blocks and accepts an omitted URL", () => {
    const block = "```flow-dev-teste-manual\n- pnpm dev\n```";
    expect(parseManualTestPrepareBlock(`${block}\n${block}`)).toBeNull();
    expect(parseManualTestPrepareBlock(block)).toEqual({ url: null, steps: ["pnpm dev"] });
  });
});
