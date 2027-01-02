import { createHash } from "node:crypto";
import type { MapContextDao, MapContextDelivery } from "../../database/dao/mapContextDao";
import type { MapContextFileOptions, MapContextInput } from "./mapContextTypes";
import { limitMapContext } from "./mapContextLimit";
import { mapContextContent, mapContextFile } from "./mapContextContent";

export type MapContextVersion = { contextId: string; number: number; input: MapContextInput; bytes: number; targets: number };
export type MapContextService = {
  forTask(input: { taskId: string; projectId: string }): Promise<MapContextVersion | null>;
  recordDelivery(input: MapContextDelivery): Promise<void>;
  file(version: MapContextVersion, options: Omit<MapContextFileOptions, "number">): string;
};

export function createMapContextService(dao: MapContextDao): MapContextService {
  return {
    async forTask({ taskId, projectId }) {
      const input = await dao.assemble(taskId, projectId);
      if (!input || !input.targets.length) return null;
      const limited = limitMapContext(input);
      const content = mapContextContent(limited.input);
      const contentHash = createHash("sha256").update(content, "utf8").digest("hex");
      const version = await dao.findOrCreateVersion(taskId, content, contentHash);
      return { ...version, input: limited.input, bytes: limited.bytes, targets: limited.input.targets.length };
    },
    recordDelivery(input) { return dao.recordDelivery(input); },
    file(version, options) { return mapContextFile(version.input, { ...options, number: version.number }); },
  };
}
