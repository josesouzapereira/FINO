// Shaders. O mundo é medido em metros: x para a direita, y para cima, d = distância à frente da câmera.
// O asfalto é um espelho de verdade: a cidade é desenhada duas vezes, a segunda de ponta-cabeça.
window.FINO = window.FINO || {};
{
const CAB = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray;
// os números do quadro. Lista simples em vez de bloco: a placa de celular guarda perto da conta, sem ir à memória a cada ponto
uniform highp vec4 Q_[20];
#define VP mat4(Q_[0], Q_[1], Q_[2], Q_[3])
#define cam Q_[4]    // x, y, s relativo à base das instâncias, tempo
#define curva Q_[5]  // curva da rua: x2, x3, y2, y3
#define tela Q_[6]   // largura, altura, 1/largura, 1/altura
#define mundo Q_[7]  // espelho (1 ou -1), luz da cidade, velocidade m/s, pulso da batida
#define jog Q_[8]    // x do carro, distância do carro à câmera, turbo, freio
#define neon Q_[9]   // neon de baixo do carro: cor, força
#define extra Q_[10] // s absoluto mod 4096, clarão, garagem, recuo da textura da rua
#define corA Q_[11]
#define corB Q_[12]
#define corC Q_[13]
#define poste Q_[14]
#define facho Q_[15] // cor do farol do jogador, detalhe (1 = quartos atrás das janelas)
#define clima Q_[16] // chuva agora, neblina (1 = normal), vento, água correndo na guia
#define onda Q_[17]  // último fino: distância de onde saiu, há quanto tempo, força, lado
#define tras Q_[18]  // farol de quem ficou para trás: x, distância, força, lampejo
#define pose Q_[19]  // velocidade do ar, raspão, detalhe máximo, tempo da batida
uniform sampler2D tFaixa;
vec4 faixa(float d, float l){ return texture(tFaixa, vec2((d + extra.w) / 576., (l + .5) / 4.)); }
float q2(float x){ return x * x; }
float ss(float a, float b, float x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
vec2 ss(vec2 a, vec2 b, vec2 x){ x = clamp((x - a) / (b - a), 0., 1.); return x * x * (3. - 2. * x); }
#define smoothstep ss
float hu(ivec3 p){ uvec3 q = uvec3(p) * uvec3(1597334673u, 3812015801u, 2798796415u); uint n = (q.x ^ q.y ^ q.z) * 1597334673u; n ^= n >> 15; n *= 2246822519u; return float(n >> 8) / 16777216.; }
float nevoa(float d){ return exp(-max(d, 0.) * .0046 * clima.y); }
// segura o pico do neon antes de suavizar as bordas: fio aceso sem serrilhado
vec3 teto(vec3 c){ return 3.2 * (1. - exp(-c / 3.2)); }
// o ar molhado entre a câmera e a coisa guarda um pouco do neon do bairro
vec3 ar(vec3 c, vec3 w, float L){ float f = nevoa(w.z), a = max(w.y - cam.y, 0.) / max(w.z, 1.); return c * f + faixa(w.z, 1.).rgb * (.62 * exp(-a * 7.) + .10) * (.30 + .70 * L) * (1. - f) * (1. - extra.z); }
`;
// a fita guarda os dois lados da rua como eles são: cada letreiro, vitrine e janela no lugar, na cor e acendendo na hora certa
const FITA = `
uniform sampler2DArray tFita;
vec3 fita(float z, float y, float lado, float lod, float L){ vec4 k = textureLod(tFita, vec3(z / 384., clamp(y, .12, 25.8) / 26., step(0., lado)), lod); float w = .03 + .085 * lod; return k.rgb * 4. * smoothstep(k.a - w, k.a + w, L) * (.62 + .58 * min(L, 1.2)); }
// farol de quem ficou para trás, batendo em x, y, d
float farolTras(vec3 w){ float dz = w.z - tras.y; if (dz < .5 || tras.z + tras.w < .01) return 0.; float dx = w.x - tras.x, l = 1.3 + dz * .17; return (exp(-q2((dx - .6) / l)) + exp(-q2((dx + .6) / l))) * exp(-dz / 42.) * smoothstep(.0, 5., dz) * (tras.z + tras.w) * smoothstep(1.4 + dz * .05, .4 + dz * .03, w.y); }
`;
const VCAB = CAB + `
// o fino solta uma rajada que corre pela rua: lanterna, toldo e guarda-chuva balançam quando ela chega
float rajada(float d, float fase){ float t = onda.y - abs(d - onda.x) / 240.; return t < 0. ? 0. : onda.z * exp(-t * 1.25) * sin(t * 7.5 + fase) * min(t * 9., 1.); }
vec4 projeta(vec3 p){
  p.y *= mundo.x; float q = p.z * p.z;
  p.x += q * (curva.x + curva.y * p.z); p.y += q * (curva.z + curva.w * p.z);
  return VP * vec4(p.x, p.y, -p.z, 1.);
}
vec3 octa(vec2 e){ vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y)); if (v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.); return normalize(v); }
`;
// neon acende e apaga conforme a luz da cidade passa do limiar, tremendo perto dele
const ACENDE = `
float acende(float L, float lim, float sem){
  float on = smoothstep(lim - .03, lim + .03, L), perto = 1. - smoothstep(.03, .09, abs(L - lim));
  float t = hu(ivec3(int(cam.w * 21.), int(sem * 997.), 5));
  return on * mix(1., step(.45, t), perto) * (.70 + .58 * min(L, 1.2));
}`;

// o que a lataria vê: fachadas passando dos lados, postes em cima, chão embaixo
const AMBIENTE = FITA + `
vec3 linhasGaragem(vec3 P, vec3 R, float cur){
  vec3 c = vec3(0.);
  if (R.y > .03) { float t = (3.05 - P.y) / R.y; vec2 h = P.xz + R.xz * t; float e0 = .030 + t * .008, e = e0 + cur * t * .9, f = e0 / e;
    for (int i = 0; i < 4; i++) { float xi = -2.55 + 1.7 * float(i); float a = (h.x - xi) / e; c += vec3(.92, .95, 1.1) * exp(-a * a) * smoothstep(3.9 + e, 3.7 - e, abs(h.y)) * 7. * f; }
    float b = (abs(h.y) - 4.3) / e; c += corA.rgb * exp(-b * b) * smoothstep(3. + e, 2.8 - e, abs(h.x)) * 8. * f; }
  float w = abs(R.x) > .02 ? (sign(R.x) * 6.2 - P.x) / R.x : 1e3; vec3 q = P + R * w; float e0 = .05 + w * .006, e = min(e0 + cur * w * .7, .8), z = abs(fract(q.z / 1.6 + .5) - .5) * 1.6 / e;
  c += corB.rgb * exp(-z * z) * step(.0, q.y) * smoothstep(3.1, 2.4, q.y) * 2.4 * (e0 / e) * step(abs(q.z), 9.);
  // caixa de luz grande de um lado: desenha o volume do carro
  float l = R.x < -.05 ? (-6. - P.x) / R.x : 1e3; vec3 k = P + R * l; c += vec3(.50, .55, .75) * .55 * smoothstep(.2, 1., k.y) * smoothstep(3.2, 2.2, k.y) * smoothstep(5.5, 3., abs(k.z));
  // faixa de luz comprida dos dois lados: risca o ombro do carro de ponta a ponta
  float m = abs(R.x) > .05 ? (sign(R.x) * 5.6 - P.x) / R.x : 1e3; vec3 b = P + R * m; float bd = .10 + cur * m * .8; c += vec3(.62, .64, .88) * 1.5 * smoothstep(1.55 - bd, 1.55 + bd, b.y) * smoothstep(2.35 + bd, 2.35 - bd, b.y) * smoothstep(7.5, 5., abs(b.z)) * min(1., .5 / bd + .3);
  if (R.z > .03) { float w2 = (9.1 - P.z) / R.z; vec3 g = P + R * w2; float e2 = .12 + cur * w2 * .6; c += fita(460. + g.x * 2.1, max(g.y * 2.6 - .4, .3), 1., 2.4, .95) * 1.5 * smoothstep(2.8 + e2, 2.8 - e2, abs(g.x)) * smoothstep(1.45 + e2, 1.45 - e2, g.y) * smoothstep(-e2, e2, g.y); }
  if (R.z < -.03) { float w2 = (-9. - P.z) / R.z; vec3 g = P + R * w2; float e2 = .10 + cur * w2 * .6; vec2 k2 = max(abs(vec2(g.x, g.y - 1.4)) - vec2(2.1, .8), 0.); c += corA.rgb * vec3(1.5, .6, 1.2) * (.9 * exp(-length(k2) * 3.) * (.45 + .55 * step(.5, fract(g.x * 1.1)))) * step(0., g.y); }
  return c + vec3(.016, .014, .024) * (R.y * .5 + .6);
}
vec3 ambienteRua(vec3 P, vec3 R, float rug, float cur, float s, float hw, float L, float tun){
  vec3 c = vec3(0.);
  float ax = abs(R.x), ry = abs(R.y), dev = 1.;
  // olhando para baixo, a lataria vê o asfalto: molhado, ele devolve a mesma fachada de ponta-cabeça, borrada pela pedra
  if (R.y < 0.) dev = mix(.16, .62, min(faixa(P.z, 0.).w, 1.)) * mix(1., .42, smoothstep(.03, .50, ry));
  if (ax > .015) {
    float lado = sign(R.x), W = hw + mix(4.2, 1.4, tun), t = (lado * W - P.x) / R.x; float y0 = P.y + R.y * t, y = abs(y0), z = s + P.z + R.z * t, ch = smoothstep(.5, -.5, y0);
    vec3 n = fita(z, y, lado, clamp(rug * 5. + log2(1. + t * .03 + cur * t * 5.) + ch * 1.4, 0., 6.5), L) * smoothstep(-.4, .6, y) * smoothstep(26., 19., y) * mix(1., dev, ch);
    // no túnel as paredes têm duas linhas de luz
    if (tun > .01) { float l1 = exp(-q2(abs(y - 1.05) / (.10 + t * .012))), l2 = exp(-q2(abs(y - 4.1) / (.16 + t * .015))) * step(.35, fract(z / 8.)); vec3 pt = poste.rgb * .075 + corA.rgb * .42 * exp(-abs(fract(z / 8. + .5) - .5) * 9.); n = mix(n, (corA.rgb * (l1 * 2.4 + l2 * 7.) + pt * step(y, 5.7)) * (.10 + .95 * L) * mix(1., dev, ch), tun); }
    c += n * exp(-t * .012);
  }
  if (ry > .04) { // postes: uma mancha a cada 28 m
    float t = (mix(7.6, 5.2, tun) - P.y * sign(R.y)) / ry; vec2 h = P.xz + R.xz * t; float pas = mix(28., 8., tun);
    float z = (fract((h.y + s) / pas + .5) - .5) * pas, x = abs(h.x) - mix(hw - .4, 1.7, tun); float r0 = .5 + rug * 3. + t * .02, r = r0 + min(cur * t * .8, 4.);
    c += poste.rgb * poste.a * exp(-(x * x + z * z * .35) / (r * r)) * 2.6 * (r0 / r) * (.5 / (.5 + rug * 3.)) * (.25 + .75 * L) * (R.y < 0. ? dev : 1.);
  }
  c += (corA.rgb * .05 + corB.rgb * .02) * smoothstep(.35, -.2, ry) * (.2 + L); if (R.y < 0.) c += (corA.rgb * .040 + corB.rgb * .026) * smoothstep(0., .3, ry) * (.15 + L);
  if (R.z < -.05 && tras.z + tras.w > .01) { vec3 d = vec3(tras.x - P.x, .68 - P.y, tras.y - P.z); float dl = length(d), a = .0016 + rug * .02 + cur * .02; vec3 k = d / dl - R; float o_ = .60 / dl; c += facho.rgb * (exp(-(q2(k.x - o_) + k.y * k.y) / a) + exp(-(q2(k.x + o_) + k.y * k.y) / a)) * (.0016 / a) * (tras.z + tras.w) * 14.; }
  c += vec3(.7, .8, 1.) * extra.y * (.3 + .7 * max(R.y, 0.));
  return c;
}`;

const S = FINO.sombra = {};
// contas sob medida: a versão da rua não carrega a oficina e a da oficina não carrega a rua. Menos conta junta, menos memória por ponto
const semTrecho = (t, a) => { const i = t.indexOf(`/*${a}*/`), f = `/*FIM ${a}*/`; return i < 0 ? t : t.slice(0, i) + t.slice(t.indexOf(f) + f.length); };
const noLugar = (t, ofi) => semTrecho(t, ofi ? 'RUA' : 'OFICINA').replace(/extra\.z > \.5/g, ofi ? 'true' : 'false').replace(/extra\.z < \.5/g, ofi ? 'false' : 'true').replace(/extra\.z/g, ofi ? '1.' : '0.');
const osDois = nome => { const [v, f] = S[nome]; S[nome] = [v, noLugar(f, 0)]; S[nome + 'G'] = [v, noLugar(f, 1)]; };

// ------------------------------------------------------------------ céu e a cidade lá no fundo
S.ceu = [CAB + `out vec2 v; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = p; gl_Position = vec4(p * 2. - 1., .99999, 1.); }`,
CAB + `in vec2 v; out vec4 o; uniform sampler2D tRuido; uniform vec4 uHor; // x do ponto de fuga, y do horizonte (em tela), rumo, abertura
uniform vec3 uNev;
vec3 torre(vec2 a, float esc, float alt, int k){
  float x = a.x * esc; int id = int(floor(x)); float f = fract(x), h = hu(ivec3(id, k, 3));
  float topo = alt * (.25 + .95 * h * h); vec3 c = vec3(0.); if (a.y > topo || a.y < 0. || f > .5 + .5 * hu(ivec3(id, k, 9))) return c;
  vec2 g = vec2(f * (6. + 8. * hu(ivec3(id, k, 1))), a.y * 330.); ivec2 j = ivec2(floor(g)); vec2 q = fract(g);
  float r = hu(ivec3(j.x + id * 31, j.y, k)), L = mundo.y;
  float on = step(r, .10 + .34 * L * hu(ivec3(id, 5, k))) * step(.2, q.x) * step(.3, q.y);
  vec3 cor = mix(corC.rgb * .7 + .12, mix(corA.rgb, corB.rgb, hu(ivec3(j.y, id, 2))), step(.62, hu(ivec3(j.x, j.y + id, 4))));
  c = cor * on * (.12 + .5 * r);
  // uma linha fina de neon na quina de algumas torres
  float quina = step(.8, hu(ivec3(id, k, 11))) * smoothstep(.035, .0, abs(f - .06)); c += mix(corA.rgb, corC.rgb, h) * quina * (.12 + .9 * L);
  return c;
}
float nuvem(vec2 q, float t){ vec2 w = vec2(t * .0021, 0.); return texture(tRuido, q * .031 + w).r * .52 + texture(tRuido, q * .083 - w * 1.7).g * .32 + texture(tRuido, q * .21 + w * 2.6).r * .16; }
void main(){
  vec2 a = vec2((v.x - uHor.x) * uHor.w * tela.x * tela.w + uHor.z, v.y - uHor.y);
  a.y *= mundo.x; float ne = clima.y; // neblina junta mais brilho perto do chão
  vec3 c = (uNev * (.62 * exp(-max(a.y, 0.) * 7. / ne) + .10) * (.7 + .3 * ne) + corA.rgb * .006) * (.30 + .70 * mundo.y);
  if (a.y > .01) {
    vec2 q = vec2(a.x * .9, 1.) / (a.y + .10); float n = nuvem(q, cam.w), n2 = nuvem(q + vec2(.9, .7), cam.w), corpo = smoothstep(.36, .72, n) * smoothstep(.01, .08, a.y) * exp(-a.y * 1.1), rel = clamp((n - n2) * 5. + .5, 0., 1.);
    // a lua só aparece quando a chuva dá trégua
    float lim = 1. - smoothstep(.10, .45, clima.x); if (lim > .01 && mundo.x > 0.) { vec2 m = vec2(mod(a.x + 1.1, 3.4) - 1.1 - .46, a.y - .36); float r = length(m), disco = 1. - smoothstep(.0262, .0280, r), cr = texture(tRuido, m * 3.1 + .4).r; float tapa = 1. - smoothstep(.40, .66, n); c += lim * (vec3(.95, .93, .86) * disco * (.55 + .75 * cr) * 1.5 * tapa + vec3(.42, .50, .66) * (.10 * exp(-r * 9.) + .30 * exp(-r * 34.)) * (.35 + corpo)); }
    c += (uNev * 2.9 + corA.rgb * .060 + corB.rgb * .028) * corpo * (.35 + 1.1 * rel) * (.16 + .84 * mundo.y) + corC.rgb * .020 * corpo * (1. - rel) * mundo.y + vec3(.55, .65, 1.) * extra.y * corpo * (.3 + .6 * rel);
    // raio: um fio que se quebra, só no clarão mais forte
    if (extra.y > .10 && mundo.x > 0.) { float xb = mod(floor(cam.w * .23) * 1.37, 1.4) - .7 + uHor.z, dy = .62 - a.y; float w = xb + (texture(tRuido, vec2(a.y * .9, floor(cam.w * .23) * .17)).r - .5) * .34 + (texture(tRuido, vec2(a.y * 3.7, .3)).g - .5) * .06, dd = abs(a.x - w); c += vec3(.75, .82, 1.) * extra.y * step(.02, a.y) * (exp(-dd * 900.) * 7. + exp(-dd * 60.) * .5) * smoothstep(-.02, .1, dy); }
  }
  if (a.y > -.02 && a.y < .5 && extra.z < .5) { a.y = max(a.y, 0.); vec3 t = torre(a, 9., .30, 1); if (t == vec3(0.)) t = torre(a + 3.7, 15., .17, 2) * .7; c += t * poste.w; }
  c += vec3(.55, .65, 1.) * extra.y * (.10 + .5 * exp(-abs(a.y - .1) * 6.));
  o = vec4(c, 1.);
}`];

// ------------------------------------------------------------------ prédios
// de perto cada janela é um quarto de verdade: o raio do olho entra, bate no fundo, no teto, na estante
S.predio = [VCAB + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN;
layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=4) in vec4 iC; layout(location=5) in vec4 iD; layout(location=6) in vec4 iE; invariant gl_Position;
out vec4 vU; out vec4 vS; out vec3 c1; out vec3 c2; out vec3 c3; out vec3 vK; out vec2 vW; // ponto da parede, largura, altura | sorteio, estilo e lado, luz, distância
void main(){
  vec3 p = aP * iB.xyz; float d = iA.z + p.z - cam.z; vec3 w = vec3(iA.x + p.x, iA.y + p.y, d); if (mundo.x < 0.) w.y = max(w.y, 0.); vec4 f = faixa(d, 0.); bool lado = abs(aN.x) > .5; float larg = lado ? iB.z : iB.x;
  vU = vec4((lado ? p.z : p.x) + larg * .5, p.y, larg, iB.y); vS = vec4(iA.w, floor(iB.w + .5) + (abs(aN.y) > .5 ? 20. : lado ? 10. : 0.), f.x, d); c1 = iC.rgb; c2 = iD.rgb; c3 = iE.rgb; vK = vec3(iC.a, f.y, faixa(d, 2.).y); vW = w.xy;
  gl_Position = projeta(w);
}`, CAB + FITA + `
in vec4 vU; in vec4 vS; in vec3 c1; in vec3 c2; in vec3 c3; in vec3 vK; in vec2 vW; out vec4 o; uniform sampler2D tLoja; uniform sampler2DArray tMat; uniform vec4 uSala; // onde ficam as salas na folha
vec3 quarto(vec2 f, vec2 ps, vec3 r, vec3 luz, float a, float b, int k, float L, float d){
  vec3 S = vec3(ps, 3.4 + 1.8 * a), p = vec3(f * ps, 0.), tt = (vec3(step(0., r.x), step(0., r.y), 1.) * S - p) * vec3(r.x < 0. ? -1. : 1., r.y < 0. ? -1. : 1., 1.) / max(abs(r), vec3(.0002)); float t = min(tt.x, min(tt.y, tt.z)); bool fz = tt.z <= tt.x && tt.z <= tt.y, fy = !fz && tt.y <= tt.x;
  float gente = 0., tp = 1.5 / max(r.z, .05); if (tp < t && fract(a * 5.3 + b) > mix(.94, .46, min(L, 1.))) { vec2 g = p.xy + r.xy * tp; float x = g.x - S.x * (.28 + .44 * a) - .10 * sin(cam.w * (.5 + a) + a * 40.); gente = max(step(abs(x), .23 - .07 * smoothstep(1.1, 1.42, g.y)) * step(g.y, 1.42), step(length(vec2(x, g.y - 1.60)), .12)); }
  vec3 q = p + r * t; vec2 lp = vec2(S.x * (.3 + .4 * b), S.z * .42); float dl = q2(q.x - lp.x) + q2(q.y - S.y + .15) + q2(q.z - lp.y); vec3 c;
  if (!fy) { // fundo e parede do lado: a sala pintada continua na lateral, que é o que se vê de raspão
    vec2 w = clamp(fz ? q.xy / S.xy : vec2(r.x > 0. ? 1. - q.z / S.z : q.z / S.z, q.y / S.y), vec2(.012), vec2(.988)); c = textureLod(tLoja, uSala.xy + (vec2(float((k & 1023) % 16), 0.) + w) * uSala.zw, clamp(log2(d * .10), 0., 4.)).rgb * (fz ? 1.25 : 1.05) * mix(luz, vec3(dot(luz, vec3(.34))), .45) * 2.0 / (.35 + dl * .75); }
  else { vec2 g = abs(fract(q.xz / .6) - .5); c = luz * (r.y > 0. ? vec3(.40) * (1. - .45 * step(.465, max(g.x, g.y))) : vec3(.26, .17, .11)) * 2.0 / (.35 + dl * .75);
    if (r.y > 0.) { vec2 e = abs(q.xz - lp), e2 = abs(q.xz - lp - vec2(0., 1.25)); c += luz * 5. * (step(e.x, .55) * step(e.y, .09) + step(e2.x, .55) * step(e2.y, .09)); } }
  return c * (1. - .94 * gente);
}
void main(){
  float est = floor(vS.y + .5), L = vS.z, d = vS.w; vec3 c = vec3(0.);
  if (est < 15.) {
    bool lado = est > 5.; if (lado) est -= 10.; vec2 uv = vU.xy;
    vec2 ps = est < .5 ? vec2(2.1, 3.3) : est < 1.5 ? vec2(3.1, 3.) : est < 2.5 ? vec2(1.25, 3.6) : est < 3.5 ? vec2(1.9, 3.3) : vec2(3.4, 3.);
    vec3 jan = est < .5 ? vec3(.07, .26, .86) : est < 1.5 ? vec3(.20, .30, .84) : est < 2.5 ? vec3(.05, .08, .93) : vec3(.14, .28, .85);
    ps.x = vU.z / max(1., floor(vU.z / ps.x + .5));
    vec4 kp = vec4(.5, .5, .62, .5); float esc = .6, hm = fract(vS.x * 31.), hc = fract(vS.x * 57.3), m = est > 3.5 ? 3. : hm < .42 ? 2. : hm < .86 ? 3. : 4., lod; vec2 fw;
    { vec2 gx = dFdx(uv), gy = dFdy(uv); fw = (abs(gx) + abs(gy)) / ps; if (max(fw.x, fw.y) > 40.) fw = vec2(1.); lod = smoothstep(.42, 1.15, max(fw.x, fw.y));
      if (mundo.x > 0. && lod < .985 && pose.z > .5) { float es = m < 2.5 ? 3.2 : m < 3.5 ? 4. : 2.; kp = textureGrad(tMat, vec3(uv / es + hc, m), gx / es, gy / es); vec2 e2 = vec2(.13, .043); esc = textureGrad(tMat, vec3(uv * e2 + vec2(vS.x, 0.), 3.), gx * e2, gy * e2).b; } }
    vec2 g = uv / ps, f = fract(g);
    vec2 mb = smoothstep(vec2(jan.x - fw.x * .6 - .006), vec2(jan.x + fw.x * .6 + .006), vec2(f.x, 1. - f.x)); float mx = mb.x * mb.y, mask = mx * smoothstep(jan.y - fw.y * .6 - .006, jan.y + fw.y * .6 + .006, f.y) * (1. - smoothstep(jan.z - fw.y * .6 - .006, jan.z + fw.y * .6 + .006, f.y)), vidrada = mask * (1. - lod);
    // parede: pastilha, reboco ou tijolo de verdade; a luz de cada letreiro escorre pelo relevo dela
    if (vidrada < .97) { float y = max(uv.y, 0.), z = d + extra.x, sd = vW.x > 0. ? 1. : -1.; vec2 rel = (kp.rg * 2. - 1.) * (1. - lod);
      vec3 al = m > 3.5 ? mix(vec3(.46, .20, .13), vec3(.38, .25, .19), hc) : m < 2.5 ? (hc < .3 ? vec3(.52, .54, .54) : hc < .5 ? vec3(.30, .42, .44) : hc < .7 ? vec3(.50, .40, .30) : hc < .85 ? vec3(.22, .28, .42) : vec3(.44, .26, .24)) : (hc < .35 ? vec3(.44, .42, .40) : hc < .6 ? vec3(.48, .40, .28) : hc < .8 ? vec3(.30, .36, .38) : vec3(.46, .30, .26));
      float peit = smoothstep(jan.y + .01, jan.y - .20, f.y) * mx * smoothstep(jan.y - .30, jan.y - .04, f.y); al *= kp.b * 1.25 * (.42 + .85 * esc) * (1. - .45 * peit * (1. - lod));
      vec2 q0 = smoothstep(jan.xy - .035 - fw * .5, jan.xy - .035 + fw * .5 + .004, f), q1 = 1. - smoothstep(vec2(1. - jan.x, jan.z) + .035 - fw * .5, vec2(1. - jan.x, jan.z) + .035 + fw * .5 + .004, f); al = mix(al, vec3(.40, .41, .44), q0.x * q0.y * q1.x * q1.y * (1. - mask) * (1. - lod) * step(est, 3.5) * .8);
      float laje = (1. - smoothstep(.02, .05 + fw.y, abs(f.y - .06))) * (1. - lod), pas = max(vK.z, 8.), dz = (fract(z / pas + .5) - .5) * pas; vec3 lp = poste.rgb * poste.a * (exp(-dz * dz * .035) * exp(-q2(max(y - 5.5, 0.) / 5.)) * (lado ? .26 : .10) * clamp(1. + rel.y * 1.5 + rel.x * sign(dz) * .8, .2, 2.4));
      vec3 ne = lado ? fita(z + rel.x * 1.1, vW.y + rel.y * 1.1, sd, 3.3, L) * .34 + (d < 70. ? fita(z, vW.y * .8 + 1., -sd, 5.2, L) * .10 : vec3(0.)) : fita(z - 1.6 + rel.x, vW.y + rel.y, sd, 4.3, L) * .22; ne *= 1. + .9 * (rel.x * .5 + rel.y);
      c = al * (lp * (.15 + .85 * min(L * 1.4, 1.)) + ne + (c3 * .05 * exp(-y / 6.) + (corA.rgb + corB.rgb) * .010) * (.05 + L)) * (1. + 1.0 * laje);
      // pé da parede molhado: devolve o poste e a vitrine
      c += (lp * .5 + ne) * .10 * smoothstep(3.2, .0, y) * kp.a * (1. - lod); c *= 1. - vidrada * .92; }
    c += vec3(.5, .6, 1.) * extra.y * .10 * (lado ? .5 : 1.) * (.6 + .4 * step(.12, f.y));
    if (est > 1.5 && est < 2.5) { float q = min(uv.x, vU.z - uv.x); float w = .10 + d * .0007; c += c3 * exp(-q * q / (w * w)) * 2.4 * smoothstep(.05, .5, L) * step(.45, fract(vS.x * 7.3)); }
    int k = int(vS.x * 8191.) + (lado ? 101 : 0); bool livre = est < 3.5 || lado; // empena: parede sem janela virada para quem vem
    if (est > 2.5 && est < 3.5) { // coluna de anúncios acesos na quina
      float u = (uv.x - (lado ? .5 : vU.z - 3.4)) / 2.7;
      if (u > 0. && u < 1. && uv.y > 5. && uv.y < vU.w * .86) { livre = false; vec2 q = vec2(u, uv.y / 2.5); ivec2 pj = ivec2(0, int(floor(q.y))); float hp = hu(ivec3(pj.y, k, 21)), hq = hu(ivec3(pj.y, k, 22));
        float fy = fract(q.y), mm = step(.06, fy) * step(fy, .94) * smoothstep(0., .04, u) * smoothstep(1., .96, u);
        float ti = hp < .4 ? step(.5, fract(u * 3. + fy * 2.)) : hp < .7 ? step(abs(length(vec2((u - .5) * 1.1, fy - .5)) - .28), .09) : step(.42, hu(ivec3(int(u * 5.), int(q.y * 7.), k))); float fino = 1. - smoothstep(.25, 1., fw.y * ps.y * 2.6);
        c += (hp < .3 ? c3 : hp < .55 ? c2 : hp < .8 ? vec3(.85, .8, 1.) : c1) * (mm * mix(.55, .20 + .95 * ti, fino) * 1.5 * smoothstep(hq * .8 - .05, hq * .8 + .05, L + .25 * smoothstep(.12, .4, L) - .06)); }
    }
    if (livre) { float dens = (est < .5 ? .42 : est < 1.5 ? .60 : est < 2.5 ? .26 : .40) * (mix(.16, 1., clamp(L, 0., 1.2)) * vK.x);
      if (lod > 0.) c += mix(c1, c2, .35) * (.42 * (1. - 2. * jan.x) * (jan.z - jan.y) * dens * lod * 1.05);
      if (vidrada > 0.) { ivec2 id = ivec2(floor(g)); float h1 = hu(ivec3(id, k)), h3 = hu(ivec3(id.y, id.x + 77, k)), h2 = hu(ivec3(id.y, k, 7)), lim = mix(h1, h1 * .32, step(h2, est < 1. ? .20 : .05)), on = smoothstep(lim - .015, lim + .015, dens), perto = (1. - smoothstep(.016, .075, max(fw.x, fw.y))) * mundo.x * facho.w; bool dentro = perto > .01 && mask > .004;
        vec3 v = vec3(0.); if (dentro) { v = normalize(vec3(vW - cam.xy, d));
          // vidro reflete o neon do outro lado da rua
          if (lado) { float F = .06 + .94 * pow(1. - abs(v.x), 4.); if (abs(v.x) > .03) { float W = (vK.y + 4.4) * 2. / abs(v.x), y2 = vW.y + v.y * W; c += fita(d + extra.x + v.z * W, y2, -v.x, 1.5, L) * (step(0., y2) * smoothstep(26., 14., y2) * F * mask * perto * 1.5); } } }
        if (on > 0.) {
          vec3 cj = mix(c1, c2, smoothstep(.55, .72, h3)); cj = mix(cj, vec3(1., .72, .42), step(.93, h3) * .8); if (L < .30) cj = mix(vec3(1., .34, .07) * (.35 + .25 * hu(ivec3(int(cam.w * 6.), id.x * 7 + id.y, k))), cj, smoothstep(.10, .30, L));
          float forca = .20 + 1.05 * h3 * h3; if (est > .5 && est < 1.5 && h1 * .5 + h3 * .5 >= .90) { cj = vec3(.30, .5, 1.); forca *= .55 + .6 * hu(ivec3(int(cam.w * 7.), id)); }
          vec3 janela = cj * (forca * mix(.55, 1.1, f.y));
          if (dentro && on > .004) { vec2 w = (f - jan.xy) / vec2(1. - 2. * jan.x, jan.z - jan.y); vec3 q = quarto(f, ps, lado ? vec3(v.z, v.y, abs(v.x)) : v, cj, h1, h2, k + id.x * 13 + id.y * 57, L, d) * (.42 + forca * .90);
            // cortina, persiana e caixilho
            float t1 = fract(h1 * 7.), cor_ = step(.72, t1) * (step(w.x, .22 * h2 + .05) + step(1. - .20 * h3 - .04, w.x)), per = step(t1, .10) * step(.45 + .4 * h3, w.y); q = mix(q, cj * (.34 + .16 * sin(w.x * 95.)) * forca, clamp(cor_, 0., 1.)); q = mix(q, cj * .42 * forca * (.35 + .65 * step(.35, fract(w.y * 17.))), per);
            float fo = est < 1.5 ? 2. : 1., cx = min(fract(w.x * fo), 1. - fract(w.x * fo)) / fo * (1. - 2. * jan.x) * ps.x; q *= smoothstep(.015, .035, cx) * smoothstep(.015, .035, min(w.y, 1. - w.y) * (jan.z - jan.y) * ps.y);
            janela = mix(janela, q, perto); }
          c += janela * (on * vidrada * 1.05); } }
    }
  }
  o = vec4(teto(ar(c, vec3(vW, d), L)), 1.);
}`];

