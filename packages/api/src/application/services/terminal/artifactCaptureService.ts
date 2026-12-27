import type { ArtifactCaptureDao, ArtifactCaptureStore, CaptureSession } from "../../database/dao/artifactCaptureDao";
import type { ArtifactCaptureTrigger } from "../../terminal/artifactCaptureTrigger";
import type { CheckoutChangedFiles } from "../../terminal/checkoutChangedFiles";
import type { CheckoutFileReader } from "../../terminal/checkoutFileReader";
import { folderCandidates, latestOccurrence, markdownFilesOf, needsNewVersion, sha256Of, untouchedExtras, type CaptureCandidate } from "./artifactCapturePlan";
import { ARTIFACT_FAILURE_MESSAGES } from "./artifactFailureCopy";
import { specArtifactCandidates } from "./specArtifactRule";
import type { TerminalLog } from "./terminalLaunchLog";
import type { CaptureNotificationPoints, CapturedVersion } from "../notifications/captureNotificationPoints";

export type CaptureSummary = { files: number; created: number; failures: number };
export type ArtifactCaptureDeps = { dao: ArtifactCaptureDao; reader: CheckoutFileReader; changes?: CheckoutChangedFiles; log: TerminalLog; now?: () => Date; notifications?: CaptureNotificationPoints; documents?: CaptureNotificationPoints };
type FileOutcome = { created: boolean; failure: string | null };
type CaptureRun = { session: CaptureSession; store: ArtifactCaptureStore; trigger: ArtifactCaptureTrigger; capturedAt: Date; extra: CaptureCandidate[]; created: CapturedVersion[] };
export type CaptureInput = { sessionId: string; trigger: ArtifactCaptureTrigger; extra?: CaptureCandidate[] };

const EMPTY_SUMMARY: CaptureSummary = { files: 0, created: 0, failures: 0 };

export class ArtifactCaptureService {
  private readonly unannounced = new Map<string, CapturedVersion[]>();

  constructor(private readonly deps: ArtifactCaptureDeps) {}

  async prepare(sessionId: string): Promise<void> {
    const { outcome } = await this.captureNow({ sessionId, trigger: "stop" });
    if (!outcome.created.length) return;
    this.unannounced.set(sessionId, [...(this.unannounced.get(sessionId) ?? []), ...outcome.created]);
    await this.deps.documents?.afterCapture(outcome);
  }

  async capture(input: CaptureInput): Promise<CaptureSummary> {
    const { summary, outcome } = await this.captureNow(input);
    const prepared = this.unannounced.get(input.sessionId) ?? [];
    this.unannounced.delete(input.sessionId);
    await this.deps.notifications?.afterCapture({ ...outcome, created: [...prepared, ...outcome.created] });
    await this.deps.documents?.afterCapture(outcome);
    return summary;
  }

  private async captureNow(input: CaptureInput) {
    const capturedAt = (this.deps.now ?? (() => new Date()))();
    const created: CapturedVersion[] = [];
    const summary = await this.deps.dao.withCaptureLock(input.sessionId, (session, store) => this.captureLocked({ session, store, trigger: input.trigger, capturedAt, extra: input.extra ?? [], created }));
    return { summary: summary ?? EMPTY_SUMMARY, outcome: { sessionId: input.sessionId, trigger: input.trigger, created } };
  }

  private async captureLocked(run: CaptureRun): Promise<CaptureSummary> {
    const touched = markdownFilesOf(await run.store.touchedSince(run.session.id, run.session.lastCaptureAt));
    const touchedOutcomes = await this.captureAll(run, [...touched, ...untouchedExtras(touched, run.extra)]);
    const folderOutcomes = await this.captureAll(run, folderCandidates(touched, [...(await this.folderFiles(run.session)), ...(await this.specFiles(run.session))]));
    const outcomes = [...touchedOutcomes, ...folderOutcomes];
    const watermark = latestOccurrence(touched);
    if (watermark) await run.store.markCaptured(run.session.id, watermark);
    const changedInFolder = folderOutcomes.filter((outcome) => outcome.created || outcome.failure).length;
    const summary = { files: touched.length + changedInFolder, created: outcomes.filter((outcome) => outcome.created).length, failures: outcomes.filter((outcome) => outcome.failure).length };
    this.deps.log.captureDone({ sessionId: run.session.id, ...summary, failureReasons: outcomes.flatMap((outcome) => outcome.failure ?? []).join(",") });
    return summary;
  }

  private async captureAll(run: CaptureRun, files: CaptureCandidate[]): Promise<FileOutcome[]> {
    const outcomes: FileOutcome[] = [];
    for (const file of files) outcomes.push(await this.captureFile(run, file));
    return outcomes;
  }

  private async folderFiles(session: CaptureSession): Promise<CaptureCandidate[]> {
    const listed = await Promise.all(session.captureFolders.map(async ({ folder, skill }) => {
      const paths = await this.deps.reader.listTopLevelMarkdown({ checkoutPath: session.checkoutPath, folder });
      return paths.map((path) => ({ path, skill }));
    }));
    return listed.flat();
  }

  private async specFiles(session: CaptureSession): Promise<CaptureCandidate[]> {
    if (!session.specFilesSince || !this.deps.changes) return [];
    const changed = await this.deps.changes.markdownChangedSince({ checkoutPath: session.checkoutPath, since: session.specFilesSince });
    return specArtifactCandidates(changed);
  }

  private async captureFile(run: CaptureRun, file: CaptureCandidate): Promise<FileOutcome> {
    const read = await this.deps.reader.read({ checkoutPath: run.session.checkoutPath, path: file.path });
    const key = { taskId: run.session.taskId, projectId: run.session.projectId };
    if (read.kind === "outside") return { created: false, failure: null };
    if (read.kind === "failed") {
      await run.store.recordFailure({ ...key, relativePath: read.relativePath, failure: ARTIFACT_FAILURE_MESSAGES[read.reason] });
      return { created: false, failure: read.reason };
    }
    const sha256 = sha256Of(read.content);
    const latest = await run.store.latestVersion(key.taskId, read.relativePath);
    if (!needsNewVersion(latest, sha256)) {
      await run.store.clearFailure(key.taskId, read.relativePath);
      return { created: false, failure: null };
    }
    await run.store.appendVersion({ ...key, relativePath: read.relativePath, skill: file.skill, sessionId: run.session.id, content: read.content, sha256, byteSize: read.byteSize, trigger: run.trigger, capturedAt: run.capturedAt });
    run.created.push({ path: read.relativePath, skill: file.skill, version: (latest?.version ?? 0) + 1 });
    return { created: true, failure: null };
  }
}
