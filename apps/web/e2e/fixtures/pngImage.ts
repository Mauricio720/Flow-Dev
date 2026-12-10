import { crc32, deflateSync } from "node:zlib";

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const GRAYSCALE_8_BIT = [8, 0, 0, 0, 0];
const NO_ROW_FILTER = 0;
const SHADE = 0xaa;

function uint32(value: number) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32BE(value);
  return buffer;
}

function chunk(type: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  return Buffer.concat([uint32(data.length), body, uint32(crc32(body))]);
}

export function solidPng(width: number, height: number) {
  const header = Buffer.concat([uint32(width), uint32(height), Buffer.from(GRAYSCALE_8_BIT)]);
  const row = Buffer.concat([Buffer.from([NO_ROW_FILTER]), Buffer.alloc(width, SHADE)]);
  const pixels = deflateSync(Buffer.concat(Array.from({ length: height }, () => row)));
  return Buffer.concat([PNG_SIGNATURE, chunk("IHDR", header), chunk("IDAT", pixels), chunk("IEND", Buffer.alloc(0))]);
}
