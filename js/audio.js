// Web Audio sound player. Loops get a crossfade baked in so they repeat without a click.
// In capture mode every sound event is also logged with its time, so the recorder can
// put the same sounds into the exported video.
import { CAPTURE, clock } from './engine.js';

const LOOPS = new Set(['music', 'monitor_alarm', 'deep']);

// overall loudness, and a trim for files that are recorded too hot
const MASTER = .5;
const TRIM = { click: .6, pop: .8, dive: .4, acid: .5, beat: .55, hit: .55, power: .6, laser: .6, tone: .55, alarm: .65, wrong: .65, injection: .55, cheer: .7, swoosh: .7 };

export class Sfx {
  constructor() {
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = MASTER;
    // catches the moments when several sounds land together
    const lim = this.ctx.createDynamicsCompressor();
    lim.threshold.value = -16; lim.knee.value = 10; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .2;
    const out = this.ctx.createGain(); out.gain.value = .6; // the compressor adds make-up gain, take it back
    this.master.connect(lim).connect(out).connect(this.ctx.destination);
    this.buf = {};
    this.muted = false;
    this.log = [];
    this.id = 0;
    window.__sfxLog = this.log;
  }

  async load(names, onEach) {
    await Promise.all(names.map(async (n) => {
      try {
        const ab = await (await fetch(`./assets/sfx/${n}.mp3`)).arrayBuffer();
        let b = await this.ctx.decodeAudioData(ab);
        if (LOOPS.has(n)) b = this.crossfade(b, 0.9);
        this.buf[n] = b;
      } catch (e) {
        console.warn('sound failed', n, e);
      }
      onEach && onEach();
    }));
  }

  unlock() {
    if (this.ctx.state !== 'running') this.ctx.resume();
  }

  crossfade(b, sec) {
    const sr = b.sampleRate, n = Math.floor(sec * sr), len = b.length - n;
    const out = this.ctx.createBuffer(b.numberOfChannels, len, sr);
    for (let ch = 0; ch < b.numberOfChannels; ch++) {
      const s = b.getChannelData(ch), d = out.getChannelData(ch);
      d.set(s.subarray(0, len));
      for (let i = 0; i < n; i++) {
        const t = i / n;
        d[i] = s[i] * t + s[len + i] * (1 - t);
      }
    }
    return out;
  }

  play(name, { vol = 1, rate = 1, loop = false } = {}) {
    const id = ++this.id;
    const self = this;
    if (CAPTURE) this.log.push({ ev: 'play', id, name, t: clock.now, vol, rate, loop });
    const b = this.buf[name];
    const dummy = { setRate() {}, setVol() {}, stop() {} };
    if (!b) return dummy;
    const src = this.ctx.createBufferSource();
    src.buffer = b;
    src.loop = loop;
    src.playbackRate.value = rate;
    const g = this.ctx.createGain();
    const trim = TRIM[name] ?? 1;
    g.gain.value = vol * trim;
    src.connect(g).connect(this.master);
    src.start();
    let lastRate = rate, lastVol = vol, stopped = false;
    return {
      setRate(r) {
        src.playbackRate.setTargetAtTime(r, self.ctx.currentTime, 0.08);
        if (CAPTURE && Math.abs(r - lastRate) > 0.04) { self.log.push({ ev: 'rate', id, t: clock.now, rate: r }); lastRate = r; }
      },
      setVol(v, tc = 0.1) {
        g.gain.setTargetAtTime(v * trim, self.ctx.currentTime, tc);
        if (CAPTURE && Math.abs(v - lastVol) > 0.04) { self.log.push({ ev: 'vol', id, t: clock.now, vol: v }); lastVol = v; }
      },
      stop(fade = 0.15) {
        if (stopped) return;
        stopped = true;
        g.gain.setTargetAtTime(0, self.ctx.currentTime, Math.max(0.01, fade / 3));
        try { src.stop(self.ctx.currentTime + fade + 0.05); } catch (e) { /* already stopped */ }
        if (CAPTURE) self.log.push({ ev: 'stop', id, t: clock.now });
      },
    };
  }

  setMuted(m) {
    this.muted = m;
    this.master.gain.setTargetAtTime(m ? 0 : MASTER, this.ctx.currentTime, 0.05);
  }
}
