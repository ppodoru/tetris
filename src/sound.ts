// Web Audio API zero-latency synthesizer sound & chiptune BGM engine
import type { AudioSettings } from './constants';
import { DEFAULT_AUDIO } from './constants';

const AUDIO_STORAGE_KEY = 'tetrisAudioSettings';

// Classic Korobeiniki-inspired chiptune motif (MIDI note numbers, 0 = rest)
const BGM_MELODY: Array<[number, number]> = [
  [76, 2], [71, 1], [72, 1], [74, 2], [72, 1], [71, 1],
  [69, 2], [69, 1], [72, 1], [76, 2], [74, 1], [72, 1],
  [71, 3], [72, 1], [74, 2], [76, 2],
  [72, 2], [69, 2], [69, 4],
  [0, 1], [74, 2], [77, 1], [81, 2], [79, 1], [77, 1],
  [76, 3], [72, 1], [76, 2], [74, 1], [72, 1],
  [71, 2], [71, 1], [72, 1], [74, 2], [76, 2],
  [72, 2], [69, 2], [69, 4],
];

const BGM_BASS: Array<[number, number]> = [
  [52, 2], [40, 2], [52, 2], [40, 2],
  [45, 2], [33, 2], [45, 2], [33, 2],
  [47, 2], [35, 2], [47, 2], [35, 2],
  [45, 2], [33, 2], [45, 2], [40, 2],
  [50, 2], [38, 2], [50, 2], [38, 2],
  [48, 2], [36, 2], [48, 2], [36, 2],
  [47, 2], [35, 2], [47, 2], [35, 2],
  [45, 2], [33, 2], [45, 4],
];

const COMBO_SEMITONES = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO;
    const parsed = JSON.parse(raw);
    return {
      bgmVolume: typeof parsed.bgmVolume === 'number' ? parsed.bgmVolume : DEFAULT_AUDIO.bgmVolume,
      sfxVolume: typeof parsed.sfxVolume === 'number' ? parsed.sfxVolume : DEFAULT_AUDIO.sfxVolume,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return DEFAULT_AUDIO;
  }
}

