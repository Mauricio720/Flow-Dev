const UNRESTORED_FOLDER = "A pasta do trabalho não pôde ser restaurada";

export function unrestoredFailure(failure: string, integrationId: string) {
  return `${failure} ${UNRESTORED_FOLDER}; o estado anterior está guardado em refs/flow-dev/integracao/${integrationId}/antes.`;
}

export function reportsUnrestoredFolder(failure: string | null | undefined): failure is string {
  return Boolean(failure?.includes(UNRESTORED_FOLDER));
}
