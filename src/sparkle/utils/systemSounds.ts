import { TOAST_NOTIFICATION_SOUND_SRC } from "../constants/assets";

export const SYSTEM_SOUND_NAMES = [
  "Alert",
  "Beep",
  "Notification",
  "Hardware connected",
  "Hardware disconnected",
  "Hardware failed",
  "Low battery",
  "Navigation start",
  "Proximity",
] as const;

export type SystemSoundName = (typeof SYSTEM_SOUND_NAMES)[number];
export type SystemSoundStyle =
  "default" | "funk" | "classic" | "soft" | "chime" | "digital" | "marimba" | "retro" | "off";
export type SystemSoundProfile = Record<SystemSoundName, SystemSoundStyle>;

export const SYSTEM_SOUND_STORAGE_KEY = "sodium_system_sounds_v2";
const LEGACY_SYSTEM_SOUND_STORAGE_KEY = "sodium_system_sounds_v1";

export const SYSTEM_SOUND_STYLES: { value: SystemSoundStyle; label: string }[] = [
  { value: "default", label: "Sodium default" },
  { value: "funk", label: "Funk (custom)" },
  { value: "classic", label: "Classic" },
  { value: "soft", label: "Soft" },
  { value: "chime", label: "Chime" },
  { value: "digital", label: "Digital" },
  { value: "marimba", label: "Marimba" },
  { value: "retro", label: "Retro" },
  { value: "off", label: "Off" },
];

const DEFAULT_PROFILE: SystemSoundProfile = Object.fromEntries(
  SYSTEM_SOUND_NAMES.map((name) => [name, name === "Notification" ? "funk" : "default"]),
) as SystemSoundProfile;

export function loadSystemSoundProfile(): SystemSoundProfile {
  if (typeof window === "undefined") return { ...DEFAULT_PROFILE };
  try {
    const currentValue = window.localStorage.getItem(SYSTEM_SOUND_STORAGE_KEY);
    const isLegacyProfile = currentValue === null;
    const rawValue =
      currentValue ?? window.localStorage.getItem(LEGACY_SYSTEM_SOUND_STORAGE_KEY) ?? "{}";
    const value = JSON.parse(rawValue);
    const profile = Object.fromEntries(
      SYSTEM_SOUND_NAMES.map((name) => {
        const style = value?.[name];
        const validStyle =
          SYSTEM_SOUND_STYLES.some((option) => option.value === style) &&
          (name === "Notification" || style !== "funk");
        const migratedNotification =
          isLegacyProfile && name === "Notification" && style === "default";
        return [name, migratedNotification ? "funk" : validStyle ? style : DEFAULT_PROFILE[name]];
      }),
    ) as SystemSoundProfile;
    if (isLegacyProfile && rawValue !== "{}") {
      window.localStorage.setItem(SYSTEM_SOUND_STORAGE_KEY, JSON.stringify(profile));
    }
    return profile;
  } catch {
    return { ...DEFAULT_PROFILE };
  }
}

export function saveSystemSoundProfile(profile: SystemSoundProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SYSTEM_SOUND_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Sound preferences are optional when browser storage is unavailable.
  }
}

type ToneStyle = Exclude<SystemSoundStyle, "funk" | "off">;

const TONE_STYLES: Record<
  ToneStyle,
  { waveform: OscillatorType; pitch: number; volume: number; duration: number }
> = {
  default: { waveform: "sine", pitch: 1, volume: 0.2, duration: 1 },
  classic: { waveform: "square", pitch: 1, volume: 0.2, duration: 1 },
  soft: { waveform: "sine", pitch: 1, volume: 0.11, duration: 1.25 },
  chime: { waveform: "triangle", pitch: 1.24, volume: 0.18, duration: 1.1 },
  digital: { waveform: "square", pitch: 1.5, volume: 0.16, duration: 0.78 },
  marimba: { waveform: "triangle", pitch: 0.82, volume: 0.2, duration: 1.2 },
  retro: { waveform: "sawtooth", pitch: 0.92, volume: 0.15, duration: 0.9 },
};

const SOUND_SHAPES: Record<SystemSoundName, { frequencies: number[]; duration: number }> = {
  Alert: { frequencies: [740, 560], duration: 0.22 },
  Beep: { frequencies: [880], duration: 0.12 },
  Notification: { frequencies: [660, 880], duration: 0.2 },
  "Hardware connected": { frequencies: [520, 780], duration: 0.2 },
  "Hardware disconnected": { frequencies: [780, 520], duration: 0.2 },
  "Hardware failed": { frequencies: [420, 330, 260], duration: 0.34 },
  "Low battery": { frequencies: [440, 440, 330], duration: 0.36 },
  "Navigation start": { frequencies: [580, 920], duration: 0.18 },
  Proximity: { frequencies: [520, 620, 520], duration: 0.32 },
};

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    const AudioContextConstructor = window.AudioContext;
    if (!AudioContextConstructor) return null;
    audioContext ??= new AudioContextConstructor();
    return audioContext;
  } catch {
    return null;
  }
}

export function playSystemSound(name: SystemSoundName): void {
  const style = loadSystemSoundProfile()[name];
  if (style === "off") return;

  if (name === "Notification" && (style === "default" || style === "funk")) {
    const soundSource =
      style === "funk" ? "/assets/aistudio/notification-funk.mp3" : TOAST_NOTIFICATION_SOUND_SRC;
    try {
      const audio = new Audio(soundSource);
      audio.volume = 0.65;
      void audio.play().catch(() => playSynthesizedSound(name, style));
      return;
    } catch {
      playSynthesizedSound(name, style);
      return;
    }
  }

  playSynthesizedSound(name, style);
}

function playSynthesizedSound(name: SystemSoundName, style: SystemSoundStyle): void {
  const context = getAudioContext();
  if (!context) return;

  const sound = SOUND_SHAPES[name];
  const toneStyle = TONE_STYLES[style as ToneStyle] ?? TONE_STYLES.default;
  const volume = toneStyle.volume;
  const duration = sound.duration * toneStyle.duration;
  const play = () => {
    const startAt = context.currentTime + 0.015;
    sound.frequencies.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const segment = duration / sound.frequencies.length;
      const start = startAt + index * segment * 1.12;
      oscillator.type = toneStyle.waveform;
      oscillator.frequency.setValueAtTime(frequency * toneStyle.pitch, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + segment * 0.82);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + segment * 0.86);
    });
  };

  if (context.state === "suspended") {
    void context
      .resume()
      .then(play)
      .catch(() => {});
  } else {
    play();
  }
}
