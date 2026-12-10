import { describe, expect, it, vi } from "vitest";
import type { QaImageDao, NewQaImage } from "../../database/dao/qaImageDao";
import type { CheckoutFileReader } from "../../terminal/checkoutFileReader";
import { QaImageCapture } from "./qaImageCapture";

const INPUT = { roundId: "round-1", taskId: "task-1", projectId: "project-1", checkoutPath: "/checkout", reportPath: "docs/qa/reports/report.md", markdown: "![x](x.png)" };
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);

function captureFor(bytes: Uint8Array) {
  const files = { readBinary: vi.fn(async () => ({ kind: "content" as const, relativePath: "docs/qa/reports/x.png", content: bytes, byteSize: bytes.length })) } as Pick<CheckoutFileReader, "readBinary">;
  const records: NewQaImage[] = [];
  const images = { insert: vi.fn(async (rows: NewQaImage[]) => { records.push(...rows); return rows.map((row, index) => ({ id: `image-${index}`, sourcePath: row.sourcePath })); }) } as QaImageDao;
  return { service: new QaImageCapture({ files, images }), files, images, records };
}

describe("QaImageCapture", () => {
  it("V-07g stores the signature type, exact bytes, size and SHA-256 independent of extension", async () => {
    const { service, files, records } = captureFor(PNG);
    const result = await service.capture({ ...INPUT, markdown: "![x](wrong.txt)" });
    expect(files.readBinary).toHaveBeenCalledWith({ checkoutPath: "/checkout", path: "docs/qa/reports/wrong.txt" });
    expect(records[0]).toMatchObject({ sourcePath: "docs/qa/reports/wrong.txt", contentType: "image/png", byteSize: PNG.length, sha256: "275f1bcbbb585c71e3b2184304eccfa0e37de92022ca3b6f4e9c10df32318d85", content: PNG });
    expect(result.images).toEqual([{ sourcePath: "docs/qa/reports/wrong.txt", imageId: "image-0", failure: null }]);
  });

  it("V-07g records text disguised as png and unsupported signatures as not_image", async () => {
    const { service, records } = captureFor(new TextEncoder().encode("text"));
    const result = await service.capture(INPUT);
    expect(records[0]).toMatchObject({ failure: "not_image", content: null, contentType: null, byteSize: null });
    expect(result.images[0]).toMatchObject({ failure: "not_image", imageId: "image-0" });
  });

  it("V-05e marks a bug image path that escapes the checkout as outside", async () => {
    const { service, files, records } = captureFor(PNG);
    const result = await service.capture({
      ...INPUT,
      sources: [{ path: "docs/qa/bugs/BUG-20261130-example.md", markdown: "![outside](../../../../outside.png)" }],
    });
    expect(records[0]).toMatchObject({ sourcePath: "../outside.png", failure: "outside", content: null });
    expect(files.readBinary).not.toHaveBeenCalled();
    expect(result.images).toEqual([{ sourcePath: "../outside.png", imageId: "image-0", failure: "outside" }]);
  });
});
