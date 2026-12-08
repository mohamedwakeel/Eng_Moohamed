class IndustrialSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private motorOsc1: OscillatorNode | null = null;
  private motorOsc2: OscillatorNode | null = null;
  private motorGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted && this.motorGain && this.ctx) {
      this.motorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public playBreakerSnap(isOn: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isOn ? 320 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(65, now + 0.045);

    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playContactorClack(energized: boolean) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Low electromagnetic solenoid thud
    const thud = ctx.createOscillator();
    const thudGain = ctx.createGain();
    thud.type = 'sawtooth';
    thud.frequency.setValueAtTime(energized ? 150 : 115, now);
    thud.frequency.exponentialRampToValueAtTime(42, now + 0.07);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(480, now);

    thudGain.gain.setValueAtTime(0.28, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    thud.connect(filter);
    filter.connect(thudGain);
    thudGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.09);

    // Metallic contact click
    const click = ctx.createOscillator();
    const clickGain = ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(energized ? 980 : 620, now + 0.008);
    clickGain.gain.setValueAtTime(0.08, now + 0.008);
    clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);
    click.connect(clickGain);
    clickGain.connect(ctx.destination);
    click.start(now + 0.008);
    click.stop(now + 0.035);
  }

  public playButtonClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.025);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  public playWireAttach() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.06);
    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  public playTripAlarm() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.14].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(440, now + offset);
      osc.frequency.linearRampToValueAtTime(320, now + offset + 0.1);
      gain.gain.setValueAtTime(0.14, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.12);
    });
  }

  public updateMotorHum(rpmAbs: number) {
    if (this.muted || rpmAbs < 25) {
      if (this.motorGain && this.ctx) {
        this.motorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
      }
      return;
    }

    if (!this.ctx || this.ctx.state !== 'running') return;

    if (!this.motorOsc1 || !this.motorOsc2 || !this.motorGain) {
      this.motorOsc1 = this.ctx.createOscillator();
      this.motorOsc2 = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      this.motorGain = this.ctx.createGain();

      this.motorOsc1.type = 'sawtooth';
      this.motorOsc2.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.value = 260;

      this.motorGain.gain.value = 0;

      this.motorOsc1.connect(filter);
      this.motorOsc2.connect(filter);
      filter.connect(this.motorGain);
      this.motorGain.connect(this.ctx.destination);

      this.motorOsc1.start();
      this.motorOsc2.start();
    }

    const ratio = Math.min(1, rpmAbs / 1450);
    const now = this.ctx.currentTime;
    this.motorOsc1.frequency.setTargetAtTime(38 + ratio * 62, now, 0.08);
    this.motorOsc2.frequency.setTargetAtTime(76 + ratio * 124, now, 0.08);
    this.motorGain.gain.setTargetAtTime(0.045 * ratio, now, 0.1);
  }

  public dispose() {
    try {
      this.motorOsc1?.stop();
      this.motorOsc2?.stop();
      this.ctx?.close();
    } catch {
      // ignore cleanup errors
    }
    this.motorOsc1 = null;
    this.motorOsc2 = null;
    this.motorGain = null;
    this.ctx = null;
  }
}

export const soundEngine = new IndustrialSoundEngine();
