import { describe, expect, it } from "vitest";
import { checkShape } from "./checkShape";
import { moduleUnitIds } from "./moduleUnitIds";

const base = { id: "m1", questionId: "q1", title: "Módulo", unitIds: ["u1"], emphasis: "standard", depth: "essential" };
const section = (modules: unknown[], id = "s1") => ({ id, title: null, opening: false, layout: "wide", modules });
const text = (id = "m1") => ({ ...base, id, type: "text", body: "Explicação" });

describe("checkShape", () => {
  it("MC V-03m keeps valid modules and discards malformed and duplicate IDs whole", () => {
    const result = checkShape([section([text(), { ...text("bad"), body: "" }, text()])]);
    expect(result.sections[0]?.modules.map((module) => module.id)).toEqual(["m1"]);
    expect(result.discarded.map((item) => item.reason)).toEqual(["shape", "shape"]);
  });

  it("MC V-03m keeps the first twelve modules and discards the thirteenth with shape", () => {
    const groups = Array.from({ length: 4 }, (_, index) => section(Array.from({ length: 3 }, (_item, offset) => text(`m${index * 3 + offset}`)), `s${index}`));
    const result = checkShape([...groups, section([text("m12")], "s4")]);
    expect(result.sections.flatMap((item) => item.modules)).toHaveLength(12);
    expect(result.discarded).toEqual([{ module: text("m12"), reason: "shape" }]);
  });

  it("MC V-03d collects claim references from nested module parts", () => {
    const map = { ...base, type: "map", arrangement: "layers", regions: [], nodes: [{ id: "n1", label: "Nó", detail: "D", sense: "source", regionId: null, unitIds: ["u2"] }], edges: [{ from: "n1", to: "n1", label: null, conditional: false, unitIds: ["u3"] }] };
    const parsed = checkShape([section([map])]).sections[0]?.modules[0];
    expect(parsed && moduleUnitIds(parsed)).toEqual(["u1", "u2", "u3"]);
  });

  it("MC V-03g records modules from an invalid section and malformed sections without throwing", () => {
    const result = checkShape([{ ...section([text("m-invalid")]), layout: "grid" }, { ...section([text("m-malformed")]), modules: "not-a-list" }, { ...section([text("m-overflow")]), modules: "bad" }]);
    expect(result.discarded.map((item) => item.reason)).toEqual(["shape"]);
    expect(() => checkShape([null, { modules: null }, { modules: [text("m1")] }])).not.toThrow();
  });

  it("MC V-03g records a valid-shape module with no claims as unknown_unit", () => {
    const result = checkShape([section([{ ...text(), unitIds: [] }])]);
    expect(result.discarded).toMatchObject([{ reason: "unknown_unit" }]);
  });

  it("MC V-03m enforces eight sections and three modules per section", () => {
    const sections = Array.from({ length: 8 }, (_, index) => section([text(`m${index}`)], `s${index}`));
    const result = checkShape([...sections, section([text("m8")], "s8")]);
    expect(result.sections).toHaveLength(8);
    expect(result.sections[0]?.modules).toHaveLength(1);
    expect(result.discarded).toMatchObject([{ module: text("m8"), reason: "shape" }]);

    const fourInOne = checkShape([section([text("a"), text("b"), text("c"), text("d")])]);
    expect(fourInOne.sections[0]?.modules.map(({ id }) => id)).toEqual(["a", "b", "c"]);
    expect(fourInOne.discarded).toEqual([{ module: text("d"), reason: "shape" }]);
  });
});
