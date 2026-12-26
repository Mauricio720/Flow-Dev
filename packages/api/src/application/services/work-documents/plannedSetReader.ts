import type { TaskSetReadDao } from "../../database/dao/taskSetReadDao";
import type { DocumentText, WorkDocumentDao } from "../../database/dao/workDocumentDao";
import { folderOf, newestFirst } from "../tasks-set/taskSetLoader";
import { joinFolder, readTaskSet } from "../tasks-set/taskSetReader";
import { MANIFEST_NAME } from "./plannedVersion";

type Dependencies = { sets: Pick<TaskSetReadDao, "manifests">; documents: Pick<WorkDocumentDao, "plannedFolder"> };

const FIRST_VERSION = 1;

export class PlannedSetReader {
  constructor(private readonly deps: Dependencies) {}

  async read(taskId: string): Promise<DocumentText[]> {
    const [newest] = newestFirst(await this.deps.sets.manifests(taskId));
    if (!newest) return [];
    const folder = folderOf(newest.path);
    const files = await this.deps.documents.plannedFolder(taskId, folder);
    const manifest = files.find(({ path }) => path === joinFolder(folder, MANIFEST_NAME));
    if (!manifest) return [];
    const set = readTaskSet({ folder, manifest: { ...manifest, version: FIRST_VERSION }, files, otherFolders: [] });
    if (set.problem !== null) return [];
    const tasks = set.tasks.flatMap(({ path }) => files.filter((file) => file.path === path));
    return [manifest, ...tasks];
  }
}
