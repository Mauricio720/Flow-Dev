import { describe, expect, it } from "vitest";
import { mapAgentJsonSchema, parseMapAgentOutput } from "./mapOutputSchema";

describe("map agent message limit", () => {
  it.each(["x", "x".repeat(4_000), "😀".repeat(4_000)])("accepts messages at valid boundaries", (message) => {
    expect(parseMapAgentOutput({ kind: "answer", message, operations: [] })?.message).toBe(message);
  });

  it.each(["", "x".repeat(4_001), "😀".repeat(4_001)])("rejects messages outside the limit", (message) => {
    expect(parseMapAgentOutput({ kind: "answer", message, operations: [] })).toBeNull();
  });

  it("exposes both boundaries to the agent", () => {
    expect(mapAgentJsonSchema().properties.message).toMatchObject({ type: "string", minLength: 1, maxLength: 4_000 });
  });
});
