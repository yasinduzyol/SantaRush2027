// Procedural Web Audio API sound engine — zero external MP3 dependencies, instant load!
class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureCtx();
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.14,
    delay = 0,
    slideTo?: number
  ): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playDrop(): void {
    this.tone(420, 0.12, 'triangle', 0.1, 0, 190);
  }

  public playJump(): void {
    this.tone(240, 0.18, 'sine', 0.12, 0, 560);
  }

  public playDeliver(combo: number, isPerfect: boolean): void {
    // Rising pentatonic festive chime based on combo!
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];
    const base = scale[Math.min(combo, scale.length - 1)];
    this.tone(base, 0.18, 'triangle', 0.15, 0);
    if (isPerfect) {
      this.tone(base * 1.5, 0.22, 'sine', 0.13, 0.06);
      this.tone(base * 2, 0.25, 'sine', 0.09, 0.12);
    }
  }

  public playSnowflake(): void {
    this.tone(987.77, 0.09, 'sine', 0.09, 0);
    this.tone(1318.5, 0.14, 'sine', 0.09, 0.05);
  }

  public playFever(): void {
    // Festive Jingle Bells-like arpeggio burst
    const notes = [659.25, 659.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.tone(n, 0.14, 'triangle', 0.14, i * 0.075);
    });
  }

  public playHit(): void {
    this.tone(180, 0.25, 'sawtooth', 0.16, 0, 65);
  }

  public playGameOver(): void {
    [392, 349.23, 329.63, 261.63].forEach((n, i) => {
      this.tone(n, 0.22, 'triangle', 0.13, i * 0.14);
    });
  }
}

export const sfx = new SoundEngine();
