class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private ambientGain: GainNode | null = null;
  private ambientOsc1: OscillatorNode | null = null;
  private ambientOsc2: OscillatorNode | null = null;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(muted ? 0 : 0.025, this.ctx.currentTime, 0.15);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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

  public startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientOsc1) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 180;

    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.025;

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 55;

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 82.41;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start();
    osc2.start();

    this.ambientGain = gain;
    this.ambientOsc1 = osc1;
    this.ambientOsc2 = osc2;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume: number = 0.12,
    freqEnd?: number,
    delay: number = 0
  ) {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.playTone(520, 0.06, 'triangle', 0.07, 240);
  }

  public playPickup() {
    this.playTone(587.33, 0.12, 'sine', 0.12);
    this.playTone(880, 0.18, 'sine', 0.11, undefined, 0.07);
  }

  public playKeyUnlock() {
    this.playTone(320, 0.08, 'square', 0.06, 180);
    this.playTone(720, 0.12, 'triangle', 0.1, 960, 0.08);
    this.playTone(1080, 0.16, 'sine', 0.09, undefined, 0.15);
  }

  public playKeypadBeep(digitIndex = 0) {
    this.playTone(640 + (digitIndex % 5) * 45, 0.07, 'sine', 0.08);
  }

  public playSuccess() {
    this.playTone(523.25, 0.14, 'triangle', 0.11, undefined, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.11, undefined, 0.09);
    this.playTone(783.99, 0.28, 'sine', 0.13, undefined, 0.18);
  }

  public playError() {
    this.playTone(190, 0.14, 'sawtooth', 0.07, 130, 0);
    this.playTone(150, 0.18, 'sawtooth', 0.07, 110, 0.12);
  }

  public playDoorOpen() {
    this.playTone(140, 0.45, 'sawtooth', 0.06, 75);
    this.playTone(440, 0.3, 'sine', 0.1, 660, 0.18);
  }

  public playGearClick() {
    this.playTone(260, 0.08, 'square', 0.06, 120);
    this.playTone(420, 0.12, 'triangle', 0.08, 300, 0.05);
  }

  public playAchievement() {
    this.playTone(587.33, 0.15, 'sine', 0.11, undefined, 0);
    this.playTone(739.99, 0.15, 'sine', 0.11, undefined, 0.1);
    this.playTone(880, 0.2, 'sine', 0.12, undefined, 0.2);
    this.playTone(1174.66, 0.35, 'sine', 0.12, undefined, 0.3);
  }
}

export const soundEngine = new SoundEngine();
