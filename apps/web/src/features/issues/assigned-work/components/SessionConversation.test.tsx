import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { previewGet, previewOf } from "@/test/machine";
import { SESSION_SCOPE, messageOf, permissionOf, questionOf, timelineOf } from "@/test/session";
import { SessionConversation } from "./SessionConversation";

const timeline = vi.mocked(trpc.tasks.session.timeline.query);
const READ_ONLY = "Só quem abriu a sessão, enquanto for a operadora, pode responder.";

async function show(page: ReturnType<typeof timelineOf>, session = sessionOf({ runtime: "flow_dev", status: page.status }), reader = false) {
  timeline.mockResolvedValue(page);
  render(<SessionConversation scope={SESSION_SCOPE} session={session} reader={reader} />);
  await screen.findByRole("list", { name: "Conversa com o Claude" });
  await act(async () => undefined);
}

describe("SessionConversation", () => {
  it("V-28g gives the people who cannot control the session the conversation and the note, with no field, buttons or controls", async () => {
    await show(timelineOf({ status: "asking", control: "none", entries: [messageOf(), questionOf(), permissionOf({ id: "p2" })] }));
    expect(screen.getByText("Vou começar pela análise.")).toBeTruthy();
    expect(screen.getByText(READ_ONLY)).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("V-28g keeps an ended session read-only for the person who opened it: conversation, no field, no controls, no note", async () => {
    await show(timelineOf({ status: "ended", control: "full", entries: [messageOf(), messageOf({ id: "m2", role: "user", content: "Rode também o lint" })] }));
    expect(screen.getByText("Rode também o lint")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByText(READ_ONLY)).toBeNull();
  });

  it("shows the field and the controls to the person who controls an active session", async () => {
    await show(timelineOf({ status: "running", control: "full", entries: [messageOf()] }));
    expect(screen.getByRole("textbox", { name: "Mensagem para o Claude" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Interromper" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Encerrar" })).toBeTruthy();
  });

  it("V-11a shows only stop and end controls when another machine owns the session", async () => {
    await show(timelineOf({ status: "asking", control: "stop_only", entries: [messageOf(), questionOf(), permissionOf({ id: "p2" })] }));
    expect(screen.getByRole("button", { name: "Interromper" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Encerrar" })).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.queryByRole("button", { name: "Responder" })).toBeNull();
  });

  it.each([[false, 1], [true, 0]])("V-11j points to the transfer after ending only when the owner signal is online=%s", async (online, hints) => {
    previewGet.mockResolvedValue(previewOf({ owner: { name: "casa", online, lastSeenAt: null } }));
    await show(timelineOf({ status: "waiting", control: "stop_only", entries: [messageOf()] }));
    await userEvent.click(screen.getByRole("button", { name: "Encerrar" }));
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Encerrar sessão" }));
    await act(async () => undefined);
    expect(previewGet).toHaveBeenCalledOnce();
    expect(screen.queryAllByText("casa não está respondendo. O pedido só é atendido quando ela voltar. Para continuar sem ela, use “Trazer para esta máquina” no topo do trabalho.")).toHaveLength(hints);
  });

  it("CA-08 CA-10 docks the pending question outside the messages and brings it back as a summary once answered", async () => {
    await show(timelineOf({ status: "asking", entries: [messageOf(), questionOf()] }));
    const list = screen.getByRole("list", { name: "Conversa com o Claude" });
    const dock = screen.getByRole("group", { name: "Pedido aguardando você" });
    expect(within(dock).getByRole("button", { name: "Enviar respostas" })).toBeTruthy();
    expect(within(list).queryByRole("radio")).toBeNull();
    vi.mocked(trpc.tasks.session.answerQuestion.mutate).mockResolvedValue({ ok: true } as never);
    timeline.mockResolvedValue(timelineOf({ entries: [messageOf(), questionOf({ status: "answered", answers: { "Quem pode ver os comentários?": "Qualquer pessoa" } })] }));
    await userEvent.click(within(dock).getByRole("radio", { name: /Qualquer pessoa/ }));
    await userEvent.click(within(dock).getByRole("button", { name: "Enviar respostas" }));
    expect(await within(list).findByText("Respondida", {}, { timeout: 4_000 })).toBeTruthy();
    expect(within(dock).queryByRole("button")).toBeNull();
  });

  it("CA-10 docks a pending approval with its actions and tells how many requests wait after it", async () => {
    await show(timelineOf({ status: "asking", entries: [permissionOf(), questionOf()] }));
    const dock = screen.getByRole("group", { name: "Pedido aguardando você" });
    expect(within(dock).getByRole("region", { name: "Aprovação do Claude Code" })).toBeTruthy();
    expect(within(dock).getAllByRole("button").length).toBeGreaterThanOrEqual(3);
    expect(within(dock).getByText("Mais 1 pedido aguarda você depois deste.")).toBeTruthy();
    expect(within(dock).queryByRole("radio")).toBeNull();
  });

  it("CA-08 keeps the pending request in the messages for who cannot answer", async () => {
    await show(timelineOf({ status: "asking", control: "none", entries: [questionOf()] }));
    expect(screen.queryByRole("group", { name: "Pedido aguardando você" })).toBeNull();
    expect(within(screen.getByRole("list", { name: "Conversa com o Claude" })).getByText("Aguardando a pessoa operadora")).toBeTruthy();
  });
});
