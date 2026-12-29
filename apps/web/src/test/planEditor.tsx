import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { PlanEditorHost } from "./PlanEditorHost";
import { trpc } from "@/lib/trpc/client";
import { planItemOf, planOf } from "./plan";
import { P, T, approvedDetail } from "./tasks";
import { setOf, taskOf } from "./taskSet";

export const SCOPE = { projectId: P, taskId: T };
export const SET = setOf([taskOf("01", { title: "Esquema" }), taskOf("02", { title: "Rotas", dependsOn: ["task_01"] }), taskOf("03", { title: "Tela" }), taskOf("04", { title: "Docs" })]);
export const A = "00000000-0000-4000-8000-0000000000e1";
export const B = "00000000-0000-4000-8000-0000000000e2";
export const OPUS_MAX_INPUT = { agent: "claude", model: "opus", effort: "max" };
export const OPUS_MEDIUM_INPUT = { agent: "claude", model: "opus", effort: "medium" };
export const twoSessions = (patch = {}) => planOf([planItemOf(A, ["task_01", "task_03"]), planItemOf(B, ["task_02", "task_04"])], patch);

const TITLES = ["Esquema", "Rotas", "Tela", "Docs"];

export async function mountEditor(view = twoSessions(), reader = false, set = SET) {
  vi.mocked(trpc.tasks.plan.get.query).mockResolvedValue(view);
  render(<PlanEditorHost detail={approvedDetail()} set={set} reader={reader} />);
  await act(async () => undefined);
}

export function sessionCard(position: number) {
  const list = screen.getByRole("list", { name: "Sessões do plano" });
  return within(list).getByRole("heading", { level: 3, name: new RegExp(`^Sessão ${position}`) }).closest("li")!;
}

export const titlesIn = (container: HTMLElement) => TITLES.filter((title) => within(container).queryByText(title));
export const taskPanel = () => screen.getByRole("region", { name: "Conjunto de tarefas" });
export const listedTask = (title: string) => within(screen.getByRole("list", { name: "Tarefas" })).getByText(title).closest("li")!;
export const taskBox = (number: string) => screen.getByRole("checkbox", { name: new RegExp(`^Selecionar ${number} — `) }) as HTMLInputElement;
export const moveButton = () => screen.getByRole("button", { name: "Mover para…" }) as HTMLButtonElement;
export const openOptions = (position: number) => userEvent.click(within(sessionCard(position)).getByRole("button", { name: `Opções da Sessão ${position}` }));
export const openChoice = (position: number) => userEvent.click(within(sessionCard(position)).getByRole("button", { name: `Alterar o agente da Sessão ${position}` }));

export async function moveTo(numbers: string[], destination: RegExp) {
  for (const number of numbers) await userEvent.click(taskBox(number));
  await userEvent.click(moveButton());
  await userEvent.click(await screen.findByRole("menuitem", { name: destination }));
}

export function taskRow(container: HTMLElement, title: string) {
  return within(container).getByText(title).closest("li")!;
}

export function startDrag(source: HTMLElement) {
  const store = new Map<string, string>();
  const dataTransfer = { setData: (type: string, value: string) => store.set(type, value), getData: (type: string) => store.get(type) ?? "", get types() { return [...store.keys()]; }, effectAllowed: "" };
  fireEvent.dragStart(source, { dataTransfer });
  return { dataTransfer };
}

export function dragOnto(source: HTMLElement, target: HTMLElement) {
  const drag = startDrag(source);
  fireEvent.dragOver(target, drag);
  fireEvent.drop(target, drag);
}

export const removeFromSession = (position: number, title: string) => userEvent.click(within(taskRow(sessionCard(position), title)).getByRole("button", { name: "Remover da sessão" }));
