// Som todo sintetizado com WebAudio: efeitos e uma trilha diferente para cada fase.
const N = { min: [0, 2, 3, 5, 7, 8, 10], maj: [0, 2, 4, 5, 7, 9, 11], phr: [0, 1, 4, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10] };

// bpm, tom (MIDI), escala, progressão (graus), timbre da melodia, estilo da batida
const SONGS = {
  menu:      [126, 45, 'min', [0, 5, 2, 6], 'square', 'house'],
  praia:     [112, 48, 'maj', [0, 4, 5, 3], 'triangle', 'reggae'],
  cidade:    [128, 45, 'min', [0, 5, 3, 6], 'sawtooth', 'house'],
  deserto:   [104, 45, 'phr', [0, 1, 0, 3], 'square', 'break'],
  gelo:      [118, 50, 'maj', [0, 3, 5, 4], 'sine', 'house'],
  cemiterio: [98, 41, 'min', [0, 5, 0, 4], 'triangle', 'break'],
  fabrica:   [134, 40, 'min', [0, 0, 5, 6], 'sawtooth', 'house'],
  vulcao:    [140, 40, 'phr', [0, 1, 3, 1], 'sawtooth', 'break'],
  orbita:    [110, 47, 'dor', [0, 3, 0, 4], 'sine', 'break'],
  ciber:     [142, 43, 'min', [0, 5, 2, 6], 'square', 'house'],
  castelo:   [150, 38, 'phr', [0, 1, 5, 4], 'sawtooth', 'break']
};
const hz = m => 440 * 2 ** ((m - 69) / 12);

class Audio {
  constructor() { this.sfxOn = true; this.musicOn = true; this.song = null; this.step = 0; }

