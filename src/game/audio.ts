// Lightweight Web Audio API synthesizer for charming retro-RPG & wooden chess SFX

class SoundManager {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playStep() {
    this.playTone(135, 0.045, 'triangle', 0.03, 0, 95);
  }

  playDialogueBlip() {
    this.playTone(520 + Math.random() * 90, 0.035, 'square', 0.025);
  }

  playDoor() {
    this.playTone(260, 0.08, 'triangle', 0.07, 0, 340);
    this.playTone(390, 0.1, 'triangle', 0.06, 0.07, 460);
  }

  playChessMove() {
    this.playTone(210, 0.055, 'triangle', 0.11, 0, 120);
  }

  playChessCapture() {
    this.playTone(180, 0.07, 'sawtooth', 0.09, 0, 80);
    this.playTone(310, 0.06, 'triangle', 0.07, 0.03, 150);
  }

  playCheck() {
    this.playTone(660, 0.09, 'triangle', 0.09, 0);
    this.playTone(880, 0.14, 'triangle', 0.09, 0.08);
  }

  playBlunderWarning() {
    this.playTone(320, 0.11, 'sawtooth', 0.08, 0, 260);
    this.playTone(240, 0.18, 'sawtooth', 0.08, 0.12, 190);
  }

  playPickup() {
    this.playTone(523.25, 0.08, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.08, 'triangle', 0.08, 0.07);
    this.playTone(783.99, 0.16, 'triangle', 0.09, 0.14);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, i === 3 ? 0.34 : 0.11, 'triangle', 0.09, i * 0.1);
    });
  }

  playLoss() {
    const notes = [392, 349.23, 311.13, 261.63];
    notes.forEach((n, i) => {
      this.playTone(n, i === 3 ? 0.3 : 0.12, 'triangle', 0.07, i * 0.11);
    });
  }
}

export const sound = new SoundManager();
