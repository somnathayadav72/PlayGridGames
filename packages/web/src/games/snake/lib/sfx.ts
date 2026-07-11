/** Tiny Web Audio SFX — no external assets */

let ctx: AudioContext | null = null;
let muted = false;

function ac(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

export function isMuted(): boolean {
  return muted;
}

export function toggleMute(): boolean {
  muted = !muted;
  return muted;
}

function beep(freq: number, dur: number, type: OscillatorType, gain = 0.04, slide = 0): void {
  if (muted) return;
  const c = ac();
  if (!c) return;
  void c.resume();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slide) o.frequency.linearRampToValueAtTime(freq + slide, c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

export function sfxEat(): void {
  beep(660, 0.08, "sine", 0.05, 120);
}

export function sfxDeath(): void {
  beep(180, 0.28, "triangle", 0.06, -80);
}

export function sfxShrink(): void {
  beep(90, 0.35, "sine", 0.05, -30);
}

/** Soft tick once per countdown number (3, 2, 1). Higher pitch as it approaches go. */
export function sfxCountdown(n = 3): void {
  // Quieter than other SFX; square was harsh — short sine ping
  const freq = n <= 1 ? 520 : n === 2 ? 440 : 380;
  beep(freq, 0.09, "sine", 0.012);
}
