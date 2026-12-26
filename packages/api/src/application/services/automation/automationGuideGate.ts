import type { TickStep } from "../terminal/sessionTickStep";

export class AutomationGuideGate {
  private triggerRuns = 0;
  private readonly waitingSince = new Map<string, number>();

  watch(trigger: TickStep): TickStep {
    return { name: trigger.name, run: () => trigger.run().finally(() => { this.triggerRuns += 1; }) };
  }

  passed(pendingStart: string) {
    const since = this.waitingSince.get(pendingStart);
    if (since === undefined) this.waitingSince.set(pendingStart, this.triggerRuns);
    if (since === undefined || since === this.triggerRuns) return false;
    this.waitingSince.delete(pendingStart);
    return true;
  }
}