// só o volume dos prédios, sem cor: passa antes, e a conta da parede e das salas fica para o que aparece mesmo
S.vulto = [VCAB + `
layout(location=0) in vec3 aP; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; invariant gl_Position;
void main(){ vec3 p = aP * iB.xyz; float d = iA.z + p.z - cam.z; vec3 w = vec3(iA.x + p.x, iA.y + p.y, d); if (mundo.x < 0.) w.y = max(w.y, 0.); gl_Position = projeta(w); }`,
`#version 300 es
precision mediump float; out vec4 o; void main(){ o = vec4(0.); }`];

// ------------------------------------------------------------------ letreiros, vitrines e placas
S.painel = [VCAB + `
layout(location=0) in vec2 aP;
layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=4) in vec4 iC; layout(location=5) in vec4 iD; layout(location=6) in vec4 iE;
out vec2 vU; out vec4 vA; out vec4 vB; out vec4 vS; out vec4 vP; out vec4 vT; out vec4 vW;
void main(){
  vec2 q = vec2(aP.x * iB.x, aP.y * iB.y); float d = iA.z + q.x * iB.w - cam.z; vec3 w = vec3(iA.x + q.x * iB.z, iA.y + q.y, d);
  vU = mix(iC.xy, iC.zw, vec2(aP.x + .5, aP.y + .5)); vA = iD; vB = iE; vS = vec4(iA.w, faixa(d, 0.).x, d, faixa(d, 0.).y); vP = vec4(q, iB.xy); vT = iC; vW = vec4(w, iB.w);
  gl_Position = projeta(w);
}`, CAB + FITA + ACENDE + `
in vec2 vU; in vec4 vA; in vec4 vB; in vec4 vS; in vec4 vP; in vec4 vT; in vec4 vW; out vec4 o; uniform sampler2D tTubo; uniform sampler2D tCor; uniform sampler2D tLoja; uniform sampler2DArray tMat;
void main(){
  float L = vS.y, fog = nevoa(vS.z), on = acende(L, vB.a, vS.x), pul = 1. + .22 * mundo.w * L; vec3 c; float op;
  if (vA.a < .5) { // tubo de neon: vermelho = letra, verde = moldura, azul = halo; a chapa de trás sai da medida
    vec4 a = texture(tTubo, vU); float nuc = a.r + a.g;
    c = vA.rgb * (a.r * 3.4 + a.b * .30) + vB.rgb * (a.g * 3.0) + vec3(1., .93, 1.) * smoothstep(.55, 1., nuc) * .85;
    c = c * on * pul + vec3(.030, .026, .038) * nuc * (.4 + L);
    float m = .07 * min(vP.z, vP.w); vec2 e = vP.zw * .5 - m; op = vA.a < .1 ? 0. : abs(vP.z - vP.w) < .05 ? .94 * (1. - smoothstep(e.x - .02, e.x + .02, length(vP.xy))) : .94 * step(abs(vP.x), e.x) * step(abs(vP.y), e.y);
    float so = op * smoothstep(.0, .5, a.b) * .10; c += vA.rgb * so * on;
  } else { // caixa de luz e vitrine em cor cheia
    float forca = vA.r * 4.; vec4 b; vec2 f = vP.xy / vP.zw + .5; float brilho = 1.; vec3 soma = vec3(0.);
    if (vA.b > .9 && f.y < .82 && facho.w * mundo.x > .5) { // loja: o raio do olho entra pelo vidro e bate no fundo, na lateral, no teto ou no piso
      vec3 v = normalize(vW.xyz - vec3(cam.xy, 0.)), r = vec3(v.z * vW.w, v.y, max(-v.x * vW.w, .02)); float topo = .82 * vP.w, P = 2.7; vec2 p = vec2(f.x * vP.z, f.y * vP.w);
      vec3 q0 = vec3(r.x < 0. ? -1. : 1., r.y < 0. ? -1. : 1., 1.), ir = q0 / max(abs(r), vec3(.0003)); vec3 tt = (vec3(step(0., r.x) * vP.z, step(0., r.y) * topo, P) - vec3(p, 0.)) * ir; tt.xy = abs(tt.xy); float t = min(tt.x, min(tt.y, tt.z)); vec3 h = vec3(p, 0.) + r * t;
      vec2 g = clamp(vec2(h.x / vP.z, h.y / vP.w), vec2(.012), vec2(.988, .805)), dg = vec2(1.) / vP.zw * t * .0016; vec2 e = vT.zw - vT.xy; vec2 lod = vec2(e.x * dg.x, e.y * dg.y);
      if (t >= tt.z) b = textureGrad(tLoja, vT.xy + g * e, vec2(lod.x, 0.), vec2(0., lod.y));
      else if (t >= tt.y) { vec3 pf = textureLod(tLoja, vT.xy + vec2(g.x, r.y > 0. ? .72 : .10) * e, 5.).rgb; if (r.y > 0.) { vec2 fo = abs(fract(h.xz / .62) - .5); float lamp = step(abs(fract(h.x / 1.9) - .5), .30) * step(abs(h.z - 1.2), .10); b = vec4(pf * .30 * (1. - .4 * step(.465, max(fo.x, fo.y))) + lamp * vec3(2.6), 1.); } else { vec2 az = abs(fract(h.xz / .45) - .5); float ju = step(.47, max(az.x, az.y)), xa = mod(floor(h.x / .45) + floor(h.z / .45), 2.); vec3 rf = textureLod(tLoja, vT.xy + vec2(g.x, clamp(.12 + h.z * .16, .1, .7)) * e, 2.).rgb; b = vec4(pf * (.26 - .1 * ju - .08 * xa) + rf * .38, 1.); } }
      else { float pr = step(.10, fract(h.y / .42)); vec3 pf = textureLod(tLoja, vT.xy + vec2(.06 + .3 * h.z / P, g.y) * e, 2.).rgb; b = vec4(pf * (.25 + .30 * pr), 1.); }
      // o que está no meio da loja: balcão, gente, gôndola; a vista passa por trás
      { float tf = .92 / r.z; vec3 hf = vec3(p, 0.) + r * tf; if (tf < t && hf.x > .02 && hf.x < vP.z - .02 && hf.y > .0 && hf.y < topo) { vec2 gf = hf.xy / vP.zw, lf = e / vP.zw * tf * .0016; vec4 fr = textureGrad(tLoja, vT.xy + vec2(.15625, 0.) + gf * e, vec2(lf.x, 0.), vec2(0., lf.y)); b.rgb = mix(b.rgb, fr.rgb * 1.1, fr.a); t = mix(t, tf, step(.5, fr.a)); } }
      brilho = 1. / (1. + t * .10);
      // caixilho, adesivo de horário e o que o vidro reflete da rua
      float cx = abs(fract(f.x * 4. + .5) - .5) / 4. * vP.z; float caix = smoothstep(.030, .045, cx) * smoothstep(.02, .04, min(f.x, 1. - f.x) * vP.z) * smoothstep(.02, .05, p.y); brilho *= caix;
      vec3 R = reflect(v, vec3(vW.w, 0., 0.)); float F = .05 + .95 * pow(1. - min(abs(v.x), 1.), 4.); float W = (vS.w + 4.4) * 2. / max(abs(R.x), .03), y2 = vW.y + R.y * W; soma = fita(vW.z + extra.x + R.z * W, y2, R.x, 1.2, L) * step(0., y2) * smoothstep(26., 14., y2) * F * .85 + vec3(.30, .31, .34) * (1. - caix) * (fita(vW.z + extra.x, 2., vW.x, 5., L) * .10 + poste.rgb * .02 * L);
      c = b.rgb * forca * brilho * mix(.035, 1., on) * pul * 1.25; op = 1.;
    } else { b = vA.b > .5 ? texture(tLoja, vU) : texture(tCor, vU); c = b.rgb * forca * mix(.035, 1., on) * pul; op = b.a; c *= op; if (vA.b > .2 && vA.b < .3) { vec2 m = vec2(vP.x / 2., vP.y / 2.); vec4 k = texture(tMat, vec3(m, 7.)); vec3 lz = fita(vW.z + extra.x, vW.y, vW.x, 3.6, L) * .30 + poste.rgb * .10 * L; c = b.rgb * (forca * .25 * mix(.035, 1., on) + lz * (1.6 + 1.2 * sin(vP.y * 88.) * .5 + (k.r - .5) * 1.4)) * (.55 + .6 * k.b) + vec3(.18, .07, .03) * k.a * lz * .8; } }
    c *= mix(vec3(1.), vB.rgb * 1.6, vA.g); c += soma;
  }
  o = vec4(teto(c * fog), op);
}`];

