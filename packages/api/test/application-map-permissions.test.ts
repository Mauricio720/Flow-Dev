import "./application-map-access-cases";
import { describe, expect, it } from "vitest";
import { createApplicationMapRouter } from "../src/routers/applicationMap";

describe("application map permissions", () => {
  it("V-08l denies an unauthenticated map request before reading content", async () => {
    const router = createApplicationMapRouter({ view: async () => { throw new Error("should not read"); } } as never);
    const caller = router.createCaller({ principal: null, requestId: "permission-test" });
    await expect(caller.view({ projectId: "00000000-0000-4000-8000-000000000001" })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
