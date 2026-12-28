// Tudo que é texto e toque por cima do desenho.
window.FINO = window.FINO || {};
{
const F = FINO, $ = id => document.getElementById(id), num = n => Math.floor(n).toLocaleString('pt-BR');
const troca = (el, classe) => { el.classList.remove('pisca', 'some'); void el.offsetWidth; el.classList.add(classe); };

F.Tela = class {
  constructor() {
    this.palco = $('palco'); this.W = this.H = 0; this.deitado = true; this.rot = false; this.dedoE = null; this.dedoD = null; this.ent = { vira: 0, gas: 0, freio: 0, turbo: false }; this.tecla = {}; this.cache = {}; this.acoes = {};
    this.toque = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window; this.cotas = []; for (let i = 0; i < 4; i++) { const d = document.createElement('div'); d.className = 'cota'; d.innerHTML = '<span class="n"></span><span class="c">cm</span><span class="d"></span>'; $('cotas').append(d); this.cotas.push({ el: d, n: d.children[0], c: d.children[1], d: d.children[2], t: 0 }); } this.ic = 0;
    $('rota').innerHTML = F.bairros.map(() => '<i><b></b></i>').join(''); this.segs = [...$('rota').querySelectorAll('b')];
    const op = { passive: false }; addEventListener('pointerdown', e => this.desce(e), op); addEventListener('pointermove', e => this.move(e), op); for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => this.sobe(e), op); for (const k of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(k, e => { if (e.cancelable && !(e.target.closest && e.target.closest('button,a'))) e.preventDefault(); }, op);
    // no iPhone o som só destrava quando o dedo sai da tela
    for (const k of ['touchend', 'pointerup', 'click']) document.addEventListener(k, () => { const J = F.jogo; if (J && J.som && J.estado !== 'carga') J.som.acorda(); }, { passive: true });
    addEventListener('keydown', e => { if (e.repeat) return; this.tecla[e.code] = 1; const J = F.jogo; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); if (e.code === 'Escape' || e.code === 'KeyP') J.pausa(); else if ((e.code === 'Enter' || e.code === 'Space') && !this.rad && !(document.activeElement && ['BUTTON', 'A'].includes(document.activeElement.tagName))) J.confirma(); }); addEventListener('keyup', e => { this.tecla[e.code] = 0; });
    const bt = (id, f) => $(id).addEventListener('click', e => { e.stopPropagation(); F.jogo.som.acorda(); F.jogo.som.toque(); $(id).blur(); f(); });
    bt('comeca', () => F.jogo.dirige()); bt('bgaragem', () => F.jogo.vaiGaragem()); bt('bsom', () => F.jogo.alternaSom()); bt('bpsom', () => F.jogo.alternaSom()); bt('bgraf', () => F.jogo.qualidade()); bt('bpgraf', () => F.jogo.qualidade()); bt('bvolta', () => F.jogo.abre()); bt('bvai', () => F.jogo.saiGaragem()); bt('bnovo', () => F.jogo.recomeca()); bt('bfgar', () => F.jogo.vaiGaragem()); bt('bpausa', () => F.jogo.pausa()); bt('bcont', () => F.jogo.pausa(false)); bt('brec', () => { F.jogo.pausa(false); F.jogo.recomeca(); }); bt('bsair', () => { F.jogo.pausa(false); F.jogo.abre(); });
    bt('bradio', () => this.radio(true)); bt('bpradio', () => this.radio(true)); bt('brvolta', () => this.radio(false)); bt('brsom', () => F.jogo.alternaSom());
    addEventListener('resize', () => this.mede()); addEventListener('orientationchange', () => setTimeout(() => this.mede(), 200)); if (window.visualViewport) visualViewport.addEventListener('resize', () => this.mede()); this.mede();
  }
  mede() {
    const vw = document.documentElement.clientWidth || innerWidth, vh = document.documentElement.clientHeight || innerHeight; if (!vw || !vh) return; const cs = getComputedStyle(document.documentElement), px = n => parseFloat(cs.getPropertyValue(n)) || 0, s = { t: px('--sat'), r: px('--sar'), b: px('--sab'), l: px('--sal') }; let W, H, m, tr;
    // celular em pé: o jogo inteiro gira, com o topo para a direita. Funciona até com a rotação travada.
    this.rot = vh > vw && this.toque; if (this.rot) { W = vh; H = vw; tr = `translate(${vw}px,0) rotate(90deg)`; m = { l: s.t, r: s.b, t: s.r, b: s.l }; } else { W = vw; H = Math.min(vh, Math.round(vw / 1.35)); tr = `translate(0,${Math.round((vh - H) / 2)}px)`; m = { l: s.l, r: s.r, t: s.t, b: s.b }; this.topo = Math.round((vh - H) / 2); }
    this.vw = vw; this.W = W; this.H = H; this.palco.classList.toggle('mouse', !this.toque); const p = this.palco.style; p.width = W + 'px'; p.height = H + 'px'; p.transform = tr; p.setProperty('--u', H / 100 + 'px'); p.setProperty('--w', W / 100 + 'px'); p.setProperty('--ml', m.l + 'px'); p.setProperty('--mr', m.r + 'px'); p.setProperty('--mt', m.t + 'px'); p.setProperty('--mb', m.b + 'px'); this.u = H / 100; if (!this.rot) $('gira').classList.remove('on'); F.jogo && F.jogo.tamanho && F.jogo.tamanho();
  }
  ponto(e) { return this.rot ? [e.clientY, this.vw - e.clientX] : [e.clientX, e.clientY - (this.topo || 0)]; }

  // ---------------------------------------------------------------- os dois polegares
  desce(e) {
    const J = F.jogo; if (!J || !this.W || J.estado === 'carga') return; $('gira').classList.remove('on'); const bot = e.target.closest && e.target.closest('button,a'); if (bot) return; e.preventDefault(); if (this.rad) return; J.som.acorda(); const [x, y] = this.ponto(e);
    if (J.estado === 'corrida' || J.estado === 'indo') { if (x < this.W * .5) { this.dedoE = { id: e.pointerId, x0: x, x, y }; this.poeGuia(x, y); $('guia').classList.add('pega'); } else { this.dedoD = { id: e.pointerId, y0: y, y, usou: false }; $('alav').classList.add('pega'); } return; }
    if (J.estado === 'garagem') { this.gira = { id: e.pointerId, x, y }; return; } J.confirma(true);
    if (J.estado === 'corrida' || J.estado === 'indo') this.desce(e); // o dedo que recomeça já dirige
  }
  move(e) { const [x, y] = this.ponto(e); if (this.dedoE && e.pointerId === this.dedoE.id) { this.dedoE.x = x; e.preventDefault(); } else if (this.dedoD && e.pointerId === this.dedoD.id) { this.dedoD.y = y; e.preventDefault(); } else if (this.gira && e.pointerId === this.gira.id) { F.jogo.giraCarro(x - this.gira.x, y - this.gira.y); this.gira.x = x; this.gira.y = y; e.preventDefault(); } }
  sobe(e) { if (this.dedoE && e.pointerId === this.dedoE.id) { this.dedoE = null; $('guia').classList.remove('pega'); this.poeGuia(); } if (this.dedoD && e.pointerId === this.dedoD.id) { this.dedoD = null; $('alav').classList.remove('pega'); } if (this.gira && e.pointerId === this.gira.id) this.gira = null; }
  solta() { this.dedoE = this.dedoD = this.gira = null; this.tecla = {}; $('guia').classList.remove('pega'); $('alav').classList.remove('pega'); this.poeGuia(); }
  poeGuia(x, y) { const g = $('guia').style; if (x === undefined) { g.transform = ''; return; } const r = $('guia'), w = r.offsetWidth, l = r.offsetLeft, t = r.offsetTop; g.transform = `translate(${x - l - w / 2}px,${y - t}px)`; }
  entrada() {
    const o = this.ent, k = this.tecla, R = Math.max(40, this.H * .145); let v = 0; o.turbo = false; o.freio = 0; o.gas = 0;
    if (this.dedoE) { const d = this.dedoE; let q = (d.x - d.x0) / R; if (q > 1) d.x0 = d.x - R; else if (q < -1) d.x0 = d.x + R; q = F.clamp(q, -1, 1); v = Math.sign(q) * Math.pow(Math.abs(q), 1.12); this.pinta('guiaP', Math.round(q * R), n => $('guia').lastElementChild.style.transform = `translateX(${n}px)`); } else this.pinta('guiaP', 0, () => $('guia').lastElementChild.style.transform = '');
    if (this.dedoD) { const d = this.dedoD, L = this.H; let q = (d.y0 - d.y) / L; if (q > .26) d.y0 = d.y + .26 * L; if (q < -.22) d.y0 = d.y - .22 * L; o.gas = 1; if (q > .10) { if (!d.usou) { o.turbo = true; } } else d.usou = false; if (q < -.085) { o.freio = 1; o.gas = 0; } this.pinta('alavP', Math.round(F.clamp(q, -.22, .26) * -L * .8), n => $('alav').lastElementChild.style.transform = `translateY(${n}px)`); } else this.pinta('alavP', 0, () => $('alav').lastElementChild.style.transform = '');
    if (k.ArrowLeft || k.KeyA) v -= 1; if (k.ArrowRight || k.KeyD) v += 1; if (k.ArrowUp || k.KeyW) o.gas = 1; if (k.ArrowDown || k.KeyS) { o.freio = 1; o.gas = 0; } if (k.Space || k.ShiftLeft) o.turbo = true;
    this.vt = this.vt ?? 0; if (!this.dedoE && (k.ArrowLeft || k.KeyA || k.ArrowRight || k.KeyD)) { this.vt += (v - this.vt) * .22; v = this.vt; } else this.vt = 0; o.vira = F.clamp(v, -1, 1); return o;
  }
  usouTurbo() { if (this.dedoD) this.dedoD.usou = true; }

  // só mexe no texto quando o valor muda
  pinta(k, v, f) { if (this.cache[k] !== v) { this.cache[k] = v; f(v); } }
  mostra(...ids) { if (F.jogo && F.jogo.som) F.jogo.som.pisa = 0; this.acel = 0; this.rad = ids.includes('radio'); for (const i of ['hud', 'abertura', 'garagem', 'fim', 'pausa', 'radio']) $(i).hidden = !ids.includes(i); }
  cores(a, b) { this.pinta('cor', a + b, () => { document.documentElement.style.setProperty('--a', a); document.documentElement.style.setProperty('--b', b); }); }
  hud(R, ms) {
    if (this.falta && R.tempo > 1.5) this.anuncia();
    this.tq = (this.tq || 0) + ms; if (this.tq > 70) { this.tq = 0; this.pinta('pts', num(R.pontos), v => $('pts').textContent = v); this.pinta('vel', Math.round(R.v * 3.6), v => $('veln').textContent = v); }
    { const LIM = [0, 13, 24, 36, 50, 66, 140], v = R.v; let m = this.mar || 1; while (m < 6 && v > LIM[m]) m++; while (m > 1 && v < LIM[m - 1] * .86) m--; this.mar = m; const a = LIM[m - 1] * .72, g = F.clamp((v - a) / (Math.min(LIM[m], 96) - a), 0, 1) * .92 + (R.turbo > .3 ? .08 : 0); this.pinta('marcha', m, q => $('marcha').textContent = q); this.pinta('giro', Math.round((.10 + .88 * g) * 28), q => $('giro').lastElementChild.style.setProperty('--g', q / 28)); }
    this.pinta('luz', Math.round(R.luz * 100), v => $('alav').firstElementChild.style.transform = `scaleY(${v / 100})`); this.pinta('pronto', R.pronto, v => $('alav').classList.toggle('pronto', v));
    const l = R.lug; this.segs.forEach((s, i) => this.pinta('seg' + i, i < l.b.i ? 100 : i > l.b.i ? 0 : Math.round(l.t * 100), v => { s.style.width = v + '%'; s.style.boxShadow = v ? `0 0 7px 1px ${F.bairros[i].a}` : 'none'; }));
    this.pinta('risc', R.corrente, n => { const c = $('riscos'); if (!n) { c.classList.add('cai'); clearTimeout(this.tr); this.tr = setTimeout(() => { if (!R.corrente) c.innerHTML = ''; }, 500); return; } c.classList.remove('cai'); if (n === 1) c.innerHTML = ''; while (c.children.length < Math.min(n, 30)) c.append(document.createElement('i')); });
    const agora = performance.now(); for (const c of this.cotas) if (c.t && agora > c.t) { c.t = 0; troca(c.el, 'some'); }
  }
  // a distância do passe vira letra: quanto mais fino, maior o número e mais fino o traço
  cota(e, cx, cy) {
    const c = this.cotas[this.ic++ % 4], u = this.u, p = e.p, t = (8 + 28 * Math.pow(p, 1.3)) * u, dir = e.lado > 0; for (const q of this.cotas) if (q !== c && q.dir === dir) { q.el.className = 'cota'; q.t = 0; } c.dir = dir; c.n.textContent = e.vao || e.cm; c.d.textContent = (e.vao ? 'no vão' : e.cm <= 10 ? 'por um fio' : e.cm <= 25 ? 'fininho' : e.cm <= 50 ? 'fino' : '') + (e.pts ? ` +${e.pts}` : ''); c.el.className = 'cota aceso ' + (dir ? 'dir' : 'esq'); c.el.style.setProperty('--t', t.toFixed(1) + 'px'); c.el.style.setProperty('--p', Math.round(100 + 520 * Math.pow(1 - p, 1.4)));
    const lg = c.el.offsetWidth || t * 2; let x = cx + (dir ? 1 : -1) * 33 * u; x = dir ? Math.min(x, this.W - lg - 5 * u) : Math.max(x, lg + 5 * u); const y = Math.max(cy - 15.5 * u - t * .88, 24 * u); c.el.style.transform = `translate(${x.toFixed(0)}px,${y.toFixed(0)}px)` + (dir ? '' : ' translateX(-100%)'); troca(c.el, 'pisca'); c.t = performance.now() + (e.cm <= 10 ? 1150 : 720);
  }
  limpaCotas() { for (const c of this.cotas) { c.t = 0; c.el.className = 'cota'; } }
  aviso(forte, linha, jp, seg = 2.2) { const a = $('aviso'); a.innerHTML = ''; const s = document.createElement('strong'); s.className = 'aceso'; s.textContent = forte; if (jp) { const e = document.createElement('em'); e.textContent = jp; s.append(e); } a.append(s); if (linha) { const q = document.createElement('span'); q.textContent = linha; a.append(q); } troca(a, 'pisca'); clearTimeout(this.ta); this.ta = setTimeout(() => troca(a, 'some'), seg * 1000); }
  semAviso() { clearTimeout(this.ta); const a = $('aviso'); a.classList.remove('pisca', 'some'); a.innerHTML = ''; }
  dica(t) { const d = $('dica'); $('hud').classList.toggle('ensina', !!t); if (!t) { d.classList.remove('on'); return; } d.textContent = t; d.classList.add('on'); }

  som(v) { for (const i of ['bsom', 'bpsom', 'brsom']) { $(i).textContent = ['Som desligado', 'Som ligado', 'Só efeitos'][v]; $(i).classList.toggle('dim', !v); } this.noAr(); }

  // ---------------------------------------------------------------- rádio
  // o nome da faixa e de quem fez aparece na abertura, na pausa e, por uns segundos, na rua
  noAr(f = this.faixa) {
    this.faixa = f; const liga = F.guarda.d.som === 1, S = F.jogo.som, toca = !!(liga && S && S.faixa === f), some = !!(S && !S.faixa && S.falhas > 1); for (const id of ['noar', 'bradio', 'bpradio']) { const e = $(id), b = document.createElement('b'), s = document.createElement('span'); b.textContent = liga && f && !some ? f.nome : 'Rádio'; s.textContent = !liga ? 'desligado' : some ? 'sem sinal' : f ? f.quem : ''; e.replaceChildren(b, s); e.classList.toggle('toca', toca); if (id !== 'noar') e.setAttribute('aria-label', `Rádio: ${b.textContent}, ${s.textContent}. Trocar de música`); } this.marcaFaixas();
  }
  trocou(f) { if (f) { this.noAr(f); this.falta = true; } else this.noAr(); }
  anuncia() { this.falta = false; const n = $('noar'); troca(n, 'pisca'); clearTimeout(this.tn); this.tn = setTimeout(() => troca(n, 'some'), 4800); }
  radio(v) { if (!v) { this.mostra(...(F.jogo.pausado ? ['hud', 'pausa'] : ['abertura'])); return; } this.listaFaixas(); this.mostra('radio'); }
  listaFaixas() {
    const el = $('faixas'), S = F.jogo.som; el.className = F.FAIXAS.length > 8 ? 'tres' : ''; el.replaceChildren(...F.FAIXAS.map(f => { const d = document.createElement('div'), b = document.createElement('button'), n = document.createElement('b'), q = document.createElement('span'), a = document.createElement('a'); n.textContent = f.nome; q.textContent = `${f.quem}, ${f.lic}`; b.append(n, q); b.dataset.id = f.id; b.addEventListener('click', e => { e.stopPropagation(); S.acorda(); S.toque(.6); F.jogo.escolheFaixa(f); }); a.href = f.onde; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'site'; a.setAttribute('aria-label', `${f.nome} no site de quem fez`); d.append(b, a); return d; })); this.marcaFaixas();
  }
  marcaFaixas() { const S = F.jogo.som, liga = F.guarda.d.som === 1; if (!S) return; for (const b of $('faixas').querySelectorAll('button')) { const id = b.dataset.id, no = liga && !S.quer && S.faixa && S.faixa.id === id; b.classList.toggle('usa', !!no); b.classList.toggle('vem', !!(liga && S.quer && S.quer.id === id)); b.setAttribute('aria-pressed', !!no); } }

  graf(q) { $('bgraf').textContent = $('bpgraf').textContent = ['Gráficos no automático', 'Gráficos no máximo', 'Gráficos no leve'][q]; }
  carga(f, texto) { F.acende(f); if (texto) $('cargap').textContent = texto; }
  semCarga() { $('carga').style.opacity = 0; $('carga').style.pointerEvents = 'none'; setTimeout(() => $('carga').hidden = true, 750); if (this.rot) { $('gira').classList.add('on'); setTimeout(() => $('gira').classList.remove('on'), 5200); } }
  abre(d) { const r = $('rec'); r.innerHTML = ''; const lin = (b, t) => { const p = document.createElement('div'); if (b) { const s = document.createElement('b'); s.className = 'aceso'; s.textContent = b; p.append(s, ' '); } p.append(t); r.append(p); }; if (d.melhor !== null) { lin(d.melhor + ' cm', 'seu mais fino'); lin(num(d.pontos), 'recorde'); } else { lin('', 'Passe rente aos carros.'); lin('', 'Quanto mais fino, mais a cidade acende.'); } this.mostra('abertura'); }

  // ---------------------------------------------------------------- garagem
  // em cima, os grupos; na esquerda, o que tem em cada grupo; embaixo, as peças
  garagem(k) {
    this.cat = k || this.cat || 'carro'; if (this.cat === 'carro') return this.patio(); $('garagem').classList.remove('patio'); this.rolo(null); const J = F.jogo, d = F.guarda.d, G = F.GRUPOS.find(g => g[1].includes(this.cat)), cat = $('cat'), sub = $('sub'); this.mostra('garagem'); const troca_ = id => this.vaiPara(id); this.grupos(G);
    sub.innerHTML = ''; if (G[1].length > 1) for (const id of G[1]) { const b = document.createElement('button'), on = id === this.cat; b.textContent = F.PECAS[id].nome; b.setAttribute('aria-pressed', on); b.className = on ? 'aceso' : 'dim'; b.addEventListener('click', () => troca_(id)); sub.append(b); }
    const op = $('opcoes'); op.innerHTML = ''; op.className = this.cat === 'placa' ? 'placa' : ''; $('regua').hidden = true;
    if (this.cat === 'placa') { $('nomep').textContent = 'Placa'; $('comop').textContent = 'Toque num número pra trocar.'; [...d.usa.placa].forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.className = 'usa'; b.setAttribute('aria-label', `Número ${i + 1}: ${n}`); b.addEventListener('click', () => { const q = [...d.usa.placa]; q[i] = (+q[i] + 1) % 10; d.usa.placa = q.join(''); F.guarda.grava(); b.textContent = q[i]; J.placa(); J.som.tique(i % 2); }); op.append(b); }); J.olha('placa'); return; }
    const C = F.PECAS[this.cat], ver = J.previa || d.usa[this.cat], it = C.itens.find(p => p.id === ver) || C.itens[0], tem = p => F.tem(this.cat, p), fb = (F.CARROS[d.usa.carro] || {}).fabrica || {};
    $('nomep').textContent = it.nome; $('nomep').className = (tem(it) ? 'aceso' : '') + (it.jp ? ' jp' : ''); $('comop').textContent = tem(it) ? '' : `Trancado. ${it.como}.`;
    if (it.medida && tem(it)) this.regua(d, J);
    const cores = C.itens.some(p => p.tom !== undefined);
    for (const p of C.itens) { const b = document.createElement('button'); b.setAttribute('aria-label', p.nome + (tem(p) ? '' : ', trancado')); b.className = (p.id === ver ? 'usa ' : '') + (tem(p) ? '' : 'falta'); if (cores) { const s = document.createElement('s'), tom = p.tom === 'medida' ? F.tomMedida(d.usa.medida) : p.tom === 'pulso' ? '#ff4bb0' : p.tom === 'fabrica' ? this.cat === 'aro' ? (F.PECAS.aro.itens.find(q => q.id === (fb.aro || 'prata')) || {}).tom : fb.cor ? F.tomMedida(fb.cor) : '#1b1822' : p.tom, c = tom === 'arco' ? 'linear-gradient(#a21cff,#ff1a2e 25%,#ff6410 45%,#1f7dff 70%,#33e08a)' : tom || 'transparent'; s.style.setProperty('--c', tem(p) ? c : tom === 'arco' ? '#fff' : tom || '#888'); if (!p.tom) s.style.border = '1.5px solid rgba(255,255,255,.5)'; else if (p.id === 'piche' || p.id === 'preto' || p.id === 'fabrica' || p.medida) s.style.border = '1.5px solid rgba(255,255,255,.45)'; if (p.tom === 'pulso') s.className = 'pulsa'; if (['neon', 'farol', 'fogo'].includes(this.cat) && tom && tom !== 'arco' && tem(p)) s.style.setProperty('--g', `0 0 8px ${tom},0 0 22px ${tom}`); b.append(s); } else { const s = document.createElement('span'); s.textContent = p.curto || p.nome; if (p.jp) s.className = 'jp'; b.append(s); }
      b.addEventListener('click', () => { J.mudou(this.cat); if (tem(p)) { d.usa[this.cat] = p.id; J.previa = null; F.guarda.grava(); J.som.toque(); } else { J.previa = p.id; J.som.tique(0); } J.veste(); this.garagem(); }); op.append(b); } J.olha(this.cat);
  }
  vaiPara(id) { const J = F.jogo; J.som.toque(.6); J.previa = null; J.veste(); this.garagem(id); }
  grupos(G) { const cat = $('cat'); cat.innerHTML = ''; for (const g of F.GRUPOS) { const b = document.createElement('button'), on = g === G; b.textContent = g[0]; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', on); b.className = on ? 'aceso' : 'dim'; b.addEventListener('click', () => this.vaiPara(g[1][0])); cat.append(b); } }

  // ---------------------------------------------------------------- o pátio: a frota inteira em desenho de fio, na mesma escala
  patio(grupo) {
    const J = F.jogo, d = F.guarda.d, itens = F.PECAS.carro.itens, ver = J.previa || d.usa.carro, it = itens.find(p => p.id === ver) || itens[0]; this.pat = grupo || (this.patVisto === ver && this.pat) || it.patio; this.patVisto = ver; this.mostra('garagem'); $('garagem').classList.add('patio'); this.grupos(F.GRUPOS[0]); $('regua').hidden = true;
    const sub = $('sub'); sub.innerHTML = ''; for (const [id, nome, curto] of F.PATIOS) { const l = itens.filter(p => p.patio === id); if (!l.length) continue; const b = document.createElement('button'), on = id === this.pat; b.textContent = curto || nome; b.setAttribute('aria-label', nome); b.setAttribute('aria-pressed', on); b.className = on ? 'aceso' : 'dim'; b.addEventListener('click', () => { J.som.toque(.6); this.patio(id); }); sub.append(b); }
    const op = $('opcoes'); if (this.fita !== this.pat || !op.classList.contains('carro')) { op.innerHTML = ''; op.className = 'carro'; this.fita = this.pat; for (const p of itens.filter(p => p.patio === this.pat)) { const b = document.createElement('button'); b.dataset.id = p.id; b.innerHTML = F.fioDe(p.id) + `<span>${p.nome}</span>`; b.addEventListener('click', () => this.escolhe(p)); op.append(b); } this.rolo(op); }
    for (const b of op.children) { const p = itens.find(q => q.id === b.dataset.id), tem = F.tem('carro', p); b.className = (p.id === ver ? 'usa ' : '') + (tem ? '' : 'falta'); b.setAttribute('aria-label', p.nome + (tem ? '' : ', trancado')); if (p.id === ver) this.centra(b); }
    this.fichaCarro(it); J.olha('carro');
  }
  fichaCarro(it) {
    const K = F.CARROS[it.id], tem = F.tem('carro', it), n = F.chaves(), larg = `${K.larg.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} m de largura, pontos ×${K.fator.toLocaleString('pt-BR')}.`; $('nomep').textContent = it.nome; $('nomep').className = tem ? 'aceso' : '';
    $('chaves').textContent = F.guarda.d.usa.placa === '0001' ? 'Tudo aberto' : n === 1 ? '1 chave' : `${n} chaves`; const c = $('comop'); c.textContent = ''; const lin = t => { const e = document.createElement('div'); e.textContent = t; c.append(e); }; if (K.marca) lin(`${K.marca}, ${K.ano}`); if (K.frase) lin(K.frase); lin(larg); if (!tem) lin(it.chave ? n > 0 ? 'Trancado. Toque de novo no carro pra abrir com uma chave.' : `Trancado. A cada ${F.FINOS_POR_CHAVE} finos você ganha uma chave.` : `Trancado. ${it.como}.`);
  }
  escolhe(p) {
    const J = F.jogo, d = F.guarda.d; if (F.tem('carro', p)) { J.previa = null; F.troca(p.id); J.som.toque(); } else if (p.chave && J.previa === p.id && F.abre(p.id)) { J.previa = null; F.troca(p.id); J.som.cheio && J.som.cheio(); } else { J.previa = p.id; J.som.tique(0); } J.veste(); this.patio(this.pat);
  }
  semMalha() { $('comop').textContent = 'Este carro não carregou. Confira a internet e toque nele de novo.'; }
  // fita que se arrasta com o dedo; no celular em pé o palco está girado, então a conta é no eixo do palco
  rolo(el) {
    this.rl = el; this.rx = 0; if (!el) { $('opcoes').style.transform = ''; return; } if (this.rolando) return; this.rolando = true; const cx = $('rolo'); let p = null, vel = 0, ult = 0, anda = 0;
    const lim = () => Math.min(0, cx.clientWidth - this.rl.scrollWidth), poe = x => { this.rx = Math.max(lim(), Math.min(0, x)); this.rl.style.transform = `translateX(${this.rx}px)`; }; this.poeRolo = poe;
    cx.addEventListener('pointerdown', e => { if (!this.rl) return; const [x] = this.ponto(e); p = { id: e.pointerId, x, x0: x, r: this.rx }; vel = 0; ult = performance.now(); this.arrastou = false; cancelAnimationFrame(anda); if (!e.target.closest('button')) e.stopPropagation(); });
    addEventListener('pointermove', e => { if (!p || e.pointerId !== p.id || !this.rl) return; const [x] = this.ponto(e), t = performance.now(); if (Math.abs(x - p.x0) > 8) this.arrastou = true; if (this.arrastou) { vel = vel * .6 + (x - p.x) / Math.max(1, t - ult) * .4; poe(p.r + x - p.x0); } p.x = x; ult = t; });
    const fim = e => { if (!p || e.pointerId !== p.id) return; p = null; if (!this.arrastou || !this.rl) return; let v = vel * 16; const passo = () => { if (!this.rl || Math.abs(v) < .3) return; poe(this.rx + v); v *= .94; anda = requestAnimationFrame(passo); }; passo(); setTimeout(() => this.arrastou = false, 60); }; addEventListener('pointerup', fim); addEventListener('pointercancel', fim);
    cx.addEventListener('click', e => { if (this.arrastou) { e.stopPropagation(); e.preventDefault(); } }, true); cx.addEventListener('wheel', e => { if (this.rl) { poe(this.rx - (e.deltaX || e.deltaY)); e.preventDefault(); } }, { passive: false });
  }
  centra(b) { requestAnimationFrame(() => { if (this.rl && this.poeRolo && !this.arrastou) this.poeRolo($('rolo').clientWidth / 2 - b.offsetLeft - b.offsetWidth / 2); }); }
  // cor sob medida: matiz, força e claridade
  regua(d, J) {
    const r = $('regua'), m = d.usa.medida; r.hidden = false; r.innerHTML = ''; const pinta = () => { const [h, s, l] = m; r.children[0].style.setProperty('--f', 'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)'); r.children[1].style.setProperty('--f', `linear-gradient(90deg,hsl(${h} 0% ${l}%),hsl(${h} 100% ${Math.max(l, 22)}%))`); r.children[2].style.setProperty('--f', `linear-gradient(90deg,#000,hsl(${h} ${s}% 50%),#fff)`); [m[0] / 360, m[1] / 100, m[2] / 100].forEach((v, i) => r.children[i].firstElementChild.style.left = v * 100 + '%'); const q = $('opcoes').querySelector('.usa s'); if (q) q.style.setProperty('--c', F.tomMedida(m)); };
    ['Matiz', 'Força', 'Claridade'].forEach((n, i) => { const e = document.createElement('div'); e.className = 'fita'; e.setAttribute('role', 'slider'); e.tabIndex = 0; e.setAttribute('aria-label', n); e.innerHTML = '<i></i>'; const max = i ? 100 : 360, poe = v => { m[i] = Math.round(F.clamp(v, 0, 1) * max); e.setAttribute('aria-valuenow', m[i]); pinta(); J.veste(); }; const le = ev => { const [x] = this.ponto(ev), q = this.rot ? e.getBoundingClientRect().top : e.getBoundingClientRect().left, w = this.rot ? e.getBoundingClientRect().height : e.getBoundingClientRect().width; poe((x - q) / w); };
      e.addEventListener('pointerdown', ev => { ev.stopPropagation(); ev.preventDefault(); e.setPointerCapture(ev.pointerId); e.pega = true; le(ev); }); e.addEventListener('pointermove', ev => { if (e.pega) { ev.stopPropagation(); le(ev); } }); for (const k of ['pointerup', 'pointercancel']) e.addEventListener(k, () => { if (e.pega) { e.pega = false; F.guarda.grava(); } }); e.addEventListener('keydown', ev => { const q = { ArrowLeft: -.02, ArrowRight: .02 }[ev.key]; if (q) { ev.preventDefault(); ev.stopPropagation(); poe(m[i] / max + q); F.guarda.grava(); } }); r.append(e); }); pinta();
  }
  // a foto do passe mais fino: o quadro guardado, com a medida riscada no vão
  revela(cv, foto, m) {
    const W = foto.w, H = foto.h, x0 = Math.min(m.pos[0], m.pos[2]) * W, x1 = Math.max(m.pos[0], m.pos[2]) * W, yy = m.pos[1] * H, cx = (x0 + x1) / 2, lw = Math.round(W * .60), lh = Math.round(lw * .60), ox = Math.round(F.clamp(cx - lw / 2, 0, W - lw)), oy = Math.round(F.clamp(yy - lh * .60, 0, H - lh)), E = 720 / lw; cv.width = 720; cv.height = Math.round(lh * E); const c = cv.getContext('2d'); const t = document.createElement('canvas'); t.width = W; t.height = H; const im = new ImageData(W, H); for (let y = 0; y < H; y++) im.data.set(foto.d.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; t.getContext('2d').putImageData(im, 0, 0); c.imageSmoothingQuality = 'high'; c.drawImage(t, ox, oy, lw, lh, 0, 0, cv.width, cv.height);
    const a = (x0 - ox) * E, b = Math.max((x1 - ox) * E, (x0 - ox) * E + 5), y = (yy - oy) * E, sobe = Math.min(y - 60, 150), dir = (a + b) / 2 < 360, lx = dir ? b + 46 : a - 46; c.lineCap = 'round'; for (const [w, s] of [[7, 'rgba(0,0,0,.55)'], [3, '#fff']]) { c.lineWidth = w; c.strokeStyle = s; c.beginPath(); c.moveTo(a, y); c.lineTo(b, y); for (const q of [a, b]) { c.moveTo(q, y - 20); c.lineTo(q, y + 20); } c.moveTo(dir ? b : a, y - 20); c.lineTo(lx, y - sobe); c.lineTo(lx + (dir ? 1 : -1) * 128, y - sobe); c.stroke(); }
    c.textBaseline = 'alphabetic'; c.textAlign = dir ? 'left' : 'right'; c.shadowColor = '#000'; c.shadowBlur = 14; c.fillStyle = '#fff'; c.font = '420 62px Fino'; c.fillText(m.cm + ' cm', lx + (dir ? 2 : -2), y - sobe - 14); c.font = '460 27px Fino'; c.textAlign = 'left'; c.fillText(`${m.onde}, ${m.vel} km/h`, 22, cv.height - 22); c.shadowBlur = 0;
  }
  // ---------------------------------------------------------------- fim da corrida
  fim(q, novas, foto, marca) {
    { const f = $('ffoto'); f.hidden = !foto; if (foto) this.revela(f, foto, marca); }
    const f = q.melhor === null; $('fcm').textContent = f ? '0' : q.melhor; $('fcmu').textContent = f ? 'finos' : 'cm'; $('ffrase').textContent = f ? 'Passe mais perto dos carros.' : q.recFino ? 'Seu passe mais fino até hoje.' : 'Seu passe mais fino nesta corrida.';
    const n = $('fnum'); n.innerHTML = ''; const lin = (v, t, on) => { const b = document.createElement('b'), s = document.createElement('span'); b.textContent = v; if (on) b.className = 'aceso'; s.textContent = t; n.append(b, s); }; lin(num(q.pontos), q.recPontos ? 'pontos, recorde' : 'pontos', true); lin(q.finos, q.finos === 1 ? 'fino' : 'finos'); lin(q.maiorCorrente, q.maiorCorrente === 1 ? 'seguido' : 'seguidos'); lin(q.vmax, 'km/h de máxima');
    const v = $('fnova'); v.innerHTML = ''; const nc = q.chaves || 0, np = novas.length; if (nc || np) { const s = document.createElement('div'); s.className = 'aceso'; const kc = nc === 1 ? '1 chave' : `${nc} chaves`, kp = np === 1 ? '1 peça nova' : `${np} peças novas`; s.textContent = !np ? `${kc} pra abrir ${nc === 1 ? 'um carro' : 'carros'}` : (nc ? kc + ' e ' : '') + kp + ' na garagem'; v.append(s); if (np) { const t = document.createElement('div'); t.textContent = novas.slice(0, 2).map(x => x.k === 'carro' ? 'carro ' + x.p.nome : F.PECAS[x.k].nome.toLowerCase() + ' ' + x.p.nome).join(np > 2 ? ', ' : ' e ') + (np > 2 ? ` e mais ${np - 2}` : ''); v.append(t); } } else { const p = F.proxima(); if (p) { const s = document.createElement('div'); s.className = 'dim'; s.textContent = p.k === 'carro' ? `Próximo carro, ${p.p.nome}` : `Próxima peça, ${F.PECAS[p.k].nome.toLowerCase()} ${p.p.nome}`; const t = document.createElement('div'); t.textContent = p.p.como; v.append(s, t); } }
    $('fonde').textContent = `${q.onde}, km ${(q.dist / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}`; this.mostra('fim'); for (const e of document.querySelectorAll('#fim>div')) troca(e, 'pisca');
  }
};
// contorno do carro em tubo: a rua não encosta na roda e a roda não se fecha
F.fioDe = id => { const K = F.CARROS[id], P = K.fio.split(' ').map(q => q.split(',').map(Number)), r = K.e * 34, d = 'M' + P.map(([z, y]) => `${z} ${190 - y}`).join('L'), roda = z => `<circle cx="${Math.round(z * 100)}" cy="${Math.round(190 - r)}" r="${Math.round(r - 7)}" stroke-dasharray="${Math.round((r - 7) * 2.7)} 24"/>`; return `<svg viewBox="-292 -8 584 206" aria-hidden="true"><path d="${d}"/>${roda(K.tras[1])}${roda(K.frente[1])}</svg>`; };
}
