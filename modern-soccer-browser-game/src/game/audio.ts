// Tiny procedural WebAudio SFX engine — no assets, everything synthesized.
export class SFX {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  muted = false;

  ensure() {
    if (!this.ctx) {
      const AC: typeof AudioContext | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1.5;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") void this.ctx.resume();
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.5, this.ctx.currentTime, 0.02);
    }
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    slideTo?: number,
    delay = 0
  ) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  private noise(dur: number, vol: number, filterFreq: number, type: BiquadFilterType = "bandpass", q = 1, delay = 0) {
    if (!this.ctx || !this.master || !this.noiseBuf) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = filterFreq;
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  click() {
    this.tone(760, 0.06, "square", 0.12, 520);
  }

  kick() {
    this.noise(0.07, 0.5, 800, "lowpass", 0.8);
    this.tone(130, 0.1, "sine", 0.5, 55);
  }

  dash() {
    this.noise(0.14, 0.16, 2400, "highpass", 0.6);
  }

  bounce() {
    this.tone(190, 0.06, "triangle", 0.16, 120);
  }

  save() {
    this.noise(0.12, 0.4, 500, "lowpass", 0.8);
    this.tone(240, 0.09, "square", 0.14, 140);
  }

  whistle(count = 1) {
    for (let i = 0; i < count; i++) {
      const d = i * 0.24;
      this.tone(2250, 0.16, "square", 0.055, 2150, d);
      this.tone(2255, 0.16, "sawtooth", 0.03, 2100, d);
      this.noise(0.16, 0.05, 3200, "bandpass", 6, d);
    }
  }

  goal() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.22, "square", 0.12, undefined, i * 0.09));
    this.cheer();
  }

  cheer() {
    this.noise(1.5, 0.3, 1100, "bandpass", 0.7);
    this.noise(1.1, 0.18, 2600, "bandpass", 0.8, 0.12);
  }

  concede() {
    this.tone(330, 0.3, "sawtooth", 0.14, 140);
    this.tone(220, 0.4, "sawtooth", 0.1, 90, 0.1);
    this.noise(0.7, 0.12, 500, "lowpass", 0.8, 0.05);
  }

  levelup() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.tone(f, 0.18, "triangle", 0.16, undefined, i * 0.08));
    this.cheer();
  }

  gameover() {
    const notes = [440, 349.23, 293.66, 220];
    notes.forEach((f, i) => this.tone(f, 0.34, "sawtooth", 0.12, undefined, i * 0.22));
    this.whistle(3);
  }
}
