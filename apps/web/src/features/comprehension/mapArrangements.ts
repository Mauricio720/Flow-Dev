import type { ModuleOf } from "./moduleContract";

export const NODE_WIDTH = 160;
export const NODE_HEIGHT = 56;
export const REGION_PADDING = 16;
export const REGION_HEADER = 24;
const NODE_GAP = 32;
const REGION_GAP = 24;
const HUB_GAP = 64;
const LAYER_COLUMNS = 4;
const SCOPE_COLUMNS = 3;
const TALL_GROUP = 6;

export type MapNodeData = ModuleOf<"map">["nodes"][number];
export type Group = { id: string | null; nodes: MapNodeData[] };
export type Block = { group: Group; columns: number; x: number; y: number; width: number; height: number };

export function blockOf(group: Group, columns: number): Block {
  const used = Math.max(1, Math.min(columns, group.nodes.length));
  const rows = Math.max(1, Math.ceil(group.nodes.length / used));
  const width = used * NODE_WIDTH + (used - 1) * NODE_GAP + 2 * REGION_PADDING;
  const height = REGION_HEADER + rows * NODE_HEIGHT + (rows - 1) * NODE_GAP + 2 * REGION_PADDING;
  return { group, columns: used, x: 0, y: 0, width, height };
}

const narrowColumns = (group: Group) => group.nodes.length > TALL_GROUP ? 2 : 1;

function stack(blocks: Block[], x: number, top: number, gap = REGION_GAP) {
  let y = top;
  return blocks.map((block) => {
    const placed = { ...block, x, y };
    y += block.height + gap;
    return placed;
  });
}

export function layers(groups: Group[]) {
  const blocks = groups.map((group) => blockOf(group, LAYER_COLUMNS));
  const width = Math.max(0, ...blocks.map((block) => block.width));
  return stack(blocks.map((block) => ({ ...block, width })), 0, 0, HUB_GAP / 2);
}

export function scopes(groups: Group[]) {
  const blocks = groups.map((group) => blockOf(group, narrowColumns(group)));
  const columnWidth = Math.max(0, ...blocks.map((block) => block.width));
  let top = 0;
  return Array.from({ length: Math.ceil(blocks.length / SCOPE_COLUMNS) }, (_value, row) => {
    const line = blocks.slice(row * SCOPE_COLUMNS, (row + 1) * SCOPE_COLUMNS);
    const placed = line.map((block, column) => ({ ...block, width: columnWidth, x: column * (columnWidth + HUB_GAP), y: top }));
    top += Math.max(...line.map((block) => block.height)) + HUB_GAP;
    return placed;
  }).flat();
}

export function hub(center: Group, others: Group[]) {
  const middle = blockOf(center, narrowColumns(center));
  const sides = [0, 1].map((side) => others.filter((_group, index) => index % 2 === side).map((group) => blockOf(group, narrowColumns(group))));
  const widths = sides.map((blocks) => Math.max(0, ...blocks.map((block) => block.width)));
  const heights = sides.map((blocks) => blocks.reduce((total, block) => total + block.height + REGION_GAP, -REGION_GAP));
  const height = Math.max(middle.height, ...heights);
  const middleX = widths[0] ? widths[0] + HUB_GAP : 0;
  const rightX = middleX + middle.width + HUB_GAP;
  const columns = sides.map((blocks, side) => stack(blocks, side ? rightX : 0, (height - heights[side]!) / 2));
  return [...columns[0]!, { ...middle, x: middleX, y: (height - middle.height) / 2 }, ...columns[1]!];
}
