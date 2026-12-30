export function integrationReportPath(folder: string, integrationId: string): string {
  const file = `regressao/integracao-${integrationId}.md`;
  return folder ? `${folder}/${file}` : file;
}
