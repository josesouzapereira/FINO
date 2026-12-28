// A vida da rua: o tempo que muda, o vento do fino, trem, helicóptero, faísca de transformador, radar,
// farol de quem ficou para trás, pingo na lente, limpador, raspão, amassado, a medida no vão e a foto do passe mais fino.
// Nada aqui mexe na direção nem nas regras: só no que se vê e se ouve.
window.FINO = window.FINO || {};
{
const F = FINO, M = F.mist, C = F.clamp, mole = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k)), calmo = matchMedia('(prefers-reduced-motion:reduce)');
F.Vida = class {
  constructor(J) { this.J = J; this.zera(); }
  zera() { Object.assign(this, { chuva: 1, neblina: 1, vento: .2, molha: 1, onda: null, tras: { x: 0, s: -99, f: 0, l: 0 }, alto: null, raspa: [0, 0], amassa: null, cacos: [], cotas: [], trem: null, tremT: 1.5 + Math.random() * 3, heli: null, heliT: 7 + Math.random() * 8, aviao: null, aviaoT: 3, zap: null, zapT: 1.6, radarN: null, flash: 0, olhar: 0, limp: 0, gotas: [], marca: null, marcaT: null, fotoCm: null, junta: null, vapor: 0, multas: 0, sorte: Math.random() * 9999 | 0, tAnt: null }); }
  // o tempo por trecho: 620 m de cada vez, o primeiro sempre com a chuva da casa
  tempoDe(s) { const n = Math.floor((s - this.J.R.ini) / 620); if (n < 1) return 1; const r = F.sorte(this.sorte * 131 + n * 7717)(); return r < .28 ? .32 : r < .52 ? 1.5 : r < .76 ? 0 : 1; }

  // purga do nitro: um sopro branco quando o turbo abre; na garagem, de tempo em tempo, só para mostrar
  purgando(dt) {
    const J = this.J, R = J.R, n = J.visual && J.visual.nitro, gar = J.estado === 'garagem'; if (n !== this.pgTipo) { this.pgTipo = n; this.pgt = .25; } this.pgt = (this.pgt || 0) - dt;
    if (n && (gar ? J.ultCat === 'nitro' && this.pgt < 0 : J.estado === 'corrida' && R.turbo > .30 && (this.pgAnt || 0) <= .30)) { this.purga = { t: 0, tipo: n }; this.pgt = 2.6; if (J.som.purga) J.som.purga(gar ? .6 : 1); } this.pgAnt = R.turbo; if (this.purga && (this.purga.t += dt) > 1.75) this.purga = null;
  }
  bicos(K, tipo) { const E = F.encaixe(K.id), h = K.larg / 2, c = [.40, E.yp + .02, E.zcw + .12, .30, 1, -.18], l = [h - .03, .60, K.frente[1] - .58, .95, .55, -.20], t = [.36, .50, -K.comp / 2 + .02, .22, .95, -.55]; return (tipo === 'capo' ? [c] : tipo === 'lados' ? [l] : tipo === 'tras' ? [t] : [c, l]).flatMap(q => [q, [-q[0], q[1], q[2], -q[3], q[4], q[5]]]); }
  passo(dt, d) {
    this.purgando(dt);
    const J = this.J, R = J.R, est = J.estado, corr = est === 'corrida' || est === 'indo', b = R.lug.b, c = J.pintor.cidade, tun = b.tunel && R.s > R.lug.ini && R.s < R.lug.fim - 100, S = J.som;
    // clima
    const alvo = corr ? this.tempoDe(R.s) : est === 'abertura' ? 1 : this.alvo ?? 1; this.alvo = alvo; this.chuva = mole(this.chuva, alvo, d, .50); this.neblina = mole(this.neblina, tun ? 1.15 : alvo < .1 ? 1.85 : alvo < .5 ? 1.35 : alvo > 1.2 ? 1.4 : 1, d, .40); this.vento = mole(this.vento, alvo > 1.2 ? 1 : .22, d, .5); this.molha = mole(this.molha, alvo > .2 ? 1 : .60, d, alvo > .2 ? .5 : .07); c.molha = this.molha;
    if (corr && this.tAnt !== null && this.tAnt !== alvo && !b.tunel) { if (alvo === 0) this.disse = 'A chuva parou.'; } this.tAnt = alvo;
    if (this.onda) this.onda.t += d; this.flash *= Math.exp(-dt * 7);
    // farol de quem ficou para trás, e o farol alto de quem levou o fino
    { let q = null, dm = 48; for (const v of R.veic) { const k = R.s - v.s; if (v.dir > 0 && k > 3 && k < dm) { dm = k; q = v; } } const t = this.tras; if (this.alto) { const a = this.alto; a.t += d; const v = a.v, k = R.s - v.s; if (a.t > .95 || k > 75) { this.alto = null; t.l = 0; } else if (k > 2.5) { const p = (a.t > .16 && a.t < .30) || (a.t > .42 && a.t < .62); t.l = p ? 1.9 * Math.exp(-k / 70) : 0; t.x = v.x; t.s = v.s + v.c / 2; } } else if (q) { t.x = q.x; t.s = q.s + q.c / 2; t.f = mole(t.f, .34 * Math.exp(-dm / 26), d, 6); } if (!q && !this.alto) t.f = mole(t.f, 0, d, 4); if (!this.alto) t.l = 0; }
    // motorista: olha para o lado do carro que está passando, senão para onde vira
    { let al = -(R.esterco || 0) * 1.6; for (const v of R.veic) if (Math.abs(v.s - R.s) < 7 && Math.abs(v.x - R.x) < 3.4) al = Math.sign(v.x - R.x) * .85; this.olhar = mole(this.olhar, C(al, -.9, .9), d, 7); }
    if (R.raspando && est === 'corrida') { const i = R.raspando > 0 ? 1 : 0; this.raspa[i] = Math.min(1, this.raspa[i] + d * .6); }
    this.limp += d * (this.chuva * (tun ? 0 : 1) > 1.2 ? 7.4 : 4.2) * (this.chuva > .12 || Math.abs(Math.sin(this.limp)) < .96 ? 1 : 0);
    for (const q of this.cotas) q.t += d; this.cotas = this.cotas.filter(q => q.t < .75);
    if (corr && d > 0) { this.passa(d, b, tun); this.trilho(d, b); this.voa(d, b, tun); this.estala(d, b); this.fiscal(b); }
    this.pinga(dt, corr && !tun ? this.chuva * (this.viaChuva ?? 1) : 0, R.v);
    // junta da pista: no elevado e na ponte, um baque a cada 30 m
    if (corr && (b.elevado || b.rio)) { const j = Math.floor(R.s / (b.elevado ? 30 : 48)); if (this.junta !== null && j !== this.junta && (b.elevado || Math.abs(R.s - R.lug.ini - b.comp * .46) < 110)) { J.sacode = Math.max(J.sacode || 0, .16); S.junta && S.junta(R.v); } this.junta = j; } else this.junta = null;
    if (this.amassa) { const a = this.amassa; a.f = mole(a.f, a.alvo, dt, 13); a.t += dt; this.vapor = F.suave(.5, 2.2, a.t); } for (const k of this.cacos) { k.vy -= 9.8 * d; k.x += k.vx * d; k.y += k.vy * d; k.s += k.vs * d; k.g += k.vg * d; if (k.y < .03) { k.y = .03; k.vy = Math.abs(k.vy) * .32; k.vx *= .62; k.vs *= .72; k.vg *= .6; } }
  }
  // loja mais perto de cada lado: é dela que vaza a música
  passa(d, b, tun) { const J = this.J, R = J.R, c = J.pintor.cidade; if ((this.tLoja = (this.tLoja || 0) - d) > 0) return; this.tLoja = .12; const som = { karaoke: 1, boteco: 2, fliper: 3, discos: 1, locadora: 0 }, q = c.quart.get(Math.floor(R.s / 48)), v = [0, 0, 0]; if (q && !tun) for (const p of q.S) if (p.qual && som[p.qual]) { const k = Math.exp(-Math.abs(p[2] - R.s) / 11) * (J.R.luz > p[12] ? 1 : .15); if (k > Math.abs(v[som[p.qual] - 1])) v[som[p.qual] - 1] = k * Math.sign(p[0]); } this.lojas = v; }
  trilho(d, b) {
    const R = this.J.R; if (!b.rio) { this.trem = null; this.tremT = 1; return; } const t = this.trem; if (!t) { if ((this.tremT -= d) < 0) { const vai = Math.random() < .55; this.trem = { s: R.s + (vai ? -190 : 480), v: vai ? 66 : -24 }; this.tremT = 7 + Math.random() * 9; } return; } t.s += t.v * d; if (t.s < R.s - 260 || t.s > R.s + 620) this.trem = null;
  }
  voa(d, b, tun) {
    const R = this.J.R, S = this.J.som; const a = this.aviao; if (!a) { if ((this.aviaoT -= d) < 0) { const l = Math.random() < .5 ? 1 : -1; this.aviao = { x: -l * 330, vx: l * 21, y: 150 + Math.random() * 50, t: 0 }; this.aviaoT = 14 + Math.random() * 14; } } else { a.t += d; a.x += a.vx * d; if (Math.abs(a.x) > 360) this.aviao = null; }
    const pode = (b.i === 0 || b.apagao || b.rio) && !tun, h = this.heli; if (!h) { if (pode && (this.heliT -= d) < 0) { this.heli = { l: Math.random() < .5 ? 1 : -1, t: 0, d: 15, f: Math.random() * 6 }; this.heliT = 26 + Math.random() * 22; } return; } h.t += d; const k = h.t / h.d; if (k > 1 || !pode) { this.heli = null; S.heli && S.heli(0, 0); return; }
    h.x = h.l * M(-85, 85, k); h.y = 46 + 5 * Math.sin(h.t * .6); h.s = R.s + 104 + 26 * Math.sin(h.t * .37 + h.f); const hw = b.hw; h.gx = C(h.x * .22 + Math.sin(h.t * 1.25) * hw * .75, -hw - 3, hw + 3); h.gs = R.s + 44 + 24 * Math.sin(h.t * .83 + h.f); h.forca = F.suave(0, .10, k) * F.suave(1, .90, k); S.heli && S.heli(h.forca * .8, C(h.x / 85, -1, 1));
  }
  estala(d, b) { // transformador no poste: só no Apagão
    const J = this.J, R = J.R; if (!b.apagao) { this.zap = null; return; } if (!this.zap) { if ((this.zapT -= d) < 0) { const k = Math.ceil((R.s + 34 + Math.random() * 70) / 28), s = k * 28 + 9; this.zap = { x: b.hw + 3.5, y: 6.9, s, t: 0 }; this.zapT = 2.2 + Math.random() * 3.6; J.solta(b.hw + 3.4, 6.9, s, 60, 1, 1.15); J.som.zap && J.som.zap(.6); } return; } this.zap.t += d; if (this.zap.t < .5 && Math.random() < d * 40) J.solta(this.zap.x, this.zap.y, this.zap.s, 7, Math.random() < .5 ? 1 : -1, .8); if (this.zap.t > .75) this.zap = null;
  }
  fiscal(b) { const J = this.J, R = J.R, n = Math.floor(R.s / 48), p = b.i === 0 ? F.radares(n) : null; if (p === null || R.s < p || this.radarN === n) return; this.radarN = n; if (R.v < 17) return; this.flash = 1; this.radarS = p; J.som.radar && J.som.radar(); if (!this.multas++) J.tela.aviso('Radar', `${Math.round(R.v * 3.6)} km/h numa via de 60.`, null, 1.5); }
  // pingo na lente: gruda, cresce, e a velocidade empurra para fora
  pinga(dt, forca, v) {
    const G = this.gotas; if (forca > .10 && dt > 0 && !calmo.matches) { this.gt = (this.gt || 0) + dt * (1.5 + 5.5 * forca); while (this.gt > 1) { this.gt--; if (G.length > 34) break; const a = Math.random() * 6.283, r = .33 + Math.random() * .30; if (Math.abs(Math.cos(a) * r) < .20 && Math.sin(a) < 0) continue; G.push({ x: .5 + Math.cos(a) * r * 1.05, y: .52 + Math.sin(a) * r, r: .005 + Math.pow(Math.random(), 3) * .015, t: 0, cola: .25 + Math.random() * .9, vida: 1.6 + Math.random() * 1.8, k: Math.random() }); } }
    for (const g of G) { g.t += dt; if (g.t > g.cola) { const dx = g.x - .5, dy = g.y - .55, l = Math.hypot(dx, dy) || 1, q = (.05 + .0085 * v) * Math.min(1, (g.t - g.cola) * 2.2) * (.6 + g.k); g.vx = dx / l * q; g.vy = dy / l * q - .03; g.x += g.vx * dt; g.y += g.vy * dt; g.r *= Math.exp(-dt * .5); g.esticada = 1 + q * 2.6; g.ang = Math.atan2(g.vy, g.vx * 2.1) - Math.PI / 2; } } this.gotas = G.filter(g => g.t < g.vida && g.x > -.05 && g.x < 1.05 && g.y > -.08 && g.y < 1.08 && g.r > .0025);
  }

  // ---------------------------------------------------------------- acontecimentos
  fino(e) { const R = this.J.R; this.onda = { s: R.s, t: 0, f: .22 + .78 * e.p, lado: e.lado }; if (e.v && e.v.dir > 0) this.alto = { v: e.v, t: 0 }; if (!e.v) return; this.cotas.push({ lado: e.lado, cm: e.cm, t: 0 }); if (this.cotas.length > 3) this.cotas.shift(); if (this.fotoCm === null || e.cm < this.fotoCm) { if (this.marcaT && this.marcaT.v === e.v) { this.fotoCm = e.cm; this.marca = { ...this.marcaT, cm: e.cm, onde: R.lug.b.nome, vel: Math.round(R.v * 3.6) }; this.J.pintor.guardaFoto(); } } }
  encostou(e) { const i = e.lado > 0 ? 1 : 0; this.raspa[i] = Math.min(1, this.raspa[i] + .5); }
  bateu(e) {
    const J = this.J, R = J.R, K = J.K, fr = e.v.dir < 0 || Math.abs(e.v.x - R.x) < 1.25, l = e.lado; this.amassa = { x: l * (fr ? K.larg * .22 : K.larg * .46), z: fr ? K.comp / 2 - .12 : Math.min(K.comp * .30, 1.3), f: 0, alvo: fr ? 1 : .8, t: 0, sem: Math.random() * 9 }; if (!fr) { const i = l > 0 ? 1 : 0; this.raspa[i] = Math.max(this.raspa[i], .7); } const p = J.visual.pinta;
    for (let i = 0; i < 34; i++) { const t = Math.random(), cor = t < .34 ? p.map(v => v + .012) : t < .60 ? [.02, .02, .022] : t < .78 ? [.45, .47, .50] : t < .9 ? [.30, .012, .02] : [.55, .62, .66], e_ = .05 + Math.pow(Math.random(), 2) * .26; this.cacos.push({ x: R.x + this.amassa.x + (Math.random() - .5) * .5, y: .35 + Math.random() * .6, s: R.s + this.amassa.z + (Math.random() - .5) * .7, vx: -l * 1.5 + (Math.random() - .5) * 7, vy: 1.5 + Math.random() * 4.5, vs: R.v * (.35 + Math.random() * .75), g: Math.random() * 6, vg: (Math.random() - .5) * 18, e: [e_, e_ * (.3 + Math.random() * .5), e_ * (.5 + Math.random())], cor }); }
  }

  // ---------------------------------------------------------------- entrega ao pintor
  poe(E) {
    const J = this.J, R = J.R, c = E.cam, est = J.estado, gar = est === 'garagem', b = R.lug.b, H = J.halos, viv = est === 'corrida' || est === 'indo'; this.viaChuva = E.chuva; E.chuva *= gar ? 0 : this.chuva;
    E.clima = { chuva: E.chuva, neblina: gar ? 1 : this.neblina, vento: gar ? .1 : this.vento * (Math.sin(J.t * .7) * .4 + .6), guia: gar ? 0 : this.molha * C(this.chuva * 1.3, .25, 1) }; E.molhado = gar ? 0 : Math.max(E.chuva, this.viaChuva * .5 * this.molha); E.onda = this.onda; E.tras = gar || est === 'abertura' ? null : this.tras; E.raspa = this.raspa; E.limpador = this.limp; E.olhar = gar ? 0 : est === 'abertura' ? .35 * Math.sin(J.t * .5) : this.olhar; E.volante = R.esterco || 0; if (this.amassa) E.amassa = [this.amassa.x, this.amassa.z, this.amassa.f, this.amassa.sem]; E.fimT = this.amassa ? this.amassa.t : 0; E.gotas = this.gotas; E.fios = E.fios || []; E.nuvens = []; const m = E.moveis = E.moveis || {};
    if (this.trem && b.rio) { const x = -(b.hw + 50) - 2.9; m.trem = [-2, -1, 0, 1, 2, 3].map(i => [x, 1.9, this.trem.s + i * 22.2, 0, 1, 1, 1, [1, 1, 1], 0]); H.push({ x, y: 3.4, s: this.trem.s + (this.trem.v > 0 ? 78 : -56), t: 3.2, c: [1, .95, .8], f: 3.4 }); }
    const h = this.heli; if (h && h.x !== undefined) { m.heli = [[h.x, h.y, h.s, h.l > 0 ? Math.PI / 2 + .3 : -Math.PI / 2 - .3, 1, 1, 1, [1, 1, 1], 0]]; E.holofote = { x: h.x, y: h.y - 1.3, s: h.s, f: h.forca, gx: h.gx, gs: h.gs, r: 4.6 }; H.push({ x: h.x, y: h.y - 1.2, s: h.s, t: 2.6, c: [.85, .93, 1], f: 3 * h.forca }); if (J.t * 1.6 % 1 < .18) H.push({ x: h.x, y: h.y + 1.2, s: h.s, t: 2.0, c: [1, .05, .03], f: 4 }); }
    const a = this.aviao; if (a && !gar && !b.tunel) { const s = R.s + 420; H.push({ x: a.x, y: a.y, s, t: 1.5, c: [.9, .95, 1], f: (a.t * .9 % 1) < .12 ? 6 : .7 }, { x: a.x - Math.sign(a.vx) * 9, y: a.y, s, t: 1.2, c: [1, .06, .04], f: 1.6 }); }
    const z = this.zap; if (z && z.t < .75) { const f = Math.random() < .7 ? 5.5 * Math.exp(-z.t * 3) : .4; H.push({ x: z.x, y: z.y, s: z.s, t: 5.5, c: [.55, .75, 1], f }, { x: z.x, y: z.y, s: z.s, t: 1.2, c: [.9, .95, 1], f: f * 1.5 }); E.clarao = Math.max(E.clarao, .05 * f / 5.5); }
    if (this.flash > .02 && viv) { E.claro = (E.claro || 1) + this.flash * 1.5; const hw = b.hw; for (const l of [-1, 1]) H.push({ x: l * (hw + .85), y: 4.55, s: this.radarS, t: 2.2, c: [1, 1, 1], f: 11 * this.flash }); }
    for (const q of this.cotas) { // a medida, desenhada no vão como cota de projeto
      const k = Math.min(1, q.t * 16), s = Math.min(1, (.75 - q.t) * 4), x0 = R.x + q.lado * F.LARG / 2, x1 = x0 + q.lado * q.cm / 100 * k, y = .98, d = R.s - .35, T = .9 * s + 50, W = 2.4; E.fios.push([x0, y, d, x1, y, d, W, T], [x0, y - .17, d, x0, y + .17, d, W, T], [x1, y - .17, d, x1, y + .17, d, W, T], [x1, y + .17, d, x1 + q.lado * .42 * k, y + .60 * k, d, W * .8, T], [x1 + q.lado * .42 * k, y + .60 * k, d, x1 + q.lado * (.42 + .5 * k), y + .60 * k, d, W * .8, T]); }
    if (this.cacos.length) m.caco = this.cacos.map(k => [k.x, k.y, k.s, k.g, k.e[0], k.e[1], k.e[2], k.cor, 0]);
    if (this.purga && J.K) { const { t, tipo } = this.purga, q = this.bicos(J.K, tipo), co = Math.cos(gar ? 0 : R.guina), si = Math.sin(gar ? 0 : R.guina), N = q.length > 2 ? 9 : 13, L = 1; for (const [x, y, z, dx, dy, dz] of q) for (let i = 0; i < N; i++) { const a = t - i / N * .72; if (a < 0 || a > L) continue; const p = 1 - Math.exp(-a * 3.4), X = x + dx * p * 1.35 + Math.sin(i * 5.1) * .16 * a, Y = y + dy * p * 1.35 + .20 * a, Z = z + dz * p * 1.35 - (gar ? 0 : a * a * 6.5), f = Math.pow(1 - a / L, 1.5) * Math.min(1, a * 16) * 1.25; E.nuvens.push([R.x + X * co + Z * si, Y + (gar ? J.ergue || 0 : 0), R.s - X * si + Z * co, .06 + .62 * p, .60 * f, .64 * f, .74 * f, i * .37 + x]); } }
    if (this.vapor > .02) { const am = this.amassa, co = Math.cos(R.guina), si = Math.sin(R.guina), px = R.x + (am.x * .3) * co + (J.K.comp / 2 - .5) * si, ps = R.s - (am.x * .3) * si + (J.K.comp / 2 - .5) * co; for (let i = 0; i < 9; i++) { const t = (J.t * .32 + i / 9) % 1, f = Math.sin(t * Math.PI) * .20 * this.vapor; E.nuvens.push([px + Math.sin(i * 7 + t * 4) * .25 + t * .5, .8 + t * 2.4, ps + Math.cos(i * 5) * .2, .28 + t * .95, .55 * f, .50 * f, .52 * f, i * .37]); } }
    if ((est === 'abertura' || (viv && R.v < 9)) && J.K) { const e = J.K.esc; for (let i = 0; i < 6; i++) { const t = (J.t * .55 + i / 6) % 1, f = Math.sin(t * Math.PI) * .10; for (const l of Math.abs(e[0]) < .03 ? [0] : [-1, 1]) E.nuvens.push([R.x + l * e[0] + Math.sin(i * 3 + t * 3) * .05, e[1] + .05 + t * .35, R.s + e[2] - .1 - t * .8, .10 + t * .34, .60 * f, .36 * f, .44 * f, i * .31 + l * .2]); } }
    // a foto: enquanto um carro passa colado, guarda o quadro; se o fino for o melhor, ele fica
    J.pintor.querFoto = false; if (est === 'corrida' && R.viva) for (const v of R.veic) { const dz = v.s - R.s, g = Math.abs(v.x - R.x) - (v.l + F.LARG) / 2; if (g < .95 && Math.abs(dz) < (v.c + F.COMP) / 2 * .72 && (this.fotoCm === null || g * 100 < this.fotoCm + 6)) { const l = Math.sign(v.x - R.x), x0 = R.x + l * F.LARG / 2, x1 = v.x - l * v.l / 2; J.pintor.querFoto = true; this.marcaT = { v, a: [x0, .85, R.s - .4], b: [x1, .85, R.s - .4], lado: l, pos: null }; break; } }
  }
  // depois de desenhar: onde a medida caiu na foto
  depois() { const m = this.marcaT, J = this.J; if (J.pintor.querFoto && m) { const W = J.tela.W, H = J.tela.H, p = J.tela3d(...m.a), q = J.tela3d(...m.b); m.pos = [p[0] / W, p[1] / H, q[0] / W, q[1] / H]; } }
};
}
