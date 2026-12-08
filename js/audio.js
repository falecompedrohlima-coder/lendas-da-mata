/* ============================================================
   AUDIO — sons sintetizados (WebAudio) + dublagem via TTS pt-BR
   ============================================================ */
const AudioSys = {
  ctx: null,
  master: null,
  noiseBuf: null,
  drone: null,
  muted: false,
  tts: false,

  init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch (e) {}
  },

  resume() {
    this.init();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  ok() { return this.ctx && !this.muted; },

  tone(freq, dur, type = 'square', vol = 0.2, slideTo = null, delay = 0) {
    if (!this.ok()) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.03);
  },

  getNoise() {
    if (this.noiseBuf) return this.noiseBuf;
    const len = Math.floor(this.ctx.sampleRate * 0.6);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    return buf;
  },

  noise(dur = 0.2, vol = 0.2, freq = 1200, q = 1, delay = 0) {
    if (!this.ok()) return;
    const t0 = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.getNoise();
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  },

  shoot(shotgun = false) {
    if (shotgun) {
      this.noise(0.16, 0.28, 1100, 0.7);
      this.tone(180, 0.14, 'sawtooth', 0.18, 60);
    } else {
      this.noise(0.08, 0.22, 2400, 1.2);
      this.tone(720, 0.06, 'square', 0.12, 160);
    }
  },
  empty() { this.tone(300, 0.05, 'square', 0.08, 220); },
  knife() { this.noise(0.12, 0.16, 3200, 2); this.tone(900, 0.07, 'triangle', 0.07, 300); },
  throwGrenade() { this.noise(0.18, 0.1, 900, 1.5); this.tone(260, 0.18, 'triangle', 0.08, 620); },
  explosion() {
    this.noise(0.6, 0.5, 220, 0.5);
    this.tone(90, 0.5, 'sawtooth', 0.35, 28);
    this.tone(52, 0.7, 'sine', 0.3, 24);
  },
  jump() { this.tone(330, 0.1, 'square', 0.09, 560); },
  land() { this.noise(0.08, 0.055, 340, 0.8); this.tone(90, 0.09, 'sine', 0.05, 50); },
  doubleJump() { this.tone(520, 0.12, 'triangle', 0.1, 880); },
  hurt() { this.tone(180, 0.22, 'sawtooth', 0.24, 60); this.noise(0.16, 0.2, 500, 0.8); },
  enemyHit() { this.noise(0.06, 0.14, 1600, 1.6); this.tone(240, 0.05, 'square', 0.08, 120); },
  enemyDie() { this.tone(300, 0.28, 'sawtooth', 0.15, 50); this.noise(0.24, 0.16, 700, 0.8); },
  pickup() { this.tone(660, 0.08, 'square', 0.1); this.tone(990, 0.12, 'square', 0.1, null, 0.07); },
  coin() { this.tone(1040, 0.06, 'square', 0.09); this.tone(1480, 0.09, 'square', 0.07, null, 0.05); },
  star() {
    [880, 1108, 1318, 1760].forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.11, null, i * 0.08));
  },
  unlock() {
    [440, 554, 659, 880, 1108].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.12, null, i * 0.11));
  },
  bossDie() {
    this.noise(1.4, 0.4, 300, 0.5);
    this.tone(140, 1.4, 'sawtooth', 0.25, 30);
    this.tone(70, 1.6, 'sine', 0.3, 22);
  },
  bossHit() { this.noise(0.08, 0.12, 900, 1.4); this.tone(160, 0.08, 'square', 0.1, 80); },
  roar() {
    this.tone(70, 1.1, 'sawtooth', 0.24, 40);
    this.tone(105, 0.9, 'square', 0.1, 50, 0.1);
    this.noise(1.0, 0.18, 250, 0.6);
  },
  cast() { this.tone(420, 0.3, 'sine', 0.1, 900); this.tone(210, 0.4, 'triangle', 0.08, 500); },
  burst() { this.tone(240, 0.28, 'sawtooth', 0.12, 700); this.noise(0.22, 0.12, 1800, 1); },
  dash() { this.noise(0.35, 0.18, 700, 0.6); },
  blink() { this.tone(900, 0.16, 'sine', 0.09, 200); this.tone(300, 0.2, 'triangle', 0.08, 1200, 0.1); },
  quake() { this.tone(48, 0.5, 'sine', 0.28, 30); this.noise(0.4, 0.12, 180, 0.6); },
  spit() { this.tone(340, 0.1, 'sawtooth', 0.08, 200); },
  wave() { this.noise(0.4, 0.16, 400, 0.7); this.tone(120, 0.3, 'sawtooth', 0.1, 60); },
  die() {
    this.tone(220, 1.2, 'sawtooth', 0.25, 35);
    this.noise(1.2, 0.25, 300, 0.6);
  },
  uiMove() { this.tone(520, 0.05, 'square', 0.06, 620); },
  uiSelect() { this.tone(660, 0.09, 'square', 0.08); this.tone(990, 0.14, 'square', 0.07, null, 0.06); },
  typeBlip() { this.tone(1200 + Math.random() * 300, 0.02, 'square', 0.025); },
  switchChar() { this.tone(500, 0.09, 'triangle', 0.09, 800); this.tone(800, 0.09, 'triangle', 0.07, 500, 0.09); },
  clear() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.45, 'triangle', 0.12, null, i * 0.13));
  },

  /* drone ambiente por tema */
  droneStart(theme) {
    if (!this.ok()) return;
    this.droneStop();
    const base = ({ forest: 52, cave: 41, witch: 60, infernal: 36, gold: 46 })[theme] || 50;
    const g = this.ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.05, this.ctx.currentTime + 2.2);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 260;
    const o1 = this.ctx.createOscillator(); o1.type = 'sawtooth'; o1.frequency.value = base;
    const o2 = this.ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = base * 1.5 + 0.4;
    o1.connect(f); o2.connect(f); f.connect(g); g.connect(this.master);
    o1.start(); o2.start();
    this.drone = { g, o1, o2 };
  },
  droneStop() {
    if (!this.drone) return;
    const d = this.drone; this.drone = null;
    try {
      const t = this.ctx.currentTime;
      d.g.gain.cancelScheduledValues(t);
      d.g.gain.setValueAtTime(d.g.gain.value, t);
      d.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      d.o1.stop(t + 0.6); d.o2.stop(t + 0.6);
    } catch (e) {}
  },

  say(text, speaker) {
    if (!this.tts || this.muted || !('speechSynthesis' in window) || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pt-BR';
      u.rate = 0.96;
      const low = { corposeco: 0.55, criatura: 0.6, velho: 0.45, maedouro: 0.7, arvore: 0.5 }[speaker];
      u.pitch = low || (speaker === 'narrator' ? 0.8 : 0.92);
      u.volume = 0.8;
      const voices = window.speechSynthesis.getVoices();
      const v = voices.find(v => (v.lang || '').toLowerCase().startsWith('pt'));
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  },
  stopSpeech() {
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }
};