// ------------------------------------------------------------------ peças de rua (postes, grades, toriis, túnel)
S.peca = [VCAB + FITA + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
layout(location=3) in vec4 iA; layout(location=4) in vec4 iB; layout(location=5) in vec4 iC; uniform vec4 uPec; // matéria, metros por folha, quanto balança, molhado
out vec3 vLe; out vec3 vLd; out vec3 vN; out vec4 vC; out vec4 vS; out vec3 vW; out vec3 vK; out vec3 vL;
void main(){
  vec3 p = aP * iB.xyz; vL = p; float c = cos(iA.w), s = sin(iA.w); p.xz = vec2(p.x * c + p.z * s, -p.x * s + p.z * c);
  vec3 n = aN / max(iB.xyz, vec3(.001)); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c);
  if (uPec.z > .001) { float r = rajada(iA.z - cam.z, iA.x * .4 + aP.x * .9) + clima.z * .10 * sin(cam.w * 1.6 + iA.z * .3 + aP.x * 2.), solto = aC.a > .004 ? 1. : .22; p.z += r * uPec.z * solto; p.x += r * (aC.a > .004 ? 1.15 : .35) * uPec.z * solto; p.y += abs(r) * uPec.z * .22 * solto; }
  float d = iA.z + p.z - cam.z; vW = vec3(iA.x + p.x, iA.y + p.y, d); if (mundo.x < 0.) vW.y = max(vW.y, 0.);
  vN = n; vC = aC; vK = iC.rgb; vS = vec4(iB.w, faixa(d, 0.).x, d, iC.a); vLe = vLd = vec3(0.); if (aC.a < .004 && extra.z < .5) { vLe = fita(d + extra.x, vW.y + 1., -1., 4., vS.y); vLd = fita(d + extra.x, vW.y + 1., 1., 4., vS.y); }
  gl_Position = projeta(vW);
}`, CAB + FITA + ACENDE + `
in vec3 vN; in vec4 vC; in vec4 vS; in vec3 vW; in vec3 vK; in vec3 vL; in vec3 vLe; in vec3 vLd; out vec4 o; uniform vec4 uPec; uniform sampler2DArray tMat; uniform sampler2D tLoja; uniform vec4 uFerra; uniform vec4 uPoster;
void main(){
  float L = vS.y, d = vS.z; vec3 n = normalize(vN), c;
  if (vC.a > .004) { float on = acende(L, vS.w, vS.x); c = vC.rgb * vK * vC.a * 9. * (on * (1. + .18 * mundo.w * L) + .010); if (vC.a < .55 && vC.a > .45) { float z = vW.z + extra.x, a = hu(ivec3(int(floor(z / 1.2)), int(vS.x * 99.), 7)), em_ = abs(fract(z / 1.2) - .5) * 1.2; c *= mix(1., (.62 + .5 * a) * mix(.25, 1., smoothstep(.0, .05, .6 - em_)), 1. - smoothstep(30., 90., d)); } c += vec3(1.) * vC.a * smoothstep(.55, 1., vC.a) * on * .9; vec3 v = normalize(vW - vec3(cam.xy, 0.)); c *= mix(1., .35 + .75 * clamp(-dot(v, n), 0., 1.), step(vC.a, .4)); if (vC.a < .05) { // acrílico e vidro iluminados por dentro: mais claro embaixo, com a rua refletida em cima
      if (dot(v, n) > 0.) n = -n; float hw = faixa(d, 0.).y, z = vW.z + extra.x; vec3 r = reflect(v, n); float f = pow(1. - clamp(-dot(v, n), 0., 1.), 4.), W = (sign(r.x) * (hw + 4.2) - vW.x) / (abs(r.x) < .05 ? .05 * sign(r.x + 1e-5) : r.x), y2 = vW.y + r.y * W; c = c * (1.15 - .95 * n.y) + fita(z + r.z * W, y2, r.x, 2., L) * step(0., y2) * smoothstep(26., 12., y2) * (.10 + .8 * f); } }
  else { /*RUA*/
    vec3 v = normalize(vW - vec3(cam.xy, 0.)), b = vC.rgb * vK, an = abs(n); float z = vW.z + extra.x, y = vW.y; vec4 f0 = faixa(d, 0.); float hw = f0.y, pas = max(faixa(d, 2.).y, 8.), perto = 1. - smoothstep(16., 70., d);
    // a matéria entra pelo lado que a peça mostra
    vec2 u = an.y > .6 ? vec2(vW.x, z) : an.x > .5 ? vec2(z, y) : vW.xy; vec2 ux = dFdx(u), uy = dFdy(u); vec4 k = vec4(.5, .5, .62, .25); if (d < 74. && pose.z > .5) k = textureGrad(tMat, vec3(u / uPec.y, uPec.x), ux / uPec.y, uy / uPec.y); vec2 rel = (k.rg * 2. - 1.) * perto * (uPec.x > 6.5 && uPec.x < 7.5 ? .45 - .35 * k.a : 1.); n = normalize(n + (an.y > .6 ? vec3(rel.x, 0., rel.y) : an.x > .5 ? vec3(0., rel.y, rel.x) : vec3(rel, 0.)) * .55); b *= .50 + .95 * k.b; if (uPec.x > 6.5) b = mix(b, vec3(.14, .055, .02), k.a * .7 * smoothstep(1.6, .0, y));
    // luz dos letreiros e vitrines dos dois lados, poste e farol
    float px = clamp(vW.x / (hw + 4.2), -1., 1.); vec3 le = vLe / (1. + (1. + px) * 2.6), ld = vLd / (1. + (1. - px) * 2.6); float dzp = (fract(z / pas + .5) - .5) * pas;
    vec3 lat = le * max(.35 - n.x * .75, 0.) * .42 + ld * max(.35 + n.x * .75, 0.) * .42 + mix(corA.rgb, corB.rgb, n.x * .5 + .5) * .022 * (.12 + L) + poste.rgb * poste.a * (.030 + .13 * exp(-dzp * dzp * .030)) * (.30 + .70 * max(n.y, 0.)) * (.2 + L);
    if (faixa(d, 3.).x > .5 && vW.x > hw + .9) { vec3 dl = vec3(hw + 3.1 - vW.x, 1.26 - y, -(fract((z - 6.) / 16. + .5) - .5) * 16.); float q = dot(dl, dl); lat += vec3(1., .74, .42) * 3.4 * (max(dot(n, dl) / sqrt(q + .01), 0.) * .8 + .2) / (.55 + q) * (.35 + .65 * L); } // luz de jardim da Marginal
    vec3 r = reflect(v, n); float f = pow(1. - clamp(-dot(v, n), 0., 1.), 4.), W = (sign(r.x) * (hw + 4.2) - vW.x) / (abs(r.x) < .05 ? .05 * sign(r.x + 1e-5) : r.x), y2 = y + r.y * W; float qe = (uPec.w + .80 * f * min(uPec.w * 25., 1.)) * step(0., y2) * smoothstep(26., 12., y2); vec3 esp = qe > .004 ? fita(z + r.z * W, y2, r.x, 2.4 + 2. * k.a * step(6.5, uPec.x), L) * qe : vec3(0.);
    float dx = vW.x - jog.x, dz = d - jog.y - 2.; float far = step(0., dz) * exp(-dx * dx / (6. + dz * dz * .05)) * exp(-dz / 30.) * max(-n.z, .12);
    c = b * (lat + facho.rgb * (far * .30 + farolTras(vW) * max(-n.z, .14) * .5) * (1. - extra.z)) + esp + vec3(.5, .6, 1.) * extra.y * .10 * b;
    if (faixa(d, 1.).w > .5) { // túnel: a luminária do forro, o arco de neon e a linha baixa iluminam o que está perto
      float ax_ = abs(vW.x), sx = sign(vW.x), az = abs(n.x), tz = (fract(z / 4.) - .5) * 4., za = (fract(z / 8. + .5) - .5) * 8.; bool forro = y > 5.6; vec3 pl = vec3(sx * 1.7 - vW.x, 5.36 - y, -sign(tz) * max(abs(tz) - 1.1, 0.)); float q = dot(pl, pl) + .05, beira = forro ? 1. : smoothstep(5.2, 6.7, ax_ + max(y - 3.4, 0.) * .9);
      vec3 lt = poste.rgb * (.050 + 9.5 * max(dot(n, pl) / sqrt(q), 0.) / (5. + q)) + corA.rgb * beira * (1.30 * exp(-abs(za) * 1.30) * max(.55 - sign(za) * n.z * 1.1, 0.) + .62 * exp(-abs(y - 1.03) * 1.8) * max(.5 + sign(1.03 - y) * n.y * 1.2, 0.) * step(y, 3.)); lt *= .22 + .78 * L;
      if (uPec.x > 5.5 && uPec.x < 6.5) {
        vec2 g = vec2(z, y + (ax_ < 6.9 ? 7.1 - ax_ : 0.) * step(3.4, y)); vec4 t = texture(tMat, vec3(g / 2., 6.)), t2 = texture(tMat, vec3(g / vec2(13., 7.), 3.)); float mod_ = 4. - abs(za), jun = (1. - smoothstep(.02, .07, abs(za))) * (1. - smoothstep(30., 80., d)); vec3 al, em = vec3(0.); float br = 1.;
        if (forro) { vec4 cf = texture(tMat, vec3(vec2(vW.x, z) / 3., 3.)); al = vec3(.30, .28, .26) * (.45 + .8 * cf.b) * (1. - .5 * exp(-q2((ax_ - 1.7) / .55))); al *= 1. - .7 * (1. - smoothstep(.012, .04 + d * .002, abs(fract(vW.x / 1.6) - .5) * 1.6)); br = 0.; float dl = max(ax_ - 1.7, 1.7 - ax_) - .17; lt += poste.rgb * .85 * exp(-max(dl, 0.) * 1.5) * smoothstep(2.05, 1.0, abs(tz)) * (.3 + .7 * L); }
        else if (y < .97) { vec4 cf = texture(tMat, vec3(vec2(z, y) / 3., 3.)); al = vec3(.33, .31, .29) * (.40 + .85 * cf.b); float pneu = smoothstep(.55, .72, texture(tMat, vec3(vec2(z * .11, y * 1.7), 3.)).b) * smoothstep(.15, .35, y) * smoothstep(.80, .55, y); al *= 1. - .72 * pneu; al *= mix(.45, 1., smoothstep(.0, .35, y)); br = 0.; jun = max(jun, 1. - smoothstep(.010, .03 + d * .002, abs(tz)));
          vec2 re = abs(vec2(fract(z / 4. + .5) * 4. - 2., y - .66)) - vec2(.11, .034); if (max(re.x, re.y) < 0. && az > .5) { al = vec3(.55, .28, .02); em = vec3(1., .50, .04) * (.10 + 2.2 * far * facho.g) * (.7 + .5 * step(.5, fract(z * 40.))); } }
        else { al = vec3(.92, .84, .70) * t.b; if (y < 1.32 && az > .5) al = vec3(.95, .34, .04) * t.b; al *= .42 + .85 * t2.b; al *= 1. - .40 * smoothstep(3.4, 5.6, y); al *= 1. - .35 * smoothstep(.5, .9, t2.a) ; }
        al *= 1. - .7 * jun; vec2 e = (t.rg * 2. - 1.) * (1. - smoothstep(22., 80., d));
        vec3 rr = reflect(v, normalize(vec3(-sx, 0., 0.) + vec3(0., e.y, e.x) * .35)); float t1 = (sign(rr.x) * 7.02 - vW.x) / (abs(rr.x) < .02 ? .02 : rr.x), yb = y + rr.y * abs(t1), lu = pow(max(0., 1. - abs(rr.y - .55) * 1.8), 6.) * exp(-tz * tz * .5);
        c = al * lt + (poste.rgb * lu * .40 + corA.rgb * exp(-q2((yb - 1.03) / .22)) * .34) * t.a * br * (.2 + .8 * L) * (.12 + .9 * f) + al * facho.rgb * (far + farolTras(vW) * .3) * .35 + em;
      } else c += b * lt * .8;
    }
  /*FIM RUA*/ }
  /*OFICINA*/
  if (extra.z > .5 && vC.a <= .004) { vec3 p = vec3(vW.x, vW.y, vW.z - jog.y), al = vC.rgb * vK, v = normalize(vW - vec3(cam.xy, 0.)); n = normalize(vN); if (dot(n, v) > 0.) n = -n; vec3 an = abs(n); bool par = abs(al.r - .2) + abs(al.g - .2) + abs(al.b - .2) < .012;
    if (al.r > .85 && al.g < .1 && al.b > .85) { // a rua lá fora, vista pelo vão do portão: os letreiros de verdade, com chuva na frente
      float z = 2300. * .2 + p.x * 2.1; vec3 k = vec3(0.); for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566; k += fita(z + cos(a) * .7, p.y * 2.6 - .4 + sin(a) * .5, 1., 1.6, .95); } k *= .26; float ch = 0.; for (int i = 0; i < 3; i++) { vec2 q = vec2(p.x * (7. + 4. * float(i)) + float(i) * 3.7, p.y * .75 + cam.w * (3.4 + float(i))); float h = hu(ivec3(int(floor(q.x)), int(floor(q.y)), i)); ch += step(.62, h) * (1. - smoothstep(.0, .10, abs(fract(q.x) - .5))) * smoothstep(0., .3, fract(q.y)) * (1. - fract(q.y)); }
      k += (k * 1.6 + vec3(.04, .045, .06)) * ch; k = mix(k, corA.rgb * .05, smoothstep(.5, .0, p.y) * .6); o = vec4(teto(k), 1.); return; }
    vec2 u = an.y > .6 ? p.xz : an.x > .5 ? p.zy : p.xy; float ao = 1.;
    if (par) { bool te = n.y < -.5; vec4 k = texture(tMat, vec3(u / 2., te ? 3. : 4.)), sj = texture(tMat, vec3(u / vec2(5.3, 3.7) + .3, 3.)); vec2 r2 = (k.rg * 2. - 1.); n = normalize(n + (an.y > .6 ? vec3(r2.x, 0., r2.y) : an.x > .5 ? vec3(0., r2.y, r2.x) : vec3(r2, 0.)) * .8);
      float desc = smoothstep(.62, .70, sj.a * .6 + sj.b * .5 + .1 * k.b); al = te ? vec3(.16) * (.5 + k.b) : p.y < 1.02 ? vec3(.085, .080, .105) : mix(vec3(.46, .45, .47), vec3(.34, .15, .10), desc); al *= (.45 + .75 * k.b) * (.55 + .7 * sj.b); if (!te && p.y > 1.02 && p.y < 1.10) al = vec3(.80, .12, .48) * (.6 + .5 * sj.b); if (!te) ao = mix(.45, 1., smoothstep(.0, .5, p.y)); }
    else { vec4 k = texture(tMat, vec3(u / uPec.y, uPec.x)); vec2 r2 = (k.rg * 2. - 1.) * (uPec.x > 6.5 && uPec.x < 7.5 ? .35 - .25 * k.a : .5); n = normalize(n + (an.y > .6 ? vec3(r2.x, 0., r2.y) : an.x > .5 ? vec3(0., r2.y, r2.x) : vec3(r2, 0.))); al *= .55 + .85 * k.b; }
    // quatro tubos no forro, neon em pé nas paredes, o nome no fundo e a rua pelo portão
    vec3 lz = vec3(.008, .007, .012); for (int i = 0; i < 4; i++) { vec3 a = vec3(-2.55 + 1.7 * float(i), 3.02, clamp(p.z, -3.8, 3.8)) - p; float d2 = dot(a, a) + .12; lz += vec3(.92, .95, 1.08) * max(dot(n, a) / sqrt(d2) * .75 + .25, 0.) / (d2 + 1.2) * 1.55; }
    float t = (fract(p.z / 1.6 + .5) - .5) * 1.6, dp = 6.24 - abs(p.x); lz += corB.rgb * (exp(-abs(t) * 7.) * exp(-dp * 5.) * 1.15 + exp(-dp * 1.4) * .30) * smoothstep(-.2, .5, p.y) * smoothstep(3.1, 2.2, p.y) * 1.;
    vec2 e = max(abs(vec2(p.x, p.y - 1.4)) - vec2(2.0, .8), 0.); lz += corA.rgb * .80 * exp(-length(vec3(e, p.z + 9.05)) * .95) * .74 + corA.rgb * vec3(1., .7, 1.2) * .85 * smoothstep(-8.2, -8.9, p.z) * exp(-abs(p.x) * .16) * smoothstep(1.3, .2, p.y); vec2 e2 = max(abs(vec2(p.x, p.y - .7)) - vec2(2.6, .6), 0.); lz += fita(460. + p.x, 3., 1., 5., .95) * .55 * exp(-length(vec3(e2, 9.4 - p.z)) * .55) * max(n.z * .6 + .5, .1) * 1.6;
    vec3 r = reflect(v, n); vec3 esp = vec3(0.); if (r.y > .05) { float q = (3.02 - p.y) / r.y; vec2 h = p.xz + r.xz * q; float ls = .10 + q * .10; for (int i = 0; i < 4; i++) { float a = (h.x + 2.55 - 1.7 * float(i)) / ls; esp += vec3(.92, .95, 1.08) * exp(-a * a) * step(abs(h.y), 3.9); } esp *= (par ? .015 : .05 + uPec.w) * (.10 / ls) * 2.5; }
    o = vec4(teto(al * lz * ao + esp), 1.); return; }
  /*FIM OFICINA*/
  o = vec4(teto(ar(c, vW, L)), 1.);
}`];
osDois('peca');

// ------------------------------------------------------------------ halos de luz
S.brilho = [VCAB + `
layout(location=0) in vec2 aP; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=4) in vec4 iC;
out vec2 vP; out vec4 vC; out float vT; uniform float uPuxa;
void main(){
  float d = iA.z - cam.z; vec4 c = projeta(vec3(iA.xy, d)); if (uPuxa > 0.) { vec4 k = projeta(vec3(iA.xy, max(d - uPuxa, .5))); c.z = k.z / k.w * c.w; } float tam = iA.w; float minimo = 1.6 * tela.w * c.w; tam = max(tam, minimo * iC.y);
  // halo sempre de frente para a câmera
  c.xy += aP * 2. * tam * vec2(VP[1][1] * tela.y * tela.z, VP[1][1]);
  float on = smoothstep(iC.x - .04, iC.x + .04, faixa(d, 0.).x);
  if (iC.z > .5) on *= .25 + .75 * step(.5, fract(cam.w * iC.z * .5 + iC.w));
  vP = aP * 2.; vC = vec4(iB.rgb * iB.a * on * nevoa(d * .8), 1.); vT = iC.z; if (d < .8 || (mundo.x < 0. && iA.y < 0.)) c = vec4(2., 2., 2., 1.);
  gl_Position = c;
}`, CAB + `in vec2 vP; in vec4 vC; in float vT; out vec4 o;
void main(){ float r = dot(vP, vP); if (r > 1.) discard; float h = exp(-r * 5.5) * .28 + exp(-r * 42.) * 1.3 + exp(-r * 260.) * 3.; o = vec4(vC.rgb * h * (1. - r), 0.); }`];

// ------------------------------------------------------------------ asfalto molhado
S.rua = [VCAB + FITA + `layout(location=0) in vec2 aP; out vec3 vR; out vec3 vVe; out vec3 vVd;
void main(){ vR = vec3(aP, 0.); float L = faixa(aP.y, 0.).x; vVe = fita(aP.y + extra.x, 2.0, -1., 4.2, L); vVd = fita(aP.y + extra.x, 2.0, 1., 4.2, L); gl_Position = projeta(vec3(aP.x, 0., aP.y)); }`, CAB + FITA + `
in vec3 vR; in vec3 vVe; in vec3 vVd; out vec4 o; uniform sampler2D tEsp; uniform sampler2D tBor; uniform sampler2D tRuido; uniform sampler2D tChao; uniform sampler2DArray tMat; uniform vec4 uCarro; // guinada do carro, x, -, batida
uniform vec4 uZebra; // distância das faixas de pedestre
float linha(float x, float w, float a){ return 1. - smoothstep(w - a * .5, w + a, abs(x)); }
// anel de pingo na poça: desvio do reflexo e crista
vec3 pingo(vec2 p, float t, int k){ ivec2 c = ivec2(floor(p)); float a = hu(ivec3(c, k)), b = hu(ivec3(c, k + 9)), f = fract(t * (.8 + .6 * a) + b); vec2 q = fract(p) - .5 - (vec2(a, b) - .5) * .55; float r = length(q), u = (r - f * .40) * 34.; float g = exp(-u * u * .22) * sin(u * 1.3) * (1. - f) * (1. - f); return vec3(q / max(r, .02) * g, exp(-u * u * .5) * (1. - f) * (1. - f)); }
// coisas largadas no chão: folha, papel, bituca. Devolve cor e quanto cobre
vec4 largado(vec2 p, float chance){ vec2 c = floor(p); vec2 f = fract(p) - .5; ivec2 i = ivec2(c); float h = hu(ivec3(i, 61)); if (h > chance) return vec4(0.); float a = hu(ivec3(i, 62)) * 6.283, k = hu(ivec3(i, 63)); vec2 q = f - (vec2(hu(ivec3(i, 64)), hu(ivec3(i, 65))) - .5) * .5; q = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a));
  if (k < .55) { float l = .13 + .07 * fract(k * 9.); float y = q.y / l, w = .42 * l * (1. - y * y) * (1. - .35 * y); float m = smoothstep(.012, -.004, abs(q.x) - w) * step(abs(y), 1.); return vec4(mix(vec3(.42, .22, .03), vec3(.20, .26, .04), fract(k * 31.)) * (.75 + .5 * smoothstep(.006, .012, abs(q.x))), m); }
  if (k < .85) { vec2 e = abs(q) - vec2(.105, .15); float m = step(max(e.x, e.y), 0.); return vec4(vec3(.62, .60, .55) * (1. - .55 * step(.5, fract(q.y * 26.)) * step(abs(q.x), .08)), m * .95); }
  vec2 e = abs(q) - vec2(.05, .05); return vec4(k < .92 ? vec3(.5, .04, .04) : vec3(.05, .22, .45), step(max(e.x, e.y), 0.)); }
