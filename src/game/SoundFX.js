/**
 * Lightweight procedural WebAudio SFX (zero external audio files needed).
 */
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
    this.limiter = null;
    this.ambientGain = null;
    this.ambientOn = false;
    this.musicGain = null;
    this.musicNodes = [];
    this.ambientNodes = [];
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.setupMaster();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  setupMaster() {
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0.55;
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -12;
    this.limiter.knee.value = 20;
    this.limiter.ratio.value = 8;
    this.limiter.attack.value = 0.003;
    this.limiter.release.value = 0.2;
    this.master.connect(this.limiter);
    this.limiter.connect(ctx.destination);
    this.ambientGain = ctx.createGain();
    this.ambientGain.gain.value = 0;
    this.ambientGain.connect(this.master);
    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0;
    this.musicGain.connect(this.master);
  }

  ensureReady() {
    if (this.muted) return false;
    this.init();
    return !!this.ctx;
  }

  playTone(freq, endFreq, duration, type = 'sine', volume = 0.05, attack = 0.008) {
    if (!this.ensureReady()) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = Math.min(9000, Math.max(400, freq * 3));
    lp.Q.value = 0.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  playPunch(lowFreq, hiFreq, duration, volume = 0.05) {
    this.playTone(lowFreq, lowFreq * 0.6, duration, 'sine', volume, 0.006);
    this.playTone(hiFreq, hiFreq * 0.7, duration * 0.6, 'triangle', volume * 0.5, 0.006);
  }

  shootMG() { this.playPunch(180, 340, 0.07, 0.028); }
  shootCannon() { this.playPunch(95, 180, 0.22, 0.045); }
  shootFrost() { this.playTone(600, 380, 0.12, 'sine', 0.03); }
  shootLaser() { this.playTone(720, 300, 0.1, 'sine', 0.032); }
  build() { this.playTone(300, 480, 0.1, 'triangle', 0.04); }
  sell() { this.playTone(480, 260, 0.14, 'sine', 0.03); }
  upgrade() { this.playTone(400, 700, 0.18, 'triangle', 0.04); }
  hit() { this.playPunch(140, 260, 0.06, 0.022); }
  zombieHit() { this.playPunch(120, 220, 0.08, 0.024); }
  explosion() { this.playPunch(70, 150, 0.35, 0.05); }
  heroLevelUp() {
    this.playTone(392, 392, 0.16, 'triangle', 0.045);
    setTimeout(() => this.playTone(523, 523, 0.18, 'triangle', 0.045), 120);
    setTimeout(() => this.playTone(659, 659, 0.28, 'triangle', 0.045), 240);
  }
  achievement() {
    this.playTone(523, 523, 0.15, 'triangle', 0.045);
    setTimeout(() => this.playTone(784, 784, 0.25, 'triangle', 0.045), 140);
  }
  hurt() { this.playTone(220, 120, 0.2, 'sine', 0.035); }
  gameOver() {
    this.playTone(330, 165, 0.5, 'sine', 0.045);
    setTimeout(() => this.playTone(220, 110, 0.6, 'sine', 0.045), 300);
  }
  uiClick() { this.playTone(500, 420, 0.05, 'sine', 0.02); }
  jump() { this.playTone(320, 520, 0.12, 'triangle', 0.03); }
  eventGood() {
    this.playTone(523, 784, 0.2, 'triangle', 0.045);
    setTimeout(() => this.playTone(784, 1046, 0.25, 'triangle', 0.04), 100);
  }
  eventBad() {
    this.playTone(220, 130, 0.3, 'sine', 0.04);
    setTimeout(() => this.playTone(160, 100, 0.3, 'sine', 0.04), 180);
  }

  startAmbient() {
    if (!this.ensureReady() || this.ambientOn) return;
    this.ambientOn = true;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = 55;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 200;
    osc.connect(lp);
    lp.connect(this.ambientGain);
    osc.start(now);
    this.ambientGain.gain.linearRampToValueAtTime(0.05, now + 2);
    this.ambientNodes.push(osc);

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = (Math.random() * 2 - 1) * 0.3;
      data[i] = last * 0.98 + white * 0.02;
      last = data[i];
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const nlp = ctx.createBiquadFilter();
    nlp.type = 'lowpass';
    nlp.frequency.value = 180;
    noise.connect(nlp);
    nlp.connect(this.ambientGain);
    noise.start(now);
    this.ambientNodes.push(noise);
  }

  stopAmbient() {
    if (!this.ctx || !this.ambientOn) return;
    this.ambientOn = false;
    const now = this.ctx.currentTime;
    this.ambientGain.gain.linearRampToValueAtTime(0, now + 1);
    for (const n of this.ambientNodes) {
      try { n.stop(now + 1.2); } catch {}
    }
    this.ambientNodes = [];
  }

  startMusic() {
    if (!this.ensureReady() || this.musicNodes.length) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const chords = [
      [220, 277.18, 329.63],
      [196, 246.94, 293.66],
      [196, 233.08, 293.66],
      [174.61, 220, 261.63]
    ];
    let t = now + 0.1;
    for (let ci = 0; ci < 8; ci++) {
      const chord = chords[ci % chords.length];
      for (const f of chord) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = f;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.03, t + 1.5);
        g.gain.linearRampToValueAtTime(0.0001, t + 3.5);
        osc.connect(g);
        g.connect(this.musicGain);
        osc.start(t);
        osc.stop(t + 3.8);
        this.musicNodes.push(osc);
      }
      t += 3.8;
    }
    this.musicGain.gain.linearRampToValueAtTime(0.4, now + 3);
  }

  stopMusic() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.musicGain.gain.linearRampToValueAtTime(0, now + 1);
    for (const n of this.musicNodes) {
      try { n.stop(now + 1.2); } catch {}
    }
    this.musicNodes = [];
  }
}

export const sfx = new SoundFX();
