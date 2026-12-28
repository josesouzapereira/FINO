// As regras do jogo, sem nada de tela: direção, trânsito, finos, luz, turbo e batida.
// Roda igual no celular e no teste automático (oficina/robo.js).
window.FINO = window.FINO || {};
{
const F = FINO, C = F.clamp;
F.FORCA = { topo: 1, arr: 1, vira: 1, turbo: 1 }; // o que o motor montado na oficina muda
let LARG = 1.86, COMP = 4.52, FATOR = 1; // medidas do carro escolhido e quanto vale cada ponto com ele
const VT = 20, VOLTA_CONTRA = -24; // velocidade do trânsito (m/s)
const TIPO = { SEDA: 0, TAXI: 1, HATCH: 2, VAN: 3, BAU: 4, ONIBUS: 5, MOTO: 6, PULGA: 7, CACAMBA: 8, BARCA: 9 };
const MED = [[4.62, 1.78], [4.62, 1.78], [3.86, 1.70], [4.80, 1.86], [8.35, 2.30], [11.7, 2.50], [2.06, .74], [3.32, 1.48], [4.78, 1.90], [5.26, 2.04]];
F.LIMITE_FINO = .95;
// une intervalos que se cruzam
const junta = L => { L.sort((a, b) => a[0] - b[0]); const o = [L[0].slice()]; for (const [a, b] of L) { const u = o[o.length - 1]; if (a <= u[1]) u[1] = Math.max(u[1], b); else o.push([a, b]); } return o; };

F.Regras = class {
  constructor(semente) { this.R = F.sorte(semente || 1); this.eventos = []; this.reinicia(); }
  reinicia(s0 = 0, luz = .45) {
    Object.assign(this, { s: s0, ini: s0, x: 1.75, v: 34, vx: 0, guina: 0, tempo: 0, luz, pronto: false, turboT: 0, turbo: 0, freio: 0, gas: 0, corrente: 0, corrT: 0, maiorCorrente: 0, pontos: 0, finos: 0, vaos: 0, melhor: null, viva: true, batidaT: 0, veic: [], proxG: s0 + 95, proxC: s0 + 200, alcanca: null, espelho: { e: true, d: true }, tensao: 0, raspa: 0, ultimoFino: { t: -9, lado: 0, cm: 0 }, contraM: 0, topo: 0, giro: 0, esterco: 0, turbos: 0 });
    this.lug = F.lugar(s0); this.eventos.length = 0; this.fila = [];
  }
  get dist() { return this.s - this.ini; }
  get dific() { return 1 - Math.exp(-this.dist / 5200); }
  ev(tipo, d) { this.eventos.push({ tipo, ...d }); }

  // ---------------------------------------------------------------- trânsito
  // O trânsito anda junto, a 72 km/h. Cada fileira nova só entra se sobrar um caminho que dá tempo de alcançar.
  faixas(s) { const l = F.lugar(s), v = F.via(s, this.tv = this.tv || {}), n = l.b.faixas; const c = []; for (let i = 0; i < n; i++) c.push(-l.b.hw + .6 + 3.5 * (i + .5)); return { l, n, c, hw: Math.min(v.hw, l.b.hw) }; }
  cria(tipo, x, s, o = {}) { const [c, l] = MED[tipo]; const v = { tipo, x, s, v: o.v ?? VT, dir: o.dir || 1, c, l, h: this.R(), x0: x, fase: this.R() * 6.28, freio: 0, seta: 0, guina: 0, rola: 0, min: 9, lado: 0, perto: false, foi: false, apagado: o.apagado || 0, troca: o.troca || null }; this.veic.push(v); return v; }
  carroDaVez(b) { const t = this.sorteia(b), r = this.R(), V = F.visitas; if (V && V.length && t !== TIPO.BAU && t !== TIPO.ONIBUS && t !== TIPO.TAXI && r < .72) return V[(r / .72 * V.length) | 0]; return t === TIPO.HATCH && r < .42 ? TIPO.PULGA : t === TIPO.SEDA && r < .24 ? TIPO.BARCA : t === TIPO.VAN && r < .5 ? TIPO.CACAMBA : t; }
  sorteia(b) { const r = this.R(); if (b.i === 3) return r < .22 ? TIPO.BAU : r < .32 ? TIPO.ONIBUS : r < .5 ? TIPO.VAN : r < .75 ? TIPO.SEDA : TIPO.HATCH; if (b.i === 0) return r < .32 ? TIPO.TAXI : r < .62 ? TIPO.SEDA : r < .82 ? TIPO.HATCH : r < .93 ? TIPO.VAN : TIPO.ONIBUS; if (b.i === 4) return r < .15 ? TIPO.ONIBUS : r < .3 ? TIPO.VAN : r < .6 ? TIPO.SEDA : r < .72 ? TIPO.TAXI : TIPO.HATCH; return r < .12 ? TIPO.VAN : r < .18 ? TIPO.BAU : r < .5 ? TIPO.SEDA : r < .66 ? TIPO.TAXI : TIPO.HATCH; }

  // devolve fileiras: [{dz, itens:[{tipo,x,...}]}]
  desenho(f) {
    const R = this.R, b = f.l.b, D = this.dific, dir = b.contramao, k0 = dir ? 2 : 0, n = f.n - k0, fx = i => f.c[k0 + i], jit = () => R.entre(-.32, .32), T = () => this.carroDaVez(b), leve = () => { const V = F.visitas, q = R(); if (V && V.length && q < .7) { const v = V[(q / .7 * V.length) | 0]; if (MED[v][0] < 4.9 && MED[v][1] < 2) return v; } return R.um([TIPO.SEDA, TIPO.TAXI, TIPO.HATCH, TIPO.PULGA]); };
    const op = [['solo', 3 - 2 * D], ['dupla', n > 2 ? 2.2 : 0], ['portao', n > 2 ? 1 + 1.6 * D : 0], ['parede', n > 2 ? .4 + 1.8 * D : 0], ['escada', 1 + D], ['fila', 1.1], ['corredor', n > 2 ? .6 + 1.3 * D : 0], ['muda', .5 + 1.5 * D], ['moto', b.i === 1 ? 2.4 : 1.1]];
    if (this.dist < 520) for (const o of op) if (!['solo', 'dupla', 'fila'].includes(o[0])) o[1] = 0; // primeiros segundos: rua mansa
    let t = op.reduce((a, o) => a + o[1], 0) * R(), q = 'solo'; for (const [nome, p] of op) { if ((t -= p) <= 0) { q = nome; break; } }
    const i = (R() * n) | 0, M = MED;
    if (q === 'dupla') { let j = (i + 1 + ((R() * (n - 1)) | 0)) % n; return [{ dz: 0, itens: [{ tipo: T(), x: fx(i) + jit() }] }, { dz: R.entre(0, 3), itens: [{ tipo: T(), x: fx(j) + jit() }] }]; }
    if (q === 'portao') { const a = T(), c = T(), vao = R.entre(2.95 - .42 * D, 3.5 - .5 * D), m = R.entre(fx(0) + 1.75, fx(n - 1) - 1.75); return [{ dz: 0, itens: [{ tipo: a, x: m - vao / 2 - M[a][1] / 2 }, { tipo: c, x: m + vao / 2 + M[c][1] / 2 }] }]; }
    if (q === 'parede') { const it = []; for (let j = 0; j < n; j++) if (j !== i) it.push({ tipo: T(), x: fx(j) + (j < i ? -.12 : .12) }); return [{ dz: 0, itens: it }]; }
    if (q === 'escada') { const s = R.chance(.5) ? 1 : -1, pas = R.entre(17, 24), out = []; for (let j = 0; j < Math.min(n, 4); j++) out.push({ dz: j * pas, itens: [{ tipo: leve(), x: fx(s > 0 ? j : n - 1 - j) + jit() }] }); return out; }
    if (q === 'fila') { const out = [], x = fx(i) + jit(); let z = 0; for (let j = 0; j < 3; j++) { const t = leve(); out.push({ dz: z, itens: [{ tipo: t, x: x + R.entre(-.08, .08) }] }); z += M[t][0] + R.entre(2.2, 3.4); } return out; }
    if (q === 'corredor') { const m = R.entre(fx(0) + 1.75, fx(n - 1) - 1.75), vao = R.entre(3.0 - .3 * D, 3.5 - .3 * D), out = [], q = 2 + (R() * 2 | 0); let z = 0; for (let j = 0; j < q; j++) { const a = leve(), c = leve(); out.push({ dz: z, itens: [{ tipo: a, x: m - vao / 2 - M[a][1] / 2 }, { tipo: c, x: m + vao / 2 + M[c][1] / 2 }] }); z += 4.6 + R.entre(3, 5); } return out; }
    if (q === 'muda' && n > 1) { const j = i === 0 ? 1 : i === n - 1 ? n - 2 : i + (R.chance(.5) ? 1 : -1); return [{ dz: 0, itens: [{ tipo: leve(), x: fx(i), troca: { para: fx(j), t: 0, d: R.entre(62, 92) } }] }]; }
    if (q === 'moto' && n > 1) { const k = Math.min(n - 2, i), out = [{ dz: 0, itens: [{ tipo: TIPO.MOTO, x: fx(k) + 1.75 }] }]; if (R.chance(.5)) out.push({ dz: R.entre(5, 9), itens: [{ tipo: TIPO.MOTO, x: fx(k) + 1.75 + R.entre(-.2, .2) }] }); if (R.chance(.4)) out.push({ dz: R.entre(10, 16), itens: [{ tipo: T(), x: fx((k + 2) % n) + jit() }] }); return out; }
    return [{ dz: 0, itens: [{ tipo: T(), x: fx(i) + jit() }] }];
  }
  // vãos livres de uma fileira para o centro do carro
  livres(itens, f) {
    const dir = f.l.b.contramao, a0 = (dir ? .25 : -f.hw) + LARG / 2 + .15, b0 = f.hw - LARG / 2 - .15, oc = []; for (const v of itens) { const l = MED[v.tipo][1]; let de = v.x, ate = v.x; if (v.troca) { de = Math.min(de, v.troca.para); ate = Math.max(ate, v.troca.para); } oc.push([de - l / 2 - LARG / 2 - .13, ate + l / 2 + LARG / 2 + .13]); }
    oc.sort((p, q) => p[0] - q[0]); const L = []; let a = a0; for (const [p, q] of oc) { if (p > a) L.push([a, Math.min(p, b0)]); a = Math.max(a, q); } if (a < b0) L.push([a, b0]); return L.filter(([p, q]) => q - p > .10);
  }
  povoa() {
    const t = this.tempo, rel = Math.max(25, (52 + 14 * this.dific) * Math.max(1, F.FORCA.topo) - VT); // quanto o jogador ganha do trânsito por segundo
    // sentido normal
    while (this.proxG + VT * t < this.s + 430) {
      const s = this.proxG + VT * t, f = this.faixas(s), resta = f.l.fim - s; let ok = false; const D = this.dific;
      // na emenda de dois bairros a rua muda de largura: só carro solto, na faixa que existe nos dois
      const emenda = resta < 130 || s - f.l.ini < 20;
      for (let tent = 0; tent < 14 && !ok; tent++) {
        const fil = emenda ? [{ dz: 0, itens: [{ tipo: TIPO.HATCH, x: this.R.entre(-1, 1) * Math.max(0, Math.min(f.hw, f.l.prox.hw) - 2) }] }] : this.desenho(f); if (emenda && this.R.chance(.35)) { ok = true; break; }
        let R0 = this.alcanca || [[-f.hw + 1, f.hw - 1]], zAnt = -(this.folga || 60), bom = true;
        for (const linha of fil) { const passo = Math.max(0, (linha.dz - zAnt)) / rel, al = Math.max(.25, (passo - .18) * 7.4), dil = R0.map(([a, b]) => [a - al, b + al]), L = []; for (const [p, q] of this.livres(linha.itens, f)) for (const [a, b] of dil) { const i0 = Math.max(p, a), i1 = Math.min(q, b); if (i1 - i0 > .08) L.push([i0, i1]); } if (!L.length) { bom = false; break; } R0 = junta(L); zAnt = linha.dz; }
        if (!bom) continue; ok = true; let fim = 0;
        for (const l of fil) for (const it of l.itens) { this.cria(it.tipo, it.x, s + l.dz + MED[it.tipo][0] / 2, { troca: it.troca ? { ...it.troca } : null, apagado: f.l.b.apagao && this.R.chance(.14) ? .9 : 0 }); fim = Math.max(fim, l.dz + MED[it.tipo][0]); }
        this.alcanca = R0; this.proxG += fim;
      }
      this.folga = F.mist(this.dist < 520 ? 88 : 74, 41, D) * this.R.entre(.86, 1.2) * (f.l.b.i === 1 ? .94 : 1) / (1 + .05 * f.l.volta); this.proxG += this.folga; if (!ok) this.alcanca = null;
    }
    // contramão do Minhocão
    if (this.proxC - VOLTA_CONTRA * -1 * t < this.s) this.proxC = this.s + 460 + VOLTA_CONTRA * -1 * t;
    while (this.proxC + VOLTA_CONTRA * t < this.s + 470) { const s = this.proxC + VOLTA_CONTRA * t, l = F.lugar(s); if (l.b.contramao && s > l.ini + 190 && s < l.fim - 120) { const f = this.faixas(s), i = this.R() < .5 ? 0 : 1; this.cria(this.carroDaVez(l.b), f.c[i] + this.R.entre(-.25, .25), s, { dir: -1, v: VOLTA_CONTRA }); if (this.R.chance(.16)) this.cria(TIPO.MOTO, f.c[1 - i] + this.R.entre(-.4, .4), s + 9, { dir: -1, v: VOLTA_CONTRA }); } this.proxC += this.R.entre(58, 120) - 26 * this.dific; }
  }

  // ---------------------------------------------------------------- um passo de dt segundos
  passo(dt, e) {
    this.tempo += dt; if (!this.viva) return this.passoBatida(dt);
    const l = this.lug = F.lugar(this.s), via = F.via(this.s, this.tw = this.tw || {}), hw = via.hw, D = this.dific, FO = F.FORCA, topo = (52 + 11 * D + 3 * l.volta) * FO.topo; this.topo = topo;
    // turbo
    if (e.turbo && this.pronto && this.turboT <= 0) { this.turboT = 4.4 * FO.turbo; this.pronto = false; this.turbos++; this.ev('turbo'); }
    if (this.turboT > 0) { this.turboT -= dt; if (this.turboT <= 0) this.ev('fimTurbo'); } const T = this.turboT > 0; this.turbo += ((T ? 1 : 0) - this.turbo) * (1 - Math.exp(-dt * (T ? 9 : 3.2)));
    // velocidade
    const gas = e.gas ? 1 : 0, fr = e.freio && !T ? 1 : 0; this.gas = gas; this.freio += (fr - this.freio) * (1 - Math.exp(-dt * 16)); const alvo = T ? topo + 29 : fr ? 19 : gas ? topo : 36, k = T ? 2.7 : fr ? 2.1 : gas ? .78 * FO.arr : .55; this.v += (alvo - this.v) * (1 - Math.exp(-k * dt));
    // direção: responde na hora, com um pouco de peso; a curva empurra para fora
    const lat = (5.4 + .078 * this.v) * FO.vira * C(e.vira, -1, 1); this.vx += (lat - this.vx) * (1 - Math.exp(-dt / (Math.abs(e.vira) > .02 ? .085 : .10))); const curva = F.curva(this.s) * l.b.curva; this.x += (this.vx - curva * Math.pow(this.v / 55, 1.2) * .62) * dt; this.s += this.v * dt; this.esterco += (C(e.vira, -1, 1) * .16 - this.esterco) * (1 - Math.exp(-dt * 12)); this.giro += this.v * dt / .342; this.guina += (Math.atan2(this.vx, this.v) * 1.25 - this.guina) * (1 - Math.exp(-dt * 11));
    // guarda-corpo: perdoa a vida, não perdoa a corrente
    const lim = hw - LARG / 2 - .05; if (Math.abs(this.x) > lim) { const sd = Math.sign(this.x), forte = this.raspa <= 0; this.x = sd * lim; if (this.vx * sd > 0) this.vx = -this.vx * .18; this.v -= Math.max(0, this.v - 24) * .55 * dt; this.raspa += dt; this.luz = Math.max(0, this.luz - .22 * dt); if (forte) this.ev('raspou', { lado: sd }); if (this.raspa > .12 && this.corrente) { this.corrente = 0; this.ev('perdeu', { por: 'grade' }); } this.raspando = sd; } else { this.raspa = Math.max(0, this.raspa - dt * 4); this.raspando = 0; }
    // luz da cidade
    this.luz -= dt * (T ? .30 : (gas ? .018 : .034) * l.b.queda ** .35); if (T) this.luz = Math.max(this.luz, .10); this.luz = C(this.luz, .0, 1); if (!this.pronto && !T && this.luz >= .995) { this.pronto = true; this.ev('pronto'); } if (this.pronto && this.luz < .62) { this.pronto = false; this.ev('esfriou'); }
    // corrente
    if (this.corrente > 0) { this.corrT -= dt; if (this.corrT <= 0) { this.corrente = 0; this.ev('perdeu', { por: 'tempo' }); } }
    this.contraM = l.b.contramao && this.x < -.4 ? 1 : 0; this.pontos += this.v * dt * .1 * (1 + this.contraM) * (T ? 2 : 1) * FATOR;
    this.povoa(); this.anda(dt); this.confere();
    const novo = F.lugar(this.s); if (novo.b !== l.b) { this.ev('bairro', { b: novo.b, volta: novo.volta }); if (!this.espelho.e || !this.espelho.d) { this.espelho.e = this.espelho.d = true; this.ev('retrovisor'); } }
  }
  anda(dt) {
    let ten = 0; const s = this.s;
    for (const v of this.veic) {
      v.s += v.v * dt; const d = v.s - s; if (v.tipo === TIPO.MOTO) { v.x = v.x0 + Math.sin(this.tempo * 1.3 + v.fase) * .16; v.rola = -Math.cos(this.tempo * 1.3 + v.fase) * .06; }
      if (v.dir < 0 && this.viva) { const q = F.lugar(v.s); if (!q.b.contramao || v.s < q.ini + 150) v.x -= 7.5 * dt; } // quem vem na contramão sai pela rampa antes do bairro começar
      const t = v.troca; if (t && !t.fim) { if (!t.lig && d < t.d + 34 && d > 0) { t.lig = true; v.seta = t.para > v.x0 ? 1 : -1; this.ev('seta', {}); } if (t.lig && d < t.d) { t.t += dt / 1.25; const k = C(t.t, 0, 1), q = k * k * (3 - 2 * k); v.x = v.x0 + (t.para - v.x0) * q; v.guina = (t.para - v.x0) * .055 * Math.sin(k * Math.PI); if (k >= 1) { t.fim = true; v.seta = 0; v.x0 = v.x; v.guina = 0; } } }
      // quem leva fechada freia
      if (v.sustoT > 0) { v.sustoT -= dt; v.freio = Math.min(1, v.freio + dt * 9); } else v.freio = Math.max(0, v.freio - dt * 4);
      if (Math.abs(d) < 26) { const g = Math.abs(v.x - this.x) - (v.l + LARG) / 2; ten = Math.max(ten, (1 - C(g / 1.6, 0, 1)) * (1 - C((Math.abs(d) - (v.c + COMP) / 2) / 16, 0, 1))); }
    }
    this.tensao += (ten - this.tensao) * (1 - Math.exp(-dt * 14)); if (this.veic.length && (this.limpaT = (this.limpaT || 0) + dt) > .25) { this.limpaT = 0; this.veic = this.veic.filter(v => v.s > s - 60 && v.s < s + 560 && v.x > -14); }
  }
  confere() {
    const perdao = this.turboT > 0 ? .10 : .04;
    for (const v of this.veic) {
      const dz = v.s - this.s, meia = (v.c + COMP) / 2 - .12, dx = v.x - this.x, g = Math.abs(dx) - (v.l + LARG) / 2, lado = dx > 0 ? 1 : -1;
      if (Math.abs(dz) < meia) {
        if (g < -perdao) {
          const pen = -g; // encostou de lado: vai o retrovisor. Pegou de frente: acabou.
          if ((v.perto && v.min > -perdao && pen < .34) || pen < .15) { const nome = lado > 0 ? 'd' : 'e'; if (this.espelho[nome] && !v.tocou) { this.espelho[nome] = false; v.tocou = true; this.ev('encostou', { lado, v }); this.corrente = 0; this.luz = Math.max(0, this.luz - .14); v.sustoT = 1.2; } else if (!v.tocou) return this.bate(v, lado); this.x -= lado * (pen + .03); this.vx = -lado * 2.4; v.min = 0; }
          else return this.bate(v, lado);
        }
        v.perto = true; if (g < v.min) { v.min = Math.max(g, 0); v.lado = lado; }
      } else if (v.perto && !v.foi && dz < 0) { v.foi = true; if (v.min < F.LIMITE_FINO && !v.tocou && this.v - v.v > 6) this.fino(v); }
    }
  }
  fino(v) {
    const cm = Math.max(1, Math.round(v.min * 100)), p = 1 - cm / (F.LIMITE_FINO * 100), T = this.turboT > 0; this.finos++; this.corrente++; this.corrT = 5; this.maiorCorrente = Math.max(this.maiorCorrente, this.corrente); if (this.melhor === null || cm < this.melhor) { this.melhor = cm; this.recorde = true; } else this.recorde = false;
    const mult = Math.min(6, 1 + (this.corrente - 1) * .25) * (T ? 2 : 1) * (v.dir < 0 ? 2 : 1) * FATOR, pts = Math.round((14 + 150 * Math.pow(p, 1.6)) * mult); this.pontos += pts; const ganho = .068 + .155 * Math.pow(p, 1.35); this.luz = C(this.luz + ganho * (T ? .5 : 1), 0, 1); if (T) this.turboT = Math.min(6, this.turboT + .28 + .35 * p); if (cm < 26) v.sustoT = .8;
    // dois finos ao mesmo tempo, um de cada lado: passou no vão
    const u = this.ultimoFino, duplo = this.tempo - u.t < .34 && u.lado === -v.lado; if (duplo) { this.vaos++; this.pontos += Math.round(120 * mult); this.luz = C(this.luz + .06, 0, 1); }
    this.ultimoFino = { t: this.tempo, lado: v.lado, cm }; this.ev('fino', { cm, lado: v.lado, p, pts, v, mult, vao: duplo ? cm + u.cm : 0, corrente: this.corrente, recorde: this.recorde && this.finos > 1, contramao: v.dir < 0 });
  }
  bate(v, lado) { this.viva = false; this.batidaT = 0; this.turboT = 0; this.turbo = 0; this.contra = v; const frente = Math.abs(v.x - this.x) < (v.l + LARG) / 2 - .5; this.rot = -lado * (frente ? 1.4 : 3.4) * (v.dir < 0 ? 1.5 : 1); this.vx = -lado * (frente ? 2.2 : 4.2); this.vBat = this.v; const vr = this.v; this.v = v.dir < 0 ? this.v * .18 : Math.max(v.v + 4, this.v * .42); v.v = v.dir < 0 ? v.v * .2 : v.v + (vr - v.v) * .38; v.vxB = lado * 2.2; v.batido = true; v.freio = 1; this.ev('bateu', { v, lado, vel: vr }); }
  passoBatida(dt) {
    this.batidaT += dt; const hw = F.via(this.s, this.tw).hw - 1.0; this.v *= Math.exp(-dt * 1.05); this.s += this.v * dt; this.x += this.vx * dt; this.vx *= Math.exp(-dt * 1.5); if (Math.abs(this.x) > hw) { this.x = Math.sign(this.x) * hw; this.vx *= -.35; this.rot *= .6; } this.guina += this.rot * dt; this.rot *= Math.exp(-dt * 1.25); this.giro += this.v * dt / .342; this.freio = 1; this.luz = 0; this.tensao *= Math.exp(-dt * 3);
    for (const v of this.veic) { if (v.batido) { v.v *= Math.exp(-dt * .9); v.x += (v.vxB || 0) * dt; v.vxB *= Math.exp(-dt * 1.4); v.guina += (v.vxB || 0) * .12 * dt * 3; const q = F.via(v.s, this.tw).hw - v.l / 2; v.x = C(v.x, -q, q); } else if (v.dir > 0 && v.s < this.s + 30 && v.s > this.s - 60) { v.v += (Math.max(0, (v.s - this.s) * .3) - v.v) * (1 - Math.exp(-dt * 1.6)); v.freio = 1; } v.s += v.v * dt; }
  }
};
F.MED = MED; F.TIPO = TIPO; F.LARG = LARG; F.COMP = COMP;
F.medidas = K => { F.LARG = LARG = K.larg; F.COMP = COMP = K.comp; FATOR = K.fator; };
}