void main(){
  float x = vR.x, d = vR.y, s = d + extra.x; vec4 f0 = faixa(d, 0.); vec2 f3 = faixa(d, 3.).xy; float L = f0.x, hw = f0.y, nf = f0.z, agua = f0.w, fora = abs(x) - hw, elev = f3.y; if (elev > .5 && fora > .75) discard;
  vec2 gx = dFdx(vR.xy), gy = dFdy(vR.xy); float aa = (abs(gx.x) + abs(gy.x)) * .8 + .004, as = (abs(gx.y) + abs(gy.y)) * .8 + .004, perto = 1. - smoothstep(12., 46., d), tun = faixa(d, 1.).w; vec2 f2 = faixa(d, 2.).yw;
  bool noRio = f3.x > .5 && x < 0. && fora > 1.6; float cal = smoothstep(.0, .06, fora) * (1. - elev); if (f3.x > .5 && x < 0.) cal *= 1. - smoothstep(1.5, 1.7, fora);
  bool pista = cal < 1. && !noRio;
  // ---- luz direta: bairro, vitrine dos dois lados, poste
  float dz2 = (fract(s / max(f2.x, 4.) + .5) - .5) * max(f2.x, 4.), xl = tun > .5 ? 1.7 : max(hw - 1.05, 1.), le = max(hw + 4.2 + x, .3), ld = max(hw + 4.2 - x, .3);
  vec3 luz = (corA.rgb * .34 + corB.rgb * .18) * (.03 + .30 * L) + (vVe / (1. + le * le * .055) + vVd / (1. + ld * ld * .055)) * ((1. - tun) * .55) + poste.rgb * (poste.a * (.12 + .60 * exp(-dz2 * dz2 * .035) * (exp(-q2(x - xl) * .07) + exp(-q2(x + xl) * .07))) * (.25 + .75 * L));
  // dois fachos com recorte em cima, como farol de verdade
  float dx = x - jog.x - (d - jog.y) * uCarro.x, dz = d - jog.y - 2.1, lgf = 1.25 + max(dz, 0.) * .17, farol = smoothstep(0., 5., dz) * (exp(-q2((dx - .55) / lgf)) + exp(-q2((dx + .55) / lgf))) * .62 * exp(-max(dz, 0.) / 34.) * (1. - uCarro.w), ft = 0.;
  if (tras.z + tras.w > .01 && d > tras.y) { float ks_ = (d - tras.y) / max(jog.y - tras.y, .5), som = smoothstep(-.05, .30, abs(x - tras.x - (jog.x - tras.x) * ks_) - .86 * ks_); ft = farolTras(vec3(x, 0., d)) * mix(1., som, step(jog.y - 2.2, d)); }
  // anéis da chuva na poça
  uint an_ = 0u; float anz = 0.; { float pg = (1. - smoothstep(9., 30., d)) * step(0., d) * (1. - tun) * agua * facho.w * min(clamp(clima.x, 0., 1.4) * 1.6, 1.); if (pista && pg > .01) { vec3 anel = (pingo(vec2(x, s) * 2.6, cam.w * 1.7, 3) + pingo(vec2(x, s) * 4.3 + 7.3, cam.w * 2.1, 27) * .6) * pg; an_ = packHalf2x16(anel.xy); anz = anel.z; } }
  // ---- o que está em cima do asfalto: tinta, tampa, folha, borracha
  float fl = (2. * hw - 1.2) / max(nf, 1.), u = (x + hw - .6) / fl, cf = (fract(u) - .5) * fl; // tamanho da faixa e distância ao centro dela
  uint q0_ = 0u, q1_ = 0u, q2_ = 0u, q3_ = 0u, q4_ = 0u, q5_ = 0u;
  if (pista) { float pint = 0., amar = 0., tacha = 0., cent = 0., tampa = 0., relt = 0., aro = 0., risca = 0.; vec4 lixo = vec4(0.);
    float k = floor(u + .5), dl = (u - k) * fl, inteiro = 1. - smoothstep(.03, .10, abs(nf - floor(nf + .5))), dentro = step(.5, k) * step(k, nf - .5) * inteiro; cent = f2.y * step(abs(k * 2. - nf), .1);
    float trac = 1. - smoothstep(.36, .37, fract(s / 16.)); trac = mix(trac, .36, smoothstep(90., 200., d));
    float dup = (linha(dl - .13, .055, aa) + linha(dl + .13, .055, aa)) * cent * inteiro; amar = clamp(dup, 0., 1.);
    pint = linha(dl, .065, aa) * trac * dentro * (1. - cent) + dup + linha(fora + .38, .07, aa) * step(fora, 0.);
    // o que está escrito no chão: uma palavra a cada 64 m, esticada como tinta de rua
    if (inteiro > .5) { float kp = floor(s / 64.); int ip = int(kp) & 63; float py = (s - kp * 64. - 20.) / 10.; if (py > 0. && py < 1. && hu(ivec3(ip, 3, 7)) < .74) { float fx_ = floor(hu(ivec3(ip, 5, 1)) * nf); if (f2.y > .5) fx_ = max(fx_, 2.); vec2 q = vec2((x - (-hw + .6 + fl * (fx_ + .5))) / 2.5 + .5, py);
      if (q.x > 0. && q.x < 1.) { float id = floor(hu(ivec3(ip, 9, 2)) * 8.); vec2 e = vec2(.25, .5), m = e / vec2(2.5, 10.); pint += textureGrad(tChao, (vec2(mod(id, 4.), floor(id * .25)) + q) * e, gx * m, gy * m).r * .95; } } }
    // faixa de pedestre e linha de parar
    { vec4 z4 = abs(vec4(d) - uZebra); if (min(min(z4.x, z4.y), min(z4.z, z4.w)) < 5.) for (int i = 0; i < 4; i++) { float z = d - uZebra[i]; if (abs(z) < 5.) { float corp = smoothstep(-as, as, 1.9 - abs(z)) * step(fora, -.7); pint = max(pint, max(corp * smoothstep(-aa, aa, .26 - abs(fract(x / 1.04) - .5) * 1.04), smoothstep(-as, as, .2 - abs(z + 3.2)) * step(fora, -.6))); } } }
    tacha = exp(-q2(abs(fract(s / 16. + .32) - .5) * 16.) * 26. / (1. + max(d, 0.) * .10)) * exp(-dl * dl * 160. / (1. + max(d, 0.) * .16)) * dentro;
    // marca de freada: dois riscos de borracha que somem devagar
    { float kf = floor(s / 96.); int jf = int(kf) & 127; float hf = hu(ivec3(jf, 21, 3)), t = (s - kf * 96. - 10.) / (14. + 26. * hf); if (hf < .62 && t > 0. && t < 1.) { float xf = x + hw - 1.6 - (2. * hw - 3.2) * fract(hf * 17.) - 1.1 * sin(t * 1.9 + hf * 9.) * t; risca = smoothstep(0., .12, t) * smoothstep(1., .55, t) * (linha(xf - .74, .09, aa) + linha(xf + .74, .09, aa)) * .5; } }
    // tampa de bueiro
    { float kb = floor(s / 32.); int ib = int(kb) & 127; float hb = hu(ivec3(ib, 77, 5)); vec2 q = vec2(cf, s - kb * 32. - 6. - 20. * hb); float r = length(q); if (r < .5 && fora < -.5 && floor(u) == floor(hb * 7. - floor(hb * 7. / max(nf, 1.)) * nf)) { vec2 gr = abs(fract(q * 11.) - .5); relt = mix(smoothstep(.2, .3, max(gr.x, gr.y)), smoothstep(.35, .5, abs(fract(atan(q.y, q.x) * 2.546) - .5) * 2.), step(.20, r)); relt *= 1. - .8 * exp(-q2((r - .20) / (.012 + aa))); tampa = 1. - smoothstep(.33 - aa, .33 + aa, r); aro = exp(-q2((r - .345) / (.02 + aa))) * .75; } }
    // folha e papel: juntam na sarjeta e no meio-fio
    if (d < 34. && d > -6. && pose.z > .5) { lixo = largado(vec2(x, s) * 2.3, (mix(.030, .34, smoothstep(-1.3, -.1, fora) * step(fora, .5)) + .10 * smoothstep(.2, 1.2, fora)) * (1. - tun) * (1. - elev * .7)); lixo.a *= (1. - smoothstep(20., 34., d)) * .92; }
    q0_ = packUnorm2x16(vec2(pint, amar)); q1_ = packUnorm2x16(vec2(tacha, cent)); q2_ = packUnorm2x16(vec2(tampa, relt)); q3_ = packUnorm2x16(vec2(aro, risca)); q4_ = packUnorm2x16(lixo.rg); q5_ = packUnorm2x16(lixo.ba);
  }
  float molh = mix(.16, 1., min(agua, 1.)), ang = cam.y / length(vec2(d, cam.y)), granula = .4, poca = 0.; vec2 uv = gl_FragCoord.xy * tela.zw; vec3 c = vec3(0.);
  if (cal < 1.) {
    // matéria: brita de perto, a mesma brita girada para não repetir, e a rua em escala grande
    vec2 r1 = texture(tRuido, vec2(x * .41, s * (6. / 1024.))).rb, nb; vec3 r4 = texture(tRuido, vec2(x * 1.9, s * (24. / 1024.))).rgb; float pedra, brilho;
    { vec4 g1 = texture(tMat, vec3(vec2(x, s) / 1.6, 0.)), g2 = g1; if (pose.z > .5) g2 = texture(tMat, vec3(vec2(x * .83 + s * .56, s * .83 - x * .56) / 3.7, 0.));
      nb = ((g1.rg * 2. - 1.) + (g2.rg * 2. - 1.) * .6) * (1. - smoothstep(20., 90., d) * .7); granula = clamp(g1.a * .75 + g2.a * .45, 0., 1.); pedra = g1.b * .65 + g2.b * .35; brilho = step(.80, r4.b * .6 + g1.b * .4); }
    vec3 gm = texture(tMat, vec3(vec2(x, s) / 16., 1.)).rba; float gmw = fwidth(gm.z * 9. + gm.x * 5.);
    // trilha dos pneus: mais lisa, junta água; remendos: retângulos de outro asfalto
    float trilha = exp(-q2((abs(cf) - .74) / .30)) * step(fora, -.5), rem = 0., solda = 0.;
    { float ks = floor(s / 16.); int ir = int(ks) & 255; float hr = hu(ivec3(ir, int(floor(u)), 41)); if (hr < .30 && fora < -.4) { vec2 br = vec2(.55 + .8 * fract(hr * 7.), 1.2 + 5. * fract(hr * 13.)) - abs(vec2(cf - (hr - .5) * .8, s - ks * 16. - 8.)); rem = smoothstep(-aa, aa, br.x) * smoothstep(-as, as, br.y); float mb = min(br.x, br.y); solda = exp(-q2(mb / (.022 + aa))) * step(-.1, mb) * .55 * perto; } }
    // a água enche o que é fundo: onda do piso, trilha e vão entre as pedras
    poca = smoothstep(-.012, .050, mix(.30, .515, clamp(agua, 0., 1.2)) - (gm.x - trilha * .055 + rem * .03 + (granula - .4) * .05 + (r4.r - .5) * .05)) * step(.02, agua);
    float guia_ = smoothstep(-.62, -.06, fora) * step(fora, .02) * (1. - elev) * (1. - tun) * (1. - step(.5, f3.x) * step(x, 0.)); // sarjeta: a água corre encostada na guia
    if (guia_ > .01) { vec2 q = vec2(fora * 2.6, s * .55 + cam.w * 1.35); float corre = texture(tRuido, q * vec2(.35, .11)).r, w2 = texture(tRuido, q * vec2(.9, .23) + .3).g, an = guia_ * clamp(clima.w, 0., 1.); poca = mix(poca, 1., an * smoothstep(.30, .55, corre + .25)); nb = mix(nb, vec2(w2 - .5, corre - .5) * 1.1, an); }
    // o reflexo: nítido na poça, esticado e riscado no asfalto áspero
    vec2 tr = (nb * vec2(.0070, .030) + (r4.gr - .5) * vec2(.008, .044)) * (1. - poca * .84) * smoothstep(.0, 9., d + 3.) + sin(s * 1.7 + x * 2.3 + cam.w * 2.) * .0012 * poca; float crista = 0.;
    tr += unpackHalf2x16(an_) * (.012 * (.25 + .75 * poca)); crista = anz * (.3 + .7 * poca);
    if (noRio) { vec2 w1 = texture(tMat, vec3(vec2(x + cam.w * .5, s) / 9., 8.)).rg - .5, w2 = texture(tMat, vec3(vec2(x - cam.w * .8, s + cam.w * .4) / 3.1, 8.)).rg - .5; tr = vec2(w1.x * .020 + w2.x * .014, w1.y * .11 + w2.y * .06); poca = .55; crista = 0.; }
    vec3 nit = texture(tEsp, uv + tr * .35).rgb, bor = texture(tBor, uv + tr).rgb;
    float risco = mix(.30 + 1.25 * r4.r * r4.r * 2., .12 + 2.6 * r1.r * r1.r, clamp(mundo.z / 60. * .75, 0., .85));
    c = mix(bor * (risco * (.50 + 1.05 * granula) * (1.05 + .25 * trilha - .25 * rem)), nit * 1.05, poca * .68) * (1. + crista * .9) + bor * (smoothstep(.62, .95, pedra) * granula * perto * (1. - poca) * 1.15); // pedra molhada acesa: cada grão claro pega o letreiro inteiro
    if (noRio) { float w = texture(tMat, vec3(vec2(x + cam.w * .6, s) / 6., 8.)).b; c = c * .95 + corA.rgb * .004 + bor * (.35 * smoothstep(.58, .72, w)); }
    else {
      c *= mix(mix(1., .34, smoothstep(.02, .42, ang)), 1., poca * .25) * molh * .92;
      // óleo na poça: arco-íris fino, só onde a mancha e a água se encontram
      float oleo = .62 * smoothstep(.68, .82, gm.z) * poca * perto * step(.05, 1. - tun) * (1. - smoothstep(.16, .42, gmw)); if (oleo > .01) { vec3 iris = .5 + .5 * cos(6.2832 * (gm.z * 9. + gm.x * 5. + ang * 3. + (r1.y - .5) * .35 + vec3(0., .33, .67))); c *= mix(vec3(1.), .35 + 1.45 * iris, oleo * .75); c += iris * (dot(bor, vec3(.33)) * oleo * .20); }
      float tri = gm.y * perto * (1. - rem), rasa = clamp(.62 - nb.y * 2.1, .06, 2.4), base = (.010 + .060 * pedra * pedra * (.4 + .8 * granula)) * (.75 + .5 * gm.z) * (1. - .40 * rem) * (1. - .75 * tri) * mix(1.5, 1., clamp(agua, 0., 1.)) * (1. - .35 * poca);
      // a luz rasante levanta cada pedra
      vec3 lz = luz + facho.rgb * (farol * 2.9 * mix(1., rasa, .85 * (1. - poca * .7)) + ft * 1.9 * mix(1., rasa, .8)); c += bor * facho.rgb * (ft * .10);
      c += lz * (base * 1.15); c *= 1. - solda; c += facho.rgb * (crista * farol * .05);
      // tachão refletivo: acende no farol
      { vec2 e = unpackUnorm2x16(q1_); c += mix(vec3(1., .95, .85), vec3(1., .5, .06), e.y) * (e.x * (farol * 5. + .05 * L)); }
      // tinta: gasta nas pedras altas, rachada, com microesfera que devolve o farol
      if (q0_ != 0u) { vec2 e = unpackUnorm2x16(q0_); float pint = e.x * smoothstep(.10, .55, .72 - gm.x * .55 + r4.b * .22) * (1. - .55 * smoothstep(.55, .95, granula) * perto) * (1. - .85 * tri);
        c = mix(c, c * .62 + bor * (.10 * molh), pint * .55); c += mix(vec3(.60, .58, .66), vec3(.95, .55, .08), e.y) * pint * (lz * (.19 * (.75 + .5 * granula)) + facho.rgb * (farol * .55 * (.4 + 1.2 * brilho)) + .010 + .030 * L); }
      { vec2 e = unpackUnorm2x16(q3_), t = unpackUnorm2x16(q2_); c *= 1. - e.y * (.55 + .45 * granula); c = mix(c, nit * (.32 + .50 * t.y) + lz * (base * 2.2 * t.y), t.x * .92) * (1. - e.x); }
      if (q5_ != 0u) { vec2 e = unpackUnorm2x16(q4_), t = unpackUnorm2x16(q5_); c = mix(c, vec3(e, t.x) * (lz * .34 + .006) + bor * (.14 * molh), t.y); }
      // grelha de bueiro na sarjeta, a cada 32 m
      if (elev < .5 && tun < .5) { vec2 q = vec2(fora + .28, (fract(s / 32. + .23) - .5) * 32.), e = vec2(.23, .46) - abs(q); float b = min(e.x, e.y); if (b > 0.) c = mix(vec3(.002), nit * .5 + lz * (base * 2.), 1. - smoothstep(.2, .3, abs(fract(q.y * 9.) - .5)) * step(.03, b) * (1. - smoothstep(24., 60., d))); } }
  }
  // calçada: guia com relevo, pedrinha com desenho, piso tátil e grelha
  if (cal > .001 && !noRio) { float guia = smoothstep(.0, .03, fora) * (1. - smoothstep(.20, .24, fora)); vec4 kc = texture(tMat, vec3(vec2(x, s) / 2.4, 5.)); float kg = texture(tMat, vec3(vec2(x, s) / 4., 3.)).b; vec2 nc = (kc.rg * 2. - 1.) * perto;
    vec3 lz = luz + facho.rgb * (farol * 2.9 * mix(1., clamp(.62 - nc.y * 2.1, .06, 2.4), .85) + ft * 1.9 * mix(1., clamp(.62 - nc.y * 2.1, .06, 2.4), .8));
    float alb = mix(kc.b, .55 + .35 * kg, guia), junta = 1. - kc.a * (1. - guia); vec3 perna = texture(tBor, uv + nc * vec2(.010, .040)).rgb;
    vec3 cc = perna * (mix(.62, .34, alb) * molh * (1. - .5 * junta * perto) + guia * .10) + lz * ((.030 + .26 * alb * alb) * (.8 + nc.y * .8) + guia * .05); cc *= 1. - .6 * guia * (1. - smoothstep(.0, .02 + as, abs(fract(s + .5) - .5)));
    float tatil = smoothstep(-aa, aa, .17 - abs(fora - 2.0)) * (1. - tun); if (tatil > 0.) { float bol = 1. - smoothstep(.20, .34, length(fract(vec2(fora - 1.83, s) / .068) - .5)); cc = mix(cc, perna * .30 + vec3(.62, .40, .03) * lz * (.16 * (.5 + .7 * bol * perto)), tatil); }
    cc *= .45 + .55 * smoothstep(4.6, 3.2, fora); c = mix(c, cc, cal); }
  c *= mix(1., .55 + .45 * smoothstep(-.9, 0., 1. - fora), tun);
  // reflexo vermelho do freio e do escape
  c += vec3(1., .02, .04) * (exp(-q2((x - jog.x) / .85)) * exp(-q2((d - jog.y + 3.4) / 1.5)) * (.012 + .10 * jog.w + .16 * jog.z) * (.5 + granula) * (1. - uCarro.w));
  // neon de baixo: retângulo do carro, luz caindo rápido
  { float cs = cos(uCarro.x), sn = sin(uCarro.x); vec2 q = vec2(x - jog.x, d - jog.y); q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs); vec2 e = abs(q) - vec2(.72, 1.95) * vec2(max(uCarro.y, .5), max(uCarro.z, .5)); float sd = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
    c += neon.rgb * (neon.a * (exp(-max(sd, 0.) * 3.6) * .42 + exp(-abs(sd) * 13.) * .95) * (.40 + granula) * (.60 + .65 * poca)); }
  c = mix(faixa(d, 1.).rgb * (.72 * (.30 + .70 * L)), c, nevoa(d));
  o = vec4(teto(c + vec3(.5, .6, 1.) * (extra.y * .05)), 1.);
}`];
S.ruaG = [S.rua[0], CAB + `
in vec3 vR; out vec4 o; uniform sampler2D tEsp; uniform sampler2D tBor; uniform sampler2D tRuido; uniform sampler2DArray tMat; uniform vec4 uCarro;
float linha(float x, float w, float a){ return 1. - smoothstep(w - a * .5, w + a, abs(x)); }
void main(){ // piso da oficina: epóxi liso, vaga pintada, risco de pneu e mancha de óleo
  float x = vR.x, d = vR.y, s = d + extra.x, agua = faixa(d, 0.).w, ang = cam.y / length(vec2(d, cam.y)), aa = fwidth(x) * .8 + .004; vec2 uv = gl_FragCoord.xy * tela.zw; vec3 c;
  vec4 g1 = texture(tMat, vec3(vec2(x, s) / 1.6, 0.)), g2 = g1; if (pose.z > .5) g2 = texture(tMat, vec3(vec2(x * .83 + s * .56, s * .83 - x * .56) / 3.7, 0.));
  float granula = clamp(g1.a * .75 + g2.a * .45, 0., 1.), fundo = texture(tMat, vec3(vec2(x, s) / 16., 1.)).r + (granula - .4) * .05 + (texture(tRuido, vec2(x * 1.9, s * (24. / 1024.))).r - .5) * .05, poca = smoothstep(-.012, .050, mix(.30, .515, clamp(agua, 0., 1.2)) - fundo) * step(.02, agua);
  vec2 q = vec2(x, d - jog.y); float vag = linha(abs(q.x) - 1.75, .045, aa) * step(abs(q.y), 3.1) + linha(q.y + 3.1, .045, fwidth(d) + .004) * step(abs(q.x), 1.75); vec4 kp = texture(tMat, vec3(q / 7.3, 3.)), km = texture(tMat, vec3(q / 11. + .2, 1.)); vec2 on = (texture(tRuido, q * .045).rg - .5) * vec2(.004, .010); float lg = clamp(length(q) * .10, 0., 1.);
  vec3 n1 = vec3(0.); for (int i = 0; i < 5; i++) { float a = float(i) * 1.2566 + 1., r = (.0011 + .0030 * lg); n1 += texture(tEsp, uv + on + vec2(cos(a), sin(a)) * r).rgb; } n1 = n1 * .16 + texture(tEsp, uv + on).rgb * .20; vec3 b1 = texture(tBor, uv + on).rgb;
  float man = smoothstep(.60, .74, km.a), pol = .72 + .45 * kp.b; vec2 jt = abs(fract(q / 3.05 + .5) - .5) * 3.05; float junta = 1. - smoothstep(.006, .018 + aa, min(jt.x, jt.y));
  c = mix(b1, n1, .78) * (.15 + .52 * (1. - smoothstep(.1, .8, ang))) * pol * (1. + .35 * man) + vec3(.026, .025, .034) * (.35 + .9 * kp.b) * exp(-length(q) * .16) * (1. - .6 * man);
  float zeb = step(.5, fract((q.x + q.y) * 1.6)) * linha(abs(q.x) - 5.55, .11, aa) * step(abs(q.y), 8.4); c += vec3(.55, .32, .02) * zeb * .05; c += vec3(.5, .5, .56) * vag * .11 * (.55 + .7 * kp.b); c *= 1. - .6 * junta; float pn = (linha(q.x - .78, .10, aa) + linha(q.x + .78, .10, aa)) * smoothstep(8., 2., abs(q.y)); c *= 1. - .22 * pn * (.5 + kp.b); c *= exp(-max(length(q) - 6., 0.) * .16);
  // neon de baixo: retângulo do carro, luz caindo rápido
  { float cs = cos(uCarro.x), sn = sin(uCarro.x); vec2 q = vec2(x - jog.x, d - jog.y); q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs); vec2 e = abs(q) - vec2(.72, 1.95) * vec2(max(uCarro.y, .5), max(uCarro.z, .5)); float sd = length(max(e, 0.)) + min(max(e.x, e.y), 0.);
    float g = exp(-max(sd, 0.) * 3.6) * .42 + exp(-abs(sd) * 13.) * .95; c += neon.rgb * neon.a * g * (.40 + 1.0 * .5) * (.35 + .65 * poca + .25); }
  o = vec4(teto(c + vec3(.5, .6, 1.) * extra.y * .05), 1.);
}`];

// ------------------------------------------------------------------ sombra de contato debaixo de cada carro
S.contato = [VCAB + `layout(location=0) in vec2 aP; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; out vec2 vP; out vec2 vM; out float vF;
void main(){ vec2 q = aP * 2. * (iB.xy + .7); float c = cos(iA.z), s = sin(iA.z); vec3 w = vec3(iA.x + q.x * c + q.y * s, .015, iA.y - q.x * s + q.y * c); vP = q; vM = iB.xy; vF = iB.z * nevoa(w.z); gl_Position = projeta(w); }`,
CAB + `in vec2 vP; in vec2 vM; in float vF; out vec4 o; void main(){ vec2 e = abs(vP) - vM + .22; float sd = length(max(e, 0.)) + min(max(e.x, e.y), 0.) - .10; o = vec4(vec3(1. - vF * (1. - smoothstep(-.35, .55, sd))), 1.); }`];

// ------------------------------------------------------------------ gente na calçada
// cada um sorteia cabelo, saia ou casaco, mochila, bolsa e celular; quem está perto vira a cabeça para o seu carro
S.gente = [VCAB + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec4 aC;
layout(location=3) in vec4 iA; layout(location=4) in vec4 iB; layout(location=5) in vec4 iC; // x, y, s, giro | escala, passo, corpo, sorteio | roupa, guarda-chuva
out vec3 vN; out vec4 vC; out vec4 vS; out vec3 vW; out vec3 vK; out vec3 vL; out vec3 vZ;
void main(){
  vec3 p = aP, n = aN; float t = cam.w, h = iB.w, anda = iB.y, gir = iA.w, vai = 0.; int q = int(aC.a * 20. + .5); vec4 v = fract(h * vec4(7.13, 13.7, 23.1, 31.7));
  bool some = (q == 4 && v.x < .55 && v.x >= .35) || (q == 10 && v.x >= .35) || (q == 11 && (v.x < .35 || v.x >= .55)) || (q == 9 && v.y >= .28) || (q == 16 && (v.y < .28 || v.y >= .58)) || (q == 12 && v.z >= .25) || (q == 17 && v.z < .60) || ((q == 13 || q == 14) && v.w >= .42) || (q == 15 && v.w < .42);
  if (anda > .01) { float T = fract(t * anda / 18. + h) * 2., lado = T < 1. ? 1. : -1.; vai = (T < 1. ? T : 2. - T) * 9. - 4.5; gir += lado > 0. ? 0. : 3.14159; vai *= cos(iA.w); }
  float ph = t * 5.4 * (.9 + .2 * h) + h * 40., am = anda > .01 ? .46 : 0., dist = iA.z + vai - cam.z;
  if (q == 1 || q == 2 || q == 7 || q == 8) { float a = sin(ph) * am * (q == 1 || q == 7 ? 1. : -1.), c = cos(a), s = sin(a); vec2 k = vec2(p.y - .88, p.z); p.yz = vec2(k.x * c - k.y * s + .88, k.x * s + k.y * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }
  if (q == 9) p.z += sin(ph) * am * .10 * (.95 - p.y);
  float raj = rajada(dist, h * 5.);
  if (q == 3 || q == 4 || q == 10 || q == 11) { // a cabeça procura o carro
    float dz = jog.y - dist, alvo = atan(jog.x - iA.x, dz) - gir; alvo = mod(alvo + 3.14159, 6.28318) - 3.14159; float g = clamp(alvo, -1.25, 1.25) * smoothstep(48., 20., abs(dz)) * step(fract(h * 91.7), .82) + .25 * sin(t * .4 + h * 30.) * step(.82, fract(h * 91.7)), c = cos(g), s = sin(g); p.xz = vec2(p.x * c + p.z * s, -p.x * s + p.z * c); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c); }
  if (q == 10 || q == 16 || q == 9) p.xz += raj * .10 * (1.6 - p.y);
  if (q == 18) { // a rajada vira o guarda-chuva pelo avesso
    float tt = onda.y - abs(dist - onda.x) / 240., fl = smoothstep(.0, .16, tt) * smoothstep(1.9, 1.2, tt) * step(.42, onda.z) * step(fract(h * 57.1), .6), r = length(p.xz - .06), yb = 1.93 + r * .62; p.y = mix(p.y, yb, fl); n = normalize(mix(n, vec3(-(p.xz - .06) * 1.2, .7).xzy, fl)); p.xz += raj * .06; }
  p.xz += raj * .035 * p.y * (q == 5 || q == 18 ? 1.6 : 1.);
  p.y += abs(cos(ph)) * .025 * step(.01, anda); p.x *= iB.z; p *= iB.x; vL = aP;
  float c = cos(gir), s = sin(gir); p.xz = vec2(p.x * c + p.z * s, -p.x * s + p.z * c); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c);
  float d = iA.z + p.z + vai - cam.z; vW = vec3(iA.x + p.x, iA.y + p.y, d); vN = n; vC = vec4(aC.rgb, float(q)); vK = iC.rgb; vS = vec4(h, faixa(d, 0.).x, d, iC.a); vZ = v.yzw; gl_Position = projeta(vW); if (some || ((q == 5 || q == 18) && iC.a < .05)) gl_Position = vec4(2., 2., 2., 1.);
}`, CAB + FITA + `
in vec3 vN; in vec4 vC; in vec4 vS; in vec3 vW; in vec3 vK; in vec3 vL; in vec3 vZ; out vec4 o; uniform float uDomo;
vec3 pele(float h){ return h < .30 ? vec3(.62, .37, .24) : h < .58 ? vec3(.42, .22, .12) : h < .80 ? vec3(.22, .105, .055) : vec3(.70, .45, .32); }
void main(){
  float L = vS.y, h = vS.x; vec3 n = normalize(vN), v = normalize(vW - vec3(cam.xy, 0.)); if (dot(n, v) > 0.) n = -n; float f = pow(1. - clamp(-dot(v, n), 0., 1.), 3.), lado = sign(vW.x), z = vW.z + extra.x, hw = faixa(vS.z, 0.).y, pas = max(faixa(vS.z, 2.).y, 8.), dzp = (fract(z / pas + .5) - .5) * pas;
  vec3 vit = fita(z, 1.7, lado, 2.8, L), opo = fita(z, 3.5, -lado, 4.6, L); // a vitrine atrás da pessoa e o outro lado da rua
  float tr = max(n.x * lado, 0.), fr = max(-n.x * lado, 0.); vec3 lz = vit * (.85 * tr + .20 + .15 * max(n.y, 0.)) + opo * (.30 * fr + .10) + mix(corA.rgb, corB.rgb, .5 + .5 * n.z) * .05 * (.15 + L) + poste.rgb * poste.a * (.05 + .40 * exp(-dzp * dzp * .05)) * (.30 + .70 * max(n.y, 0.)) * (.2 + .8 * L) + vec3(.5, .6, 1.) * extra.y * .5;
  float dx = vW.x - jog.x, dz = vW.z - jog.y - 2.; lz += facho.rgb * (step(0., dz) * exp(-dx * dx / (8. + dz * dz * .07)) * exp(-max(dz, 0.) / 34.) * 1.5 + farolTras(vW) * .7) * max(-n.z, .12);
  if (uDomo < .5) {
    int q = int(vC.a + .5); vec3 al = vC.rgb; float hc = fract(h * 47.3); vec3 cab = hc < .45 ? vec3(.012, .009, .008) : hc < .70 ? vec3(.05, .025, .012) : hc < .82 ? vec3(.22, .11, .04) : hc < .92 ? vec3(.25, .25, .26) : vec3(.28, .03, .12), pl = pele(fract(h * 19.7));
    if (q == 0 || q == 14 || q == 15) { al = vK * 1.9; float ht = fract(h * 73.); if (ht < .22 && vL.y > .9 && q == 0) al = mix(al, vec3(.55), step(.5, fract(vL.y * 9.))); else if (ht < .40 && q == 0 && vL.z > 0. && length(vec2(vL.x, vL.y - 1.24) * vec2(1., 1.2)) < .075) al = vec3(.7, .65, .6); if (abs(vL.x) < .010 && vL.z > 0. && q == 0 && vZ.x > .5) al *= .35; }
    else if (q == 1 || q == 2) al = vZ.x < .28 && vL.y < .60 ? pl : hc < .4 ? vec3(.035, .045, .085) : hc < .7 ? vec3(.03) : vec3(.12, .10, .075); else if (q == 9) al = vK.brg * 1.8 + .02; else if (q == 16) al = vK * 1.5; else if (q == 4 || q == 10) al = cab; else if (q == 11) al = vK.gbr * 2. + .02; else if (q == 6) al = pl; else if (q == 12 || q == 17) al = vK.grb * 1.4 + .015; else if (q == 7 || q == 8) al = hc < .3 ? vec3(.5) : vec3(.03);
    if (q == 3) { al = pl; if (vL.z > .02) { vec2 e = vec2(abs(vL.x) - .034, vL.y - 1.622); al *= 1. - .92 * (1. - smoothstep(.55, 1., length(e / vec2(.0135, .0095)))); al = mix(al, cab, (1. - smoothstep(.6, 1., length((e - vec2(.002, .021)) / vec2(.020, .0055)))) * .85); al = mix(al, pl * vec3(.75, .32, .30), 1. - smoothstep(.6, 1., length(vec2(vL.x, vL.y - 1.548) / vec2(.024, .0065)))); } if (vZ.z < .42) lz += vec3(.42, .66, 1.) * 1.7 * (max(n.y * -.75 + .45, 0.) + .15) * smoothstep(1.76, 1.52, vL.y) * step(-.02, vL.z); }
    if (vZ.z < .42 && (q == 0 || q == 14 || q == 6 || q == 16)) { vec3 dc = vec3(-.075, 1.37, .29) - vL; float r2 = dot(dc, dc); lz += vec3(.42, .66, 1.) * .024 * smoothstep(-.02, .06, vL.z) / (.02 + r2); } // o celular aceso clareia rosto, mão e peito
    vec3 c = al * lz + vit * f * .16 * (.3 + tr); if (q == 13) c = vL.z < .33 ? vec3(.02) * lz : vec3(.02); if (q == 13 && n.y > .0) c = vec3(.45, .70, 1.) * (1.6 + .5 * step(.5, hu(ivec3(int(h * 999.), int(cam.w * 1.5), 3)))); o = vec4(teto(ar(c, vW, L)), 1.); return; }
  // guarda-chuva: plástico transparente que segura o neon, ou pano escuro
  vec3 r = reflect(v, n); float op = vS.w, W = (sign(r.x) * (hw + 4.2) - vW.x) / (abs(r.x) < .06 ? .06 * sign(r.x + 1e-5) : r.x), y2 = vW.y + r.y * W; vec3 e = fita(z + r.z * W, max(y2, .5), r.x, 2.2, L) * smoothstep(30., 12., y2), br = e * (.12 + 1.0 * f) + vit * f * .45;
  float got = step(.955, hu(ivec3(ivec2(floor(vL.xz * 46.)), 4))) * (1. - smoothstep(12., 36., vW.z)); br += got * (vit + poste.rgb * .3 * L) * .5;
  vec3 pano = mix(vec3(.30), vK, .8) * lz * op * 1.6; float a = clamp(op + f * .30, 0., 1.); o = vec4((pano + br) * nevoa(vW.z), a);
}`];

// ------------------------------------------------------------------ cone de luz debaixo do poste
S.cone = [VCAB + `
layout(location=0) in vec2 aP; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=4) in vec4 iC; out vec2 vP; out vec3 vC; out vec2 vR;
void main(){
  float d = iA.z - cam.z, t = .5 - aP.y, h = iA.y, w = mix(.16 * iA.w, h * .40, t); vec4 c = projeta(vec3(iA.x + aP.x * 2. * w, h * (1. - t), d)); float on = smoothstep(iC.x - .04, iC.x + .04, faixa(d, 0.).x);
  vP = vec2(aP.x * 2., t); vC = iB.rgb * iB.a * on * nevoa(d) * smoothstep(3., 14., d) * smoothstep(210., 120., d) * .030; vR = vec2(iA.x * .1 + aP.x * w * .12, h * (1. - t) * .12 + cam.w * .5);
  if (iB.a < 1.6 || iC.z > .01 || h < 3.5 || d < 3. || d > 210.) c = vec4(2., 2., 2., 1.); gl_Position = c;
}`, CAB + `in vec2 vP; in vec3 vC; in vec2 vR; out vec4 o; uniform sampler2D tRuido; void main(){ float a = 1. - abs(vP.x); a *= a * (3. - 2. * a); float n = texture(tRuido, vR).r; o = vec4(vC * a * (1. - vP.y * .86) * (.35 + 1.3 * n), 0.); }`];

// holofote do helicóptero: o facho no ar e a mancha que ele deixa no chão
S.holofote = [VCAB + `
uniform vec4 uH; uniform vec4 uG; out vec2 vP; out float vD; // de onde sai: x, y, d, força | onde cai: x, d, raio, chão
void main(){ vec2 q = vec2(float(gl_VertexID & 1) * 2. - 1., float(gl_VertexID >> 1)); vP = q; vec4 c;
  if (uG.w > .5) { vec3 p = vec3(uG.x + q.x * uG.z, .03, uG.y + (q.y * 2. - 1.) * uG.z * 1.25); vP = vec2(q.x, q.y * 2. - 1.); c = projeta(p); vD = p.z; }
  else { vec4 A = projeta(uH.xyz), B = projeta(vec3(uG.x, 0., uG.y)); vec2 dir = normalize((B.xy / B.w - A.xy / A.w) * tela.xy + 1e-4); c = q.y < .5 ? A : B; float r = q.y < .5 ? .25 : uG.z; c.xy += vec2(-dir.y, dir.x) * q.x * r * VP[1][1] * vec2(tela.y * tela.z, 1.); vD = c.w; }
  if (vD < 1.) c = vec4(2., 2., 2., 1.); gl_Position = c; }`, CAB + `in vec2 vP; in float vD; out vec4 o; uniform vec4 uH; uniform vec4 uG; uniform sampler2D tRuido; void main(){ if (uG.w > .5) { float r = length(vP); o = vec4(vec3(.85, .93, 1.) * uH.w * (1. - smoothstep(.62, 1., r)) * (.35 + .65 * texture(tRuido, vP * .3 + cam.w * .02).g) * .34 * nevoa(vD), 0.); return; } float a = 1. - abs(vP.x); a *= a * (3. - 2. * a); o = vec4(vec3(.80, .90, 1.) * uH.w * a * (1. - vP.y * .72) * (.4 + 1.1 * texture(tRuido, vec2(vP.x * .15, vP.y * .7 - cam.w * .05)).r) * .085 * nevoa(vD * .6), 0.); }`];

// pingo na lente: guarda para onde a luz desvia
S.gota = [`#version 300 es
precision highp float; layout(location=0) in vec2 aP; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; out vec2 vP; out vec2 vR; // x, y, raio, alongado | força, ângulo, aspecto, -
void main(){ vec2 q = aP * 2.; vP = q; float c = cos(iB.y), s = sin(iB.y); vec2 e = vec2(q.x, q.y * iA.w) * iA.z; e = vec2(e.x * c - e.y * s, e.x * s + e.y * c); vR = vec2(iA.z, iB.x); gl_Position = vec4(iA.x + e.x / iB.z, iA.y + e.y, 0., 1.); }`, `#version 300 es
precision highp float; in vec2 vP; in vec2 vR; out vec4 o; void main(){ float r = length(vP); if (r > 1.) discard; float a = (1. - smoothstep(.80, 1., r)) * vR.y; o = vec4(vP * r * .5 + .5, clamp(vR.x * 12., 0., 1.), a); }`];

