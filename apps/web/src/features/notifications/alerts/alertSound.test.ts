import { beforeEach, describe, expect, it, vi } from "vitest";
import { createAlertSound } from "./alertSound";

const stops: number[] = [];
const starts: number[] = [];
let resume: () => Promise<void>;

class FakeAudioContext {
  state = "suspended";
  currentTime = 0;
  destination = {};
  resume = () => resume().then(() => { this.state = "running"; });
  close = async () => {};
  createOscillator = () => ({ frequency: { value: 0 }, connect: vi.fn(), start: (at: number) => starts.push(at), stop: (at: number) => stops.push(at) });
  createGain = () => ({ gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() });
}

describe("V-06j the alert sound", () => {
  beforeEach(() => {
    starts.length = 0;
    stops.length = 0;
    resume = async () => {};
    vi.stubGlobal("AudioContext", FakeAudioContext);
  });

  it("schedules two tones that end within one second", async () => {
    await createAlertSound().play();
    expect(starts).toHaveLength(2);
    expect(Math.max(...stops)).toBeLessThanOrEqual(1);
  });

  it("stays silent without errors when the browser rejects the audio", async () => {
    resume = () => Promise.reject(new Error("NotAllowedError"));
    const screenBefore = document.body.innerHTML;
    await expect(createAlertSound().play()).resolves.toBeUndefined();
    expect(starts).toEqual([]);
    expect(document.body.innerHTML).toBe(screenBefore);
  });

  it("does not queue a late sound while the browser keeps the audio blocked", async () => {
    vi.useFakeTimers();
    resume = () => new Promise(() => {});
    const playing = createAlertSound().play();
    await vi.advanceTimersByTimeAsync(200);
    await playing;
    expect(starts).toEqual([]);
  });
});
