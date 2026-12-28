// Tudo que é plano e aceso: letreiros de neon, vitrines, placas de rua e a placa do carro.
// É desenhado em canvas na abertura do jogo. Para trocar um letreiro, mude o texto aqui.
window.FINO = window.FINO || {};
{
const F = FINO, TAU = Math.PI * 2;

// prateleira simples: encaixa retângulos em linhas
function empacota(itens, L) { let x = 0, y = 0, alt = 0; for (const i of itens) { if (x + i.w > L) { x = 0; y += alt; alt = 0; } i.x = x; i.y = y; x += i.w; alt = Math.max(alt, i.h); } return y + alt; }

F.letreiros = [
  // verticais em japonês
  ...['カラオケ', 'ラーメン', 'レコード', '居酒屋', '深夜営業', '喫茶', '寿司', 'ゲーム', 'ホテル', 'カメラ', '餃子', '珈琲', '焼鳥'].map(t => ({n: t, w: 156, h: 540, v: 1, jp: 1, t})),
  // verticais em português
  ...['KARAOKÊ', 'PASTEL', 'HOTEL', 'VÍDEO', 'LANCHES', 'BILHAR', 'CHAVEIRO', 'CINEMA', 'DISCOS', 'SAUNA', 'BAR'].map(t => ({n: t, w: 156, h: 540, v: 1, t})),
  {n: '東京', w: 290, h: 540, v: 1, jp: 1, t: '東京', oco: 1}, {n: '夢', w: 270, h: 270, jp: 1, t: '夢', oco: 1}, {n: '光', w: 270, h: 270, jp: 1, t: '光', oco: 1}, {n: '夜', w: 270, h: 270, jp: 1, t: '夜', oco: 1},
  {n: '質', w: 190, h: 190, jp: 1, t: '質', roda: 1}, {n: '酒', w: 190, h: 190, jp: 1, t: '酒', roda: 1}, {n: '薬', w: 190, h: 190, jp: 1, t: '薬', roda: 1},
  {n: 'seta', w: 190, h: 190, des: 'seta'}, {n: 'taca', w: 190, h: 190, des: 'taca'}, {n: 'disco', w: 190, h: 190, des: 'disco'}, {n: 'cruz', w: 190, h: 190, des: 'cruz'}, {n: 'tigela', w: 190, h: 190, des: 'tigela'}, {n: 'raio', w: 190, h: 190, des: 'raio'}, {n: 'olho', w: 190, h: 190, des: 'olho'},
  // horizontais
  ...['ビデオ', '二十四時間', '本番街'].map(t => ({n: t, w: 470, h: 134, jp: 1, t})),
  ...['Borracheiro 24h', 'Pastel', 'Karaokê', 'Padaria', 'Farmácia', 'Fliperama', 'Locadora', 'Motel', 'Caldo de cana', 'Aberto', 'Revelação 1 hora', 'Loteria'].map(t => ({n: t, w: 470, h: 134, t}))
];

function icone(c, tipo) { // caixa de -1 a 1
  c.beginPath();
  if (tipo === 'seta') { c.moveTo(-.7, -.55); c.lineTo(.1, -.55); c.quadraticCurveTo(.45, -.55, .45, -.15); c.lineTo(.45, .5); c.moveTo(.1, .2); c.lineTo(.45, .62); c.lineTo(.8, .2); }
  else if (tipo === 'taca') { c.moveTo(-.62, -.6); c.lineTo(.62, -.6); c.lineTo(.04, .08); c.moveTo(-.62, -.6); c.lineTo(-.04, .08); c.moveTo(0, .2); c.lineTo(0, .66); c.moveTo(-.34, .72); c.lineTo(.34, .72); c.moveTo(.18, -.72); c.lineTo(.5, -.98); }
  else if (tipo === 'disco') { c.arc(0, 0, .8, .15, TAU - .15); c.moveTo(.48, .12); c.arc(0, 0, .5, .25, 2.2); c.moveTo(-.42, -.27); c.arc(0, 0, .5, 3.7, 5.6); c.moveTo(.16, 0); c.arc(0, 0, .16, 0, TAU); }
  else if (tipo === 'cruz') { const a = .28, b = .78; [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]].forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); }
  else if (tipo === 'tigela') { c.moveTo(-.8, 0); c.lineTo(.8, 0); c.moveTo(.74, .1); c.quadraticCurveTo(.6, .74, 0, .74); c.quadraticCurveTo(-.6, .74, -.74, .1); for (let i = -1; i < 2; i++) { c.moveTo(i * .34, -.16); c.bezierCurveTo(i * .34 - .2, -.4, i * .34 + .2, -.5, i * .34, -.78); } }
  else if (tipo === 'raio') { c.moveTo(.2, -.9); c.lineTo(-.45, .08); c.lineTo(-.02, .08); c.moveTo(.02, -.08); c.lineTo(.45, -.08); c.lineTo(-.2, .9); }
  else { c.moveTo(-.9, 0); c.quadraticCurveTo(0, -.85, .9, 0); c.moveTo(.86, .1); c.quadraticCurveTo(0, .85, -.86, .1); c.moveTo(.3, 0); c.arc(0, 0, .3, 0, TAU); }
}

