/* ---------- D-U&I-LIS audio engine ----------
   Stems from kendrick lamar's «u» (275 s) and «i» (233 s), looped in sync within
   each song; every active stem is a voice, so the mix is fully polyphonic.
   All transitions use eased gain ramps.

   ONE buffer engine on every device — the most compatible path there is:
   - the iPhone silent switch mutes WebAudio unless the page asks for a
     "playback" audio session (see unlockIOS);
   - no media-element stutter (that was the "distorted" on some devices);
   - sample-accurate shared loop grid: the drums never drift from the bass.
   Phone-class devices (LIGHT) decode stems to mono 32 kHz (~1/3 of the memory)
   strictly one file at a time; desktops keep full fidelity and decode three
   files at a time after a compressed prefetch at page load. */
const STEM_FILES = {
  'u-bass': 'assets/audio/u-bass.m4a', 'u-vox': 'assets/audio/u-vox.m4a',
  'u-gtr': 'assets/audio/u-gtr.m4a', 'u-other': 'assets/audio/u-other.m4a',
  'u-winds': 'assets/audio/u-winds.m4a', 'u-keys': 'assets/audio/u-keys.m4a',
  'u-perc': 'assets/audio/u-perc.m4a', 'u-piano': 'assets/audio/u-piano.m4a',
  'u-drums': 'assets/audio/u-drums.m4a',
  'i-bass': 'assets/audio/i-bass.m4a', 'i-vox': 'assets/audio/i-vox.m4a',
  'i-gtr': 'assets/audio/i-gtr.m4a', 'i-other': 'assets/audio/i-other.m4a',
  'i-winds': 'assets/audio/i-winds.m4a', 'i-keys': 'assets/audio/i-keys.m4a',
  'i-perc': 'assets/audio/i-perc.m4a', 'i-drums': 'assets/audio/i-drums.m4a'
};
/* phone-class devices: coarse pointer AND no hover (touch laptops with a mouse
   keep the full desktop engine) */
const LIGHT = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse) and (hover: none)').matches;

/* curated mix trim per layer: how loud each instrument sits in a good mix.
   applied inside voice() so every caller (user, autopilot, song switch)
   gets the balanced level automatically */
const TRIM = {
  drums: 1, bass: 1, perc: .8, keys: .88, piano: .9,
  gtr: .88, winds: .82, vox: 1, other: .75
};