  /** Navegadores só liberam som depois de um toque ou tecla. */
  unlock() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      this.ctx = new C();
      const comp = this.ctx.createDynamicsCompressor();
      comp.connect(this.ctx.destination);
      this.sfx = this.ctx.createGain(); this.sfx.gain.value = 0.5; this.sfx.connect(comp);
      this.mus = this.ctx.createGain(); this.mus.gain.value = this.musicOn ? 0.2 : 0; this.mus.connect(comp);
      const len = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, len, len);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.next = this.ctx.currentTime + 0.1;
      setInterval(() => this.schedule(), 60);
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  setHidden(h) { if (this.ctx) (h ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  setMusic(on) { this.musicOn = on; if (this.ctx) this.mus.gain.setTargetAtTime(on ? 0.2 : 0, this.ctx.currentTime, 0.05); }
  setSfx(on) { this.sfxOn = on; }
  play(name) { if (name !== this.song) { this.song = name; this.step = 0; } }

  tone(out, type, f0, f1, t, dur, vol, cutoff) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (cutoff) { const q = this.ctx.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cutoff; q.Q.value = 4; o.connect(q); q.connect(g); } else o.connect(g);
    g.connect(out);
    o.start(t); o.stop(t + dur + 0.02);
  }
  noise(out, t, dur, vol, type, freq) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), f = this.ctx.createBiquadFilter();
    s.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  schedule() {
    const c = this.ctx;
    if (!this.song || !this.musicOn || c.state !== 'running') { this.next = c.currentTime + 0.05; return; }
    if (this.next < c.currentTime) this.next = c.currentTime + 0.02;
    while (this.next < c.currentTime + 0.18) {
      const [bpm, root, scale, prog, lead, beat] = SONGS[this.song];
      this.playStep(this.next, 60 / bpm / 4, root, N[scale], prog, lead, beat);
      this.next += 60 / bpm / 4;
      this.step++;
    }
  }

  playStep(t, len, root, sc, prog, lead, beat) {
    const s = this.step % 16, bar = Math.floor(this.step / 16), deg = prog[bar % 4], m = this.mus;
    const note = (d, oct) => root + sc[((d % 7) + 7) % 7] + 12 * (Math.floor(d / 7) + oct);
    const kick = beat === 'house' ? s % 4 === 0 : beat === 'reggae' ? s === 0 || s === 8 || s === 11 : s === 0 || s === 6 || s === 10;
    if (kick) this.tone(m, 'sine', 150, 42, t, 0.2, 1);
    if (s === 4 || s === 12) this.noise(m, t, 0.14, 0.5, 'bandpass', 1900);
    if (s % 4 === 2 || (beat === 'break' && s % 2 === 0)) this.noise(m, t, 0.04, 0.24, 'highpass', 7500);
    if (beat === 'reggae' ? s % 8 === 0 || s % 8 === 3 || s % 8 === 6 : s % 2 === 0 && (beat !== 'house' || s % 4 !== 0)) this.tone(m, 'sawtooth', hz(note(deg, 0)), hz(note(deg, 0)), t, len * 1.8, 0.5, 620);
    if (beat === 'reggae' && s % 8 === 4) [0, 2, 4].forEach(k => this.tone(m, 'triangle', hz(note(deg + k, 2)), hz(note(deg + k, 2)), t, 0.12, 0.3));
    // arpejo e melodia que varia a cada 8 compassos
    const sect = Math.floor(bar / 4) % 4;
    if (sect > 0 && s % 2 === 0) { const a = note(deg + [0, 2, 4, 7, 4, 2, 4, 9][(s / 2 + bar) % 8], 2); this.tone(m, lead, hz(a), hz(a), t, len * 1.6, 0.17, 2600); }
    if (sect >= 2) {
      const mel = [[0, 4], [3, 5], [6, 7], [10, 4], [12, 2]], alt = [[0, 7], [4, 6], [6, 4], [8, 5], [14, 4]];
      for (const [at, d] of bar % 2 ? alt : mel) if (at === s) { const a = note(deg + d, 3); this.tone(m, lead, hz(a), hz(a), t, len * 3, 0.16, 3200); }
    }
    if (s === 0) [0, 2, 4].forEach(k => this.tone(m, 'triangle', hz(note(deg + k, 1)), hz(note(deg + k, 1)), t, len * 14, 0.12));
  }

  fx(name, v = 0) {
    if (!this.sfxOn || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime, o = this.sfx;
    const seq = (type, notes, gap, dur, vol) => notes.forEach((n, i) => this.tone(o, type, hz(n), hz(n), t + i * gap, dur, vol));
    switch (name) {
      case 'hit': this.tone(o, 'square', 300 + Math.min(v, 24) * 26, 180, t, 0.09, 0.4, 2400); this.noise(o, t, 0.03, 0.3, 'highpass', 3000); break;
      case 'rival': this.tone(o, 'square', 210, 140, t, 0.09, 0.3, 1800); break;
      case 'perfect': seq('square', [76, 83], 0.05, 0.14, 0.25); this.tone(o, 'sine', 900, 1500, t, 0.18, 0.3); break;
      case 'wall': this.tone(o, 'triangle', 190, 110, t, 0.07, 0.35); break;
      case 'bump': this.tone(o, 'square', 520, 1100, t, 0.1, 0.22); break;
      case 'metal': this.tone(o, 'square', 840, 620, t, 0.12, 0.14); this.tone(o, 'triangle', 1330, 1000, t, 0.16, 0.2); break;
      case 'break': this.noise(o, t, 0.28, 0.7, 'lowpass', 1400); this.tone(o, 'square', 180, 60, t, 0.2, 0.3); break;
      case 'pickup': seq('square', [72, 76, 79, 84], 0.045, 0.1, 0.2); break;
      case 'bad': seq('sawtooth', [58, 54, 50], 0.08, 0.14, 0.18); break;
      case 'coin': seq('square', [83, 88], 0.07, 0.2, 0.2); break;
      case 'super': this.tone(o, 'sawtooth', 120, 1400, t, 0.35, 0.35, 3000); this.noise(o, t, 0.5, 0.6, 'bandpass', 900); break;
      case 'ready': seq('square', [67, 71, 74, 79], 0.06, 0.18, 0.18); break;
      case 'goal': seq('square', [72, 76, 79, 84, 88], 0.08, 0.26, 0.24); this.noise(o, t, 0.6, 0.35, 'bandpass', 1200); break;
      case 'lose': this.tone(o, 'sawtooth', 320, 70, t, 0.55, 0.32, 1300); break;
      case 'portal': this.tone(o, 'sine', 300, 1800, t, 0.16, 0.35); this.tone(o, 'sine', 1800, 400, t + 0.1, 0.18, 0.3); break;
      case 'shot': this.tone(o, 'sawtooth', 1500, 260, t, 0.13, 0.16); break;
      case 'zap': this.noise(o, t, 0.25, 0.4, 'highpass', 2500); this.tone(o, 'square', 90, 60, t, 0.25, 0.3); break;
      case 'shield': this.tone(o, 'sine', 500, 1200, t, 0.35, 0.4); this.tone(o, 'triangle', 750, 1800, t, 0.3, 0.25); break;
      case 'geyser': this.noise(o, t, 0.7, 0.28, 'lowpass', 700); break;
      case 'click': this.tone(o, 'square', 620, 880, t, 0.06, 0.2); break;
      case 'deny': this.tone(o, 'square', 170, 130, t, 0.16, 0.25); break;
      case 'count': this.tone(o, 'square', 440, 440, t, 0.1, 0.2); break;
      case 'go': this.tone(o, 'square', 880, 880, t, 0.25, 0.22); break;
      case 'star': seq('triangle', [79 + v * 3, 86 + v * 3, 91 + v * 3], 0.06, 0.3, 0.4); break;
      case 'win': seq('square', [67, 72, 76, 79, 76, 79, 84], 0.12, 0.3, 0.22); break;
      case 'over': seq('triangle', [67, 64, 60, 55], 0.18, 0.4, 0.4); break;
    }
  }
}
export const audio = new Audio();
