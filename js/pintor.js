// O pintor: recebe o estado do jogo e desenha um quadro.
// 1) cidade de ponta-cabeça (reflexo)  2) borrão vertical  3) cena  4) brilho  5) tela final
window.FINO = window.FINO || {};
{
const F = FINO, S = F.sombra, m4 = F.m4;
const PEC_ESPELHO = new Set([...F.PEC_ESPELHO2, 'cuboLuz', 'poste', 'suzuran', 'torii', 'varal', 'tunel', 'boca', 'viaduto', 'mastro', 'estai', 'semaforo', 'letreiro', 'garagem', 'outdoor', 'cubo']);
const SO_OFICINA = new Set(['ruaG', 'pecaG', 'lenteG', 'rodasG', 'dentroG', 'extrasG']), DEPOIS = new Set([...SO_OFICINA, 'transito']); // só entram na placa depois que a abertura apareceu
// medidas do trânsito: comprimento, largura, traseira, frente, malha
F.TIPOS = [
  {n: 'seda', c: 4.62, l: 1.78, m: 'seda'}, {n: 'taxi', c: 4.62, l: 1.78, m: 'seda'}, {n: 'hatch', c: 3.86, l: 1.70, m: 'hatch'}, {n: 'van', c: 4.80, l: 1.86, m: 'van'},
  {n: 'bau', c: 8.35, l: 2.30, m: 'bau'}, {n: 'onibus', c: 11.7, l: 2.50, m: 'onibus'}, {n: 'moto', c: 2.06, l: .74, m: 'moto'},
  {n: 'pulga', c: 3.32, l: 1.48, m: 'pulgaT', pele: 'pulga', y: .655, x: .545}, {n: 'cacamba', c: 4.78, l: 1.90, m: 'cacambaT', pele: 'cacamba', y: .70, x: .832}, {n: 'barca', c: 5.26, l: 2.04, m: 'barcaT', pele: 'barca', y: .82, x: .66}
];

F.Pintor = class {
  constructor(canvas) {
    const G = this.G = F.liga(canvas); if (!G) return; const gl = this.gl = G.gl; this.canvas = canvas; this.P = {};
    for (const k in S) if (Array.isArray(S[k]) && !DEPOIS.has(k)) this.P[k] = G.programa(k, S[k][0], S[k][1]); this.sob = new Map(); this.veio = {}; this.PT = {};
    this.vp = new Float32Array(16); this.pr = new Float32Array(16); this.vi = new Float32Array(16); this.q = new Float32Array(80); this.selo = 0;
    this.vazio = gl.createVertexArray(); this.w = this.h = 0; this.nivel = F.leve ? 0 : 1; // 0 leve, 1 médio, 2 máximo
    this.fita = new F.Fita(G, F.leve);
  }
  // texturas e malhas: chamado depois que as letras carregaram
  monta() {
    const G = this.G, gl = this.gl;
    const T = Math.min(2048, gl.getParameter(gl.MAX_TEXTURE_SIZE)), tam = F.leve ? 1024 : T;
    this.tTubo = G.imagem(F.atlasTubo(tam)); this.tCor = G.imagem(F.atlasCor(tam, F.bairros), true); this.tRuido = G.imagem(F.ruido(256), false, true); this.tMat = F.materiais(G, F.leve ? 256 : 512);
    { const M = gl.getParameter(gl.MAX_TEXTURE_SIZE); this.tLoja = G.imagem(F.atlasLoja(F.leve || M < 4096 ? 2048 : 4096), true); } this.tNum = G.imagem(F.atlasNum());
    this.tChao = G.imagem(F.atlasChao());
    this.cvPlaca = document.createElement('canvas'); this.placa('13-08');
    G.confere(); // enquanto as folhas eram pintadas, a placa compilou em paralelo
    this.cidade = new F.Cidade(G, (n, q) => this.fita.poe(n, q, this.tTubo, this.tCor, this.tLoja));
    this.M = {}; this.V = {}; this.cvAdes = document.createElement('canvas'); this.semZona = new Float32Array(10);
    // trânsito: um lote de instâncias por tipo
    this.lote = t => { const b = gl.createBuffer(), f = new Float32Array(24 * 8); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, f.byteLength, gl.DYNAMIC_DRAW); const m = t.K ? this.G.malhaPartes(t.malha) : this.G.malha(t.malha || F.malhas[t.m]); return {b, f, n: 0, m, vao: G.vao(m, b, [[2, 4, gl.FLOAT, false, 0], [3, 4, gl.FLOAT, false, 16]], 32), t}; }; this.frota = F.TIPOS.map(this.lote);
    const quadC = {vb: G.buffer(new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5])), attrs: [[0, 2, gl.FLOAT, false, 8, 0]]};
    const dina = (max) => { const b = gl.createBuffer(), f = new Float32Array(max * 8); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, f.byteLength, gl.DYNAMIC_DRAW); return {b, f, n: 0, max, vao: G.vao(quadC, b, [[2, 4, gl.FLOAT, false, 0], [3, 4, gl.FLOAT, false, 16]], 32)}; };
    { const Fl = gl.FLOAT, U = gl.UNSIGNED_BYTE, ab = new ArrayBuffer(24 * 56), b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, 24 * 56, gl.DYNAMIC_DRAW); this.dTaxi = { b, f: new Float32Array(ab), u: new Uint8Array(ab), n: 0, vao: G.vao(quadC, b, [[2, 4, Fl, false, 0], [3, 4, Fl, false, 16], [4, 4, Fl, false, 32], [5, 4, U, true, 48], [6, 4, U, true, 52]], 56) }; }
    this.dFaisca = dina(480); this.dBorrifo = dina(210); this.dGota = dina(40); this.gota = G.alvo(256, 128, false, true); this.dSombra = dina(72); this.dFarol = (() => { const b = gl.createBuffer(), f = new Float32Array(120 * 12); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, f.byteLength, gl.DYNAMIC_DRAW); return {b, f, n: 0, max: 120, vao: G.vao(quadC, b, [[2, 4, gl.FLOAT, false, 0], [3, 4, gl.FLOAT, false, 16], [4, 4, gl.FLOAT, false, 32]], 48)}; })();
    // chão: tiras que ficam mais longas com a distância, para a curva dobrar sem quina
    const v = [], ix = [], D = []; for (let d = -72; d < 580;) { D.push(d); d += d < -24 ? 8 : d < 40 ? 2.5 : d < 140 ? 5 : 12; } for (const d of D) for (const x of [-150, -40, -12, -6, 0, 6, 12, 40, 150]) v.push(x, d); for (let i = 0; i < D.length - 1; i++) for (let j = 0; j < 8; j++) { const a = i * 9 + j; ix.push(a, a + 1, a + 10, a, a + 10, a + 9); }
    this.chao = {vb: G.buffer(new Float32Array(v)), ib: new Uint16Array(ix), n: ix.length, attrs: [[0, 2, gl.FLOAT, false, 8, 0]]}; this.chao.vao = G.vao(this.chao);
    this.I = new Float32Array(16);
  }
  // pneu: sem medida é o das rodas antigas; com medida (raio, raio do aro, largura) é o de cada carro
  pneu(R, ri, lg) {
    const k0 = R ? null : [[-.112, .236], [-.121, .262], [-.122, .300], [-.110, .331], [-.084, .342], [0, .3435], [.084, .342], [.110, .331], [.122, .300], [.121, .262], [.112, .236]], w = (lg || 0) / 2, al = R - ri, om = Math.min(al * .32, .026), prof = k0 || [[-w + .010, ri], [-w - .001, ri + al * .24], [-w - .002, ri + al * .58], [-w + om * .42, R - om * .52], [-w + om, R - .0015], [0, R], [w - om, R - .0015], [w - om * .42, R - om * .52], [w + .002, ri + al * .58], [w + .001, ri + al * .24], [w - .010, ri]], N = 48, p = [], n = [], ix = [];
    for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2; prof.forEach(([x, r], j) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)]; let nx = -(b[1] - a[1]), nr = b[0] - a[0]; const l = Math.hypot(nx, nr); p.push(x, r * Math.cos(t), r * Math.sin(t)); n.push(nx / l, nr / l * Math.cos(t), nr / l * Math.sin(t)); }); }
    const k = prof.length; for (let i = 0; i < N; i++) for (let j = 0; j < k - 1; j++) { const a = i * k + j; ix.push(a, a + 1, a + k + 1, a, a + k + 1, a + k); }
    const o = R ? -R - .02 : -.36, e = -2 * o, b = new ArrayBuffer(p.length / 3 * 12), u = new Uint16Array(b), s = new Int8Array(b);
    for (let i = 0; i < p.length / 3; i++) { for (let q = 0; q < 3; q++) u[i * 6 + q] = Math.round((p[i * 3 + q] - o) / e * 65535); let [x, y, z] = [n[i * 3], n[i * 3 + 1], n[i * 3 + 2]]; const l = Math.abs(x) + Math.abs(y) + Math.abs(z); x /= l; y /= l; z /= l; if (z < 0) { const a = (1 - Math.abs(y)) * (x >= 0 ? 1 : -1), c = (1 - Math.abs(x)) * (y >= 0 ? 1 : -1); x = a; y = c; } s[i * 12 + 8] = Math.round(x * 127); s[i * 12 + 9] = Math.round(y * 127); }
    return {vb: this.G.buffer(new Uint8Array(b)), ib: new Uint16Array(ix), n: ix.length, o: [o, o, o], e, u16: true};
  }
  // peças e carros sobem para a placa só quando alguém usa
  vaoDe(n) { if (!this.V[n]) { const it = n.endsWith(':int') && F.interiores[n.slice(0, -4)]; if (it) { this.M[n] = this.G.malhaPartes(it.i); return this.V[n] = this.G.vao(this.M[n]); } if (F.CARROS[n] && F.CARROS[n].frota) this.sobe(n); else { this.M[n] = n === 'pneu' ? this.pneu() : this.G.malha(F.malhas[n]); this.V[n] = this.G.vao(this.M[n]); } } return this.V[n]; }
  // carro da frota: carroceria com peças, roda, pneu, interior e as duas folhas pintadas. Só três ficam na placa ao mesmo tempo
  sobe(id) {
    const G = this.G, D = F.malhas[id], K = F.CARROS[id], np = D.p.length, na = D.a.length, m = G.malhaPartes([...D.p, ...D.a, ...D.e], [np, np + na]), sub = (k, x) => { const q = id + ':' + k; this.M[q] = x; this.V[q] = G.vao(x); };
    m.faixa = [m.fim[0] || m.n, na ? m.fim[1] || m.n : m.fim[0] || m.n, m.n]; this.M[id] = m; this.V[id] = G.vao(m); sub('roda', G.malha(D.r)); sub('pneu', this.pneu(K.e * .342, K.e * .342 * K.aro - .002, K.lr)); sub('int', G.malhaPartes(D.i)); m.tA = G.folha(D.A, true); m.tB = G.folha(D.B, false); m.tC = G.folha(D.C, 2); m.rp = D.rp; m.rc = D.rc; m.ic = D.ic; m.fx = D.fx; F.malhas[id] = null;
    const L = this.naPlaca = (this.naPlaca || []).filter(q => q !== id); L.push(id); while (L.length > 3) this.desce(L.shift());
  }
  desce(id) { const gl = this.gl; for (const q of [id, id + ':roda', id + ':pneu', id + ':int']) { const m = this.M[q]; if (!m) continue; gl.deleteVertexArray(this.V[q]); gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ibo); if (m.tA) { gl.deleteTexture(m.tA); gl.deleteTexture(m.tB); gl.deleteTexture(m.tC); } delete this.M[q]; delete this.V[q]; } }
  // a carroceria, sem o aerofólio ou o escape de fábrica quando a garagem trocou
  casco(K, V) { const gl = this.gl, m = this.M[K.malha], kc = this.kit && this.kit.corpo; if (!K.frota) { gl.drawElements(gl.TRIANGLES, kc ? kc.n : m.n, gl.UNSIGNED_SHORT, 0); return; } const [a, b, c] = kc ? kc.faixa : m.faixa, asa = V.asa === 'propria', esc = V.escape === 'proprio', d = (i, f) => { if (f > i) gl.drawElements(gl.TRIANGLES, f - i, gl.UNSIGNED_SHORT, i * 2); }; if (asa) d(0, esc ? c : b); else { d(0, a); if (esc) d(b, c); } }
  // um programa da lista; os da oficina nascem na primeira vez que alguém pede
  prog(n) { return this.P[n] || (this.P[n] = this.G.programa(n, ...S[n])); }
  // os carros da rua: não aparecem na abertura, então compilam enquanto ela está na tela
  transito(k) { return this.PT[k] || (this.PT[k] = this.G.programa('trânsito ' + k, ...S.transitoPele(k))); }
  poeRua() { this.prog('transito'); for (const t of F.TIPOS) if (t.pele) this.transito(t.pele); this.transito('frota'); }
  daVez(P) { if (!P.ok) this.G.confere([P]); return P; }
  // ---- a lataria tem contas sob medida: cada uma só faz o que o carro tem agora. A placa de celular guarda poucos números à mão; conta menor cabe inteira e não vai à memória a cada ponto
  pele(id) { return id === 'peca' ? id : F.CARROS[id] && F.CARROS[id].frota ? 'frota' : id; }
  feitio(k, V, ofi, vidro) {
    if (vidro) return [`${k}|${ofi}v`, k, { ofi, vidro: 1 }]; const ac = V.acab2 ? Math.round(V.acab2[0]) : 0, zo = k !== 'peca' && V.zona && V.zona.some(q => q > .5) ? 1 : 0, vi = V.vinil && V.vinil.length ? 1 : 0, ad = V.adesivo && V.adesivo !== 'sem' && V.adesivo !== 'volume' ? 1 : 0, vo = V.adesivo === 'volume' ? 1 : 0;
    return [`${k}|${ofi}c|${ac}|${zo}${vi}${ad}${vo}`, k, { ofi, vidro: 0, acab: ac, zona: zo, vinil: vi, ades: ad, vol: vo }];
  }
  encomenda([id, k, o]) {
    let P = this.sob.get(id); if (P) return P; P = this.G.programa('corpo ' + id, ...S.corpo(k, o)); P.usado = this.selo; this.sob.set(id, P);
    if (this.sob.size > 44) { let v = null; for (const [q, x] of this.sob) if (q !== id && (!v || x.usado < v[1].usado)) v = [q, x]; this.sob.delete(v[0]); this.G.apaga(v[1]); } return P;
  }
  // o carro que vai aparecer na abertura: começa a compilar antes de tudo, enquanto as letras chegam
  adianta(V) { const k = this.pele(V.carro); for (const f of [this.feitio(k, V, 0, 0), this.feitio(k, V, 0, 1), this.feitio('peca', V, 0, 0)]) this.encomenda(f); }
  // nas horas de folga (abertura, oficina, tela final) deixa prontas, duas de cada vez, as contas que vão fazer falta depois
  forja(E, folga) {
    const t = performance.now(); if (t - (this.tForja || 0) < 60) return; this.tForja = t; const N = this.naForja = (this.naForja || []).filter(P => !this.G.pronto(P) || !this.daVez(P)); if (N.length > 1 || !folga) return;
    const V = E.visual, k = this.pele(V.carro), g = E.garagem ? 1 : 0, quer = []; for (const o of [g, 1 - g]) quer.push(this.feitio(k, V, o, 0), this.feitio(k, V, o, 1), this.feitio('peca', V, o, 0));
    const marca = quer[0][0] + quer[2][0]; if (marca !== this.marcaForja) { this.marcaForja = marca; this.desde = t; } if (t - this.desde < 420) return; // a pessoa ainda está escolhendo
    for (const q of quer.slice(0, 3)) if (!this.sob.has(q[0])) { N.push(this.encomenda(q)); return; }
    for (const n of SO_OFICINA) if (!this.P[n]) { N.push(this.prog(n)); return; }
    for (const q of quer) if (!this.sob.has(q[0])) { N.push(this.encomenda(q)); return; }
    if (!g || this.forjou === marca) return; const vi = new Set(); for (const id in F.CARROS) { const q = this.pele(id); if (vi.has(q)) continue; vi.add(q); for (const v of [0, 1]) { const c = this.feitio(q, {}, 1, v); if (!this.sob.has(c[0])) { N.push(this.encomenda(c)); return; } } } this.forjou = marca;
  }
  // o programa para pintar agora. Acabou de trocar o acabamento e a conta nova ainda não ficou pronta? O carro segue com a anterior por um instante, sem travar a tela
  corDe(E, id, vidro) {
    const k = this.pele(id), o = E.garagem ? 1 : 0, f = this.feitio(k, E.visual, o, vidro), P = this.encomenda(f), u = k + o + vidro, a = this.veio[u];
    if (!P.ok && !F.teste && a && a.ok && !this.G.pronto(P)) { a.usado = this.selo; return a; } P.usado = this.selo; this.veio[u] = P; return this.daVez(P);
  }
  adesivo(id, carro, placa) { const q = id + carro + (id === 'numero' ? placa : ''); if (q === this.qAdes) return; this.qAdes = q; if (this.tAdes) { this.gl.deleteTexture(this.tAdes); this.tAdes = null; } if (id === 'sem' || id === 'volume') return; F.adesivo(this.cvAdes, id, carro, placa); this.tAdes = this.G.imagem(this.cvAdes); }
  vinil(L, carro) { const rap = F.leve || this.rapido, q = L && L.length ? carro + JSON.stringify(L) + (rap ? 'r' : '') : ''; if (q === this.qVinil) return; this.qVinil = q; const gl = this.gl; if (!q) { if (this.tVinil) gl.deleteTexture(this.tVinil); this.tVinil = null; return; } this.cvVinil = F.vinil(this.cvVinil || document.createElement('canvas'), L, carro, rap); if (this.tVinil) gl.deleteTexture(this.tVinil); const t = this.tVinil = gl.createTexture(); this.G.livre(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8, gl.RGBA, gl.UNSIGNED_BYTE, this.cvVinil); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
  placa(t, nome, est) { const q = t + (nome || '') + (est || ''); if (q === this.qPlaca) return; this.qPlaca = q; F.placa(this.cvPlaca, t, nome, est); if (this.tPlaca) this.gl.deleteTexture(this.tPlaca); this.tPlaca = this.G.imagem(this.cvPlaca, true); }

  // w, h: a cena; a tela (canvas) pode ter mais pontos que ela, e a última passada amplia com nitidez
  tamanho(w, h, nitido) {
    w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); nitido = !!nitido; if (w === this.w && h === this.h && nitido === this.nitido) return; this.w = w; this.h = h; this.nitido = nitido; const G = this.G;
    for (const k of ['cena', 'esp', 'bor1', 'bor2', 'pronta', 'ris1', 'ris2']) G.solta(this[k]); (this.bri || []).forEach(a => G.solta(a));
    this.liso(w, h); this.cena = G.alvo(w, h, !this.ms); /* com as 4 amostras a profundidade mora nelas */ const q = nitido ? 1 : this.nivel === 2 ? .62 : .5, ew = Math.round(w * q), eh = Math.round(h * q); this.esp = G.alvo(ew, eh, true); this.bor1 = G.alvo(ew / 2, eh / 2); this.bor2 = G.alvo(ew / 2, eh / 2);
    this.bri = []; for (let i = 1; i < 7; i++) this.bri.push(G.alvo(w >> i, h >> i)); this.ris1 = G.alvo(w >> 3, h >> 3); this.ris2 = G.alvo(w >> 3, h >> 3); this.pronta = G.alvo(w, h, false, true);
  }

  // cena com 4 amostras por ponto: fio de neon sem serrilhado
  liso(w, h) {
    const gl = this.gl; if (this.ms) { gl.deleteFramebuffer(this.ms.f); gl.deleteRenderbuffer(this.ms.c); gl.deleteRenderbuffer(this.ms.d); this.ms = null; } if (this.nivel === 0 || this.semLiso) return; const fmt = this.G.hdr ? gl.RGBA16F : gl.RGBA8, am = gl.getInternalformatParameter(gl.RENDERBUFFER, fmt, gl.SAMPLES); if (!am || !am.length) return; const n = Math.min(4, am[0]);
    const m = { f: gl.createFramebuffer(), c: gl.createRenderbuffer(), d: gl.createRenderbuffer(), w, h, rb: 1 }; gl.bindRenderbuffer(gl.RENDERBUFFER, m.c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, fmt, w, h); gl.bindRenderbuffer(gl.RENDERBUFFER, m.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, m.c); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, m.d);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE) this.ms = m; else { gl.deleteFramebuffer(m.f); gl.deleteRenderbuffer(m.c); gl.deleteRenderbuffer(m.d); }
  }

  // ---------------------------------------------------------------- um quadro
  quadro(E) {
    const gl = this.gl, G = this.G, C = this.cidade, c = E.cam, q = this.q, car = E.carro; if (!this.w) return;
    C.atualiza(c.s); const via = F.via(car.s, this.tv = this.tv || {}), k = via.k, A = via.b, B = via.l.prox, mz = (a, b, i) => a[i] + (b[i] - a[i]) * k;
    m4.persp(this.pr, c.fov, this.w / this.h, .3, 700); m4.camera(this.vi, c.x, c.y, 0, c.guina, c.arfa, c.rola); m4.mult(this.vp, this.pr, this.vi);
    q.set(this.vp, 0); q[16] = c.x; q[17] = c.y; q[18] = c.s - C.base; q[19] = E.t % 1000;
    q[20] = E.curva[0]; q[21] = E.curva[1]; q[22] = E.curva[2]; q[23] = E.curva[3];
    q[28] = 1; q[29] = E.luz; q[30] = E.vel; q[31] = E.batida; q[32] = car.x; q[33] = car.s - c.s; q[34] = E.turbo; q[35] = E.freio;
    const V = E.visual; q[36] = V.neon[0]; q[37] = V.neon[1]; q[38] = V.neon[2]; q[39] = V.neonF; q[40] = ((c.s % 12288) + 12288) % 12288; q[41] = E.clarao; q[42] = E.garagem; q[43] = c.s - C.iniFaixa;
    const cor = E.cores; for (let i = 0; i < 3; i++) { q[44 + i] = cor ? cor[0][i] : mz(A.la, B.la, i); q[48 + i] = cor ? cor[1][i] : mz(A.lb, B.lb, i); q[52 + i] = cor ? cor[2][i] : mz(A.lc, B.lc, i); q[56 + i] = mz(A.lposte, B.lposte, i); } q[47] = q[51] = q[55] = 1; { const fa = V.farol || [.82, .90, 1.02]; q[60] = fa[0]; q[61] = fa[1]; q[62] = fa[2]; q[63] = this.nivel === 0 ? 0 : 1; } q[59] = F.mist(A.posteF, B.posteF, k) * (A.apagao ? F.mist(F.clamp(E.luz * 1.2, 0, 1), 1, k) : 1) * (E.apagado ? .06 : 1);
    { const k = E.clima || {}, o = E.onda, t = E.tras, r = E.pose || {}; q[64] = k.chuva ?? E.chuva; q[65] = k.neblina ?? 1; q[66] = k.vento || 0; q[67] = k.guia ?? 0; q[68] = o ? o.s - c.s : 0; q[69] = o ? o.t : 99; q[70] = o ? o.f : 0; q[71] = o ? o.lado : 0; q[72] = t ? t.x : 0; q[73] = t ? t.s - c.s : -50; q[74] = t ? t.f : 0; q[75] = t ? t.l : 0; q[76] = E.vel; q[77] = 0; q[78] = this.nivel; q[79] = E.fimT || 0; }
    const nev = [0, 1, 2].map(i => mz(A.lnev, B.lnev, i) * (E.tomNev || 1));
    // horizonte na tela
    const hx = this.vp[8] * -1, hy = this.vp[9] * -1, hw = this.vp[11] * -1; this.hor = [hx / hw * .5 + .5, hy / hw * .5 + .5];
    this.enche(E);

    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    // 1) reflexo
    q[24] = this.esp.w; q[25] = this.esp.h; q[26] = 1 / this.esp.w; q[27] = 1 / this.esp.h; q[28] = -1; this.selo++;
    { // a rua só olha o reflexo do horizonte para baixo: o que passa disso, com folga para o borrão, nem é pintado
      let alto = this.hor[1]; for (let d = 12; d < 560; d *= 1.35) { const y = d * d * (E.curva[2] + E.curva[3] * d), v = this.vp, Y = v[5] * y - v[9] * d + v[13], W = v[7] * y - v[11] * d + v[15]; if (W > .1) alto = Math.max(alto, Y / W * .5 + .5); }
      gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, this.esp.w, Math.max(1, Math.min(this.esp.h, Math.ceil(this.esp.h * (alto + .24 + Math.abs(c.rola) * .6 * this.w / this.h))))); }
    this.mira(this.esp); this.cena3d(E, true, nev); gl.disable(gl.SCISSOR_TEST); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]);
    // 2) borrão vertical em dois passos
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    this.passe('estica', this.bor1, this.esp.t, [0, 1.3 / this.esp.h * 1.6, 0, 0]); this.passe('estica', this.bor2, this.bor1.t, [.0009, 4.6 / this.esp.h * 1.35, 0, 0]);
    // 3) cena
    q[24] = this.w; q[25] = this.h; q[26] = 1 / this.w; q[27] = 1 / this.h; q[28] = 1; this.selo++; this.mira(this.ms || this.cena); this.cena3d(E, false, nev); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); /* a profundidade já serviu: não precisa descer para a memória */ if (this.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.cena.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); }
    // 4) brilho e risco de lente
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false); gl.disable(gl.BLEND); let de = this.cena; const b = this.bri, passo = this.nivel === 0 ? 5 : 6;
    for (let i = 0; i < passo; i++) { this.passe('desce', b[i], de.t, [1 / de.w, 1 / de.h, i ? 0 : .8, 0]); de = b[i]; }
    const ris = this.nivel === 0 ? 0 : E.risco ?? .05; if (ris) { this.passe('risca', this.ris1, b[2].t, [1.6 / b[2].w, .55, 0, 0]); this.passe('risca', this.ris2, this.ris1.t, [9 / b[2].w, 0, 0, 0]); }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (let i = passo - 1; i > 0; i--) this.passe('sobe', b[i - 1], b[i].t, [.5 / b[i].w, .5 / b[i].h, .66, 0], 1); gl.disable(gl.BLEND);
    // pingos da lente numa folha pequena
    if (this.temGota) { const Q = this.P.gota; gl.bindFramebuffer(gl.FRAMEBUFFER, this.gota.f); gl.viewport(0, 0, this.gota.w, this.gota.h); gl.clearColor(.5, .5, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(Q.p); gl.bindVertexArray(this.dGota.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dGota.n); }
    // 5) revelação, na resolução da cena
    let P = this.P.final; gl.bindFramebuffer(gl.FRAMEBUFFER, this.pronta.f); gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); gl.viewport(0, 0, this.w, this.h); gl.useProgram(P.p); G.tex(P, 't0', this.cena.t); G.tex(P, 'tBri', b[0].t); G.tex(P, 'tRis', this.ris2.t);
    G.tex(P, 'tGota', this.gota ? this.gota.t : this.cena.t); gl.uniform4f(P.u.uTom, ...(E.tom || [0, 0, 0, 0])); gl.uniform4f(P.u.uP, this.w / this.h, ris, this.gota && this.temGota ? 1 : 0, 0); gl.uniform4f(P.u.uF, this.hor[0], this.hor[1], E.borrao, E.aberra); gl.uniform4f(P.u.uG, E.exposicao ?? 1, 0, .55, E.claro ?? 1); gl.uniform4f(P.u.uH, (E.t * 7.13) % 1, E.vermelho || 0, E.cinza || 0, E.brilho ?? .30);
    gl.bindVertexArray(this.vazio); gl.drawArrays(gl.TRIANGLES, 0, 3);
    // 6) amplia para os pontos da tela, com nitidez
    P = this.P.nitida; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.canvas.width, this.canvas.height); gl.useProgram(P.p); G.tex(P, 't0', this.pronta.t); gl.uniform4f(P.u.uP, (E.t * 7.13) % 1, 0, 0, 0); gl.uniform4f(P.u.uN, this.w, this.h, .55, .020); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (this.querFoto) { const w = 960, h = Math.round(960 * this.h / this.w); if (!this.fotoT || this.fotoT.h !== h) { G.solta(this.fotoT); G.solta(this.fotoB); this.fotoT = G.alvo(w, h, false, true); this.fotoB = G.alvo(w, h, false, true); } gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.pronta.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fotoT.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }
  }
  // o quadro guardado vira a foto da corrida; só é lido da placa na tela final
  guardaFoto() { if (!this.fotoT) return; const t = this.fotoB; this.fotoB = this.fotoT; this.fotoT = t; this.temFoto = true; }
  leFoto() { if (!this.temFoto || !this.fotoB) return null; const gl = this.gl, a = this.fotoB, d = new Uint8Array(a.w * a.h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.readPixels(0, 0, a.w, a.h, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { w: a.w, h: a.h, d }; }
  // liga um programa; os números do quadro só sobem uma vez por passada
  liga(P) { this.gl.useProgram(P.p); if (P.selo !== this.selo && P.u.Q_) { P.selo = this.selo; this.gl.uniform4fv(P.u.Q_, this.q); } }
  mira(a) { const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.viewport(0, 0, a.w, a.h); gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | (a.rb ? gl.DEPTH_BUFFER_BIT : 0)); }
  passe(nome, alvo, tex, p, soma) { const gl = this.gl, P = this.P[nome]; gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.f); if (!soma) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.COLOR_ATTACHMENT0]); /* o desenho cobre tudo: a placa não precisa buscar o que estava ali */ gl.viewport(0, 0, alvo.w, alvo.h); gl.useProgram(P.p); this.G.tex(P, 't0', tex); gl.uniform4f(P.u.uP, p[0], p[1], p[2], p[3]); gl.bindVertexArray(this.vazio); gl.drawArrays(gl.TRIANGLES, 0, 3); }

  enche(E) {
    const gl = this.gl, cs = E.cam.s; for (const f of this.frota) f.n = 0; const H = this.dFarol, X = this.dTaxi; H.n = X.n = 0;
    const halo = (x, y, d, tam, r, g, b, i, pis = 0) => { if (H.n >= H.max) return; const f = H.f, o = H.n++ * 12; f[o] = x; f[o + 1] = y; f[o + 2] = d + (cs - this.cidade.base); f[o + 3] = tam; f[o + 4] = r; f[o + 5] = g; f[o + 6] = b; f[o + 7] = i; f[o + 8] = -9; f[o + 9] = 1; f[o + 10] = pis; f[o + 11] = 0; };
    for (const v of E.veic) { const d = v.s - cs; if (d < -14 || d > 520) continue; const L = this.frota[v.tipo]; if (L.n >= 24) continue; const o = L.n++ * 8, f = L.f; f[o] = v.x; f[o + 1] = d; f[o + 2] = (v.dir < 0 ? Math.PI : 0) + (v.guina || 0); f[o + 3] = v.rola || 0; f[o + 4] = v.freio || 0; f[o + 5] = v.seta || 0; f[o + 6] = v.h; f[o + 7] = v.apagado || 0;
      const T = F.TIPOS[v.tipo], w = T.l / 2, a = 1 - (v.apagado || 0); if (a < .1) continue; if (T.pele && v.dir > 0) { const g = .55 + 1.5 * (v.freio || 0); for (const l of [-1, 1]) halo(v.x + l * T.x, T.y, d - T.c / 2 - .06, .85, 1, .02, .04, 1.05 * g); continue; }
      if (v.tipo === 1 && X.n < 24) { const k = X.n++, q = k * 14, c = F.cores[v.h < .5 ? 'taxi' : 'vazio'].uv; X.f[q] = v.x; X.f[q + 1] = 1.565; X.f[q + 2] = d - .25 + (cs - this.cidade.base); X.f[q + 3] = v.h; X.f[q + 4] = .62; X.f[q + 5] = .22; X.f[q + 6] = 1; X.f[q + 7] = 0; for (let i = 0; i < 4; i++) X.f[q + 8 + i] = c[i]; X.u.set([150, 0, 0, 255, 255, 255, 255, 0], k * 56 + 48); }
      if (v.dir < 0) { const y = T.fy || (v.tipo > 2 && v.tipo < 7 ? .82 : .66); if (v.tipo === 6) halo(v.x, .93, d - T.c / 2, 1.5, .85, .92, 1, 4.2); else { const q = Math.min(1, Math.max(.16, (d - 6) / 44)); for (const l of [-1, 1]) halo(v.x + l * (T.fx || w - .28), y, d - T.c / 2 - .05, .7 + .8 * q, .85, .92, 1, 4.6 * q); } }
      else { const y = [.80, .80, .80, 1.02, .53, .98, .80][v.tipo], g = .55 + 1.5 * (v.freio || 0); if (v.tipo === 6) halo(v.x, y, d - T.c / 2, .55, 1, .02, .04, 1.2 * g); else for (const l of [-1, 1]) halo(v.x + l * (w - .2), y, d - T.c / 2 - .06, .85, 1, .02, .04, 1.05 * g); }
    }
    for (const f of this.frota) if (f.n) { gl.bindBuffer(gl.ARRAY_BUFFER, f.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, f.f, 0, f.n * 8); }
    if (X.n) { gl.bindBuffer(gl.ARRAY_BUFFER, X.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, X.u, 0, X.n * 56); }
    // lanternas do jogador: o brilho cresce no freio e no turbo
    const c = E.carro, KC = F.CARROS[E.visual.carro] || F.CARROS.navalha, LN = KC.lan; if (!E.garagem && c.visivel !== false) { const co = Math.cos(c.guina), si = Math.sin(c.guina), pos = (x, z) => [c.x + x * co + z * si, c.s - cs - x * si + z * co], g = E.lanterna * (.36 + 1.0 * E.freio + .9 * E.turbo) * (E.visual.lente === 2 ? .6 : 1), dy = E.visual.susp || 0; for (const l of [-1, 1]) { const [x, d] = pos(l * LN[0], LN[2]); halo(x, LN[1] + dy, d, 1.05, 1, .015, .05, g); }
      const fg = Math.max(E.turbo * .8, E.pipoco || 0); if (fg > .03) for (const b of this.bocas(E.visual)) { const [x, d] = pos(b[0], b[2]); halo(x, b[1] + dy, d, .9, ...E.visual.fogo, 1.5 * fg); } }
    for (const h of E.halos || []) halo(h.x, h.y, h.s - cs, h.t, h.c[0], h.c[1], h.c[2], h.f, h.p || 0);
    if (H.n) { gl.bindBuffer(gl.ARRAY_BUFFER, H.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, H.f, 0, H.n * 12); }
    const fa = this.dFaisca; fa.n = 0; for (const p of E.faiscas) { if (fa.n >= fa.max) break; const o = fa.n++ * 8, f = fa.f, k = p.c ? .07 : .022; f[o] = p.x; f[o + 1] = p.y; f[o + 2] = p.s - cs; f[o + 3] = p.w || 1.3; f[o + 4] = p.x - p.vx * k; f[o + 5] = p.y - p.vy * k; f[o + 6] = p.s - cs - (p.vs - E.velCam) * k; f[o + 7] = Math.min(p.t, 1.4) + (p.c || 0) * 10; }
    for (const q of E.fios || []) { if (fa.n >= fa.max) break; const o = fa.n++ * 8, f = fa.f; f[o] = q[0]; f[o + 1] = q[1]; f[o + 2] = q[2] - cs; f[o + 3] = q[6] * this.w / 1400; f[o + 4] = q[3]; f[o + 5] = q[4]; f[o + 6] = q[5] - cs; f[o + 7] = q[7]; }
    if (fa.n) { gl.bindBuffer(gl.ARRAY_BUFFER, fa.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fa.f, 0, fa.n * 8); }
    const so = this.dSombra; so.n = 0; const pisa = (x, d, gi, w, l, a) => { if (so.n >= so.max) return; const o = so.n++ * 8, f = so.f; f[o] = x; f[o + 1] = d; f[o + 2] = gi; f[o + 3] = 0; f[o + 4] = w; f[o + 5] = l; f[o + 6] = a; f[o + 7] = 0; }; if (c.visivel !== false) pisa(c.x, c.s - cs, c.guina, KC.larg / 2 - .02, KC.comp / 2 - .04, .80 * (1 - Math.min(.45, (c.y || 0) * 1.5))); for (const v of E.veic) { const d = v.s - cs, T = F.TIPOS[v.tipo]; if (d > -14 && d < 230) pisa(v.x, d, v.guina || 0, T.l / 2, T.c / 2, .78); }
    { gl.bindBuffer(gl.ARRAY_BUFFER, so.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, so.f, 0, so.n * 8); }
    const bo = this.dBorrifo; bo.n = 0; const põe = (x, y, d, t, r, g, b, h) => { if (bo.n >= bo.max) return; const o = bo.n++ * 8, f = bo.f; f[o] = x; f[o + 1] = y; f[o + 2] = d; f[o + 3] = t; f[o + 4] = r; f[o + 5] = g; f[o + 6] = b; f[o + 7] = h; };
    if (!E.garagem && this.nivel !== 0) for (const [x, s, h] of this.cidade.vapores || []) { const d = s - cs; if (d < -2 || d > 120) continue; const A = F.via(s, this.tvv = this.tvv || {}).b, L = this.cidade.luz[this.cidade.cel(s)] + .06, k = .34 * Math.min(1, (120 - d) / 40); for (let i = 0; i < 6; i++) { const a = (E.t * .30 + i / 6 + h * 7) % 1, f = Math.sin(a * Math.PI) * k * L, q = (i & 1) ? A.la : A.lb; põe(x + Math.sin(a * 5 + h * 40 + i) * .35 + a * .5, .15 + a * 2.7, d, .35 + a * 1.15, (q[0] + .10) * f, (q[1] + .10) * f, (q[2] + .12) * f, h + i * .37); } }
    for (const n of E.nuvens || []) põe(n[0], n[1], n[2] - cs, n[3], n[4], n[5], n[6], n[7]);
    this.cidade.move(E.moveis);
    { const G2 = this.dGota, L = E.gotas || []; let i = 0; for (const g of L) { if (i >= G2.max) break; const o = i++ * 8, f = G2.f; f[o] = g.x * 2 - 1; f[o + 1] = g.y * 2 - 1; f[o + 2] = g.r * 2; f[o + 3] = g.esticada || 1; f[o + 4] = Math.min(1, g.t * 9) * Math.min(1, (g.vida - g.t) * 3); f[o + 5] = g.ang || 0; f[o + 6] = this.w / this.h; f[o + 7] = 0; } G2.n = i; this.temGota = i > 0; if (i) { gl.bindBuffer(gl.ARRAY_BUFFER, G2.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, G2.f, 0, i * 8); } }
    if (E.chuva > .05 && !E.garagem) {
      const m = Math.min(1, E.vel / 55) * E.chuva; for (let i = 0; i < 3; i++) for (const l of [-1, 1]) põe(c.x + l * (KC.larg / 2 - .13 + i * .12), .25 + i * .16, c.s - cs - KC.comp / 2 + .26 - i * .8, .55 + i * .35, (.15 + E.freio * .35) * m, .018 * m, .045 * m, i * .31 + (l > 0 ? .5 : 0));
      for (const v of E.veic) { const d = v.s - cs; if (v.dir < 0 || d < 4 || d > 90 || v.v < 6) continue; const T = F.TIPOS[v.tipo]; for (const l of [-1, 1]) põe(v.x + l * T.l * .42, .45, d - T.c / 2 - 1, 1.0 + T.l * .22,   .20 * E.chuva, .025 * E.chuva, .05 * E.chuva, v.h + l * .2); } }
    if (bo.n) { gl.bindBuffer(gl.ARRAY_BUFFER, bo.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, bo.f, 0, bo.n * 8); }
  }

  cena3d(E, esp, nev) {
    const gl = this.gl, G = this.G, C = this.cidade, nv = this.nivel; let P;
    const usa = n => { P = this.daVez(this.prog(n)); this.liga(P); G.tex(P, 'tFaixa', C.tFaixa); G.texA(P, 'tFita', this.fita.t); G.texA(P, 'tMat', this.tMat); return P; };
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.frontFace(esp ? gl.CCW : gl.CW);
    // o volume dos prédios primeiro, um fio mais fundo
    if (C.predios.n) { this.liga(this.P.vulto); gl.disable(gl.CULL_FACE); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 2); gl.bindVertexArray(C.predios.vao); gl.drawElementsInstanced(gl.TRIANGLES, C.predios.malha.n, gl.UNSIGNED_SHORT, 0, C.predios.n); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); gl.enable(gl.CULL_FACE); }
    if (E.carro.visivel !== false) this.cupe(E, esp);
    // trânsito
    if (this.frota.some(f => f.n && !f.t.pele)) { usa('transito'); G.tex(P, 'tCor', this.tCor); G.tex(P, 'tNum', this.tNum); const d = F.cores.distancia.uv; gl.uniform4f(P.u.uTaxi, d[0], d[1], d[2], d[3]); }
    for (let i = 0; i < this.frota.length; i++) { const f = this.frota[i]; if (!f.n) continue; if (f.t.pele) { P = this.daVez(this.transito(f.t.pele)); this.liga(P); G.tex(P, 'tFaixa', C.tFaixa); G.tex(P, 'tNum', this.tNum); G.texA(P, 'tFita', this.fita.t); const K = f.t.K || F.CARROS[f.t.pele]; if (f.t.K) { gl.uniform4fv(P.u.uVista, K.vis); gl.uniform4fv(P.u.uJan, K.jan); gl.uniform4fv(P.u.uChassi, K.chassi); gl.uniform4f(P.u.uSel, K.sel[0], 0, 0, 0); gl.uniform4fv(P.u.uCel, f.t.cel); gl.uniform3fv(P.u.uFab, f.t.fab); G.tex(P, 'tPA', this.tLA); G.tex(P, 'tPB', this.tLB); } gl.uniform4f(P.u.uTipo, i, f.t.l / 2, K.tras[1], K.frente[1]); } gl.uniform4f(P.u.uMalha, f.m.o[0], f.m.o[1], f.m.o[2], f.m.e); if (!f.t.pele) gl.uniform4f(P.u.uTipo, i, f.t.l / 2, -f.t.c / 2, f.t.c / 2); gl.bindVertexArray(f.vao); gl.drawElementsInstanced(gl.TRIANGLES, f.m.n, gl.UNSIGNED_SHORT, 0, f.n); }
    gl.disable(gl.CULL_FACE);
    usa(E.garagem ? 'pecaG' : 'peca'); G.tex(P, 'tLoja', this.tLoja); for (const n in C.pecas) { const D = C.pecas[n]; if (!D.n || (esp && !PEC_ESPELHO.has(n))) continue; { const m = F.MATPECA[n] || F.MATPECA.outros; gl.uniform4f(P.u.uPec, m[0], m[1], m[2], m[3]); } gl.bindVertexArray(D.vao); gl.drawElementsInstanced(gl.TRIANGLES, D.malha.n, gl.UNSIGNED_SHORT, 0, D.n); }
    for (const n in C.moveis) { const D = C.moveis[n]; if (!D.n || (esp && !PEC_ESPELHO.has(n))) continue; const m = F.MATPECA[n] || F.MATPECA.outros; gl.uniform4f(P.u.uPec, m[0], m[1], 0, m[3]); gl.bindVertexArray(D.vao); gl.drawElementsInstanced(gl.TRIANGLES, D.malha.n, gl.UNSIGNED_SHORT, 0, D.n); }
    if (!esp && !E.garagem) C.separa(E.cam.s); const povo = !esp && !E.garagem ? [[C.gente, C.domo], [C.genteL, C.domoL]].map(([g, d]) => [g, d, nv ? g.n : Math.min(g.n, 22)]).filter(q => q[2]) : [];
    if (povo.length) { usa('gente'); gl.uniform1f(P.u.uDomo, 0); for (const [g, , n] of povo) { gl.bindVertexArray(g.vao); gl.drawElementsInstanced(gl.TRIANGLES, g.malha.n, gl.UNSIGNED_SHORT, 0, n); } }
    if (C.predios.n) { usa('predio'); G.tex(P, 'tRuido', this.tRuido); G.tex(P, 'tLoja', this.tLoja); gl.uniform4f(P.u.uSala, ...F.salasUV); gl.bindVertexArray(C.predios.vao); gl.drawElementsInstanced(gl.TRIANGLES, C.predios.malha.n, gl.UNSIGNED_SHORT, 0, C.predios.n); }
    if (!esp) { const KC = F.CARROS[E.visual.carro] || F.CARROS.navalha; usa(E.garagem ? 'ruaG' : 'rua'); G.tex(P, 'tEsp', this.esp.t); G.tex(P, 'tBor', this.bor2.t); G.tex(P, 'tRuido', this.tRuido); G.tex(P, 'tChao', this.tChao); gl.uniform4f(P.u.uCarro, E.carro.guina, KC.larg / 1.86, KC.comp / 4.52, E.garagem ? 1 : E.batido || 0); if (P.u.uZebra) gl.uniform4f(P.u.uZebra, ...this.zebras(E.cam.s)); gl.bindVertexArray(this.chao.vao); gl.drawElements(gl.TRIANGLES, this.chao.n, gl.UNSIGNED_SHORT, 0); }
    // céu: depois do resto, só onde sobrou
    gl.depthMask(false); usa('ceu'); G.tex(P, 'tRuido', this.tRuido); gl.uniform4f(P.u.uHor, this.hor[0], this.hor[1], E.rumo || 0, 2 * Math.tan(E.cam.fov / 2)); gl.uniform3f(P.u.uNev, nev[0] * (E.apagado ? .3 : 1), nev[1] * (E.apagado ? .3 : 1), nev[2] * (E.apagado ? .3 : 1)); gl.bindVertexArray(this.vazio); if (!E.garagem) gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); if (!esp && this.dSombra.n) { gl.blendFunc(gl.ZERO, gl.SRC_COLOR); usa('contato'); gl.bindVertexArray(this.dSombra.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dSombra.n); }
    // luz por cima: letreiros, halos, borrifo, chuva
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    if (C.paineis.n) { usa('painel'); G.tex(P, 'tTubo', this.tTubo); G.tex(P, 'tCor', this.tCor); G.tex(P, 'tLoja', this.tLoja); gl.bindVertexArray(C.paineis.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, C.paineis.n); if (this.dTaxi.n) { gl.bindVertexArray(this.dTaxi.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dTaxi.n); } }
    if (povo.length) { usa('gente'); gl.uniform1f(P.u.uDomo, 1); for (const [, d, n] of povo) { gl.bindVertexArray(d.vao); gl.drawElementsInstanced(gl.TRIANGLES, d.n, gl.UNSIGNED_SHORT, 0, n); } }
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); if (!esp && nv && C.halos.n && !E.garagem) { usa('cone'); G.tex(P, 'tRuido', this.tRuido); gl.bindVertexArray(C.halos.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, C.halos.n); }
    if (!esp && E.holofote) { const h = E.holofote; usa('holofote'); G.tex(P, 'tRuido', this.tRuido); gl.bindVertexArray(this.vazio); gl.uniform4f(P.u.uH, h.x, h.y, h.s - E.cam.s, h.f); for (const q of [0, 1]) { gl.uniform4f(P.u.uG, h.gx, h.gs - E.cam.s, h.r, q); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
    usa('brilho'); gl.uniform1f(P.u.uPuxa, 0); if (C.halos.n && !E.garagem) { gl.bindVertexArray(C.halos.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, C.halos.n); }
    if (this.dFarol.n) { gl.uniform1f(P.u.uPuxa, .75); gl.bindVertexArray(this.dFarol.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dFarol.n); }
    if (!esp && E.turbo > .02 && !E.batido) { usa('rastro'); G.tex(P, 'tRuido', this.tRuido); gl.bindVertexArray(this.vazio); gl.uniform4f(P.u.uCorR, 1, .02, .06, 1.5 * E.turbo); const LN = (F.CARROS[E.visual.carro] || F.CARROS.navalha).lan; for (const l of [-1, 1]) { gl.uniform4f(P.u.uR, E.carro.x + l * LN[0], LN[1] + (E.visual.susp || 0), E.carro.s - E.cam.s + LN[2] + .04, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
    if (!esp && E.carro.visivel !== false) { gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE); this.vidros(E); gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE); const fg = Math.max(E.turbo * .85, E.pipoco || 0); if (fg > .03 && !E.batido) { usa('fogo'); G.tex(P, 'tRuido', this.tRuido); gl.bindVertexArray(this.vazio); const f = E.visual.fogo, co = Math.cos(E.carro.guina), si = Math.sin(E.carro.guina), dy = E.visual.susp || 0; gl.uniform3f(P.u.uCorF, f[0], f[1], f[2]); for (const b of this.bocas(E.visual)) { const x = E.carro.x + b[0] * co + b[2] * si, d = E.carro.s - E.cam.s - b[0] * si + b[2] * co, tam = fg * (.55 + .25 * Math.sin(E.t * 71 + b[0] * 9)) * b[6]; for (const q of [0, 1]) { gl.uniform4f(P.u.uF, x, b[1] + dy, d, tam); gl.uniform4f(P.u.uG, b[3], b[4], b[5], q); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } } } }
    if (this.dBorrifo.n && !esp) { usa('borrifo'); G.tex(P, 'tRuido', this.tRuido); gl.bindVertexArray(this.dBorrifo.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dBorrifo.n); }
    if (this.dFaisca.n) { usa('faisca'); gl.bindVertexArray(this.dFaisca.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.dFaisca.n); }
    if (!esp && E.chuva > .02 && !E.garagem) { usa('chuva'); gl.uniform4f(P.u.uChuva, Math.min(1.3, .25 + .8 * E.chuva), E.cam.x, .50 + .22 * Math.min(1.4, E.chuva), 2.5 + 7 * (E.clima ? E.clima.vento : 0)); gl.bindVertexArray(this.vazio); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round([260, 560, 820][nv] * F.clamp(.35 + .75 * E.chuva, .4, 1.5))); if (nv) { usa('respingo'); gl.uniform4f(P.u.uChuva, E.chuva, 0, 0, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, nv === 2 ? 420 : 260); } }
    gl.disable(gl.BLEND); gl.depthMask(true);
  }

  // onde tem semáforo tem faixa de pedestre
  zebras(s) { const o = [1e5, 1e5, 1e5, 1e5]; let k = 0; for (let n = Math.floor(s / 48) - 1; k < 4 && n < s / 48 + 9; n++) { const b = F.lugar(n * 48 + 1).b; if ((b.i === 0 || b.apagao) && ((n % 4) + 4) % 4 === 1) o[k++] = n * 48 + 13.5 - s; } return o; }

  // de onde sai o fogo: x, y, z no carro, direção e tamanho
  bocas(V) {
    if (this.kit && this.kit.r.fogo) return this.kit.r.fogo; const K = F.CARROS[V.carro] || F.CARROS.navalha, [x, y] = K.esc, z = this.kit && this.kit.r.escZ !== undefined ? Math.min(K.esc[2], this.kit.r.escZ) : K.esc[2], q = V.escape + (z).toFixed(3), L = []; if (this.qBoca === V.carro + q) return this.lBoca; this.qBoca = V.carro + q;
    const tp = V.escape; if (tp === 'proprio') { if (Math.abs(x) < .03) L.push([0, y, z, 0, .05, -1, 1.1]); else if (Math.abs(x) > K.larg / 2 - .16) for (const l of [-1, 1]) L.push([l * (Math.abs(x) + .02), y, z, l * .5, .05, -.85, .8]); else for (const l of [-1, 1]) L.push([l * x, y, z, 0, .05, -1, 1]); } else if (tp === 'central') L.push([0, y + .02, z - .04, 0, .05, -1, 1.25]); else if (tp === 'lateral') { const z0 = K.tras[1] + 1.10; for (const l of [-1, 1]) L.push([l * (K.larg / 2 + .05), .158, z0 - .68, l * .6, .05, -.8, .8]); } else if (tp === 'takeyari') { const e = V.carro === 'pulga' ? .8 : 1; for (const l of [-1, 1]) L.push([l * K.larg * .19, y - .02 + 1.36 * e, -K.comp / 2 - .02 - .62 * e, 0, .9, -.35, 1]); }
    else for (const l of [-1, 1]) { if (tp === 'quatro') for (const o of [-1, 1]) L.push([l * (x + (V.carro === 'cunha' ? .08 : 0)) + o * .056, y, z - .03, 0, .05, -1, .7]); else L.push([l * x, y, z, 0, .05, -1, 1]); }
    return this.lBoca = L;
  }
  // monta e desenha o carro: corpo, interior, rodas e o que a garagem pôs
  cupe(E, esp) {
    const gl = this.gl, G = this.G, c = E.carro, V = E.visual, K = F.CARROS[V.carro] || F.CARROS.navalha, pc = this.corDe(E, K.id, 0);
    const oc = Math.cos, os = Math.sin, eixo = (e, a) => { const q = oc(a), s = os(a); return e === 0 ? [1, 0, 0, 0, q, s, 0, -s, q] : e === 1 ? [q, 0, -s, 0, 1, 0, s, 0, q] : [q, s, 0, -s, q, 0, 0, 0, 1]; }, vezes = (A, B) => { const o = new Array(9); for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) o[k * 3 + r] = A[r] * B[k * 3] + A[3 + r] * B[k * 3 + 1] + A[6 + r] * B[k * 3 + 2]; return o; };
    const giro = eixo(1, c.guina), corpo = vezes(giro, vezes(eixo(0, -((c.arfa || 0) + (V.inclina || 0))), eixo(2, c.rola || 0))), d = c.s - E.cam.s, py = (c.y || 0) + (V.susp || 0), I = this.I; this.basCorpo = corpo; this.basPos = [c.x, py, d];
    const M = (B, x, y, z, loc, e = 1, ex = 1, alt = py) => { const R = loc ? vezes(B, loc) : B; for (let k = 0; k < 3; k++) { const q = e * (k ? 1 : ex); I[k * 4] = R[k * 3] * q; I[k * 4 + 1] = R[k * 3 + 1] * q; I[k * 4 + 2] = R[k * 3 + 2] * q; I[k * 4 + 3] = 0; } I[12] = c.x + B[0] * x + B[3] * y + B[6] * z; I[13] = alt + B[1] * x + B[4] * y + B[7] * z; I[14] = d + B[2] * x + B[5] * y + B[8] * z; I[15] = 1; return I; };
    // ---- corpo; no reflexo e no leve o vidro é chapa escura
    const vidro = !esp && this.nivel > 0; this.oficina(K, V); this.corpoCarro(E, K, pc, M(corpo, 0, 0, 0), 0, vidro); if (vidro) gl.disable(gl.CULL_FACE); this.casco(K, V); { const m0 = Float32Array.from(M(corpo, 0, 0, 0)); this.abas(E, pc, m0); this.pecas(E, K, m0); this.lampadas(E, K, m0, esp); }
    // ---- peças
    let P = null, atual = ''; const pega = tipo => { const q = tipo === 2 || tipo === 4 || tipo === 12 ? 'rodas' : tipo === 6 || tipo === 13 ? 'dentro' : 'extras'; if (q === atual) return; atual = q; P = this.daVez(this.prog(E.garagem ? q + 'G' : q)); this.liga(P); G.tex(P, 'tFaixa', this.cidade.tFaixa); G.texA(P, 'tFita', this.fita.t); G.tex(P, 'tRuido', this.tRuido); gl.uniform4f(P.u.uLuz, E.lanterna, Math.max(E.freio, 0), E.farol, E.garagem ? 0 : E.molhado); gl.uniform1f(P.u.uBat, E.batido || 0); const a = E.amassa || [0, 0, 0, 0]; gl.uniform4f(P.u.uAmassa, a[0], a[1], a[2], a[3]); };
    const peca = (n, tipo, cor, m, o = {}) => { pega(tipo); const v = this.vaoDe(n), h = this.M[n], c2 = o.c2 || V.neon; gl.uniformMatrix4fv(P.u.uM, false, m); gl.uniform4f(P.u.uMalha, h.o[0], h.o[1], h.o[2], h.e); gl.uniform4f(P.u.uTipo, tipo, o.a ?? 0, o.b ?? 0, o.c ?? 0); gl.uniform3f(P.u.uPinta, cor[0], cor[1], cor[2]); gl.uniform3f(P.u.uCor2, c2[0], c2[1], c2[2]); const q = o.ac || V.acab; gl.uniform4f(P.u.uAcab, q[0], q[1], q[2], q[3]); gl.uniform4f(P.u.uRoda, o.g || 0, o.l || 1, 0, o.l ? 1 : 0); gl.bindVertexArray(v); gl.drawElements(gl.TRIANGLES, h.n, gl.UNSIGNED_SHORT, 0); };
    gl.disable(gl.CULL_FACE); const viva = V.viva, zt = -K.comp / 2;
    const MF = K.frota ? this.M[K.id] : null; if (V.asa && V.asa !== 'propria') { const [ay, az, ae] = K.asa; const mo = E.monta && E.monta.cat === 'asa' ? Math.pow(1 - Math.min(1, E.monta.t / .55), 3) : 0; peca('asa' + V.asa, 1, V.pinta, M(corpo, 0, ay - .972 * ae + mo * 1.1, az + 2.10 * ae - mo * .5, null, ae)); }
    if (K.paredao) peca('paredao', 7, [.02, .02, .02], M(corpo, 0, K.paredao[0], K.paredao[1]), {c2: viva});
    if (!esp) {
      if (vidro) { const [by, bz, be] = K.banco; { const ic = V.int || (MF ? MF.ic : F.interiores[K.id].ic); pega(13); gl.uniform3f(P.u.uCor3, viva[0], viva[1], viva[2]); peca(K.id + ':int', 13, ic[0], M(corpo, 0, 0, 0), {c2: ic[1], ac: [...ic[2], 0]}); } if (!E.garagem) peca('motorista', 6, [0, 0, 0], M(corpo, 0, by, bz, null, be), {c2: viva, a: E.olhar || 0, b: E.volante || 0}); }
      const [ex, ey, ez0] = K.esc, ez = this.kit && this.kit.r.escZ !== undefined ? Math.min(ez0, this.kit.r.escZ) : ez0, est = E.pipoco || 0, tubo = (n, x, y, z, e = 1, l = 1) => peca(n, 3, [.12, .11, .11], M(corpo, x, y, z, null, e, l), {a: n === 'takeyari' ? 2 : 1, b: est, c2: V.fogo}); const q = V.escape;
      if (q === 'proprio' || q === 'novo') {} else if (q === 'central') tubo('boca', 0, ey + .02, ez - .04, 1.30); else if (q === 'lateral') { const z0 = K.tras[1] + 1.10; for (const l of [-1, 1]) tubo('lateral', l * (K.larg / 2 - .055), .158, z0, 1, l); } else if (q === 'takeyari') { const e = V.carro === 'pulga' ? .8 : 1; for (const l of [-1, 1]) tubo('takeyari', l * K.larg * .19, ey - .02, zt - .02, e); }
      else for (const l of [-1, 1]) { if (q === 'quatro') for (const o of [-1, 1]) tubo('ponteira', l * (ex + (V.carro === 'cunha' ? .08 : 0)) + o * .056, ey, ez - .03, .95); else tubo('ponteira', l * ex, ey, ez, V.carro === 'navalha' ? 1 : 1.12); }
    }
    if (V.teto && V.teto !== 'nada') { const [ty, tz, te] = K.teto, t = V.teto, dz = {luzes: K.id === 'cacamba' ? .02 : .22, letreiro: 0}[t] || 0; peca({luzes: 'luzes', bagageiro: 'bagageiro', prancha: 'prancha', letreiro: 'letreirinho'}[t], {luzes: 8, bagageiro: 9, prancha: 10, letreiro: 11}[t], [.1, .1, .1], M(corpo, 0, ty, tz + dz, null, t === 'letreiro' ? te * 1.5 : t === 'luzes' ? te * 1.12 : te), {c2: t === 'luzes' ? V.farol : viva, b: 1}); }
    // rodas: giram, esterçam e deitam com a suspensão; não acompanham o balanço do corpo
    const solta = (c.y || 0) - Math.min(.055, (c.y || 0) * .4), raio = .342 * K.e, RD = V.rodas || {}, bt = this.kit ? this.kit.bitola : [0, 0], lr0 = K.frota ? K.lr : .240 * K.e, ri0 = K.frota ? raio * K.aro : .236 * K.e, freios = []; let rd = RD.id ? 'rd:' + RD.id : null; if (rd && !this.M[rd]) { const h = F.malhas[rd]; if (h) { const x = this.M[rd] = this.G.malha(h.m); x.rp = h.rp; this.V[rd] = this.G.vao(x); } else rd = null; }
    const dele = !rd && V.roda === 'propria' && MF, cor = dele && V.aroDele ? MF.rc : V.rodaCor, mt = dele && V.aroDele ? MF.rc[3] : V.rodaMetal; this.tLetra = this.tLetra || this.G.imagem(F.letraPneu()); pega(4); G.tex(P, 'tLetra', this.tLetra);
    for (const [p, f] of [[K.tras, 0], [K.frente, 1]]) { const lr = lr0 * (1 + (RD.tala || 0)) + bt[f] * .55, ri = Math.min(raio * .88, RD.pol ? RD.pol * .0127 : ri0), camb = (V.camb || 0) * (f ? .8 : 1) + (RD.cb ? RD.cb[f] : 0), xb = p[0] + lr0 / 2 + bt[f] * .86 - lr / 2 + (RD.bt ? RD.bt[f] : 0), novo = lr !== lr0 || ri !== ri0, pn = novo || !MF ? (novo ? this.pneuDe(raio, ri, lr) : 'pneu') : K.id + ':pneu';
      for (const l of [1, -1]) { const loc = vezes(eixo(1, f ? c.esterco || 0 : 0), eixo(2, l * camb)), mo = E.monta && E.monta.cat === 'roda' ? Math.pow(1 - F.clamp((E.monta.t - (f ? 0 : .12)) / .55, 0, 1), 3) : 0, px = l * (xb - camb * .12 + mo * 1.3), g = (c.giro || 0) / K.e + mo * 9; let e, ex;
        if (rd) { e = ri / .24624; ex = lr / .235 / e; const rp = this.M[rd].rp, lab = RD.lab || 0; peca(rd, 12, cor, M(giro, px, raio, p[1], loc, e, ex, solta), {g, l, a: mt, c: V.rodaLuz || 0, c2: viva, ac: [rp[0], rp[1], lab, mt > .5 ? .18 : .10]}); }
        else if (dele) { e = ri / ri0; ex = lr / lr0 / e; peca(K.id + ':roda', 12, cor, M(giro, px, raio, p[1], loc, e, ex, solta), {g, l, a: mt, c: V.rodaLuz || 0, c2: viva, ac: RD.lab === undefined ? MF.rp : [MF.rp[0], MF.rp[1], RD.lab, MF.rp[3]]}); }
        else { e = MF ? ri / (.342 * .695) : K.e * ri / ri0; ex = (MF ? lr / .240 : lr / lr0 * K.e) / e; peca('roda' + V.roda, 2, cor, M(giro, px, raio, p[1], loc, e, ex, solta), {g, l, a: V.rodaMetal, b: V.roda === 6 ? 0 : 1, c: V.rodaLuz || 0, c2: viva}); }
        const ke = novo || MF ? 1 : K.e, re = novo || MF ? raio : .342, rr = novo || MF ? ri : .236; gl.uniform4f(P.u.uPneu, RD.letra || 0, rr + (re - rr) * (RD.letra === 3 ? .12 : .26), l * (rr + (re - rr) * (RD.letra === 3 ? .74 : .72)), g); peca(pn, 4, [.01, .01, .01], M(giro, px, raio, p[1], loc, ke, 1, solta), {g, l, a: novo || MF ? K.e : 0, b: MF && MF.fx && !RD.letra ? .262 + (ri / raio - .60) * .2 : 0, c: MF && MF.fx === 2 ? 1 : 0, c2: RD.letraCor || viva});
        if (!esp && this.nivel > 0) { const m = Float32Array.from(M(giro, px, raio, p[1], loc, 1, l, solta)); freios.push([m, f, ri, lr]); } } }
    if (freios.length) this.freios(E, K, freios, RD);
    gl.enable(gl.CULL_FACE);
  }
  // pneu na medida da roda; guarda os últimos
  pneuDe(R, ri, lr) { const k = `pn:${R.toFixed(3)}:${ri.toFixed(3)}:${lr.toFixed(3)}`; if (!this.V[k]) { this.M[k] = this.pneu(R, ri - .002, lr); this.V[k] = this.G.vao(this.M[k]); const L = this.pneus = this.pneus || []; L.push(k); while (L.length > 8) { const q = L.shift(), m = this.M[q], gl = this.gl; gl.deleteVertexArray(this.V[q]); gl.deleteBuffer(m.vb); gl.deleteBuffer(m.ibo); delete this.M[q]; delete this.V[q]; } } return k; }
  // disco e pinça: esterçam com a roda, mas não giram
  freios(E, K, L, RD) { const gl = this.gl, P = this.corDe(E, 'peca', 0), V = E.visual; this.corpoCarro(E, K, P, L[0][0], 9, false); gl.uniform3fv(P.u.uTintas, [].concat(...(V.tintas || [[.02, .02, .02], [.4, .01, .01], [.02, .02, .02], V.viva]))); gl.uniform4f(P.u.uMalha, 0, 0, 0, 1); gl.uniform4f(P.u.uPasse, 0, 0, 0, 0); gl.uniform4f(P.u.uTipo, 0, 0, 0, 0); gl.uniform4f(P.u.uAdes, 0, 0, 0, 0); gl.disable(gl.CULL_FACE); for (const [m, f, ri] of L) { const k = `fr:${f}:${ri.toFixed(3)}:${RD.disco || 'liso'}:${RD.pinca || 'metal'}`; if (!this.V[k]) { const x = this.M[k] = this.G.kit(F.freio(K, { ri, disco: RD.disco || 'liso', pinca: RD.pinca || 'metal', frente: f })); this.V[k] = this.G.vao(x); const q = this.fre = this.fre || []; q.push(k); while (q.length > 8) { const z = q.shift(), y = this.M[z]; gl.deleteVertexArray(this.V[z]); gl.deleteBuffer(y.vb); gl.deleteBuffer(y.ibo); delete this.M[z]; delete this.V[z]; } } gl.uniformMatrix4fv(P.u.uM, false, m); gl.bindVertexArray(this.V[k]); gl.drawElements(gl.TRIANGLES, this.M[k].n, this.M[k].tipo, 0); } }
  // as peças de oficina deste carro: fabrica quando muda, guarda enquanto não muda
  oficina(K, V) {
    const q = V.mods ? V.chave : null, mesmo = this.kitCarro === K.id; this.kitCarro = K.id; if (q === this.kitChave) return; if (q && mesmo && !F.teste) { /* o botão acende primeiro; a peça é fabricada dois quadros depois */ if (this.kitPede !== q) { this.kitPede = q; this.kitFalta = 2; } if (this.kitFalta-- > 0) return; } const gl = this.gl, G = this.G, solta = x => { if (!x) return; gl.deleteVertexArray(x.vao); gl.deleteBuffer(x.m.vb); gl.deleteBuffer(x.m.ibo); }; if (this.kit) { const k = this.kit; solta(k.peca); solta(k.tampa); if (k.corpo) { gl.deleteVertexArray(k.corpo.vao); gl.deleteBuffer(k.corpo.m.ibo); if (k.corpo.proprio) gl.deleteBuffer(k.corpo.m.vb); } } this.kit = null; this.kitChave = q; if (!q) return;
    this.vaoDe(K.malha); const m = this.M[K.malha]; if (!m.cru) m.cru = G.crua(F.malhas[K.malha]); const r = F.fabrica(K, V.mods, m.cru, m), k = this.kit = { larg: r.larg, bitola: r.bitola, r }, sobe = x => { const m = G.kit(x); return { m, vao: G.vao(m), n: x.ix.length, p: x.p, ang: x.ang }; }; if (r.t) k.peca = sobe(r); if (r.tampa) k.tampa = sobe(r.tampa);
    if (r.corpo) { const mm = { vb: r.corpo.by ? G.buffer(r.corpo.by) : m.vb, ib: r.corpo.ix, u16: m.u16, attrs: m.attrs }; k.corpo = { m: mm, proprio: !!r.corpo.by, vao: G.vao(mm), n: r.corpo.faixa[2], faixa: r.corpo.faixa, abas: r.corpo.abas }; }
  }
  // gira um pedaço em volta da dobradiça
  dobra(m, p, a, eixo = 0) { const c = Math.cos(a), s = Math.sin(a), R = eixo === 0 ? [1, 0, 0, 0, c, s, 0, -s, c] : eixo === 1 ? [c, 0, -s, 0, 1, 0, s, 0, c] : [c, s, 0, -s, c, 0, 0, 0, 1], o = new Float32Array(16); for (let k = 0; k < 3; k++) for (let r = 0; r < 3; r++) o[k * 4 + r] = m[r] * R[k * 3] + m[4 + r] * R[k * 3 + 1] + m[8 + r] * R[k * 3 + 2]; const t = [0, 1, 2].map(r => p[r] - (R[r] * p[0] + R[3 + r] * p[1] + R[6 + r] * p[2])); for (let r = 0; r < 3; r++) o[12 + r] = m[12 + r] + m[r] * t[0] + m[4 + r] * t[1] + m[8 + r] * t[2]; o[15] = 1; return o; }
  abas(E, P, m, vidro) { const k = this.kit && this.kit.corpo; if (!k || !k.abas) return; const gl = this.gl; if (!vidro) { gl.disable(gl.CULL_FACE); gl.uniform4f(P.u.uTipo, 0, 1, 0, 0); } for (const a of k.abas) { if (a.des) { if (a.nome === 'esc' && E.visual.escape !== 'proprio') continue; const o = Float32Array.from(m); for (let r = 0; r < 3; r++) o[12 + r] += m[8 + r] * a.des; gl.uniformMatrix4fv(P.u.uM, false, o); } else gl.uniformMatrix4fv(P.u.uM, false, this.dobra(m, a.p, a.ang * (E.abre || 0), a.eixo || 0)); gl.drawElements(gl.TRIANGLES, a.i1 - a.i0, gl.UNSIGNED_SHORT, a.i0 * 2); } gl.uniformMatrix4fv(P.u.uM, false, m); }
  // altura da placa e lugar do nome; a peça montada pode ter mudado a placa de lugar
  sel(K) { const r = this.kit && this.kit.r, s = K.sel || [K.placaY || .5, 0, 0, 0]; return r && r.placaY !== undefined ? [r.placaY, s[1], s[2], s[3]] : s; }
  pecas(E, K, m) { const k = this.kit; if (!k || !(k.peca || k.tampa)) return; const gl = this.gl, P = this.corDe(E, 'peca', 0), V = E.visual; this.corpoCarro(E, K, P, m, 9, false); const T = V.tintas || [[.02, .02, .02], [.4, .01, .01], [.02, .02, .02], V.viva]; gl.uniform3fv(P.u.uTintas, [].concat(...T)); gl.uniform4fv(P.u.uSel, this.sel(K)); gl.uniform4f(P.u.uMalha, 0, 0, 0, 1); gl.uniform4f(P.u.uPasse, 0, E.carro.semE && V.mods.retrovisor ? 1 : 0, E.carro.semD && V.mods.retrovisor ? 1 : 0, 0); gl.enable(gl.CULL_FACE); const poe = x => { gl.bindVertexArray(x.vao); gl.drawElements(gl.TRIANGLES, x.n, x.m.tipo, 0); }; if (k.peca) poe(k.peca); if (k.tampa) { gl.disable(gl.CULL_FACE); gl.uniform4f(P.u.uTipo, 0, 1, 0, 0); gl.uniformMatrix4fv(P.u.uM, false, this.dobra(m, k.tampa.p, k.tampa.ang * (E.abre || 0))); poe(k.tampa); } }
  // lanternas e faróis: a peça inteira, feita sob medida para o carro. Guarda as dos últimos três
  lampDe(K, V) {
    const id = K.id + ':' + F.chaveLentes(V), L = this.lamp = this.lamp || new Map(); if (L.has(id)) { const q = L.get(id); L.delete(id); L.set(id, q); return q; } const G = this.G, gl = this.gl; this.vaoDe(K.malha); const m = this.M[K.malha]; if (!m.cru) m.cru = G.crua(F.malhas[K.malha]); const mo = m.molde || (m.molde = new F.Molde(K, m.cru)), D = F.lentesDe(K, mo, V), q = [];
    for (const d of D || []) { const t = d.T.map((b, i) => G.bytes(b, d.W, d.H, i === 1)), sobe = (x, u) => { const b = u ? { vb: G.buffer(new Uint8Array(x.ab)), ib: x.ix, attrs: [[0, 3, gl.FLOAT, false, 24, 0], [1, 2, gl.SHORT, true, 24, 12], [5, 2, gl.FLOAT, false, 24, 16]] } : G.kit(x); return { m: b, vao: G.vao(b), n: x.ix.length, tipo: x.ix.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT }; }; q.push({ t, tam: d.tam, sg: d.sg, lente: sobe(d.lente, 1), mold: d.mold && sobe(d.mold) }); }
    L.set(id, q); while (L.size > 3) { const [k, v] = L.entries().next().value; L.delete(k); for (const d of v) { d.t.forEach(t => gl.deleteTexture(t)); for (const x of [d.lente, d.mold]) if (x) { gl.deleteVertexArray(x.vao); gl.deleteBuffer(x.m.vb); gl.deleteBuffer(x.m.ibo); } } } return q; }
  lampadas(E, K, m, esp) {
    const V = E.visual, L = this.lampDe(K, V); if (!L.length) return; const gl = this.gl, G = this.G, c = E.carro; gl.enable(gl.CULL_FACE);
    { const P = this.corDe(E, 'peca', 0); this.corpoCarro(E, K, P, m, 9, false); gl.uniform3fv(P.u.uTintas, [].concat(...(V.tintas || [[.02, .02, .02], [.4, .01, .01], [.02, .02, .02], V.viva]))); gl.uniform4fv(P.u.uSel, [-9, 0, 0, 0]); gl.uniform4f(P.u.uPasse, 0, 0, 0, 0); gl.uniform4f(P.u.uMalha, 0, 0, 0, 1); for (const d of L) if (d.mold) { gl.bindVertexArray(d.mold.vao); gl.drawElements(gl.TRIANGLES, d.mold.n, d.mold.tipo, 0); } }
    const P = this.daVez(this.prog(E.garagem ? 'lenteG' : 'lente')), u = P.u; this.liga(P); G.tex(P, 'tFaixa', this.cidade.tFaixa); G.texA(P, 'tFita', this.fita.t); G.tex(P, 'tRuido', this.tRuido); gl.uniformMatrix4fv(u.uM, false, m); gl.uniform4f(u.uMalha, 0, 0, 0, 1); gl.uniform4f(u.uRoda, 0, 1, 0, 0); gl.uniform4f(u.uTipo, 0, 0, 0, 0); gl.uniform4f(u.uLuz, E.lanterna, Math.max(E.freio, 0), E.farol * (V.farolF || 1), E.garagem ? 0 : E.molhado); gl.uniform1f(u.uBat, E.batido || 0); { const a = E.amassa || [0, 0, 0, 0]; gl.uniform4f(u.uAmassa, a[0], a[1], a[2], a[3]); } gl.uniform4f(u.uPisca, E.pisca || 0, E.pisca || 0, 0, 0); gl.uniform4f(u.uLente, V.lente, 0, 0, 0);
    for (const d of L) { gl.uniform4f(u.uFolha, 1 / d.tam[0], 1 / d.tam[1], esp ? 0 : E.garagem ? 28 : this.nivel ? 10 : 6, d.sg); G.tex(P, 'tLn', d.t[0]); G.tex(P, 'tLc', d.t[1]); G.tex(P, 'tLe', d.t[2]); gl.bindVertexArray(d.lente.vao); gl.drawElements(gl.TRIANGLES, d.lente.n, d.lente.tipo, 0); } }
  // onde fica a base do vidro de trás: é de lá que sai o limpador
  vidroTras(K) { if (K.vtras) return K.vtras; const p = K.fio.split(' ').map(q => q.split(',').map(v => v / 100)); let r = [K.alt - .36, -K.comp / 2 + .35]; for (let i = 0; i < p.length - 1; i++) { const [z, y] = p[i], [, y2] = p[i + 1]; if (y2 - y > .11 && y > K.alt * .50 && y2 > K.alt * .74) { r = [Math.max(y, K.alt - .56), z + .04]; break; } } return K.vtras = r; }
  corpoCarro(E, K, P, m, passe, vidro) {
    const gl = this.gl, G = this.G, c = E.carro, V = E.visual, v = this.vaoDe(K.malha), h = this.M[K.malha], u = P.u; this.liga(P); G.tex(P, 'tFaixa', this.cidade.tFaixa); G.texA(P, 'tFita', this.fita.t); G.tex(P, 'tPlaca', this.tPlaca); G.tex(P, 'tRuido', this.tRuido); G.tex(P, 'tAdes', this.tAdes || this.tRuido);
    gl.uniformMatrix4fv(u.uM, false, m); gl.uniform4f(u.uMalha, h.o[0], h.o[1], h.o[2], h.e); gl.uniform4f(u.uRoda, 0, 1, 0, 0); gl.uniform4f(u.uTipo, 0, vidro ? 1 : 0, 0, 0); gl.uniform4f(u.uLuz, E.lanterna, E.freio, E.farol * (V.farolF || 1), E.garagem ? 0 : E.molhado); gl.uniform1f(u.uBat, E.batido || 0); gl.uniform3f(u.uPinta, ...V.pinta); gl.uniform3f(u.uPinta2, ...V.pinta2); gl.uniform4f(u.uAcab, ...V.acab);
    gl.uniform4f(u.uPasse, passe, c.semE ? 1 : 0, c.semD ? 1 : 0, V.vidro[4]); gl.uniform4f(u.uVidro, V.vidro[0], V.vidro[1], V.vidro[2], V.vidro[3]); gl.uniform4f(u.uEspelho, ...K.ret); if (u.uSemCapo) gl.uniform1f(u.uSemCapo, this.kit && this.kit.r ? this.kit.r.semLinha || 0 : 0); if (K.frota) { gl.uniform4fv(u.uVista, K.vis); gl.uniform4fv(u.uJan, K.jan); gl.uniform4fv(u.uChassi, K.chassi); gl.uniform4fv(u.uSel, this.sel(K)); G.tex(P, 'tPA', h.tA); G.tex(P, 'tPB', h.tB); G.tex(P, 'tPC', h.tC); } gl.uniform4f(u.uPisca, E.pisca || 0, E.pisca || 0, 0, 0); { const a = E.amassa || [0, 0, 0, 0], r = E.raspa || [0, 0], t = this.vidroTras(K), q = E.troca; gl.uniform4f(u.uAmassa, a[0], a[1], a[2], a[3]); if (u.uTrinca) gl.uniform4f(u.uTrinca, a[0], a[1], a[2] > .01 ? 1 : 0, a[3]); gl.uniform4f(u.uRaspa, r[0], r[1], 0, 0); gl.uniform4f(u.uTras, t[0], t[1], 0, E.limpador || 0); gl.uniform4f(u.uTroca, q ? 1 : 0, q ? F.mist(-K.comp / 2 - .1, K.comp / 2 + .1, q.p) : 0, 0, 0); gl.uniform3f(u.uAntes, ...(q ? q.cor : V.pinta)); } gl.uniform4f(u.uLente, V.lente, K.barra[0], K.barra[1], K.barra[2]); gl.uniform4f(u.uAdes, this.tAdes ? 1 : 0, K.comp, V.adesivo === 'volume' ? 1 : 0, this.tVinil ? 1 : 0); gl.uniform4fv(u.uAcab2, V.acab2 || [0, 0, 0, .04]); gl.uniform3fv(u.uCorB, V.corB || V.pinta2); gl.uniform1fv(u.uZona, V.zona || this.semZona); gl.uniform4fv(u.uZoG, K.zoG || (K.zoG = F.zonas(K))); G.tex(P, 'tVinil', this.tVinil || this.tRuido); gl.uniform3f(u.uAdA, ...V.adA); gl.uniform3f(u.uAdB, ...V.adB); gl.bindVertexArray(passe !== 9 && this.kit && this.kit.corpo ? this.kit.corpo.vao : v);
  }
  // chegou um lote de carros leves: viram tipos novos no trânsito
  visita(nomes, malhas, fo) {
    const gl = this.gl, G = this.G; F.visitas = []; for (const f of this.frota.slice(10)) { gl.deleteBuffer(f.b); gl.deleteBuffer(f.m.vb); gl.deleteBuffer(f.m.ibo); gl.deleteVertexArray(f.vao); } if (this.tLA) { gl.deleteTexture(this.tLA); gl.deleteTexture(this.tLB); } this.tLA = G.folha(fo.A, true); this.tLB = G.folha(fo.B, false);
    F.TIPOS.length = this.frota.length = 10; F.MED.length = 10; nomes.forEach((id, i) => { const K = F.CARROS[id]; if (!K) return; const t = {n: id, c: K.comp, l: K.larg, pele: 'frota', K, malha: malhas[id], y: K.lan[1], x: K.lan[0], fy: K.fy, fx: K.fx, cel: [i % 5 / 5, (i / 5 | 0) / 2, .2, .5], fab: K.fabrica.pinta || F.hsl(...K.fabrica.cor)}; F.TIPOS.push(t); F.MED.push([K.comp, K.larg]); this.frota.push(this.lote(t)); F.visitas.push(F.TIPOS.length - 1); });
  }
  vidros(E) { if (!this.nivel) return; const gl = this.gl, V = E.visual, K = F.CARROS[V.carro] || F.CARROS.navalha, B = this.basCorpo, p = this.basPos, I = this.I; for (let k = 0; k < 3; k++) { I[k * 4] = B[k * 3]; I[k * 4 + 1] = B[k * 3 + 1]; I[k * 4 + 2] = B[k * 3 + 2]; I[k * 4 + 3] = 0; } I[12] = p[0]; I[13] = p[1]; I[14] = p[2]; I[15] = 1; gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LESS); /* a chapa já pintada tem a mesma profundidade: a placa pula ela sem fazer conta */ const P = this.corDe(E, K.id, 1); this.corpoCarro(E, K, P, I, 1, true); this.casco(K, V); this.abas(E, P, Float32Array.from(I), 1); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); }
};
}
