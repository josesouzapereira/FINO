// Os seis bairros. Cada um é uma paleta, um jeito de rua e uma regra de trânsito.
// Uma volta tem uns 12 km; depois do Apagão a luz volta e a cidade recomeça mais rápida.
window.FINO = window.FINO || {};
{
const F = FINO, FAIXA = 3.5;
const meia = n => (n * FAIXA + 1.2) / 2;

F.bairros = [
  { nome: 'Centro', jp: '中心', placa: '#0b3f9a', comp: 2300, faixas: 4, agua: 1, chuva: 1, curva: .8, morro: .5,
    a: '#a21cff', b: '#ff22c8', c: '#3a55ff', d: '#ff1d44', nev: '#1c0a34', luzMin: .10, queda: 1,
    jan: ['#cdd3ff', '#8d5bff', '#5f74ff', '#ffc890'], poste: '#ffa24a', posteF: 1, passo: 28 },
  { nome: 'Liberdade', jp: '自由', placa: '#0a6a3a', comp: 2000, faixas: 3, agua: 1, chuva: .75, curva: 1.1, morro: .8,
    a: '#ff1a2e', b: '#ff4a86', c: '#ff7a1e', d: '#ffd9a8', nev: '#30060c', luzMin: .10, queda: 1,
    jan: ['#ffd9b0', '#ff8a5a', '#ff5a7a', '#fff0dc'], poste: '#ffd2a0', posteF: .8, passo: 14 },
  { nome: 'Túnel', jp: 'トンネル', placa: '#0b3f9a', comp: 1600, faixas: 3, agua: .55, chuva: 0, curva: 1.7, morro: 1.1, tunel: 1,
    a: '#ff6410', b: '#ff9a34', c: '#ff3a10', d: '#fff0d0', nev: '#2c1002', luzMin: .16, queda: .8,
    jan: ['#ffd9a0', '#ffb060', '#ff8a30', '#fff0d0'], poste: '#ff8a34', posteF: 1.0, passo: 8 },
  { nome: 'Marginal', jp: '川沿い', placa: '#0a6a3a', comp: 2600, faixas: 5, agua: .9, chuva: .9, curva: .7, morro: .25, rio: 1,
    a: '#1f7dff', b: '#12c8ff', c: '#6a3cff', d: '#ff2a48', nev: '#061c3c', luzMin: .10, queda: 1,
    jan: ['#d6e8ff', '#5ab4ff', '#7a7cff', '#ffe0b0'], poste: '#cfe4ff', posteF: 1.1, passo: 56 },
  { nome: 'Minhocão', jp: '高架', placa: '#0b3f9a', comp: 2000, faixas: 4, agua: .9, chuva: .6, curva: 1.2, morro: .5, contramao: 1, elevado: 1,
    a: '#ffae2e', b: '#ff5a3a', c: '#33e08a', d: '#5a8cff', nev: '#241405', luzMin: .10, queda: 1,
    jan: ['#ffc56e', '#ff9a48', '#ffe2b4', '#8fd0a8'], poste: '#e9ffd8', posteF: .7, passo: 28 },
  { nome: 'Apagão', jp: '停電', placa: '#0a6a3a', comp: 1900, faixas: 4, agua: 1, chuva: 1.25, curva: 1, morro: .6, apagao: 1,
    a: '#8fa4ff', b: '#ff2ad0', c: '#20d8ff', d: '#ff2440', nev: '#0a0d1c', luzMin: 0, queda: 2.6,
    jan: ['#e6ecff', '#a8b8ff', '#ff9ae8', '#fff0d0'], poste: '#c8d4ff', posteF: .8, passo: 28 }
];
{ let s = 0; F.bairros.forEach((b, i) => { b.i = i; b.ini = s; s += b.comp; b.hw = meia(b.faixas); for (const k of ['a', 'b', 'c', 'd', 'nev', 'poste']) b['l' + k] = F.cor(b[k]); b.ljan = b.jan.map(F.cor); }); F.volta = s; }

// onde estamos: bairro, volta e quanto falta
F.lugar = function (s) {
  const v = Math.floor(s / F.volta), r = s - v * F.volta; let b = F.bairros[F.bairros.length - 1]; for (const q of F.bairros) if (r < q.ini + q.comp) { b = q; break; }
  return {b, volta: v, ini: v * F.volta + b.ini, fim: v * F.volta + b.ini + b.comp, t: (r - b.ini) / b.comp, prox: F.bairros[(b.i + 1) % F.bairros.length]};
};
const TRANS = 90; // metros em que uma rua vira a outra
F.via = function (s, o) { // meia largura e demais medidas que mudam aos poucos
  const l = F.lugar(s), k = F.suave(l.fim - TRANS, l.fim - 12, s), m = (a, b) => a + (b - a) * k, b = l.b, p = l.prox; o = o || {};
  o.b = b; o.l = l; o.k = k; o.hw = m(b.hw, p.hw); o.faixas = m(b.faixas, p.faixas); o.agua = m(b.agua, p.agua); o.chuva = m(b.chuva, p.chuva); o.contra = (b.contramao || 0) * (1 - F.suave(0, .5, k)); o.rio = b.rio || 0; o.elevado = b.elevado || 0; o.tunel = b.tunel || 0;
  o.luzMin = m(b.luzMin, p.luzMin); return o;
};
// desenho da rua: curva e subida somam ondas longas que não se repetem à vista
F.curva = s => (Math.sin(s / 311) * .55 + Math.sin(s / 173 + 1.7) * .45 + Math.sin(s / 97 + .6) * .18);
F.morro = s => (Math.sin(s / 263 + 2.1) * .6 + Math.sin(s / 141) * .4);

// ------------------------------------------------------------------ o que tem em cada quarteirão
const V_JP = ['カラオケ', 'ラーメン', 'レコード', '居酒屋', '深夜営業', '喫茶', '寿司', 'ゲーム', 'ホテル', 'カメラ', '餃子', '珈琲', '焼鳥'], V_PT = ['KARAOKÊ', 'PASTEL', 'HOTEL', 'VÍDEO', 'LANCHES', 'BILHAR', 'CHAVEIRO', 'CINEMA', 'DISCOS', 'SAUNA', 'BAR'];
const H_JP = ['ビデオ', '二十四時間', '本番街'], H_PT = ['Borracheiro 24h', 'Pastel', 'Karaokê', 'Padaria', 'Farmácia', 'Fliperama', 'Locadora', 'Motel', 'Caldo de cana', 'Aberto', 'Revelação 1 hora', 'Loteria'];
const RODA = ['質', '酒', '薬'], ICO = ['seta', 'taca', 'disco', 'cruz', 'tigela', 'raio', 'olho'], ABERTO = ['東京', '夢', '光', '夜'];

// fachada contínua de um lado do quarteirão
function fachada(g, lado, op) {
  const {b, R, ini, fim} = g, xf = lado * (b.hw + op.recuo); let s = ini; const vira = lado > 0 ? -1 : 1;
  while (s < fim - .5) {
    let w = R.entre(op.lote[0], op.lote[1]); if (fim - s - w < op.lote[0]) w = fim - s; const m = s + w / 2;
    if (op.beco && R.chance(op.beco)) { s += Math.min(w, R.entre(6, 15)); continue; }
    const h = R.entre(op.alt[0], op.alt[1]), prof = 16, est = R.um(op.estilo), c3 = R.um([b.la, b.lb, b.lc]);
    g.predio(xf + lado * prof / 2, 0, m, prof, h, w - .25, est, b.ljan[R.chance(.7) ? 0 : 3], R.um([b.ljan[1], b.ljan[2]]), c3, op.vivo ?? 1);
    // térreo: vitrine e faixa de luz por cima
    const lj = R.um(op.lojas), lw = Math.min(w - .7, 9.5), lh = Math.min(lw * .5, 4.3), forca = lj === 'porta' ? .55 : R.entre(.26, .50) * (op.loja ?? 1);
    g.cartaz('' + lj, xf - lado * .06, .12, m, lw, lh, vira, forca, R.entre(0, .55) + (op.lim ?? 0), op.tinge ? c3 : null, op.tinge ?? 0, 0, lj !== 'porta' ? 1 : .25);
    // relevo da fachada: toldo, ar-condicionado e cano
    if (lj !== 'porta' && R.chance(.42)) g.peca('toldo', xf - lado * .05, lh * .84, m, 0, -lado, 1, lw - .2, R.um([b.la, b.lb, b.ld, [.5, .5, .5]]).map(v => v * .35 + .02), 0);
    for (let i = 0, q = R() * 4 | 0; i < q; i++) { const y = 4.9 + (R() * Math.max(1, (h - 7) / 3.2) | 0) * 3.2 + R.entre(-.3, .5); if (y < h - 1.4) g.peca('ar', xf - lado * .02, y, s + R.entre(1, w - 1), 0, -lado, 1, 1, [1, 1, 1], 0); } if (R.chance(.45)) g.peca('canoparede', xf - lado * .12, 4.4, s + R.entre(.4, w - .4), 0, 1, h - 5, 1, [1, 1, 1], 0);
    if (R.chance(op.faixaLuz)) { const cor = R.um([b.la, b.la, b.lb]); g.peca('cuboLuz', xf - lado * .30, lh + .32, m, 0, .10, R.chance(.3) ? R.entre(.5, .9) : R.entre(.07, .24), w - .8, cor, R.entre(.05, .6) + (op.lim ?? 0), R.entre(.12, .30)); }
    if (R.chance(op.vertical ?? .2)) { const hh = Math.min(h - 6, R.entre(5, 13)); g.peca('cuboLuz', xf - lado * .22, 5.2, s + .4, 0, .16, hh, .16, R.um([b.lb, b.la, b.ld]), R.entre(.1, .7) + (op.lim ?? 0), .8); }
    // letreiros de lâmina, virados para quem vem
    let y = 4.9; const n = R.chance(op.lamina) ? (R.chance(.35) && h > 15 ? 2 : 1) : 0;
    for (let i = 0; i < n; i++) { const pt = R.chance(op.pt), nome = R.um(pt ? V_PT : V_JP), hh = R.entre(op.tam[0], op.tam[1]), ww = hh * 156 / 540, q = s + w * (.25 + .5 * R()); if (y + hh > h + 4) break;
      g.neon(nome, xf - lado * (ww / 2 + .35), y, q, hh, 0, R.um([b.lb, b.la, b.ld, b.lc]), R.um([b.la, b.lc, b.lb]), R.entre(.02, .85) + (op.lim ?? 0)); g.peca('suporte', xf - lado * (ww / 2 + .35), y + hh * .02, q, 0, lado * ww * .92, hh * .96, 1, [1, 1, 1], 0); y += hh + .7; }
    // sacada, varal, planta e o que mora no telhado
    if (est < 2 && R.chance(op.sacada ?? .5)) { const nv = 1 + (R() * 3 | 0); for (let i = 0; i < nv; i++) { const y = 5.6 + ((R() * Math.max(1, (h - 8) / 3.2)) | 0) * 3.2, z = s + R.entre(1.6, Math.max(1.7, w - 1.6)); if (y > h - 2 || y > 21) continue; if (R.chance(.45)) { g.peca('varanda', xf - lado * .52, y - .3, z, 0, lado, 1, 1, [1, 1, 1], 0); for (let p = 0, t = R() * 3 | 0; p < t; p++) g.peca('planta', xf - lado * .85, y - .16, z + R.entre(-1, 1), R() * 6, 1, R.entre(.9, 1.5), 1, [1, 1, 1], 0); if (R.chance(.4)) g.peca('roupa', xf - lado * .95, y + 1.5, z, 0, 1, 1, .8, [1, 1, 1], 0); if (R.chance(.28)) g.gente(xf - lado * .5, y - .16, z + R.entre(-.6, .6), lado > 0 ? -Math.PI / 2 : Math.PI / 2, R.entre(.93, 1.03), 0, 1, R.um(ROUPA), 0); } else if (R.chance(.5)) g.peca('roupa', xf - lado * .34, y + .9, z, 0, 1, 1, 1, [1, 1, 1], 0); } }
    if (h < 46) { const xt = xf + lado * R.entre(2, 8); if (R.chance(.34)) g.peca('caixadagua', xt, h, m + R.entre(-2, 2), 0, 1, 1, 1, [1, 1, 1], 0); if (R.chance(.42)) g.peca('antena', xf + lado * R.entre(1, 5), h, m + R.entre(-3, 3), R() * 6, 1, R.entre(.7, 1.25), 1, [1, 1, 1], .02); }
    if (R.chance(op.icone ?? .25)) { const nome = R.um(R.chance(.5) ? RODA : ICO), t = R.entre(1.7, 2.5); g.neon(nome, xf - lado * (t / 2 + .25), R.entre(4.6, 7), s + w * .12, t, 0, R.um([b.ld, b.lb, b.lc]), R.um([b.la, b.lb]), R.entre(.1, .8) + (op.lim ?? 0)); }
    if (R.chance(op.parede ?? .3)) { const nome = R.um(R.chance(op.pt) ? H_PT : H_JP); g.neon(nome, xf - lado * .16, lh + 1.5, m, R.entre(1.3, 1.9), vira, R.um([b.lb, b.ld]), R.um([b.la, b.lc]), R.entre(.05, .8) + (op.lim ?? 0)); }
    if (op.aberto && R.chance(op.aberto)) { const nome = R.um(ABERTO), alto = nome === '東京', hh = alto ? R.entre(7.5, 9.5) : R.entre(3.6, 4.6), ww = alto ? hh * 290 / 540 : hh; g.neon(nome, xf - lado * (ww / 2 - .2), Math.max(8.6, h * .5), m, hh, 0, R.um([b.lb, b.lb, b.ld]), b.la, R.entre(.02, .3) + (op.lim ?? 0)); }
    if (R.chance(op.maquina ?? 0)) for (let i = 0, t = 1 + (R() * 3 | 0); i < t; i++) { const z = s + 1.2 + i * 1.02, k = 'maquina' + (R() * 5 | 0), x = xf - lado * .55; g.peca('maquina', x, 0, z, lado * Math.PI / 2, 1, 1, 1, [1, 1, 1], 0); g.cartaz(k, x - lado * .475, .03, z, .86, 1.80, vira, .55, R.entre(0, .35) + (op.lim ?? 0)); }
    s += w;
  }
}
// gente na calçada: quase todo mundo de guarda-chuva quando chove
const ROUPA = ['#16161c', '#1c1e2a', '#2a1a1c', '#3a3a40', '#5a1016', '#10243a', '#6a5a44', '#20301e', '#8a8a90'].map(F.cor);
function povo(g, lado, n, dentro, seco = .12) { const {b, R, ini, fim} = g; for (let i = 0; i < n; i++) { const s = R.entre(ini + 5, fim - 5), x = lado * (b.hw + R.entre(1.0, dentro)), par = R.chance(.22), cap = () => R.chance(seco) || !b.chuva ? 0 : R.chance(.55) ? .16 : R.chance(.6) ? .97 : .8, um = (dx, dz, gi, an) => { const o = cap(); g.gente(x + dx, 0, s + dz, gi, R.entre(.93, 1.05), an, R.entre(.88, 1.12), R.um(ROUPA), o); };
  if (R.chance(.24)) { const t = lado > 0 ? -Math.PI / 2 : Math.PI / 2; um(0, 0, t + R.entre(-.7, .7), 0); if (par) um(0, .85, t + R.entre(-.4, .9), 0); } else { const gi = R.chance(.5) ? 0 : Math.PI, an = R.entre(.85, 1.25); um(0, 0, gi, an); } } }
// mobiliário: cada quarteirão sorteia o seu, sem repetir o vizinho; quem espera o ônibus espera debaixo da cobertura
function mobilia(g, lado, rec, op = {}) {
  const {b, R, ini, n} = g, vir = lado > 0 ? 0 : Math.PI, bei = lado * (b.hw + 1.0), fun = lado * (b.hw + rec - .55), usado = [], cabe = (s, r) => { if (usado.some(([a, q]) => Math.abs(a - s) < q + r)) return false; usado.push([s, r]); return true; }, p = (nome, x, s, giro = vir, e = 1) => g.peca(nome, x, 0, s, giro, e, e, e, [1, 1, 1], .02);
  const vez = ((n * 7 + (lado > 0 ? 3 : 0)) % 5 + 5) % 5;
  if (vez === 1 && op.ponto !== 0) { const s = ini + R.entre(16, 32), x = lado * (b.hw + 2.0); if (cabe(s, 4)) { p('ponto', x, s); g.cartaz(R.chance(.5) ? 'adA' : 'adB', x + lado * -.02, .16, s + (lado > 0 ? 2.33 : -2.51), 1.12, 1.78, 0, .55, R.entre(0, .3) + (op.lim ?? 0)); g.halo(x, 2.5, s, 1.3, [.8, .9, 1], .7, 0); for (let i = 0, t = 1 + (R() * 3 | 0); i < t; i++) g.gente(x + lado * R.entre(-.1, .35), 0, s - 1.5 + i * 1.05, (lado > 0 ? -Math.PI / 2 : Math.PI / 2) + R.entre(-.5, .5), R.entre(.93, 1.05), 0, R.entre(.9, 1.1), R.um(ROUPA), 0); } }
  if (vez === 3 && op.banca !== 0) { const s = ini + R.entre(12, 36), x = lado * (b.hw + 2.35); if (cabe(s, 3.6)) { p('banca', x, s); g.cartaz('banca', x - lado * 1.02, .30, s, 3.95, 2.16, lado > 0 ? -1 : 1, .42, R.entre(0, .3) + (op.lim ?? 0), null, 0, 0, 1); g.halo(x - lado * 1.2, 2.1, s, 1.5, [1, .86, .6], .5, 0); } }
  const uns = op.uns || ['telefone', 'bici', 'lixo', 'lixeira', 'hidrante', 'armario', 'vaso', 'lixo', 'bici', 'cavalete', 'banco'], q = 2 + (R() * 4 | 0);
  for (let i = 0; i < q; i++) { const k = R.um(uns), s = ini + R.entre(2, 46), par = k === 'cavalete' || k === 'vaso' || k === 'banco' || (k === 'lixo' && R.chance(.5)); if (!cabe(s, k === 'banco' ? 1.3 : .8)) continue; p(k, par ? fun : bei + (k === 'bici' || k === 'telefone' ? lado * .18 : 0), s, k === 'banco' ? vir + Math.PI : vir + (k === 'lixo' ? R() * 6 : k === 'bici' ? R.entre(-.2, .2) : 0), k === 'vaso' ? R.entre(.9, 1.3) : 1); if (k === 'telefone') g.halo(bei + lado * .18, 1.7, s, .8, [1, .6, .25], .6, 0); }
  if (R.chance(op.arvore ?? .16)) { const s = ini + R.entre(6, 42); if (cabe(s, 1)) p('arvore', lado * (b.hw + 1.25), s, R() * 6, R.entre(.82, 1.1)); }
  if (R.chance(op.cao ?? .10)) { const s = ini + R.entre(6, 42); if (cabe(s, .8)) p('cao', lado * (b.hw + R.entre(1.2, 2.2)), s, R() * 6); }
}
// onde tem radar na rua: um a cada doze quarteirões do Centro
F.radares = n => { const b = F.lugar(n * 48 + 1).b; return b.i === 0 && ((n % 12) + 12) % 12 === 7 ? n * 48 + 30 : null; };
function torres(g, lado, n, de, ate, alt, est, vivo = 1) { const {b, R, ini, fim} = g; for (let i = 0; i < n; i++) { const w = R.entre(15, 30), h = R.entre(alt[0], alt[1]), x = lado * (b.hw + R.entre(de, ate) + w / 2), s = R.entre(ini, fim); g.predio(x, 0, s, w, h, R.entre(15, 26), R.um(est), b.ljan[R.chance(.7) ? 0 : 1], R.um([b.ljan[1], b.ljan[2]]), R.um([b.la, b.lc, b.lb]), vivo);
  if (h > 80) g.halo(x, h + 1.5, s, .9, [1, .03, .04], 3.2, 0, .32); } }
function postes(g, nome, fora, alterna, fx) { const {b} = g, p = b.passo; for (let k = Math.ceil(g.ini / p); k * p < g.fim; k++) for (const l of [-1, 1]) { if (alterna && (k & 1) === (l > 0 ? 1 : 0)) continue; fx(k * p, l); } }
const grades = (g, peca, dist) => { for (let s = g.ini + 4; s < g.fim; s += 8) for (const l of [-1, 1]) g.peca(peca, l * (g.hw(s) + dist), 0, s, 0, 1, 1, 1, [1, 1, 1], 0); };

const GERA = [
  // Centro: é a rua da imagem que começou tudo
  g => { const {b, R} = g; for (const l of [-1, 1]) { fachada(g, l, {recuo: 4.4, lote: [8, 15], alt: [8, 25], estilo: [0, 0, 1, 3, 0], lojas: ['conveniencia', 'locadora', 'karaoke', 'fliper', 'discos', 'lavanderia', 'porta', 'portaria', 'barbearia', 'farmacia'], faixaLuz: .6, vertical: .30, lamina: .78, tam: [4.6, 7.4], pt: .22, aberto: .13, maquina: .3, tinge: .45, icone: .22, beco: .24}); mobilia(g, l, 4.4); torres(g, l, 3, 15, 72, [40, 135], [2, 2, 3, 0, 3]); povo(g, l, 5, 3.7); } if (R.chance(.5)) g.vapor(R.um([-1, 1]) * (b.hw - R.entre(.4, 1.6)), g.ini + R() * 44);
    postes(g, 'poste', 0, false, (s, l) => { g.peca('poste', l * (b.hw + 1.0), 0, s, 0, l, 1, 1, [...b.lposte], 0); g.halo(l * (b.hw - 1.05), 7.9, s, 1.5, b.lposte, 2.6, 0); }); grades(g, 'grade', .42);
    if (F.radares(g.n) !== null) { const s = g.ini + 30; for (const l of [-1, 1]) g.peca('radar', l * (b.hw + .95), 0, s, l > 0 ? 0 : Math.PI, 1, 1, 1, [1, 1, 1], 0); g.peca('placarua', b.hw + .95, 0, s - 14, 0, 1, 1, 1, [1, 1, 1], 0); g.cartaz('radar', b.hw + .95, 2.15, s - 14.06, 1.7, .85, 0, .22, 0); }
    if (g.n % 9 === 4) g.peca('viaduto', 0, 0, g.ini + 24, 0, 1, 1, 1, [1, 1, 1], .05); if (g.n % 4 === 1) g.peca('semaforo', b.hw + .9, 0, g.ini + 10, 0, 1, 1, 1, [1, 1, 1], 0);
    postes(g, 'fiacao', 0, false, (s, l) => { if (l > 0) return; g.peca('fiacao', l * (b.hw + 3.1), 0, s + 9, 0, 1, 1, 1, [1, 1, 1], 0); }); },
  // Liberdade: baixa, estreita, vermelha, cheia de lanterna
  g => { const {b, R} = g; for (const l of [-1, 1]) { fachada(g, l, {recuo: 3.6, lote: [6, 11], alt: [7, 17], estilo: [1, 1, 0], lojas: ['lamen', 'boteco', 'lamen', 'padaria', 'conveniencia', 'porta', 'flores', 'locadora', 'barbearia'], faixaLuz: .6, vertical: .10, lamina: .95, tam: [3.4, 5.4], pt: .5, aberto: .06, maquina: .25, tinge: .22, icone: .4, parede: .55}); mobilia(g, l, 3.6, {ponto: 0, arvore: 0, cao: .16, uns: ['vaso', 'lixo', 'bici', 'cavalete', 'telefone', 'lixeira', 'bici', 'banco']}); torres(g, l, 1, 24, 60, [30, 70], [1, 0, 2]); povo(g, l, 7, 2.9); } if (R.chance(.7)) g.vapor(R.um([-1, 1]) * (b.hw + R.entre(.8, 2.6)), g.ini + R() * 44);
    postes(g, 'suzuran', 0, false, (s, l) => { g.peca('suzuran', l * (b.hw + .95), 0, s, 0, 1, 1, 1, [1, 1, 1], 0); g.halo(l * (b.hw + .95), 4.6, s, 1.7, [1, .62, .36], .85, 0); }); grades(g, 'grade', .42);
    for (let s = Math.ceil(g.ini / 24) * 24; s < g.fim; s += 24) if ((s / 24) % 10 !== 5) g.peca('varal', 0, 0, s + 7, 0, 1, 1, 1, [1, 1, 1], ((s / 24) % 3) * .22 + .04); if (g.n % 5 === 2) g.peca('torii', 0, 0, g.ini + 31, 0, 1, 1, 1, [1, 1, 1], .03); },
  // Túnel
  g => { for (let s = g.ini + 4; s < g.fim; s += 8) { const f = g.l; if (s < f.ini + 6 || s > f.fim - 100) continue; g.peca('tunel', 0, 0, s, 0, 1, 1, 1, [1, 1, 1], g.R.chance(.06) ? .5 : 0); for (const l of [-1, 1]) g.peca('calha', l * 6.86, 3.95, s, l > 0 ? 0 : Math.PI, 1, 1, 1, [1, 1, 1], 0); const m = Math.round((s - 4) / 8); if (m % 6 === 2) g.peca('jato', 0, 4.94, s, 0, 1, 1, 1, [1, 1, 1], 0); if (m % 8 === 5) { const l = (m / 8 | 0) % 2 ? 1 : -1; g.peca('nicho', l * 6.98, 0, s, l > 0 ? 0 : Math.PI, 1, 1, 1, [1, 1, 1], .02); g.cartaz('sos', l * 6.62, 2.45, s - .9, .9, .45, 0, .40, 0); g.halo(l * 6.8, 1.9, s, .9, [1, .93, .75], .8, 0); } if (m % 10 === 7) for (const l of [-1, 1]) { g.cartaz('saida', l * 6.42, 2.75, s, 1.15, .575, 0, .50, 0); g.halo(l * 6.42, 3.05, s - .1, .8, [.1, 1, .45], .5, 0); } if (m % 26 === 3) g.cartaz('tunel1', 0, 4.55, s, 2.1, 1.05, 0, .20, 0); } if (g.ini <= g.l.ini && g.fim > g.l.ini) g.peca('boca', 0, 0, g.l.ini + 8, 0, 1, 1, 1, [1, 1, 1], 0);
    if (g.ini > g.l.fim - 104) { const {b, R} = g; for (const l of [-1, 1]) torres(g, l, 2, 40, 90, [30, 90], [2, 0]); grades(g, 'mureta', .55); } },
  // Marginal: rio de um lado, telão do outro
  g => { const {b, R} = g; for (let i = 0; i < 3; i++) g.predio(-R.entre(95, 190), 0, R.entre(g.ini, g.fim), R.entre(16, 34), R.entre(34, 118), R.entre(16, 26), R.um([2, 0, 3, 1]), b.ljan[R.chance(.7) ? 0 : 3], R.um([b.ljan[1], b.ljan[2]]), R.um([b.la, b.lb, b.lc]), 1);
    { const xm = -(b.hw + 50); for (const z of [12, 36]) { g.peca('margem', xm, 0, g.ini + z, 0, 1, 1, 1, [1, 1, 1], 0); for (let i = 0; i < 2; i++) if (R.chance(.6)) g.peca('arvore', xm + R.entre(.8, 3), 1.2, g.ini + z + R.entre(-10, 10), R() * 6, 1.15, R.entre(.8, 1.15), 1.15, [1, 1, 1], 0); }
      const x0 = b.hw + .95, A = x => F.alturaTalude(x - x0), po = (k, x, z, gi, e = 1, ey = e, dy = 0) => g.peca(k, x, A(x) + dy, z, gi, e, ey, e, [1, 1, 1], 0); g.peca('talude', x0, 0, g.ini + 24, 0, 1, 1, 1, [1, 1, 1], 0);
      for (let i = 0; i < 3; i++) if (R.chance(.75)) po('arvore', b.hw + R.entre(4.2, 7.5), g.ini + 4 + i * 16 + R.entre(-3, 3), R() * 6, 1, R.entre(.8, 1.15), -.08); for (const z of [6, 22, 38]) po('balizador', b.hw + 3.1, g.ini + z, 0, 1, 1, -.05);
      if (g.n % 4 === 1 || R.chance(.12)) { const s0 = g.ini + (R.chance(.5) ? 20.2 : 36.2), q = 3 + (R() * 3 | 0); for (let i = 0; i < q; i++) { const e = i > 1 && R.chance(.55) ? .55 : R.entre(.95, 1.15); po('capivara', b.hw + R.entre(3.5, 4.9), s0 + i * 1.15 + R.entre(-.3, .3), (R.chance(.5) ? 1 : -1) * Math.PI / 2 + R.entre(-.8, .8), e, e, -.02); } const xp = b.hw + 1.5; g.peca('placarua', xp, .1, s0 - 26, 0, 1, 1, 1, [1, 1, 1], 0); g.cartaz('capivara', xp, 1.95, s0 - 26.06, 1.35, 1.35, 0, .26, 0); } }
    torres(g, 1, 2, 16, 66, [16, 90], [0, 2, 2, 3]); if (g.n % 2 === 0) torres(g, 1, 1, 8, 14, [9, 16], [0]); grades(g, 'mureta', .5);
    // um fio de luz corre em cima da mureta, com um vão a cada 24 m
    for (let i = 0; i < 2; i++) for (const l of [-1, 1]) g.peca('cuboLuz', l * (g.hw(g.ini + 24) + .5), .97, g.ini + 12 + i * 24, 0, .05, .05, 23.3, l < 0 ? b.lb : b.la, .04 + i * .1, .62);
    postes(g, 'mastro', 0, true, (s, l) => { g.peca('mastro', l * (b.hw + 1.5), 0, s, 0, 1, 1, 1, [1, 1, 1], 0); g.halo(l * (b.hw + 1.5), 20.6, s, 4.2, b.lposte, 1.7, 0); }); for (let s = Math.ceil(g.ini / 28) * 28; s < g.fim; s += 28) g.halo(b.hw + 1.2, 7.6, s, .01, b.lposte, 0, 0);
    if (g.n % 3 === 1) { const x = b.hw + 11, s = g.ini + 20, k = 'tela' + (R() * 4 | 0); g.peca('outdoor', x, 0, s, .16, 1, 1, 1, [1, 1, 1], 0); g.cartaz(k, x - .05, 8.85, s - .02, 11, 5.4, 0, .85, R.entre(.05, .5), null, 0, -.16); }
    const meio = Math.floor((g.l.ini + g.l.b.comp * .46) / 48); if (g.n === meio) g.peca('estai', 0, 0, g.ini + 24, 0, 1, 1, 1, [1, 1, 1], .08); },
  // Minhocão: a rua passa na altura da janela dos outros, e metade dela vem na contramão
  g => { const {b, R} = g; for (const l of [-1, 1]) { let s = g.ini; const xf = l * (b.hw + 3.0), vira = l > 0 ? -1 : 1; while (s < g.fim - 1) { let w = R.entre(12, 19); if (g.fim - s - w < 11) w = g.fim - s; const h = R.entre(24, 44), m = s + w / 2, vao = R.chance(.22) ? 3.5 : .3; const est = R.um([1, 1, 4, 1]); g.predio(xf + l * 8, -9, m, 16, h, w - vao, est, b.ljan[0], R.um([b.ljan[1], b.ljan[2], b.ljan[3]]), R.um([b.la, b.lb, b.lc]), 1.15);
        // empena pintada, como as da cidade
        if (est === 4) g.cartaz('tela' + (R() * 4 | 0), xf + l * 8, -1.5, s + vao / 2 - .06, 13.5, Math.min(h - 12, 17), 0, .045, .10, null, 0);
        if (R.chance(.5)) for (let y = 1.6; y < 12; y += 3) if (R.chance(.55)) { const z = m + R.entre(-3, 3); g.peca('varanda', xf - l * .5, y - .9, z, 0, l, 1, 1, [1, 1, 1], 0); for (let p = 0, t = R() * 4 | 0; p < t; p++) g.peca('planta', xf - l * .82, y - .76, z + R.entre(-1.1, 1.1), R() * 6, 1, R.entre(.9, 1.7), 1, [1, 1, 1], 0); if (R.chance(.38)) g.peca('roupa', xf - l * .98, y + .95, z, 0, 1, 1, .8, [1, 1, 1], 0); if (R.chance(.45)) g.gente(xf - l * .55, y - .76, z + R.entre(-.7, .7), l > 0 ? -Math.PI / 2 : Math.PI / 2, R.entre(.93, 1.03), 0, R.entre(.9, 1.1), R.um(ROUPA), 0); }
        for (let i = 0, t = 1 + (R() * 3 | 0); i < t; i++) { const y = .6 + (R() * 4 | 0) * 3, z = s + R.entre(1.6, w - 1.6); if (R.chance(.5)) g.peca('roupa', xf - l * .36, y + 1.7, z, 0, 1, 1, 1, [1, 1, 1], 0); else g.peca('ar', xf - l * .02, y, z, 0, -l, 1, 1, [1, 1, 1], 0); }
        if (R.chance(.42)) g.neon(R.um(R.chance(.8) ? V_PT : V_JP), xf - l * 1.1, R.entre(1.5, 5), s + 1, R.entre(4, 6), 0, R.um([b.la, b.lb, b.lc]), R.um([b.lc, b.la]), R.entre(.05, .8)); if (R.chance(.25)) g.neon(R.um(['cruz', 'cruz', 'raio', 'taca']), xf - l * 1.0, R.entre(1.2, 3), s + w * .6, 1.9, 0, R.um([b.lc, b.lc, b.ld]), b.la, R.entre(.05, .6)); s += w; } torres(g, l, 1, 34, 80, [50, 120], [1, 2]); }
    grades(g, 'mureta', .45); postes(g, 'poste', 0, false, (s, l) => { g.peca('poste', l * (b.hw + .55), .6, s, 0, l, .92, 1, [1, 1, 1], 0); g.halo(l * (b.hw - 1.5), 7.7, s, 1.3, b.lposte, 1.9, 0); }); },
  // Apagão: tudo existe e nada funciona, até alguém tirar um fino
  g => { const {b, R} = g; for (const l of [-1, 1]) { fachada(g, l, {recuo: 4.4, lote: [9, 16], alt: [12, 34], estilo: [0, 1, 3], lojas: ['porta', 'porta', 'karaoke', 'discos', 'fliper', 'conveniencia', 'borracheiro', 'lavanderia'], faixaLuz: .8, vertical: .35, lamina: .95, tam: [4.6, 7.4], pt: .5, aberto: .16, maquina: .2, icone: .35, lim: .22, tinge: .3}); mobilia(g, l, 4.4, {lim: .22}); torres(g, l, 2, 22, 70, [46, 125], [2, 3, 0]); povo(g, l, 3, 3.6, .3); } if (R.chance(.35)) g.vapor(R.um([-1, 1]) * (b.hw - R.entre(.4, 1.6)), g.ini + R() * 44);
    postes(g, 'poste', 0, false, (s, l) => { g.peca('poste', l * (b.hw + 1.0), 0, s, 0, l, 1, 1, [1, 1, 1], .4); g.halo(l * (b.hw - 1.05), 7.9, s, 1.5, b.lposte, 2.4, .4); }); grades(g, 'grade', .42); postes(g, 'fiacao', 0, false, (s, l) => { if (l < 0) return; g.peca('fiacao', l * (b.hw + 3.1), 0, s + 9, 0, 1, 1, 1, [1, 1, 1], 0); }); if (g.n % 4 === 1) g.peca('semaforo', b.hw + .9, 0, g.ini + 10, 0, 1, 1, 1, [1, 1, 1], .5); }
];
// a garagem: máquina de bebida, luminoso na parede e a caixa de som
F.montaGaragem = function (g) {
  const b = F.bairros[0], p = (n, x, y, z, gi = 0, sx = 1, sy = 1, sz = 1) => g.peca(n, x, y, z, gi, sx, sy, sz, [1, 1, 1], 0); p('garagem', 0, 0, 0); p('portao', 0, 1.42, 9.10, 0, 5.6, 1, 1);
  for (const [z, k] of [[6.4, 4], [7.42, 1]]) { p('maquina', 5.75, 0, z, Math.PI / 2); g.cartaz('maquina' + k, 5.275, .03, z, .86, 1.80, -1, .42, 0); }
  p('bancada', -5.86, 0, -2.0); g.cartaz('ferramenta', -6.30, 1.22, -2.0, 3.3, 1.45, 1, .12, 0); p('estante', 6.02, 0, -4.6); p('pneus', -5.75, 0, -7.9); p('pneus', 5.7, 0, -8.2, 2.2); p('pneus', -5.7, 0, 7.9, 1.2); p('tambor', 5.85, 0, -6.7, .5); p('tambor', -5.8, 0, 4.4, 2.6); p('elevador', -5.7, 0, 5.9, .25); p('elevaBase', 0, 0, .06); p('cavalete', 4.6, 0, 8.3, 1.3);
  g.cartaz('poster', 6.30, 1.05, -1.4, 1.9, 1.15, -1, .16, 0); g.neon('disco', -6.12, 1.38, 3.55, 1.1, 1, b.lc, b.la, 0); g.neon('raio', 6.12, 1.38, .75, 1.1, -1, b.ld, b.lb, 0); g.neon('Aberto', 6.12, 1.72, 2.2, .62, -1, b.lb, b.la, 0); g.neon('深夜営業', -3.9, .42, -9.0, 1.9, 0, b.lb, b.lc, 0, 1);
};
F.gera = function (g) {
  GERA[g.b.i](g);
  // pórtico com o nome do próximo bairro, 230 m antes dele
  const p = g.l.fim - 230; if (p >= g.ini && p < g.fim && !g.b.tunel) { const w = g.b.hw + 1.1; for (const l of [-1, 1]) g.peca('cubo', l * w, 0, p, 0, .26, 7.4, .26, [.16, .16, .18], 0); g.peca('treliça', 0, 6.4, p, 0, w * 2, 1, 1, [1, 1, 1], 0); g.cartaz(g.l.prox.nome, 0, 5.9, p - .34, 7.2, 1.91, 0, .30, 0); }
};
}
