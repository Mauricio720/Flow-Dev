const TONE_FREQUENCIES_HZ = [880, 1175];
const TONE_SECONDS = 0.2;
const TONE_VOLUME = 0.15;
const SILENT_VOLUME = 0.001;
const RESUME_WAIT_MS = 200;
const RUNNING_STATE = "running";

export type AlertSound = { unlock: () => Promise<void>; play: () => Promise<void>; dispose: () => void };

export function createAlertSound(): AlertSound {
  let context: AudioContext | null = null;
  const unlock = async () => {
    try {
      context ??= new AudioContext();
      await context.resume();
    } catch {
      return;
    }
  };
  const play = async () => {
    await Promise.race([unlock(), new Promise((resolve) => window.setTimeout(resolve, RESUME_WAIT_MS))]);
    if (context?.state === RUNNING_STATE) scheduleTones(context);
  };
  const dispose = () => {
    void context?.close().catch(() => null);
    context = null;
  };
  return { unlock, play, dispose };
}

function scheduleTones(context: AudioContext) {
  TONE_FREQUENCIES_HZ.forEach((frequency, index) => scheduleTone(context, frequency, context.currentTime + index * TONE_SECONDS));
}

function scheduleTone(context: AudioContext, frequency: number, startsAt: number) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(TONE_VOLUME, startsAt);
  gain.gain.exponentialRampToValueAtTime(SILENT_VOLUME, startsAt + TONE_SECONDS);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(startsAt);
  oscillator.stop(startsAt + TONE_SECONDS);
}
