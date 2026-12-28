// O rádio do carro: toca música pronta e deixa a cidade mexer nela.
//   luz     abafada com a cidade apagada, inteira com ela acesa
//   turbo   acelera 6% e estoura o grave
//   fita    a velocidade cai até parar (batida) ou fica lenta (fim da corrida)
window.FINO = window.FINO || {};
{
const F = FINO, PASTA = 'musica/', LUZ0 = 620;
const ganho = (c, v, para) => { const g = c.createGain(); g.gain.value = v; if (para) g.connect(para); return g; };
const filtro = (c, tipo, f, q, para) => { const x = c.createBiquadFilter(); x.type = tipo; x.frequency.value = f; x.Q.value = q; if (para) x.connect(para); return x; };

// o arquivo pode vir antes do primeiro toque; abrir (virar som) só depois, porque depende do aparelho de som
const vindo = new Map();
F.baixa = f => { let p = vindo.get(f.id); if (p) return p; p = fetch(PASTA + f.id + '.mp3').then(r => { if (!r.ok) throw new Error('resposta ' + r.status); return r.arrayBuffer(); }); vindo.set(f.id, p); p.catch(() => vindo.delete(f.id)); return p; };

F.Radio = class {
  constructor(c, saida) {
    this.c = c; this.abertas = new Map(); this.deck = null; this.pedido = 0; this.vel = 1;
    this.vol = ganho(c, 1, saida); this.limpo = ganho(c, 1, this.vol); this.sujo = ganho(c, 0, this.vol);
    const rasga = c.createWaveShaper(), curva = new Float32Array(1024); for (let i = 0; i < 1024; i++) curva[i] = Math.tanh((i / 512 - 1) * 2.4) / Math.tanh(2.4); rasga.curve = curva; rasga.connect(this.sujo);
    const sub = filtro(c, 'lowshelf', 115, .7, rasga); sub.gain.value = 9;
    this.abafa = filtro(c, 'lowpass', 20000, .5, this.limpo); this.abafa.connect(sub); this.magro = filtro(c, 'highpass', 10, .5, this.abafa);
  }
  // arquivo -> som pronto. Fica guardado até alguém chamar solta().
  abre(f) {
    let p = this.abertas.get(f.id); if (p) return p;
    p = F.baixa(f).then(ab => new Promise((ok, no) => { vindo.delete(f.id); setTimeout(() => no(new Error('o aparelho não abriu ' + f.id)), 12000); const q = this.c.decodeAudioData(ab, ok, no); if (q && q.then) q.then(ok, no); }));
    this.abertas.set(f.id, p); p.catch(() => this.abertas.delete(f.id)); return p;
  }
  // cada faixa aberta ocupa uns 60 MB: solta tudo que não for destas
  solta(...ids) { for (const k of [...this.abertas.keys()]) if (!ids.includes(k)) this.abertas.delete(k); }
  // troca a faixa. A que está tocando só sai quando a nova chega. Devolve false se outra foi pedida no meio.
  async toca(f, { pos = 0, entra = .03, sai = .6 } = {}) { const vez = ++this.pedido, buf = await this.abre(f); if (vez !== this.pedido) return false; this.poe(f, buf, pos, entra, sai); return true; }
  poe(f, buf, pos, entra, sai) {
    const c = this.c, t = c.currentTime + .02; this.tira(sai); const g = ganho(c, 0, this.magro), s = c.createBufferSource(); s.buffer = buf; s.connect(g); s.playbackRate.value = this.vel; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(f.ganho || 1, t + entra);
    const d = this.deck = { f, s, g, buf, pos, visto: t, acabou: false }; s.onended = () => { if (this.deck === d) { d.acabou = true; this.aoFim && this.aoFim(f); } }; s.start(t, pos);
  }
  tira(sai = .05) { const d = this.deck; if (!d) return; this.deck = null; d.s.onended = null; const t = this.c.currentTime; d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(d.g.gain.value, t); d.g.gain.linearRampToValueAtTime(0, t + sai); try { d.s.stop(t + sai + .02); } catch (e) { } }
  // segundos já tocados, contando a velocidade da fita
  get pos() { const d = this.deck; if (!d) return 0; const t = this.c.currentTime; if (t > d.visto) { d.pos += (t - d.visto) * d.s.playbackRate.value; d.visto = t; } return Math.min(d.pos, d.buf.duration); }
  get falta() { return this.deck ? this.deck.buf.duration - this.pos : 1e9; }
  // velocidade da fita, chegando em k segundos
  fita(v, k = .15) { this.vel = v; const d = this.deck; if (!d) return; this.pos; const p = d.s.playbackRate, t = this.c.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + k); }
  // só agenda quando o valor muda: agenda demais pesa em celular
  vai(p, v, k = .12) { if (Math.abs((p.alvo_ ?? 1e9) - v) < Math.max(.0015, Math.abs(v) * .012)) return; p.alvo_ = v; p.setTargetAtTime(v, this.c.currentTime, k); }
  // luz 0..1, turbo 0..1
  mexe(luz, turbo, k = .12) { this.vai(this.abafa.frequency, LUZ0 * Math.pow(32, F.clamp(luz, 0, 1)), k); this.vai(this.limpo.gain, 1 - .75 * turbo, k); this.vai(this.sujo.gain, .46 * turbo, k); }
};
}
