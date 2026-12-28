// As matérias da cidade: asfalto, pastilha, reboco, tijolo, calçada, azulejo, metal e água.
// Cada uma é calculada uma vez na abertura, na própria placa de vídeo, e vira uma folha que se repete sem emenda.
// Vermelho e verde = relevo, azul = tom, transparência = altura ou brilho.
window.FINO = window.FINO || {};
{
const F = FINO;
F.MAT = {asfalto: 0, mancha: 1, pastilha: 2, reboco: 3, tijolo: 4, calcada: 5, azulejo: 6, metal: 7, agua: 8};
const VS = `#version 300 es
precision highp float; out vec2 v; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const FS = `#version 300 es
precision highp float; precision highp int; in vec2 v; out vec4 o; uniform int uMat; uniform float uN;
float hu(ivec3 p){ uvec3 q = uvec3(p) * uvec3(1597334673u, 3812015801u, 2798796415u); uint n = (q.x ^ q.y ^ q.z) * 1597334673u; n ^= n >> 15; n *= 2246822519u; return float(n >> 8) / 16777216.; }
ivec2 md(ivec2 a, ivec2 b){ return ((a % b) + b) % b; }
float ss(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
// ruído de valor e soma de oitavas, com período certo para emendar
float val(vec2 p, ivec2 per, int k){ ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); ivec2 a = md(i, per), b = md(i + 1, per);
  return mix(mix(hu(ivec3(a.x, a.y, k)), hu(ivec3(b.x, a.y, k)), f.x), mix(hu(ivec3(a.x, b.y, k)), hu(ivec3(b.x, b.y, k)), f.x), f.y); }
float fbm(vec2 u, ivec2 per, int n, int k){ float s = 0., a = .5, t = 0.; for (int i = 0; i < n; i++) { s += a * val(u * vec2(per), per, k + i * 7); t += a; per *= 2; a *= .55; } return s / t; }
// pedras: distância à primeira e à segunda, e o sorteio da pedra
vec4 vor(vec2 u, ivec2 per, int k, float j){ vec2 p = u * vec2(per); ivec2 c = ivec2(floor(p)); vec2 f = fract(p); float a = 9., b = 9.; ivec2 id = ivec2(0); vec2 r0 = vec2(0.);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { ivec2 q = md(c + ivec2(x, y), per); vec2 r = vec2(x, y) + .5 + (vec2(hu(ivec3(q, k)), hu(ivec3(q, k + 1))) - .5) * j - f; float d = dot(r, r); if (d < a) { b = a; a = d; id = q; r0 = r; } else if (d < b) b = d; }
  return vec4(sqrt(a), sqrt(b), hu(ivec3(id, k + 2)), hu(ivec3(id, k + 3))); }
// x = relevo, y = tom, z = altura ou brilho
vec3 mat(vec2 u){
  if (uMat == 0) { // brita presa no piche: três tamanhos de pedra, 1,6 m por folha
    vec4 a = vor(u, ivec2(58), 3, .95), b = vor(u + .013, ivec2(104), 13, .95), c = vor(u + .37, ivec2(190), 23, .9);
    float ha = (1. - ss(.16, .56, a.x)) * step(.42, a.z) * (.55 + .45 * a.w), hb = (1. - ss(.18, .54, b.x)) * step(.35, b.z) * (.40 + .35 * b.w), hc = (1. - ss(.2, .5, c.x)) * .32 * c.w;
    float h = max(ha, max(hb, hc)), tom = ha >= max(hb, hc) ? a.z : hb >= hc ? b.z : c.z; float g = fbm(u, ivec2(16), 5, 40);
    h = h * (.62 + .6 * g) + .10 * g; return vec3(h, mix(.18, .30 + .65 * tom, ss(.08, .30, h)) * (.75 + .5 * g), h); }
  if (uMat == 1) { // 16 m de rua: x = onda do piso, y = trinca, z = mancha
    vec2 w = u + (vec2(fbm(u, ivec2(9), 4, 60), fbm(u, ivec2(9), 4, 70)) - .5) * .10; float on = fbm(u, ivec2(5), 6, 80); vec4 a = vor(w, ivec2(5), 90, .9), b = vor(w, ivec2(34), 96, .85); float m = ss(.50, .66, fbm(u, ivec2(4), 3, 100));
    float longa = 1. - ss(.0, .020 + .02 * fbm(u, ivec2(40), 2, 110), (a.y - a.x)), couro = (1. - ss(.0, .10, b.y - b.x)) * m; float some = ss(.36, .52, fbm(u, ivec2(6), 3, 120));
    return vec3(on, clamp(max(longa * some, couro * .8), 0., 1.), fbm(u + .31, ivec2(7), 5, 130)); }
  if (uMat == 2) { // pastilha de 10 cm, 3,2 m por folha; algumas caíram
    vec2 p = u * 32.; ivec2 id = md(ivec2(floor(p)), ivec2(32)); vec2 f = abs(fract(p) - .5); float h1 = hu(ivec3(id, 5)), cai = step(.9992, h1); float b = max(f.x, f.y), t = 1. - ss(.41, .47, b); float g = fbm(u, ivec2(6), 5, 140);
    float h = t * (1. - cai) * (.8 + .2 * hu(ivec3(id, 6))) + .10 * fbm(u, ivec2(60), 3, 150); return vec3(h, mix(.34, .55 + .45 * hu(ivec3(id, 8)), t * (1. - cai)) * (.72 + .5 * g), t * (1. - cai) * (.55 + .45 * g)); }
  if (uMat == 3) { // reboco: desempenadeira, escorrido e trinca, 4 m por folha
    float g = fbm(u, ivec2(5), 6, 160), fi = fbm(u, ivec2(70), 3, 170), esc = fbm(vec2(u.x, u.y * .5 + .0), ivec2(38, 3), 4, 180); vec4 a = vor(u + (vec2(fi, g) - .5) * .06, ivec2(4), 190, .95); float tr = 1. - ss(.0, .014, a.y - a.x); tr *= ss(.45, .6, fbm(u, ivec2(5), 3, 200));
    float cas = ss(.70, .74, fbm(u, ivec2(9), 5, 210)); return vec3(.5 * g + .22 * fi - .5 * tr - .35 * cas, clamp(.30 + .85 * g - .55 * ss(.50, .75, esc) + .25 * cas, 0., 1.), clamp(.55 * esc + .3 * g, 0., 1.)); }
  if (uMat == 4) { // tijolo à vista, 2 m por folha
    float l = floor(u.y * 24.); vec2 p = vec2(u.x * 8. + .5 * mod(l, 2.), u.y * 24.); ivec2 id = md(ivec2(floor(p)), ivec2(8, 24)); vec2 f = abs(fract(p) - .5); float g = fbm(u, ivec2(40), 4, 220), e = min((.5 - f.x) * .25, (.5 - f.y) * .083) + (g - .5) * .006, t = ss(.004, .011, e);
    return vec3(t * (.75 + .25 * hu(ivec3(id, 9))) + .22 * g, mix(.62, .22 + .55 * hu(ivec3(id, 11)) + .2 * g, t), t * .4 + .3 * g); }
  if (uMat == 5) { // calçada de pedrinha, 2,4 m por folha; o tom claro e escuro faz o desenho
    vec4 a = vor(u, ivec2(46), 230, .62); float t = 1. - ss(.30, .52, a.x), vao = ss(.02, .14, a.y - a.x); vec2 q = u * 2.; float onda = fract(q.x + .16 * sin(q.y * 6.2832)); float d = min(abs(onda - .25), min(abs(onda + .75 - .0), abs(onda - 1.25))); float des = 1. - ss(.23, .25, abs(onda - .5));
    float g = fbm(u, ivec2(8), 4, 240); return vec3(vao * (.55 + .45 * a.z) * (.7 + .3 * t), mix(.16 + .12 * a.w, .74 + .26 * a.w, des) * (.55 + .45 * vao) * (.7 + .5 * g), vao * (.4 + .6 * a.w)); }
  if (uMat == 6) { // azulejo de túnel, 20 x 10 cm, 2 m por folha, com fuligem
    vec2 p = u * vec2(10., 20.); p.x += .5 * mod(floor(p.y), 2.); ivec2 id = md(ivec2(floor(p)), ivec2(10, 20)); vec2 f = abs(fract(p) - .5); float e = min((.5 - f.x) * .2, (.5 - f.y) * .1), t = ss(.002, .006, e), h1 = hu(ivec3(id, 31)), cai = step(2., h1), g = fbm(u, ivec2(6), 5, 250), esc = fbm(vec2(u.x, u.y * .5), ivec2(30, 2), 4, 260);
    float bi = ss(.002, .014, e); return vec3((t * .6 + bi * .4) * (1. - cai) + .06 * hu(ivec3(id, 33)) + .05 * fbm(u, ivec2(50), 2, 270), mix(.24, .62 + .38 * hu(ivec3(id, 34)), t * (1. - cai)) * (.62 + .55 * g) * (1. - .55 * ss(.5, .8, esc)), t * (1. - cai) * (1. - .6 * ss(.45, .75, esc))); }
  if (uMat == 7) { // metal pintado: casca de laranja, risco e ferrugem, 2 m por folha
    float g = fbm(u, ivec2(7), 6, 280), f = fbm(u, ivec2(90), 2, 290), ri = fbm(vec2(u.x, u.y), ivec2(4, 150), 3, 300), fe = ss(.60, .68, g * .75 + f * .25); float ris = ss(.66, .72, ri) * ss(.45, .55, fbm(u, ivec2(9), 3, 310)); return vec3(.18 * f + .10 * g + fe * (.2 + .5 * f) - .15 * ris, clamp(.45 + .6 * g - .5 * fe, 0., 1.), fe); }
  // água: ondinhas em várias direções
  float s = 0.; for (int i = 0; i < 9; i++) { float a = hu(ivec3(i, 7, 1)) * 6.2832, m = floor(3. + 10. * hu(ivec3(i, 8, 1))); vec2 k = floor(vec2(cos(a), sin(a)) * m + .5); s += sin(6.2832 * dot(u, k) + 6.2832 * hu(ivec3(i, 9, 1))) / (1.5 + length(k) * .35); }
  float g = fbm(u, ivec2(14), 5, 320); return vec3(s * .10 + g, g, fbm(u, ivec2(30), 3, 330));
}
void main(){ vec3 c = mat(v); float h = clamp(c.x * .5 + .25, 0., .9999) * 255.; o = vec4(floor(h) / 255., fract(h), c.yz); }`;

// segunda passada: o relevo vira inclinação
const NS = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; in vec2 v; out vec4 o; uniform sampler2D tA; uniform int uMat; uniform float uN;
float al(ivec2 p){ int n = int(uN); vec2 k = texelFetch(tA, ivec2((p.x + n) % n, (p.y + n) % n), 0).rg; return (k.x * 255. + k.y) / 255. * 2. - .5; }
void main(){ ivec2 p = ivec2(gl_FragCoord.xy); vec4 k = texelFetch(tA, p, 0); float hx = al(p + ivec2(1, 0)) - al(p - ivec2(1, 0)), hy = al(p + ivec2(0, 1)) - al(p - ivec2(0, 1)), e = uN / 512.;
  float f = (uMat == 0 ? 1.5 : uMat == 1 ? 9. : uMat == 2 ? 1.1 : uMat == 3 ? 2.6 : uMat == 4 ? 1.3 : uMat == 5 ? 1.5 : uMat == 6 ? 1.2 : uMat == 7 ? 3.0 : 7.) * e; vec3 n = normalize(vec3(-hx * f, -hy * f, 1.)); o = vec4(uMat == 1 ? vec2(al(p), k.b) : n.xy * .5 + .5, k.ba); }`;

// uma folha com nove camadas; se o aparelho não deixar desenhar nela, fica tudo liso em vez de quebrar
F.materiais = function (G, N) {
  const gl = G.gl, t = gl.createTexture(), K = 9, niveis = Math.log2(N) + 1; gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, niveis, gl.RGBA8, N, N, K);
  const s = (tp, q) => { const x = gl.createShader(tp); gl.shaderSource(x, q); gl.compileShader(x); return x; }, liga = q => { const p = gl.createProgram(), a = s(gl.VERTEX_SHADER, VS), b = s(gl.FRAGMENT_SHADER, q); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); p.ok = gl.getProgramParameter(p, gl.LINK_STATUS); if (!p.ok) console.error('materiais: ' + gl.getShaderInfoLog(b)); gl.deleteShader(a); gl.deleteShader(b); return p; }, p1 = liga(FS), p2 = liga(NS), ok = p1.ok && p2.ok;
  const f = gl.createFramebuffer(), f1 = gl.createFramebuffer(), vao = gl.createVertexArray(), t1 = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t1); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, N, N); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f1); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t1, 0); gl.bindVertexArray(vao); gl.viewport(0, 0, N, N); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  const usa = (p, i) => { gl.useProgram(p); gl.uniform1f(gl.getUniformLocation(p, 'uN'), N); gl.uniform1i(gl.getUniformLocation(p, 'uMat'), i); };
  for (let i = 0; i < K; i++) { if (ok) { gl.bindFramebuffer(gl.FRAMEBUFFER, f1); usa(p1, i); gl.drawArrays(gl.TRIANGLES, 0, 3); } gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, t, 0, i); if (ok) { usa(p2, i); gl.drawArrays(gl.TRIANGLES, 0, 3); } else { gl.clearColor(.5, .5, .5, .5); gl.clear(gl.COLOR_BUFFER_BIT); } }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteFramebuffer(f1); gl.deleteTexture(t1); gl.deleteVertexArray(vao); gl.deleteProgram(p1); gl.deleteProgram(p2);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.REPEAT);
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, N > 300 ? 6 : 2); return t;
};
}
