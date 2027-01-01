import type { MapSnapshot } from "../../application-map/mapTypes";
import type { MapTarget } from "./mapTargetContracts";
import { findMapItem, hasActiveItems } from "./mapItemRules";
import { TaskError } from "../tasks/taskErrors";

export function assertPublishableTargets(input: { snapshot: MapSnapshot | null; requiresMapTarget: boolean; targets: MapTarget[] }) {
  const linked = input.targets.filter((target) => target.kind !== "new_entity");
  if (input.snapshot && hasActiveItems(input.snapshot) && input.requiresMapTarget && linked.length === 0) throw new TaskError("map_target_required", { mapTargets: "map_target_required" });
  const removed = linked.filter((target) => !input.snapshot || !findMapItem(input.snapshot, target.kind, target.itemId));
  if (removed.length > 0) {
    const names = removed.map((target) => `“${target.name}”`).join(", ");
    throw new TaskError("map_target_removed", { mapTargets: `map_target_removed:${names}` });
  }
}