window.Synth = {
  ctx: null, master: null, filter: null, delayMix: null,
  stems: {},                       // key -> { gain, duck, pump, src, buf, ready }
  loading: {},

  armed: false, held: false, want: {},

  /* iOS: play even with the ring/silent switch off */
  unlockIOS() {
    if (navigator.audioSession) { navigator.audioSession.type = 'playback'; return; }
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (!ios) return;
    if (!this.mute) {   // older iOS: a looping silent <audio> switches the session
      const n = 4000, v = new DataView(new ArrayBuffer(44 + n * 2));
      const str = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
      str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt ');
      v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
      str(36, 'data'); v.setUint32(40, n * 2, true);
      this.mute = new Audio(URL.createObjectURL(new Blob([v], { type: 'audio/wav' })));
      this.mute.loop = true;
    }
    if (this.mute.paused) this.mute.play().catch(() => {});
  },

  pause(on) {
    this.held = on;
    if (!this.ctx) return;
    if (on) { this.ctx.suspend(); this.mute && this.mute.pause(); }
    else { this.ctx.resume(); this.unlockIOS(); }
  },

  /* the graph is BUILT during the loading screen (no gesture needed to create
     a suspended context) — so «Начать» only resumes it, never blocks on it */
  graph() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = this.ctx = new AC();
      /* stem gains -> master filter -> master gain -> glue compressor ->
         air shelf -> makeup -> safety LIMITER -> out;
         a delay line on a side-chain feeds the filter input (echo segment) */
      this.filter = ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 20000;
      this.master = ctx.createGain();
      this.master.gain.value = .95;
      const delay = ctx.createDelay(1), fb = ctx.createGain(), mix = ctx.createGain();
      delay.delayTime.value = .375;
      fb.gain.value = .32;
      mix.gain.value = 0;
      this.delayMix = mix;
      /* the glue with punch: a gentler compressor (slow attack lets the transients
         through), then an air shelf for brightness and makeup gain — the mix stays
         controlled but never sounds muffled, and the accents cut through */
      this.comp = ctx.createDynamicsCompressor();
      this.comp.threshold.value = -12;
      this.comp.knee.value = 18;
      this.comp.ratio.value = 3;
      this.comp.attack.value = .02;
      this.comp.release.value = .25;
      const air = ctx.createBiquadFilter();
      air.type = 'highshelf';
      air.frequency.value = 8500;
      air.gain.value = 2.5;
      const make = ctx.createGain();
      make.gain.value = 1.3;
      /* the safety limiter: whatever the mix does, the output never clips —
         kills digital distortion on small speakers and hot headphones */
      const lim = ctx.createDynamicsCompressor();
      lim.threshold.value = -1.5;
      lim.knee.value = 0;
      lim.ratio.value = 20;
      lim.attack.value = .003;
      lim.release.value = .1;
      this.filter.connect(this.master).connect(this.comp);
      this.comp.connect(air).connect(make).connect(lim).connect(ctx.destination);
      this.master.connect(delay);
      delay.connect(fb).connect(delay);
      delay.connect(mix).connect(this.filter);
    return ctx;
  },

  audio() {
    if (!this.armed || this.held) return this.ctx;   // nothing before «Начать», nothing wakes a pause
    this.unlockIOS();
    const fresh = !this.ctx;   // the graph is normally born in prepare(); this is the fallback
    if (!this.graph()) return null;
    if (fresh) {
      /* decode everything; phones strictly one file at a time (no CPU burst,
         no crackle), desktops three at a time (files are already prefetched) */
      const first = ['u-piano', 'u-keys'];   // the intro layers decode first
      const ks = first.concat(Object.keys(STEM_FILES).filter(k => !first.includes(k)));
      let i = 0;
      const next = () => { if (i < ks.length) this.load(ks[i++]).finally(next); };
      if (LIGHT) next();
      else { next(); next(); next(); }
      /* iOS keeps the context suspended until a real gesture: retry the resume
         on every touch and whenever the tab comes back */
      const kick = () => { if (!this.held && this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); };
      ['touchend', 'pointerup', 'keydown', 'pageshow', 'focus'].forEach(t => addEventListener(t, kick, { passive: true }));
      document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
    }
    if (this.ctx.state !== 'running') {
      this.ctx.resume();
      /* classic unlock helper: a one-sample silent buffer played inside the
         gesture nudges stubborn audio stacks into life */
      try {
        const s = this.ctx.createBufferSource();
        s.buffer = this.ctx.createBuffer(1, 1, 22050);
        s.connect(this.ctx.destination);
        s.start(0);
      } catch (e) {}
    }
    return this.ctx;
  },

  /* decoding needs no gesture, so the intro layers are ready before «Начать» */
  decoded: {},
  decode(key) {
    if (this.decoded[key]) return this.decoded[key];
    const OffAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const rate = LIGHT ? 32000 : 48000;   // the stems are 48 kHz: no resampling on desktops
    const off = this._off || (this._off = new OffAC(1, rate, rate));
    const run = data => new Promise((ok, no) => { const p = off.decodeAudioData(data, ok, no); if (p) p.catch(() => {}); });
    return this.decoded[key] = Assets.get(STEM_FILES[key]).then(blob => blob.arrayBuffer()).then(run)
      .then(buf => {
        /* phone diet: mono halves the memory */
        if (!LIGHT || buf.numberOfChannels === 1) return buf;
        const out = off.createBuffer(1, buf.length, buf.sampleRate);
        const o = out.getChannelData(0), l = buf.getChannelData(0), r = buf.getChannelData(1);
        for (let i = 0; i < o.length; i++) o[i] = (l[i] + r[i]) * .5;
        return out;
      })
      .catch(e => { delete this.decoded[key]; throw e; });
  },
  prepare() {
    /* the graph is built here (a suspended context costs nothing now — and
       saves ~0.5–1 s inside the «Начать» gesture). «Начать» unlocks as soon
       as the intro layers are unpacked; the rest streams in behind, one file
       at a time, never blocking or stuttering the loading screen */
    this.graph();
    const first = ['u-piano', 'u-keys'];
    const rest = Object.keys(STEM_FILES).filter(k => !first.includes(k));
    if (!LIGHT) rest.reduce((p, k) => p.then(() => this.decode(k)), Promise.resolve()).catch(e => console.warn('predecode', e));
    return first.reduce((p, k) => p.then(() => this.decode(k)), Promise.resolve()).catch(e => console.warn('predecode', e));
  },

  async load(key) {
    if (this.stems[key]) return this.stems[key];
    if (this.loading[key]) return this.loading[key];
    const ctx = this.ctx;
    this.loading[key] = this.decode(key)
      .then(buf => {
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = 0;
        const duck = ctx.createGain();   // the smart-balance node: the mix engineer rides it live
        duck.gain.value = 1;
        const pump = ctx.createGain();   // the sidechain node: the kick breathes through it
        pump.gain.value = 1;
        src.connect(gain).connect(duck).connect(pump).connect(this.filter);
        /* phase alignment: all stems of a song share one loop grid, so the
           drums never drift from the bass even when stems stream in later */
        const song = key[0];
        this.t0 = this.t0 || {};
        if (this.t0[song] === undefined) { this.t0[song] = ctx.currentTime; src.start(); }
        else src.start(0, (ctx.currentTime - this.t0[song]) % buf.duration);
        /* the kick analyser: real-time low-band energy of the drums stem
           drives the sidechain pump of its own song */
        if (key.endsWith('drums')) {
          const an = ctx.createAnalyser();
          an.fftSize = 256;
          an.smoothingTimeConstant = .45;
          gain.connect(an);
          (this.drumAn = this.drumAn || {})[song] = an;
        }
        delete this.decoded[key];   // the stem owns the buffer now
        const s = { gain, duck, pump, src, buf, ready: true };
        this.stems[key] = s;
        return s;
      })
      .catch(e => { console.warn('stem failed', key, e); delete this.loading[key]; });
    return this.loading[key];
  },

  /* eased gain ramp (easeInOutQuad) — the “ising” feel: nothing switches abruptly.
     24 steps keep even the longest adaptive fades perfectly smooth
     (10 on phones: still silky, twice lighter on the audio thread) */
  ramp(param, to, dur = 2.5) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, from = param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(from, t);
    const N = LIGHT ? 10 : 24;
    for (let i = 1; i <= N; i++) {
      const p = i / N, e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      param.linearRampToValueAtTime(from + (to - from) * e, t + p * dur);
    }
  },

  /* set a stem's target level (with its curated mix trim); starts loading if needed.
     a fresh layer enters with a slight accent, then settles into the mix */
  voice(key, level, dur = 2.5) {
    if (!this.ctx || !this.armed) return;   // nothing can sound before «Начать»
    const to = this.want[key] = level * (TRIM[key.slice(2)] || .8);
    if (this.stems[key]) this.accent(this.stems[key].gain.gain, to, dur);
    /* a layer switched off while still decoding must stay off */
    else if (level > 0) this.load(key).then(s => s && this.want[key] > 0 && this.accent(s.gain.gain, this.want[key], dur + 1));
  },

  accent(param, to, dur) {
    const g = param._ag = (param._ag || 0) + 1;
    const entering = to > 0 && param.value < Math.max(.03, to * .4);
    if (entering) {   // the entrance speaks noticeably louder, then relaxes to its place
      this.ramp(param, to * 1.18, dur * .4);
      setTimeout(() => { if (param._ag === g) this.ramp(param, to, dur * .85); }, dur * .400 * 1000);
    } else this.ramp(param, to, dur);
  },

  /* the smart-balance ride: a separate slow gain per stem, driven by the live
     composition analysis (density, vocals up front) — never fights the fades.
     skips the ride when the layer is already there (saves automation events) */
  duck(key, d, dur = 1.4) {
    if (!this.ctx || !this.stems[key]) return;
    if (Math.abs(this.stems[key].duck.gain.value - d) < .015) return;
    this.ramp(this.stems[key].duck.gain, d, dur);
  },

  /* restart a whole song from the beginning: every stem of it is rewound
     to 0 on a fresh shared loop grid; stems still streaming in join the new grid */
  restart(song) {
    if (!this.ctx) return;
    const ctx = this.ctx, t = ctx.currentTime;
    this.t0 = this.t0 || {};
    this.t0[song] = t;
    for (const key in this.stems) {
      if (key[0] !== song) continue;
      const s = this.stems[key];
      if (!s || !s.ready) continue;
      try { s.src.stop(); } catch (e) {}
      const src = ctx.createBufferSource();
      src.buffer = s.buf;
      src.loop = true;
      src.connect(s.gain);
      src.start();
      s.src = src;
    }
  },

  /* DJ-style transition sweep: a brief lowpass dip and recovery while the songs
     crossfade (the caller skips it when the user latched the filter segment) */
  transitionFx(dur = 6) {
    if (!this.ctx) return;
    const gen = this._fxGen = (this._fxGen || 0) + 1;
    const f = this.filter.frequency;
    this.ramp(f, 1150, dur * .45);
    /* the recovery fires only if nobody touched the filter in the meantime */
    setTimeout(() => { if (this._fxGen === gen) this.ramp(f, 20000, dur * .55); }, dur * .450 * 1000);
  },

  /* fast sidechain ride: exponential tracking, no ramp staircase */
  pumpTo(key, v) {
    const s = this.stems[key];
    if (this.ctx && s) s.pump.gain.setTargetAtTime(v, this.ctx.currentTime, .035);
  },

  /* the master effects line */
  echo(on) { this.ctx && this.ramp(this.delayMix.gain, on ? .38 : 0, 3); },
  sweep(on) { this._fxGen = (this._fxGen || 0) + 1; this.ctx && this.ramp(this.filter.frequency, on ? 820 : 20000, 3.5); },

  level(key) { return this.stems[key] ? this.stems[key].gain.gain.value : 0; }
};