export function saveAudioSettings(settings: AudioSettings) {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private settings: AudioSettings = loadAudioSettings();
  private bgmTimer: number | null = null;
  private melodyIdx = 0;
  private bassIdx = 0;
  private melodyRem = 0;
  private bassRem = 0;
  private bgmPlaying = false;
  private bgmTempoMs = 155;
  private listenersAttached = false;
  private needsAudioReset = false;

  constructor() {
    this.attachResumeListeners();
  }

  private createFreshContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (this.ctx) {
      const oldCtx = this.ctx;
      this.ctx = null;
      try {
        oldCtx.close().catch(() => {});
      } catch {
        // ignore
      }
    }

    const ctx = new AudioCtx();
    ctx.onstatechange = () => {
      if ((ctx.state as string) === 'interrupted') {
        this.needsAudioReset = true;
      }
    };
    this.ctx = ctx;
    return ctx;
  }

  private wakeContext(ctx: AudioContext) {
    try {
      ctx.resume().catch(() => {});
      // Play 1-sample silent buffer synchronously inside user gesture to wake iOS audio session
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // ignore
    }
  }

  private attachResumeListeners() {
    if (typeof window === 'undefined' || this.listenersAttached) return;
    this.listenersAttached = true;

    const handleUserGesture = () => {
      // On iOS Safari, returning from background leaves a silent "zombie" or "interrupted" AudioContext.
      // Rebuilding a fresh AudioContext synchronously inside the next user gesture reliably restores sound.
      if (this.needsAudioReset) {
        this.needsAudioReset = false;
        const fresh = this.createFreshContext();
        if (fresh) {
          this.wakeContext(fresh);
        }
        if (this.bgmPlaying && !this.settings.muted && this.settings.bgmVolume > 0 && this.bgmTimer === null) {
          this.startBgmLoop();
        }
        return;
      }

      if (this.ctx && this.ctx.state !== 'running') {
        this.unlock();
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        // Mark audio for fresh rebuild on return & pause BGM interval
        this.needsAudioReset = true;
        this.stopBgmTimerOnly();
        try {
          this.ctx?.suspend().catch(() => {});
        } catch {
          // ignore
        }
      } else {
        // Try immediate resume (works on desktop/Android); iOS will rebuild cleanly on next touch via needsAudioReset
        if (this.ctx && this.ctx.state !== 'closed') {
          this.ctx.resume().catch(() => {});
        }
        if (this.bgmPlaying && !this.settings.muted && this.settings.bgmVolume > 0 && this.bgmTimer === null) {
          this.startBgmLoop();
        }
      }
    };

    const handlePageHide = () => {
      this.needsAudioReset = true;
      this.stopBgmTimerOnly();
    };

    const handlePageShow = () => {
      if (this.ctx && this.ctx.state !== 'closed') {
        this.ctx.resume().catch(() => {});
      }
      if (this.bgmPlaying && !this.settings.muted && this.settings.bgmVolume > 0 && this.bgmTimer === null) {
        this.startBgmLoop();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('focus', handlePageShow);
    window.addEventListener('touchstart', handleUserGesture, { capture: true, passive: true });
    window.addEventListener('touchend', handleUserGesture, { capture: true, passive: true });
    window.addEventListener('pointerdown', handleUserGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleUserGesture, { capture: true });
  }

  unlock() {
    if (typeof window === 'undefined') return;
    if (!this.ctx || this.ctx.state === 'closed' || (this.ctx.state as string) === 'interrupted') {
      const fresh = this.createFreshContext();
      if (fresh) this.wakeContext(fresh);
      return;
    }
    if (this.ctx.state !== 'running') {
      this.wakeContext(this.ctx);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.needsAudioReset) {
      this.needsAudioReset = false;
      const fresh = this.createFreshContext();
      if (fresh) this.wakeContext(fresh);
      return fresh;
    }
    if (!this.ctx || this.ctx.state === 'closed' || (this.ctx.state as string) === 'interrupted') {
      const fresh = this.createFreshContext();
      if (fresh) this.wakeContext(fresh);
      return fresh;
    }
    if (this.ctx.state !== 'running') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  updateSettings(next: Partial<AudioSettings>) {
    this.settings = { ...this.settings, ...next };
    saveAudioSettings(this.settings);
    if (this.settings.muted || this.settings.bgmVolume <= 0) {
      this.stopBgmTimerOnly();
    } else if (this.bgmPlaying && this.bgmTimer === null) {
      this.startBgmLoop();
    }
  }

  setBgmLevel(level: number) {
    // Slightly speed up tempo as level rises
    this.bgmTempoMs = Math.max(115, 160 - (level - 1) * 3);
    if (this.bgmPlaying && this.bgmTimer !== null) {
      this.stopBgmTimerOnly();
      this.startBgmLoop();
    }
  }

  startBgm() {
    this.bgmPlaying = true;
    this.ensureContext();
    if (this.settings.muted || this.settings.bgmVolume <= 0) return;
    if (this.bgmTimer === null) {
      this.melodyIdx = 0;
      this.bassIdx = 0;
      this.melodyRem = 0;
      this.bassRem = 0;
      this.startBgmLoop();
    }
  }

  stopBgm() {
    this.bgmPlaying = false;
    this.stopBgmTimerOnly();
  }

  private stopBgmTimerOnly() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  private startBgmLoop() {
    this.stopBgmTimerOnly();
    const tick = () => {
      if (!this.bgmPlaying || this.settings.muted || this.settings.bgmVolume <= 0) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const ctx = this.ctx;
      if (!ctx) return;
      if (ctx.state !== 'running') {
        ctx.resume().catch(() => {});
        return;
      }

      const stepSec = this.bgmTempoMs / 1000;

      if (this.melodyRem <= 0) {
        const [note, dur] = BGM_MELODY[this.melodyIdx];
        this.melodyIdx = (this.melodyIdx + 1) % BGM_MELODY.length;
        this.melodyRem = dur;
        if (note > 0) {
          this.playBgmVoice(midiToFreq(note), stepSec * dur * 0.85, 'square', 0.11);
        }
      }
      this.melodyRem--;

      if (this.bassRem <= 0) {
        const [note, dur] = BGM_BASS[this.bassIdx];
        this.bassIdx = (this.bassIdx + 1) % BGM_BASS.length;
        this.bassRem = dur;
        if (note > 0) {
          this.playBgmVoice(midiToFreq(note), stepSec * dur * 0.75, 'triangle', 0.16);
        }
      }
      this.bassRem--;
    };

    tick();
    this.bgmTimer = window.setInterval(tick, this.bgmTempoMs);
  }

  private playBgmVoice(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainScale: number
  ) {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(type === 'square' ? 1800 : 800, now);

    const vol = this.settings.bgmVolume * gainScale;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number,
    delay = 0
  ) {
    if (this.settings.muted || this.settings.sfxVolume <= 0) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const peak = Math.max(0.0001, volume * this.settings.sfxVolume);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playMove() {
    this.playTone(260, 0.04, 'triangle', 0.14, 210);
  }

  playRotate(isTSpin = false) {
    if (isTSpin) {
      this.playTone(520, 0.09, 'sawtooth', 0.22, 880);
      this.playTone(780, 0.12, 'triangle', 0.2, 1180, 0.03);
    } else {
      this.playTone(420, 0.055, 'sine', 0.18, 560);
    }
  }

  playHold() {
    this.playTone(340, 0.06, 'sine', 0.18, 510);
    this.playTone(510, 0.07, 'sine', 0.15, 640, 0.04);
  }

  playHardDrop() {
    // Punchy low thud + crisp click
    this.playTone(165, 0.11, 'triangle', 0.36, 48);
    this.playTone(620, 0.04, 'square', 0.12, 180);
  }

  playLock() {
    this.playTone(140, 0.06, 'triangle', 0.2, 70);
  }

  playClear(lines: number, combo: number, isTSpin: boolean, isB2B: boolean) {
    const semitone = COMBO_SEMITONES[Math.min(Math.max(0, combo), COMBO_SEMITONES.length - 1)];
    const pitchMult = Math.pow(2, semitone / 12);

    if (isTSpin) {
      const base = 440 * pitchMult;
      this.playTone(base, 0.16, 'sawtooth', 0.22);
      this.playTone(base * 1.25, 0.18, 'triangle', 0.24, undefined, 0.05);
      this.playTone(base * 1.5, 0.24, 'sine', 0.26, undefined, 0.1);
      return;
    }

    if (lines >= 4) {
      // Tetris chord
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        this.playTone(n * (isB2B ? 1.122 : 1), 0.26, 'triangle', 0.24, undefined, idx * 0.045);
      });
      return;
    }

    const baseFreq = (380 + lines * 70) * pitchMult;
    this.playTone(baseFreq, 0.12, 'triangle', 0.22, baseFreq * 1.18);
    if (lines >= 2) {
      this.playTone(baseFreq * 1.25, 0.14, 'sine', 0.2, baseFreq * 1.5, 0.05);
    }
    if (lines >= 3) {
      this.playTone(baseFreq * 1.5, 0.16, 'sine', 0.22, baseFreq * 1.75, 0.1);
    }
  }

  playPerfectClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.28, 'triangle', 0.25, undefined, i * 0.06);
    });
  }

  playGarbageHit() {
    this.playTone(110, 0.18, 'sawtooth', 0.28, 45);
    this.playTone(85, 0.22, 'square', 0.18, 35, 0.03);
  }

  playCountdown(go: boolean) {
    if (go) {
      this.playTone(880, 0.22, 'triangle', 0.3);
      this.playTone(1174.66, 0.28, 'sine', 0.26, undefined, 0.04);
    } else {
      this.playTone(440, 0.12, 'triangle', 0.24);
    }
  }

  playGameOver() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.24, 'sawtooth', 0.2, freq * 0.92, i * 0.13);
    });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      this.playTone(freq, 0.24, 'triangle', 0.26, undefined, i * 0.09);
    });
  }

  // 40L Sprint 10-line milestone fanfare (tier 1: 30 left, tier 2: 20 left, tier 3: final 10!)
  playMilestone(tier: 1 | 2 | 3) {
    const base = tier === 1 ? 523.25 : tier === 2 ? 659.25 : 783.99;
    this.playTone(base, 0.14, 'triangle', 0.24);
    this.playTone(base * 1.25, 0.18, 'sine', 0.24, undefined, 0.055);
    if (tier === 3) {
      this.playTone(base * 1.5, 0.28, 'triangle', 0.28, undefined, 0.11);
    }
  }

  // Rising tension ping for the final 5 lines remaining in 40L Sprint
  playFinalTick(remaining: number) {
    const clamped = Math.max(1, Math.min(5, remaining));
    const freqs = [1174.66, 1046.5, 932.33, 830.61, 740.0]; // 1 left = highest pitch
    const freq = freqs[clamped - 1];
    this.playTone(freq, 0.11, 'sine', 0.22, freq * 1.06);
  }
}

export const soundEngine = new SoundEngine();
