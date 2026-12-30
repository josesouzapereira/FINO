// A cidade nasce aos quarteirões de 48 m na frente do carro e some atrás dele.
// Aqui também mora a lei do jogo: a luz de cada pedaço da rua, que corre em ondas quando sai um fino.
window.FINO = window.FINO || {};
{
const F = FINO, Q = 48, NA_FRENTE = 11, ATRAS = 1;
const rgba = (u, o, c, a) => { u[o] = Math.min(255, c[0] * 255); u[o + 1] = Math.min(255, c[1] * 255); u[o + 2] = Math.min(255, c[2] * 255); u[o + 3] = Math.max(0, Math.min(255, a * 255)); };

// os quarteirões da largada, que todo mundo vê primeiro, foram escolhidos a dedo
F.ESCOLHA = { '-1': 1294, 0: 1454, 1: 1300, 2: 1129, 3: 1177, 4: 1287, 5: 1651 };
F.Cidade = class {
  constructor(G, poeFita) {
    this.G = G; this.poeFita = poeFita; const gl = G.gl; this.quart = new Map(); this.base = 0; this.modo = 'rua';
    const quadC = {vb: G.buffer(new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5])), attrs: [[0, 2, gl.FLOAT, false, 8, 0]]};
    // caixa dos prédios (sem fundo)
    const o = new F.Obra(); o.caixa(0, 0, 0, 1, 1, 1, [1, 1, 1, 0]); const cx = o.fecha(); const cubo = {vb: G.buffer(cx.dados), ib: cx.ib, n: cx.n, attrs: [[0, 3, gl.FLOAT, false, 28, 0], [1, 3, gl.FLOAT, false, 28, 12]]};
    const novo = (nome, max, passo, attrs, malha) => { const ab = new ArrayBuffer(max * passo), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, ab.byteLength, gl.DYNAMIC_DRAW); return {nome, max, passo, f: new Float32Array(ab), u: new Uint8Array(ab), b, n: 0, malha, vao: G.vao(malha, b, attrs, passo)}; };
    const Fl = gl.FLOAT, U = gl.UNSIGNED_BYTE;
    this.predios = novo('predio', 260, 44, [[2, 4, Fl, false, 0], [3, 4, Fl, false, 16], [4, 4, U, true, 32], [5, 4, U, true, 36], [6, 4, U, true, 40]], cubo);
    this.paineis = novo('painel', 620, 56, [[2, 4, Fl, false, 0], [3, 4, Fl, false, 16], [4, 4, Fl, false, 32], [5, 4, U, true, 48], [6, 4, U, true, 52]], quadC);
    this.halos = novo('brilho', 260, 48, [[2, 4, Fl, false, 0], [3, 4, Fl, false, 16], [4, 4, Fl, false, 32]], quadC);
    this.pecas = {}; const maximos = {cubo: 40, cuboLuz: 340, grade: 170, mureta: 170, poste: 60, suzuran: 90, torii: 4, varal: 30, tunel: 80, boca: 2, treliça: 3, viaduto: 3, mastro: 30, estai: 2, semaforo: 8, fiacao: 30, maquina: 60, outdoor: 10, varanda: 90, ar: 150, toldo: 60, canoparede: 60, letreiro: 1, garagem: 1, portico: 1, suporte: 150, ponto: 8, telefone: 14, banca: 8, bici: 40, lixo: 50, lixeira: 20, hidrante: 16, armario: 16, arvore: 60, vaso: 30, caixadagua: 24, antena: 40, roupa: 90, planta: 150, radar: 4, jato: 14, nicho: 14, calha: 150, margem: 26, trem: 8, capivara: 16, talude: 12, balizador: 40, heli: 1, banco: 16, placarua: 8, cavalete: 16, cao: 8, caco: 40, portao: 2, galpao: 1, elevador: 2, elevaBase: 1, elevaX: 1, elevaT: 1, bancada: 2, pneus: 6, estante: 4, tambor: 6};
    const alcance = {grade: 230, mureta: 260, maquina: 150, fiacao: 190, varanda: 170, ar: 130, toldo: 190, canoparede: 130, poste: 420, suzuran: 270, cubo: 500, suporte: 210, telefone: 120, bici: 110, lixo: 110, lixeira: 100, hidrante: 80, armario: 110, arvore: 260, vaso: 110, roupa: 130, planta: 90, calha: 220, nicho: 180, capivara: 130, talude: 360, balizador: 170, banco: 90, cavalete: 90, cao: 80, antena: 260, caixadagua: 300, ponto: 260, banca: 240}; this.alcance = alcance;
    for (const k in F.pecas) { const ob = new F.Obra(); F.pecas[k](ob); const m = ob.fecha(); this.pecas[k] = novo(k, maximos[k] || 10, 36, [[3, 4, Fl, false, 0], [4, 4, Fl, false, 16], [5, 4, U, true, 32]], {vb: G.buffer(m.dados), ib: m.ib, n: m.n, attrs: [[0, 3, Fl, false, 28, 0], [1, 3, Fl, false, 28, 12], [2, 4, U, true, 28, 24]]}); this.pecas[k].v0 = m; }
    { const od = new F.Obra(); F.domo(od); const q = od.fecha(), at = [[0, 3, Fl, false, 28, 0], [1, 3, Fl, false, 28, 12], [2, 4, U, true, 28, 24]], li = [[3, 4, Fl, false, 0], [4, 4, Fl, false, 16], [5, 4, U, true, 32]], corpo = leve => { const ob = new F.Obra(); F.gente(ob, leve); const m = ob.fecha(); return {vb: G.buffer(m.dados), ib: m.ib, n: m.n, attrs: at}; }, dm = {vb: G.buffer(q.dados), ib: q.ib, n: q.n, attrs: at};
      this.gente = novo('gente', 44, 36, li, corpo(0)); this.genteL = novo('gente de longe', 130, 36, li, corpo(1)); this.domo = {n: q.n, vao: G.vao(dm, this.gente.b, li, 36)}; this.domoL = {n: q.n, vao: G.vao(dm, this.genteL.b, li, 36)}; this.povo = []; }
    this.moveis = {}; for (const k of ['trem', 'heli', 'portao', 'caco', 'galpao', 'cubo', 'elevaX', 'elevaT']) this.moveis[k] = novo('movel ' + k, k === 'caco' ? 48 : k === 'cubo' ? 16 : 10, 36, [[3, 4, Fl, false, 0], [4, 4, Fl, false, 16], [5, 4, U, true, 32]], this.pecas[k].malha);
    // luz ao longo da rua: 128 células de 4,5 m
    this.N = 128; this.passo = 4.5; this.atras = 40; this.faixa = new Float32Array(this.N * 4 * 4); this.luz = new Float32Array(1024).fill(.5); this.ondas = [];
    this.tFaixa = G.textura(this.N, 4, gl.RGBA16F); this.tmp = {};
  }
  limpa() { this.quart.clear(); this.pronta = -1; }
  // célula absoluta da rua -> posição no anel de 1024
  cel(s) { return ((Math.floor(s / this.passo) % 1024) + 1024) % 1024; }

  quarteirao(n) { return this.cena(n, F.gera); }
  // um pedaço de cenário: fn recebe as ferramentas e põe as coisas no lugar
  cena(n, fn) {
    const ini = n * Q, l = F.lugar(ini + 1), R = F.sorte((F.ESCOLHA[n] ?? n) * 7919 + 13), P = [], S = [], H = [], K = [], Z = [], Y = []; const b = l.b;
    const g = {n, ini, fim: ini + Q, l, b, R, hw: s => F.via(s, this.tmp).hw,
      predio: (x, y, s, w, h, p, est, c1, c2, c3, vivo) => P.push([x, y, s, R(), w, h, p, est, c1, c2, c3, vivo]),
      neon: (nome, x, y, s, alt, vira, cl, cm, lim, costas) => { const t = F.letreiro(nome); if (!t) return; S.push([x, y + alt / 2, s, R(), alt * t.w / t.h, alt, vira === 0 ? costas ? -1 : 1 : 0, vira, t.uv, cl, t.chapa ? .25 : 0, cm, lim]); },
      cartaz: (nome, x, y, s, w, h, vira, forca, lim, tinta, quanto, giro, fundo) => { const lj = F.lojas[nome] || F.avulsas[nome], t = lj || F.cores[nome]; if (!t) return; const c = giro ? Math.cos(giro) : vira === 0 ? 1 : 0, q = giro ? Math.sin(giro) : vira; const it = [x, y + h / 2, s, R(), w, h, c, q, t.uv, [forca, quanto || 0, lj ? (fundo ? 1 : .7) : +fundo || 0], 1, tinta || [1, 1, 1], lim]; it.loja = !!lj; it.qual = nome; S.push(it); },
      halo: (x, y, s, tam, cor, forca, lim, pisca) => { if (forca) H.push([x, y, s, tam, cor, forca, lim, pisca || 0, R()]); },
      gente: (x, y, s, giro, esc, anda, corpo, cor, domo) => Z.push([x, y, s, giro, esc, anda, corpo, R(), cor, domo]), vapor: (x, s) => Y.push([x, s, R()]),
      peca: (nome, x, y, s, giro, sx, sy, sz, cor, lim, forca) => K.push([nome, x, y, s, giro, sx, sy, sz, R(), cor, lim, forca])};
    fn(g); return {n, P, S, H, K, Z, Y};
  }
  // o trabalho de um quarteirão novo dividido em quadros diferentes: num a fita de luz, noutro o próximo pedaço de rua, bem antes de ele aparecer
  folga(n) {
    if (this.modo !== 'rua') return; if (this.fitaDeve) { this.fitaDeve = 0; this.poeFita(n, this.quart); return; }
    if (this.espera > 0) { this.espera--; return; } const k = n + NA_FRENTE + 1; if (!this.quart.has(k)) this.quart.set(k, this.quarteirao(k));
  }
  atualiza(s) {
    const n = Math.floor(s / Q); if (this.pronta === n && this.modo === this.modoPronto) return this.folga(n); const andou = this.pronta === n - 1 && this.modo === this.modoPronto; this.pronta = n; this.modoPronto = this.modo; const at = this.nAtras || ATRAS;
    for (const k of [...this.quart.keys()]) if (k < n - at || k > n + NA_FRENTE + 1) this.quart.delete(k);
    this.base = (n - at) * Q; const B = this.base, gl = this.G.gl, lista = [];
    if (this.modo === 'rua') for (let k = n + NA_FRENTE; k >= n - at; k--) { if (!this.quart.has(k)) this.quart.set(k, this.quarteirao(k)); lista.push(this.quart.get(k)); }
    if (this.modo === 'rua' && this.poeFita) { if (andou) this.fitaDeve = 1; else { this.fitaDeve = 0; this.poeFita(n, this.quart); } } this.espera = 6;
    const extra = this.extra ? [this.extra] : []; const todos = [...lista, ...extra];
    const enche = (D, itens, fn) => { let i = 0; for (const it of itens) { if (i >= D.max) break; fn(it, i * D.passo / 4, i * D.passo); i++; } D.n = i; if (i) { gl.bindBuffer(gl.ARRAY_BUFFER, D.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.u, 0, i * D.passo); } };
    // prédios da frente para trás (a placa descarta o que está escondido); letreiros de trás para a frente
    const P = todos.flatMap(q => q.P).sort((a, b) => a[2] - b[2]);
    enche(this.predios, P, (p, f, u) => { const D = this.predios.f, U = this.predios.u; D[f] = p[0]; D[f + 1] = p[1]; D[f + 2] = p[2] - B; D[f + 3] = p[3]; D[f + 4] = p[4]; D[f + 5] = p[5]; D[f + 6] = p[6]; D[f + 7] = p[7]; rgba(U, u + 32, p[8], Math.min(1, p[11] * .8)); rgba(U, u + 36, p[9], 1); rgba(U, u + 40, p[10], 1); });
    const S = todos.flatMap(q => q.S).sort((a, b) => b[2] - a[2]);
    enche(this.paineis, S, (p, f, u) => { const D = this.paineis.f, U = this.paineis.u; D[f] = p[0]; D[f + 1] = p[1]; D[f + 2] = p[2] - B; D[f + 3] = p[3]; D[f + 4] = p[4]; D[f + 5] = p[5]; D[f + 6] = p[6]; D[f + 7] = p[7]; for (let i = 0; i < 4; i++) D[f + 8 + i] = p[8][i]; rgba(U, u + 48, p[9], p[10]); rgba(U, u + 52, p[11], p[12]); });
    enche(this.halos, todos.flatMap(q => q.H), (p, f) => { const D = this.halos.f; D[f] = p[0]; D[f + 1] = p[1]; D[f + 2] = p[2] - B; D[f + 3] = p[3]; D[f + 4] = p[4][0]; D[f + 5] = p[4][1]; D[f + 6] = p[4][2]; D[f + 7] = p[5]; D[f + 8] = p[6]; D[f + 9] = 1; D[f + 10] = p[7]; D[f + 11] = p[8]; });
    this.povo = todos.flatMap(q => q.Z || []).filter(z => z[2] - s < 175).sort((a, b) => a[2] - b[2]); this.sep = null; this.vapores = todos.flatMap(q => q.Y || []);
    const porNome = {}; for (const q of todos) for (const k of q.K) (porNome[k[0]] = porNome[k[0]] || []).push(k);
    for (const nome in this.pecas) { const D = this.pecas[nome], lim = this.alcance[nome] || 1e9, l = (porNome[nome] || []).filter(k => k[3] - s < lim + Q).sort((a, b) => a[3] - b[3]); enche(D, l, (p, f, u) => { const V = D.f; V[f] = p[1]; V[f + 1] = p[2]; V[f + 2] = p[3] - B; V[f + 3] = p[4]; V[f + 4] = p[5]; V[f + 5] = p[6]; V[f + 6] = p[7]; V[f + 7] = p[8]; const q = p[11] ? p[11] / .5 : 1; rgba(D.u, u + 32, q === 1 ? p[9] : p[9].map(v => v * q), p[10]); }); }
  }

  // a gente se divide em perto e longe a cada 8 m andados
  separa(s) {
    const k = Math.floor(s / 8); if (this.sep === k) return; this.sep = k; const gl = this.G.gl, B = this.base; for (const [D, a, b] of [[this.gente, k * 8 - 8, k * 8 + 40], [this.genteL, k * 8 + 40, 1e9]]) { let i = 0; for (const p of this.povo) { if (p[2] < a || p[2] >= b) continue; if (i >= D.max) break; const f = i * 9; D.f[f] = p[0]; D.f[f + 1] = p[1]; D.f[f + 2] = p[2] - B; for (let j = 3; j < 8; j++) D.f[f + j] = p[j]; rgba(D.u, i * 36 + 32, p[8], p[9]); i++; } D.n = i; if (i) { gl.bindBuffer(gl.ARRAY_BUFFER, D.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.u, 0, i * 36); } }
  }
  // l: {nome: [[x, y, s, giro, sx, sy, sz, cor, lim], ...]}
  move(l) { const gl = this.G.gl, B = this.base; for (const k in this.moveis) { const D = this.moveis[k], q = l && l[k] || []; let i = 0; for (const p of q) { if (i >= D.max) break; const f = i * 9, u = i * 36, V = D.f; V[f] = p[0]; V[f + 1] = p[1]; V[f + 2] = p[2] - B; V[f + 3] = p[3]; V[f + 4] = p[4]; V[f + 5] = p[5]; V[f + 6] = p[6]; V[f + 7] = (i * .37) % 1; rgba(D.u, u + 32, p[7] || [1, 1, 1], p[8] || 0); i++; } D.n = i; if (i) { gl.bindBuffer(gl.ARRAY_BUFFER, D.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D.u, 0, i * 36); } } }

  // ---- a lei: quanto mais fino, mais luz
  onda(s, forca) { this.ondas.push({s, r: 0, f: forca}); if (this.ondas.length > 8) this.ondas.shift(); }
  apaga(s) { this.ondas.length = 0; this.ondas.push({s, r: 0, f: -1}); }
  // alvo: luz da cidade 0..1; dt em segundos
  corre(dt, s, luz, turbo) {
    const N = this.N, p = this.passo, ini = Math.floor((s - this.atras) / p);
    for (const o of this.ondas) { const a = o.r; o.r += (o.f < 0 ? 210 : 330) * dt; for (let i = Math.floor((o.s + a - 20) / p); i <= (o.s + o.r) / p; i++) { const c = ((i % 1024) + 1024) % 1024, dist = i * p - o.s; if (dist > o.r || dist < a - 24) continue; if (o.f < 0) this.luz[c] = Math.min(this.luz[c], .0); else this.luz[c] = Math.min(1.35, this.luz[c] + o.f * Math.exp(-Math.max(dist, 0) / 330)); } }
    this.ondas = this.ondas.filter(o => o.r < 620);
    const v = this.tmp, apagando = this.ondas.some(o => o.f < 0) || luz <= 0;
    for (let i = 0; i < N; i++) {
      const si = (ini + i + .5) * p, c = (((ini + i) % 1024) + 1024) % 1024; F.via(si, v); const b = v.b, k = v.k, q = v.l.prox;
      // célula nova na frente nasce com a luz da vizinha
      if (this.ultima !== undefined && ini + i > this.ultima) this.luz[c] = this.luz[(c + 1023) % 1024];
      const min = v.luzMin, esc = (b.apagao ? 1 - k : 0) + (q.apagao ? k : 0), alvo = luz <= 0 ? 0 : (min + (1 - min) * luz) * (1 - .78 * esc) * (1 - .55 * turbo);
      const taxa = alvo > this.luz[c] ? 1.1 : (.75 + 1.5 * esc + 1.6 * turbo); if (!apagando || luz <= 0) this.luz[c] += (alvo - this.luz[c]) * (1 - Math.exp(-taxa * dt));
      const o = i * 4, T = this.faixa, mz = (x, y) => x + (y - x) * k;
      T[o] = this.luz[c]; T[o + 1] = v.hw; T[o + 2] = v.faixas; T[o + 3] = v.agua * (b.tunel ? 1 : this.molha ?? 1);
      const f1 = N * 4 + o; T[f1] = mz(b.lnev[0], q.lnev[0]); T[f1 + 1] = mz(b.lnev[1], q.lnev[1]); T[f1 + 2] = mz(b.lnev[2], q.lnev[2]); T[f1 + 3] = b.tunel && si > v.l.ini + 7 && si < v.l.fim - 100 ? 1 : 0;
      const f2 = N * 8 + o; T[f2 + 1] = b.passo; T[f2 + 3] = v.contra; const f3 = N * 12 + o; T[f3] = v.rio; T[f3 + 1] = b.elevado && si > v.l.ini + 10 && si < v.l.fim - 60 ? 1 : 0;
    }
    this.ultima = ini + N - 1; this.iniFaixa = ini * p;
    const gl = this.G.gl; this.G.livre(gl.TEXTURE_2D, this.tFaixa); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 4, gl.RGBA, gl.FLOAT, this.faixa);
  }
  acendeTudo(v) { this.luz.fill(v); this.ondas.length = 0; this.ultima = undefined; }
};
}
