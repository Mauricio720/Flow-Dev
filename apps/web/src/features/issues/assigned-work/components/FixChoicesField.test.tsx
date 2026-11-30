import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AGENTS, OPUS_MAX } from "@/test/terminal";
import type { FixChoices } from "../reviewContract";
import type { AgentOption } from "../terminalContract";
import { FixChoicesField } from "./FixChoicesField";

const TYPE_ORDER = ["frontend", "backend", "docs", "test", "infra", "refactor", "chore", "bugfix"];
const WITH_CODEX: AgentOption[] = [AGENTS[0]!, { agent: "codex", available: true, reason: null, models: ["gpt-5"], efforts: ["low", "medium", "high"] }];
const CODEX_HIGH = { agent: "codex", model: "gpt-5", effort: "high" } as const;
const SONNET_LOW = { agent: "claude", model: "sonnet", effort: "low" } as const;

function Harness({ initial, agents = AGENTS }: { initial: FixChoices; agents?: AgentOption[] }) {
  const [value, setValue] = useState(initial);
  return <FixChoicesField agents={agents} value={value} onChange={setValue} failure={null} />;
}

function choiceIn(groupName: string) {
  const group = screen.getByRole("group", { name: groupName });
  const text = (label: string) => (within(group).getByLabelText(label) as HTMLSelectElement).selectedOptions[0]!.text;
  return [text("Agente"), text("Modelo"), text("Esforço")];
}

function followsDefault(type: string) {
  return (within(screen.getByRole("group", { name: type })).getByRole("checkbox", { name: "Seguir o padrão" }) as HTMLInputElement).checked;
}

describe("FixChoicesField", () => {
  it("V-11b opens and closes Escolher por tipo with the keyboard and lists the types in order", async () => {
    render(<Harness initial={{ default: OPUS_MAX, byType: [] }} />);
    const toggle = screen.getByRole("button", { name: "Escolher por tipo" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("group", { name: "backend" })).toBeNull();
    toggle.focus();
    await userEvent.keyboard("{Enter}");
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(toggle);
    const panel = document.getElementById(toggle.getAttribute("aria-controls")!)!;
    const rows = within(panel).getAllByRole("group").filter((group) => TYPE_ORDER.includes(group.querySelector("legend")?.textContent ?? ""));
    expect(rows.map((row) => row.querySelector("legend")!.textContent)).toEqual(TYPE_ORDER);
    expect(TYPE_ORDER.every(followsDefault)).toBe(true);
    await userEvent.keyboard(" ");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  });

  it("V-11c fills the default and the own choice of refactor from the defaults", async () => {
    render(<Harness agents={WITH_CODEX} initial={{ default: CODEX_HIGH, byType: [{ type: "refactor", choice: SONNET_LOW }] }} />);
    expect(choiceIn("Padrão")).toEqual(["Codex", "gpt-5", "Alto"]);
    await userEvent.click(screen.getByRole("button", { name: "Escolher por tipo" }));
    expect(followsDefault("refactor")).toBe(false);
    expect(choiceIn("refactor")).toEqual(["Claude Code", "Sonnet", "Baixo"]);
    expect(TYPE_ORDER.filter(followsDefault)).toEqual(["frontend", "backend", "docs", "test", "infra", "chore", "bugfix"]);
  });
});
