import { describe, expect, it } from "vitest";
import { launchFailedReason, MALFORMED_REPORT_REASON, NO_REPORT_REASON, REPORT_TRUNCATION_MARKER } from "./publicationReasons";
import { parsePublicationReport } from "./publicationReport";

const repository = { owner: "acme", name: "app" };

describe("publication report parser", () => {
  it("parses opened reports and validates repository URLs", () => {
    const outcome = parsePublicationReport({ text: "status: OPENED\nurl: https://github.com/acme/app/pull/57\n## Commits\n- first\n- second\n## Left out\n- file.txt", repository });
    expect(outcome).toMatchObject({ state: "opened", prUrl: "https://github.com/acme/app/pull/57", reason: null, commits: ["first", "second"], leftOut: ["file.txt"] });
    expect(parsePublicationReport({ text: " Status:  opened \nURL: https://github.com/acme/app/pull/57", repository }).state).toBe("opened");
    expect(parsePublicationReport({ text: "status: OPENED", repository }).reason).toBe("O relatório trouxe um link de PR inválido.");
    expect(parsePublicationReport({ text: "status: OPENED\nurl: https://github.com/other/app/pull/57", repository }).reason).toBe("O relatório trouxe um link de PR inválido.");
  });

  it("stores at most 16 KB plus the truncation marker and limits reasons", () => {
    const outcome = parsePublicationReport({ text: `status: BLOCKED\nreason: ${"r".repeat(800)}\n${"x".repeat(20_000)}`, repository });
    expect(outcome.state).toBe("blocked");
    expect(outcome.reason).toHaveLength(500);
    expect(outcome.report?.endsWith(REPORT_TRUNCATION_MARKER)).toBe(true);
    expect(Buffer.byteLength(outcome.report!.slice(0, -REPORT_TRUNCATION_MARKER.length))).toBe(16_384);
  });

  it("distinguishes a blocked report, malformed content, and a missing report", () => {
    const blocked = parsePublicationReport({ text: "status: BLOCKED\nreason: gh auth status falhou; rode gh auth login\n## Commits\n- commit abc", repository });
    expect(blocked).toMatchObject({ state: "blocked", reason: "gh auth status falhou; rode gh auth login", commits: ["commit abc"] });
    expect(parsePublicationReport({ text: "status: BLOCKED", repository }).reason).toBe(MALFORMED_REPORT_REASON);
    expect(parsePublicationReport({ text: "status: TALVEZ", repository }).reason).toBe(MALFORMED_REPORT_REASON);
    expect(parsePublicationReport({ text: null, repository }).reason).toBe(NO_REPORT_REASON);
    expect(launchFailedReason("runtime indisponível")).toBe("Não foi possível abrir a sessão de publicação: runtime indisponível");
  });
});
