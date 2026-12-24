export interface CodeFingerprintReader {
  read(folder: string): Promise<string | null>;
}
