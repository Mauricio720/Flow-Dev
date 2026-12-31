import { describe, expect, it } from "vitest";
import { expectFailure, run } from "./agentProcessTestSupport";

describe("agent process output", () => {
  it("V-02c rejects an output above 256 KB", async () => {
    await expectFailure(run({ mode: "big", bytes: 300 * 1024 }), "invalid_output");
    const error = await run({ mode: "big", bytes: 300 * 1024 }).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ detail: "output_too_large", outputBytes: expect.any(Number) });
  });

  it("accepts a larger output only when the run asks for it, up to its own limit", async () => {
    const bytes = 300 * 1024;
    const accepted = await run({ mode: "big", bytes }, { maxOutputBytes: bytes });
    expect(accepted.stdout).toHaveLength(bytes);
    await expectFailure(run({ mode: "big", bytes: bytes + 1 }, { maxOutputBytes: bytes }), "invalid_output");
  });

  it("keeps accents whole when a character is split between two pieces of the output", async () => {
    const texts = ["", "x", "xx"].map((prefix) => prefix + "ção→".repeat(20_000));
    const results = await Promise.all(texts.map((text) => run({ mode: "answer", value: { text } })));
    results.forEach(({ stdout }, index) => expect(JSON.parse(stdout).structured_output.text === texts[index]).toBe(true));
  });

  it("reports a missing executable as missing_binary naming the CLI", async () => {
    const error = await run({ mode: "echo" }, { command: "/nonexistent/fake-cli" }).then(() => null, (caught: unknown) => caught);
    expect(error).toMatchObject({ failure: "missing_binary", detail: "Fake CLI" });
  });

  it("returns the exit code, stdout and stderr of a CLI that fails", async () => {
    const result = await run({ mode: "fail", stderr: "oops", exitCode: 7 });
    expect(result).toMatchObject({ exitCode: 7, stderr: "oops" });
  });
});
