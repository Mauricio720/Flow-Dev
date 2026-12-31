import type { ComponentType } from "react";
import { BackendIcon, DatabaseIcon, ExternalServiceIcon, FrontendIcon, QueueIcon, WorkerIcon } from "@/components/icons";
import type { EntityType } from "../mapContract";

export const FIGURE_ICONS: Record<EntityType, ComponentType<{ size?: number }>> = { frontend: FrontendIcon, backend: BackendIcon, database: DatabaseIcon, worker: WorkerIcon, queue: QueueIcon, external_service: ExternalServiceIcon };

export const FIGURE_SHAPES: Record<EntityType, string> = {
  frontend: "rounded-t-3xl rounded-b-md",
  backend: "rounded-md",
  database: "rounded-[50%/14%]",
  worker: "rounded-2xl border-4 border-double",
  queue: "rounded-full px-8",
  external_service: "rounded-none border-2",
};
