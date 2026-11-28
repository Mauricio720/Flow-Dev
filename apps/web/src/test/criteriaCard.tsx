import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { CriteriaCard } from "@/features/issues/assigned-work/components/CriteriaCard";
import type { CriteriaView } from "@/features/issues/assigned-work/sessionContract";
import { criteriaOf } from "./session";

export const APPROVE_CRITERIA = { name: "Aprovar critérios" };
export const REQUEST_ADJUSTMENT = { name: "Pedir ajuste" };
export const SEND_ADJUSTMENT = { name: "Enviar ajuste" };
export const APPROVED_AT = new Date(2026, 10, 27, 14, 10).toISOString();
export const ADJUSTED_AT = new Date(2026, 10, 27, 14, 5).toISOString();

type Options = { canDecide?: boolean; pending?: boolean; error?: string | null };
type Handlers = { onApprove: () => void; onAdjust: (text: string) => void };

function cardOf(patch: Partial<CriteriaView>, options: Options, handlers: Handlers) {
  return <CriteriaCard criteria={criteriaOf(patch).criteria} canDecide={options.canDecide ?? true} pending={options.pending ?? false} error={options.error ?? null} {...handlers} />;
}

export function showCriteriaCard(patch: Partial<CriteriaView> = {}, options: Options = {}) {
  const handlers = { onApprove: vi.fn(), onAdjust: vi.fn() };
  const view = render(cardOf(patch, options, handlers));
  return { ...handlers, rerender: (nextPatch: Partial<CriteriaView>, nextOptions: Options) => view.rerender(cardOf(nextPatch, nextOptions, handlers)) };
}

export async function openAdjustment() {
  await userEvent.click(screen.getByRole("button", REQUEST_ADJUSTMENT));
  return screen.getByLabelText("O que ajustar") as HTMLTextAreaElement;
}
