/**
 * Lightweight procedural WebAudio SFX (zero external audio files needed).
 */
class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  playTone(freq, endFreq, duration, type = 'square', volume = 0.06) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  shootMG() { this.playTone(520, 180, 0.06, 'square', 0.03); }
  shootCannon() { this.playTone(150, 40, 0.18, 'sawtooth', 0.07); }
  shootFrost() { this.playTone(760, 420, 0.1, 'sine', 0.04); }
  shootLaser() { this.playTone(980, 320, 0.09, 'sawtooth', 0.04); }
  build() { this.playTone(280, 420, 0.08, 'triangle', 0.05); }
}

export const sfx = new SoundFX();
