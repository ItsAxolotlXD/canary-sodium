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
export type SystemSoundStyle = "default" | "funk" | "classic" | "soft" | "off";
export type SystemSoundProfile = Record<SystemSoundName, SystemSoundStyle>;

export const SYSTEM_SOUND_STORAGE_KEY = "sodium_system_sounds_v1";

export const SYSTEM_SOUND_STYLES: { value: SystemSoundStyle; label: string }[] = [
  { value: "default", label: "Sodium default" },
  { value: "funk", label: "Funk (custom)" },
  { value: "classic", label: "Classic" },
  { value: "soft", label: "Soft" },
  { value: "off", label: "Off" },
];

const DEFAULT_PROFILE: SystemSoundProfile = Object.fromEntries(
  SYSTEM_SOUND_NAMES.map((name) => [name, "default"]),
) as SystemSoundProfile;

export function loadSystemSoundProfile(): SystemSoundProfile {
  if (typeof window === "undefined") return { ...DEFAULT_PROFILE };
  try {
    const value = JSON.parse(window.localStorage.getItem(SYSTEM_SOUND_STORAGE_KEY) || "{}");
    return Object.fromEntries(
      SYSTEM_SOUND_NAMES.map((name) => {
        const style = value?.[name];
        return [
          name,
          SYSTEM_SOUND_STYLES.some((option) => option.value === style) ? style : "default",
        ];
      }),
    ) as SystemSoundProfile;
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
  const volume = style === "soft" ? 0.11 : 0.2;
  const duration = style === "soft" ? sound.duration * 1.25 : sound.duration;
  const play = () => {
    const startAt = context.currentTime + 0.015;
    sound.frequencies.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const segment = duration / sound.frequencies.length;
      const start = startAt + index * segment * 1.12;
      oscillator.type = style === "classic" ? "square" : "sine";
      oscillator.frequency.setValueAtTime(frequency, start);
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
