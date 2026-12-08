export interface TelegramPollStateDao {
  readOffset(): Promise<number>;
  saveOffset(offset: number, at: Date): Promise<void>;
}
