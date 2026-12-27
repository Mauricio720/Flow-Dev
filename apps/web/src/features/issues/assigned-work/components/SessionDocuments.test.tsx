import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { comprehensionView, requestView } from "@/test/comprehensionView";
import { EXPERIENCE_TEXT, openedMode, readyView, serveDocument } from "@/test/documentReading";
import { sessionOf } from "@/test/execution";
import { serveArtifacts, sessionDocumentOf, specDocumentOf } from "@/test/sessionDocuments";
import { P, T } from "@/test/tasks";
import type { SessionDocument } from "../sessionDocumentsModel";
import { SessionWorkspace } from "./SessionWorkspace";

const SESSION = sessionOf({ runtime: "terminal", status: "ended" });
const FIRST = sessionDocumentOf("a");
const SECOND = sessionDocumentOf("b", { updatedAt: "2026-11-22T11:00:00.000Z" });

const workspace = (documents: SessionDocument[], reader = false) => <SessionWorkspace scope={{ projectId: P, taskId: T }} session={SESSION} reader={reader} documents={documents} onOpenSession={() => undefined} />;
const item = (name: RegExp) => within(screen.getByRole("list", { name: "Documentos do trabalho" })).getByRole("button", { name });
const isOpen = (name: RegExp) => item(name).getAttribute("aria-current") === "true";

beforeEach(serveArtifacts);

describe("CA-07 documents that arrive with the session open", () => {
  it("opens the newest by itself while nobody chose one", async () => {
    const { rerender } = render(workspace([FIRST]));
    expect(await screen.findByText("Conteúdo de a")).toBeTruthy();
    rerender(workspace([SECOND, FIRST]));
    expect(await screen.findByText("Conteúdo de b")).toBeTruthy();
    expect(isOpen(/Documento b/)).toBe(true);
    expect(screen.queryByText("Novo")).toBeNull();
  });

  it("keeps the chosen document open, marks the arrival as new and clears the mark once opened", async () => {
    const { rerender } = render(workspace([FIRST]));
    await userEvent.click(item(/Documento a/));
    rerender(workspace([SECOND, FIRST]));
    expect(isOpen(/Documento a/)).toBe(true);
    expect(within(item(/Documento b/)).getByText("Novo")).toBeTruthy();
    await userEvent.click(item(/Documento b/));
    expect(await screen.findByText("Conteúdo de b")).toBeTruthy();
    expect(screen.queryByText("Novo")).toBeNull();
  });

  it("marks a document that changed while another one is being read", async () => {
    const { rerender } = render(workspace([SECOND, FIRST]));
    await userEvent.click(item(/Documento a/));
    rerender(workspace([{ ...SECOND, revision: "2" }, FIRST]));
    expect(isOpen(/Documento a/)).toBe(true);
    expect(within(item(/Documento b/)).getByText("Novo")).toBeTruthy();
  });
});

describe("experience prepared by the session", () => {
  it("opens the document in Experiência while it is prepared and fills it in place", async () => {
    serveDocument(comprehensionView({ request: requestView({ state: "running" }) }));
    render(workspace([specDocumentOf("s")]));
    expect((await openedMode()).textContent).toBe("Experiência");
    serveDocument(readyView());
    await act(async () => void window.dispatchEvent(new Event("focus")));
    expect(await screen.findByText(EXPERIENCE_TEXT)).toBeTruthy();
  });

  it("opens the text when the experience failed", async () => {
    serveDocument(comprehensionView({ request: requestView({ state: "failed", reason: "usage_limit" }) }));
    render(workspace([specDocumentOf("s")]));
    expect((await openedMode()).textContent).toBe("Texto");
  });
});

describe("CA-06 who sees the documents", () => {
  it.each([true, false])("shows them in an external terminal session when reader is %s", async (reader) => {
    serveDocument(readyView());
    render(workspace([specDocumentOf("s"), FIRST], reader));
    expect(await screen.findByText(EXPERIENCE_TEXT)).toBeTruthy();
    await userEvent.click(screen.getByRole("tab", { name: "Texto" }));
    expect(await screen.findByText("Conteúdo de s")).toBeTruthy();
    await userEvent.click(item(/Documento a/));
    expect(await screen.findByText("Conteúdo de a")).toBeTruthy();
    expect(screen.queryByRole("tab", { name: "Experiência" })).toBeNull();
  });
});
