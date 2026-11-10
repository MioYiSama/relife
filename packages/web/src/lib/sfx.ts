import { useMeta } from "@/store/meta";

export type Sound = "tap" | "place" | "peel" | "stamp" | "tick" | "win" | "lose" | "combo" | "page";
let context: AudioContext | null = null;
let listening = false;

/** Install once at the root; no AudioContext exists before a real gesture. */
export function initSfx(): () => void {
  if (typeof window === "undefined" || listening) return () => {};
  listening = true;
  const unlock = (event: Event) => {
    if (!event.isTrusted) return;
    if (useMeta.getState().settings.sound && typeof AudioContext !== "undefined") {
      context ??= new AudioContext();
      void context.resume().catch(() => {});
    }
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock);
  return () => {
    listening = false;
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };
}

const tones: Record<
  Sound,
  { notes: number[]; duration: number; type: OscillatorType; volume: number }
> = {
  tap: { notes: [740], duration: 0.035, type: "sine", volume: 0.045 },
  place: { notes: [330, 660], duration: 0.065, type: "sine", volume: 0.07 },
  peel: { notes: [780, 430, 180], duration: 0.045, type: "triangle", volume: 0.035 },
  stamp: { notes: [100, 55], duration: 0.075, type: "triangle", volume: 0.13 },
  tick: { notes: [1200], duration: 0.018, type: "sine", volume: 0.025 },
  win: { notes: [523.25, 659.25, 783.99], duration: 0.13, type: "sine", volume: 0.07 },
  lose: { notes: [349.23, 293.66, 220], duration: 0.12, type: "triangle", volume: 0.055 },
  combo: { notes: [392, 523.25, 659.25, 1046.5], duration: 0.09, type: "triangle", volume: 0.06 },
  page: { notes: [260, 390], duration: 0.055, type: "triangle", volume: 0.035 },
};

export function sfx(sound: Sound): void {
  if (!useMeta.getState().settings.sound || !context || context.state === "closed") return;
  if (context.state === "suspended") {
    void context.resume().catch(() => {});
    return;
  }
  const preset = tones[sound];
  const start = context.currentTime;
  preset.notes.forEach((frequency, index) => {
    const oscillator = context!.createOscillator();
    const gain = context!.createGain();
    const at = start + index * preset.duration * 0.72;
    oscillator.type = preset.type;
    oscillator.frequency.setValueAtTime(frequency, at);
    if (sound === "stamp" || sound === "peel")
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(30, frequency / 2),
        at + preset.duration,
      );
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(preset.volume, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + preset.duration);
    oscillator.connect(gain);
    gain.connect(context!.destination);
    oscillator.start(at);
    oscillator.stop(at + preset.duration + 0.01);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  });
}
