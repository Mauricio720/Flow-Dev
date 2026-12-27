import { vi } from "vitest";
import type { SessionDocument } from "@/features/issues/assigned-work/sessionDocumentsModel";
import { trpc } from "@/lib/trpc/client";
import { T } from "./tasks";

export function sessionDocumentOf(id: string, patch: Partial<SessionDocument> = {}): SessionDocument {
  return { id, label: `Documento ${id}`, path: `docs/${id}.md`, updatedAt: "2026-11-22T10:00:00.000Z", revision: "1", version: "1", document: null, ...patch };
}

export function specDocumentOf(id: string, patch: Partial<SessionDocument> = {}) {
  return sessionDocumentOf(id, { label: "Spec", document: { kind: "spec", taskId: T, id }, ...patch });
}

export function serveArtifacts() {
  vi.mocked(trpc.tasks.artifacts.list.query).mockResolvedValue([]);
  vi.mocked(trpc.tasks.artifacts.get.query).mockImplementation((({ artifactId }: { artifactId: string }) => Promise.resolve({ id: artifactId, path: `docs/${artifactId}.md`, version: 1, content: `Conteúdo de ${artifactId}` })) as never);
}

export function mockNarrowScreen(narrow: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: narrow && query.includes("max-width"), media: query, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
}
