import type { Module } from "../contract/module";

export function checkLinks(module: Module): boolean {
  if (module.type === "map") return mapLinks(module);
  if (module.type === "journey") return journeyLinks(module);
  if (module.type === "simulation") return simulationLinks(module);
  if (module.type === "comparison") return module.aspects.every((aspect) => aspect.marks.every((mark) => paneLines(module.panes[mark.pane], mark.lines)));
  if (module.type === "code") return module.aspects.every((aspect) => aspect.marks.every((mark) => mark.pane === 0 && paneLines(module.pane, mark.lines)));
  if (module.type === "storyboard") return storyboardLinks(module);
  if (module.type === "screens") return screenLinks(module);
  return true;
}

function mapLinks(module: Extract<Module, { type: "map" }>) {
  const regions = new Set(module.regions.map((region) => region.id));
  const nodes = new Set(module.nodes.map((node) => node.id));
  return module.nodes.every((node) => node.regionId === null || regions.has(node.regionId)) && module.edges.every((edge) => nodes.has(edge.from) && nodes.has(edge.to));
}

function journeyLinks(module: Extract<Module, { type: "journey" }>) {
  const steps = new Set(module.steps.map((step) => step.id));
  return module.edges.every((edge) => steps.has(edge.from) && steps.has(edge.to)) && module.scenarios.every((scenario) => scenario.stepIds.every((id) => steps.has(id)));
}

function simulationLinks(module: Extract<Module, { type: "simulation" }>) {
  return module.rules.every((rule) => rule.when.every((condition) => module.conditions.some((item) => item.id === condition.conditionId && item.options.some((option) => option.id === condition.optionId))));
}

function storyboardLinks(module: Extract<Module, { type: "storyboard" }>) {
  const frames = new Set(module.frames.map((frame) => frame.id));
  return module.frames.every((frame) => frame.next.every((next) => frames.has(next.frameId)));
}

function screenLinks({ screens }: Extract<Module, { type: "screens" }>) {
  const ids = new Set(screens.map((screen) => screen.id));
  if (ids.size !== screens.length) return false;
  return screens.every(({ elements, notes }) => {
    const elementIds = new Set(elements.map((element) => element.id));
    return elements.every(({ goTo }) => goTo === null || ids.has(goTo)) && notes.every((note) => elementIds.has(note.elementId));
  });
}

function paneLines(pane: { code: { lines: { text: string }[] } | null } | undefined, lines: number[]) {
  return Boolean(pane && lines.every((line) => Boolean(pane.code && line <= pane.code.lines.length)));
}