// atlas dos tubos: vermelho = letra, verde = moldura, azul = halo
F.atlasTubo = function (L) {
  const cv = document.createElement('canvas'); cv.width = cv.height = L; const c = cv.getContext('2d'), k = L / 2048; c.scale(k, k);
  c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 2048); empacota(F.letreiros, 2048); c.lineCap = c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const s of F.letreiros) {
    c.save(); c.beginPath(); c.rect(s.x + 1, s.y + 1, s.w - 2, s.h - 2); c.clip(); c.globalCompositeOperation = 'lighter'; c.translate(s.x + s.w / 2, s.y + s.h / 2);
    const chapa = !s.oco && !s.des, m = 15, moldura = () => {
      if (!chapa) return;
      if (s.roda) { c.beginPath(); c.arc(0, 0, s.w / 2 - m, .12, TAU - .12); c.stroke(); return; }
      const w = s.w - 2 * m, h = s.h - 2 * m, r = 22, vao = 7; // moldura em dois tubos com folga, como a letra
      c.beginPath(); c.moveTo(-vao, -h / 2); c.lineTo(-w / 2 + r, -h / 2); c.quadraticCurveTo(-w / 2, -h / 2, -w / 2, -h / 2 + r); c.lineTo(-w / 2, h / 2 - r); c.quadraticCurveTo(-w / 2, h / 2, -w / 2 + r, h / 2); c.lineTo(-vao, h / 2);
      c.moveTo(vao, h / 2); c.lineTo(w / 2 - r, h / 2); c.quadraticCurveTo(w / 2, h / 2, w / 2, h / 2 - r); c.lineTo(w / 2, -h / 2 + r); c.quadraticCurveTo(w / 2, -h / 2, w / 2 - r, -h / 2); c.lineTo(vao, -h / 2); c.stroke();
    };
    const letra = (modo) => {
      if (s.des) { c.save(); const e = s.w / 2 - 26; c.scale(e, e); icone(c, s.des); c.restore(); c.stroke(); return; }
      const g = [...s.t], n = g.length;
      if (s.v) {
        const util = s.h - (s.oco ? 24 : 58), pas = Math.min(util / n, s.w * (s.oco ? .92 : .86)), tam = s.jp ? Math.min(pas * .96, s.w - (s.oco ? 20 : 58)) : Math.min(pas * 1.16, 128);
        c.font = s.jp ? `${s.oco ? 800 : 300} ${tam}px Nihon` : `300 ${tam}px Fino`;
        g.forEach((ch, i) => { const y = (i - (n - 1) / 2) * pas; c.save(); if (ch === 'ー') { c.translate(0, y); c.rotate(Math.PI / 2); if (modo) c.strokeText(ch, 0, 0); else c.fillText(ch, 0, 0); } else if (modo) c.strokeText(ch, 0, y); else c.fillText(ch, 0, y + (s.jp ? 0 : 3)); c.restore(); });
      } else {
        let tam = s.roda ? s.w * .56 : s.h * (s.oco ? .86 : .62); c.font = s.jp ? `${s.oco ? 800 : 300} ${tam}px Nihon` : `330 ${tam}px Fino`;
        const larg = c.measureText(s.t).width, max = s.w - (s.roda ? 60 : s.oco ? 16 : 62); if (larg > max) { tam *= max / larg; c.font = s.jp ? `${s.oco ? 800 : 300} ${tam}px Nihon` : `330 ${tam}px Fino`; }
        if (modo) c.strokeText(s.t, 0, 2); else c.fillText(s.t, 0, 4);
      }
    };
    // halo
    c.strokeStyle = c.fillStyle = '#00f'; c.shadowColor = '#00f';
    for (const [b, a] of [[34, .55], [14, .7]]) { c.globalAlpha = a; c.shadowBlur = b * k; c.lineWidth = 6; if (s.oco || s.des) letra(1); else { letra(0); moldura(); } }
    c.globalAlpha = 1; c.shadowBlur = 0;
    // moldura: corpo macio e miolo
    c.strokeStyle = '#0a0'; c.lineWidth = 9; moldura(); c.strokeStyle = '#0f0'; c.lineWidth = 4.4; moldura();
    // letra
    if (s.oco || s.des) { c.strokeStyle = 'rgba(170,0,0,1)'; c.lineWidth = s.oco ? 13 : 11; letra(1); c.strokeStyle = '#f00'; c.lineWidth = s.oco ? 6 : 5.5; letra(1); if (s.oco) { c.globalCompositeOperation = 'multiply'; } }
    else { c.fillStyle = '#f00'; c.strokeStyle = 'rgba(150,0,0,1)'; c.lineWidth = s.jp ? 3.4 : 2.6; letra(1); letra(0); }
    c.restore();
    s.uv = [(s.x + 2) / 2048, 1 - (s.y + s.h - 2) / 2048, (s.x + s.w - 2) / 2048, 1 - (s.y + 2) / 2048]; s.chapa = chapa;
  }
  return cv;
};
F.letreiro = n => F.letreiros.find(s => s.n === n);

