import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { trpc } from "@/lib/trpc/client";
import { sessionOf } from "@/test/execution";
import { messageOf, questionOf, timelineOf } from "@/test/session";
import { mockNarrowScreen, serveArtifacts, sessionDocumentOf } from "@/test/sessionDocuments";
import { P, T } from "@/test/tasks";
import type { SessionDocument } from "../sessionDocumentsModel";
import { SessionWorkspace } from "./SessionWorkspace";

const SESSION = sessionOf({ runtime: "flow_dev", status: "asking" });
const tab = (name: RegExp) => screen.getByRole("tab", { name });
const panel = (name: string) => document.querySelector<HTMLElement>(`[role=tabpanel][aria-label="${name}"]`);

async function mount(documents: SessionDocument[], narrow = false) {
  mockNarrowScreen(narrow);
  vi.mocked(trpc.tasks.session.timeline.query).mockResolvedValue(timelineOf({ status: "asking", entries: [messageOf(), questionOf()] }));
  render(<SessionWorkspace scope={{ projectId: P, taskId: T }} session={SESSION} reader={false} documents={documents} onOpenSession={() => undefined} />);
  await screen.findByText("Vou começar pela análise.");
  await act(async () => undefined);
}

beforeEach(serveArtifacts);

describe("CA-04 wide screen", () => {
  it("shows the conversation next to the document", async () => {
    await mount([sessionDocumentOf("a")]);
    expect(panel("Conversa")!.hasAttribute("inert")).toBe(false);
    expect(panel("Documento")!.hasAttribute("inert")).toBe(false);
    expect(await screen.findByText("Conteúdo de a")).toBeTruthy();
  });

  it("gives the whole area to the conversation when there is no document", async () => {
    await mount([]);
    expect(panel("Documento")).toBeNull();
    expect(screen.queryByRole("tablist", { name: "Partes da sessão" })).toBeNull();
  });
});

describe("CA-05 narrow screen", () => {
  it("shows one part at a time, by click and by keyboard", async () => {
    await mount([sessionDocumentOf("a")], true);
    expect(tab(/^Conversa/).getAttribute("aria-selected")).toBe("true");
    expect(panel("Documento")!.hasAttribute("inert")).toBe(true);
    await userEvent.click(tab(/^Documento/));
    expect(panel("Conversa")!.hasAttribute("inert")).toBe(true);
    expect(panel("Documento")!.hasAttribute("inert")).toBe(false);
    await userEvent.keyboard("{ArrowLeft}");
    expect(document.activeElement).toBe(tab(/^Conversa/));
    expect(panel("Documento")!.hasAttribute("inert")).toBe(true);
  });

  it("tells that a question waits and keeps the answer and the message while switching", async () => {
    await mount([sessionDocumentOf("a")], true);
    await userEvent.click(screen.getByRole("radio", { name: /Qualquer pessoa/ }));
    fireEvent.change(screen.getByRole("textbox", { name: "Mensagem para o Claude" }), { target: { value: "Rode o lint" } });
    expect(tab(/^Conversa/).textContent).toBe("Conversa");
    await userEvent.click(tab(/^Documento/));
    expect(tab(/^Conversa/).textContent).toContain("aguardando você");
    await userEvent.click(tab(/^Conversa/));
    expect(screen.getByRole<HTMLInputElement>("radio", { name: /Qualquer pessoa/ }).checked).toBe(true);
    expect(screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Mensagem para o Claude" }).value).toBe("Rode o lint");
  });
});

describe("CA-05 waiting notice when the session changes", () => {
  const ASKING = timelineOf({ status: "asking", entries: [messageOf(), questionOf()] });
  const QUIET = timelineOf({ status: "running", entries: [messageOf()] });
  const workspace = (session: ReturnType<typeof sessionOf>) => <SessionWorkspace scope={{ projectId: P, taskId: T }} session={session} reader={false} documents={[sessionDocumentOf("a")]} onOpenSession={() => undefined} />;

  async function changeSession(next: ReturnType<typeof sessionOf>, timeline = ASKING) {
    mockNarrowScreen(true);
    vi.mocked(trpc.tasks.session.timeline.query).mockResolvedValue(ASKING);
    const { rerender } = render(workspace(SESSION));
    await screen.findByText("Vou começar pela análise.");
    await userEvent.click(tab(/^Documento/));
    expect(tab(/^Conversa/).textContent).toContain("aguardando você");
    vi.mocked(trpc.tasks.session.timeline.query).mockResolvedValue(timeline);
    rerender(workspace(next));
    await act(async () => undefined);
  }

  it("goes away in an external terminal session", async () => {
    await changeSession(sessionOf({ id: "external", runtime: "terminal", status: "ended" }));
    expect(tab(/^Conversa/).textContent).toBe("Conversa");
  });

  it("goes away in a session without a question", async () => {
    await changeSession(sessionOf({ id: "quiet", runtime: "flow_dev", status: "running" }), QUIET);
    expect(tab(/^Conversa/).textContent).toBe("Conversa");
  });

  it("stays in another session that also waits for an answer", async () => {
    await changeSession(sessionOf({ id: "asking", runtime: "flow_dev", status: "asking" }));
    expect(tab(/^Conversa/).textContent).toContain("aguardando você");
  });
});
