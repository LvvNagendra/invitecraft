/**
 * Soft background music.
 * - 'melody': a royalty-free, procedurally generated veena-style melody over a tanpura drone (Web Audio, no files).
 * - 'custom': plays a user supplied mp3 URL.
 * Browsers only allow audio after a user gesture, so start() must be called from a tap.
 */
export class MusicPlayer {
  private ctx?: AudioContext;
  private master?: GainNode;
  private timer?: number;
  private nextTime = 0;
  private step = 0;
  private audio?: HTMLAudioElement;
  private droneNodes: OscillatorNode[] = [];
  playing = false;

  constructor(private mode: 'melody' | 'love' | 'piano' | 'festive' | 'birthday' | 'lullaby' | 'custom' | 'none', private url?: string) {}

  start() {
    if (this.mode === 'none' || this.playing) return;
    this.playing = true;
    if (this.mode === 'custom' && this.url) {
      if (!this.audio) {
        this.audio = new Audio(this.url);
        this.audio.loop = true;
        this.audio.volume = 0;
      }
      this.audio.play().catch(() => (this.playing = false));
      this.fadeAudio(0.55);
      return;
    }
    this.startSynth();
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    if (this.audio) {
      this.fadeAudio(0, () => this.audio?.pause());
      return;
    }
    if (this.ctx && this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setTargetAtTime(0, t, 0.3);
    }
    window.clearInterval(this.timer);
    setTimeout(() => {
      this.droneNodes.forEach((o) => { try { o.stop(); } catch { /* noop */ } });
      this.droneNodes = [];
    }, 1500);
  }

  toggle() {
    this.playing ? this.stop() : this.start();
    return this.playing;
  }

  dispose() {
    this.stop();
    setTimeout(() => this.ctx?.close().catch(() => {}), 1600);
  }

  private fadeId = 0;
  private fadeAudio(target: number, done?: () => void) {
    const a = this.audio!;
    const startV = a.volume;
    const t0 = performance.now();
    const id = ++this.fadeId; // a newer fade cancels this one (quick off → on taps)
    const tick = () => {
      if (id !== this.fadeId) return;
      const k = Math.min(1, (performance.now() - t0) / 1200);
      a.volume = startV + (target - startV) * k;
      if (k < 1) requestAnimationFrame(tick);
      else done?.();
    };
    tick();
  }

