import type { PdfInspection, PdfInspector } from "../../application/documents/pdfInspector";
import { PopplerMissingError, runPoppler } from "./popplerCommand";

const INFO_COMMAND = "pdfinfo";
const STDIN_ARGUMENT = "-";
const PAGES_LINE = /^Pages:\s+(\d+)/m;
const ENCRYPTED_LINE = /^Encrypted:\s+yes/m;

function inspection(output: string): PdfInspection {
  const pages = Number(PAGES_LINE.exec(output)?.[1] ?? 0);
  if (!pages || ENCRYPTED_LINE.test(output)) return { status: "unreadable" };
  return { status: "readable", pages };
}

export class PopplerPdfInspector implements PdfInspector {
  constructor(private readonly command = INFO_COMMAND) {}

  async inspect(content: Uint8Array): Promise<PdfInspection> {
    try {
      return inspection(await runPoppler(this.command, [STDIN_ARGUMENT], { stdin: content }));
    } catch (error) {
      return { status: error instanceof PopplerMissingError ? "unavailable" : "unreadable" };
    }
  }
}
