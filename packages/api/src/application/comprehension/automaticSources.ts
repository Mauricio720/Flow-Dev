import { WORK_DOCUMENT_SOURCE } from "../../schemas/workDocument";

const AUTOMATIC_SOURCES = [WORK_DOCUMENT_SOURCE];

export function isAutomaticSource(type: string) {
  return AUTOMATIC_SOURCES.includes(type);
}
