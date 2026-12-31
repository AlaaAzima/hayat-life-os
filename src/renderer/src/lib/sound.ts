export type SoundEffectKind = 'click' | 'soft' | 'complete' | 'open';

let audioCtx: AudioContext | null = null;
let isSoundEnabled = true;

export function setSoundEnabledState(enabled: boolean): void {
  isSoundEnabled = enabled;
}

export function getSoundEnabledState(): boolean {
  return isSoundEnabled;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playUiSound(kind: SoundEffectKind = 'click'): void {
  if (!isSoundEnabled) {
    return;
  }
  const ctx = getContext();
  if (!ctx) {
    return;
  }

  try {
    const now = ctx.currentTime;

    if (kind === 'click' || kind === 'soft') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const startFreq = kind === 'click' ? 520 : 410;
      const endFreq = kind === 'click' ? 240 : 190;
      const duration = kind === 'click' ? 0.042 : 0.032;

      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(kind === 'click' ? 0.055 : 0.035, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
      return;
    }

    if (kind === 'open') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }

    // Motivating, uplifting major-7th celebration arpeggio + warm harmonic shimmer
    // C5 -> E5 -> G5 -> B5 -> C6 so finishing a task feels deeply rewarding!
    const arpeggio: ReadonlyArray<{
      readonly freq: number;
      readonly offset: number;
      readonly duration: number;
      readonly peak: number;
      readonly wave: OscillatorType;
    }> = [
      { freq: 523.25, offset: 0.0, duration: 0.18, peak: 0.065, wave: 'triangle' },
      { freq: 659.25, offset: 0.055, duration: 0.2, peak: 0.075, wave: 'triangle' },
      { freq: 783.99, offset: 0.11, duration: 0.24, peak: 0.08, wave: 'sine' },
      { freq: 987.77, offset: 0.165, duration: 0.26, peak: 0.06, wave: 'sine' },
      { freq: 1046.5, offset: 0.215, duration: 0.42, peak: 0.095, wave: 'sine' },
      { freq: 1567.98, offset: 0.22, duration: 0.38, peak: 0.032, wave: 'sine' },
    ];

    for (const note of arpeggio) {
      const start = now + note.offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = note.wave;
      osc.frequency.setValueAtTime(note.freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(note.peak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + note.duration + 0.02);
    }
  } catch {
    // Audio playback is strictly best-effort and must never break UI interaction
  }
}
