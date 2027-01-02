import type { CheckoutRead } from "../../terminal/checkoutFileReader";

export type GuideType = "instruction" | "rule" | "skill";
export type GuideEntry = { type: GuideType; path: string };
export interface GuideFolderReader {
  list(folder: string): Promise<GuideEntry[]>;
  listSpecs(folder: string): Promise<string[]>;
  read(folder: string, path: string): Promise<CheckoutRead>;
}
