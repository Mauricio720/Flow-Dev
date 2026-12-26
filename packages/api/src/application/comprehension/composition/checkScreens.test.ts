import { describe, expect, it } from "vitest";
import { screensModuleSchema } from "../contract/modules/screens";
import { checkLinks } from "./checkLinks";

const element = (id: string, goTo: string | null = null) => ({ id, area: "main", kind: "button", label: "Confirmar", value: null, items: [], rows: [], tone: "neutral", active: false, goTo });
const screen = (id: string, overrides: Record<string, unknown> = {}) => ({ id, title: "Tela", surface: "page", address: null, purpose: "Decide.", elements: [element("e1")], notes: [], unitIds: ["u1"], ...overrides });
const input = (screens: unknown[]) => ({ id: "m1", questionId: "q1", title: "Telas", unitIds: ["u1"], emphasis: "lead", depth: "essential", type: "screens", screens });
const linked = (screens: unknown[]) => checkLinks(screensModuleSchema.parse(input(screens)));

describe("screens module", () => {
  it("accepts a button that opens another screen and a note on an element of the screen", () => {
    expect(linked([screen("a", { elements: [element("e1", "b")], notes: [{ elementId: "e1", text: "Inicia.", unitIds: ["u1"] }] }), screen("b")])).toBe(true);
  });

  it("refuses a missing screen, a note on another screen and repeated ids", () => {
    expect(linked([screen("a", { elements: [element("e1", "fora")] })])).toBe(false);
    expect(linked([screen("a", { notes: [{ elementId: "e2", text: "Inicia.", unitIds: ["u1"] }] }), screen("b", { elements: [element("e2")] })])).toBe(false);
    expect(linked([screen("a"), screen("a")])).toBe(false);
  });

  it("limits screens and elements", () => {
    const parses = (screens: unknown[]) => screensModuleSchema.safeParse(input(screens)).success;
    expect(parses(Array.from({ length: 8 }, (_, index) => screen(`s${index}`)))).toBe(true);
    expect(parses(Array.from({ length: 9 }, (_, index) => screen(`s${index}`)))).toBe(false);
    expect(parses([screen("a", { elements: Array.from({ length: 17 }, (_, index) => element(`e${index}`)) })])).toBe(false);
  });
});
