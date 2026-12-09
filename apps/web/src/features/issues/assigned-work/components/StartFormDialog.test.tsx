import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { describe, expect, it } from "vitest";
import { StartFormDialog } from "./StartFormDialog";

function Harness({ busy = false }: { busy?: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button ref={trigger} type="button" onClick={() => setOpen(true)}>Iniciar revisão</button>
      {open ? <StartFormDialog title="Iniciar a revisão" trigger={trigger} busy={busy} onClose={() => setOpen(false)}>{() => <label>Agente<input /></label>}</StartFormDialog> : null}
    </>
  );
}

describe("StartFormDialog", () => {
  it("V-06a focuses the title on open and returns the focus to the trigger when Esc closes it", async () => {
    render(<Harness />);
    const trigger = screen.getByRole("button", { name: "Iniciar revisão" });
    await userEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Iniciar a revisão" });
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Iniciar a revisão" }));
    expect(dialog.querySelector("input")).not.toBeNull();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  });

  it("V-06a keeps the dialog open on Esc while busy", async () => {
    render(<Harness busy />);
    await userEvent.click(screen.getByRole("button", { name: "Iniciar revisão" }));
    await userEvent.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { name: "Iniciar a revisão" })).toBeDefined();
  });
});
