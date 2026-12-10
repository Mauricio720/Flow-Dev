import { createHash } from "node:crypto";
import type { QaImageDao, QaImageWriter, NewQaImage } from "../../database/dao/qaImageDao";
import type { CheckoutBinaryRead, CheckoutFileReader } from "../../terminal/checkoutFileReader";
import { imageRefsFromSources, type QaImageFailure, type QaImageRef } from "./qaImageRefs";
import { qaImageType } from "./qaImageType";

export type QaImageSource = { path: string; markdown: string };
export type QaImageCaptureInput = { roundId: string; taskId: string; projectId: string; checkoutPath: string; reportPath: string; markdown: string; sources?: QaImageSource[] };
export type QaImageCaptureResult = { images: { sourcePath: string; imageId: string | null; failure: QaImageFailure | null }[] };
type CaptureDeps = { files: Pick<CheckoutFileReader, "readBinary">; images: QaImageDao };

function failedImage(input: QaImageCaptureInput, sourcePath: string, failure: QaImageFailure): NewQaImage {
  return { roundId: input.roundId, taskId: input.taskId, projectId: input.projectId, sourcePath, failure, contentType: null, byteSize: null, sha256: null, content: null };
}

function capturedImage(input: QaImageCaptureInput, sourcePath: string, content: Uint8Array, contentType: NonNullable<ReturnType<typeof qaImageType>>): NewQaImage {
  return { roundId: input.roundId, taskId: input.taskId, projectId: input.projectId, sourcePath, failure: null, contentType, byteSize: content.length, sha256: createHash("sha256").update(content).digest("hex"), content };
}

function readFailure(result: CheckoutBinaryRead): QaImageFailure | null {
  if (result.kind === "outside") return "outside";
  if (result.kind === "failed") return result.reason === "too_large" ? "too_large" : "not_found";
  return null;
}

async function imageOf(input: QaImageCaptureInput, ref: QaImageRef, files: CaptureDeps["files"]): Promise<NewQaImage> {
  if (ref.failure) return failedImage(input, ref.sourcePath, ref.failure);
  const result = await files.readBinary({ checkoutPath: input.checkoutPath, path: ref.sourcePath });
  const failure = readFailure(result);
  if (failure) return failedImage(input, ref.sourcePath, failure);
  if (result.kind !== "content") return failedImage(input, ref.sourcePath, "not_found");
  const contentType = qaImageType(result.content);
  return contentType ? capturedImage(input, ref.sourcePath, result.content, contentType) : failedImage(input, ref.sourcePath, "not_image");
}

export class QaImageCapture {
  constructor(private readonly deps: CaptureDeps) {}

  async capture(input: QaImageCaptureInput, writer: QaImageWriter = this.deps.images): Promise<QaImageCaptureResult> {
    const images = await this.prepare(input);
    const saved = await writer.insert(images);
    const ids = new Map(saved.map((row) => [row.sourcePath, row.id]));
    return { images: images.map((image) => ({ sourcePath: image.sourcePath, imageId: ids.get(image.sourcePath) ?? null, failure: image.failure })) };
  }

  async prepare(input: QaImageCaptureInput): Promise<NewQaImage[]> {
    const refs = imageRefsFromSources(input.sources ?? [{ path: input.reportPath, markdown: input.markdown }]);
    return Promise.all(refs.map((ref) => imageOf(input, ref, this.deps.files)));
  }
}
