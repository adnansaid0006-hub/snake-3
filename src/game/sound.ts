class NokiaAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(mute: boolean): void {
    this.muted = mute;
  }

  public unlock(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    durationSec: number,
    type: OscillatorType = 'square',
    volume = 0.06,
    delaySec = 0,
    endFreq?: number
  ): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playStep(): void {
    this.tone(180, 0.028, 'triangle', 0.022);
  }

  public playTurn(): void {
    this.tone(320, 0.022, 'square', 0.018);
  }

  public playEat(): void {
    this.tone(620, 0.055, 'square', 0.05);
    this.tone(880, 0.065, 'square', 0.05, 0.05);
  }

  public playBonusSpawn(): void {
    this.tone(740, 0.05, 'triangle', 0.045);
    this.tone(988, 0.05, 'triangle', 0.045, 0.055);
  }

  public playBonusEat(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.tone(n, 0.065, 'square', 0.055, idx * 0.048);
    });
  }

  public playCrash(): void {
    this.tone(240, 0.14, 'sawtooth', 0.065, 0, 90);
    this.tone(150, 0.24, 'square', 0.055, 0.1, 55);
  }

  public playLevelComplete(): void {
    // Classic upbeat retro Nokia-style fanfare
    const melody: [number, number, number][] = [
      [523.25, 0.0, 0.08],
      [659.25, 0.09, 0.08],
      [783.99, 0.18, 0.08],
      [1046.5, 0.27, 0.14],
      [783.99, 0.43, 0.07],
      [1046.5, 0.52, 0.26],
    ];
    for (const [f, d, len] of melody) {
      this.tone(f, len, 'square', 0.055, d);
    }
  }

  public playButton(): void {
    this.tone(540, 0.03, 'triangle', 0.03);
  }
}

export const nokiaAudio = new NokiaAudioEngine();
