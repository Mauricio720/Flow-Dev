import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { executionReviewOf } from "@/test/executionReview";
import { SESSION_SCOPE, routeSwitchOf, timelineOf } from "@/test/session";
import { AGENTS, preflightOf } from "@/test/terminal";
import { SessionConversation } from "./SessionConversation";

const timeline = vi.mocked(trpc.tasks.session.timeline.query);
const preflight = vi.mocked(trpc.tasks.terminal.preflight.query);
const decideRouteSwitch = vi.mocked(trpc.tasks.session.decideRouteSwitch.mutate);
const readReview = vi.mocked(trpc.tasks.executionReview.get.query);
const CONFIRM = { name: "Trocar para execução direta" };
const REVIEW_CARD = { name: "Revisão da execução" };

describe("SessionConversation review card after a route switch", () => {
  it("shows the execution review card as soon as the switch to direct execution is confirmed", async () => {
    timeline.mockResolvedValue(timelineOf({ entries: [routeSwitchOf()] }));
    preflight.mockResolvedValue(preflightOf({ agents: AGENTS }));
    readReview.mockResolvedValue(null);
    decideRouteSwitch.mockImplementation(async () => {
      readReview.mockResolvedValue(executionReviewOf({ state: "implementing", rounds: [], actions: [] }));
      timeline.mockResolvedValue(timelineOf({ entries: [routeSwitchOf({ state: "confirmed" })] }));
      return undefined as never;
    });
    render(<SessionConversation scope={SESSION_SCOPE} session={sessionOf({ runtime: "flow_dev", route: "prd", model: "opus", effort: "max" })} reader={false} />);
    await userEvent.click(await screen.findByRole("button", CONFIRM));
    expect(await screen.findByRole("region", REVIEW_CARD)).toBeTruthy();
    expect(screen.getByRole("heading", { name: /Revisão da execução · Implementando/ })).toBeTruthy();
  });
});
