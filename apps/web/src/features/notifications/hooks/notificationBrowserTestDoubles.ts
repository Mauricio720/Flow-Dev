import { vi } from "vitest";

const TONES_PER_SOUND = 2;
const writeToStorage = Storage.prototype.setItem;

export function installNotification(permission: NotificationPermission) {
  const shown: FakeNotification[] = [];
  class FakeNotification {
    static permission = permission;
    onclick: (() => void) | null = null;
    close = vi.fn();
    constructor(readonly title: string, readonly options: NotificationOptions) {
      shown.push(this);
    }
  }
  vi.stubGlobal("Notification", FakeNotification);
  return shown;
}

export function installSound() {
  const tones: number[] = [];
  class FakeAudioContext {
    state = "running";
    currentTime = 0;
    destination = {};
    resume = async () => {};
    close = async () => {};
    createOscillator = () => ({ frequency: { value: 0 }, connect: vi.fn(), start: (at: number) => tones.push(at), stop: vi.fn() });
    createGain = () => ({ gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() });
  }
  vi.stubGlobal("AudioContext", FakeAudioContext);
  return () => tones.length / TONES_PER_SOUND;
}

export function installTabLocks() {
  let queue: Promise<unknown> = Promise.resolve();
  const request = (_name: string, task: () => unknown) => {
    const turn = queue.then(task);
    queue = turn.catch(() => null);
    return turn;
  };
  Object.defineProperty(navigator, "locks", { configurable: true, value: { request } });
}

export function installStorageBroadcast() {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
    const oldValue = this.getItem(key);
    writeToStorage.call(this, key, value);
    window.dispatchEvent(new StorageEvent("storage", { key, oldValue, newValue: value }));
  });
}