// ------------------------------------------------------------------ vitrines
F.vitrines = ['porta'].map(n => ({n, w: 512, h: 256}));
F.placasRua = [];
const extras = [];

F.atlasCor = function (L, bairros) {
  const cv = document.createElement('canvas'); cv.width = cv.height = L; const c = cv.getContext('2d'), k = L / 2048; c.scale(k, k); const R = F.sorte(77);
  c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 2048);
  F.placasRua = bairros.map((b, i) => ({n: b.nome, w: 640, h: 170, b})); extras.length = 0;
  for (let i = 0; i < 5; i++) extras.push({n: 'maquina' + i, w: 170, h: 340}); for (let i = 0; i < 2; i++) extras.push({n: 'faixa' + i, w: 512, h: 170}); extras.push({n: 'taxi', w: 176, h: 64}, {n: 'vazio', w: 176, h: 64}, {n: 'distancia', w: 512, h: 128});
  const telas = [0, 1, 2, 3].map(i => ({n: 'tela' + i, w: 512, h: 256}));
  const todos = [...F.vitrines, ...F.placasRua, ...extras, ...telas]; empacota(todos, 2048);
  const ret = (x, y, w, h, cor, a = 1) => { c.globalAlpha = a; c.fillStyle = cor; c.fillRect(x, y, w, h); c.globalAlpha = 1; };
  const grad = (x, y, w, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x, y, w, h); };
  const luz = (x, y, w, h, cor, b) => { c.save(); c.shadowColor = cor; c.shadowBlur = b * k; c.fillStyle = cor; c.fillRect(x, y, w, h); c.fillRect(x, y, w, h); c.restore(); };
  const texto = (t, x, y, tam, cor, fonte = '600', fam = 'Fino', al = 'center') => { c.fillStyle = cor; c.font = `${fonte} ${tam}px ${fam}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); };
  const gente = (x, y, e, cor) => { c.fillStyle = cor; c.beginPath(); c.arc(x, y - 62 * e, 10 * e, 0, TAU); c.fill(); c.beginPath(); c.moveTo(x - 17 * e, y); c.lineTo(x - 19 * e, y - 40 * e); c.quadraticCurveTo(x, y - 60 * e, x + 19 * e, y - 40 * e); c.lineTo(x + 17 * e, y); c.fill(); };
  const prateleira = (x, y, w, h, n, tons, clar) => { const lh = h / n; for (let j = 0; j < n; j++) { ret(x, y + (j + 1) * lh - 3, w, 3, '#000', .6); let u = x; while (u < x + w - 5) { const l = 4 + R() * 8, a = lh * (.45 + R() * .4); ret(u, y + (j + 1) * lh - 3 - a, l, a, R.um(tons), clar * (.45 + .55 * R())); u += l + 1.4; } } };
  const V = {
    porta() { grad(0, 0, 512, 256, '#1b1a22', '#0c0b10'); for (let y = 40; y < 256; y += 7) { ret(0, y, 512, 2, '#000', .55); ret(0, y + 3, 512, 1, '#4a4660', .30); } c.strokeStyle = '#7d7a96'; c.lineWidth = 5; c.lineCap = 'butt'; c.globalAlpha = .55; let u = 36; while (u < 470) { const h = 90 + R() * 40; c.beginPath(); c.moveTo(u, 210); c.lineTo(u + 6 - R() * 12, 210 - h); if (R.chance(.7)) { c.lineTo(u + 22, 210 - h * (.4 + R() * .6)); c.lineTo(u + 24, 210); } if (R.chance(.4)) { c.moveTo(u, 210 - h / 2); c.lineTo(u + 26, 210 - h / 2 - 8); } c.stroke(); u += 38 + R() * 12; } c.globalAlpha = 1; ret(0, 0, 512, 40, '#09080c'); luz(246, 18, 24, 10, '#ffd9a0', 26); }
  };
  for (const s of todos) {
    c.save(); c.beginPath(); c.rect(s.x + 1, s.y + 1, s.w - 2, s.h - 2); c.clip(); c.translate(s.x, s.y);
    if (V[s.n]) { V[s.n](); // caixilho e sombra do toldo
      const g = c.createLinearGradient(0, 46, 0, 90); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 46, 512, 44); }
    else if (s.b) { // placa de rua: nome do bairro em português e em japonês
      ret(0, 0, 640, 170, s.b.placa || '#0b3f9a'); c.strokeStyle = '#eef'; c.lineWidth = 5; c.beginPath(); c.roundRect ? c.roundRect(9, 9, 622, 152, 16) : c.rect(9, 9, 622, 152); c.stroke();
      texto(s.b.nome, 36, 78, 104, '#fff', '560', 'Fino', 'left'); texto(s.b.jp, 604, 72, s.b.jp.length > 3 ? 46 : 62, '#dfe6ff', '800', 'Nihon', 'right'); c.strokeStyle = '#fff'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(40, 140); c.lineTo(560, 140); c.moveTo(580, 128); c.lineTo(600, 140); c.lineTo(580, 152); c.stroke(); }
    else if (s.n.startsWith('maquina')) { const i = +s.n[7], cor = ['#e8ecff', '#d81a30', '#1a56e8', '#f4f0e0', '#101018'][i]; ret(0, 0, 170, 340, cor); grad(10, 12, 150, 170, '#fff', '#c8dcff'); for (let j = 0; j < 3; j++) { ret(12, 62 + j * 54, 146, 5, '#8896b8'); for (let q = 0; q < 8; q++) { ret(17 + q * 17.6, 24 + j * 54, 11, 36, R.um(['#d02030', '#2060d0', '#20a060', '#f0b020', '#202020', '#f07a20', '#8a3ac0'])); luz(18 + q * 17.6, 69 + j * 54, 9, 4, R.chance(.8) ? '#ff5a6a' : '#6affb0', 3); } } ret(12, 200, 96, 90, i === 4 ? '#ff2fb0' : '#ffffff', .85); texto(['HOT', 'GELADO', 'água', 'CAFÉ', 'NEON'][i], 60, 246, i === 1 ? 32 : 44, i === 4 ? '#fff' : '#222', '900'); ret(118, 200, 40, 60, '#1a1a24'); luz(124, 208, 28, 12, '#5affa0', 6); ret(20, 302, 120, 26, '#08080c'); }
    else if (s.n === 'taxi' || s.n === 'vazio') { const t = s.n === 'taxi'; ret(0, 0, 176, 64, t ? '#fff3c4' : '#ff3a22'); ret(0, 0, 176, 7, '#1a1408'); ret(0, 57, 176, 7, '#1a1408'); texto(t ? 'TÁXI' : '空車', 88, 35, t ? 46 : 40, t ? '#1a1408' : '#fff6d0', t ? '900' : '800', t ? 'Fino' : 'Nihon'); }
    else if (s.n === 'distancia') { ret(0, 0, 512, 128, '#ffd21e'); ret(0, 0, 512, 10, '#141414'); ret(0, 118, 512, 10, '#141414'); for (let q = 0; q < 14; q++) { c.fillStyle = '#141414'; c.beginPath(); c.moveTo(q * 40, 10); c.lineTo(q * 40 + 18, 10); c.lineTo(q * 40 + 6, 26); c.lineTo(q * 40 - 12, 26); c.fill(); } texto('MANTENHA DISTÂNCIA', 256, 74, 66, '#141414', '760'); }
    else if (s.n.startsWith('faixa')) { ret(0, 0, 512, 170, s.n === 'faixa0' ? '#f6f2e6' : '#ffe23a'); texto(s.n === 'faixa0' ? 'COMPRO OURO' : 'VENDE-SE', 256, 62, 84, '#c01020', '900'); texto(s.n === 'faixa0' ? 'trago a pessoa amada em 3 dias' : 'tratar com Dona Neide, em cima', 256, 126, 40, '#1a1a1a', '600'); }
    else { const i = +s.n[4], pal = [['#2b0aff', '#ff1fb4', '#ffd7ff'], ['#ff2a1a', '#ffb21a', '#fff1c0'], ['#00d0ff', '#1030ff', '#e0ffff'], ['#12ff9a', '#7a1fff', '#ffffff']][i]; // telões: formas grandes, sem marca
      grad(0, 0, 512, 256, pal[0], pal[1]); c.fillStyle = pal[2]; if (i === 0) { for (let q = 0; q < 9; q++) { c.beginPath(); c.arc(256, 300, 70 + q * 34, Math.PI, TAU); c.lineWidth = 9; c.strokeStyle = q % 2 ? pal[2] : '#12003a'; c.stroke(); } } else if (i === 1) { c.beginPath(); c.arc(256, 128, 88, 0, TAU); c.fill(); for (let q = 0; q < 6; q++) ret(130, 100 + q * 18, 252, 4 + q * 1.6, pal[0]); } else if (i === 2) { for (let q = 0; q < 14; q++) { ret(q * 38, 128 - Math.sin(q * .7) * 90, 26, 256, q % 3 ? pal[2] : '#001a40', .9); } } else { c.lineWidth = 16; c.strokeStyle = pal[2]; for (let q = -2; q < 8; q++) { c.beginPath(); c.moveTo(q * 80, 270); c.lineTo(q * 80 + 150, -14); c.stroke(); } }
      for (let y = 0; y < 256; y += 4) ret(0, y, 512, 1.4, '#000', .35); }
    c.restore(); s.uv = [(s.x + 2) / 2048, 1 - (s.y + s.h - 2) / 2048, (s.x + s.w - 2) / 2048, 1 - (s.y + 2) / 2048];
  }
  F.cores = {}; for (const s of todos) F.cores[s.n] = s; return cv;
};

// ruído repetível: R e G em várias oitavas, B é grão fino
F.ruido = function (N) {
  const d = new Uint8ClampedArray(N * N * 4), R = F.sorte(11);
  const canal = (ini, ganho) => { const s = new Float32Array(N * N); let amp = 1; for (let g = ini; g <= N / 2; g *= 2) { const t = new Float32Array(g * g); for (let i = 0; i < t.length; i++) t[i] = R() * 2 - 1; const e = g / N;
    for (let y = 0; y < N; y++) { const fy = y * e, y0 = fy | 0, y1 = (y0 + 1) % g, ty = fy - y0, sy = ty * ty * (3 - 2 * ty); for (let x = 0; x < N; x++) { const fx = x * e, x0 = fx | 0, x1 = (x0 + 1) % g, tx = fx - x0, sx = tx * tx * (3 - 2 * tx); const a = t[y0 * g + x0], b = t[y0 * g + x1], q = t[y1 * g + x0], w = t[y1 * g + x1]; s[y * N + x] += amp * (a + (b - a) * sx + (q - a) * sy + (a - b - q + w) * sx * sy); } } amp *= ganho; } return s; };
  const a = canal(4, .62), b = canal(8, .60), g = canal(64, .85), nor = s => { let q = 0; for (const v of s) q += v * v; return .5 / Math.sqrt(q / s.length) * .42; }, na = nor(a), nb = nor(b), ng = nor(g);
  for (let i = 0; i < N * N; i++) { d[i * 4] = 128 + a[i] * na * 255; d[i * 4 + 1] = 128 + b[i] * nb * 255; d[i * 4 + 2] = 128 + g[i] * ng * 255; d[i * 4 + 3] = 255; }
  return new ImageData(d, N, N);
};

// palavras e setas pintadas no asfalto, já esticadas no sentido da rua (8 células, 4 x 2)
F.atlasChao = function () {
  const W = 1024, H = 1024, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), jp = '"Hiragino Sans","Noto Sans CJK JP","Noto Sans JP",Nihon,sans-serif'; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = c.strokeStyle = '#f00'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'miter'; c.lineCap = 'butt';
  const cel = (i, f) => { c.save(); c.translate((i % 4) * 256 + 128, (1 - (i >> 2)) * 512 + 256); f(); c.restore(); }, palavra = (t, fam, peso, tam, lar) => { c.save(); c.font = `${peso} ${tam}px ${fam}`; const w = c.measureText(t).width; c.scale(Math.min(lar / w, 1.6), 1); c.fillText(t, 0, 0); c.restore(); }, coluna = (t, fam, alto) => { const n = t.length; [...t].forEach((k, i) => { c.save(); c.translate(0, (i - (n - 1) / 2) * alto / n); c.font = `800 150px ${fam}`; c.scale(1.25, alto / n / 150 * .86); c.fillText(k, 0, 6); c.restore(); }); };
  const seta = d => { c.lineWidth = 26; c.beginPath(); c.moveTo(0, 230); c.lineTo(0, d ? -20 : -120); if (d) c.lineTo(d * 52, -96); c.stroke(); c.beginPath(); if (!d) { c.moveTo(-62, -110); c.lineTo(0, -238); c.lineTo(62, -110); } else { c.moveTo(d * 20, -70); c.lineTo(d * 108, -200); c.lineTo(d * 100, -40); } c.fill(); };
  cel(0, () => palavra('DEVAGAR', 'Fino', 640, 470, 236)); cel(1, () => seta(0)); cel(2, () => palavra('60', 'Fino', 640, 500, 190)); cel(3, () => coluna('止まれ', jp, 490)); cel(4, () => seta(1)); cel(5, () => palavra('ÔNIBUS', 'Fino', 640, 400, 226)); cel(6, () => seta(-1)); cel(7, () => coluna('徐行', jp, 470)); return cv;
};

// números das placas do trânsito: em cima dez algarismos e o traço, embaixo o nome da cidade
F.atlasNum = function () { const cv = document.createElement('canvas'); cv.width = 704; cv.height = 128; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 704, 128); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '780 88px Fino'; for (let i = 0; i < 11; i++) { const t = i < 10 ? '' + i : '-', w = c.measureText(t).width; c.save(); c.translate(32 + i * 64, 48); c.scale(Math.min(1.25, 52 / w), 1); c.fillText(t, 0, 2); c.restore(); } c.font = '800 26px Nihon'; c.fillText('自由', 270, 113); c.font = '760 30px Fino'; c.fillText('SP', 440, 114); for (const x of [40, 664]) { c.beginPath(); c.arc(x, 112, 8, 0, TAU); c.fill(); } return cv; };

// placa do carro e, embaixo dela na mesma folha, o nome em letra de metal
F.placa = function (cv, texto, nome, est) {
  const [fu, le, bo, br] = { preta: ['#0d0d12', '#d8dce6', '#8d93a3'], amarela: ['#f2c31a', '#15120a', '#3a2f08'], azul: ['#173a9e', '#f4f6ff', '#c9d4ff'], verm: ['#a80f1e', '#fff3ee', '#ffc9c2'], neon: ['#0b0616', '#ff7df6', '#ff2fe0', 1], carbono: ['#15151a', '#f1f3f8', '#7c808c'], colecao: ['#08080a', '#e9d9a6', '#c7a84f'] }[est] || ['#efe6ee', '#1b1530', '#2a2440'];
  cv.width = 328; cv.height = 148; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 328, 148); if (est === 'invertida') { c.translate(328, 99); c.rotate(Math.PI); } c.fillStyle = fu; c.fillRect(0, 0, 328, 99); if (est === 'carbono') for (let y = 0; y < 99; y += 5) for (let x = 0; x < 328; x += 5) { c.fillStyle = (x / 5 + y / 5) % 4 < 2 ? '#24242c' : '#101014'; c.fillRect(x, y, 5, 5); } if (br) { c.shadowColor = '#ff2fe0'; c.shadowBlur = 12; } c.strokeStyle = bo; c.lineWidth = est === 'colecao' ? 5 : 3; c.beginPath(); c.roundRect ? c.roundRect(5, 5, 318, 90, 9) : c.rect(5, 5, 318, 90); c.stroke();
  c.fillStyle = le; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '800 18px Nihon'; c.fillText('自由', 120, 21); c.font = '700 21px Fino'; c.fillText('SP', 172, 22); for (const x of [42, 286]) { c.beginPath(); c.arc(x, 20, 4, 0, TAU); c.fill(); }
  c.font = '760 78px Fino'; c.fillText(texto, 164, 64); c.shadowBlur = 0; if (est === 'invertida') c.setTransform(1, 0, 0, 1, 0, 0);
  if (nome) { c.fillStyle = '#fff'; c.font = '900 50px Fino'; const t = [...nome.toUpperCase()], w = t.map(k => c.measureText(k).width), v = 10; let x = 164 - (w.reduce((a, b) => a + b, 0) + v * (t.length - 1)) / 2; const e = Math.min(1, 316 / (328 - 2 * x)); c.save(); c.translate(164, 126); c.scale(e, 1); c.translate(-164, 0); c.textAlign = 'left'; t.forEach((k, i) => { c.fillText(k, x, 0); x += w[i] + v; }); c.restore(); }
};
}
