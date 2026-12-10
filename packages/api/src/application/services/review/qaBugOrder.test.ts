import { describe, expect, it } from "vitest";
import { orderQaBugs } from "./qaBugOrder";

describe("orderQaBugs", () => {
  it("V-07b orders by known status, impact, then ID", () => {
    const bugs = [
      { id: "BUG-20261209-c", status: "verified", impact: "Cosmetic" },
      { id: "BUG-20261209-b", status: "open", impact: "Friction" },
      { id: "BUG-20261209-a", status: "open", impact: "Blocks-Completion" },
    ];
    expect(orderQaBugs(bugs).map(({ id }) => id)).toEqual(["BUG-20261209-a", "BUG-20261209-b", "BUG-20261209-c"]);
    expect(bugs[0]?.id).toBe("BUG-20261209-c");
  });

  it("V-07c recognizes padded uppercase known values and sorts unknown values last", () => {
    const bugs = [
      { id: "BUG-20261209-a", status: "open", impact: "Urgent" },
      { id: "BUG-20261209-z", status: "Urgent", impact: "Blocks-Completion" },
      { id: "BUG-20261209-b", status: " OPEN ", impact: " Friction " },
    ];
    expect(orderQaBugs(bugs).map(({ id }) => id)).toEqual(["BUG-20261209-b", "BUG-20261209-a", "BUG-20261209-z"]);
    expect(bugs[1]?.status).toBe("Urgent");
  });
});