// ------------------------------------------------------------------ respingo da chuva no asfalto
S.respingo = [VCAB + `
uniform vec4 uChuva; out vec3 vP; out vec3 vC; out float vK;
void main(){
  int i = gl_InstanceID; vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); float vida = 3.4 + hu(ivec3(i, 2, 8)), t = cam.w * vida + hu(ivec3(i, 1, 6)) * 9., f = fract(t); int g = int(floor(t)) & 1023; vec2 h = vec2(hu(ivec3(i, g, 1)), hu(ivec3(i, g, 2))); vK = i % 2 == 0 ? 1. : 0.;
  float Z = 30., z = mod(h.y * Z - extra.x, Z) + 2.2, x = (h.x - .5) * 24. + cam.x * .6, tam = (.026 + .060 * f) * (.6 + .8 * hu(ivec3(i, 4, 4))); vec4 c = vK > .5 ? projeta(vec3(x + (q.x - .5) * 3.4 * tam, .012, z + (q.y - .5) * 3.4 * tam)) : projeta(vec3(x + (q.x - .5) * .10, q.y * .085 * (.6 + .8 * h.x), z));
  vP = vec3(q.x * 2. - 1., vK > .5 ? q.y * 2. - 1. : q.y, f); vec4 L = faixa(z, 0.); vec3 k = (fita(z + extra.x, 2., -1., 4., L.x) + fita(z + extra.x, 2., 1., 4., L.x)) * .55; k = mix(k, h.x < .5 ? corA.rgb : poste.rgb, .30) + .02; float dx = x - jog.x, dz = z - jog.y - 2.; vC = (k * (.20 + .70 * L.x) + facho.rgb * step(0., dz) * exp(-dx * dx / (3. + max(dz, 0.) * .5)) * .9) * uChuva.x * smoothstep(30., 12., z) * step(abs(x), L.y + 3.) + vec3(.7) * extra.y * .3; gl_Position = c;
}`.replace('uniform vec4 uChuva;', FITA + 'uniform vec4 uChuva;'), CAB + `in vec3 vP; in vec3 vC; in float vK; out vec4 o; void main(){ float f = vP.z, a; if (vK > .5) { float r = length(vP.xy); a = exp(-q2((r - .18 - .72 * f) * 9.)) * (1. - f) * .55 * step(r, 1.); } else { a = 0.; for (int j = 0; j < 4; j++) { float s = float(j) - 1.5, e = .75 + .25 * fract(float(j) * .37 + .2); vec2 d = vP.xy - vec2(s * .55 * f, 3.6 * e * f * (1. - f)); a += exp(-dot(d * vec2(1., .8), d * vec2(1., .8)) * 130.); } a += exp(-q2(vP.x * 9.)) * step(vP.y, 2.6 * f * (1. - f)) * .35 * (1. - f); a *= 1. - f * .7; } o = vec4(vC * a, 0.); }`];

// ------------------------------------------------------------------ carro do jogador
const VCARRO = VCAB + FITA + `out vec3 vLe; out vec3 vLd;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aN; layout(location=7) in float aM; layout(location=6) in float aO; out float vM; out float vO; uniform vec4 uMalha; uniform mat4 uM; uniform vec4 uRoda; uniform vec4 uTipo; // giro, espelha, -, -
out vec3 vL; out vec3 vN; out vec3 vNL; out vec3 vW; out float vAm; uniform vec4 uAmassa; // batida: x, z, força, sorteio
void main(){
  vec3 p = aP * uMalha.w + uMalha.xyz, n = octa(aN); vM = aM; vO = aO; vAm = 0.;
  if (uRoda.w > .5) { float c = cos(uRoda.x), s = sin(uRoda.x); p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); p.x *= uRoda.y; n.x *= uRoda.y; }
  if (uTipo.x > 5.5 && uTipo.x < 6.5) { // quem dirige: a cabeça acompanha o carro ao lado, o ombro acompanha a curva
    vec3 e = vec3(-.355, .955, -.395); float al = p.y > .93 ? uTipo.y * smoothstep(.93, .985, p.y) : 0., c = cos(al), s = sin(al); vec2 q = p.xz - e.xz; p.xz = e.xz + vec2(q.x * c + q.y * s, -q.x * s + q.y * c); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c); p.x += uTipo.z * .22 * smoothstep(.45, 1., p.y); p.y += uTipo.z * (p.x + .355) * .35 * step(p.y, .93); }
  if (uTipo.x > 6.5 && uTipo.x < 7.5 && p.z < .13) { // o cone do alto-falante anda com o grave
    vec2 q = vec2(abs(p.x), p.y); float a = length(q - vec2(.365, .300)) / .24, b = min(length(q - vec2(.560, .700)), length(q - vec2(.300, .700))) / .105; p.z -= mundo.w * (.034 * max(0., 1. - a * a) + .010 * max(0., 1. - b * b)); }
  vL = p; vNL = n;
  if (uAmassa.z > .001) { vec3 q = uRoda.w > .5 ? (uM * vec4(p, 0.)).xyz + vec3(0., .34, 0.) : p, c = vec3(uAmassa.x, .58, uAmassa.y); float r = length((q - c) * vec3(.85, .75, .80)), k = uAmassa.z * exp(-r * r * 1.35); if (uRoda.w < .5) { vec3 dir = normalize(vec3(-c.x * 1.3, -.10, -c.z * .6)); p += dir * k * .42 + (sin(p.yzx * vec3(23., 17., 27.) + uAmassa.w) * .5 + sin(p.zxy * vec3(47., 53., 41.) + uAmassa.w * 2.) * .25) * k * .13; vAm = smoothstep(.02, .22, k); } }
  vec4 w = uM * vec4(p, 1.); vW = w.xyz; vN = mat3(uM) * n; { float lz = faixa(vW.z, 0.).x; vLe = fita(vW.z + extra.x, vW.y + 1.6, -1., 4.4, lz); vLd = fita(vW.z + extra.x, vW.y + 1.6, 1., 4.4, lz); }
  gl_Position = projeta(vW);
}`;
// verniz, metálico, fosco, cromo: tudo sai desta conta
const LATARIA = `
in vec3 vLe; in vec3 vLd; in vec3 vL; in vec3 vN; in vec3 vNL; in vec3 vW; in float vAm; out vec4 o; uniform vec4 uTipo; uniform vec4 uLuz; // lanterna, freio, farol, chuva na lataria | uTipo: peça, metal, -, -
uniform sampler2D tRuido; uniform float uBat; // 1 depois da batida: sobra uma luz fria de cima
float L, hw, tun; vec3 V;
vec3 espelha(vec3 r, float rug, float cur){ if (extra.z > .5) return linhasGaragem(vec3(vW.x, vW.y, vW.z - jog.y), r, cur + rug * .6); return ambienteRua(vW, r, rug, cur, extra.x, hw, L, tun); }
vec3 ambiente(vec3 n){
  if (extra.z > .5) { float ny = max(n.y, 0.); return vec3(.86, .90, 1.) * (.62 * ny * ny + .085 + .30 * q2(max(-n.x * .8 + n.y * .3, 0.)) + .10 * abs(n.z)) + corB.rgb * .15 * q2(max(n.x, 0.)) + corA.rgb * .12 * q2(max(-n.z, 0.)); }
  float z = vW.z + extra.x, pe = hw + 4.2 + vW.x, pd = hw + 4.2 - vW.x, pas = mix(max(faixa(vW.z, 2.).y, 8.), 8., tun), dz = (fract(z / pas + .5) - .5) * pas; vec3 le = vLe, ld = vLd;
  return (le * max(.42 - n.x * .70, 0.) / (1. + pe * pe * .035) + ld * max(.42 + n.x * .70, 0.) / (1. + pd * pd * .035)) * .95 * (1. - tun) + mix(corA.rgb, corB.rgb, .5 + .5 * n.x) * (.07 + .10 * tun) * (.1 + L) + poste.rgb * poste.a * (.05 + .34 * exp(-dz * dz * .030)) * max(n.y * .8 + .2, 0.) * (.25 + .75 * L) + vec3(.5, .6, 1.) * extra.y * .5 * max(n.y, 0.) + facho.rgb * farolTras(vW) * max(-n.z, 0.) * .75;
}
vec3 lataria(vec3 cor, vec3 n, float rug, float f0r, float metal, float largo){
  vec3 r = reflect(V, n); float nv = clamp(-dot(V, n), 0., 1.); f0r = min(.62, f0r * (1. + .85 * (1. - extra.z) * (1. - rug))); float F = f0r + (1. - f0r) * pow(1. - nv, 5.) * (1. - rug * .8); vec3 amb = ambiente(n), esp = espelha(r, rug, length(fwidth(r)));
  if (r.y < 0.) { vec3 ver = vec3(1., .02, .05) * .05 * uLuz.x * smoothstep(-1.9, -2.4, vL.z) * (.4 + L); float b = smoothstep(0., -.25, r.y); esp = extra.z > .5 ? mix(esp, corA.rgb * .02 * (.4 + L) + ver, b) : esp + ver * b; }
  vec3 c = cor * amb * 1.35 + esp * mix(vec3(F), cor * 1.4 + F, metal); c += esp * cor * (.18 + .55 * extra.z) * largo;
  c += uBat * (vec3(.55, .66, 1.) * (cor * .5 + .034) * pow(max(dot(n, normalize(vec3(-.35, .85, -.4))), 0.), 1.5) * .72 + (cor * .8 + .013) * vec3(1., .62, .30) * .42 * max(dot(n, normalize(vec3(.6, .5, .6))), 0.) + vec3(.5, .62, 1.) * pow(max(dot(r, normalize(vec3(-.3, .75, .2))), 0.), 14.) * F * 4.2 + vec3(1., .60, .28) * pow(max(dot(r, normalize(vec3(.75, .30, .45))), 0.), 10.) * F * 1.6);
  return c + neon.rgb * neon.a * exp(-max(vW.y - .10, 0.) * 8.5) * (.05 + .10 * max(-n.y, 0.));
}
vec3 cheia(vec3 cor, vec3 n){ return cor * vec3(.94, .97, 1.) * (.035 + .110 * max(n.y, 0.) + .105 * max(-n.z, 0.)) * (.30 + .70 * L) * (1. - extra.z); }
// água na lataria: conta parada, que é uma lente, e filete que desce na traseira e corre para trás no teto conforme a velocidade
vec3 pingos(vec3 p, vec3 nl, vec3 n, float w, out float cob_){
  vec3 a = abs(nl); bool to = a.y > .55, la = !to && a.x > .55; vec2 q = to ? p.xz : la ? p.zy : p.xy, c = q * 52.; ivec2 id = ivec2(floor(c)); float h = hu(ivec3(id, 5)), k = hu(ivec3(id, 12)), r = (.10 + .34 * k) * step(.38, h); vec2 f = fract(c) - .5 - (vec2(h, k) - .5) * .4; float d = length(f);
  cob_ = (1. - smoothstep(r * .75, r + .05, d)) * (1. - smoothstep(.0030, .0065, w)) * step(.01, r); vec2 t = f / max(r, .05) * .85 * cob_; vec3 e = to ? vec3(t.x, 0., t.y) : la ? vec3(0., t.y, t.x) : vec3(t, 0.);
  float ve = clamp(pose.x / 45., 0., 1.), cr = la ? mix(p.z, p.y, ve) : p.x, ao = to ? -p.z : la ? mix(-p.y, -p.z, ve) : -p.y, vz = to ? .10 + 2.4 * ve : la ? .20 + 1.9 * ve : .22 + .12 * ve, lg = .052; float i = floor(cr / lg), hi = hu(ivec3(int(i) + 700, to ? 1 : la ? 2 : 3, 9)), m = ao * 1.15 - cam.w * vz * (.5 + .8 * hi) + hi * 13.; int j = int(floor(m)); float g = fract(m), tem = step(.64, hu(ivec3(int(i) + 700, j, 17)));
  float cx = (fract(cr / lg) - .5) * lg + .016 * sin(ao * 13. + hi * 40.) * (1. - ve * .6) + (hi - .5) * .020, lw = .0020 + .0052 * smoothstep(.25, .9, g) + w * .35, fi = tem * (1. - smoothstep(lw * .5, lw, abs(cx))) * smoothstep(.0, .35, g) * (1. - smoothstep(.90, .93, g)) * (1. - smoothstep(.010, .022, w)) * clamp(uLuz.w, 0., 1.); float ti = clamp(cx / lw, -1., 1.) * .75 * fi; e += to || !la ? vec3(ti, 0., 0.) : mix(vec3(0., 0., ti), vec3(0., ti, 0.), ve); cob_ = max(cob_, fi);
  return normalize(n + e); }
void prepara(){ vec4 f0 = faixa(vW.z, 0.); L = f0.x; hw = f0.y; tun = faixa(vW.z, 1.).w; V = normalize(vW - vec3(cam.xy, 0.)); }
`;
// uma carroceria por programa: a pele de cada carro entra aqui. Sem 'o', a conta sabe fazer tudo (só os testes usam).
// Com 'o', ela é feita só para o que este carro tem agora: lugar, chapa ou vidro, um acabamento, com ou sem partes pintadas, vinil e adesivo
S.corpo = (k, o) => { const f = corpoFonte(k, o); return [VCARRO, o ? noLugar(f, o.ofi) : f]; };
const corpoFonte = (k, o) => { const g = !o, se = (v, c) => g ? c : v ? c : 'false', vidro = g || o.vidro, chapa = g || !o.vidro; return CAB + AMBIENTE + LATARIA + `#define FAROL facho.rgb
` + FINO.PELE + (k === 'frota' ? FINO.PELE_FROTA : k === 'peca' ? FINO.PELE_PECA : FINO.CARROS[k].pele) + `
uniform vec3 uPinta; uniform vec3 uPinta2; uniform vec4 uAcab; ${k === 'frota' ? 'uniform mat4 uM;' : ''} // flocos, aspereza, pérola, cromo
uniform vec4 uPasse; // 0 chapa, 1 vidro | espelhos quebrados (esq, dir) | lente
uniform vec4 uVidro; // cor e escuro do vidro
uniform vec4 uPisca; uniform vec4 uRaspa; uniform vec4 uTras; uniform vec4 uTroca; uniform vec3 uAntes; uniform vec4 uLente; uniform vec4 uAdes; // tem adesivo, comprimento do carro, volume, - 
uniform vec3 uAdA; uniform vec3 uAdB; uniform sampler2D tPlaca; uniform sampler2D tAdes;
uniform vec4 uAcab2; uniform vec3 uCorB; uniform sampler2D tVinil; uniform float uZona[10]; uniform vec4 uZoG[4]; // acabamento de oficina, segunda cor, vinil em camadas, material de cada parte da lataria
// que parte da lataria é esta: capô, teto, tampa, portas, para-lamas, frente, traseira; por baixo delas, o corte em duas cores
int parte(vec3 p, vec3 nl, float ax){ float c = 0.; float fi = uZoG[3].x; if (uZona[8] > .5 && p.y > fi - .012) c = uZona[8]; if (uZona[7] > .5 && p.y < uZoG[3].z) c = uZona[7]; if (uZona[9] > .5 && p.x < 0.) c = uZona[9]; vec4 A = uZoG[0], B = uZoG[1], D = uZoG[2]; float q = 0.;
  if (nl.y > .30 && p.z > A.x + .02 && p.z < A.y && ax < mix(A.z, A.w, clamp((p.z - D.w) / max(A.y - .05 - D.w, .01), 0., 1.)) && p.y < fi + .10) q = uZona[0];
  else if (nl.y > .42 && p.y > fi + .16 && p.z < B.x + .10 && p.z > B.y - .10) q = uZona[1];
  else if (nl.y > .30 && p.z < B.z - .04 && p.z > B.w && p.y > uZoG[3].y - .16 && ax < uZoG[3].w) q = uZona[2];
  else if (p.z > D.z) q = uZona[5]; else if (p.z < B.w + .02) q = uZona[6];
  else if (abs(nl.x) > .5 && p.y < fi) q = p.z < D.x && p.z > D.y ? uZona[3] : uZona[4];
  return int((q > .5 ? q : c) + .5); }
vec4 adesivo(vec3 p, vec3 nl){ // duas laterais e o topo, numa folha só
  float u = p.z / 5.4 + .5; vec2 q; vec2 g; if (abs(nl.x) > .55) { q = vec2(p.x > 0. ? u : 1. - u, (p.y / 1.35) * .28 + (p.x > 0. ? .72 : .44)); } else q = vec2(u, (.5 - p.x / 2.1) * .44); vec4 t = texture(tAdes, q); return t; }
vec3 gDx, gDy; // passo do pixel na lataria: sem isso a emenda entre a lateral e o topo pontilha
vec4 vinil(vec3 p, vec3 nl){ float u = p.z / 5.4 + .5; if (abs(nl.x) > .55) { float l = p.x > 0. ? 1. : -1.; return textureGrad(tVinil, vec2(l > 0. ? u : 1. - u, clamp(p.y / 1.35, .003, .997) * .28 + (l > 0. ? .72 : .44)), vec2(l * gDx.z / 5.4, gDx.y * .2074), vec2(l * gDy.z / 5.4, gDy.y * .2074)); } return textureGrad(tVinil, vec2(u, (.5 - p.x / 2.1) * .44), vec2(gDx.z / 5.4, -gDx.x * .2095), vec2(gDy.z / 5.4, -gDy.x * .2095)); }
void main(){
  vec3 n = normalize(vN), nl = normalize(vNL), p = vL; gDx = dFdx(vL); gDy = dFdy(vL); vec3 dp = abs(gDx) + abs(gDy); float ax = abs(p.x); gW = min(max(dp.x, max(dp.y, dp.z)) * .8, .05) + .0012;
  gLan = uLuz.x; gFre = uLuz.y; gFar = uLuz.z; gPis = uPisca.xy; cor = uPinta; em = vec3(0.); rug = .02; f0r = .045; junta = fosco = cromo = placa_ = 0.; gPl = vec2(0.); gBri = 0.; gPc = 1.;
  bool verso = !gl_FrontFacing && uTipo.y > .5; if (!verso) pele(p, nl, ax);${k === 'frota' ? ' if (gTem > .5) n = normalize(mat3(uM) * gNor);' : ''}
  prepara();
  if (vAm > .001) { vec3 fc = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(fc, V) > 0.) fc = -fc; n = normalize(mix(n, fc, min(vAm * 1.1, .92))); }
${vidro ? `  ${g ? 'if (uPasse.x > .5) ' : ''}{ // o vidro: reflete a rua por cima e escurece o que está dentro
    if (verso || gV > 0.) discard; float got = 0., emb = 0., trin = 0.; vec3 n0 = n; if (uLuz.w > .05) n = pingos(p, nl, n, gW, got);
    if (uLuz.w > .05 && nl.z < -.05 && abs(nl.x) < .5) { // vidro de trás: limpador varrendo, vapor nas bordas
      vec2 q = vec2(p.x, length(vec2(p.y - uTras.x, p.z - uTras.y))); float ar_ = 1.05 * sin(uTras.w), a0 = atan(q.x, q.y), rr = length(q), var = step(rr, .52) * step(.13, rr) * step(abs(a0), 1.05); n = normalize(mix(n, n0, var * .85)); got *= 1. - var * .85; emb = (1. - var) * smoothstep(.04, .30, q.y) * .045 * min(uLuz.w, 1.) + .085 * smoothstep(-.16, .02, gV) * min(uLuz.w, 1.);
      float br = abs(rr * sin(a0 - ar_)); if (cos(a0 - ar_) > 0. && rr < .53) { float fio = 1. - smoothstep(.0045, .0065 + gW, br); emb = max(emb, fio); if (fio > .4) { o = vec4(vec3(.012) + espelha(reflect(V, n0), .3, .1) * .10, 1.); return; } } }
    if (uAmassa_.z > .01 && nl.z > .1) { vec2 q = vec2(p.x - uAmassa_.x * .55, p.y - 1.02) * vec2(1., 1.3); float r_ = length(q), a_ = atan(q.y, q.x) * 2.55, se = floor(a_), fa = abs(fract(a_) - .5 + .16 * sin(r_ * 31. + se * 5.)), co = abs(fract(r_ * 5.5 + hu(ivec3(int(se) + 20, 3, 3)) * .5) - .5); trin = max(1. - smoothstep(.0, .02 + gW * 2., fa * r_ * .4), (1. - smoothstep(.0, .05 + gW * 9., co)) * step(r_, .55)) * (1. - smoothstep(.35, .95, r_)) + (1. - smoothstep(.02, .09, r_)); trin *= uAmassa_.z; }
    vec3 r = reflect(V, n); float nv = clamp(-dot(V, n), 0., 1.), F = .05 + .95 * pow(1. - nv, 5.); vec3 e = espelha(r, 0., length(fwidth(r))); if (r.y < 0.) e *= smoothstep(-.25, 0., r.y);
    vec3 iris = mix(vec3(1.), .55 + .55 * cos(6.2832 * (nv * 1.1 + vec3(.0, .33, .67)) + p.y * 2.), uPasse.w); float a = uVidro.a + got * .10; a += (1. - a) * F * .5; a = min(1., a + emb * .6 + trin * .55);
    if (nl.z < 0. && abs(nl.x) < .4) a = min(1., a + .35 * (1. - smoothstep(.0012, .0022 + gW * .5, abs(fract(p.y / .034) - .5) * .034)) * step(gV, -.05) * step(-.9, gV)); if (gV < -.9) a = uVidro.a * .45 + F * .5; // desembaçador
    vec3 c = e * (F * 1.15 + uPasse.w * .30 * iris) * mix(vec3(1.), iris, uPasse.w) + uVidro.rgb * ambiente(n) * .8 + e * got * .10 + ambiente(n) * (emb * 1.1 + trin * 1.5) + vec3(.02) * trin; o = vec4(c * nevoa(vW.z), a); return;
  }
` : ''}${chapa ? `  if (ax > .5 && nl.x * p.x > -9. && uPasse.y + uPasse.z > .5) { // retrovisor que já se foi
    float lim = ESPELHO.x; if (ax > lim && p.y > ESPELHO.y && p.y < ESPELHO.z && abs(p.z - ESPELHO.w) < .16 && (p.x < 0. ? uPasse.y : uPasse.z) > .5) discard; }
  if (verso) { // por dentro: forro escuro, lambido pela luz que entra
    vec3 lz = ambiente(vec3(0., 1., 0.)) * .9 + mix(corA.rgb, corB.rgb, .5 - .5 * nl.x) * .14 * (.12 + L); o = vec4(vec3(.050, .047, .054) * lz * (p.y > .75 ? 1. : .5) + neon.rgb * .004, 0.); return; }
  if (gV <= 0. && uTipo.y > .5) discard;
  if (placa_ > 1.5) { float t = smoothstep(.35, .65, textureLod(tPlaca, vec2(gPl.x, gPl.y * .3243), max(0., log2(gW * gPx))).r); float cl = step(.26, dot(cor, vec3(.333))); cor = mix(cor, mix(vec3(.62, .62, .68), vec3(.022), cl), t); em += vec3(.105, .10, .115) * t * max(gLan, .5) * (1. - cl); f0r = mix(f0r, .30, t); if (t > .5) junta = 0.; } else if (placa_ > .5) { vec3 k = textureLod(tPlaca, vec2(gPl.x, .3243 + gPl.y * .6757), max(0., log2(gW * gPx))).rgb; cor = mix(cor, k * .5, gPc); em += k * (.16 + .62 * exp(-(1. - gPl.y) * 2.6)) * max(gLan, .4) * vec3(1., .90, .95) * gPc; f0r = mix(f0r, .02, gPc); }
  // lente das lanternas
  float vid = cob(gV); vec3 pintura = cor; bool pintado = gPint < 0. ? cor == uPinta && cromo < .5 : gPint > .02; vec3 cru = cor; float rug0 = rug, f00 = f0r; float metal = 0., largo = 1.;
  if (pintado) {
    ${g || o.ofi ? `if (uTroca.x > .5) { float bo = uTroca.y + .05 * sin(p.y * 9. + p.x * 5.), lado_ = smoothstep(bo - .02, bo + .02, p.z); cor = mix(cor, uAntes, 1. - lado_); em += (uPinta * .8 + .25) * exp(-q2((p.z - bo) / .035)) * 1.6; }` : ''}
    ${k === 'peca' || (o && !o.zona) ? '#define pz_ 0\n   ' : 'int pz_ = parte(p, nl, ax);'} vec3 tinta = pz_ == 1 ? uCorB : uPinta; if (pz_ == 1) cor = uCorB; float nv = clamp(-dot(V, n), 0., 1.); cor = mix(cor, uPinta2, uAcab.z * smoothstep(.15, .95, 1. - nv)); rug = mix(rug, uAcab.y, step(.001, uAcab.y)); f0r = mix(f0r, .028, step(.1, uAcab.y));
    vec4 ad = ${se(o && o.ades, 'uAdes.x > .5')} ? adesivo(p, nl) : vec4(0.); if (${se(o && o.vol, 'uAdes.z > .5')} && abs(nl.x) > .5 && p.y > .24 && p.y < .74 && abs(p.z) < uAdes.y * .5 - .15) { float k = p.z / .055, id = floor(k), m = step(abs(fract(k) - .5), .30), h = .5 + .5 * sin(id * 1.7 + cam.w * 9.) * sin(id * .63 - cam.w * 5.3); ad.r = m * step((p.y - .26) / .46, .06 + (.10 + .84 * mundo.w) * h); ad.g = ad.r * step(.62, (p.y - .26) / .46); }
    float ca = clamp(ad.r + ad.g, 0., 1.) * (1. - vid); if (ca > .003) { vec3 k = mix(uAdA, uAdB, ad.g / max(ad.r + ad.g, .001)); cor = mix(cor, k * .72, ca); em += k * ca * (.012 + .42 * L * L * (1. - extra.z) + .045 * extra.z); } // película refletiva: acende junto com a cidade
    vec3 fl = texture(tRuido, p.xz * 31. + p.y * 17.).rgb; cor *= 1. + uAcab.x * (fl.b - .45) * 1.6; metal = uAcab.x * .22; largo = 1. + uAcab.x * 2.2; if (uAcab.w > .01) { metal = uAcab.w; f0r = .55; largo = 0.; rug = .0; cor = mix(cor, uPinta * .5 + .45, .75); }
    ${g ? 'if (uAcab2.x > .5)' : o.acab ? '' : 'if (false)'} { ${g ? 'int ta = int(uAcab2.x + .5);' : 'const int ta = ' + (o.acab || 0) + ';'} vec3 an = abs(nl), ru = texture(tRuido, p.xz * .55 + p.y * vec2(.31, .47)).rgb, r2 = texture(tRuido, p.zy * vec2(1.7, 1.9) + p.x * .8).rgb; vec2 pl = plano(p, an); float ko = uAcab2.y;
      if (ta == 1) { cor = tinta * mix(.35, 1.9, pow(nv, 1.4)) * (.9 + .25 * fl.b); metal = .62; f0r = .42; rug = .05; largo = 1.6; }
      else if (ta == 2) { rug = .30; f0r = .055; largo = .7; }
      else if (ta == 3) { float s = texture(tRuido, vec2(pl.x * .35, pl.y * 19.)).g; cor = mix(cor, vec3(.36), .45) * (.78 + .44 * s); metal = .85; f0r = .42; rug = .20 + .14 * s; largo = .6; }
      else if (ta == 4) { float k = smoothstep(.50, .60, ru.r * .62 + r2.g * .30 + .13 * (1. - smoothstep(.2, .75, p.y))); vec3 f = mix(vec3(.17, .052, .016), vec3(.05, .022, .012), r2.b); cor = mix(cor * (.55 + .3 * r2.r), f, k); rug = mix(.42, .85, k); f0r = mix(.035, .012, k); metal = 0.; largo = .4; }
      else if (ta == 5) { tramado(p, an); cor = cor * .50 + cor * tinta * 12.; metal = 0.; largo = 1.; }
      else if (ta == 6) { vec2 q = pl * 34.; float h = hu(ivec3(ivec2(floor(q + texture(tRuido, q * .021).rg * 3.4)) + 300, 7)), k = 1. - smoothstep(.006, .02, gW); cor = vec3(mix(.016, .006 + .040 * h * h, k)) * (vec3(.45) + tinta * 11.); rug = .05; f0r = .045 + .06 * h * k; metal = 0.; largo = 1.; }
      else if (ta == 7) { float br = 0., gr = 0.; for (int k = 0; k < 2; k++) { float es = k == 0 ? 190. : 84., pe_ = k == 0 ? 1. - smoothstep(.0025, .0060, gW) : smoothstep(.0025, .0060, gW) * (1. - smoothstep(.011, .026, gW)) * .8; if (pe_ < .01) continue; vec2 c = pl * es; ivec2 i = ivec2(floor(c)) + 4096; float h1 = hu(ivec3(i, 11 + k)), h2 = hu(ivec3(i, 21 + k)); br += pe_ * pow(.5 + .5 * cos(6.2832 * (h1 * 9. + nv * (2. + 6. * h2) + V.x * 2.6 * h1 + V.y * 1.9 * h2)), 22.) * (1. - smoothstep(.22, .5, length(fract(c) - .5))); gr += pe_ * h2; } cor = tinta * (.70 + .45 * gr); em += (tinta * 2.4 + .22) * br * (.35 + .9 * L); metal = .3; largo = 2.2; }
      else if (ta == 8) { float f = nv * 2.2 + p.z * .35 + p.y * .9 + (ru.r - .5) * .55; cor = mix(vec3(.30), .5 + .5 * cos(6.2832 * (f + vec3(0., .33, .67))), .85) * (.72 + .22 * cos(6.2832 * (f * 2.6 + r2.g * .5))); metal = .75; f0r = .5; rug = .08; largo = .5; }
      else if (ta == 9) { cor = mix(uCorB, tinta, smoothstep(-ko * .30, ko * .30, p.z)); }
      else if (ta == 10) { cor = mix(uCorB, tinta, smoothstep(.30, .92, p.y)); }
      else if (ta == 11) { vec2 q = pl * .42, w_ = texture(tRuido, q * .37).rg - .5; float a_ = texture(tRuido, q * .30 + w_ * .30).r, b_ = texture(tRuido, q * .62 + w_ * .55 + .37).g, c_ = texture(tRuido, q * .22 + w_ * .2 + .6).b; cor = mix(cor, uCorB, clamp((1. - smoothstep(.0, .075, abs(fract(a_ * 3.1 + b_ * .35) - .5))) * .95 + (1. - smoothstep(0., .05, abs(fract(b_ * 2.3 + .2) - .5))) * .5 + smoothstep(.46, .74, c_) * .40, 0., 1.)); }
      else if (ta == 12) { float m = texture(tRuido, pl * .23 + 3.).r + .4 * texture(tRuido, pl * .61).g; cor = m > .82 ? tinta * .32 : m > .66 ? uCorB : m > .54 ? tinta * .62 : tinta; rug = .5; f0r = .03; largo = .6; }
      else if (ta == 13) { float c = floor(p.z * 17. + (an.y > .6 ? p.x * 17. : 0.)), h = hu(ivec3(int(c) + 200, 3, 9)), y = uZoG[3].x - .05 - h * h * .46, w = abs(fract(p.z * 17.) - .5); cor = mix(cor, uCorB, max(step(y, p.y) * step(w, .26 + .24 * smoothstep(.0, .10, p.y - y)), step(uZoG[3].x - .07 - .04 * h, p.y))); }
      else if (ta == 14) { metal = 1.; f0r = .5; rug = .02; largo = 0.; cor = tinta * 1.5 + .10; }
      else if (ta == 15) { rug = .34; f0r = .09; metal = .35; largo = 1.4; cor *= 1. + .5 * (1. - nv); }
      else if (ta == 16) { vec2 q = pl * 13. + texture(tRuido, pl * .7).rg * 1.2, i = floor(q), f = fract(q); float d1 = 9., d2 = 9.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(float(x), float(y)); ivec2 c = ivec2(i + g) + 400; vec2 o_ = vec2(hu(ivec3(c, 1)), hu(ivec3(c, 2))); float d = length(g + o_ - f); if (d < d1) { d2 = d1; d1 = d; } else d2 = min(d2, d); } cor = mix(uCorB, cor, smoothstep(.03, .07 + gW * 9., d2 - d1)); rug = max(rug, .12); }
      else if (ta == 17) { em += tinta * (.30 + .9 * L * L) * (.75 + .25 * mundo.w) * (1. - .6 * extra.z); }
      else if (ta == 18) { float k = clamp((1. - smoothstep(.18, .80, p.y)) * .9 + (r2.r - .5) * .7 + .18 * ru.g, 0., 1.); cor = mix(cor, vec3(.115, .080, .050), k * .85); rug = mix(rug, .8, k); f0r = mix(f0r, .015, k); largo *= 1. - k; }
      else if (ta == 19) { float k = smoothstep(.42, .66, ru.r * .6 + r2.g * .4 + .10 * nl.y); cor = mix(vec3(.42, .17, .07), vec3(.10, .34, .25), k); metal = .7 * (1. - k); f0r = mix(.34, .03, k); rug = mix(.24, .7, k); largo = .5; }
      else { float s = step(.5, fract((p.z * .6 + p.y) * 9.)); rug = mix(rug, .45, s); f0r = mix(f0r, .03, s); cor *= mix(1., .82, s); } }
    if (pz_ > 1) { metal = 0.; largo = 1.; if (pz_ == 2) { cor = vec3(.007); rug = .03; f0r = .05; } else if (pz_ == 3) { cor = vec3(.013); rug = .55; f0r = .03; largo = .4; } else if (pz_ == 4) tramado(p, abs(nl)); else if (pz_ == 5) { vec2 q = plano(p, abs(nl)) * 34.; float h = hu(ivec3(ivec2(floor(q + texture(tRuido, q * .021).rg * 3.4)) + 300, 7)); cor = vec3(.006 + .040 * h * h); rug = .05; f0r = .05 + .05 * h; } else if (pz_ == 6) { cor = vec3(.55, .56, .60); metal = 1.; f0r = .5; rug = .03; largo = 0.; } else { cor = vec3(.155, .160, .168); rug = .62; f0r = .03; } }
    if (${se(o && o.vinil, 'uAdes.w > .5')}) { vec4 vn = vinil(p, nl); vn.a *= 1. - vid; if (vn.a > .004) { vec3 k = vn.rgb / max(vn.a, .001); cor = mix(cor, k * .80, vn.a); metal *= 1. - vn.a * .85; rug = mix(rug, uAcab2.w, vn.a); f0r = mix(f0r, .045, vn.a); largo = mix(largo, 1., vn.a); em += k * vn.a * (.010 + .22 * L * L * (1. - extra.z) + .030 * extra.z); } }
    if (gPint >= 0.) { cor = mix(cru, cor, gPint); rug = mix(rug0, rug, gPint); f0r = mix(f00, f0r, gPint); metal *= gPint; largo = mix(1., largo, gPint); }
  }
  // raspou na grade: tinta arrancada em risco comprido, até aparecer o metal
  if (abs(nl.x) > .45 && vid < .5) { float q_ = p.x < 0. ? uRaspa.x : uRaspa.y; if (q_ > .01) { vec4 k = vec4(texture(tRuido, vec2(p.z * .055 + 3.1, p.y * 4.6)).rgb, texture(tRuido, vec2(p.z * .16, p.y * 13.7)).g); float alto = smoothstep(.36, .44, p.y) * smoothstep(.80, .70, p.y) + .7 * smoothstep(.98, 1.02, p.y) * smoothstep(1.12, 1.08, p.y), m = smoothstep(.72 - .30 * q_, .80 - .30 * q_, k.r * .62 + k.w * .46) * alto, fu = smoothstep(.62 - .28 * q_, .80 - .28 * q_, k.r * .62 + k.w * .46) * alto; cor = mix(cor, cor * .55 + vec3(.055), fu * .8); cor = mix(cor, vec3(.30, .30, .32), m); rug = mix(rug, .42, fu); f0r = mix(f0r, .20, m); metal = mix(metal, .6, m); largo *= 1. - fu; } }
  if (cromo > .5) { cor = vec3(.55, .56, .60); metal = 1.; f0r = .5; rug = .03; largo = 0.; }
  if (uTipo.y < .5) { cor = mix(cor, vec3(.004, .004, .006), vid); f0r = mix(f0r, .075, vid); rug = mix(rug, 0., vid); largo *= 1. - vid; }
  float bor = (1. - smoothstep(.013, .015 + gW, gV)) * step(cromo, .5); cor = mix(cor, vec3(.006), bor); // borracha em volta do vidro
  float got = 0.; if (uLuz.w > .05 && junta < .5) { n = pingos(p, nl, n, gW, got); f0r = mix(f0r, max(f0r, .10), got); cor *= 1. - .35 * got; }
  vec3 c = lataria(cor, n, rug, f0r, metal, largo) + cheia(cor, n) * (1. - metal); c *= 1. - junta * .82; c *= 1. - fosco * .5; c *= smoothstep(-.1, .28, p.y); // ninguém enxerga debaixo do carro
