import { describe, expect, it } from "vitest";
import { machineName } from "./machineName";

describe("machineName", () => {
  it("shows the username only when the computer names match", () => {
    expect(machineName("casa:ana", "notebook:ana")).toBe("casa");
    expect(machineName("casa:ana", "casa:bia")).toBe("casa (ana)");
  });
});
