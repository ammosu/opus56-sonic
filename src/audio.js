// WebAudio：循環音依速度調音量/音高，單發音效帶隨機微調；使用者第一次操作後啟動
const LOOPS = { music: ['ogg', .42], ocean: ['ogg', .30], wind: ['ogg', 0], engine: ['ogg', 0], boost_loop: ['ogg', 0], grind: ['ogg', 0], waterfall: ['ogg', 0] };
const SFX = { gulls: .35, cog: .34, jump: .5, dash: .85, boost: .7, land: .75, hit: .9, smash: .7, spring: .6, pad: .42, splash: .9, checkpoint: .5, finish: .75, lock: .3, count: .35, go: .4, chirp: .32, chirp_hurt: .32 };
export class Sound {
  constructor() { this.b = {}; this.l = {}; this.on = false; this.mute = false; }
  async start() { if (this.ctx) { this.ctx.resume(); return; } const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.master = C.createGain(); this.master.gain.value = .85; const cp = C.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 4; this.master.connect(cp); cp.connect(C.destination); const B = import.meta.env.BASE_URL + 'audio/';
    const get = async n => { try { const r = await fetch(B + n); return await C.decodeAudioData(await r.arrayBuffer()); } catch (e) { console.warn('audio', n, e.message); return null; } };
    await Promise.all([...Object.keys(SFX).map(async k => { this.b[k] = await get(k + '.mp3'); }), ...Object.entries(LOOPS).map(async ([k, [x, v]]) => { const b = await get(k + '.' + x); if (!b) return; const s = C.createBufferSource(); s.buffer = b; s.loop = true; const g = C.createGain(); g.gain.value = k === 'music' ? 0 : v; s.connect(g); g.connect(this.master); s.start(); this.l[k] = { s, g }; })]); this.on = true; if (this.wantMusic) this.music(1); }
  music(v) { this.wantMusic = v; const m = this.l.music; if (m) m.g.gain.setTargetAtTime(v * LOOPS.music[1], this.ctx.currentTime, .25); }
  loop(k, vol, rate = 1) { const l = this.l[k]; if (!l) return; const t = this.ctx.currentTime; l.g.gain.setTargetAtTime(vol, t, .06); l.s.playbackRate.setTargetAtTime(rate, t, .06); }
  play(k, vol = 1, rate = 1) { const b = this.b[k]; if (!this.on || !b) return; const s = this.ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const g = this.ctx.createGain(); g.gain.value = (SFX[k] || .5) * vol; s.connect(g); g.connect(this.master); s.start(); }
  setMute(m) { this.mute = m; if (this.master) this.master.gain.setTargetAtTime(m ? 0 : .85, this.ctx.currentTime, .03); }
}
