// O som. Motor, chuva, vento, finos e batida são sintetizados aqui, sem nenhum arquivo.
// A música é o rádio do carro: faixas prontas (faixas.js) que a cidade abafa, abre, acelera e para (radio.js).
// Se as faixas não chegarem (sem internet, página aberta direto do disco), entra a trilha sintetizada daqui:
// 130 bpm, fá menor, oito compassos por camada, tocados em laço e sempre em fase.
//   hipnose = colchão, arpejo, levada, baixo e sino, que entram conforme a cidade acende
//   turbo   = phonk brasileiro: a batida "tchu tcha tcha, tchu tchu tcha", 808 rasgado e cowbell
window.FINO = window.FINO || {};
{
const F = FINO, BPM = 130, B = 60 / BPM, S16 = B / 4, COMP = B * 4, NC = 8, DUR = COMP * NC;
const hz = m => 440 * Math.pow(2, (m - 69) / 12);
// um acorde a cada dois compassos: ré bemol com sétima maior, dó alterado, fá menor, mi bemol suspenso
const ACORDES = [[49, 56, 60, 63, 65], [48, 58, 64, 68, 72], [53, 56, 60, 63, 67], [51, 58, 61, 65, 68]], RAIZ = [37, 36, 41, 39];

const ruidoBuf = (c, s, cor = 0) => { const b = c.createBuffer(1, c.sampleRate * s, c.sampleRate), d = b.getChannelData(0), R = F.sorte(99 + cor); let u = 0; for (let i = 0; i < d.length; i++) { const w = R() * 2 - 1; if (cor) { u = u * .985 + w * .12; d[i] = u; } else d[i] = w; } return b; };
const salao = (c, s, queda) => { const n = c.sampleRate * s, b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k), R = F.sorte(7 + k); let lp = 0; for (let i = 0; i < n; i++) { const t = i / n, w = (R() * 2 - 1) * Math.pow(1 - t, queda); lp += (w - lp) * (.75 - .6 * t); d[i] = lp; } } return b; };
const rasga = k => { const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; };

// ------------------------------------------------------------------ instrumentos (servem ao vivo e na gravação)
const env = (g, t, a, pico, d, sus, r, fim) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pico, t + a); g.gain.exponentialRampToValueAtTime(Math.max(.0001, pico * sus), t + a + d); g.gain.setValueAtTime(Math.max(.0001, pico * sus), Math.max(t + a + d, fim)); g.gain.exponentialRampToValueAtTime(.0001, Math.max(t + a + d, fim) + r); };
const osc = (c, tipo, f, t, fim, para, det = 0) => { const o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(para); o.start(t); o.stop(fim); return o; };
const chiado = (c, buf, t, fim, para, off = 0) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(para); s.start(t, off); s.stop(fim); return s; };
const filtro = (c, tipo, f, q, para) => { const x = c.createBiquadFilter(); x.type = tipo; x.frequency.value = f; x.Q.value = q; x.connect(para); return x; };
const ganho = (c, v, para) => { const g = c.createGain(); g.gain.value = v; g.connect(para); return g; };
const pan = (c, v, para) => { if (!c.createStereoPanner) return para; const p = c.createStereoPanner(); p.pan.value = v; p.connect(para); return p; };

