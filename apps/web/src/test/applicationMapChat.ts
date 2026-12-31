import { vi } from "vitest";
import type { MapActiveRequest, MapChatMessage, MapChatRead, MapRequestSummary } from "@/features/application-map/mapContract";
import { trpc } from "@/lib/trpc/client";
import { mockReactFlow } from "./reactFlow";

export function chatFixture(overrides: Partial<MapChatRead> = {}): MapChatRead {
  return { messages: [], requests: [], nextCursor: null, active: null, removal: null, ...overrides };
}

export function message(id: string, role: MapChatMessage["role"], content: string): MapChatMessage {
  return { id, sequence: Number(id.replace(/\D/g, "")) || 1, role, content, requestId: "r1", createdAt: "2026-12-30T12:00:00.000Z" };
}

export function requestFixture(overrides: Partial<MapRequestSummary> = {}): MapRequestSummary {
  return { id: "r1", state: "done", reason: null, provider: "claude", result: { applied: [], refused: [] }, ...overrides };
}

export function activeRequest(overrides: Partial<MapActiveRequest> = {}): MapActiveRequest {
  return { id: "r1", state: "running", createdAt: "2026-12-30T12:00:00.000Z", machine: null, stalledMachine: null, ...overrides };
}

export function stubMap() {
  mockReactFlow();
  vi.mocked(trpc.applicationMap.chat.query).mockResolvedValue(chatFixture());
  vi.mocked(trpc.applicationMap.history.query).mockResolvedValue({ items: [], nextCursor: null, found: true });
  vi.mocked(trpc.applicationMap.view.query).mockResolvedValue({ changed: false, readOnlyReason: null });
}
