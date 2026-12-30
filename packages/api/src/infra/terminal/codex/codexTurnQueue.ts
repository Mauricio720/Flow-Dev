export class CodexTurnQueue {
  private active = true;
  private readonly queued: string[] = [];
  private finishedTurnId: string | null = null;
  enqueue(message: string) {
    if (this.active) { this.queued.push(message); return null; }
    this.active = true;
    return message;
  }
  complete(turnId?: string) {
    this.finishedTurnId = turnId ?? null;
    const next = this.queued.shift() ?? null;
    this.active = next !== null;
    return next;
  }
  hasFinished(turnId?: string) { return turnId !== undefined && turnId === this.finishedTurnId; }
  fail() { this.queued.length = 0; this.active = false; }
}
