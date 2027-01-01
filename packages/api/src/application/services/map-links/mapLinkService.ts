import type { MapLinkDao, MapLinkMutationInput } from "../../database/dao/mapLinkDao";
import type { TaskDao } from "../../database/dao/taskDao";
import { TaskError } from "../tasks/taskErrors";
import { linkedIssueView, mapLinkItemView } from "./mapLinkView";

const LINKABLE_STATUSES = ["published", "imported"];

export class MapLinkService {
  constructor(private readonly links: MapLinkDao, private readonly tasks: Pick<TaskDao, "findInProject" | "mapSnapshot">) {}

  async add(input: MapLinkMutationInput) {
    await this.requireLinkableTask(input.projectId, input.taskId);
    await this.requireActiveTarget(input);
    return this.links.add(input);
  }

  async update(input: MapLinkMutationInput & { linkId: string; expectedVersion: number }) {
    await this.requireLinkableTask(input.projectId, input.taskId);
    await this.requireActiveTarget(input);
    return this.links.update(input);
  }

  async remove(input: { projectId: string; taskId: string; actorUserId: string; linkId: string; expectedVersion: number }) {
    await this.requireLinkableTask(input.projectId, input.taskId);
    return this.links.remove(input);
  }

  async byTask(input: { projectId: string; taskId: string }) {
    if (!await this.tasks.findInProject(input.projectId, input.taskId)) throw new TaskError("task_unavailable");
    const result = await this.links.byTask(input);
    return { items: result.items.map(mapLinkItemView), mapHasItems: result.mapHasItems };
  }

  async byItem(input: { projectId: string; kind: "entity" | "connection"; itemId: string; cursor?: string; limit: number }) {
    await this.requireProjectItem(input.projectId, input.kind, input.itemId);
    const result = await this.links.byItem(input);
    return { items: result.items.map(linkedIssueView), nextCursor: result.nextCursor };
  }

  private async requireLinkableTask(projectId: string, taskId: string) {
    const task = await this.tasks.findInProject(projectId, taskId);
    if (!task) throw new TaskError("task_unavailable");
    if (!LINKABLE_STATUSES.includes(task.status)) throw new TaskError("publication_required");
  }

  private async requireActiveTarget(input: MapLinkMutationInput) {
    const item = await this.requireProjectItem(input.projectId, input.target.kind, input.target.itemId);
    if (item.removedAt) throw new TaskError("map_target_invalid");
  }

  private async requireProjectItem(projectId: string, kind: "entity" | "connection", itemId: string) {
    const snapshot = await this.tasks.mapSnapshot(projectId);
    const items = kind === "entity" ? snapshot?.entities : snapshot?.connections;
    const item = items?.find((entry) => entry.id === itemId);
    if (!item) throw new TaskError("task_unavailable");
    return item;
  }
}
