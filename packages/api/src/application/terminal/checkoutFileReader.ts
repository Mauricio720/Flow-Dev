export type CheckoutFileFailure = "too_large" | "not_found" | "unreadable";

export type CheckoutRead =
  | { kind: "content"; relativePath: string; content: string; byteSize: number; modifiedAt: Date }
  | { kind: "outside" }
  | { kind: "failed"; relativePath: string; reason: CheckoutFileFailure };

export type CheckoutBinaryRead =
  | { kind: "content"; relativePath: string; content: Uint8Array; byteSize: number }
  | { kind: "outside" }
  | { kind: "failed"; relativePath: string; reason: CheckoutFileFailure };

export interface CheckoutFileReader {
  read(input: { checkoutPath: string; path: string }): Promise<CheckoutRead>;
  readBinary(input: { checkoutPath: string; path: string }): Promise<CheckoutBinaryRead>;
  listTopLevelMarkdown(input: { checkoutPath: string; folder: string }): Promise<string[]>;
}
