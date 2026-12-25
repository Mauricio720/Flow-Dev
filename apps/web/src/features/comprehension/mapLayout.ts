import { hub, layers, NODE_HEIGHT, NODE_WIDTH, REGION_HEADER, REGION_PADDING, scopes, type Block, type Group, type MapNodeData } from "./mapArrangements";
import { placeEdges } from "./mapEdges";
import type { ModuleOf } from "./moduleContract";

type MapModule = ModuleOf<"map">;
export type Rect = { x: number; y: number; width: number; height: number };
export type PlacedRegion = Rect & MapModule["regions"][number];
export type PlacedNode = Rect & { node: MapNodeData };

function groupsOf(module: MapModule): Group[] {
  const known = new Set(module.regions.map((region) => region.id));
  const regions = module.regions.map((region) => ({ id: region.id as string | null, nodes: module.nodes.filter((node) => node.regionId === region.id) }));
  const loose = module.nodes.filter((node) => !node.regionId || !known.has(node.regionId));
  return [...regions, { id: null, nodes: loose }].filter((group) => group.nodes.length > 0);
}

function mostLinked(module: MapModule) {
  const degree = (id: string) => module.edges.filter((edge) => edge.from === id || edge.to === id).length;
  return module.nodes.reduce((best, node) => degree(node.id) > degree(best.id) ? node : best);
}

function hubBlocks(module: MapModule) {
  const center = mostLinked(module);
  const groups = groupsOf(module).flatMap((group) => group.id === null ? group.nodes.map((node) => ({ id: null, nodes: [node] })) : [group]);
  const home = groups.find((group) => group.nodes.includes(center))!;
  const rest = home.nodes.filter((node) => node !== center);
  const middle = Math.floor(rest.length / 2);
  return hub({ id: home.id, nodes: [...rest.slice(0, middle), center, ...rest.slice(middle)] }, groups.filter((group) => group !== home));
}

function arrange(module: MapModule): Block[] {
  if (!module.nodes.length) return [];
  if (module.arrangement === "hub") return hubBlocks(module);
  return module.arrangement === "layers" ? layers(groupsOf(module)) : scopes(groupsOf(module));
}

function nodesOf(block: Block): PlacedNode[] {
  const cell = (block.width - 2 * REGION_PADDING) / block.columns;
  const rowHeight = (block.height - REGION_HEADER - 2 * REGION_PADDING - NODE_HEIGHT) / Math.max(1, Math.ceil(block.group.nodes.length / block.columns) - 1);
  return block.group.nodes.map((node, index) => ({
    node,
    x: block.x + REGION_PADDING + (index % block.columns) * cell + (cell - NODE_WIDTH) / 2,
    y: block.y + REGION_HEADER + REGION_PADDING + Math.floor(index / block.columns) * rowHeight,
    width: NODE_WIDTH,
    height: NODE_HEIGHT,
  }));
}

export function placeMap(module: MapModule) {
  const blocks = arrange(module);
  const nodes = blocks.flatMap(nodesOf);
  const regions: PlacedRegion[] = blocks.flatMap(({ group, x, y, width, height }) => {
    const region = module.regions.find((candidate) => candidate.id === group.id);
    return region ? [{ ...region, x, y, width, height }] : [];
  });
  const width = Math.max(0, ...blocks.map((block) => block.x + block.width));
  const height = Math.max(0, ...blocks.map((block) => block.y + block.height));
  return { regions, nodes, edges: placeEdges(module.edges, nodes), width, height };
}
