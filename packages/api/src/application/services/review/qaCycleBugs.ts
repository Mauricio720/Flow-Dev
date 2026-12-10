import type { QaContentDao, QaCycleRound } from "../../database/dao/qaContentDao";
import { citedBugIds } from "./qaBugCitations";
import { parseBugDocument } from "./qaBugDocument";
import { imageRefsFromSources } from "./qaImageRefs";
import { orderQaBugs } from "./qaBugOrder";
import type { QaBugBrief } from "./qaRoundBugs";
import type { QaImageFailure } from "./qaImageRefs";

export type QaBug = QaBugBrief & {
  path: string;
  persona: string | null;
  journeyStep: string | null;
  foundInRound: number;
  lastRound: number;
  details: { summary: string | null; reproduction: string | null; expected: string | null; actual: string | null } | null;
  images: { sourcePath: string; alt: string; imageId: string | null; failure: QaImageFailure | null }[];
};
export type QaBugs = { bugs: QaBug[] };
type Citation = { id: string; firstRound: number; last: QaCycleRound };

export async function qaCycleBugs(dao: Pick<QaContentDao, "verdictRoundsOfCycle" | "bugVersionsAt">, input: { projectId: string; taskId: string; cycleId: string }): Promise<QaBugs | null> {
  const rounds = await dao.verdictRoundsOfCycle(input);
  if (!rounds) return null;
  const citations = collectCitations(rounds);
  const dated = citations.filter((citation) => citation.last.reviewedAt !== null);
  const at = latestReviewTime(dated);
  const versions = at && dated.length ? await dao.bugVersionsAt({ taskId: input.taskId, paths: dated.map(({ id }) => bugPath(id)), at, atByPath: Object.fromEntries(dated.map(({ id, last }) => [bugPath(id), last.reviewedAt!])) }) : [];
  return { bugs: orderQaBugs(citations.map((citation) => buildBug(citation, versions))) };
}

function collectCitations(rounds: QaCycleRound[]): Citation[] {
  const citations = new Map<string, Citation>();
  for (const round of rounds) for (const id of citedBugIds(round.markdown ?? "")) {
    const existing = citations.get(id);
    citations.set(id, { id, firstRound: existing?.firstRound ?? round.number, last: round });
  }
  return [...citations.values()];
}

function latestReviewTime(citations: Citation[]): Date | null {
  return citations.reduce<Date | null>((latest, citation) => {
    const reviewedAt = citation.last.reviewedAt;
    return reviewedAt && (!latest || reviewedAt > latest) ? reviewedAt : latest;
  }, null);
}

function bugPath(id: string): string {
  return `docs/qa/bugs/${id}.md`;
}

function buildBug(citation: Citation, versions: { path: string; markdown: string }[]): QaBug {
  const path = bugPath(citation.id);
  const markdown = versions.find((version) => version.path === path)?.markdown;
  if (!markdown) return unavailableBug(citation);
  const document = parseBugDocument(markdown);
  return {
    id: citation.id, title: document.title ?? citation.id, impact: document.impact, status: document.status, available: true,
    path, persona: document.persona, journeyStep: document.journeyStep, foundInRound: citation.firstRound, lastRound: citation.last.number,
    details: document.details, images: bugImages(document, path, citation.last),
  };
}

function unavailableBug(citation: Citation): QaBug {
  return { id: citation.id, title: citation.id, impact: null, status: null, available: false, path: bugPath(citation.id), persona: null, journeyStep: null, foundInRound: citation.firstRound, lastRound: citation.last.number, details: null, images: [] };
}

function bugImages(document: ReturnType<typeof parseBugDocument>, path: string, round: QaCycleRound) {
  const refs = imageRefsFromSources([{ path, markdown: document.images.map(({ alt, path: imagePath }) => `![${alt}](${imagePath})`).join("\n") }]);
  return refs.flatMap((ref) => {
    const image = round.images.find((item) => item.sourcePath === ref.sourcePath);
    return image ? [{ sourcePath: ref.sourcePath, alt: ref.alt, imageId: image.imageId, failure: image.failure }] : [];
  });
}
