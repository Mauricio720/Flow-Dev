import { screen } from "@testing-library/react";
import { vi } from "vitest";
import type { ComprehensionView } from "@/features/comprehension";
import { trpc } from "@/lib/trpc/client";
import { comprehensionView, experienceView } from "./comprehensionView";

export const documentApi = vi.mocked(trpc.comprehension, true);
export const EXPERIENCE_TEXT = "A skill revisa a feature inteira.";
export const readyView = () => comprehensionView({ state: "ready", experience: experienceView() });

export function serveDocument(view: ComprehensionView) {
  documentApi.view.query.mockResolvedValue(view);
}

export const openedMode = () => screen.findByRole("tab", { selected: true, name: /^(Experiência|Texto)$/ });
export const openedRefs = () => [...new Set(documentApi.view.query.mock.calls.map(([source]) => `${source.sourceType} ${source.ref}`))];