const CAMADAS = {
  colchao(c, sai) {
    const rv = c.createConvolver(); rv.buffer = salao(c, 3.2, 2.2); rv.connect(ganho(c, .55, sai)); const seco = ganho(c, .75, sai);
    for (let q = 0; q < 8; q++) { const t = q * COMP * 2, ac = ACORDES[q % 4], fim = t + COMP * 2; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.4; lp.frequency.setValueAtTime(480, t); lp.frequency.linearRampToValueAtTime(2300, t + COMP); lp.frequency.linearRampToValueAtTime(620, fim); lp.connect(seco); lp.connect(rv);
      ac.forEach((m, i) => { for (const [det, p] of [[-9, -.7], [8, .7]]) { const g = c.createGain(); env(g, t, .55, .062, .5, .8, .8, fim - .25); g.connect(pan(c, p * (i % 2 ? 1 : .5), lp)); osc(c, 'sawtooth', hz(m + 12 * (i > 0)), t, fim + 1, g, det); } });
      const s = c.createGain(); env(s, t, .08, .085, .4, .9, .4, fim - .2); s.connect(sai); osc(c, 'sine', hz(RAIZ[q % 4]), t, fim + .5, s); }
  },
  arpejo(c, sai) {
    const rv = c.createConvolver(); rv.buffer = salao(c, 2.2, 2.6); rv.connect(ganho(c, .30, sai)); const bus = ganho(c, .9, sai); bus.connect(rv);
    // eco pingue-pongue de colcheia pontuada
    const d1 = c.createDelay(1), d2 = c.createDelay(1), f1 = ganho(c, .46, d2), f2 = ganho(c, .46, d1); d1.delayTime.value = d2.delayTime.value = S16 * 3; d1.connect(f1); d2.connect(f2); d1.connect(pan(c, -.8, ganho(c, .5, sai))); d2.connect(pan(c, .8, ganho(c, .5, sai))); const m2 = ganho(c, .55, d1); bus.connect(m2);
    const des = [0, 2, 4, 1, 3, 5, 2, 4, 6, 3, 1, 4, 2, 5, 3, 1];
    for (let i = 0; i < 16 * NC * 2; i++) { const t = i * S16, bar = Math.floor(i / 16), ac = ACORDES[Math.floor(bar / 2) % 4], k = des[i % 16], n = ac[1 + k % 4] + 12 + 12 * Math.floor(k / 4), ac_ = [1, .45, .6, .8][i % 4] * (i % 16 === 14 ? .2 : 1); const g = c.createGain(), lp = filtro(c, 'lowpass', 800, 5, g); lp.frequency.setValueAtTime(900 + 4600 * ac_, t); lp.frequency.exponentialRampToValueAtTime(420, t + .16); env(g, t, .003, .30 * ac_, .16, .05, .06, t + .12); g.connect(pan(c, Math.sin(i * .7) * .4, bus)); osc(c, 'square', hz(n), t, t + .3, lp, 4); osc(c, 'triangle', hz(n), t, t + .3, lp, -4); }
  },
  levada(c, sai, R, br) {
    for (let i = 0; i < 16 * NC * 2; i++) { const t = i * S16, p = i % 16;
      if (p % 4 === 0) { const g = c.createGain(); env(g, t, .002, .50, .16, .02, .05, t + .1); g.connect(sai); const o = osc(c, 'sine', 130, t, t + .3, g); o.frequency.exponentialRampToValueAtTime(46, t + .09); }
      if (p === 4 || p === 12) { const g = c.createGain(); env(g, t, .001, .42, .10, .08, .08, t + .08); g.connect(sai); chiado(c, br, t, t + .3, filtro(c, 'bandpass', 1900, .9, g), R()); const r = c.createGain(); env(r, t, .001, .10, .03, .01, .02, t); r.connect(sai); osc(c, 'triangle', 820, t, t + .08, r); }
      if (p % 4 === 2) { const g = c.createGain(); env(g, t, .001, .30, .05, .1, .07, t + .05); g.connect(pan(c, .25, sai)); chiado(c, br, t, t + .22, filtro(c, 'highpass', 8200, .5, g), R()); }
      { const g = c.createGain(); env(g, t, .008, [.075, .035, .10, .05][i % 4], .03, .05, .02, t + .02); g.connect(pan(c, -.35, sai)); chiado(c, br, t, t + .1, filtro(c, 'bandpass', 6400, 1.2, g), R()); } }
  },
  baixo(c, sai) {
    const lp = filtro(c, 'lowpass', 620, 2.2, sai), des = [0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 1];
    for (let i = 0; i < 16 * NC * 2; i++) { const p = i % 16; if (!des[p]) continue; const t = i * S16, bar = Math.floor(i / 16), m = RAIZ[Math.floor(bar / 2) % 4] + (p === 5 || p === 15 ? 12 : p === 14 && bar % 2 ? 7 : 0); const g = c.createGain(); env(g, t, .004, .30, .12, .35, .05, t + S16 * .9); g.connect(lp); osc(c, 'sawtooth', hz(m), t, t + .4, g, -5); osc(c, 'square', hz(m), t, t + .4, g, 5); const s = c.createGain(); env(s, t, .004, .34, .1, .6, .05, t + S16 * .9); s.connect(sai); osc(c, 'sine', hz(m), t, t + .4, s); }
  },
  sino(c, sai) {
    const rv = c.createConvolver(); rv.buffer = salao(c, 3.5, 2); rv.connect(ganho(c, .8, sai)); const seco = ganho(c, .5, sai), dl = c.createDelay(1); dl.delayTime.value = B * .75; const fb = ganho(c, .4, dl); dl.connect(fb); dl.connect(ganho(c, .4, sai));
    const mel = [[0, 80], [6, 77], [10, 75], [16, 72], [28, 75], [32, 76], [38, 80], [44, 72], [48, 70], [64, 72], [70, 75], [74, 77], [80, 79], [92, 77], [96, 75], [102, 73], [108, 70], [112, 68], [120, 70], [124, 75]];
    for (let v = 0; v < 2; v++) for (const [p, m] of mel) { const t = p * S16 + v * DUR, g = c.createGain(); env(g, t, .002, .21, .9, .04, .5, t + .5); g.connect(seco); g.connect(rv); g.connect(dl); const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(); car.frequency.value = hz(m); mod.frequency.value = hz(m) * 3.01; mg.gain.setValueAtTime(hz(m) * 2.2, t); mg.gain.exponentialRampToValueAtTime(1, t + .7); mod.connect(mg); mg.connect(car.frequency); car.connect(g); car.start(t); mod.start(t); car.stop(t + 1.6); mod.stop(t + 1.6); }
  },
  // ---- turbo
  phonk(c, sai, R, br) {
    const ws = c.createWaveShaper(); ws.curve = rasga(3.2); ws.connect(ganho(c, .62, sai)); const bus = ganho(c, 1, ws);
    for (let i = 0; i < 16 * NC * 2; i++) { const t = i * S16, p = i % 16, bar = Math.floor(i / 16) % 8;
      if (p === 0 || p === 8 || p === 10 || (bar % 4 === 3 && p === 15)) { const g = c.createGain(); env(g, t, .001, .95, .20, .02, .05, t + .12); g.connect(bus); const o = osc(c, 'sine', 210, t, t + .35, g); o.frequency.exponentialRampToValueAtTime(50, t + .075); const k = c.createGain(); env(k, t, .0005, .30, .012, .01, .01, t); k.connect(bus); chiado(c, br, t, t + .04, filtro(c, 'highpass', 2500, .5, k), R()); }
      if (p === 3 || p === 6 || p === 12) { for (const a of [0, .009, .019]) { const g = c.createGain(); env(g, t + a, .001, .42, a > .01 ? .13 : .012, .02, .05, t + a); g.connect(bus); chiado(c, br, t + a, t + a + .3, filtro(c, 'bandpass', 1500 + 500 * (p === 12), 1.1, g), R()); } const g2 = c.createGain(); env(g2, t, .001, .28, .06, .01, .03, t); g2.connect(bus); const o = osc(c, 'triangle', 420, t, t + .14, g2); o.frequency.exponentialRampToValueAtTime(190, t + .06); }
      const rolo = bar % 2 === 1 && p >= 12 ? 2 : 1; for (let r = 0; r < rolo; r++) { const tt = t + r * S16 / 2, g = c.createGain(); env(g, tt, .001, (p % 2 ? .24 : .40) / rolo ** .3, .035, .05, .02, tt + .02); g.connect(pan(c, .2, sai)); chiado(c, br, tt, tt + .1, filtro(c, 'highpass', 9000, .7, g), R()); }
      if (i % 64 === 0) { const g = c.createGain(); env(g, t, .002, .34, 1.4, .02, .4, t + .4); g.connect(sai); chiado(c, br, t, t + 2.4, filtro(c, 'highpass', 5200, .4, g), .3); } }
  },
  grave808(c, sai) {
    const ws = c.createWaveShaper(); ws.curve = rasga(5.5); const lp = filtro(c, 'lowpass', 900, .7, ganho(c, .58, sai)); ws.connect(lp); const des = [[0, 5], [8, 2], [10, 5]];
    for (let bar = 0; bar < NC * 2; bar++) { const m = RAIZ[Math.floor(bar / 2) % 4]; for (const [p, d] of des) { const t = bar * COMP + p * S16, fim = t + d * S16, g = c.createGain(); env(g, t, .003, .85, .25, .55, .05, fim - .03); g.connect(ws); const o = osc(c, 'sine', hz(m) * 1.7, t, fim + .1, g); o.frequency.exponentialRampToValueAtTime(hz(m), t + .045); if (p === 10 && bar % 2) o.frequency.exponentialRampToValueAtTime(hz(m + (bar % 4 === 3 ? 7 : -5)), fim); } }
  },
  cowbell(c, sai) {
    const ws = c.createWaveShaper(); ws.curve = rasga(2.4); const rv = c.createConvolver(); rv.buffer = salao(c, 1.6, 3); rv.connect(ganho(c, .30, sai)); ws.connect(ganho(c, .85, sai)); ws.connect(rv); const bp = filtro(c, 'bandpass', 1700, .7, ws);
    // frase de dois compassos, transposta para caber em cada acorde
    const fr = [[0, 0], [3, 0], [6, 3], [8, 0], [11, -2], [14, -5], [16, 0], [19, 0], [22, 3], [24, 5], [27, 3], [30, 7], [31, 5]], base = [77, 76, 77, 75], mapa = [d => d, d => ({ 0: 0, 3: 4, '-2': -4, '-5': -6, 5: 6, 7: 8 })[d] ?? d, d => d, d => ({ 3: 2, '-5': -5, 5: 5, 7: 7, '-2': -2 })[d] ?? d];
    for (let q = 0; q < 8; q++) for (const [p, d] of fr) { const t = q * COMP * 2 + p * S16, m = base[q % 4] + mapa[q % 4](d), g = c.createGain(); env(g, t, .001, .34, .10, .18, .10, t + .09); g.connect(bp); osc(c, 'square', hz(m), t, t + .35, g); osc(c, 'square', hz(m) * 1.504, t, t + .35, g); }
  }
};

