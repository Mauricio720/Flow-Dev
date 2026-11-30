import type { QaImageFailure } from "./qaContract";

const REMOTE_IMAGE = /^https?:\/\//i;
const PATH_SEPARATOR = "/";
const PARENT_SEGMENT = "..";
const CURRENT_SEGMENT = ".";

export const QA_IMAGE_UNAVAILABLE = "Imagem não disponível";
export const QA_IMAGE_ROUTE = "/api/qa-images";
export const QA_IMAGE_FAILURE_LABEL: Record<QaImageFailure, string> = {
  outside: "fora do trabalho",
  not_found: "arquivo não encontrado",
  not_image: "não é uma imagem",
  too_large: "maior que 5 MB",
  limit: "limite de 40 imagens por rodada",
};

export const qaCaptureAlt = (position: number, round: number) => `Captura ${position} da rodada ${round}`;
export const isRemoteImage = (destination: string) => REMOTE_IMAGE.test(destination.trim());

function normalizedSegments(path: string): string[] {
  const segments: string[] = [];
  for (const segment of path.split(PATH_SEPARATOR)) {
    if (segment === "" || segment === CURRENT_SEGMENT) continue;
    if (segment === PARENT_SEGMENT && segments.length > 0 && segments.at(-1) !== PARENT_SEGMENT) segments.pop();
    else segments.push(segment);
  }
  return segments;
}

export function qaImageSourcePath(reportPath: string, destination: string): string {
  const target = destination.trim();
  if (target.startsWith(PATH_SEPARATOR)) return target;
  const directory = reportPath.split(PATH_SEPARATOR).slice(0, -1).join(PATH_SEPARATOR);
  return normalizedSegments(`${directory}${PATH_SEPARATOR}${target}`).join(PATH_SEPARATOR);
}