${k === 'peca' ? '  c *= 1. - .94 * vO;\n' : ''}  c += vec3(1., .93, .84) * gBri * (.030 + cor * .5) * max(gLan, .35) * (placa_ > .5 ? 1. - gPc : 1.);
  o = vec4(c + em, 0.);
` : ''}}`.replace(/ESPELHO/g, 'uEspelho').replace(/uAmassa_/g, 'uTrinca').replace('uniform vec4 uPisca;', 'uniform vec4 uPisca; uniform vec4 uEspelho; uniform vec4 uTrinca;'); };

// lente de lanterna e de farol: por fora um plástico liso que reflete a rua; por dentro, a folha de relevo diz a que fundura está cada coisa
S.lente = [VCARRO.replace('layout(location=0) in vec3 aP;', 'layout(location=5) in vec2 aU; out vec2 vU; layout(location=0) in vec3 aP;').replace('vM = aM;', 'vM = aM; vU = aU;'), CAB + AMBIENTE + LATARIA + `
in vec2 vU; in float vM; uniform sampler2D tLn; uniform sampler2D tLc; uniform sampler2D tLe; uniform mat4 uM; uniform vec4 uFolha; // 1/largura e 1/altura da folha em metros, passos do relevo, lado (-1 atrás, 1 na frente). Farol: os canais são o farol, a luz de presença e a seta
uniform vec4 uPisca; uniform vec4 uLente; // tipo da lente, varredura
void main(){
  prepara(); vec3 n = normalize(vN), nl = normalize(vNL), up = mat3(uM) * vec3(0., 1., 0.); float lx = vL.x < 0. ? -1. : 1., at = uFolha.w; vec3 T = normalize(cross(up, n)) * lx * at, B = normalize(up - n * dot(up, n)); if (dot(n, V) > 0.) discard;
  if (vAm > .001) { vec3 fc = normalize(cross(dFdx(vW), dFdy(vW))); if (dot(fc, V) > 0.) fc = -fc; n = normalize(mix(n, fc, min(vAm, .8))); }
  vec2 gx = dFdx(vU), gy = dFdy(vU), tam = vec2(textureSize(tLn, 0)); float lod = max(0., .5 * log2(max(dot(gx * tam, gx * tam), dot(gy * tam, gy * tam)) + 1e-6) - .25); vec3 dp = abs(dFdx(vL)) + abs(dFdy(vL)); float w = min(max(dp.x, max(dp.y, dp.z)) * .8, .05) + .0008;
  // anda para dentro da lanterna até bater em alguma coisa
  vec2 u = vU, du = vec2(dot(V, T), dot(V, B)) / max(-dot(V, n), .28) * .060 * uFolha.xy; float NP = uFolha.z, fundo = 0.; if (NP > .5) { float h0 = textureLod(tLn, vU, lod).b, z0 = 0.; if (h0 > .02) for (float i = 1.; i <= 30.; i++) { if (i > NP) break; float z = i / NP, h = textureLod(tLn, vU + du * z, lod).b; if (h <= z) { float a = h0 - z0, b = z - h, t = a / max(a + b, 1e-4); fundo = mix(z0, z, t); break; } h0 = h; z0 = z; fundo = z; } u = vU + du * fundo; }
  vec4 a = textureLod(tLn, u, lod), c = textureLod(tLc, u, lod), e = textureLod(tLe, u, lod); e *= e * 1.5; vec2 k = a.rg * 2. - 1.; k *= 1. / (1. + lod * .22); vec3 ni = normalize(T * k.x + B * k.y + n * sqrt(max(.04, 1. - dot(k, k)))); float me = c.a, br_ = a.a;
  // lente trocada na oficina
  if (at > 0.) {} else if (uLente.x > .5 && uLente.x < 1.5) { float m = max(c.r, max(c.g, c.b)); c.rgb = mix(c.rgb, vec3(m * 1.05 + .03), .88); } else if (uLente.x > 1.5 && uLente.x < 2.5) { c.rgb *= .16; e *= .55; } else if (uLente.x > 3.5) e.xy *= .25 + 1.1 * smoothstep(.0, .5, abs(fract(abs(vL.x) * 1.3 - cam.w * 1.15) - .5) * 2. - .25);
  // luz: cada canal é uma lâmpada
  float pk = vL.x > 0. ? uPisca.y : uPisca.x, q = e.r * uLuz.x * 3.0 + e.g * max(uLuz.y, 0.) * 7.0; vec3 vm = vec3(1., .014, .036) * q + vec3(1., .42, .30) * .16 * max(q - 1.6, 0.); vm += vec3(1., .33, .02) * e.b * (pk * 7. + .05 * uLuz.x) + vec3(.9, .94, 1.) * e.a * .05 * uLuz.x;
  if (at > 0.) { float f = uLuz.z; vm = facho.rgb * (e.r * f * mix(8., 1.5, extra.z) + e.g * (.5 * uLuz.x + f * mix(3.2, 1.7, extra.z))) + vec3(1., .36, .03) * e.b * (pk * 7. + .55 * uLuz.x); }
  vm += c.rgb * uBat * .10;
  // a caixa por dentro: espelho, plástico, sombra. Junta logo tudo o que vem da folha em três cores, para não carregar a folha até o fim
  { float fun = mix(1., .55, clamp(fundo * 1.6, 0., 1.)), rug = clamp(1.05 - br_ + lod * .10, .02, 1.), curv = .05 + lod * .06; vec3 kd = c.rgb * (1.25 * (1. - me * .8) * fun), ke = (c.rgb * (me * 1.05) + (.035 + .06 * br_ * br_) * (1. - me)) * fun;
    vm += kd * (ambiente(n) * .75 + ambiente(ni) * .45); vec3 r = reflect(V, ni); if (dot(r, n) < .02) { r = reflect(r, n); ke *= .45; } vm += espelha(r, rug, min(.6, length(fwidth(r)) * .6 + curv)) * ke; }
  // a casca de fora
  float got = 0.; vec3 n1 = n; if (uLuz.w > .05) n1 = pingos(vL, nl, n, w, got); float nv = clamp(-dot(V, n1), 0., 1.), Fr = .045 + .955 * pow(1. - nv, 5.); vec3 r1 = reflect(V, n1), e1 = espelha(r1, .02, length(fwidth(r1))); if (r1.y < 0.) e1 *= mix(1., .35, smoothstep(0., -.4, r1.y));
  vec3 o_ = vm * (1. - Fr * .9) + e1 * Fr * 1.25 + e1 * got * .08; o_ *= smoothstep(-.1, .28, vL.y); o = vec4(o_, 0.);
}`];
osDois('lente');

// peças que servem em qualquer carro, em três contas separadas: as rodas, o que vai dentro do carro, e o resto (asa, ponteira, teto, som).
// Cada ramo diz a cor e a matéria de um tipo de peça
const RAMO = {
  1: `{ metal = uAcab.x * .22; largo = 1. + uAcab.x * 2.; rug = max(rug, uAcab.y); if (uAcab.w > .01) { metal = uAcab.w; f0r = .55; cor = mix(cor, uPinta * .5 + .45, .75); largo = 0.; } } // aerofólio na cor do carro`,
  2: `{ rug = .20; n = normalize(n + (texture(tRuido, p.yz * 1.7).rgb - .5) * .16); metal = uTipo.y; f0r = mix(.05, .60, metal); float r = length(p.yz), fundo = max(1. - smoothstep(-.045, .02, p.x), step(.205, r) * (1. - smoothstep(.05, .100, p.x)) * uTipo.z); cor *= mix(1., .10, fundo); f0r *= mix(1., .10, fundo); rug = mix(rug, .5, fundo); em += uCor2 * (1. - fundo) * uTipo.w * (.35 + .65 * step(.6, fract(atan(p.y, p.z) * .7958))); float dis = step(r, .165) * step(p.x, -.052); em += vec3(1., .16, .02) * dis * smoothstep(.45, 1., uLuz.y) * .45; }`,
  3: `{ rug = .22; metal = .85; f0r = .50; float q = uTipo.y; em += uCor2 * (jog.z * .7 + uTipo.z) * (q > 1.5 ? smoothstep(1.02, 1.36, p.y) : smoothstep(.10, .0, p.z)); } // ponteira`,
  4: `{ cor = vec3(.010); rug = .55; f0r = .03; float r = length(p.yz) / max(uTipo.y, .01); if (uTipo.y < .01) r = length(p.yz); cor *= 1. + .6 * step(.62, fract(atan(p.y, p.z) * 11.)) * step(.325, r); if (uTipo.z > .0 && p.x > .02) cor = mix(cor, uTipo.w > .5 ? vec3(.30, .012, .014) : vec3(.36), smoothstep(uTipo.z - .0025, uTipo.z, r) * (1. - smoothstep(uTipo.z + .011, uTipo.z + .0135, r))); if (uPneu.x > .5 && p.x * sign(uPneu.z) > .02) { float R = length(p.yz), r1 = abs(uPneu.z), u = (R - uPneu.y) / (r1 - uPneu.y), an = (atan(p.z, p.y) - uPneu.w) * sign(uPneu.z) * .47746; if (u > 0. && u < 1.) { if (uPneu.x < 2.5) cor = mix(cor, uPneu.x < 1.5 ? vec3(.44) : uCor2 * .8 + .03, texture(tLetra, vec2(fract(an), u)).r); else if (uPneu.x < 3.5) cor = vec3(.40); else cor = mix(cor, uPneu.x < 4.5 ? vec3(.36, .012, .014) : uCor2 * .8 + .03, step(.36, u) * step(u, .64)); } } } // pneu`,
  6: `{ rug = .7; f0r = .03; cor = p.y > 1.075 ? vec3(.10, .012, .015) : p.y > .955 && p.z > -.36 ? vec3(.20, .11, .075) : p.y < .60 ? vec3(.03, .035, .06) : vec3(.045, .045, .055); if (abs(ax - .0) < .0) cor = vec3(0.); } // quem dirige`,
  7: `{ // paredão: caixa forrada, cones e anéis acesos no grave
    cor = vec3(.014); rug = .6; f0r = .03; vec2 q = vec2(ax, p.y); float a = length(q - vec2(.365, .300)), b = min(length(q - vec2(.560, .700)), length(q - vec2(.300, .700))); if (p.z < .13) { if (a < .262) { cor = vec3(.030); rug = .3; f0r = .10; if (a < .085) { cor = vec3(.30); metal = 1.; f0r = .5; rug = .08; } em += uCor2 * exp(-q2((a - .252) * 95.)) * (.5 + 4.5 * mundo.w); } else if (b < .122) { cor = vec3(.05); if (b < .040) { cor = vec3(.42, .28, .08); metal = 1.; f0r = .5; rug = .1; } em += uCor2 * exp(-q2((b - .112) * 120.)) * (.3 + 2.6 * mundo.w); } else if (p.y > .84 && p.y < .95) { cor = vec3(.35, .24, .08); metal = 1.; f0r = .5; } } if (ax > .738 || p.y > .985) { cor = vec3(.30); metal = 1.; f0r = .5; rug = .1; } }`,
  8: `{ cor = vec3(.02); float q = step(.02, p.z) * step(p.y, .20) * step(.030, p.y); float r = length(vec2(abs(ax - .250) - .125, p.y - .120)); if (nl.z > .5 && r < .078) { cor = vec3(.1); em += uCor2 * (cos(r * 160.) * .15 + .85) * 7. * uLuz.z; } else if (r < .092) { cor = vec3(.35); metal = 1.; f0r = .5; } } // luzes de teto`,
  9: `{ cor = vec3(.05); metal = .6; f0r = .3; rug = .2; float r = length(vec2(p.x - .14, p.z + .16)); if (r < .30 && p.y > .055) { cor = vec3(.012); metal = 0.; f0r = .03; rug = .5; if (r < .175) { cor = vec3(.30); metal = 1.; f0r = .5; rug = .15; } } else if (p.x < -.06 && p.z > .05 && p.y > .046) { cor = vec3(.32, .19, .08); metal = 0.; rug = .7; f0r = .02; if (abs(p.y - .145) < .012) cor = vec3(.42, .36, .24); } } // bagageiro`,
  10: `{ if (p.y < .075 && ax > .012) { cor = vec3(.35); metal = 1.; f0r = .5; } else { cor = vec3(.70, .66, .58); f0r = .05; if (abs(p.x) < .006) cor = vec3(.18, .08, .03); float d = p.z * .9 + abs(p.x) * .7; if (d > .30 && d < .62) cor = uCor2 * .6 + .02; if (d > .66 && d < .70) cor = uCor2 * .6 + .02; } } // prancha`,
  11: `{ if (p.y > .052) { cor = vec3(.05); em += uCor2 * 3.0 * (1. + .5 * mundo.w) * (.55 + .45 * step(.05, hu(ivec3(int(cam.w * 9.), 3, 1)))) + vec3(1., .93, 1.) * .9; } else { cor = vec3(.03); metal = .5; } } // FINO no teto`,
  12: `{ // a roda que veio com o carro: centro na cor, borda polida, fundo escuro
    float r = length(p.yz), fun = 1. - smoothstep(uAcab.y - .010, uAcab.y + .010, p.x), lab = smoothstep(uAcab.x - .0015, uAcab.x + .0015, r) * (1. - fun) * uAcab.z; metal = mix(uTipo.y, 1., lab); cor = mix(uPinta, vec3(.62, .63, .67), lab); rug = mix(uAcab.w, .05, lab); f0r = mix(.05, .60, metal); cor *= mix(1., .07, fun); f0r *= mix(1., .07, fun); rug = mix(rug, .6, fun); em += uCor2 * (1. - fun) * uTipo.w * (.35 + .65 * step(.6, fract(atan(p.y, p.z) * .7958))); em += vec3(1., .16, .02) * fun * step(r, uAcab.x * .80) * smoothstep(.45, 1., uLuz.y) * .10; }`,
  13: `{ int m = int(vM + .5); rug = .7; f0r = .025; // interior próprio
    if (m == 40) cor = uPinta; else if (m == 41) cor = uCor2; else if (m == 42) { cor = uAcab.rgb; rug = .55; } else if (m == 43) { cor = vec3(.008); em += uCor3 * .55 + vec3(.10); } else if (m == 44) { cor = vec3(.012); rug = .5; } else if (m == 45) { cor = uPinta * .5 + .05; rug = .3; f0r = .10; } else if (m == 47) { cor = vec3(.34); f0r = .35; rug = .25; } else if (m == 48) { cor = vec3(.008); em += mix(uCor3, vec3(.35, .6, 1.), .6) * .30; } else if (m == 49) { cor = uCor2 * .5 + .10; f0r = .25; rug = .3; } else cor = vec3(.004); }`,
};
const pecas3 = (tipos, dentro) => [VCARRO, CAB + AMBIENTE + LATARIA + `
uniform vec4 uPneu; uniform sampler2D tLetra; uniform vec3 uPinta; uniform vec4 uAcab; uniform vec3 uCor2; uniform vec3 uCor3; in float vM; // segunda cor: neon, fogo ou luz da peça
void main(){
  vec3 n = normalize(vN), nl = normalize(vNL), p = vL; float ax = abs(p.x), tipo = uTipo.x; prepara(); vec3 cor = uPinta, em = vec3(0.); float rug = .05, f0r = .05, metal = 0., largo = 1.;${tipos.includes(2) ? ' if (dot(n, V) > 0. && tipo < 2.5) n = -n;' : ''}
${tipos.map((t, i) => (i ? '  else ' : '  ') + (i < tipos.length - 1 ? `if (tipo < ${t}.5) ` : '') + RAMO[t]).join('\n')}
${dentro ? `  vec3 c = cor * (ambiente(vec3(0., 1., 0.)) * (.35 + .65 * max(n.y, 0.)) * 1.5 + mix(corA.rgb, corB.rgb, .5 + .5 * n.x) * .30 * (.15 + L) + (tipo > 12.5 ? uCor3 : uCor2) * .06) + (tipo > 12.5 ? espelha(reflect(V, n), rug, .1) * f0r * .35 : vec3(0.)); { vec3 lz = vec3(0., 1.16, -.05) - p; float d2 = dot(lz, lz); c += (cor + .012) * vec3(1., .80, .56) * extra.z * 1.25 * max(dot(nl, lz) / sqrt(d2) * .8 + .2, 0.) / (.35 + d2); vec3 lp = vec3(-.355, .82, .40) - p; float d3 = dot(lp, lp); c += (cor + .01) * (tipo > 12.5 ? uCor3 : uCor2) * (1. - extra.z) * .10 * max(dot(nl, lp) / sqrt(d3) * .7 + .3, 0.) / (.05 + d3); if (extra.z < .5) { float bo = 1. - abs(dot(V, n)); c += (fita(vW.z + extra.x + 9., 3., sign(n.x), 4., L) * .9 + poste.rgb * poste.a * .10 * max(n.y, 0.) + vec3(.02)) * bo * bo * (tipo < 6.5 ? 1.15 : .22); } }` : `${tipos.includes(1) ? `  vec3 g = texture(tRuido, p.xz * 5.3 + p.y * 2.1).rgb - .5; float got = smoothstep(.12, .3, g.x + g.y) * uLuz.w * step(tipo, 1.5); n = normalize(n + g * vec3(.55, .2, .55) * got * .5);` : ''}
  vec3 c = lataria(cor, n, rug, f0r, metal, largo * (1. - metal)); if (tipo < 1.5) c += cheia(cor, n) * (1. - metal);`}
  o = vec4(c + em, 0.);
}`];
S.rodas = pecas3([2, 4, 12]); S.extras = pecas3([1, 3, 7, 8, 9, 10, 11]); S.dentro = pecas3([6, 13], 1);
for (const n of ['rodas', 'extras', 'dentro']) osDois(n);

