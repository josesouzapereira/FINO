// A fita: uma foto comprida dos dois lados da rua, com cada letreiro, vitrine e janela no lugar certo.
// É ela que ilumina parede, calçada e gente, e é ela que aparece refletida na lataria e nos vidros.
// 384 m por volta (8 quarteirões), 26 m de altura, uma camada por lado. A transparência guarda em que luz cada coisa acende.
window.FINO = window.FINO || {};
{
const F = FINO, VOLTA = 384, ALTO = 26, Q = 48;
const HU = `float hu(ivec3 p){ uvec3 q = uvec3(p) * uvec3(1597334673u, 3812015801u, 2798796415u); uint n = (q.x ^ q.y ^ q.z) * 1597334673u; n ^= n >> 15; n *= 2246822519u; return float(n >> 8) / 16777216.; }`;
F.sombraFita = [`#version 300 es
precision highp float; layout(location=0) in vec2 aP; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=4) in vec4 iC; layout(location=5) in vec4 iD; layout(location=6) in vec4 iE;
out vec2 vM; out vec2 vP; flat out vec4 vA; flat out vec4 vB; flat out vec4 vC; flat out vec4 vD; flat out vec4 vE;
void main(){ vec2 q = mix(iA.xy, iA.zw, aP + .5); vM = q; vP = aP + .5; vA = iA; vB = iB; vC = iC; vD = iD; vE = iE; gl_Position = vec4(q.x / ${VOLTA}. * 2. - 1., q.y / ${ALTO}. * 2. - 1., 0., 1.); }`,
`#version 300 es
precision highp float; precision highp int; precision highp sampler2D; in vec2 vM; in vec2 vP; flat in vec4 vA; flat in vec4 vB; flat in vec4 vC; flat in vec4 vD; flat in vec4 vE; out vec4 o; uniform sampler2D tTubo; uniform sampler2D tCor; uniform sampler2D tLoja;
${HU}
float ss(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
void main(){ // vB: tipo, vira, sorteio, limiar | vC: recorte na folha ou medidas do prédio | vD, vE: cores e forças
  vec3 c = vec3(0.); float lim = vB.w; int t = int(vB.x + .5);
  if (t == 0) c = vD.rgb * vD.a;
  else if (t == 1) { vec4 a = texture(tTubo, mix(vC.xy, vC.zw, vec2(vB.y < 0. ? 1. - vP.x : vP.x, vP.y))); float n = a.r + a.g; if (vE.a < .5 && n < .06) discard; c = vD.rgb * (a.r * 3.4 + a.b * .5) + vE.rgb * a.g * 3. + vec3(1., .93, 1.) * ss(.55, 1., n) * .85 + vD.rgb * .10; }
  else if (t == 2 || t == 3) { vec2 u = vec2(vB.y < 0. ? 1. - vP.x : vP.x, vP.y); vec4 b = t == 3 ? texture(tLoja, mix(vC.xy, vC.zw, u)) : texture(tCor, mix(vC.xy, vC.zw, u)); c = b.rgb * vD.a * 4. * 1.2 * mix(vec3(1.), vE.rgb * 1.6, vE.a); }
  else { // janelas do prédio: a mesma conta do desenho de perto
    float est = floor(vC.x + .5), larg = vC.y; vec2 uv = vec2(vM.x - vA.x, vM.y - vC.z); int k = int(vB.z * 8191.) + 101;
    vec2 ps = est < .5 ? vec2(2.1, 3.3) : est < 1.5 ? vec2(3.1, 3.) : est < 2.5 ? vec2(1.25, 3.6) : est < 3.5 ? vec2(1.9, 3.3) : vec2(3.4, 3.); vec4 jan = est < .5 ? vec4(.07, .93, .26, .86) : est < 1.5 ? vec4(.20, .80, .30, .84) : est < 2.5 ? vec4(.05, .95, .08, .93) : vec4(.14, .86, .28, .85); float dens = est < .5 ? .42 : est < 1.5 ? .60 : est < 2.5 ? .26 : .40;
    ps.x = larg / max(1., floor(larg / ps.x + .5)); vec2 g = uv / ps, f = fract(g); ivec2 id = ivec2(floor(g)); float h1 = hu(ivec3(id, k)), h2 = hu(ivec3(id.y, k, 7)), h3 = hu(ivec3(id.y, id.x + 77, k)), l = mix(h1, h1 * .32, step(h2, est < 1. ? .20 : .05));
    if (f.x < jan.x || f.x > jan.y || f.y < jan.z || f.y > jan.w || uv.y < 0.) discard; lim = clamp((l / (dens * max(vC.w, .05)) - .16) / .84, 0., 1.); if (lim >= 1.) discard; vec3 cj = mix(vD.rgb, vE.rgb, ss(.55, .72, h3)); cj = mix(cj, vec3(1., .72, .42), step(.93, h3) * .8); c = cj * (.20 + 1.05 * h3 * h3) * mix(.55, 1.1, f.y); }
  o = vec4(min(c * .25, vec3(1.)), lim); }`];

// peças da calçada que têm luz própria: base, largura, altura, cor, força
const LUZPECA = { ponto: [.5, 4.3, 2.2, [.82, .92, 1], 1.15], maquina: [.4, 1.0, 1.6, [.80, .90, 1], 1.7], telefone: [1.1, .9, .9, [1, .55, .22], .7], banca: [1.0, 3.8, 1.5, [1, .82, .60], .8], balizador: [.6, 2.6, 1.9, [1, .80, .50], .85] };

F.Fita = class {
  constructor(G, leve) {
    const gl = G.gl; this.G = G; this.w = leve ? 1024 : 2048; this.h = leve ? 64 : 128; this.tem = new Array(8).fill(null); const t = this.t = gl.createTexture(), nv = Math.log2(this.w) + 1; gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, nv, gl.SRGB8_ALPHA8, this.w, this.h, 2);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.f = [0, 1].map(i => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, i); gl.clearColor(0, 0, 0, .42); gl.clear(gl.COLOR_BUFFER_BIT); return f; }); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.P = G.programa('fita', ...F.sombraFita); this.max = 160; this.d = new Float32Array(this.max * 20); this.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferData(gl.ARRAY_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW);
    const quad = {vb: G.buffer(new Float32Array([-.5, -.5, .5, -.5, -.5, .5, .5, .5])), attrs: [[0, 2, gl.FLOAT, false, 8, 0]]}; this.vao = G.vao(quad, this.b, [2, 3, 4, 5, 6].map((l, i) => [l, 4, gl.FLOAT, false, i * 16]), 80);
  }
  limpa() { this.tem.fill(null); }
  // põe na fita os quarteirões que ainda não estão nela; q = Map de número -> quarteirão
  poe(n, q, tubo, cor, loja) {
    const gl = this.G.gl; let mudou = false;
    for (let k = n - 1; k <= n + 6; k++) { const v = ((k % 8) + 8) % 8, qt = q.get(k); if (!qt || this.tem[v] === k) continue; this.tem[v] = k; if (!mudou) { mudou = true; gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.viewport(0, 0, this.w, this.h); gl.enable(gl.SCISSOR_TEST); }
      const x0 = v * this.w / 8; gl.scissor(x0, 0, this.w / 8, this.h); for (let l = 0; l < 2; l++) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.f[l]); gl.clearColor(0, 0, 0, .42); gl.clear(gl.COLOR_BUFFER_BIT); const m = this.junta(qt, l ? 1 : -1, v * Q - k * Q); if (!m) continue; gl.bindBuffer(gl.ARRAY_BUFFER, this.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d, 0, m * 20); gl.useProgram(this.P.p); this.G.tex(this.P, 'tTubo', tubo); this.G.tex(this.P, 'tCor', cor); this.G.tex(this.P, 'tLoja', loja); gl.bindVertexArray(this.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, m); } }
    if (mudou) { gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
  }
  junta(q, lado, de) {
    let i = 0; const D = this.d, W = 14, poe = (s, y, w, h, tipo, vira, sem, lim, c, a, b) => { if (i >= this.max || y > ALTO || y + h < 0) return; const o = i++ * 20; D[o] = s - w / 2 + de; D[o + 1] = y; D[o + 2] = s + w / 2 + de; D[o + 3] = y + h; D[o + 4] = tipo; D[o + 5] = vira; D[o + 6] = sem; D[o + 7] = Math.min(1, Math.max(0, lim)); for (let k = 0; k < 4; k++) { D[o + 8 + k] = c[k]; D[o + 12 + k] = a[k]; D[o + 16 + k] = b[k]; } };
    for (const p of [...q.P].sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))) if (p[0] * lado > 0) { const [x, y, s, sem, w, h, pr, est, c1, c2, , vivo] = p, e = Math.min(1, W / Math.max(1, Math.abs(x) - w / 2)); poe(s, y * e, pr, h * e, 4, 1, sem, 0, [est, pr, y * e, Math.min(1, vivo * .8)], [...c1.slice(0, 3), 1], [...c2.slice(0, 3), 1]); }
    for (const k of q.K) if (k[0] === 'cuboLuz' && k[1] * lado > 0) { const f = (k[11] ? k[11] / .5 : 1) * 4.5; poe(k[3], k[2], Math.max(k[7], .3), Math.max(k[6], .22), 0, 1, 0, k[10], [0, 0, 0, 0], [...k[9].slice(0, 3), f], [0, 0, 0, 0]); } else if (LUZPECA[k[0]] && k[1] * lado > 0) { const [y, w, h, c, f] = LUZPECA[k[0]]; poe(k[3], y, w, h, 0, 1, 0, Math.min(.6, k[10] || .1), [0, 0, 0, 0], [...c, f], [0, 0, 0, 0]); } else if (k[0] === 'suzuran' && k[1] * lado > 0) poe(k[3], 3.7, 1.5, 2.1, 0, 1, 0, .02, [0, 0, 0, 0], [1, .66, .40, 1.5], [0, 0, 0, 0]);
    for (const p of [...q.S].sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]))) if (p[0] * lado > .6) { const [, yc, s, sem, w, h, , vira, uv, cl, tp, cm, lim] = p, larg = Math.abs(vira) > .5 ? w : Math.min(w, 1.1); if (tp === 1) poe(s, yc - h / 2, larg, h, p.loja ? 3 : 2, vira || 1, sem, lim, uv, [0, 0, 0, cl[0]], [...cm.slice(0, 3), cl[1]]); else poe(s, yc - h / 2, larg, h, 1, vira || 1, sem, lim, uv, [...cl.slice(0, 3), 1], [...cm.slice(0, 3), tp > .1 ? 1 : 0]); }
    return i;
  }
};
}
