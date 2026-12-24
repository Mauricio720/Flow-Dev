import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { SESSION_SCOPE, messageOf, timelineOf } from "@/test/session";
import { SessionConversation } from "./SessionConversation";

const timeline = vi.mocked(trpc.tasks.session.timeline.query);
const CLAUDE_WORKING = "Claude está trabalhando…";
const NOT_WORKING_STATUSES = ["opening", "asking", "waiting", "interrupted", "unconfirmed", "ended", "launch_failed"] as const;

async function show(page: ReturnType<typeof timelineOf>, agent: "claude" | "codex" = "claude") {
  timeline.mockResolvedValue(page);
  render(<SessionConversation scope={SESSION_SCOPE} session={sessionOf({ runtime: "flow_dev", agent, status: page.status })} reader={page.control === "none"} />);
  await act(async () => undefined);
}

describe("SessionConversation working notice", () => {
  it("CA-01 shows the Claude working notice in a status region after the conversation entries", async () => {
    await show(timelineOf({ status: "running", entries: [messageOf()] }));
    const notice = screen.getByText(CLAUDE_WORKING);
    expect(notice.getAttribute("role")).toBe("status");
    const list = screen.getByRole("list", { name: "Conversa com o Claude" });
    expect(list.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("CA-01 names Codex in the working notice of a Codex session", async () => {
    await show(timelineOf({ status: "running" }), "codex");
    expect(screen.getByText("Codex está trabalhando…")).toBeTruthy();
  });

  it.each(NOT_WORKING_STATUSES)("CA-02 hides the working notice when the session is %s", async (status) => {
    await show(timelineOf({ status, entries: [messageOf()] }));
    expect(screen.queryByText(/está trabalhando…/)).toBeNull();
  });

  it("CA-05 shows the working notice to a reader, without field or controls", async () => {
    await show(timelineOf({ status: "running", control: "none" }));
    expect(screen.getByText(CLAUDE_WORKING)).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("CA-06 hides the animated dots from assistive technology and offers no action in the notice", async () => {
    await show(timelineOf({ status: "running" }));
    const notice = screen.getByText(CLAUDE_WORKING).parentElement!;
    const dots = notice.querySelector("[aria-hidden='true']");
    expect(dots?.children).toHaveLength(3);
    expect(dots?.textContent).toBe("");
    expect(notice.querySelector("button")).toBeNull();
  });
});