// chama do escape: só no turbo e no estalo quando solta o acelerador
S.fogo = [VCAB + `
uniform vec4 uF; uniform vec4 uG; out vec2 vP; out float vD; // boca x, y, d, tamanho | direção x, y, d, deitada
void main(){ vec2 q = vec2(float(gl_VertexID & 1) * 2. - 1., float(gl_VertexID >> 1)); vec3 e = uG.w > .5 ? vec3(1., 0., 0.) : vec3(0., 1., 0.); if (abs(uG.y) > .6 && uG.w < .5) e = vec3(0., 0., 1.); vec3 p = uF.xyz + uG.xyz * q.y * uF.w + e * q.x * (.060 + .05 * q.y) * (.5 + .5 * uF.w); vP = q; vD = uF.w; gl_Position = projeta(p); }`,
CAB + `in vec2 vP; in float vD; out vec4 o; uniform vec3 uCorF; uniform sampler2D tRuido;
void main(){ float n = texture(tRuido, vec2(vP.x * .12 + .3, vP.y * .35 + cam.w * 3.1)).r, w = mix(.75, .12, vP.y) * (.7 + .8 * n), a = 1. - smoothstep(w * .3, w, abs(vP.x)); a *= (1. - vP.y) * smoothstep(.15, .55, n + .35 * (1. - vP.y)); vec3 c = mix(uCorF, vec3(1., .95, .9), smoothstep(.55, .0, abs(vP.x) + vP.y * .8) * .8); o = vec4(c * a * 5., 0.); }`];

// ------------------------------------------------------------------ trânsito
S.transito = [VCAB + FITA + `out vec3 vLe; out vec3 vLd;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aN; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; layout(location=7) in float aM; out float vM; uniform vec4 uMalha;
out vec3 vL; out vec3 vN; out vec3 vW; out vec4 vB; out vec3 vNL;
void main(){ // iA: x, s relativo, guinada, rolagem | iB: freio, seta, sorteio, apagado
  vec3 p = aP * uMalha.w + uMalha.xyz, n = octa(aN); vL = p; vNL = n; vM = aM;
  float cr = cos(iA.w), sr = sin(iA.w); p.xy = vec2(p.x * cr - p.y * sr, p.x * sr + p.y * cr); n.xy = vec2(n.x * cr - n.y * sr, n.x * sr + n.y * cr);
  float c = cos(iA.z), s = sin(iA.z); p.xz = vec2(p.x * c + p.z * s, -p.x * s + p.z * c); n.xz = vec2(n.x * c + n.z * s, -n.x * s + n.z * c);
  vW = vec3(iA.x + p.x, p.y, iA.y + p.z); vN = n; vB = iB; { float lz = faixa(vW.z, 0.).x; vLe = fita(vW.z + extra.x, vW.y + 1.6, -1., 4.4, lz); vLd = fita(vW.z + extra.x, vW.y + 1.6, 1., 4.4, lz); } gl_Position = projeta(vW);
}`, CAB + AMBIENTE + `
in vec3 vLe; in vec3 vLd; in vec3 vL; in vec3 vN; in vec3 vW; in vec4 vB; in vec3 vNL; out vec4 o; uniform vec4 uTipo; // tipo, meia largura, traseira z, frente z
vec3 luzRua(vec3 n, float L, float hw, float tun){ float z = vW.z + extra.x, pe = hw + 4.2 + vW.x, pd = hw + 4.2 - vW.x, pas = mix(max(faixa(vW.z, 2.).y, 8.), 8., tun), dz = (fract(z / pas + .5) - .5) * pas; vec3 le = vLe, ld = vLd;
  return (le * max(.42 - n.x * .70, 0.) / (1. + pe * pe * .035) + ld * max(.42 + n.x * .70, 0.) / (1. + pd * pd * .035)) * .95 * (1. - tun) + mix(corA.rgb, corB.rgb, .5 + .5 * n.x) * (.06 + .09 * tun) * (.12 + L) + poste.rgb * poste.a * (.05 + .34 * exp(-dz * dz * .030)) * max(n.y * .8 + .2, 0.) * (.3 + .7 * L) + vec3(.5, .6, 1.) * extra.y * .5 * max(n.y, .15); }
// placa: quatro números sorteados por carro, com a moldura e a luzinha de cima
uniform sampler2D tNum;
vec3 placaRua(vec2 q, float h, float w){ // q de 0 a 1
  vec3 c = vec3(.80, .77, .80); vec2 e = min(q, 1. - q) * vec2(.36, .12); if (min(e.x, e.y) < .006) return vec3(.10, .08, .16); if (q.y > .70) { float t = textureLod(tNum, vec2(.02 + .96 * clamp((q.x - .28) / .44, 0., 1.), .02 + .22 * (q.y - .70) / .26), max(0., log2(w * 700.))).r; return mix(c, vec3(.10, .08, .18), t * step(.28, q.x) * step(q.x, .72)); }
  float u = (q.x - .07) / .86 * 5.; int i = int(floor(u)); if (u < 0. || u > 5. || q.y < .07) return c; float n_ = i == 2 ? 10. : floor(fract(h * (i == 0 ? 97.3 : i == 1 ? 193.7 : i == 3 ? 389.1 : 771.9)) * 10.); vec2 g = vec2((n_ + .06 + .88 * fract(u)) / 11., .28 + .70 * (q.y - .07) / .63); float t = textureLod(tNum, g, max(0., log2(w * 700.))).r; return mix(c, vec3(.10, .08, .18), t); }
uniform sampler2D tCor; uniform vec4 uTaxi;
float gW;
float cx_(vec2 p, vec2 c, vec2 h, float r){ vec2 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
// por dentro do vidro de trás: o para-brisa claro lá na frente, encosto, cabeça de quem vai, celular aceso no painel ; no vidro, um adesivo
vec3 cabine(vec3 p, vec3 v, vec4 j, float h, float L, inout float fosca){ // j: base e alto do vidro, meia largura, distância até o banco
  vec2 r = v.xy / max(v.z, .25), a = p.xy + r * j.w, b = p.xy + r * (j.w + .95); float w = gW * 1.6 + .004, m = (j.x + j.y) * .5, g2 = fract(h * 7.3), y1 = j.y + .03;
  float claro = smoothstep(j.x + .00, j.x + .10, b.y) * smoothstep(y1 + .04, y1 - .10, b.y) * smoothstep(j.z + .03, j.z - .12, abs(b.x)); vec3 c = (fita(vW.z + extra.x + 26., 3., -1., 5., L) + fita(vW.z + extra.x + 26., 3., 1., 5., L)) * .10 * claro + (corA.rgb * .6 + corB.rgb * .4) * .030 * (.15 + L) * claro;
  float ce = h * 13. + cam.w * .3, bal = .012 * sin(ce * 3.1), d = length((a - vec2(-.35 + bal, m + .02)) * vec2(1., .86)) - .098; d = min(d, length(max(abs(a - vec2(-.35, m - .26)) - vec2(.14, .12), 0.)) - .10); float e = length(max(abs(a - vec2(-.35, m - .04)) - vec2(.07, .035), 0.)) - .04; e = min(e, length(max(abs(a - vec2(.35, m - .04)) - vec2(.07, .035), 0.)) - .04);
  if (g2 > .52) { d = min(d, length((a - vec2(.35 - bal, m - .005)) * vec2(1., .86)) - .094); d = min(d, length(max(abs(a - vec2(.35, m - .28)) - vec2(.13, .12), 0.)) - .10); } d = min(d, e); c *= smoothstep(-w, w, d);
  // celular no painel: mapa aceso, com a rota
  if (fract(h * 29.7) < .62) { vec2 q = (b - vec2(.02 + .10 * fract(h * 3.7), j.x + .115)) / vec2(.044, .080); float k = max(abs(q.x), abs(q.y)); vec3 t = fract(h * 11.) < .6 ? mix(vec3(.10, .16, .20), vec3(.10, .55, 1.), smoothstep(.34, .16, abs(q.x - .5 * sin(q.y * 2.4 + h * 20.)))) : vec3(.75, .80, .95) * (.35 + .65 * step(.2, fract(q.y * 3.))); c += (t * 1.5 * smoothstep(1. + w * 14., 1. - w * 14., k) + vec3(.12, .30, .55) * .22 * exp(-dot(q, q) * .22)) * smoothstep(-w, w, d); }
  // adesivo colado por fora, no canto de baixo
  float s = fract(h * 53.9); fosca = 0.; vec2 q = p.xy - vec2((fract(h * 17.) < .5 ? -1. : 1.) * (j.z - .15), j.x + .075); w = gW;
  if (s < .20) { float f = 9.; for (int i = 0; i < 4; i++) { float al = i == 0 ? 1. : i == 1 ? .92 : i == 2 ? .66 : .55, x = q.x - (float(i) - 1.5) * .047; f = min(f, length(vec2(x, q.y - .055 * al + .02)) - .0115 * al); f = min(f, length(max(abs(vec2(x, q.y + .022 - .020 * al)) - vec2(.006, .017) * al, 0.)) - .006); } fosca = 1. - smoothstep(-w, w, f); c = mix(c, vec3(.55) * (.10 + .30 * L), fosca); }
  else if (s < .34) { float f = abs(q.x) + abs(q.y) - .062; fosca = 1. - smoothstep(-w, w, f); vec3 t = mix(vec3(.62, .42, .02), vec3(.02), smoothstep(.0, w, .008 - abs(f + .012))); t = mix(t, vec3(.02), 1. - smoothstep(0., w, length(q - vec2(0., .010)) - .015)); t = mix(t, vec3(.02), 1. - smoothstep(0., w, length(max(abs(q + vec2(0., .020)) - vec2(.012, .004), 0.)) - .005)); c = mix(c, t * (.12 + .4 * L), fosca); }
  else if (s < .48) { float f = length(q) - .048; fosca = 1. - smoothstep(-w, w, f); vec3 t = mix(h < .5 ? vec3(.60, .02, .10) : vec3(.05, .30, .50), vec3(.70), smoothstep(w, -w, abs(length(q) - .030) - .006)); c = mix(c, t * (.12 + .4 * L), fosca); }
  else if (s < .56) { float f = max(abs(q.y) - .012, abs(q.x) - .11); fosca = 1. - smoothstep(-w, w, f); c = mix(c, vec3(.65) * step(.25, fract(q.x * 31. + step(0., q.y) * .4)) * (.10 + .35 * L), fosca); }
  return c; }
float bx(vec2 p, vec2 c, vec2 h, float r){ float w = gW; return 1. - smoothstep(-w, w, cx_(p, c, h, r)); }
float lin(float d){ return 1. - smoothstep(.004, .009 + gW, abs(d)); }
void main(){
  vec3 n = normalize(vN), nl = normalize(vNL), p = vL, v = normalize(vW - vec3(cam.xy, 0.)), dp = fwidth(vL); gW = max(dp.x, max(dp.y, dp.z)) * .8 + .002; int t = int(uTipo.x + .5); float ax = abs(p.x), h = vB.z;
  vec4 f0 = faixa(vW.z, 0.); float L = f0.x, hw = f0.y, tun = faixa(vW.z, 1.).w, vivo = 1. - vB.w;
  // cores de carro de rua: quase tudo preto, prata, branco; um ou outro colorido
  vec3 cor = h < .34 ? vec3(.010) : h < .58 ? vec3(.10, .10, .11) : h < .76 ? vec3(.30, .30, .31) : h < .85 ? vec3(.16, .010, .012) : h < .93 ? vec3(.012, .03, .10) : vec3(.02, .06, .04);
  vec3 em = vec3(0.); float vidro = 0.; bool tr = nl.z < -.45 && p.z < uTipo.z + .5, fr = nl.z > .35 && p.z > uTipo.w - .7, la = abs(nl.x) > .5; vec2 q = vec2(ax, p.y);
  float lan = 0., luzf = 0., pis = 0.; vec3 verm = vec3(1., .012, .035);
  if (t <= 2) { // sedã, táxi, hatch
    if (t == 1) cor = vec3(.34, .33, .30);
    float y1 = t == 2 ? 1.08 : 1.06, y2 = t == 2 ? 1.45 : 1.38; vidro = la && p.z > -1.75 && p.z < 1. ? step(y1, p.y) * step(p.y, y2) * (1. - bx(vec2(p.z, p.y), vec2(-.35, 1.2), vec2(.045, .3), .01)) : 0.; if (abs(nl.z) > .2 && p.y > y1 - .02 && p.y < y2 + .02 && ax < .70) vidro = 1.;
    if (tr) { float forma = h < .5 ? bx(q, vec2(.66, .80), vec2(.155, .062), .02) : bx(q, vec2(.735, .80), vec2(.075, .115), .03); lan = forma; pis = bx(q, vec2(.55, .80), vec2(.05, .04), .01);
      { vec2 pq = (vec2(p.x, p.y - (t == 2 ? .66 : .74)) / vec2(.40, .11)) + .5; if (pq.x > 0. && pq.x < 1. && pq.y > 0. && pq.y < 1.) { vec3 pk = placaRua(pq, h, gW); cor = pk * .5; em += pk * (.05 + .30 * exp(-(1. - pq.y) * 2.4)) * vivo; } } }
    if (fr) luzf = bx(q, vec2(.62, .66), vec2(.17, .055), .03);
    // emendas, para-choque, terceira luz de freio e quem vai dentro
    float jt = 0., alt = t == 2 ? 1.02 : 1.0, B = t == 2 ? -.34 : -.36; if (tr && p.y < alt + .03) { jt = max(lin(cx_(q, vec2(0., t == 2 ? .80 : .895), vec2(t == 2 ? .60 : .585, t == 2 ? .24 : .150), .05)), lin(p.y - .555)); if (p.y < .400) cor = vec3(.012); em += verm * bx(q, vec2(.60, .478), vec2(.085, .010), .004) * .22 * vivo; cor = mix(cor, vec3(.40), bx(q, vec2(0., t == 2 ? .735 : .812), vec2(.24, .007), .003)); }
    if (la && p.y < 1.05) { jt = max(max(lin(p.z - B), lin(p.z - .74)), lin(p.z - (t == 2 ? -1.05 : -1.12))) * step(.30, p.y); jt = max(jt, lin(p.y - .30)); jt = max(jt, .6 * lin(p.y - .70)); cor = mix(cor, vec3(.30), bx(vec2(p.z, p.y), vec2(B + .16, .86), vec2(.075, .011), .005) + bx(vec2(p.z, p.y), vec2(-1.0 + .16, .86), vec2(.075, .011), .005) * step(float(t), 1.5)); }
    cor *= 1. - .78 * jt * (1. - vidro); em += verm * bx(q, vec2(0., t == 2 ? 1.425 : 1.115), vec2(.13, .010), .004) * vB.x * 5. * vivo * step(nl.z, -.1);
    if (vidro > .5 && nl.z < -.1 && p.z < 0.) { float fo; em += cabine(p, v, t == 2 ? vec4(1.08, 1.45, .66, .95) : vec4(1.06, 1.38, .66, 1.25), h, L, fo) * vivo; }
  } else if (t == 3) { vidro = (la && p.z > .55 && p.z < 1.75) || (nl.z > .15 && p.y > 1.2 && p.y < 1.98 && ax < .78) || (tr && ax < .72 && p.y > 1.25 && p.y < 1.85) ? step(1.22, p.y) * step(p.y, 1.95) : 0.; cor = h < .6 ? vec3(.32) : vec3(.05);
    if (tr) { lan = bx(q, vec2(.80, 1.02), vec2(.055, .20), .02); { vec2 pq = (vec2(p.x, p.y - .62) / vec2(.40, .11)) + .5; if (pq.x > 0. && pq.x < 1. && pq.y > 0. && pq.y < 1.) { vec3 pk = placaRua(pq, h, gW); cor = pk * .5; em += pk * (.05 + .30 * exp(-(1. - pq.y) * 2.4)) * vivo; } } float jt = max(lin(p.x) * step(.44, p.y), max(lin(cx_(q, vec2(0., 1.20), vec2(.74, .74), .06)), lin(p.y - 1.10) * step(ax, .74))); cor *= 1. - .78 * jt; if (p.y < .46) cor = vec3(.012); cor = mix(cor, vec3(.02), bx(q, vec2(.10, 1.02), vec2(.05, .014), .006)); em += verm * bx(q, vec2(0., 1.985), vec2(.12, .010), .004) * vB.x * 5. * vivo; } if (la && p.y < 1.9) { float jt = max(max(lin(p.z - .50), lin(p.z - 1.52)), lin(p.z + .72)) * step(.34, p.y); jt = max(jt, lin(p.y - 1.10) * step(p.z, .50)); jt = max(jt, lin(p.y - .34)); cor *= 1. - .78 * jt; } if (fr) luzf = bx(q, vec2(.66, .84), vec2(.15, .09), .04);
  } else if (t == 4) { // caminhão-baú: faixa refletiva e luzinhas no topo
    cor = p.z < 2.1 && p.y > .85 ? (h < .5 ? vec3(.26, .26, .27) : vec3(.10, .11, .16)) : vec3(.02); if (p.z > 2.2 && p.y > 1.55 && p.y < 2.35) vidro = 1.;
    if (tr || (nl.z < -.45 && p.z < -4.)) { lan = bx(q, vec2(.86, .53), vec2(.15, .05), .02); float faixinha = step(.40, p.y) * step(p.y, .64) * step(ax, .66); em += mix(vec3(.55), vec3(.8, .02, .02), step(.5, fract(p.x * 3.))) * faixinha * .10 * vivo;
      float topo = exp(-q2(length(vec2(fract(p.x * 1.6 + .5) - .5, (p.y - 3.24) * 1.6)) * 14.)); em += verm * topo * 5. * vivo; float porta = max(1. - smoothstep(.006, .016, abs(p.x)), max(lin(p.y - 3.18), lin(ax - 1.09)) * .8); cor *= 1. - .7 * porta; float tr_ = bx(q, vec2(.10, 1.9), vec2(.016, 1.0), .008) + bx(q, vec2(.60, 1.9), vec2(.016, 1.0), .008); cor = mix(cor, vec3(.16), clamp(tr_, 0., 1.)); vec2 k = vec2((p.x + .98) / 1.96, (p.y - 1.06) / .49); if (k.x > 0. && k.x < 1. && k.y > 0. && k.y < 1.) { vec3 av = texture(tCor, mix(uTaxi.xy, uTaxi.zw, k)).rgb; float dx_ = vW.x - jog.x, dz_ = vW.z - jog.y - 2.; cor = av * .5; em += av * (.05 + .16 * L + .5 * step(0., dz_) * exp(-dx_ * dx_ / 5.) * exp(-max(dz_, 0.) / 22.)) * vivo; } }
    if (la && p.y > .8 && p.y < .98) em += vec3(1., .45, .04) * exp(-q2((fract(p.z * .5) - .5) * 2. / .06)) * 1.6 * vivo * step(p.z, 2.);
    if (fr) luzf = bx(q, vec2(.78, .82), vec2(.17, .09), .03);
  } else if (t == 5) { // ônibus: gente indo para casa
    cor = p.y < 1.2 ? (h < .5 ? vec3(.02, .05, .20) : vec3(.20, .02, .03)) : vec3(.28);
    if (la && p.y > 1.38 && p.y < 2.55 && ax > 1.) { float u = p.z / 1.32; float jan = step(.05, fract(u)) * step(fract(u), .95); vidro = 1.; 
      // por dentro: passageiro na janela, barra no corredor, janelas do outro lado, luz no teto
      float se = n.x * nl.x > 0. ? 1. : -1.; vec2 rb = vec2(v.z * se, v.y) / max(abs(v.x), .14), b1 = vec2(p.z, p.y) + rb * .36, b2 = vec2(p.z, p.y) + rb * 1.15, b3 = vec2(p.z, p.y) + rb * 2.2; float u1 = b1.x / 1.32, g = hu(ivec3(int(floor(u1)), int(h * 999.), 3)), dx = (fract(u1) - .5) * 1.32 - .10 + (g - .7) * .25; vec3 li = vec3(1., .92, .78), int_ = li * (.15 + .12 * smoothstep(1.2, 2.6, b3.y)) * (1. - .80 * step(.08, fract(b3.x / 1.32)) * step(1.45, b3.y) * step(b3.y, 2.45));
      if (b3.y > 2.62) { float tt = (2.62 - p.y) / max(rb.y, .01); int_ = li * (.30 + 1.5 * step(abs(tt - 1.1), .16) * step(.1, fract((p.z + rb.x * tt) / 1.6))); } int_ = mix(int_, vec3(.42, .30, .06), 1. - smoothstep(.012, .024, abs((fract(b2.x / 1.9) - .5) * 1.9)));
      float cab = length(vec2(dx, (b1.y - 1.84) * .86)) - .104, omb = length(max(abs(vec2(dx, b1.y - 1.42)) - vec2(.09, .15), 0.)) - .10; int_ = mix(int_, vec3(.022, .018, .026) + li * .05 * smoothstep(.0, -.06, min(cab, omb)), step(.34, g) * (1. - smoothstep(-.004, .016, min(cab, omb)))); em += int_ * jan * vivo * 1.35; }
    if (nl.z < -.45) { lan = bx(q, vec2(1.06, .98), vec2(.07, .20), .03); float vt = bx(q, vec2(0., 2.15), vec2(.95, .42), .08); vidro = max(vidro, vt); em += vec3(1., .9, .75) * vt * .16 * vivo; { float gd = bx(q, vec2(0., 1.12), vec2(.62, .20), .02) * step(.45, fract(p.y * 21.)); cor = mix(cor, vec3(.006), gd); float jt = max(lin(cx_(q, vec2(0., 1.12), vec2(.70, .27), .03)), lin(p.y - .74)); cor *= 1. - .75 * jt; if (p.y < .60) cor = vec3(.014); { vec2 pq = (vec2(p.x, p.y - .66) / vec2(.40, .11)) + .5; if (pq.x > 0. && pq.x < 1. && pq.y > 0. && pq.y < 1.) { vec3 pk = placaRua(pq, h, gW); cor = pk * .5; em += pk * (.05 + .30 * exp(-(1. - pq.y) * 2.4)) * vivo; } } } em += vec3(1., .42, .05) * bx(q, vec2(0., 2.78), vec2(.62, .12), .02) * (.4 + .6 * step(.5, hu(ivec3(int(p.x * 26.), int(p.y * 26.), 8)))) * 1.6 * vivo; }
    if (fr) { luzf = bx(q, vec2(.92, .80), vec2(.16, .10), .04); if (p.y > 1.2 && p.y < 2.6) vidro = 1.; }
  } else { cor = p.y > .88 && p.z < -.42 && ax < .26 ? (h < .5 ? vec3(.30, .015, .02) : vec3(.03, .10, .05)) : p.y > 1.48 ? vec3(.22) : vec3(.014);
    if (nl.z < -.3) { em += verm * exp(-q2(length(vec2(p.x, p.y - .80)) * 16.)) * step(p.z, -.55) * 5. * (.6 + vB.x) * vivo; float fx_ = step(.93, p.y) * step(p.y, .985) * step(ax, .22) * step(p.z, -.8); em += vec3(.7, .7, .75) * fx_ * .16 * vivo; }
    if (nl.z > .2 && p.z > .5 && p.y > .85 && p.y < 1.02) luzf = 1.;
  }
  if (la && ax > uTipo.y - .07 && t < 6) { vec4 rd = t < 2 ? vec4(-1.36, 1.38, .32, 0.) : t == 2 ? vec4(-1.22, 1.20, .30, 0.) : t == 3 ? vec4(-1.45, 1.50, .33, 0.) : t == 4 ? vec4(-3.0, 3.0, .48, -1.95) : vec4(-3.4, 3.1, .49, 0.); float dr = min(length(vec2(p.z - rd.x, p.y - rd.z)), length(vec2(p.z - rd.y, p.y - rd.z))); if (rd.w != 0.) dr = min(dr, length(vec2(p.z - rd.w, p.y - rd.z))); float rr = dr / rd.z; if (rr < 1.03) { cor = rr > .66 ? vec3(.010) : mix(vec3(.05), vec3(.30), step(.62, rr) + step(rr, .24)); } }
  if (t < 6) {
    if (fract(h * 41.3) < .09 && p.x > 0.) lan *= .04; // uma lanterna queimada
    em += verm * lan * (1.5 + 5.5 * vB.x) * vivo + vec3(1., .5, .45) * lan * lan * (.25 + 1.1 * vB.x) * vivo; em += verm * lan * .02;
    float lado = vB.y > 0. ? 1. : -1.; if (abs(vB.y) > .5 && sign(p.x) == lado) { float pp = max(pis, lan * .9) + (la ? bx(vec2(p.z, p.y), vec2(uTipo.w - .75, .72), vec2(.07, .035), .02) : 0.); if (fr) pp = max(pp, luzf); em = mix(em, vec3(1., .36, .02) * 6., pp * step(.42, fract(cam.w * 1.9))); }
  }
  em += vec3(.90, .94, 1.) * luzf * 9. * vivo;
  cor = mix(cor, vec3(.004), vidro); float r_ = .05;
  vec3 r = reflect(v, n); float nv = clamp(-dot(v, n), 0., 1.), F = mix(.045, .07, vidro) + .95 * pow(1. - nv, 5.);
  if (p.y < .34 && la) { cor *= .3; F *= .3; }
  vec3 esp = ambienteRua(vW, r, r_, length(fwidth(r)), extra.x, hw, L, tun);
  vec3 amb = luzRua(n, L, hw, tun);
  // farol do jogador batendo na traseira: é ele que mostra quem está na frente
  float dx = vW.x - jog.x, dz = vW.z - jog.y - 2.; float far = step(0., dz) * exp(-dx * dx / (3.5 + dz * dz * .035)) * exp(-max(dz, 0.) / 30.); amb += facho.rgb * far * max(-n.z, .0) * 1.15;
  vec3 c = cor * amb + esp * F * 1.05 + esp * cor * .15; c *= smoothstep(-.05, .32, p.y);
  o = vec4(ar(c + em, vW, L), 1.);
}`];