// as notinhas dos finos: pentatônica menor, ou uma escala sem terça para faixa que não se decide entre maior e menor
const MENOR = [65, 68, 70, 72, 75, 77, 80, 82, 84, 87, 89, 92], ABERTA = [65, 67, 70, 72, 77, 79, 82, 84, 89, 91, 94, 96];

F.Som = class {
  constructor() { this.buf = {}; this.pronto = false; this.ligado = true; this.vol = {}; this.t0 = 0; this.sem = false; this.radio = null; this.faixa = null; this.quer = null; this.falhas = 0; this.desvio = 0; this.esc = MENOR; this.engasgo = 0; }
  // grava as camadas fora do tempo real, duas voltas, e guarda a segunda (assim as caudas emendam)
  async grava(aviso) {
    const OA = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OA) return; const sr = 44100, n = Math.round(DUR * sr); let i = 0;
    for (const k in CAMADAS) { try { const c = new OA(2, n * 2 + 1, sr), br = ruidoBuf(c, 2), lim = ganho(c, 1, c.destination); CAMADAS[k](c, lim, F.sorte(31 + i), br); const r = await new Promise((ok, no) => { c.oncomplete = e => ok(e.renderedBuffer); const p = c.startRendering(); if (p && p.then) p.then(ok, no); }); this.buf[k] = [r.getChannelData(0).slice(n, n * 2), r.getChannelData(1).slice(n, n * 2)]; this.sr = sr; } catch (e) { console.warn('camada', k, e.message); } i++; aviso && aviso(i / Object.keys(CAMADAS).length); if (this.c && this.t0) this.poe(k); }
    this.pronto = true;
  }
  // precisa nascer dentro de um toque
  acorda() {
    if (this.c) { if (this.c.state !== 'running') this.c.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; this.sessao();
    const c = this.c = new AC({ latencyHint: 'interactive' }); c.resume && c.resume().catch(() => { });
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -11; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16; comp.connect(c.destination); this.mestre = ganho(c, this.ligado ? .9 : 0, comp);
    this.musica = ganho(c, .80, this.mestre); this.abafa = filtro(c, 'lowpass', 20000, .4, this.musica); this.fx = ganho(c, 1, this.mestre); this.eco = c.createConvolver(); this.eco.buffer = salao(c, 2.4, 2.1); this.eco.connect(ganho(c, .9, this.mestre)); this.ecoIn = ganho(c, .04, this.eco); this.fx.connect(this.ecoIn);
    this.br = ruidoBuf(c, 2.5); this.marrom = ruidoBuf(c, 3, 1);
    // chuva, vento, água no pneu
    const laço = (buf, f, para) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(f); s.start(0, Math.random()); return s; };
    this.gChuva = ganho(c, 0, this.fx); laço(this.br, filtro(c, 'highpass', 2600, .3, filtro(c, 'lowpass', 9000, .3, this.gChuva))); this.gVento = ganho(c, 0, this.fx); this.fVento = filtro(c, 'bandpass', 500, .5, this.gVento); laço(this.marrom, this.fVento); this.gPneu = ganho(c, 0, this.fx); laço(this.br, filtro(c, 'bandpass', 3600, .5, this.gPneu)); this.gLado = ganho(c, 0, this.fx); this.pLado = c.createStereoPanner ? c.createStereoPanner() : null; const fl = filtro(c, 'bandpass', 900, .8, this.pLado || this.gLado); if (this.pLado) this.pLado.connect(this.gLado); laço(this.br, fl); this.fLado = fl;
    this.gGrade = ganho(c, 0, this.fx); laço(this.br, filtro(c, 'bandpass', 5200, 3, this.gGrade));
    // motor: um ciclo com harmônicos, tocado mais rápido conforme o giro
    this.gMotor = ganho(c, 0, this.fx); this.fMotor = filtro(c, 'lowpass', 700, .9, this.gMotor); const ws = this.wsMotor = c.createWaveShaper(); ws.curve = rasga(2.6); ws.connect(this.fMotor); this.vozAtual = -1; this.voz(this.vozPedida || 0); this.marcha = 1;
    // música que vaza das lojas: karaokê, boteco e fliperama, uma de cada, abafada pela porta e presa ao lado da rua
    this.vaza = [0, 1, 2].map(i => { const g = ganho(c, 0, this.fx), p = c.createStereoPanner ? c.createStereoPanner() : null; if (p) p.connect(g); const f = filtro(c, 'lowpass', [1500, 2300, 3200][i], .5, p || g), b = c.createBufferSource(); b.buffer = lojaBuf(c, i); b.loop = true; b.connect(f); b.start(); return { g, p }; });
    this.gTrem = ganho(c, 0, this.fx); laço(this.marrom, filtro(c, 'bandpass', 210, .7, this.gTrem)); this.gHeli = ganho(c, 0, this.fx); this.pHeli = c.createStereoPanner ? c.createStereoPanner() : null; if (this.pHeli) this.pHeli.connect(this.gHeli); const pas = ganho(c, .5, this.pHeli || this.gHeli), lfo = c.createOscillator(), lg = ganho(c, .5, pas.gain); lfo.type = 'sawtooth'; lfo.frequency.value = 12.5; lfo.connect(lg); lfo.start(); laço(this.marrom, filtro(c, 'lowpass', 420, .8, pas));
    this.t0 = c.currentTime + .08; for (const k in this.buf) this.poe(k);
    this.radio = new F.Radio(c, this.musica); this.radio.aoFim = () => { if (!this.quer) this.proxima(); }; this.ecoMus = ganho(c, 0, this.eco); this.radio.vol.connect(this.ecoMus); this.sintoniza(this.prevista());
  }

  // ---- o rádio
  // com "só efeitos", o iPhone deixa a música de outro aplicativo tocar por trás do jogo
  sessao() { try { if (navigator.audioSession) navigator.audioSession.type = this.sem ? 'ambient' : 'playback'; } catch (e) { } }
  prevista() { return F.FAIXAS[(F.guarda.d.radio || 0) % F.FAIXAS.length]; }
  depois(f) { const L = F.FAIXAS; return L[(L.indexOf(f) + 1) % L.length]; }
  adianta() { if (this.ligado && !this.sem) F.baixa(this.prevista()).catch(() => { }); }
  // põe uma faixa no ar; a de antes segue tocando até a nova chegar. Duas falhas sem nada no ar: entra a trilha sintetizada
  sintoniza(f, op) {
    if (!this.radio || !this.ligado || this.sem) return; const L = F.FAIXAS; this.quer = f;
    this.radio.toca(f, op).then(ok => { if (!ok || this.quer !== f) return; this.quer = null; this.falhas = 0; this.faixa = f; this.desvio = (f.tom + 13) % 12 - 6; this.esc = f.aberta ? ABERTA : MENOR; this.radio.solta(f.id); F.guarda.d.radio = (L.indexOf(f) + 1) % L.length; F.guarda.grava(); this.aoTrocar && this.aoTrocar(f); })
      .catch(e => { console.warn('rádio', f.id, e.message); if (this.quer !== f) return; this.quer = null; if (++this.falhas < 2) this.sintoniza(this.depois(f)); else if (this.faixa) { if (!this.radio.deck || this.radio.deck.acabou) { this.falhas = 0; setTimeout(() => this.quer || this.sintoniza(this.faixa), 4000); } } else if (!this.pronto && !this.gravando) { this.gravando = true; this.grava(); } this.aoTrocar && this.aoTrocar(this.faixa); });
  }
  proxima() { this.sintoniza(this.depois(this.faixa || this.prevista()), { sai: 1.2 }); }
  semMusica(v) { if (v === this.sem) return; this.sem = v; this.sessao(); const r = this.radio; if (!r) return; if (v) { this.guardada = r.deck ? [r.deck.f, r.pos] : null; r.pedido++; this.quer = null; r.tira(.3); r.solta(); } else { const [f, pos] = this.guardada || [this.faixa || this.prevista(), 0]; this.sintoniza(f, { pos, entra: .5 }); } }
  // passe por um fio: o tempo engasga e a fita engasga junto
  tropeca() { if (this.c) this.engasgo = this.c.currentTime + .22; }
  // na tela do fim, a faixa volta lenta e com eco
  lenta() { const r = this.radio; if (!this.parada || !r || !r.deck) return; this.parada = false; const t = this.c.currentTime, g = this.musica.gain; g.cancelScheduledValues(t); g.setValueAtTime(0, t); g.linearRampToValueAtTime(.62, t + 1.6); g.alvo_ = .62; r.fita(.8, 1.2); }

  poe(k) { const c = this.c; if (!c || this['f_' + k]) return; const [a, b] = this.buf[k], bf = c.createBuffer(2, a.length, this.sr); bf.copyToChannel ? (bf.copyToChannel(a, 0), bf.copyToChannel(b, 1)) : (bf.getChannelData(0).set(a), bf.getChannelData(1).set(b)); const s = c.createBufferSource(); s.buffer = bf; s.loop = true; const g = ganho(c, 0, this.abafa); s.connect(g); const agora = Math.max(c.currentTime + .03, this.t0), des = ((agora - this.t0) % DUR + DUR) % DUR; s.start(agora, des); this['f_' + k] = s; this.vol[k] = g; }
  liga(v) { this.ligado = v; if (this.c) this.mestre.gain.setTargetAtTime(v ? .9 : 0, this.c.currentTime, .04); if (v && !this.sem && this.radio && !this.radio.deck && !this.quer) this.sintoniza(this.faixa || this.prevista()); }
  // quatro e seis cilindros, V8, V10 e V12, rotativo, seis deitado: muda quais harmônicos aparecem
  voz(k) {
    this.vozPedida = k; const c = this.c; if (!c || !this.wsMotor || k === this.vozAtual) return; this.vozAtual = k; const sr = c.sampleRate, N = Math.round(sr), mb = c.createBuffer(1, N, sr), d = mb.getChannelData(0), R = F.sorte(3 + k);
    const H = [[[.5, .55], [1, 1], [1.5, .42], [2, .62], [2.5, .2], [3, .5], [4, .26], [4.5, .10], [5, .20], [6, .15], [8, .08], [9, .06]], [[.25, .5], [.5, .95], [.75, .5], [1, 1], [1.25, .4], [1.5, .55], [2, .5], [2.5, .25], [3, .22], [4, .12]], [[1, .5], [1.5, .8], [2, 1], [3, .85], [4, .5], [4.5, .35], [5, .4], [6, .35], [8, .22], [10, .15], [12, .1]], [[1, .8], [2, .9], [3, 1], [4, .8], [5, .6], [6, .5], [7, .4], [9, .3], [11, .2], [13, .15]], [[.5, .3], [1, .9], [1.5, .7], [2, .5], [3, .75], [3.5, .3], [4.5, .3], [6, .25], [7.5, .12]]][k] || [[1, 1]], fa = H.map(() => R() * 6.28), tr = [.3, .62, .12, .20, .36][k] || .3, sat = [.8, 1.0, .62, 1.15, .75][k] || .8;
    for (let i = 0; i < N; i++) { const t = i / N; let v = 0; H.forEach(([h, a], j) => v += a * Math.sin(6.2831853 * h * 80 * t + fa[j] + tr * Math.sin(6.2831853 * 40 * t))); d[i] = Math.tanh(v * sat) * .55; }
    const m = c.createBufferSource(); m.buffer = mb; m.loop = true; m.connect(this.wsMotor); if (this.motor) { m.playbackRate.value = this.motor.playbackRate.value; try { this.motor.stop(); } catch (e) { } this.motor.disconnect(); } m.start(); this.motor = m;
  }
  // pulso da batida para a cidade: 1 no tempo, cai até o próximo
  batida() { const c = this.c; if (!c || c.state !== 'running') return 0; const d = this.radio && this.radio.deck; if (d) { const q = (this.radio.pos - d.f.um) * d.f.pulso / 60; return q < 0 ? 0 : Math.exp(-(q % 1) * 5); } if (!this.pronto || this.sem) return 0; const f = ((c.currentTime - this.t0) / B) % 1; return Math.exp(-f * 5); }

  // estado do jogo -> mistura. m: 'abertura' | 'corrida' | 'garagem' | 'fim' | 'pausa'
  mistura(m, q) {
    const c = this.c; if (!c) return; const t = c.currentTime; if (this.tMix && t - this.tMix < .045 && m === this.mAnt) return; this.tMix = t; this.mAnt = m;
    // só agenda quando o valor muda: agenda demais pesa em celular
    const vai = (p, v, k = .25) => { if (Math.abs((p.alvo_ ?? 1e9) - v) < Math.max(.0015, Math.abs(v) * .012)) return; p.alvo_ = v; p.setTargetAtTime(v, t, k); }, L = q.luz, T = q.turbo, on = (a, b) => F.suave(a, b, L); let V;
    if (m === 'corrida') V = { colchao: .95 * (1 - .75 * T), arpejo: (.30 + .60 * on(.12, .45)) * (1 - T), levada: .95 * on(.22, .5) * (1 - T), baixo: .30 * on(.42, .68) * (1 - T), sino: .95 * on(.66, .92) * (1 - T), phonk: 1.05 * T, grave808: .40 * T, cowbell: 1.0 * T };
    else if (m === 'garagem') V = { colchao: .8, arpejo: .45, levada: .5, baixo: .22, sino: .5, phonk: 0, grave808: 0, cowbell: 0 }; else if (m === 'abertura') V = { colchao: 1, arpejo: .55, levada: 0, baixo: 0, sino: .8, phonk: 0, grave808: 0, cowbell: 0 }; else V = { colchao: .55, arpejo: 0, levada: 0, baixo: 0, sino: .25, phonk: 0, grave808: 0, cowbell: 0 };
    for (const k in this.vol) vai(this.vol[k].gain, this.sem || this.radio && this.radio.deck ? 0 : V[k] ?? 0, T > .1 && T < .9 ? .05 : .30); vai(this.abafa.frequency, m === 'pausa' ? 420 : m === 'fim' ? 900 : 20000, .12); if (!this.parada) vai(this.musica.gain, { pausa: .4, garagem: .66, fim: .62 }[m] || .80, .2);
    // o rádio: da rua se ouve abafado, dentro do carro abre conforme a cidade acende; no túnel perde o grave e ganha eco
    const r = this.radio, d = r && r.deck; if (d) {
      const abre = m === 'corrida' ? .28 + .72 * F.suave(.08, .5, L) : { garagem: .42, abertura: .30, pausa: 0, radio: 1 }[m] ?? .5; r.mexe(abre, m === 'corrida' ? T : 0, T > .1 && T < .9 ? .05 : .25); r.vai(r.vol.gain, 1.12 + .23 * abre - .12 * T, .25); vai(this.fx.gain, .85, .3); r.vai(r.magro.frequency, q.tunel ? 120 : 10, .2); vai(this.ecoMus.gain, q.tunel ? .34 : { fim: .5, garagem: .14 }[m] || 0, .3);
      if (!this.parada) { const vel = (m === 'corrida' ? 1 + .06 * T : m === 'fim' ? .8 : 1) * (t < this.engasgo ? .9 : 1); if (Math.abs(vel - r.vel) > .004) r.fita(vel, m === 'corrida' ? .07 : .5); const falta = r.falta; if (falta < 28 && this.abriu !== d.f) { this.abriu = d.f; r.abre(this.depois(d.f)).catch(() => { }); } if (falta < Math.max(.4, d.f.some * .5) && !this.quer) this.proxima(); }
    }
    const corr = m === 'corrida', v = q.vel || 0; vai(this.gChuva.gain, (q.chuva || 0) * (corr ? .055 : .075) * (m === 'garagem' ? .15 : 1), .3); vai(this.gVento.gain, corr ? .05 + .34 * Math.min(1.6, (v / 60) ** 2) : 0, .12); vai(this.fVento.frequency, 260 + v * 11, .1); vai(this.gPneu.gain, corr ? (q.chuva || 0) * .032 * v / 55 : 0, .12); vai(this.gGrade.gain, q.raspa ? .30 : 0, .02); vai(this.ecoIn.gain, q.tunel ? .42 : .05, .2);
    vai(this.gLado.gain, corr ? .55 * (q.tensao || 0) ** 2 : 0, .035); if (this.pLado) vai(this.pLado.pan, (q.lado || 0) * .85, .03); vai(this.fLado.frequency, 700 + 900 * (q.tensao || 0), .04);
    { const L = q.lojas || [0, 0, 0]; if (this.vaza) this.vaza.forEach((k, i) => { const a = corr ? Math.abs(L[i]) : 0; vai(k.g.gain, a * [.20, .26, .13][i] * (1 - .7 * T) * (d ? .6 : 1), .10); if (k.p && a > .02) vai(k.p.pan, Math.sign(L[i]) * .8, .05); }); const tr = q.trem && corr ? Math.exp(-Math.abs(q.trem[0]) / 110) : 0; vai(this.gTrem.gain, tr * .55, .2); }
    // marchas: o giro cai a cada troca
    if (corr || m === 'indo') { const LIM = [0, 13, 24, 36, 50, 66, 140]; if (v > LIM[this.marcha] * 1.0 && this.marcha < 6) { this.marcha++; if (q.gas) this.troca(); } else if (this.marcha > 1 && v < LIM[this.marcha - 1] * .86) this.marcha--; const a = LIM[this.marcha - 1] * .72, b = Math.min(LIM[this.marcha], 96), g = F.clamp((v - a) / (b - a), 0, 1.15); vai(this.motor.playbackRate, (.62 + g * 1.25 + T * .22) * (q.tom || 1), .045); vai(this.gMotor.gain, (.11 + .10 * (q.gas ? 1 : 0) + .07 * T) * (1 - .25 * q.freio), .06); vai(this.fMotor.frequency, 420 + 1500 * g * (q.gas ? 1 : .45) + 1400 * T, .06); }
    else { vai(this.motor.playbackRate, (.42 + .012 * Math.sin(t * 9)) * (q.tom || 1), .2); vai(this.gMotor.gain, m === 'abertura' ? .060 : 0, .25); vai(this.fMotor.frequency, 300, .2); this.marcha = 2; }
  }
  // ---- toques soltos
  // junta de dilatação: a roda da frente bate, a de trás bate logo depois
  junta(v) { const c = this.c; if (!c) return; const t = c.currentTime; for (const [d, k] of [[0, 1], [2.6 / Math.max(v, 8), .8]]) { const g = c.createGain(); env(g, t + d, .001, .34 * k, .07, .04, .05, t + d + .03); g.connect(this.fx); const o = osc(c, 'sine', 92, t + d, t + d + .22, g); o.frequency.exponentialRampToValueAtTime(44, t + d + .10); this.sopro(t + d, .10 * k, 0, 900, 300, .05, 1); } }
  radar() { const c = this.c; if (!c) return; const t = c.currentTime; for (const d of [0, .075]) { const g = c.createGain(); env(g, t + d, .0006, .30, .018, .02, .02, t + d); g.connect(this.fx); chiado(c, this.br, t + d, t + d + .08, filtro(c, 'bandpass', d ? 2400 : 3800, 1.4, g), Math.random() * 2); } const g = c.createGain(); env(g, t + .02, .004, .05, .25, .02, .2, t + .2); g.connect(this.eco); osc(c, 'sine', 5200, t, t + .5, g); }
  zap(v) { const c = this.c; if (!c) return; const t = c.currentTime, g = ganho(c, 0, pan(c, .6, this.fx)); g.gain.setValueAtTime(0, t); for (let i = 0; i < 22; i++) g.gain.setValueAtTime(Math.random() < .6 ? v * .5 * Math.random() : 0, t + i * .022); g.gain.setValueAtTime(0, t + .50); chiado(c, this.br, t, t + .55, filtro(c, 'highpass', 1700, .6, g), Math.random() * 2); const g2 = c.createGain(); env(g2, t, .002, .16 * v, .2, .1, .15, t + .3); g2.connect(this.fx); osc(c, 'sawtooth', 120, t, t + .6, filtro(c, 'bandpass', 480, 2, g2)); }
  heli(v, p) { const c = this.c; if (!c || !this.gHeli) return; const t = c.currentTime; if (Math.abs((this.hAnt || 0) - v) < .02 && v) return; this.hAnt = v; this.gHeli.gain.setTargetAtTime(v * .34, t, .4); if (this.pHeli) this.pHeli.pan.setTargetAtTime(p * .8, t, .3); }
  portao(f) { const c = this.c; if (!c) return; const t = c.currentTime; if (!f) { this.tique(0); this.sopro(t, .20, 0, 700, 240, .08, 1.2); return; } this.tique(1); for (let i = 0; i < 15; i++) { const q = t + .10 + i * .072; this.sopro(q, .11 + .05 * Math.random(), (Math.random() - .5) * .6, 1500 + Math.random() * 900, 700, .05, 2.2); } const g = c.createGain(); env(g, t + .08, .08, .10, .3, .09, .2, t + 1.1); g.connect(this.fx); osc(c, 'sawtooth', 74, t, t + 1.5, filtro(c, 'lowpass', 520, 1, g)); this.sopro(t + 1.2, .30, 0, 420, 160, .16, 1); }
  eleva(v) { const c = this.c; if (!c) return; const t = c.currentTime, g = c.createGain(); env(g, t, .06, .075, .3, .7, .25, t + (v ? .95 : .7)); g.connect(this.fx); const o = osc(c, 'sawtooth', v ? 86 : 62, t, t + 1.4, filtro(c, 'lowpass', 430, 2, g)); o.frequency.linearRampToValueAtTime(v ? 103 : 48, t + .9); this.sopro(t + (v ? .95 : 0), .13, 0, 2700, 800, v ? .12 : .55, 1); }
  peca(k) { const c = this.c; if (!c) return; const t = c.currentTime; if (k === 'pintura' || k === 'acab') { this.sopro(t, .16, -.5, 5200, 7000, .75, .5); return; } if (k === 'roda' || k === 'aro') { for (let i = 0; i < 13; i++) this.sopro(t + .32 + i * .033, .15, 0, 2600, 1500, .022, 3); const g = c.createGain(); env(g, t + .32, .02, .09, .2, .07, .12, t + .7); g.connect(this.fx); osc(c, 'sawtooth', 190, t + .3, t + .95, filtro(c, 'bandpass', 900, 1.5, g)); return; } this.sopro(t + .28, .26, 0, 1800, 420, .09, 1.4); for (const f of [740, 1130, 1790]) { const g = c.createGain(); env(g, t + .28, .001, .05, .12, .02, .16, t + .32); g.connect(this.fx); osc(c, 'sine', f, t + .28, t + .75, g); } }
  nota(m, t, v, p = 0, d = .5) { const c = this.c, g = c.createGain(); env(g, t, .002, v, d * .5, .1, d * .5, t + d * .4); g.connect(pan(c, p, this.fx)); g.connect(ganho(c, .5, this.eco)); const car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(); car.frequency.value = hz(m); mod.frequency.value = hz(m) * 2.76; mg.gain.setValueAtTime(hz(m) * 1.6, t); mg.gain.exponentialRampToValueAtTime(1, t + d * .6); mod.connect(mg); mg.connect(car.frequency); car.connect(g); car.start(t); mod.start(t); car.stop(t + d + .3); mod.stop(t + d + .3); }
  sopro(t, v, p, f0, f1, d, q = 1.2) { const c = this.c, g = c.createGain(); env(g, t, d * .18, v, d * .45, .08, d * .4, t + d * .5); g.connect(pan(c, p, this.fx)); const f = filtro(c, 'bandpass', f0, q, g); f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); chiado(c, this.br, t, t + d + .5, f, Math.random() * 2); }
  // cada fino da corrente sobe uma nota da escala; quanto mais perto, mais forte
  fino(e) { const c = this.c; if (!c) return; const t = c.currentTime, esc = this.esc.map(n => n + this.desvio), k = Math.min(e.corrente - 1, 11), p = e.lado * .7; this.sopro(t, .16 + .42 * e.p, p, 2600, 380, .30 + .12 * e.p); this.nota(esc[k], t, .10 + .13 * e.p, p * .4, .55); if (e.cm <= 10) { this.nota(esc[k] + 12, t + S16 / 2, .12, -p * .4, .9); this.faisca(t, .3); } if (e.vao) { this.nota(esc[k] + 7, t + .06, .13, -p, .7); } if (e.cm < 28 && Math.random() < .5) this.buzina(e.v ? e.v.tipo : 0, p, t + .12 + Math.random() * .12); }
  faisca(t, v) { const c = this.c; for (let i = 0; i < 5; i++) { const g = c.createGain(), q = t + i * .017 + Math.random() * .02; env(g, q, .0006, v * Math.random(), .012, .02, .01, q); g.connect(this.fx); chiado(c, this.br, q, q + .05, filtro(c, 'highpass', 5000, .5, g), Math.random() * 2); } }
  buzina(tipo, p, t) { const c = this.c, gr = tipo === 4 || tipo === 5, f = gr ? 185 : tipo === 6 ? 520 : 390 + Math.random() * 60, n = Math.random() < .5 ? 1 : 2, d = gr ? .55 : n === 2 ? .10 : .34; for (let i = 0; i < n; i++) { const a = t + i * .17, g = c.createGain(); g.gain.setValueAtTime(.0001, a); g.gain.linearRampToValueAtTime(.11, a + .012); g.gain.setValueAtTime(.11, a + d); g.gain.linearRampToValueAtTime(.0001, a + d + .05); g.connect(pan(c, p, this.fx)); const lp = filtro(c, 'lowpass', 2400, .8, g); for (const r of [1, 1.26]) { const o = osc(c, 'square', f * r * 1.06, a, a + d + .1, lp); o.frequency.linearRampToValueAtTime(f * r * .88, a + d); } } }
  troca() { const c = this.c, t = c.currentTime; this.sopro(t, .07, 0, 1900, 700, .12, 2); }
  turbo() { const c = this.c; if (!c) return; const t = c.currentTime; this.sopro(t, .55, 0, 260, 5200, .55, .8); const g = c.createGain(); env(g, t + .02, .004, .95, .5, .05, .3, t + .3); g.connect(this.fx); const o = osc(c, 'sine', 120, t, t + 1.2, g); o.frequency.exponentialRampToValueAtTime(30, t + .7); }
  fimTurbo() { const c = this.c; if (!c) return; const t = c.currentTime; for (let i = 0; i < 4; i++) this.sopro(t + i * .075, .26 / (1 + i * .5), 0, 3400 - i * 300, 1500, .09, 2.4); this.sopro(t + .02, .25, 0, 2600, 240, .7, .7); }
  cheio() { const c = this.c; if (!c) return; const t = c.currentTime;[77, this.esc === ABERTA ? 82 : 80, 84, 89].forEach((m, i) => this.nota(m + this.desvio, t + i * S16, .13, (i - 1.5) * .3, .8)); }
  bairro() { const c = this.c; if (!c) return; const t = c.currentTime; this.sopro(t, .30, 0, 300, 1600, 1.1, .6); const q = this.desvio; this.nota(53 + q, t, .16, 0, 1.6); this.nota(60 + q, t + S16, .10, -.4, 1.4); this.nota(67 + q, t + S16 * 2, .10, .4, 1.4); }
  toque(v = 1) { const c = this.c; if (!c) return; const t = c.currentTime, g = c.createGain(); env(g, t, .0008, .13 * v, .025, .02, .02, t); g.connect(this.fx); osc(c, 'square', 1500, t, t + .06, filtro(c, 'bandpass', 2300, 2, g)); }
  tique(alto) { const c = this.c; if (!c) return; const t = c.currentTime, g = c.createGain(); env(g, t, .0006, .10, .012, .02, .01, t); g.connect(this.fx); osc(c, 'square', alto ? 1250 : 950, t, t + .04, filtro(c, 'bandpass', alto ? 1900 : 1400, 4, g)); }
  retrovisor(p) { const c = this.c; if (!c) return; const t = c.currentTime; this.sopro(t, .5, p, 3000, 900, .16, .8); this.vidro(t, .5, p, 7); }
  vidro(t, v, p, n) { const c = this.c; for (let i = 0; i < n; i++) { const q = t + Math.random() * .30 * (n / 8), g = c.createGain(); env(g, q, .0008, v * .16 * Math.random(), .07, .03, .06, q); g.connect(pan(c, F.clamp(p + Math.random() - .5, -1, 1), this.fx)); osc(c, 'sine', 2600 + Math.random() * 5200, q, q + .22, g); } }
  bate() { const c = this.c; if (!c) return; const t = c.currentTime; const g = c.createGain(); env(g, t, .001, 1.0, .5, .05, .4, t + .2); g.connect(this.fx); const ws = c.createWaveShaper(); ws.curve = rasga(3); ws.connect(g); const o = osc(c, 'sine', 160, t, t + 1.2, ws); o.frequency.exponentialRampToValueAtTime(28, t + .4); this.sopro(t, 1.1, 0, 1500, 240, .5, .4); this.vidro(t + .02, 1, 0, 26); this.sopro(t + .25, .22, 0, 4200, 2600, 1.3, 2);
    // a fita da música para
    for (const k in this.vol) { const s = this['f_' + k]; if (s) { s.playbackRate.cancelScheduledValues(t); s.playbackRate.setValueAtTime(1, t); s.playbackRate.linearRampToValueAtTime(.02, t + .9); } } if (this.radio) this.radio.fita(.02, .9); vaiJa(this.musica.gain, 0, t + .75); this.parada = true; }
  // nova corrida: a fita retoma de onde parou
  volta() {
    if (!this.c) return; const r = this.radio; if (r && r.deck) { const t = this.c.currentTime, g = this.musica.gain; if (this.parada) { this.parada = false; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(.8, t + .35); g.alvo_ = .8; } r.fita(1, .55); return; }
    if (r && !this.quer && this.falhas > 1) { this.falhas = 1; this.sintoniza(this.prevista()); } // ficou sem sinal: tenta de novo a cada corrida
    if (!this.parada) return; this.parada = false; const c = this.c; for (const k in this.vol) { try { this['f_' + k].stop(); } catch (e) { } this['f_' + k] = null; } this.vol = {}; this.t0 = c.currentTime + .05; this.musica.gain.cancelScheduledValues(c.currentTime); this.musica.gain.setValueAtTime(.8, c.currentTime); this.musica.gain.alvo_ = undefined; for (const k in this.buf) this.poe(k); }
};
// três laços de quatro segundos, somados amostra por amostra: melodia de karaokê, roda de samba e ficha de fliperama
const lojaBuf = (c, i) => {
  const sr = 22050, B0 = 60 / 130, n = Math.round(sr * B0 * 8), b = c.createBuffer(1, n, sr), d = b.getChannelData(0), R = F.sorte(90 + i), hz_ = m => 440 * Math.pow(2, (m - 69) / 12), toca = (t0, dur, f) => { const a = Math.round(t0 * sr), m = Math.round(dur * sr); for (let k = 0; k < m; k++) d[(a + k) % n] += f(k / sr, k / m); };
  if (i === 0) { for (const [q, m, l] of [[0, 72, 1], [1, 75, .5], [1.5, 77, .5], [2, 80, 1.4], [3.5, 77, .5], [4, 75, 1], [5, 72, .5], [5.5, 70, .5], [6, 72, 1.8]]) toca(q * B0, l * B0 * .95, (t, u) => { const v = hz_(m) * (1 + .006 * Math.sin(t * 34)); return .20 * Math.min(1, u * 14) * Math.min(1, (1 - u) * 5) * (Math.sin(6.283 * v * t) + .5 * Math.sin(12.566 * v * t) + .25 * Math.sin(18.85 * v * t)); }); for (let q = 0; q < 8; q++) { toca(q * B0, .16, t => .34 * Math.sin(6.283 * (52 * t + 3 * (1 - Math.exp(-t * 40)))) * Math.exp(-t * 18)); for (const m of [53, 60, 65]) toca((q + .5) * B0, .2, t => .06 * Math.sin(6.283 * hz_(m) * t) * Math.exp(-t * 9)); } }
  else if (i === 1) { const pad = 'x.ox.xo.x.ox.xox'; for (let q = 0; q < 32; q++) { const k = pad[q % 16], t0 = q * B0 / 4; toca(t0, .05, t => (R() - .5) * .16 * Math.exp(-t * 90)); if (k === 'x') toca(t0, .09, t => (R() - .5) * .30 * Math.exp(-t * 50)); if (k === 'o') toca(t0, .2, t => .30 * Math.sin(6.283 * (108 * t)) * Math.exp(-t * 16)); if (q % 8 === 0) toca(t0, .3, t => .42 * Math.sin(6.283 * 62 * t) * Math.exp(-t * 11)); } const ac = [[65, 69, 72], [67, 70, 74], [60, 64, 70], [65, 69, 72]]; for (let q = 0; q < 32; q++) if ('x..x..x.x..x.x..'[q % 16] === 'x') for (const m of ac[q >> 3]) toca(q * B0 / 4, .16, t => .10 * Math.sin(6.283 * hz_(m + 12) * t + 1.4 * Math.sin(6.283 * hz_(m + 12) * 2 * t)) * Math.exp(-t * 22)); for (let q = 0; q < 26; q++) { const f = 160 + R() * 180; toca(R() * B0 * 8, .16 + R() * .2, (t, u) => .035 * Math.sin(u * 3.14) * Math.sin(6.283 * f * t + 2 * Math.sin(6.283 * f * 3 * t))); } }
  else { const mel = [77, 80, 84, 89, 84, 80, 77, 75, 73, 77, 80, 85, 80, 77, 75, 72]; for (let q = 0; q < 32; q++) toca(q * B0 / 4, B0 / 4 * .8, (t, u) => .10 * Math.sign(Math.sin(6.283 * hz_(mel[q % 16] + (q > 15 ? 12 : 0)) * t)) * (1 - u)); for (let q = 0; q < 5; q++) { const t0 = R() * B0 * 7.5; toca(t0, .5, (t, u) => .08 * Math.sign(Math.sin(6.283 * (300 + 900 * u) * t)) * (1 - u)); } for (let q = 0; q < 16; q++) toca(q * B0 / 2, .04, t => (R() - .5) * .2 * Math.exp(-t * 70)); }
  let p = 0; for (let k = 0; k < n; k++) p = Math.max(p, Math.abs(d[k])); for (let k = 0; k < n; k++) d[k] *= .8 / p; return b;
};
const vaiJa = (p, v, t) => { p.cancelScheduledValues(0); p.setTargetAtTime(v, t, .12); p.alvo_ = undefined; };
F.BATIDA = B;
}
