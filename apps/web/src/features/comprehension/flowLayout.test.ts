import { describe, expect, it } from "vitest";
import { flowBlock } from "@/test/comprehension";
import { flowLayout, flowLevels } from "./flowLayout";

const node = (id: string) => ({ ...flowBlock.nodes[0]!, id, label: id });
const edge = (from: string, to: string) => ({ from, to, label: null });

describe("flowLayout", () => {
  it("V-10g gives every node a single level when the flow branches and goes back", () => {
    const nodes = ["a", "b", "c", "d"].map(node);
    const edges = [edge("a", "b"), edge("a", "c"), edge("b", "d"), edge("c", "d"), edge("d", "b")];
    expect([...flowLevels(nodes, edges)].sort()).toEqual([["a", 0], ["b", 1], ["c", 1], ["d", 2]]);
    expect(flowLayout(nodes, edges).map((row) => row.map((placed) => placed.node.id))).toEqual([["a"], ["b", "c"], ["d"]]);
  });

  it("V-10g places a cycle without a starting node from its first node", () => {
    expect([...flowLevels(["a", "b"].map(node), [edge("a", "b"), edge("b", "a")])]).toEqual([["a", 0], ["b", 1]]);
  });
});