S.transitoPele = k => [S.transito[0], CAB + AMBIENTE + `
in vec3 vLe; in vec3 vLd; in vec3 vL; in vec3 vN; in vec3 vW; in vec4 vB; in vec3 vNL; out vec4 o; uniform vec4 uTipo;
vec3 luzRua(vec3 n, float L, float hw, float tun){ float z = vW.z + extra.x, pe = hw + 4.2 + vW.x, pd = hw + 4.2 - vW.x, pas = mix(max(faixa(vW.z, 2.).y, 8.), 8., tun), dz = (fract(z / pas + .5) - .5) * pas; vec3 le = vLe, ld = vLd;
  return (le * max(.42 - n.x * .70, 0.) / (1. + pe * pe * .035) + ld * max(.42 + n.x * .70, 0.) / (1. + pd * pd * .035)) * .95 * (1. - tun) + mix(corA.rgb, corB.rgb, .5 + .5 * n.x) * (.06 + .09 * tun) * (.12 + L) + poste.rgb * poste.a * (.05 + .34 * exp(-dz * dz * .030)) * max(n.y * .8 + .2, 0.) * (.3 + .7 * L) + vec3(.5, .6, 1.) * extra.y * .5 * max(n.y, .15); }
// placa: quatro números sorteados por carro, com a moldura e a luzinha de cima
uniform sampler2D tNum;
vec3 placaRua(vec2 q, float h, float w){ // q de 0 a 1
  vec3 c = vec3(.80, .77, .80); vec2 e = min(q, 1. - q) * vec2(.36, .12); if (min(e.x, e.y) < .006) return vec3(.10, .08, .16); if (q.y > .70) { float t = textureLod(tNum, vec2(.02 + .96 * clamp((q.x - .28) / .44, 0., 1.), .02 + .22 * (q.y - .70) / .26), max(0., log2(w * 700.))).r; return mix(c, vec3(.10, .08, .18), t * step(.28, q.x) * step(q.x, .72)); }
  float u = (q.x - .07) / .86 * 5.; int i = int(floor(u)); if (u < 0. || u > 5. || q.y < .07) return c; float n_ = i == 2 ? 10. : floor(fract(h * (i == 0 ? 97.3 : i == 1 ? 193.7 : i == 3 ? 389.1 : 771.9)) * 10.); vec2 g = vec2((n_ + .06 + .88 * fract(u)) / 11., .28 + .70 * (q.y - .07) / .63); float t = textureLod(tNum, g, max(0., log2(w * 700.))).r; return mix(c, vec3(.10, .08, .18), t); }
#define FAROL vec3(.90, .94, 1.)
${k === 'frota' ? '#define LOTE\nuniform vec3 uFab;' : '#define LEVE\n#define uSemCapo 0.'}
` + FINO.PELE + (k === 'frota' ? FINO.PELE_FROTA : FINO.CARROS[k].pele) + `
// por dentro do vidro de trás: o para-brisa claro lá na frente, encosto, cabeça de quem vai, celular aceso no painel ; no vidro, um adesivo
vec3 cabine(vec3 p, vec3 v, vec4 j, float h, float L, inout float fosca){ // j: base e alto do vidro, meia largura, distância até o banco
  vec2 r = v.xy / max(v.z, .25), a = p.xy + r * j.w, b = p.xy + r * (j.w + .95); float w = gW * 1.6 + .004, m = (j.x + j.y) * .5, g2 = fract(h * 7.3), y1 = j.y + .03;
  float claro = smoothstep(j.x + .00, j.x + .10, b.y) * smoothstep(y1 + .04, y1 - .10, b.y) * smoothstep(j.z + .03, j.z - .12, abs(b.x)); vec3 c = (fita(vW.z + extra.x + 26., 3., -1., 5., L) + fita(vW.z + extra.x + 26., 3., 1., 5., L)) * .10 * claro + (corA.rgb * .6 + corB.rgb * .4) * .030 * (.15 + L) * claro;
  float ce = h * 13. + cam.w * .3, bal = .012 * sin(ce * 3.1), d = length((a - vec2(-.35 + bal, m + .02)) * vec2(1., .86)) - .098; d = min(d, length(max(abs(a - vec2(-.35, m - .26)) - vec2(.14, .12), 0.)) - .10); float e = length(max(abs(a - vec2(-.35, m - .04)) - vec2(.07, .035), 0.)) - .04; e = min(e, length(max(abs(a - vec2(.35, m - .04)) - vec2(.07, .035), 0.)) - .04);
  if (g2 > .52) { d = min(d, length((a - vec2(.35 - bal, m - .005)) * vec2(1., .86)) - .094); d = min(d, length(max(abs(a - vec2(.35, m - .28)) - vec2(.13, .12), 0.)) - .10); } d = min(d, e); c *= smoothstep(-w, w, d);
  // celular no painel: mapa aceso, com a rota
  if (fract(h * 29.7) < .62) { vec2 q = (b - vec2(.02 + .10 * fract(h * 3.7), j.x + .115)) / vec2(.044, .080); float k = max(abs(q.x), abs(q.y)); vec3 t = fract(h * 11.) < .6 ? mix(vec3(.10, .16, .20), vec3(.10, .55, 1.), smoothstep(.34, .16, abs(q.x - .5 * sin(q.y * 2.4 + h * 20.)))) : vec3(.75, .80, .95) * (.35 + .65 * step(.2, fract(q.y * 3.))); c += (t * 1.5 * smoothstep(1. + w * 14., 1. - w * 14., k) + vec3(.12, .30, .55) * .22 * exp(-dot(q, q) * .22)) * smoothstep(-w, w, d); }
  // adesivo colado por fora, no canto de baixo
  float s = fract(h * 53.9); fosca = 0.; vec2 q = p.xy - vec2((fract(h * 17.) < .5 ? -1. : 1.) * (j.z - .15), j.x + .075); w = gW;
  if (s < .20) { float f = 9.; for (int i = 0; i < 4; i++) { float al = i == 0 ? 1. : i == 1 ? .92 : i == 2 ? .66 : .55, x = q.x - (float(i) - 1.5) * .047; f = min(f, length(vec2(x, q.y - .055 * al + .02)) - .0115 * al); f = min(f, length(max(abs(vec2(x, q.y + .022 - .020 * al)) - vec2(.006, .017) * al, 0.)) - .006); } fosca = 1. - smoothstep(-w, w, f); c = mix(c, vec3(.55) * (.10 + .30 * L), fosca); }
  else if (s < .34) { float f = abs(q.x) + abs(q.y) - .062; fosca = 1. - smoothstep(-w, w, f); vec3 t = mix(vec3(.62, .42, .02), vec3(.02), smoothstep(.0, w, .008 - abs(f + .012))); t = mix(t, vec3(.02), 1. - smoothstep(0., w, length(q - vec2(0., .010)) - .015)); t = mix(t, vec3(.02), 1. - smoothstep(0., w, length(max(abs(q + vec2(0., .020)) - vec2(.012, .004), 0.)) - .005)); c = mix(c, t * (.12 + .4 * L), fosca); }
  else if (s < .48) { float f = length(q) - .048; fosca = 1. - smoothstep(-w, w, f); vec3 t = mix(h < .5 ? vec3(.60, .02, .10) : vec3(.05, .30, .50), vec3(.70), smoothstep(w, -w, abs(length(q) - .030) - .006)); c = mix(c, t * (.12 + .4 * L), fosca); }
  else if (s < .56) { float f = max(abs(q.y) - .012, abs(q.x) - .11); fosca = 1. - smoothstep(-w, w, f); c = mix(c, vec3(.65) * step(.25, fract(q.x * 31. + step(0., q.y) * .4)) * (.10 + .35 * L), fosca); }
  return c; }
void main(){
  vec3 n = normalize(vN), nl = normalize(vNL), p = vL, v = normalize(vW - vec3(cam.xy, 0.)), dp = fwidth(vL); gW = max(dp.x, max(dp.y, dp.z)) * .8 + .002; float ax = abs(p.x), h = vB.z, vivo = 1. - vB.w; vec4 f0 = faixa(vW.z, 0.); float L = f0.x, hw = f0.y, tun = faixa(vW.z, 1.).w;
  cor = h < .30 ? vec3(.012) : h < .46 ? vec3(.32, .32, .33) : h < .60 ? vec3(.30, .055, .012) : h < .74 ? vec3(.02, .09, .13) : h < .88 ? vec3(.30, .20, .04) : vec3(.10, .012, .03); ${k === 'frota' ? 'if (fract(h * 7.3) < .5) cor = uFab;' : ''} em = vec3(0.); rug = .05; f0r = .045; junta = fosco = cromo = placa_ = 0.; gBri = 0.; gPc = 1.; gLan = vivo; gFre = vB.x * vivo; gFar = vivo; gPl = vec2(0.); float pp = step(.42, fract(cam.w * 1.9)); gPis = vec2(vB.y < -.5 ? pp : 0., vB.y > .5 ? pp : 0.);
  pele(p, nl, ax); if (placa_ > .5 && placa_ < 1.5) { vec3 pk = placaRua(gPl, h, gW); cor = mix(cor, pk * .5, gPc); em += pk * (.05 + .30 * exp(-(1. - gPl.y) * 2.4)) * vivo * gPc; } if (cromo > .5) { cor = vec3(.40); f0r = .45; } if (${k !== 'frota'} && abs(nl.x) > .8 && ax > uTipo.y - .06 && p.y < .62) { vec2 e = vec2(min(abs(p.z - uTipo.z), abs(p.z - uTipo.w)), p.y - .30); if (length(e) < .30) { cor = vec3(.010); f0r = .02; if (length(e) < .19) { cor = vec3(.22); f0r = .3; } } }
  float vid = cob(gV); cor = mix(cor, vec3(.004), vid); f0r = mix(f0r, .075, vid);
  { ${k === 'frota' ? 'vec2 e0 = vec2(9.), e1 = vec2(0.); if (nl.z < -.02 && p.z < 0.) for (int i = 20; i < 24; i++) { vec4 q = uJan[i]; e0 = min(e0, min(q.xy, q.zw)); e1 = max(e1, max(q.xy, q.zw)); } vec4 jt = vec4(e0.y, e1.y, e1.x, 1.15); bool dv = e1.y > e0.y + .12 && e0.y < 5. && p.y > e0.y - .02 && p.y < e1.y + .02 && ax < e1.x && cor.r + cor.g + cor.b < .06 && nl.z < -.04 && p.z < 0. && polig(vec2(ax, p.y), 20) < -.004;' : `vec4 jt = vec4(${({pulga: '.930, 1.225, .56, .95', cacamba: '1.010, 1.300, .62, .52', barca: '1.080, 1.335, .69, 1.30'})[k]}); bool dv = vid > .5 && nl.z < -.1 && p.z < 0.;`} float fo; if (dv) em += cabine(p, v, jt, h, L, fo) * vivo; }
  vec3 r = reflect(v, n); float nv = clamp(-dot(v, n), 0., 1.), F = f0r + (1. - f0r) * pow(1. - nv, 5.); vec3 esp = ambienteRua(vW, r, .05, length(fwidth(r)), extra.x, hw, L, tun);
  vec3 amb = luzRua(n, L, hw, tun); float dx = vW.x - jog.x, dz = vW.z - jog.y - 2.; amb += facho.rgb * step(0., dz) * exp(-dx * dx / (3.5 + dz * dz * .035)) * exp(-max(dz, 0.) / 30.) * max(-n.z, 0.) * 1.15;
  vec3 c = cor * amb * (1. - .6 * junta) + esp * F * 1.05 + esp * cor * .15; c *= smoothstep(-.05, .32, p.y); c += vec3(1., .93, .84) * gBri * (.022 + cor * .4) * vivo * (placa_ > .5 ? 1. - gPc : 1.); o = vec4(ar(c + em, vW, L), 1.);
}`];

// ------------------------------------------------------------------ chuva, borrifo e faíscas
S.chuva = [VCAB + `
uniform vec4 uChuva; // força, x da câmera, largura do risco, vento
out vec2 vP; out vec3 vC;
void main(){
  int i = gl_InstanceID; vec3 h = vec3(hu(ivec3(i, 1, 2)), hu(ivec3(i, 3, 4)), hu(ivec3(i, 5, 6))); float b = hu(ivec3(i, 7, 8)); vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  float Z = 26., z = mod(h.z * Z - extra.x, Z) + .9, y = mod(h.y * 9. - cam.w * (8.5 + 2. * b), 9.) - .2, x = mod(h.x * 22. - cam.x + 11., 22.) - 11. + cam.x;
  vec3 a = vec3(x, y, z), e = a + vec3(uChuva.w * .02, .21, min(mundo.z * .013, 1.1)); vec4 A = projeta(a), B = projeta(e);
  vec2 dir = (B.xy / B.w - A.xy / A.w) * tela.xy; dir /= max(length(dir), .001); vec2 nn = vec2(-dir.y, dir.x) * tela.zw * uChuva.z * (1. + 1.4 / z);
  vec4 P = q.y < .5 ? A : B; P.xy += nn * (q.x * 2. - 1.) * P.w; if (min(A.w, B.w) < .3) P = vec4(2., 2., 2., 1.);
  vP = q; float L = faixa(z, 0.).x; vec3 c = b < .4 ? corA.rgb : b < .7 ? corB.rgb : b < .85 ? corC.rgb : poste.rgb; c = mix(c, vec3(.6), .35);
  vC = c * (.05 + .30 * L) * uChuva.x * smoothstep(26., 12., z) * (.3 + .7 * hu(ivec3(i, 9, 1))) + vec3(.7) * extra.y * .3; gl_Position = P;
}`, CAB + `in vec2 vP; in vec3 vC; out vec4 o; void main(){ float a = max(1. - abs(vP.x * 2. - 1.), 0.); o = vec4(vC * a * max(1. - vP.y * .75, 0.), 0.); }`];

S.borrifo = [VCAB + `
layout(location=0) in vec2 aP; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; out vec2 vP; out vec4 vC; out float vS;
void main(){ vec4 c = projeta(iA.xyz);  c.xy += aP * 2. * iA.w * vec2(VP[1][1] * tela.y * tela.z, VP[1][1]); vP = aP * 2.; vC = iB; vS = iA.y + aP.y * 2. * iA.w; if (c.w < .7) c = vec4(2., 2., 2., 1.); gl_Position = c; }`,
CAB + `in vec2 vP; in vec4 vC; in float vS; out vec4 o; uniform sampler2D tRuido;
void main(){ float r = dot(vP, vP); if (r > 1.) discard; float n = texture(tRuido, vP * .16 + vec2(vC.a * 7., cam.w * .35 + vC.a)).r * texture(tRuido, vP * .33 + vec2(cam.w * -.2, vC.a * 3.)).g; o = vec4(vC.rgb * n * (1. - r) * (1. - r) * smoothstep(0., .55, vS), 0.); }`];

S.faisca = [VCAB + `
layout(location=0) in vec2 aP; layout(location=2) in vec4 iA; layout(location=3) in vec4 iB; out vec2 vP; out vec3 vC; out float vF;
void main(){ vF = step(45., iB.w); // iA: ponta (x,y,d), largura px | iB: cauda (x,y,d), cor*força em .w (temperatura)
  vec4 A = projeta(iA.xyz), B = projeta(iB.xyz); vec2 dir = (B.xy / B.w - A.xy / A.w) * tela.xy; dir /= max(length(dir), .001); vec4 P = aP.y < 0. ? A : B;
  P.xy += vec2(-dir.y, dir.x) * tela.zw * iA.w * aP.x * 2. * P.w; if (min(A.w, B.w) < .2 || (vF > .5 && mundo.x < 0.)) P = vec4(2., 2., 2., 1.); vP = aP; float k = floor(iB.w / 10. + .001), t = iB.w - k * 10.; vC = mix(vec3(1., .12, .01), vec3(1., .78, .45), clamp(t, 0., 1.)) * t * 6.; if (k > 4.5) vC = (corB.rgb * .5 + vec3(.75)) * t * 2.0; else if (k > .5) vC = (k < 1.5 ? corA.rgb + .05 : k < 2.5 ? corB.rgb + .05 : k < 3.5 ? vec3(1., .62, .20) : vec3(.5, .75, 1.)) * smoothstep(0., .8, t) * (4. + 6. * step(.45, hu(ivec3(gl_InstanceID, int(cam.w * 24.), 4))) * step(t, .7)); gl_Position = P; }`,
CAB + `in vec2 vP; in vec3 vC; in float vF; out vec4 o; void main(){ float a = 1. - abs(vP.x) * 2.; o = vec4(vC * a * (vF > .5 ? 1. : .5 - vP.y), 0.); }`];

// rastro das lanternas no turbo
S.rastro = [VCAB + `
uniform vec4 uR; uniform vec4 uCorR; out vec2 vP; // x da lanterna, y, d do carro, comprimento | cor, força
void main(){ vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1); float t = q.y; vec3 p = vec3(uR.x + (q.x - .5) * .5, uR.y + (q.x - .5) * .0, mix(uR.z, 1.05, t)); vP = q; vec4 c = projeta(p); gl_Position = c; }`,
CAB + `in vec2 vP; out vec4 o; uniform vec4 uCorR; uniform sampler2D tRuido; void main(){ float a = 1. - abs(vP.x * 2. - 1.); float n = texture(tRuido, vec2(vP.x * .6, vP.y * .05 - cam.w * 1.7)).r; o = vec4(uCorR.rgb * uCorR.a * a * a * (1. - vP.y * .8) * (.35 + n), 0.); }`];

// ------------------------------------------------------------------ passes de tela
const TELA = `#version 300 es
precision highp float; out vec2 v; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); v = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
const TF = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 v; out vec4 o; uniform sampler2D t0; uniform vec4 uP;
`;
// borrão vertical do reflexo
S.estica = [TELA, TF + `void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = -7; i <= 7; i++) { float f = float(i), g = exp(-f * f * .055); c += texture(t0, v + vec2(uP.x, uP.y) * f).rgb * g; w += g; } o = vec4(c / w, 1.); }`];
S.desce = [TELA, TF + `void main(){ vec2 h = uP.xy; vec3 c = texture(t0, v).rgb * 4.; c += texture(t0, v - h).rgb + texture(t0, v + h).rgb + texture(t0, v + vec2(h.x, -h.y)).rgb + texture(t0, v + vec2(-h.x, h.y)).rgb; c /= 8.; if (!(c.r + c.g + c.b < 1e5)) c = vec3(0.);
  if (uP.z > 0.) { float m = max(c.r, max(c.g, c.b)); float k = max(m - uP.z, 0.); c *= k / max(m, .0001); c = min(c, vec3(9.)); } o = vec4(c, 1.); }`];
S.sobe = [TELA, TF + `void main(){ vec2 h = uP.xy; vec3 c = texture(t0, v + vec2(-h.x * 2., 0.)).rgb + texture(t0, v + vec2(-h.x, h.y)).rgb * 2. + texture(t0, v + vec2(0., h.y * 2.)).rgb + texture(t0, v + h).rgb * 2. + texture(t0, v + vec2(h.x * 2., 0.)).rgb + texture(t0, v + vec2(h.x, -h.y)).rgb * 2. + texture(t0, v + vec2(0., -h.y * 2.)).rgb + texture(t0, v - h).rgb * 2.; o = vec4(c / 12. * uP.z, 1.); }`];
// risco deitado de lente: só os pontos mais fortes esticam
S.risca = [TELA, TF + `void main(){ vec3 c = vec3(0.); float w = 0.; for (int i = -8; i <= 8; i++) { float f = float(i), g = exp(-f * f * .040); vec3 q = texture(t0, v + vec2(uP.x * f, 0.)).rgb; if (uP.y > 0.) q *= smoothstep(uP.y, uP.y * 2.6, max(q.r, max(q.g, q.b))); c += q * g; w += g; } o = vec4(c / w, 1.); }`];
S.final = [TELA, TF + `uniform sampler2D tBri; uniform sampler2D tRis; uniform sampler2D tGota; uniform vec4 uTom; uniform vec4 uF; uniform vec4 uG; uniform vec4 uH; // foco x, foco y, borrão, aberração | exposição, grão, vinheta, escurece | tempo, vermelho do turbo, dessatura, brilho
float gr(vec2 p){ p = fract(p * vec2(443.897, 441.423) + uH.x); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main(){
  vec4 gt = uP.z > .5 ? texture(tGota, v) : vec4(0.); vec2 v0 = v; float ga = gt.a; vec2 gd = (gt.rg - .5) * 2.; vec2 v = clamp(v0 - gd * ga * gt.b * vec2(.34 / uP.x, .34), vec2(.002), vec2(.998));
  vec2 q = v - uF.xy; float r = length(q * vec2(uP.x, 1.)); vec4 c0 = texture(t0, v); vec3 c = c0.rgb;
  float bor = uF.z * smoothstep(.10, .95, r) * c0.a;
  // borrão de velocidade; o vermelho puxa para fora e o azul para dentro, como lente barata
  if (bor > .0005) { vec3 w = vec3(1.); float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))); for (int i = 1; i < 10; i++) { float t = (float(i) - j) / 9.; vec4 s = texture(t0, v - q * bor * t); float k = uF.w * (2. * t - 1.); vec3 p = vec3(1. + k, 1., 1. - k) * s.a; c += s.rgb * p; w += p; } c /= w; }
  if (ga > .01) { vec3 lz = texture(tBri, v).rgb; c = mix(c, c * .75 + lz * .55, ga); c *= 1. - .45 * ga * smoothstep(.62, .98, length(gd)); c += lz * ga * smoothstep(.55, .95, gd.y) * .55; }
  c += texture(tBri, v).rgb * uH.w; { vec3 k = texture(tRis, v).rgb; float l = max(k.r, max(k.g, k.b)); c += mix(k, vec3(.45, .62, 1.) * l, .35) * uP.y; }
  c *= uG.x; c *= 1. - uG.z * smoothstep(.45, 1.25, r);
  c = mix(c, vec3(max(c.r, max(c.g * .8, c.b * .9)), c.g * .10, c.b * .16), uH.y * .55);
  float lum = dot(c, vec3(.3, .55, .15)); c = mix(c, vec3(lum), uH.z);
  { float l0 = dot(c, vec3(.3, .55, .15)); c += uTom.rgb * (1. - smoothstep(.0, .22, l0)) * uTom.a; }
  c *= uG.w; c = 1. - exp(-c * 1.15); c = pow(max(c, vec3(0.)), vec3(1. / 2.2));
  c = c * c * (3. - 2. * c) * .42 + c * .58; c = max(c * 1.055 - .055, 0.); o = vec4(max(c, vec3(0.)), 1. - clamp(bor * 22., 0., .9));
}`];
// última passada, já na resolução da tela: amplia com curva cúbica, devolve o fio e põe o grão
S.nitida = [TELA, TF + `uniform vec4 uN; // largura e altura da fonte, força da nitidez, grão
vec3 T(vec2 p){ return texture(t0, p).rgb; }
float gr(vec2 p){ p = fract(p * vec2(443.897, 441.423) + uP.x); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main(){
  vec2 p = v * uN.xy, c = floor(p - .5) + .5, f = p - c, f2 = f * f, f3 = f2 * f, w0 = f2 - .5 * (f3 + f), w1 = 1.5 * f3 - 2.5 * f2 + 1., w3 = .5 * (f3 - f2), w2 = 1. - w0 - w1 - w3, wm = w1 + w2, i = 1. / uN.xy, tm = (c + w2 / wm) * i, ta = (c - 1.) * i, tb = (c + 2.) * i;
  vec3 m = T(tm), n = T(vec2(tm.x, tb.y)), s = T(vec2(tm.x, ta.y)), e = T(vec2(tb.x, tm.y)), w = T(vec2(ta.x, tm.y)); float km = wm.x * wm.y, kn = wm.x * w3.y, ks = wm.x * w0.y, ke = w3.x * wm.y, kw = w0.x * wm.y;
  vec3 r = (m * km + n * kn + s * ks + e * ke + w * kw) / (km + kn + ks + ke + kw), a = min(m, min(min(n, s), min(e, w))), b = max(m, max(max(n, s), max(e, w)));
  vec3 med = (n + s + e + w) * .25, folga = min(a, 1. - b) / max(b, vec3(.02)), k = sqrt(clamp(folga, 0., 1.)) * uN.z * texture(t0, v).a; r = clamp(r + (r - med) * k, a - .02, b + .04);
  r += (gr(v * 1237. + .3) - .5) * uN.w; o = vec4(max(r, vec3(0.)), 1.);
}`];
}
