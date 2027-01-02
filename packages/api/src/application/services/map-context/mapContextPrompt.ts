export function appendMapContextSection(prompt: string, path: string) {
  return `${prompt}\n\nContexto do mapa\nLeia o retrato do mapa antes de começar: ${path}`;
}
