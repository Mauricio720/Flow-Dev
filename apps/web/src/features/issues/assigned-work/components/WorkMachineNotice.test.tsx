import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { P, T } from "@/test/tasks";
import type { MachineView } from "../machineContract";
import { WorkMachineNotice } from "./WorkMachineNotice";

const AT_HOME: MachineView = { state: "other", name: "casa", version: 3, transferable: true };
const SCOPE = { projectId: P, taskId: T };
const show = (patch: Partial<MachineView> = {}) => render(<WorkMachineNotice machine={{ ...AT_HOME, ...patch }} scope={SCOPE} refresh={async () => undefined} />);

describe("WorkMachineNotice", () => {
  it("V-11b names the owner and offers to bring the work to this machine", () => {
    show();
    expect(screen.getByRole("region", { name: "Máquina do trabalho" }).textContent).toContain("Este trabalho está na máquina casa.");
    expect(screen.getByRole("button", { name: "Trazer para esta máquina" })).toBeInstanceOf(HTMLButtonElement);
  });

  it("V-11c names the owner without the action when the work cannot be brought by this person or is closed", () => {
    show({ transferable: false });
    expect(screen.getByText("Este trabalho está na máquina casa.")).toBeInstanceOf(HTMLElement);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([{ state: "here" as const, name: "casa", version: 3 }, { state: "none" as const, name: null, version: 0 }])("V-11d says nothing when the owner state is $state", (machine) => {
    const { container } = show({ ...machine, transferable: false });
    expect(container.childElementCount).toBe(0);
  });
});
