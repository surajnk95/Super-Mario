// Mario Game - Procedural sound effects via Web Audio API
// No external audio files needed; all sounds are synthesized.

type SoundName =
  | 'jump'
  | 'coin'
  | 'stomp'
  | 'bump'
  | 'brick'
  | 'powerup'
  | 'powerup_appear'
  | 'pipe'
  | 'death'
  | 'oneup'
  | 'flag'
  | 'fireball'
  | 'kick'
  | 'pause'
  | 'gameover';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private musicTimer: number | null = null;
  private musicGain: GainNode | null = null;

  init() {
    if (this.ctx) return;
    try {
      const AC = (window.AudioContext || (window as any).webkitAudioContext) as typeof AudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.35;
      this.masterGain.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain) {
      this.masterGain.gain.value = m ? 0 : 0.35;
    }
  }

  isMuted() {
    return this.muted;
  }

  private now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  // Play a short tone with envelope
  private tone(freq: number, dur: number, type: OscillatorType = 'square', vol = 0.3, delay = 0, glideTo?: number) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t0 = this.now() + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (glideTo) {
      osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, vol = 0.3, delay = 0, filterFreq = 1000) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t0 = this.now() + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t0);
    src.stop(t0 + dur);
  }

  play(name: SoundName) {
    if (!this.ctx) this.init();
    if (!this.ctx) return;
    this.resume();
    switch (name) {
      case 'jump':
        this.tone(380, 0.12, 'square', 0.25, 0, 680);
        break;
      case 'coin':
        this.tone(988, 0.07, 'square', 0.22);
        this.tone(1319, 0.18, 'square', 0.22, 0.07);
        break;
      case 'stomp':
        this.tone(180, 0.08, 'square', 0.3, 0, 90);
        this.noise(0.08, 0.2, 0, 800);
        break;
      case 'bump':
        this.tone(160, 0.08, 'square', 0.25, 0, 110);
        break;
      case 'brick':
        this.noise(0.18, 0.3, 0, 2500);
        this.tone(220, 0.1, 'square', 0.2, 0, 110);
        break;
      case 'powerup':
        // ascending arpeggio
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.1, 'square', 0.22, i * 0.05));
        break;
      case 'powerup_appear':
        this.tone(523, 0.08, 'square', 0.2);
        this.tone(659, 0.08, 'square', 0.2, 0.08);
        this.tone(784, 0.12, 'square', 0.2, 0.16);
        break;
      case 'pipe':
        this.tone(440, 0.4, 'square', 0.25, 0, 110);
        break;
      case 'oneup':
        [659, 784, 1047, 880, 988, 1319].forEach((f, i) => this.tone(f, 0.1, 'square', 0.22, i * 0.08));
        break;
      case 'death':
        // descending sequence
        [523, 494, 440, 392, 349, 330, 294, 262].forEach((f, i) => this.tone(f, 0.15, 'triangle', 0.25, i * 0.1));
        break;
      case 'flag':
        [392, 523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, 0.12, 'square', 0.22, i * 0.1));
        break;
      case 'kick':
        this.tone(440, 0.05, 'square', 0.25, 0, 220);
        this.noise(0.1, 0.2, 0, 1500);
        break;
      case 'pause':
        this.tone(440, 0.06, 'square', 0.2);
        break;
      case 'gameover':
        [262, 196, 247, 165].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.25, i * 0.25));
        break;
    }
  }

  // Simple looped background music - cheerful overworld theme
  startMusic() {
    if (!this.ctx || this.musicTimer !== null) return;
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = 0.12;
    this.musicGain.connect(this.masterGain!);

    // Melody: simple loop (rough adaptation of a cheerful theme)
    const melody = [
      // [freq, duration]
      [659, 0.2], [659, 0.2], [0, 0.2], [659, 0.2],
      [0, 0.2], [523, 0.2], [659, 0.2], [0, 0.2],
      [784, 0.4], [0, 0.4],
      [392, 0.4], [0, 0.4],
      [523, 0.3], [0, 0.1], [392, 0.3], [0, 0.1],
      [330, 0.3], [0, 0.1], [440, 0.2], [494, 0.2],
      [466, 0.2], [440, 0.2], [392, 0.3], [659, 0.2],
      [784, 0.2], [880, 0.4], [698, 0.2], [784, 0.2],
      [659, 0.4], [523, 0.2], [587, 0.2], [494, 0.4],
      [0, 0.4],
    ] as [number, number][];

    let idx = 0;
    let nextTime = this.now() + 0.05;
    const scheduleAhead = () => {
      if (!this.ctx || !this.musicGain) return;
      while (nextTime < this.now() + 0.5) {
        const [freq, dur] = melody[idx];
        if (freq > 0) {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.value = freq;
          g.gain.setValueAtTime(0.0001, nextTime);
          g.gain.exponentialRampToValueAtTime(0.3, nextTime + 0.01);
          g.gain.exponentialRampToValueAtTime(0.0001, nextTime + dur * 0.95);
          osc.connect(g);
          g.connect(this.musicGain);
          osc.start(nextTime);
          osc.stop(nextTime + dur);
        }
        // bass
        const bassFreq = freq > 0 ? freq / 4 : 0;
        if (bassFreq > 0) {
          const osc2 = this.ctx.createOscillator();
          const g2 = this.ctx.createGain();
          osc2.type = 'triangle';
          osc2.frequency.value = bassFreq;
          g2.gain.setValueAtTime(0.0001, nextTime);
          g2.gain.exponentialRampToValueAtTime(0.4, nextTime + 0.01);
          g2.gain.exponentialRampToValueAtTime(0.0001, nextTime + dur * 0.9);
          osc2.connect(g2);
          g2.connect(this.musicGain);
          osc2.start(nextTime);
          osc2.stop(nextTime + dur);
        }
        nextTime += dur;
        idx = (idx + 1) % melody.length;
      }
    };
    scheduleAhead();
    this.musicTimer = window.setInterval(scheduleAhead, 200);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicGain) {
      try {
        this.musicGain.disconnect();
      } catch {}
      this.musicGain = null;
    }
  }
}

export const audio = new AudioManager();
