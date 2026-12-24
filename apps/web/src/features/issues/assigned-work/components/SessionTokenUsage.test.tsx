import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sessionOf } from "@/test/execution";
import { SessionDialogPanel } from "./SessionDialogPanel";

const TOKENS = { input: 1200, cacheRead: 250_000, cacheWrite: 8000, output: 3400, total: 262_600, at: "2026-12-16T19:02:00.000Z" };
const AWAITING = "Tokens · aguardando a primeira resposta";
const UNRECORDED = "Tokens · não registrado";

function showSession(patch: Parameters<typeof sessionOf>[0], reader = false) {
  const session = sessionOf({ runtime: "flow_dev", status: "ended", ...patch });
  return render(<SessionDialogPanel scope={{ projectId: "project", taskId: "task" }} session={session} reader={reader} />);
}

describe("session token usage in the session dialog", () => {
  it("V-12a shows the total and the breakdown with the cache added up", () => {
    showSession({ tokens: TOKENS });
    expect(screen.getByText("262.600").closest("p")!.textContent).toBe("262.600 no total");
    expect(screen.getByText("Entrada 1.200 · Cache 258.000 · Saída 3.400")).toBeDefined();
  });

  it("CA-07 keeps the tokens in a block outside the area that scrolls, before the conversation", () => {
    showSession({ tokens: TOKENS });
    const block = screen.getByRole("region", { name: "Consumo da sessão" });
    expect(block.parentElement!.firstElementChild).toBe(block);
    expect(within(block).getByText("262.600")).toBeDefined();
  });

  it.each(["opening", "running", "waiting", "asking", "interrupted"] as const)("V-12b waits for the first response of a %s session", (status) => {
    showSession({ status, tokens: null });
    expect(screen.getByText(AWAITING)).toBeDefined();
    expect(screen.queryByText(UNRECORDED)).toBeNull();
  });

  it.each(["ended", "launch_failed"] as const)("V-12c tells that a %s session has no record", (status) => {
    showSession({ status, tokens: null });
    expect(screen.getByText(UNRECORDED)).toBeDefined();
  });

  it("V-12c tells that a session in an external terminal has no record", () => {
    showSession({ runtime: "terminal", status: "running", tokens: null });
    expect(screen.getByText(UNRECORDED)).toBeDefined();
    expect(screen.queryByText(AWAITING)).toBeNull();
  });

  it("V-12d shows a reader the same tokens and no account limit", () => {
    const view = showSession({ tokens: TOKENS }, true);
    expect(screen.getByText("262.600").closest("p")!.textContent).toBe("262.600 no total");
    expect(screen.getByText("Entrada 1.200 · Cache 258.000 · Saída 3.400")).toBeDefined();
    expect(view.container.textContent).not.toMatch(/Janela|Semana|%/);
  });

  it("V-12e shows totals above two billion", () => {
    showSession({ tokens: { ...TOKENS, total: 3_000_000_000 } });
    expect(screen.getByText("3.000.000.000")).toBeDefined();
  });
});
