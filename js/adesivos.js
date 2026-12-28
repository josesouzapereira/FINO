// Adesivos: uma folha só, com a lateral direita, a esquerda e o topo do carro, desenhada em metros.
// Vermelho é a cor que contrasta com a pintura; verde é a cor do neon. A película acende junto com a cidade.
window.FINO = window.FINO || {};
{
const F = FINO, W = 1280, H = 1144, TAU = Math.PI * 2;
const PIXO = [[[[0, 0], [.06, 1.02], [.44, 1.16]], [[-.05, .50], [.34, .60]]], [[[-.10, .12], [.01, 0], [.05, 1.18]], [[-.09, 1.02], [.05, 1.18], [.16, 1.06]]], [[[0, 0], [.07, 1.08], [.28, .10], [.38, 1.24]]], [[[.20, 0], [0, .52], [.22, 1.14], [.40, .60], [.20, 0]], [[.20, .30], [.22, .78]]]];

F.adesivo = function (cv, id, carro, placa) {
  cv.width = W; cv.height = H; const c = cv.getContext('2d'), K = F.CARROS[carro], C = K.comp / 2, kx = W / 5.4, ky = .28 * H / 1.35, A = '#f00', B = '#0f0'; c.clearRect(0, 0, W, H); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.lineJoin = 'miter'; c.miterLimit = 6;
  const lados = fn => { for (const s of [1, -1]) { c.save(); c.beginPath(); c.rect(0, s > 0 ? 0 : .28 * H, W, .28 * H); c.clip(); c.setTransform(kx * s, 0, 0, -ky, W / 2, (s > 0 ? .28 : .56) * H); fn(s); c.restore(); } };
  const topo = fn => { c.save(); c.beginPath(); c.rect(0, .56 * H, W, .44 * H); c.clip(); c.setTransform(kx, 0, 0, .2095 * H, W / 2, .78 * H); fn(); c.restore(); };
  const traco = (p, l, cor) => { c.strokeStyle = cor; c.lineWidth = l; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  // texto que se lê dos dois lados: x e y no centro, t = altura em metros
  const texto = (t, x, y, tam, fonte, cor, s, larg) => { c.save(); c.translate(x, y); c.scale(s, -1); c.fillStyle = cor; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = fonte.replace('#', '100px'); const e = tam / 100, w = c.measureText(t).width * e; c.scale(e * (larg ? larg / w : 1), e); c.fillText(t, 0, 0); c.restore(); };
  const frente = K.frente[1], tras = K.tras[1], meio = (frente + tras) / 2, cint = K.alt * .66;
  if (id === 'faixas') topo(() => { for (const s of [-1, 1]) { c.fillStyle = A; c.fillRect(-2.7, s > 0 ? .07 : -.27, 5.4, .20); c.fillStyle = B; c.fillRect(-2.7, s > 0 ? .295 : -.31, 5.4, .015); } });
  else if (id === 'calcada') { // onda de calçada portuguesa, a que todo mundo já pisou
    lados(() => { c.fillStyle = A; for (let j = 0; j < 3; j++) { const y0 = .20 + j * .145, a = .052, l = .62; c.beginPath(); for (let x = -2.7; x <= 2.7; x += .02) c.lineTo(x, y0 + a * Math.sin(x / l * TAU)); for (let x = 2.7; x >= -2.7; x -= .02) c.lineTo(x, y0 + .078 + a * Math.sin(x / l * TAU)); c.fill(); } });
    topo(() => { c.fillStyle = A; for (let j = -3; j <= 3; j++) { c.beginPath(); for (let x = .9; x <= 2.7; x += .02) c.lineTo(x, j * .26 + .075 * Math.sin(x / .62 * TAU)); for (let x = 2.7; x >= .9; x -= .02) c.lineTo(x, j * .26 + .13 + .075 * Math.sin(x / .62 * TAU)); c.fill(); } }); }
  else if (id === 'risco') { // um fio sai do bico e se abre em muitos, sem nenhum encostar no outro
    lados(() => { for (let i = 0; i < 8; i++) traco([[frente - .1, .575 + i * .004], [meio + .35 - i * .10, .575 + i * .006], [-C + .05, .30 + i * .082]], .013, i % 3 === 1 ? B : A); });
    topo(() => { for (let i = 0; i < 7; i++) for (const s of [-1, 1]) traco([[C, s * .012 + s * i * .006], [C - .55 - i * .05, s * .012 + s * i * .010], [.55, s * (.05 + i * .105)]], .012, i % 3 === 1 ? B : A); }); }
  else if (id === 'numero') { const n = placa.slice(0, 2), bola = (x, y, r, s) => { c.fillStyle = A; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.strokeStyle = B; c.lineWidth = .016; c.beginPath(); c.arc(x, y, r + .035, 0, TAU); c.stroke(); texto(n, x, y - .012, r * 1.35, '640 # Fino', '#000', s); };
    lados(s => { bola(.12, cint - .27, .235, s); traco([[frente - .52, .30], [tras + .52, .30]], .022, A); traco([[frente - .52, .262], [tras + .52, .262]], .010, B); }); topo(() => { c.save(); c.translate(C - .85, 0); c.rotate(-Math.PI / 2); c.scale(1, -1); bola(0, 0, .27, 1); c.restore(); c.save(); c.translate(C - .85, 0); c.restore(); }); }
  else if (id === 'yoru') { lados(s => { texto('夜', -.02, cint - .27, .60, '800 # Nihon', B, s); }); topo(() => { c.save(); c.translate(C - .92, 0); c.rotate(-Math.PI / 2); c.scale(1, -1); texto('夜', 0, 0, .78, '800 # Nihon', B, 1); c.restore(); }); }
  else if (id === 'pixo') { const escreve = (e, cor) => { let x = -1.02 * e; for (const l of PIXO) { for (const t of l) traco(t.map(([a, b]) => [x + a * e, b * e]), .045, cor); x += .56 * e; } };
    lados(s => { c.save(); c.translate(-.06, .20); c.scale(s, 1); escreve(.62, A); c.restore(); }); topo(() => { c.save(); c.translate(C - .52, 0); c.rotate(-Math.PI / 2); c.scale(1, -1); c.translate(0, -.42 - .10); escreve(.66, A); c.restore(); }); }
  else if (id === 'letra') { lados(s => texto('FINO', meio, cint - .29, .92, '300 # Fino', B, s, K.comp * .62)); topo(() => { c.save(); c.translate(C - .88, 0); c.rotate(-Math.PI / 2); c.scale(1, -1); texto('FINO', 0, 0, .62, '340 # Fino', A, 1, 1.05); c.restore(); }); }
  else if (id === 'prototipo') { // camuflagem de carro que ainda não existe
    const R = F.sorte(8), pele = (x0, x1, y0, y1) => { for (let i = 0; i < 150; i++) { const x = R.entre(x0, x1), y = R.entre(y0, y1), r = R.entre(.10, .24); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.fillStyle = '#000'; c.fillRect(x - r, y - r, 2 * r, 2 * r); const p = R() * TAU; for (let q = r; q > .012; q -= .044) { c.strokeStyle = i % 17 === 3 ? B : A; c.lineWidth = .021; c.beginPath(); c.arc(x + Math.cos(p) * (r - q) * .35, y + Math.sin(p) * (r - q) * .35, q, 0, TAU); c.stroke(); } c.restore(); } }; lados(() => pele(-2.7, 2.7, .1, 1.35)); topo(() => pele(-2.7, 2.7, -1.05, 1.05)); }
  return cv;
};
}