  private startSynth() {
    const AC = window.AudioContext || (window as any).webkitAudioContext;
    if (!this.ctx) this.ctx = new AC();
    const ctx = this.ctx!;
    ctx.resume();
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.gain.setTargetAtTime(0.32, ctx.currentTime, 1.2);

    // simple echo "reverb"
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.38;
    const fb = ctx.createGain();
    fb.gain.value = 0.32;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2400;
    delay.connect(fb).connect(lp).connect(delay);
    this.master.connect(ctx.destination);
    delay.connect(this.master);
    (this as any).fx = delay;

    // tanpura drone: Sa - Pa - Sa
    const base = 146.83; // D3
    // (no tanpura under the birthday music box)
    (this.mode === 'birthday' ? [] : [base / 2, base * 0.75, base]).forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f;
      const g = ctx.createGain();
      g.gain.value = 0.05 - i * 0.01;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.18 + i * 0.07;
      const lg = ctx.createGain();
      lg.gain.value = 0.02;
      lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(this.master!);
      o.start();
      lfo.start();
      this.droneNodes.push(o, lfo);
    });

    this.nextTime = ctx.currentTime + 0.3;
    this.step = 0;
    this.timer = window.setInterval(() => this.schedule(), 100);
  }

  // Mohanam (major pentatonic) phrases, in scale degrees
  private phrases = [
    [0, 1, 2, 4, 3, 2, 1, -1],
    [2, 3, 4, 5, 4, 3, 2, -1],
    [4, 5, 7, 5, 4, 3, 2, 1],
    [2, 1, 0, -1, 1, 2, 0, -1],
    [3, 4, 5, 4, 3, 2, 3, -1],
    [5, 4, 3, 2, 1, 2, 0, -1],
  ];
  private scale = [0, 2, 4, 7, 9, 12, 14, 16];

  private schedule() {
    if (this.mode === 'love') return this.scheduleLove();
    if (this.mode === 'piano') return this.schedulePiano();
    if (this.mode === 'festive') return this.scheduleFestive();
    if (this.mode === 'birthday') return this.scheduleTune(this.birthdayTune, 0.46, 293.66, 0.17);
    if (this.mode === 'lullaby') return this.scheduleTune(this.lullabyTune, 0.62, 293.66, 0.14);
    const ctx = this.ctx!;
    const beat = 0.42;
    while (this.nextTime < ctx.currentTime + 0.6) {
      const phrase = this.phrases[Math.floor(this.step / 8) % this.phrases.length];
      const deg = phrase[this.step % 8];
      if (deg >= 0) this.pluck(293.66 * Math.pow(2, this.scale[deg] / 12), this.nextTime, this.step % 8 === 0 ? 0.22 : 0.15);
      // gentle bell every bar
      if (this.step % 16 === 0) this.pluck(587.33 * 2, this.nextTime, 0.03, 3.5);
      this.nextTime += this.step % 8 === 7 ? beat * 2 : beat;
      this.step++;
    }
  }

  private pluck(freq: number, t: number, vol: number, decay = 1.6) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o.type = 'triangle';
    o2.type = 'sine';
    o.frequency.value = freq;
    o2.frequency.value = freq * 2.005;
    // little slide (gamaka) into the note
    o.frequency.setValueAtTime(freq * 0.985, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.07);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    const g2 = ctx.createGain();
    g2.gain.value = 0.25;
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.master!);
    g.connect((this as any).fx);
    o.start(t);
    o2.start(t);
    o.stop(t + decay + 0.1);
    o2.stop(t + decay + 0.1);
  }

  /* ---------- "Love theme": slow romantic flute melody over soft string chords (original) ---------- */
  private loveMelody: [number, number][] = [
    [4, 1], [5, 1], [6, 2], [5, 1], [4, 1], [2, 2],
    [2, 1], [4, 1], [5, 1.5], [4, 0.5], [2, 1], [1, 1], [0, 2],
    [7, 1], [6, 1], [5, 1], [4, 1], [5, 2], [4, 1], [2, 1],
    [1, 1], [2, 1], [4, 1.5], [2, 0.5], [1, 1], [0, 3], [-1, 1],
  ];
  private loveScale = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
  private loveChords = [[0, 4, 7], [5, 9, 12], [9, 12, 16], [7, 11, 14]]; // D, G, Bm, A
  private beatPos = 0;

  private scheduleLove() {
    const ctx = this.ctx!;
    const beat = 0.62;
    while (this.nextTime < ctx.currentTime + 0.8) {
      const [deg, len] = this.loveMelody[this.step % this.loveMelody.length];
      if (deg >= 0) this.flute(293.66 * Math.pow(2, this.loveScale[deg] / 12), this.nextTime, len * beat);
      // a soft string chord every 4 beats
      const bar = Math.floor(this.beatPos / 4);
      if (Math.floor((this.beatPos + len) / 4) !== bar || this.beatPos === 0) {
        const chord = this.loveChords[(bar + (this.beatPos === 0 ? 0 : 1)) % this.loveChords.length];
        chord.forEach((n) => this.pad(146.83 * Math.pow(2, n / 12), this.nextTime, beat * 4.2));
      }
      this.beatPos += len;
      this.nextTime += len * beat;
      this.step++;
    }
  }

  private flute(freq: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 0.99, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.12); // soft glide into the note
    const vib = ctx.createOscillator();
    vib.frequency.value = 5.2;
    const vibGain = ctx.createGain();
    vibGain.gain.setValueAtTime(0, t);
    vibGain.gain.linearRampToValueAtTime(freq * 0.006, t + Math.min(0.4, dur * 0.6));
    vib.connect(vibGain).connect(o.frequency);
    const breath = ctx.createOscillator();
    breath.type = 'triangle';
    breath.frequency.value = freq * 2;
    const bg = ctx.createGain();
    bg.gain.value = 0.08;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.09);
    g.gain.setValueAtTime(0.14, t + Math.max(0.1, dur - 0.15));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);
    o.connect(g);
    breath.connect(bg).connect(g);
    g.connect(this.master!);
    g.connect((this as any).fx);
    [o, vib, breath].forEach((x) => { x.start(t); x.stop(t + dur + 0.45); });
  }

  private pad(freq: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = freq;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.018, t + 0.8);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(lp).connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + dur + 0.1);
  }

  /* ---------- "Piano Romance": soft arpeggios over I–vi–IV–V with a gentle top melody ---------- */
  private pianoChords = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]; // D, Bm, G, A
  private pianoTop = [16, 14, 12, 14, 16, 19, 16, 14, 12, 11, 12, 14, 11, 9, 7, 9];

  private schedulePiano() {
    const ctx = this.ctx!;
    const beat = 0.48;
    while (this.nextTime < ctx.currentTime + 0.8) {
      const bar = Math.floor(this.step / 8);
      const chord = this.pianoChords[bar % this.pianoChords.length];
      const i = this.step % 8;
      const arp = [chord[0], chord[1], chord[2], chord[1] + 12, chord[2], chord[1], chord[0] + 12, chord[2]][i];
      this.piano(146.83 * Math.pow(2, arp / 12), this.nextTime, 0.07);
      if (i % 4 === 0) this.piano(293.66 * Math.pow(2, this.pianoTop[(this.step / 4) % this.pianoTop.length] / 12), this.nextTime, 0.12, 3.2);
      if (i === 0) this.piano(73.42 * Math.pow(2, chord[0] / 12), this.nextTime, 0.09, 3.5);
      this.nextTime += beat / 2;
      this.step++;
    }
  }

  private piano(freq: number, t: number, vol: number, decay = 2.2) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o.type = 'triangle';
    o2.type = 'sine';
    o.frequency.value = freq;
    o2.frequency.value = freq * 2;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3200, t);
    lp.frequency.exponentialRampToValueAtTime(700, t + decay);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    const g2 = ctx.createGain();
    g2.gain.value = 0.18;
    o.connect(lp);
    o2.connect(g2).connect(lp);
    lp.connect(g);
    g.connect(this.master!);
    g.connect((this as any).fx);
    o.start(t); o2.start(t);
    o.stop(t + decay + 0.1); o2.stop(t + decay + 0.1);
  }

  /* ---------- "Shehnai Celebration": festive reed melody with a light dholak beat ---------- */
  private festivePhrases = [
    [4, 5, 7, 5, 4, 3, 2, 3, 4, 4, 2, 1, 0, 1, 2, -1],
    [2, 3, 4, 5, 7, 5, 4, 3, 2, 3, 2, 1, 0, 0, 1, -1],
  ];

  private scheduleFestive() {
    const ctx = this.ctx!;
    const beat = 0.3;
    while (this.nextTime < ctx.currentTime + 0.6) {
      const phrase = this.festivePhrases[Math.floor(this.step / 16) % this.festivePhrases.length];
      const deg = phrase[this.step % 16];
      if (deg >= 0) this.reed(293.66 * Math.pow(2, this.scale[deg] / 12), this.nextTime, beat * 0.95);
      // dholak: low "dha" on 1 and 3, light "na" on the off-beats
      if (this.step % 4 === 0) this.drum(this.nextTime, 90, 0.35);
      else if (this.step % 2 === 0) this.drum(this.nextTime, 160, 0.18);
      this.nextTime += beat;
      this.step++;
    }
  }

  private reed(freq: number, t: number, dur: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq * 0.97, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.05);
    const vib = ctx.createOscillator();
    vib.frequency.value = 6;
    const vg = ctx.createGain();
    vg.gain.value = freq * 0.008;
    vib.connect(vg).connect(o.frequency);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1400;
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.04);
    g.gain.setValueAtTime(0.1, t + dur * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    o.connect(bp).connect(g);
    g.connect(this.master!);
    g.connect((this as any).fx);
    [o, vib].forEach((x) => { x.start(t); x.stop(t + dur + 0.12); });
  }

  private drum(t: number, freq: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq * 1.8, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(this.master!);
    o.start(t);
    o.stop(t + 0.3);
  }

  /* ---------- music-box tunes: [semitone from the tonic (-99 = rest), beats, bass root or null] ---------- */
  // "Happy Birthday to You" — traditional melody, public domain
  private birthdayTune: [number, number, number | null][] = [
    [-5, 0.75, null], [-5, 0.25, null], [-3, 1, 0], [-5, 1, null], [0, 1, null], [-1, 2, -5], [-99, 1, null],
    [-5, 0.75, null], [-5, 0.25, null], [-3, 1, -5], [-5, 1, null], [2, 1, null], [0, 2, 0], [-99, 1, null],
    [-5, 0.75, null], [-5, 0.25, null], [7, 1, 0], [4, 1, null], [0, 1, null], [-1, 1, 5], [-3, 2, null], [-99, 1, null],
    [5, 0.75, null], [5, 0.25, null], [4, 1, 0], [0, 1, null], [2, 1, -5], [0, 2, 0], [-99, 2, null],
  ];
  // an original gentle lullaby for naming ceremonies and seemantham
  private lullabyTune: [number, number, number | null][] = [
    [4, 1, 0], [7, 1, null], [9, 2, null], [7, 1, 9], [4, 1, null], [2, 2, null],
    [0, 1, 5], [2, 1, null], [4, 1.5, null], [2, 0.5, null], [0, 3, 7], [-99, 1, null],
    [9, 1, 0], [12, 1, null], [11, 2, null], [9, 1, 9], [7, 1, null], [4, 2, null],
    [2, 1, 5], [4, 1, null], [7, 1.5, null], [4, 0.5, 7], [0, 3, 0], [-99, 1, null],
  ];

  private scheduleTune(tune: [number, number, number | null][], beat: number, c4: number, vol: number) {
    const ctx = this.ctx!;
    while (this.nextTime < ctx.currentTime + 0.8) {
      const [semi, len, bass] = tune[this.step % tune.length];
      if (semi > -99) this.musicBox(c4 * Math.pow(2, semi / 12), this.nextTime, vol);
      if (bass !== null) this.piano((c4 / 2) * Math.pow(2, bass / 12), this.nextTime, 0.06, 2.6);
      this.nextTime += len * beat;
      this.step++;
    }
  }

  private musicBox(freq: number, t: number, vol: number) {
    const ctx = this.ctx!;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o.type = 'sine';
    o2.type = 'sine';
    o.frequency.value = freq * 2; // music boxes sing an octave up
    o2.frequency.value = freq * 8.01; // bright "tine" partial
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.12, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g);
    o2.connect(g2).connect(g);
    g.connect(this.master!);
    g.connect((this as any).fx);
    o.start(t); o2.start(t);
    o.stop(t + 2); o2.stop(t + 2);
  }
}
