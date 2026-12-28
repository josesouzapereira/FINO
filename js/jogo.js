// O maestro: estados do jogo, câmera, tempo e a ligação entre regras, cidade, som e tela.
window.FINO = window.FINO || {};
{
const F = FINO, C = F.clamp, M = F.mist, calmo = matchMedia('(prefers-reduced-motion:reduce)');
const PARTIDA = 20, LETREIRO = 35; // metros: onde o carro espera e onde fica o FINO de neon
// pontos da cena, nível de detalhe (0 a 2), 4 amostras por ponto
const DEGRAUS = [[.45e6, 0, 0], [.62e6, 0, 0], [.85e6, 1, 0], [1.1e6, 1, 0], [1.3e6, 1, 1], [1.7e6, 1, 1], [2.2e6, 2, 1], [2.8e6, 2, 1]];
const mole = (a, b, dt, k) => a + (b - a) * (1 - Math.exp(-dt * k));

const J = F.jogo = {
  estado: 'carga', t: 0, escala: 1, sus: 1, lampejo: 0, clarao: 0, proxRaio: 6, faiscas: [], halos: [], previa: null, dado: null, ultimo: 0, olhar: { a: .62, b: .2, d: 6.2, alvoA: .62, alvoB: .2, alvoD: 6.2 }, cam: { x: 0, y: 1.2, s: 0, guina: 0, arfa: 0, rola: 0, fov: .8 }, E: null, tempoFoco: 0, dicas: {},

  async comeca() {
    F.guarda.le(); const d = F.guarda.d, tela = this.tela = new F.Tela(); this.som = new F.Som(); this.som.ligado = !!d.som; this.som.sem = d.som === 2; this.som.aoTrocar = f => tela.trocou(f); tela.faixa = this.som.prevista(); tela.som(d.som); tela.graf(d.graf || 0); tela.carga(.5);
    const m = navigator.deviceMemory; F.leve = (m && m <= 3) || (navigator.hardwareConcurrency || 8) <= 3;
    const P = this.pintor = new F.Pintor(document.getElementById('tela')); if (!P.G) { tela.carga(1, 'Este navegador não abre jogos em 3D. Tente no Chrome ou no Safari atualizado.'); return; }
    this.letras = Promise.all(['300 40px Fino', '900 40px Fino'].map(f => document.fonts.load(f, 'FINO 12')).concat(['300 40px Nihon', '800 40px Nihon'].map(f => document.fonts.load(f, 'カ東')))).catch(() => { });
    await Promise.race([this.letras, new Promise(r => setTimeout(r, 4000))]); tela.carga(.65); await espera(); try { await F.carrega(d.usa.carro); } catch (e) { F.troca('navalha'); } try { P.monta(F.guarda.d.usa.carro); } catch (e) { console.error(e); tela.carga(1, 'O desenho falhou neste aparelho: ' + String(e.message).slice(0, 60)); return; } tela.carga(.88); await espera();
    this.R = new F.Regras((Math.random() * 1e9) | 0); this.vida = new F.Vida(this); this.veste(); this.tamanho();
    P.gl.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); tela.carga(1, 'O celular fechou o desenho. Recarregue a página.'); document.getElementById('carga').hidden = false; document.getElementById('carga').style.opacity = 1; this.estado = 'morto'; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.estado === 'corrida') this.pausa(true); if (this.som.c) this.som.c.suspend().catch(() => { }); } else { this.ultimo = 0; if (this.som.c) this.som.c.resume().catch(() => { }); } });
    this.abre(); this.quadro(.016); tela.carga(1); await espera(); tela.semCarga(); if (!F.teste) requestAnimationFrame(t => this.gira(t)); this.som.adianta();
  },
  textoPlaca() { const p = F.guarda.d.usa.placa; return p.slice(0, 2) + '-' + p.slice(2); },
  placa() { this.veste(); },
  // guarda como o carro estava, para a tinta nova correr por cima e a peça nova encaixar
  mudou(cat) { if (this.estado !== 'garagem' || !this.visual) return; const v = this.visual; if (cat === 'pintura' || cat === 'acab') this.troca = { p: 0, cor: [...v.pinta] }; else if (['roda', 'aro', 'asa', 'escape', 'teto'].includes(cat)) this.monta = { cat: cat === 'aro' ? 'roda' : cat, t: 0 }; this.som.peca && this.som.peca(cat); },
  veste() {
    const d = F.guarda.d, cat = this.tela.cat; let u = { ...d.usa }; if (this.previa && cat === 'carro') u = { ...F.visualDe(this.previa) }; else if (this.previa && cat !== 'placa') u[cat] = this.previa; const K = F.CARROS[u.carro] || F.CARROS.navalha, P = this.pintor;
    // carro da frota ainda não chegou: segura o que está na tela e troca quando a malha vier
    if (K.frota && P && P.V && !P.V[K.id] && !F.malhas[K.id]) { this.espera = K.id; F.carrega(K.id).then(() => { if (this.espera === K.id) { this.espera = null; this.veste(); } }).catch(() => { if (this.espera === K.id) { this.espera = null; this.tela.semMalha(); } }); if (this.K) return; }
    this.usa = u; this.visual = F.aparencia(u, this.R && this.R.lug.b); this.K = K; F.medidas(K); if (this.som && this.som.voz) this.som.voz(K.voz || 0); if (P && P.cidade) P.placa(u.placa.slice(0, 2) + '-' + u.placa.slice(2), K.nome); if (P && P.cidade) P.adesivo(this.visual.adesivo, K.id, u.placa);
  },

  // ---------------------------------------------------------------- estados
  // troca os carros que circulam: um lote novo da frota por vez
  rua() { if (F.loteNovo) { const [m, fo] = F.loteNovo; F.loteNovo = null; try { this.pintor.visita(Object.keys(m), m, fo); } catch (e) { console.error(e); } } setTimeout(() => F.chamaLote(), 2500); },
  abre() { this.rua(); this.vida.zera(); this.pintor.cidade.nAtras = 1; this.estado = 'abertura'; this.tamanho(); this.previa = null; this.veste(); this.R.reinicia(PARTIDA, .62); const R = this.R; R.x = F.letreiroTitulo.centro; R.v = 0; this.cidadeRua(true); this.pintor.cidade.acendeTudo(.62); this.faiscas.length = 0; this.som.volta(); this.tela.abre(F.guarda.d); this.camT = 0; this.escala = this.sus = 1; this.tela.limpaCotas(); this.marcaCam(); },
  cidadeRua(letreiro) { const c = this.pintor.cidade, cor = F.cor('#ff1fae'); c.modo = 'rua'; c.extra = letreiro ? { P: [], S: [], H: [], K: [['letreiro', 0, 0, LETREIRO, 0, 1, 1, 1, .37, cor, .02]] } : null; c.pronta = -1; },
  dirige() { // sai pelo vão entre o I e o N: o primeiro fino é com o próprio nome do jogo
    if (this.estado !== 'abertura') return; this.som.acorda(); this.estado = 'indo'; this.passouLetra = false; this.comecaCorrida(PARTIDA); this.R.x = F.letreiroTitulo.centro; this.R.v = 6; this.tela.mostra('hud'); this.som.turbo && this.som.sopro && this.som.c && this.som.sopro(this.som.c.currentTime, .3, 0, 300, 1800, .8, .7); this.telaCheia(); },
  recomeca() { this.som.acorda(); this.previa = null; this.veste(); this.estado = 'corrida'; this.tamanho(); this.comecaCorrida(PARTIDA + 60); this.cidadeRua(false); this.pintor.cidade.acendeTudo(.02); this.pintor.cidade.onda(this.R.s, .5); this.tela.mostra('hud'); this.marcaCam(true); this.tela.aviso('Centro', null, '中心', 1.4); this.telaCheia(); },
  saiGaragem() {
    if (this.estado !== 'garagem') return; this.som.acorda(); this.previa = null; this.troca = null; this.veste(); if (this.espera) { this.recomeca(); return; } this.saiT = 0; this.estado = 'saindo'; this.fase = 0; this.tela.mostra(); this.som.portao && this.som.portao(0); Object.assign(this.olhar, { alvoA: 0, alvoB: .16, alvoD: 7.2 }); while (this.olhar.a > Math.PI) this.olhar.a -= 2 * Math.PI; this.telaCheia();
  },
  naRua() { // a mesma oficina, agora em pé no meio da rua
    this.fase = 1; this.comecaCorrida(PARTIDA + 60); this.cidadeRua(false); const c = this.pintor.cidade; c.acendeTudo(.02); c.onda(this.R.s, .5); this.R.x = 0; this.R.v = 0; this.R.vx = 0; this.S0 = this.R.s; this.tamanho(); this.marcaCam(true); this.som.portao && this.som.portao(1);
  },
  comecaCorrida(s) { this.rua(); const R = this.R; this.vida.zera(); this.pintor.temFoto = false; this.pintor.cidade.nAtras = 1; R.R = F.sorte((Math.random() * 1e9) | 0); R.reinicia(s, .45); this.vmax = 0; this.retro = 0; this.faiscas.length = 0; this.escala = this.sus = 1; this.som.volta(); this.tela.solta(); this.tela.limpaCotas(); this.tela.semAviso(); this.tela.cache = {}; document.getElementById('riscos').innerHTML = ''; this.dicas = {}; this.tela.dica(''); this.novato = F.guarda.d.corridas < 2; },
  vaiGaragem() { this.som.acorda(); this.vida.zera(); this.estado = 'garagem'; this.troca = null; this.pintor.cidade.nAtras = 1; this.previa = null; this.som.volta(); this.R.reinicia(0, .8); this.R.x = 0; this.R.v = 0; const c = this.pintor.cidade; c.modo = 'garagem'; c.extra = c.cena(0, F.montaGaragem); c.pronta = -1; this.veste(); this.tamanho(); this.catFeita = false; this.tela.garagem('carro'); Object.assign(this.olhar, { a: 1.3, b: .12, d: 8 }); setTimeout(() => this.pintor.aquece(), 350); },
  olha(cat) { if (this.estado === 'saindo') return; const o = this.olhar, comp = this.K ? this.K.comp : 4.5, p = { carro: [2.42, .13, 4.4 + comp * .52], pintura: [.74, .15, 6.9], acab: [.86, .16, 6.6], adesivo: [1.36, .14, 6.6], neon: [.95, .09, 6.6], farol: [2.62, .08, 6.2], lente: [.30, .10, 5.6], vidro: [.62, .22, 5.8], fogo: [.42, .10, 5.4], roda: [1.30, .05, 5.0], aro: [1.24, .06, 5.0], asa: [.45, .24, 6.2], escape: [.36, .06, 5.0], susp: [1.42, .03, 6.2], teto: [.70, .24, 6.4], placa: [.04, .09, 4.9] }[cat]; if (this.ultCat === cat && this.previa !== undefined && this.catFeita) return; this.ultCat = cat; this.catFeita = true; [o.alvoA, o.alvoB, o.alvoD] = p; if (this.K) o.alvoD += cat === 'carro' ? Math.max(0, this.K.alt - 1.45) * 1.3 : (comp - 4.52) * .62 + Math.max(0, this.K.alt - 1.45) * .8; },
  giraCarro(dx, dy) { const o = this.olhar; o.alvoA -= dx * .009; o.alvoB = C(o.alvoB + dy * .004, .02, .75); },
  confirma(toque) { if (this.estado === 'abertura') this.dirige(); else if (this.estado === 'fim' && this.fimT > .9) this.recomeca(); else if (this.pausado && !toque) this.pausa(false); },
  pausa(v) { document.getElementById('hud').classList.toggle('parado', !!v); if (this.estado !== 'corrida' && !this.pausado) return; const p = v === undefined ? !this.pausado : v; this.pausado = p; this.tela.mostra(...(p ? ['hud', 'pausa'] : ['hud'])); this.tela.solta(); this.ultimo = 0; },
  // ligado, só efeitos (para ouvir a sua música por fora), desligado
  alternaSom() { this.poeSom([1, 2, 0][F.guarda.d.som]); },
  poeSom(v) { const d = F.guarda.d; d.som = v; F.guarda.grava(); this.som.liga(!!v); this.som.semMusica(v === 2); this.tela.som(v); },
  escolheFaixa(f) { if (F.guarda.d.som !== 1) this.poeSom(1); if (this.som.faixa !== f || !this.som.radio.deck) this.som.sintoniza(f); this.tela.marcaFaixas(); },
  telaCheia() { if (!this.tela.toque || this.pediuCheia) return; this.pediuCheia = true; const e = document.documentElement; try { const p = e.requestFullscreen && e.requestFullscreen({ navigationUI: 'hide' }); p && p.then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => { })).catch(() => { }); } catch (x) { } },

  // ---------------------------------------------------------------- qualidade: uma escada de degraus
  tamanho() {
    const T = this.tela, P = this.pintor; if (!P || !P.cidade || !T.W) return; const g = F.guarda.d.graf || 0, area = T.W * T.H, dpr = Math.min(window.devicePixelRatio || 1, 3); if (this.passo === undefined) this.passo = C(F.guarda.d.passo ?? (F.leve ? 1 : 4), 0, DEGRAUS.length - 1);
    const [pts, nivel, ms] = g === 1 ? [2.6e6, 2, 1] : g === 2 ? [.62e6, 0, 0] : DEGRAUS[this.passo], tela = Math.min(dpr, Math.sqrt((nivel ? 3.1e6 : 1.4e6) / area)), e = Math.min(tela, Math.sqrt(pts / area));
    P.canvas.width = Math.round(T.W * tela); P.canvas.height = Math.round(T.H * tela); if (P.nivel !== nivel || P.semLiso !== !ms) { P.nivel = nivel; P.semLiso = !ms; P.w = 0; } P.tamanho(T.W * e, T.H * e, this.estado === 'garagem');
  },
  qualidade() { const d = F.guarda.d; d.graf = ((d.graf || 0) + 1) % 3; F.guarda.grava(); this.rt = null; this.tela.graf(d.graf); this.tamanho(); },
  ritmo(ms) { // no automático: desce um degrau só quando isso melhora a velocidade, sobe quando sobra folga
    if (F.guarda.d.graf) return; const r = this.rt = this.rt || { n: 0, s: 0, bom: 0, trava: 0, ant: 0, foi: 0, teto: DEGRAUS.length - 1 }; if (ms > 120 || this.t < 1.5) return; r.n++; r.s += ms; if (r.n < 50) return; const m = r.s / r.n; r.n = r.s = 0;
    const fixa = () => { F.guarda.d.passo = this.passo; F.guarda.grava(); };
    if (r.foi < 0) { if (m > r.ant * .93) { this.passo -= r.foi; r.trava = 40; this.tamanho(); } else fixa(); r.foi = 0; return; } if (r.foi > 0) { if (m > Math.max(17.8, r.ant * 1.08)) { r.teto = --this.passo; this.tamanho(); } else fixa(); r.foi = 0; return; }
    if (r.trava > 0) { r.trava--; return; } if (m > 19.5 && this.passo > 0) { r.bom = 0; r.ant = m; r.foi = m > 30 && this.passo > 2 ? -2 : -1; this.passo += r.foi; this.tamanho(); } else if (m < 17.6) { if (++r.bom > 4 && this.passo < r.teto && !(this.estado === 'corrida' && this.R.tensao > .05)) { r.bom = 0; r.ant = m; r.foi = 1; this.passo++; this.tamanho(); } } else r.bom = 0;
  },
  gira(t) { if (this.estado === 'morto') return; requestAnimationFrame(q => this.gira(q)); const ms = this.ultimo ? t - this.ultimo : 16; this.ultimo = t; if (document.hidden) return; this.ritmo(ms); this.quadro(Math.min(ms / 1000, .05), ms); },

  // ---------------------------------------------------------------- um quadro
  quadro(dt, ms = 16) {
    const R = this.R, c = this.pintor.cidade; if (this.estado === 'saindo' && !this.pausado) this.sai(dt); const jogando = this.estado === 'corrida' || this.estado === 'indo'; if (this.pausado) dt = 0; this.escala = mole(this.escala, this.sus, dt, this.sus < this.escala ? 30 : 5); const d = dt * this.escala; this.t += d; this.camT = (this.camT || 0) + dt;
    let ent = { vira: 0, gas: 0, freio: 0, turbo: false }; if (jogando && dt) { ent = this.tela.entrada(); if (this.estado === 'indo') { ent.vira = 0; ent.gas = 1; ent.freio = 0; ent.turbo = false; R.v = Math.max(R.v, Math.min(34, R.v + 30 * d)); } }
    if (this.estado === 'corrida' || this.estado === 'indo' || this.estado === 'batida' || this.estado === 'fim') { let falta = d; while (falta > 1e-5) { const p = Math.min(falta, 1 / 90); R.passo(p, ent); if (ent.turbo && R.turboT > 0) this.tela.usouTurbo(); falta -= p; } if (this.estado === 'indo') { R.x = F.letreiroTitulo.centro; R.vx = 0; if (!this.passouLetra && R.s > LETREIRO) { this.passouLetra = true; const folga = Math.round(((F.letreiroTitulo.pos.N[0] - F.letreiroTitulo.pos.I[1]) - F.LARG) / 2 * 100); this.toque({ cm: folga, lado: 1, p: 1 - folga / 95, pts: 0, corrente: 1 }); R.luz = .62; } if (R.s > LETREIRO + 14) { this.estado = 'corrida'; F.guarda.d.corridas < 1 || this.tela.aviso('Centro', null, '中心', 1.4); } } }
    for (const e of R.eventos) this.recebe(e); R.eventos.length = 0; if (this.estado === 'batida') { this.fimT += dt; if (this.fimT > .55) this.sus = mole(this.sus, 1, dt, 2); if (this.fimT > 2.3) this.acaba(); } else if (this.estado === 'fim') this.fimT += dt;
    if (jogando) { this.vmax = Math.max(this.vmax, R.v); this.ensina(dt, ent); }
    c.corre(d || 1e-6, this.cam.s || 0, this.estado === 'batida' || this.estado === 'fim' ? 0 : this.estado === 'garagem' ? .8 : R.luz, R.turbo);
    this.camera(dt, d); this.anima(d); this.vida.passo(dt, d); if (this.troca && (this.troca.p += dt * 1.25) > 1) this.troca = null; if (this.monta) { this.monta.t += dt; if (this.monta.t > .9) this.monta = null; } this.pinta(dt, d); this.vida.depois(); this.misturaSom(ent); if (jogando) this.tela.hud(R, ms);
    const b = R.lug.b, k = F.via(R.s, this.tv = this.tv || {}).k > .5 ? R.lug.prox : b; this.tela.cores(k.a, k.b);
  },

  sai(dt) {
    const R = this.R; this.saiT += dt; if (this.fase === 0) { if (this.saiT > .62) this.naRua(); return; } const t = this.saiT - .62; this.portao = F.suave(.10, 1.15, t) * 3.35; const ac = F.suave(.70, 1.5, t) * 27; R.v = Math.min(34, R.v + ac * dt); R.gas = ac > 1 ? 1 : 0; R.s += R.v * dt; R.giro += R.v * dt / .342; R.freio = t < .7 ? 1 : 0; R.lug = F.lugar(R.s); if (R.s > this.S0 + 11) { this.estado = 'corrida'; this.tela.mostra('hud'); this.tela.solta(); F.guarda.d.corridas < 1 || this.tela.aviso('Centro', null, '中心', 1.4); this.som.turbo && this.som.sopro && this.som.c && this.som.sopro(this.som.c.currentTime, .3, 0, 300, 1800, .8, .7); }
  },

  recebe(e) {
    const R = this.R, T = this.tela, S = this.som; switch (e.tipo) {
      case 'fino': this.toque(e); break;
      case 'pronto': S.cheio(); this.pintor.cidade.onda(R.s, .3); if (!this.dicas.turbo) { this.dicas.turbo = 1; } break;
      case 'turbo': S.turbo(); this.lampejo = 1; this.sacode = 1; T.dica(''); this.dicas.usou = 1; F.guarda.d.viu |= 2; break;
      case 'fimTurbo': S.fimTurbo(); break;
      case 'raspou': S.faisca && S.c && S.faisca(S.c.currentTime, .5); break;
      case 'encostou': this.retro++; this.vida.encostou(e); S.retrovisor(e.lado * .6); this.solta(R.x + e.lado * F.LARG / 2, 1.0, R.s + .5, 26, e.lado, .8); this.sacode = 1.2; T.aviso(R.espelho.e || R.espelho.d ? 'Lá se foi um retrovisor' : 'Sem retrovisor nenhum', 'Encostar desse lado de novo acaba a corrida.', null, 1.7); vib(60); break;
      case 'retrovisor': T.retro = true; break;
      case 'bairro': S.bairro(); T.aviso(e.b.nome, { 'Minhocão': 'A esquerda vem na contramão: vale o dobro.', 'Apagão': 'Faltou luz. Só os finos acendem a rua.' }[e.b.nome] || (e.volta && !e.b.i ? `A luz voltou. Volta ${e.volta + 1}.` : e.volta ? `Volta ${e.volta + 1}.` : T.retro ? 'Retrovisores novos.' : null), e.b.jp, e.b.contramao || e.b.apagao ? 3 : 2.2); T.retro = false; this.veste(); break;
      case 'seta': S.tique(1); break;
      case 'bateu': this.bateu(e); break;
    }
  },
  toque(e) {
    this.vida.fino(e); const R = this.R, p = this.tela3d(R.x, .9, R.s); this.tela.cota(e, p[0], p[1]); this.som.c && this.som.fino(e); this.pintor.cidade.onda(R.s, .22 + .62 * e.p); this.lampejo = Math.max(this.lampejo, .25 + .6 * e.p); if (e.cm <= 9 && !calmo.matches) { this.escala = .42; this.sus = 1; this.som.tropeca(); } this.sacode = Math.max(this.sacode || 0, .5 * e.p); if (e.cm <= 14) this.solta(R.x + e.lado * F.LARG / 2, .7, R.s, 7, e.lado, .5); vib(e.cm <= 10 ? 28 : e.cm <= 30 ? 14 : 0); this.dicas.finos = (this.dicas.finos || 0) + 1; if (F.guarda.d.usa.placa === '3112') this.fogos(1 + (e.p > .6) + (e.p > .85));
  },
  bateu(e) {
    this.vida.bateu(e); const R = this.R; this.estado = 'batida'; this.fimT = 0; this.escala = .12; this.sus = .22; this.som.bate(); { const c = this.pintor.cidade; c.nAtras = 3; c.pronta = -1; } vib([90, 50, 160]); this.pintor.cidade.apaga(R.s); this.lampejo = 1.6; this.sacode = 2.4; this.tela.semAviso(); this.tela.dica(''); this.tela.limpaCotas(); this.tela.mostra(); this.ladoCam = -e.lado; this.solta(R.x + e.lado * .6, .7, R.s + (e.v.dir < 0 || Math.abs(e.v.x - R.x) < 1.2 ? 2.1 : 0), 90, e.lado, 1.6); this.lugBat = R.lug;
  },
  acaba() {
    const R = this.R, q = { pontos: Math.floor(R.pontos), finos: R.finos, vaos: R.vaos, melhor: R.melhor, maiorCorrente: R.maiorCorrente, turbos: R.turbos, dist: R.dist, carro: this.K.id, longe: this.lugBat.b.i + this.lugBat.volta * F.bairros.length, retrovisores: this.retro, vmax: Math.round(this.vmax * 3.6), onde: { Centro: 'Parou no Centro', Liberdade: 'Parou na Liberdade', 'Túnel': 'Parou no Túnel', Marginal: 'Parou na Marginal', 'Minhocão': 'Parou no Minhocão', 'Apagão': 'Parou no Apagão' }[this.lugBat.b.nome] }; const novas = F.fecha(q); this.estado = 'fim'; this.fimT = 0; this.som.lenta(); this.tela.fim(q, novas, this.vida.marca && this.pintor.leFoto(), this.vida.marca); if (novas.length) setTimeout(() => this.som.cheio(), 350);
  },
  // ensina na própria rua, uma coisa de cada vez, e some quando a pessoa já fez
  ensina(dt, ent) {
    const R = this.R, D = this.dicas, T = this.tela, viu = F.guarda.d.viu; D.t = (D.t || 0) + dt; let m = ''; const tq = T.toque; if (this.estado === 'indo') return;
    if (this.novato && !(viu & 1)) { D.virou = (D.virou || 0) + Math.abs(ent.vira) * dt; D.gas = (D.gas || 0) + ent.gas * dt; if (D.virou < .5 || D.gas < .8) m = tq ? 'Polegar esquerdo vira. Direito segura pra acelerar.' : 'Setas viram e aceleram.'; else if (!D.finos && D.t < 26) m = 'Agora passe rente a um carro.'; else if (D.finos) F.guarda.d.viu |= 1; }
    if (R.pronto && !(viu & 2)) m = tq ? 'Cidade acesa. Suba o polegar direito: turbo.' : 'Cidade acesa. Espaço: turbo.'; else if (R.luz < .10 && D.finos && R.turboT <= 0 && !D.escuro && R.lug.b.apagao !== 1) { D.escuro = D.t; } if (D.escuro && D.t - D.escuro < 2.6 && this.novato) m = m || 'A cidade apagou. Tire um fino pra acender.'; if (m !== D.m) { D.m = m; T.dica(m); }
  },

  // ---------------------------------------------------------------- câmera
  marcaCam(salta) { this.cam.pronta = false; },
  camera(dt, d) {
    const R = this.R, c = this.cam, t = this.t, L = this.larguraFov(); const treme = calmo.matches ? .25 : 1; this.sacode = (this.sacode || 0) * Math.exp(-dt * 5); let a;
    if (this.estado === 'garagem' || (this.estado === 'saindo' && this.fase === 0)) { const o = this.olhar; o.a = mole(o.a, o.alvoA, dt, 5); o.b = mole(o.b, o.alvoB, dt, 5); o.d = mole(o.d, o.alvoD, dt, 5); const cb = Math.cos(o.b), ux = Math.sin(o.a) * cb, uz = -Math.cos(o.a) * cb, uy = Math.sin(o.b); let D = Math.min(o.d, 5.9 / Math.max(Math.abs(ux), .01), 8.7 / Math.max(Math.abs(uz), .01), 2.4 / Math.max(uy, .01)); if (ux > .01 && uz > .01) D = Math.min(D, Math.max(4.9 / ux, 5.5 / uz)); // a câmera não atravessa parede, forro nem a máquina de bebida
      { const q = this.estado === 'garagem' ? { roda: .27, aro: .27, escape: .34 }[this.ultCat] || 0 : 0; if (q !== (this.elevaAlvo || 0)) { if (this.som.eleva && this.estado === 'garagem') this.som.eleva(q > (this.elevaAlvo || 0) ? 1 : 0); this.elevaAlvo = q; } this.ergue = mole(this.ergue || 0, q, dt, q ? 3.4 : this.estado === 'saindo' ? 9 : 4.2); }
      const x = ux * D, z = uz * D, y = .55 + uy * D + this.ergue * .5, alto = this.ergue * .72 + ( this.ultCat === 'roda' || this.ultCat === 'aro' || this.ultCat === 'escape' ? .46 : this.ultCat === 'placa' ? .58 : .52); Object.assign(c, { x, y, s: z, guina: Math.atan2(-x, -z), arfa: Math.atan2(alto - y, Math.hypot(x, z)) - .045, rola: 0, fov: 2 * Math.atan(.3425 * Math.pow(o.d / D, .9)) }); return; }
    if (this.estado === 'abertura') { const k = this.camT; a = { x: R.x - 1.55 + Math.sin(k * .16) * .22, y: 1.16 + Math.sin(k * .21) * .06, s: R.s - 7.0 + Math.sin(k * .13) * .25, guina: .075 + Math.sin(k * .16) * -.012, arfa: .128, rola: 0, fov: .80 * L }; }
    else if (this.estado === 'batida' || this.estado === 'fim') { const k = this.camT = this.fimB === undefined ? 0 : this.camT, q = this.estado === 'fim' ? 2.3 + this.fimT : this.fimT, l = this.ladoCam || 1, hw = F.via(R.s, {}).hw - .6, f = F.suave(0, 2.6, q), volta = F.suave(1.5, 5.4, q), dist = M(M(6.6, 6.9, f), 6.3, volta), fim_ = C((R.guina || 0) + l * 2.42, -l * 9 < 0 ? -9 : -9, 9), ang = M(l * M(0, .62, f), l * F.clamp(l * fim_, 1.9, 3.3), volta) + l * q * .012, x = C(R.x - Math.sin(ang) * dist, -hw, hw), s = R.s - Math.cos(ang) * dist, y = M(1.9, 1.02, f), px = R.x + (this.estado === 'fim' ? -.2 : 0) * f; a = { x, y, s, guina: Math.atan2(px - x, R.s - s) + .10 * f, arfa: Math.atan2(.62 - y, Math.hypot(px - x, R.s - s)) + .16 * f, rola: 0, fov: M(.95, .86, f) * L }; }
    else { const T = R.turbo, v = R.v / 60, acel = C((R.topo + 29 * T - R.v) / 30, 0, 1), dist = 6.5 + (this.K.comp - 4.52) * .5 + .8 * T + .5 * C(v - .5, 0, 1), alt = 2.12 + Math.max(0, this.K.alt - 1.29) * .9 - .50 * T; const hx = R.x * .86; if (!c.pronta || c.cx === undefined || this.estado === 'indo') c.cx = hx; c.cx = mole(c.cx, hx, d, 8.5); const foco = R.x - c.cx; a = { x: c.cx, y: alt, s: R.s - dist, guina: foco * .035 + R.vx * .0032, arfa: -.052 + .024 * T, rola: -R.vx * .0021, fov: (.90 + .10 * C(v, 0, 1.3) + .24 * T) * L };
      const n = treme * (.0030 * v * v + .012 * T + .016 * this.sacode + .012 * (R.raspando ? 1 : 0) + .004 * R.tensao); a.x += Math.sin(t * 61) * n * .8; a.y += Math.sin(t * 53 + 1) * n; a.guina += Math.sin(t * 47 + 2) * n * .16; a.rola += Math.sin(t * 39) * n * .22; }
    if (this.estado === 'saindo') { const q = F.suave(.0, 1.0, this.saiT - .62); a.y = M(1.15, a.y, q); a.arfa = M(.015, a.arfa, q); a.s = R.s - M(6.3, 6.5, q); a.fov *= M(.92, 1, q); }
    if (!c.pronta || this.estado === 'abertura') { Object.assign(c, a); c.pronta = true; c.est = this.estado; } else if (this.estado === 'indo' || (this.estado === 'corrida' && this.R.s < LETREIRO + 90 && this.R.ini === PARTIDA)) { const k = 2.6; for (const n of ['x', 'y', 'guina', 'arfa', 'rola', 'fov']) c[n] = mole(c[n], a[n], d, k + Math.max(0, R.s - 60) * .1); c.rel = mole(c.rel ?? -7, a.s - R.s, d, 2.4); c.s = R.s + c.rel; } else if (this.estado === 'batida' && this.fimT < 1.2) { for (const n of ['x', 'y', 'guina', 'arfa', 'rola', 'fov']) c[n] = mole(c[n], a[n], dt, 3.2); c.rel = mole(c.rel ?? -6.5, a.s - R.s, dt, 3.2); c.s = R.s + c.rel; } else { Object.assign(c, a); c.rel = a.s - R.s; }
    if (this.estado === 'batida' || this.estado === 'fim') { const n = treme * .05 * this.sacode; c.y += Math.sin(this.t * 300) * n; c.rola += Math.sin(this.t * 220) * n * .4; }
  },
  larguraFov() { const a = this.tela.W / this.tela.H; return a < 1.75 ? 1 + (1.75 - a) * .22 : a > 2.1 ? 1 - (a - 2.1) * .10 : 1; },
  // ponto da rua -> pixel do palco
  tela3d(x, y, s) { const c = this.cam, p = this.pintor, d = s - c.s, vp = p.vp, X = vp[0] * x + vp[4] * y - vp[8] * d + vp[12], Y = vp[1] * x + vp[5] * y - vp[9] * d + vp[13], W = vp[3] * x + vp[7] * y - vp[11] * d + vp[15]; return [(X / W * .5 + .5) * this.tela.W, (.5 - Y / W * .5) * this.tela.H]; },

  // ---------------------------------------------------------------- faíscas
  solta(x, y, s, n, lado, forca) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = Math.random(); this.faiscas.push({ x, y, s, vx: -lado * q * 5 * forca + Math.cos(a) * 3.2 * forca, vy: 1.2 + Math.random() * 5.5 * forca, vs: this.R.v * (.35 + .6 * Math.random()) + Math.sin(a) * 4, t: .55 + Math.random() * .75, w: 1 + Math.random() * 1.1 }); } if (this.faiscas.length > 420) this.faiscas.splice(0, this.faiscas.length - 420); },
  // segredo da placa 31-12: cada fino solta fogos no céu da cidade
  fogos(n) { const R = this.R; for (let k = 0; k < n; k++) { const x = (Math.random() - .5) * 90, y = 52 + Math.random() * 38, s = R.s + 130 + Math.random() * 120, c = 1 + (Math.random() * 4 | 0), f = 34 + Math.random() * 20; for (let i = 0; i < 64; i++) { const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), v = f * (.82 + .18 * Math.random()); this.faiscas.push({ x, y, s, vx: Math.sin(b) * Math.cos(a) * v, vy: Math.cos(b) * v + 3, vs: Math.sin(b) * Math.sin(a) * v, t: 1.5 + Math.random() * .7, w: 1.7, c, g: .38 }); } } if (this.som.c) { const t = this.som.c.currentTime; for (let k = 0; k < n; k++) this.som.sopro(t + .15 + k * .13, .28, Math.random() - .5, 900, 160, .5, .5); } },
  anima(d) {
    const R = this.R; if (R.raspando && this.estado === 'corrida' && Math.random() < .9) this.solta(R.x + R.raspando * (F.LARG / 2 + .03), .55 + Math.random() * .4, R.s + 1 - Math.random() * 2, 3, R.raspando, .75);
    if (this.estado === 'corrida' && d > 0) { const V = this.visual, gas = R.gas; if (V.susp < -.05 && R.v > 38 && Math.random() < d * (1.1 + 3 * R.turbo)) this.solta(R.x + (Math.random() - .5) * .9, .05, R.s - this.K.comp / 2 + .3, 12, Math.random() < .5 ? 1 : -1, .42); if (this.gasAnt && !gas && R.v > 34) { this.pipoco = 1; this.pipT = .32; } this.gasAnt = gas; if (this.pipT > 0) { this.pipT -= d; if (Math.random() < d * 26) this.pipoco = .55 + Math.random() * .45; } } this.pipoco = (this.pipoco || 0) * Math.exp(-d * 17);
    for (const p of this.faiscas) { p.vy -= 13 * (p.g || 1) * d; if (p.c) { const q = Math.exp(-d * 1.5); p.vx *= q; p.vy *= q; p.vs *= q; } p.x += p.vx * d; p.y += p.vy * d; p.s += p.vs * d; p.t -= d * 1.35; if (p.y < .02) { p.y = .02; p.vy = Math.abs(p.vy) * .38; p.vx *= .7; p.vs *= .8; } } this.faiscas = this.faiscas.filter(p => p.t > 0);
    this.lampejo *= Math.exp(-d * 5.5); // relâmpago: só onde chove forte, no máximo um clarão duplo de cada vez
    const b = R.lug.b; this.proxRaio -= d; if (this.proxRaio < 0) { this.proxRaio = 7 + Math.random() * 9; if (b.apagao || (b.chuva > .95 && Math.random() < .25)) this.raio = .55; } if (this.raio > 0) { this.raio -= d; const q = .55 - this.raio; this.clarao = (calmo.matches ? .3 : 1) * (Math.exp(-q * 13) + .7 * (q > .2 ? Math.exp(-(q - .2) * 9) : 0)) * .8; } else this.clarao = 0;
  },

  // ---------------------------------------------------------------- estado -> pintor
  pinta(dt, d) {
    const R = this.R, c = this.cam, saindo = this.estado === 'saindo', gar = this.estado === 'garagem' || (saindo && this.fase === 0), ab = this.estado === 'abertura', bt = this.estado === 'batida' || this.estado === 'fim', b = R.lug.b, via = F.via(R.s, this.tv2 = this.tv2 || {}); const K = .00072 * b.curva * (1 - .0) * F.suave(120, 420, c.s + 60), k1 = F.curva(c.s + 30) * K, k2 = (F.curva(c.s + 150) - F.curva(c.s + 30)) / 120 * K, m0 = F.morro(c.s + 20) * .00016 * b.morro * F.suave(120, 420, c.s + 60), m2 = (F.morro(c.s + 140) - F.morro(c.s + 20)) / 120 * .00016 * b.morro * F.suave(120, 420, c.s + 60);
    this.rumo = (this.rumo || 0) + k1 * R.v * d * 1.4; const ac = C((R.v - (this.vAnt ?? R.v)) / Math.max(d, .001) / 30, -1, 1); this.vAnt = R.v; this.arfa = mole(this.arfa || 0, ac * .022 - R.freio * .016, d, 7); const vis = this.usa && this.usa.neon === 'bairro' ? { ...this.visual, neon: (via.k > .5 ? via.l.prox : b).la } : { ...this.visual }; if (vis.pulsa) vis.neonF = .16 + .62 * this.som.batida() + (gar && !this.som.batida() ? .3 : 0); const pis = bt ? (Math.sin(this.camPis = (this.camPis || 0) + dt * 9) > 0 ? 1 : 0) : 0; if (bt && pis !== this.pisAnt) { this.pisAnt = pis; if (this.fimT > .9 || this.estado === 'fim') this.som.tique(pis); }
    this.halos.length = 0; if (pis) { const K = this.K, co = Math.cos(R.guina), si = Math.sin(R.guina), am = this.vida.amassa; for (const [l, x, y, z] of [[-1, K.lan[0] + .10, K.lan[1], K.lan[2]], [1, K.lan[0] + .10, K.lan[1], K.lan[2]], [-1, K.fx || K.larg * .37, K.fy || .62, K.comp / 2 - .10], [1, K.fx || K.larg * .37, K.fy || .62, K.comp / 2 - .10]]) { if (am && z > 0 && Math.sign(am.x) === l) continue; this.halos.push({ x: R.x + co * l * x + si * z, y, s: R.s - si * l * x + co * z, t: .82, c: [1, .34, .02], f: 1.5 }); } }
    const v = R.v, T = R.turbo, E = { t: this.t, cam: c, carro: { x: R.x, s: R.s, guina: gar ? 0 : R.guina, rola: gar || bt ? 0 : -R.vx * .0052, arfa: gar ? 0 : this.arfa, giro: R.giro, esterco: gar ? .30 : ab ? .12 : R.esterco, semE: !gar && !R.espelho.e, semD: !gar && !R.espelho.d, y: gar ? this.ergue || 0 : 0 }, curva: gar || ab ? [0, 0, 0, 0] : [k1, k2 / 3, m0, m2 / 3], luz: gar ? .8 : R.luz, vel: ab || gar ? 0 : v, batida: this.som.batida() * (calmo.matches ? .3 : 1) * (T > .5 ? 1.4 : .8), turbo: T, freio: ab ? .0 : gar ? 0 : R.freio, lanterna: bt ? .85 : 1, farol: gar ? .8 : 1, pisca: pis, clarao: this.clarao, garagem: gar ? 1 : 0, chuva: gar ? 0 : via.chuva * (b.tunel && R.s < R.lug.fim - 100 && R.s > R.lug.ini ? 0 : 1), veic: gar || ab ? [] : R.veic, faiscas: this.faiscas, velCam: v, halos: this.halos, rumo: this.rumo, visual: vis, batido: bt ? 1 : 0, apagado: bt ? F.suave(.0, 1.4, this.estado === 'fim' ? 9 : this.fimT) : 0,
      borrao: (calmo.matches ? .3 : 1) * (gar || ab || this.estado === 'fim' ? 0 : bt ? .010 : .006 + .026 * (v / 60) ** 2 + .070 * T), aberra: .30 + .45 * T, vermelho: T * .55 + (bt ? .25 * Math.exp(-this.fimT * 2) : 0), cinza: 0, claro: 1 + .30 * Math.min(1.2, this.lampejo), brilho: .30 + .12 * T + .10 * Math.min(1, this.lampejo), exposicao: gar ? 1.85 : 1, risco: gar ? .03 : .045 + .07 * T, pipoco: gar && this.ultCat === 'fogo' ? .55 + .45 * Math.sin(this.camT * 7) ** 2 : this.pipoco || 0 };
    if (gar) { const h = Math.max(this.ergue || 0, 0), z = R.s + .06; E.moveis = { elevaX: [[R.x, .016, z, 0, 1, h + .03, 1, [1, 1, 1], 0]], elevaT: [[R.x, .034 + h, z, 0, 1, 1, 1, [1, 1, 1], 0]] }; E.cores = [F.bairros[0].la, F.bairros[0].lc, F.bairros[0].lb]; E.farol = saindo ? 1 : .8; if (saindo) { const q = this.saiT, f = q < .12 ? 1 : q < .2 ? .35 : q < .28 ? .8 : q < .36 ? .2 : .06; E.exposicao *= f; } } if (saindo && this.fase === 1) { E.moveis = { galpao: [[0, 0, this.S0, 0, 1, 1, 1, [1, 1, 1], 0]], portao: [[0, this.portao || 0, this.S0 + 6.62, 0, 5.6, 1, 1, [1, 1, 1], 0]] }; E.chuva *= F.suave(this.S0 + 3, this.S0 + 10, R.s); }
    E.troca = this.troca; E.monta = this.monta; { const q = via.k, n = [0, 1, 2].map(i => M(b.lnev[i], via.l.prox.lnev[i], q)), f = Math.max(n[0], n[1], n[2], .001); E.tom = gar ? [0, 0, 0, 0] : [n[0] / f, n[1] / f, n[2] / f, .0045]; } this.vida.poe(E); this.E = E; this.pintor.quadro(E);
  },
  misturaSom(ent) {
    const R = this.R, S = this.som; if (!S.c) return; const b = R.lug.b, lado = (() => { let m = 99, l = 0; for (const v of R.veic) { const a = Math.abs(v.s - R.s); if (a < m && a < 14) { m = a; l = Math.sign(v.x - R.x); } } return l; })(), m = this.tela.rad ? 'radio' : this.pausado ? 'pausa' : { abertura: 'abertura', indo: 'corrida', corrida: 'corrida', saindo: 'corrida', garagem: 'garagem', batida: 'fim', fim: 'fim' }[this.estado]; S.mistura(m, { tom: this.K.motor, luz: R.luz, turbo: R.turbo, vel: R.v, gas: ent.gas || R.turbo > .5, freio: R.freio, tensao: R.tensao, lado, raspa: R.raspando && this.estado === 'corrida', chuva: this.E ? this.E.chuva : 1, tunel: b.tunel && R.s > R.lug.ini && R.s < R.lug.fim - 100, lojas: this.vida.lojas, trem: this.vida.trem ? [this.vida.trem.s - R.s, -1] : null, garagem: this.estado === 'garagem' });
  }
};
const espera = () => new Promise(r => setTimeout(r, 30)), vib = v => { try { v && navigator.vibrate && navigator.vibrate(v); } catch (e) { } };
if (!F.semJogo) J.comeca().catch(e => { console.error(e); const p = document.getElementById('cargap'); if (p) p.textContent = 'Algo falhou ao abrir: ' + e.message; });
}
