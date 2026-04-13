/**
 * Web Audio APIを使用してBGM/SEをプログラム生成 — B13: 場面別BGM
 */
export class AudioGenerator {
  private static audioCtx: AudioContext | null = null;

  static getContext(): AudioContext {
    if (!this.audioCtx) this.audioCtx = new AudioContext();
    return this.audioCtx;
  }

  static resume(): void {
    if (this.audioCtx && this.audioCtx.state === 'suspended') this.audioCtx.resume();
  }

  static playHitSound(): void {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.3);
    gain.gain.setValueAtTime(0.5, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.3);
  }

  static playHomerunSound(): void {
    const ctx = this.getContext();
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.connect(gain1); gain1.connect(ctx.destination);
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(1000, ctx.currentTime);
    osc1.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.5);
    gain1.gain.setValueAtTime(0.6, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
    osc1.start(ctx.currentTime); osc1.stop(ctx.currentTime + 0.5);
    // 歓声風
    const noise = ctx.createBufferSource();
    const bufferSize = ctx.sampleRate * 1;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.1 * (1 - i / bufferSize);
    noise.buffer = buffer;
    const noiseGain = ctx.createGain();
    noise.connect(noiseGain); noiseGain.connect(ctx.destination);
    noiseGain.gain.setValueAtTime(0, ctx.currentTime);
    noiseGain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.2);
    noiseGain.gain.linearRampToValueAtTime(0, ctx.currentTime + 1.5);
    noise.start(ctx.currentTime + 0.1); noise.stop(ctx.currentTime + 1.5);
  }

  static playSwingSound(): void {
    const ctx = this.getContext();
    const noise = ctx.createBufferSource();
    const bufferSize = ctx.sampleRate * 0.15;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize) * 0.3;
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass'; filter.frequency.value = 2000;
    noise.connect(filter);
    const gain = ctx.createGain();
    filter.connect(gain); gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    noise.start(ctx.currentTime); noise.stop(ctx.currentTime + 0.15);
  }

  static playPitchSound(): void {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.1);
  }

  static playSelectSound(): void {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(523, ctx.currentTime);
    osc.frequency.setValueAtTime(659, ctx.currentTime + 0.05);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.15);
  }

  static playCursorSound(): void {
    const ctx = this.getContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
    osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.05);
  }

  static playLevelUpSound(): void {
    const ctx = this.getContext();
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
      gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.1 + 0.3);
      osc.start(ctx.currentTime + i * 0.1); osc.stop(ctx.currentTime + i * 0.1 + 0.3);
    });
  }

  /** 才能取得音 (A12) */
  static playTalentAcquireSound(): void {
    const ctx = this.getContext();
    const notes = [392, 523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
      gain.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.15 + 0.4);
      osc.start(ctx.currentTime + i * 0.15); osc.stop(ctx.currentTime + i * 0.15 + 0.4);
    });
  }

  /** B13: タイトルBGM */
  static playTitleBGM(): () => void {
    const ctx = this.getContext();
    const melody = [
      { f: 523, d: 0.3 }, { f: 587, d: 0.3 }, { f: 659, d: 0.3 }, { f: 784, d: 0.6 },
      { f: 659, d: 0.3 }, { f: 523, d: 0.6 }, { f: 440, d: 0.3 }, { f: 523, d: 0.6 },
    ];
    let playing = true;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.1; masterGain.connect(ctx.destination);
    const playLoop = () => {
      if (!playing) return;
      let time = ctx.currentTime;
      melody.forEach(note => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.connect(noteGain); noteGain.connect(masterGain);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.f, time);
        noteGain.gain.setValueAtTime(0.3, time);
        noteGain.gain.exponentialRampToValueAtTime(0.01, time + note.d * 0.9);
        osc.start(time); osc.stop(time + note.d);
        time += note.d;
      });
      setTimeout(() => playLoop(), melody.reduce((s, n) => s + n.d * 1000, 0));
    };
    playLoop();
    return () => { playing = false; masterGain.gain.value = 0; };
  }

  /** B13: 練習BGM */
  static playPracticeBGM(): () => void {
    const ctx = this.getContext();
    const melody = [
      { f: 440, d: 0.25 }, { f: 523, d: 0.25 }, { f: 587, d: 0.25 }, { f: 659, d: 0.5 },
      { f: 587, d: 0.25 }, { f: 523, d: 0.25 }, { f: 440, d: 0.5 }, { f: 392, d: 0.25 },
      { f: 440, d: 0.25 }, { f: 523, d: 0.5 }, { f: 587, d: 0.25 }, { f: 523, d: 0.5 },
    ];
    let playing = true;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.06; masterGain.connect(ctx.destination);
    const playLoop = () => {
      if (!playing) return;
      let time = ctx.currentTime;
      melody.forEach(note => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.connect(noteGain); noteGain.connect(masterGain);
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note.f, time);
        noteGain.gain.setValueAtTime(0.25, time);
        noteGain.gain.exponentialRampToValueAtTime(0.01, time + note.d * 0.9);
        osc.start(time); osc.stop(time + note.d);
        time += note.d;
      });
      setTimeout(() => playLoop(), melody.reduce((s, n) => s + n.d * 1000, 0));
    };
    playLoop();
    return () => { playing = false; masterGain.gain.value = 0; };
  }

  /** B13: 試合BGM */
  static playMatchBGM(): () => void {
    const ctx = this.getContext();
    const melody = [
      { f: 659, d: 0.2 }, { f: 784, d: 0.2 }, { f: 880, d: 0.4 }, { f: 784, d: 0.2 },
      { f: 659, d: 0.2 }, { f: 587, d: 0.4 }, { f: 659, d: 0.2 }, { f: 784, d: 0.2 },
      { f: 880, d: 0.2 }, { f: 1047, d: 0.6 }, { f: 880, d: 0.2 }, { f: 784, d: 0.4 },
    ];
    let playing = true;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.08; masterGain.connect(ctx.destination);
    const playLoop = () => {
      if (!playing) return;
      let time = ctx.currentTime;
      melody.forEach(note => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.connect(noteGain); noteGain.connect(masterGain);
        osc.type = 'square';
        osc.frequency.setValueAtTime(note.f, time);
        noteGain.gain.setValueAtTime(0.2, time);
        noteGain.gain.exponentialRampToValueAtTime(0.01, time + note.d * 0.9);
        osc.start(time); osc.stop(time + note.d);
        time += note.d;
      });
      setTimeout(() => playLoop(), melody.reduce((s, n) => s + n.d * 1000, 0));
    };
    playLoop();
    return () => { playing = false; masterGain.gain.value = 0; };
  }

  /** B13: イベントBGM */
  static playEventBGM(): () => void {
    const ctx = this.getContext();
    const melody = [
      { f: 392, d: 0.4 }, { f: 440, d: 0.4 }, { f: 523, d: 0.8 },
      { f: 440, d: 0.4 }, { f: 392, d: 0.4 }, { f: 349, d: 0.8 },
    ];
    let playing = true;
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.06; masterGain.connect(ctx.destination);
    const playLoop = () => {
      if (!playing) return;
      let time = ctx.currentTime;
      melody.forEach(note => {
        const osc = ctx.createOscillator();
        const noteGain = ctx.createGain();
        osc.connect(noteGain); noteGain.connect(masterGain);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(note.f, time);
        noteGain.gain.setValueAtTime(0.2, time);
        noteGain.gain.exponentialRampToValueAtTime(0.01, time + note.d * 0.9);
        osc.start(time); osc.stop(time + note.d);
        time += note.d;
      });
      setTimeout(() => playLoop(), melody.reduce((s, n) => s + n.d * 1000, 0));
    };
    playLoop();
    return () => { playing = false; masterGain.gain.value = 0; };
  }
}
