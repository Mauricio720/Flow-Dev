import { describe, expect, it } from "vitest";
import { sourceHash } from "./sourceHash";

describe("sourceHash", () => {
  it("hashes files canonically by path and detects changed text or paths", () => {
    const files = [{ path: "b.md", text: "B" }, { path: "a.md", text: "A" }];
    expect(sourceHash(files)).toBe(sourceHash([...files].reverse()));
    expect(sourceHash(files)).not.toBe(sourceHash([{ path: "b.md", text: "B!" }, { path: "a.md", text: "A" }]));
    expect(sourceHash(files)).not.toBe(sourceHash([{ path: "c.md", text: "B" }, { path: "a.md", text: "A" }]));
  });
});
