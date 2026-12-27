import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { SESSION_SCOPE, eventEntryOf, messageOf, timelineOf } from "@/test/session";
import { SessionConversation } from "./SessionConversation";

const timeline = vi.mocked(trpc.tasks.session.timeline.query);

async function show(page: ReturnType<typeof timelineOf>, session = sessionOf({ runtime: "flow_dev", status: page.status })) {
  timeline.mockResolvedValue(page);
  render(<SessionConversation scope={SESSION_SCOPE} session={session} reader={false} />);
  await screen.findByRole("list", { name: "Conversa com o Claude" });
  await act(async () => undefined);
}

describe("SessionConversation entries and status", () => {
  it("V-28i puts the entries in a polite live region, renders the Claude text as escaped Markdown, and marks the queue", async () => {
    await show(timelineOf({ entries: [messageOf({ content: "**Feito** <script>x</script>" }), messageOf({ id: "m2", role: "user", content: "Use o Button existente", queued: true }), eventEntryOf()] }));
    const list = screen.getByRole("list", { name: "Conversa com o Claude" });
    expect(list.getAttribute("aria-live")).toBe("polite");
    expect(within(list).getByText("Feito").tagName).toBe("STRONG");
    expect(list.querySelector("script")).toBeNull();
    expect(within(list).getByText(/<script>x<\/script>/)).toBeTruthy();
    expect(within(list).getByText("Na fila")).toBeTruthy();
    expect(within(list).getByText("Rodou: pnpm test")).toBeTruthy();
  });

  it("V-28e marks a message that was not delivered, and not as queued", async () => {
    await show(timelineOf({ status: "ended", entries: [messageOf({ id: "m9", role: "user", content: "Pode seguir", undelivered: true })] }));
    expect(screen.getByText("Não entregue")).toBeTruthy();
    expect(screen.queryByText("Na fila")).toBeNull();
  });

  it("V-28i shows the status labels Precisa de você and Interrompida from the timeline", async () => {
    await show(timelineOf({ status: "asking", entries: [] }));
    expect(screen.getByText("Precisa de você")).toBeTruthy();
  });

  it("V-28i shows Interrompida with the restart note from the conversation", async () => {
    await show(timelineOf({ status: "interrupted", entries: [messageOf({ id: "n1", role: "system", content: "Sessão interrompida às 14:32. Envie uma mensagem para retomar." })] }));
    expect(screen.getByText("Interrompida")).toBeTruthy();
    expect(screen.getByText("Sessão interrompida às 14:32. Envie uma mensagem para retomar.")).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Mensagem para o Claude" })).toBeTruthy();
  });
});
