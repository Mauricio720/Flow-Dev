import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TASK_STATUS_LABEL } from "@/components/tasks/taskStatus";
import type { TaskStatus } from "../contract";
import { TopBar } from "./TopBar";

const show = (status: TaskStatus | null) => render(<TopBar title="Exportar relatório" status={status} grid={false} onToggleGrid={vi.fn()} rail={null} sources={null} />);

describe("CA-20 TopBar", () => {
  it.each(Object.entries(TASK_STATUS_LABEL) as [TaskStatus, string][])("writes the state %s beside the title", (status, label) => {
    show(status);
    expect(screen.getByTitle("Exportar relatório").textContent).toBe("Exportar relatório");
    expect(screen.getByText(label)).toBeDefined();
  });

  it("shows only the title before the first message", () => {
    show(null);
    for (const label of Object.values(TASK_STATUS_LABEL)) expect(screen.queryByText(label)).toBeNull();
  });
});
