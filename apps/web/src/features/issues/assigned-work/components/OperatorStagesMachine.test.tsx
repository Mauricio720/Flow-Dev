import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { qaGet, regressionGet, taskSetGet } from "@/test/operatorStages";
import { qaOf } from "@/test/qa";
import { regressionOf } from "@/test/regression";
import { viewOf as taskSetViewOf } from "@/test/taskSet";
import { CART_PROJECT, T, approvedDetail } from "@/test/tasks";
import { snapshotOf } from "@/test/work";
import type { WorkView } from "../contract";
import { WorkDetail } from "./WorkDetail";

const NOTICE = "Este trabalho está na máquina casa.";
const BRING = "Trazer para esta máquina";

beforeEach(() => {
  taskSetGet.mockResolvedValue(taskSetViewOf(null, []));
  qaGet.mockResolvedValue(qaOf(null));
  regressionGet.mockResolvedValue(regressionOf(null));
});

async function open(machine: WorkView["machine"]) {
  render(<WorkDetail project={CART_PROJECT} initial={{ taskId: T, work: { kind: "ready", snapshot: snapshotOf({ machine }, approvedDetail()) } }} />);
  await act(async () => undefined);
  await userEvent.click(screen.getByRole("tab", { name: /^Planejamento/ }));
}

const stageAction = () => within(screen.getByRole("region", { name: "Estado e ações da etapa" })).queryAllByRole("button");

describe("work opened outside the owner machine", () => {
  it("V-11b keeps the stages readable, explains the block and offers no execute action", async () => {
    await open({ state: "other", name: "casa", version: 3, transferable: true });
    expect(screen.getByText(NOTICE)).toBeInstanceOf(HTMLElement);
    expect(screen.getByRole("button", { name: BRING })).toBeInstanceOf(HTMLButtonElement);
    expect(screen.getByRole("tablist", { name: "Etapas do trabalho" })).toBeInstanceOf(HTMLElement);
    expect(screen.getByText("Somente leitura nesta máquina. O trabalho está na máquina casa.")).toBeInstanceOf(HTMLElement);
    expect(screen.queryByText(/Apenas a pessoa operadora/)).toBeNull();
    expect(stageAction()).toEqual([]);
  });

  it.each([{ state: "here" as const, name: "casa", version: 3 }, { state: "none" as const, name: null, version: 0 }])("V-11d shows no machine notice and keeps the actions when the owner state is $state", async (machine) => {
    await open({ ...machine, transferable: false });
    expect(screen.queryByRole("region", { name: "Máquina do trabalho" })).toBeNull();
    expect(screen.queryByText(/Somente leitura/)).toBeNull();
    expect(stageAction().length).toBeGreaterThan(0);
  });
});
