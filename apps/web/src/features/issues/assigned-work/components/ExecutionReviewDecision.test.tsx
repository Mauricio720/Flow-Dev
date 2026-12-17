import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { REVIEW_SESSION_ID, blockedReview, executionReviewOf } from "@/test/executionReview";
import { SESSION_SCOPE } from "@/test/session";
import type { ExecutionReviewData } from "../executionReviewContract";
import { ExecutionReviewDecision } from "./ExecutionReviewDecision";
import { ExecutionReviewSection } from "./ExecutionReviewSection";

const reviewGet = vi.mocked(trpc.tasks.executionReview.get.query);
const accept = vi.mocked(trpc.tasks.executionReview.accept.mutate);
const guide = vi.mocked(trpc.tasks.executionReview.guide.mutate);
const SCOPE = { projectId: SESSION_SCOPE.projectId, taskId: SESSION_SCOPE.taskId };
const KEY = expect.stringMatching(/^[0-9a-f-]{36}$/);
const SEND = { name: "Enviar orientação" };

async function mount(view: ExecutionReviewData) {
  reviewGet.mockResolvedValue(view);
  render(<ExecutionReviewSection scope={SCOPE} sessionId={REVIEW_SESSION_ID} enabled />);
  await screen.findByRole("region", { name: "Revisão da execução" });
}

describe("ExecutionReviewDecision", () => {
  it("V-13d offers no buttons to a reader", async () => {
    await mount(blockedReview([]));
    expect(screen.queryByRole("button", { name: "Aceitar pendências" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Orientar correção" })).toBeNull();
  });

  it("V-13d accepts the pendencies with a request key", async () => {
    accept.mockResolvedValue(undefined as never);
    await mount(blockedReview());
    await userEvent.click(screen.getByRole("button", { name: "Aceitar pendências" }));
    await waitFor(() => expect(accept).toHaveBeenCalledOnce());
    expect(accept).toHaveBeenCalledWith({ ...SCOPE, sessionId: REVIEW_SESSION_ID, requestKey: KEY });
  });

  it("V-13d reuses the request key when the same decision is repeated after a failure", async () => {
    accept.mockRejectedValue(new Error("falha"));
    await mount(blockedReview());
    await userEvent.click(screen.getByRole("button", { name: "Aceitar pendências" }));
    await waitFor(() => expect(accept).toHaveBeenCalledTimes(1));
    await userEvent.click(screen.getByRole("button", { name: "Aceitar pendências" }));
    await waitFor(() => expect(accept).toHaveBeenCalledTimes(2));
    expect(accept.mock.calls[1]![0]).toEqual(accept.mock.calls[0]![0]);
  });

  it("V-13d keeps the send disabled with an empty or 2.001-character guidance and sends a valid one", async () => {
    guide.mockResolvedValue(undefined as never);
    await mount(blockedReview());
    await userEvent.click(screen.getByRole("button", { name: "Orientar correção" }));
    const field = screen.getByLabelText("Orientação para a correção");
    expect((screen.getByRole("button", SEND) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(field, { target: { value: "a".repeat(2_001) } });
    expect((screen.getByRole("button", SEND) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("A orientação pode ter até 2.000 caracteres.")).toBeTruthy();
    fireEvent.change(field, { target: { value: "use o dublê de e-mail dos testes" } });
    await userEvent.click(screen.getByRole("button", SEND));
    await waitFor(() => expect(guide).toHaveBeenCalledOnce());
    expect(guide).toHaveBeenCalledWith({ ...SCOPE, sessionId: REVIEW_SESSION_ID, requestKey: KEY, guidance: "use o dublê de e-mail dos testes" });
  });

  it("shows the server refusal as an alert", async () => {
    accept.mockRejectedValue(Object.assign(new Error("Essa revisão já foi decidida."), { data: { code: "CONFLICT", reason: "execution_review_decided" } }));
    await mount(blockedReview());
    await userEvent.click(screen.getByRole("button", { name: "Aceitar pendências" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Essa revisão já foi decidida.");
  });

  it("renders nothing for a review of another session", async () => {
    reviewGet.mockResolvedValue(executionReviewOf({ sessionId: "00000000-0000-4000-8000-0000000000aa" }));
    render(<ExecutionReviewSection scope={SCOPE} sessionId={REVIEW_SESSION_ID} enabled />);
    await waitFor(() => expect(reviewGet).toHaveBeenCalled());
    expect(screen.queryByRole("region", { name: "Revisão da execução" })).toBeNull();
  });

  it("renders the buttons only through the component props", () => {
    const onAccept = vi.fn();
    render(<ExecutionReviewDecision pending={false} error={null} onAccept={onAccept} onGuide={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Aceitar pendências" })).toBeTruthy();
  });
});
