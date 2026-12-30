// Os seis carros. Cada um tem medida de verdade (é ela que vale no fino), uma malha e uma "pele":
// a função que diz onde fica o vidro, a emenda, a lanterna e o farol naquela carroceria.
window.FINO = window.FINO || {};
{
const F = FINO;

// ------------------------------------------------------------------ o que toda pele usa (GLSL)
F.PELE = `
#ifndef LEVE
uniform float uSemCapo; // a tampa do capô foi trocada: a linha da antiga some
#define FOLGA .0035
#define ALTO(x) ((x) > 0.)
#else // no carro do trânsito a malha é grossa: a pintura faz as barras da grade
#define FOLGA .024
#define ALTO(x) true
#endif
float gPint = -1., gCob = 0., gLente = 0., gW, gV = 9., gLan, gFre, gFar, gBri = 0., gPc = 1., vidro, rug, f0r, junta, fosco, cromo, placa_, gPx = 800.; vec2 gPis, gPl; vec3 cor, em;
const vec3 VERM = vec3(1., .010, .035);
float sg(vec2 p, vec2 a, vec2 b){ vec2 q = p - a, r = b - a; return length(q - r * clamp(dot(q, r) / dot(r, r), 0., 1.)); }
float fx(float a, float b, float x){ float w = gW; return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }
float corte(float d){ return 1. - smoothstep(.0028, .0028 + gW, abs(d)); }
float cob(float d){ return 1. - smoothstep(-gW, gW, d); } // distância -> cobertura
float cai(vec2 p, vec2 c, vec2 h, float r){ vec2 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
// distância até uma caixa de canto redondo: o cromo acaba onde a peça acaba
float caixa3(vec3 p, vec3 c, vec3 h, float r){ vec3 q = abs(p - c) - h + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
// distância até uma janela de lados retos: u entre a(v) e b(v), v entre v0 e v1, canto r
float jan(float u, float v, float v0, float v1, float a0, float a1, float b0, float b1, float r){ float t = clamp((v - v0) / (v1 - v0), -.2, 1.2), a = mix(a0, a1, t), b = mix(b0, b1, t); vec2 q = vec2(max(a - u, u - b), max(v0 - v, v - v1)) + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void abre(float d){ gV = min(gV, d); }
vec2 plano(vec3 p, vec3 a){ return a.z > a.x && a.z > a.y ? p.xy : a.x > a.y ? p.zy : p.xz; }
// fibra de carbono: trama de duas direções, que some quando fica menor que um ponto da tela
void tramado(vec3 p, vec3 a){ vec2 q = plano(p, a) * 72., i = floor(q), f = fract(q); float t = mod(i.x + i.y, 4.) < 1.5 ? 1. : 0., k = 1. - smoothstep(.004, .012, gW), r = t > .5 ? abs(f.x - .5) : abs(f.y - .5); cor = mix(vec3(.015), vec3(.008 + .026 * t) * (1.15 - r), k); rug = .05; f0r = .05 + .035 * t * k; }

// tubo de lanterna: a cor da lente muda com a peça escolhida
void tubo(float dd, float r){ float w = gW, t = 1. - smoothstep(r + .004 * gFre - w, r + .004 * gFre + w, dd), f = gLan * .9 + gFre * 2.4; em += (VERM * (t * 5.2 + exp(-dd * 30.) * .42 + exp(-dd * 95.) * .9) + vec3(1., .55, .5) * t * .55) * f; }
void pisca_(float dd, float lado){ float f = lado > 0. ? gPis.y : gPis.x; em += vec3(1., .33, .02) * exp(-dd * 60.) * f * 5.; }
#ifdef LEVE
void luzF(float c){ em += FAROL * c * 9. * gFar + FAROL * .02 * c; }
#else
void luzF(float c){}
#endif
// lente chapada, para o carro do trânsito: cor, forma e o miolo mais claro onde a lâmpada está. O carro da garagem tem a peça inteira (lanternas.js)
void lenteT(vec2 q, vec2 c, vec2 h, float r, vec3 t, vec3 fo){ float d = cai(q, c, h, r), k = cob(d); if (k > .01) { vec2 e = (q - c) / h; float s = .30 + .85 * exp(-dot(e, e) * 1.3); cor = mix(cor, t * (.3 + .4 * s), k); em += t / max(t.r, .01) * k * s * dot(fo, vec3(gLan * 2.4, gFre * 6., 1.)); f0r = .06; } junta = max(junta, corte(d - .003) * .9); }
// placa: borda macia, duas lampadinhas em cima e a luz que elas derramam no para-choque
void placaEm(vec3 p, float y0){ float dy = p.y - y0, ax = abs(p.x), d = min(.205 - ax, .062 - abs(dy)), w = gW * .7; if (d > -w) { placa_ = 1.; gPc = clamp(d / w * .5 + .5, 0., 1.); gPl = clamp(vec2((p.x + .205) / .41, (dy + .062) / .124), .004, .996); }
  gBri = exp(-max(abs(dy) - .062, 0.) * (dy > 0. ? 30. : 17.)) * (1. - smoothstep(.09, .208, ax)); float l = cob(cai(vec2(ax, dy), vec2(.075, .079), vec2(.024, .0065), .004)); if (l > .01 && placa_ < .5) { cor = mix(cor, vec3(.01), l); em += vec3(1., .93, .84) * l * 1.5 * gLan; } }
// o nome do carro em letra de metal: centro e meia largura
void nomeEm(vec2 q, vec2 c, float w){ vec2 e = (q - c) / vec2(w, w * .1463); if (max(abs(e.x), abs(e.y)) < 1.) { placa_ = 2.; gPx = 164. / w; gPl = e * .5 + .5; } }
// fechadura: aro cromado e o corte da chave
void chaveEm(vec2 q, vec2 c, float r){ float d = length(q - c); if (d < r + gW * 2.) { float k = cob(d - r); cor = mix(cor, vec3(.02), k); cromo = max(cromo, step(d, r) * step(r * .62, d)); if (d < r * .62) { cor = vec3(.20) * (1. - cob(max(abs(q.x - c.x) - r * .12, abs(q.y - c.y) - r * .42))); f0r = .2; cromo = 0.; } } }
// refletor vermelho com prisma por dentro
void olhoGato(vec2 q, vec2 c, vec2 h){ float d = cai(q, c, h, .007), k = cob(d); if (k > .01) { vec2 g = abs(fract(q * 74.) - .5); cor = mix(cor, vec3(.30, .006, .012), k); em += VERM * k * (.10 + .16 * step(.27, max(g.x, g.y))) * (.4 + .6 * gLan); f0r = .07; } junta = max(junta, corte(d - .004) * .8); }
// lente pequena no para-choque: neblina de um lado, ré do outro
void lentinha(vec2 q, float px, vec2 c, vec2 h){ float d = cai(q, c, h, .008), k = cob(d); if (k > .01) { float r = .5 + .5 * step(.22, abs(fract(q.x * 52.) - .5)); cor = mix(cor, px < 0. ? vec3(.22, .005, .010) : vec3(.34, .34, .37), k); em += k * (px < 0. ? VERM * .55 * r : vec3(.9, .93, 1.) * .035 * r) * gLan; f0r = .08; } junta = max(junta, corte(d - .004) * .8); }
`;

// ------------------------------------------------------------------ fichas
// rodas: [x, z] atrás e na frente, e = tamanho da roda; lan: centro das lanternas; asa, teto, banco: onde a peça encaixa; esc: saída do escape
F.CARROS = {
navalha: { placaY: 0.470, fio: '-226,24 -224,92 -216,97 -178,97 -163,100 -95,124 -57,128 -27,128 11,126 103,91 156,84 201,72 216,64 224,56 226,22', fabrica: { pinta: [.004, .004, .006], asa: 'rua' }, nome: 'Navalha', larg: 1.86, comp: 4.52, alt: 1.29, fator: 1, malha: 'cupe', tras: [.800, -1.24], frente: [.795, 1.36], e: 1, lan: [.50, .80, -2.36], asa: [.972, -2.10, 1], ret: [.84, .90, 1.08, .53], barra: [.844, .712, -2.08], teto: [1.290, -.30, 1], banco: [.02, -.22, .95], esc: [.575, .215, -2.30], motor: 1, frase: 'Cupê japonês dos anos 90. É nela que o jogo foi afinado.',
  pele: `
void pele(vec3 p, vec3 nl, float ax){
  if (nl.z < -.12 && p.y > .95 && p.z < -.8) abre(jan(p.x, p.y, .985, 1.236, -.655, -.525, .655, .525, .035));
  if (nl.z > .12 && p.z > .05 && p.y > .90) abre(jan(p.x, p.y, .945, 1.242, -.680, -.532, .680, .532, .035));
  if (abs(nl.x) > .42 && p.y > .92 && p.y < 1.26) { abre(jan(p.z, p.y, .952, 1.228, -1.259, -.811, -.535, -.535, .025)); abre(jan(p.z, p.y, .952, 1.228, -.475, -.475, .726, .154, .025)); }
  if (abs(nl.x) > .5) { junta = max(corte(p.z + .60) * fx(.22, .925, p.y), corte(p.z - .735) * fx(.22, .90, p.y)); junta = max(junta, corte(p.y - .225) * fx(-.60, .735, p.z)); junta = max(junta, corte(length(vec2(p.z + 1.62, p.y - .80)) - .062) * step(0., p.x)); fosco = fx(-.50, -.36, p.z) * fx(.742, .778, p.y); }
  if (nl.y > .6 && p.y < 1.) { junta = max(junta, (1. - uSemCapo) * corte(ax - .705) * fx(.93, 2.02, p.z)); junta = max(junta, (1. - uSemCapo) * corte(p.z - .93) * fx(-.705, .705, p.x)); junta = max(junta, corte(ax - .69) * fx(-2.19, -1.70, p.z)); junta = max(junta, corte(p.z + 1.70) * fx(-.69, .69, p.x)); }
  if (nl.z < -.35 && p.z < -2.08 && p.y > .685 && p.y < .880 && ax < .775) { cor = vec3(.006); f0r = .05; vec2 q = vec2(ax, p.y); }
  if (nl.z < -.3 && ax < .165 && p.y > 1.246 && p.y < 1.266) em += VERM * gFre * 5.;
  if (nl.z < -.5 && p.z < -2.15 && ax < .215) placaEm(p, .470);
  if (nl.z < -.35 && p.z < -2.08) { vec2 q = vec2(ax, p.y); if (p.y > .69 && p.y < .87) { junta = max(junta, corte(ax - .198) * .6); if (placa_ < .5) nomeEm(p.xy, vec2(0., .792), .168); chaveEm(p.xy, vec2(0., .722), .0125); } if (p.y < .60 && placa_ < .5) { olhoGato(q, vec2(.640, .372), vec2(.080, .0125)); lentinha(q, p.x, vec2(.340, .470), vec2(.060, .019)); junta = max(junta, corte(p.y - .318) * step(ax, .60)); junta = max(junta, corte(ax - .60 - (.318 - p.y) * .6) * step(p.y, .318)); } }
  if (nl.z > .1 && p.z > 1.95 && p.y > .54 && p.y < .604 && ax > .385 && ax < .81) { luzF(fx(.405, .79, ax) * fx(.565, .580, p.y)); cor = vec3(.02); }
  if (p.y < .30 && nl.z < -.2 && ax < .47) cor *= .2;
  if (nl.z > .2 && p.z > 2.0 && p.y > .24 && p.y < .41 && ax < .585) { cor *= .15 + .25 * step(.5, fract(p.y * 42.)); f0r *= .4; }
}` },

pulga: { placaY: 0.455, fio: '-166,24 -158,85 -153,92 -136,128 -125,133 -120,133 3,134 25,131 86,87 97,82 125,78 147,69 158,54 164,37 166,22', fabrica: { cor: [18, 82, 44], roda: 7 }, nome: 'Pulga', larg: 1.48, comp: 3.32, alt: 1.36, fator: .8, malha: 'pulga', tras: [.632, -1.03], frente: [.628, 1.06], e: .80, lan: [.545, .655, -1.62], asa: [1.330, -1.26, .74], ret: [.705, .83, .98, .47], barra: [.655, .560, -1.50], teto: [1.352, -.50, .92], banco: [.12, -.10, .84], esc: [.40, .180, -1.57], motor: 1.42, frase: 'Cabe onde ninguém passa.',
  pele: `
void pele(vec3 p, vec3 nl, float ax){
  if (nl.z < -.3 && p.y > .88 && p.z < -1.2) abre(jan(p.x, p.y, .930, 1.225, -.585, -.505, .585, .505, .05));
  if (nl.z > .15 && p.z > .1 && p.y > .865) abre(jan(p.x, p.y, .895, 1.270, -.600, -.490, .600, .490, .05));
  if (abs(nl.x) > .5 && p.y > .88) { abre(jan(p.z, p.y, .910, 1.235, -1.375, -1.240, -.360, -.360, .04)); abre(jan(p.z, p.y, .910, 1.235, -.290, -.290, .630, .190, .03)); }
  if (abs(nl.x) > .5) { junta = max(corte(p.z + .325) * fx(.21, .90, p.y), corte(p.z - .655) * fx(.21, .86, p.y)); junta = max(junta, corte(p.y - .215) * fx(-.325, .655, p.z)); fosco = fx(-.235, -.115, p.z) * fx(.752, .782, p.y); junta = max(junta, corte(length(vec2(p.z + 1.20, p.y - .75)) - .052) * step(0., p.x)); cromo = max(cromo, fx(.610, .622, p.y) * step(ax, .8) * (1. - fx(-.33, -.32, p.z)) * (1. - fx(.65, .66, p.z))); }
  if (nl.y > .5 && p.y < .90 && p.z > .7) { junta = max(junta, (1. - uSemCapo) * corte(ax - .555) * fx(.78, 1.46, p.z)); junta = max(junta, (1. - uSemCapo) * corte(p.z - .795) * fx(-.555, .555, p.x)); if (abs(p.x - .20) < .125 && p.z > 1.13 && p.z < 1.19 && p.y > .82) cor = vec3(.004); }
  if (nl.z < -.3 && p.z < -1.45) { junta = max(junta, corte(cai(vec2(p.x, p.y), vec2(0., .90), vec2(.640, .355), .05)) * step(p.y, .92));
#ifdef LEVE
    float r = length(vec2(ax - .545, p.y - .655)); if (r < .086) { float pk = p.x > 0. ? gPis.y : gPis.x; lenteT(vec2(ax, p.y), vec2(.545, .655), vec2(.084), .083, vec3(.36, .006, .012), vec3(1., 1., 0.)); lenteT(vec2(ax, p.y), vec2(.545, .655), vec2(.034), .033, vec3(.50, .17, .02), vec3(0., 0., pk * 5.)); } else if (r < .092) cromo = 1.;
#endif
  }
  if (nl.z < -.4 && p.z < -1.55 && ax < .215) placaEm(p, .455);
  if (nl.z < -.3 && p.z < -1.45 && p.y < .90) { if (placa_ < .5 && ax < .30 && p.y > .56) nomeEm(p.xy, vec2(0., .632), .118); if (cai(vec2(ax, p.y), vec2(0., .768), vec2(.092, .0105), .008) < 0. && p.y > .7) cromo = 1.; chaveEm(p.xy, vec2(0., .728), .0110); if (p.y < .300) olhoGato(vec2(ax, p.y), vec2(.545, .262), vec2(.050, .0125)); }
  if (p.z > 1.362 && length(vec2(ax - .500, p.y - .592)) < .1130) { float r = length(vec2(ax - .500, p.y - .592)); if (r < .0925 && nl.z > .2) { cor = vec3(.02); luzF(cob(r - .052) * .55 + cob(abs(r - .076) - .007)); } else cromo = 1.; }
  else if (nl.z > .2 && p.z > 1.40) { if (ax < .330 && p.y > .545 && p.y < .625) { cor *= .06 + .5 * step(.72, fract(p.y * 62.)); f0r *= .5; } else if (ax < .40 && p.y > .22 && p.y < .33) { cor = vec3(.005); f0r *= .3; } else if (p.y > .19 && p.y < .35 && ax < .47 && abs(nl.x) > .40) { cor = vec3(.005); f0r *= .2; rug = .8; } }
  { float a3 = ax * ax * ax; if (caixa3(vec3(ax, p.y, p.z + .20 * a3), vec3(0., .345, 1.600), vec3(.665, .024, .075), .022) < FOLGA || caixa3(vec3(ax, p.y, p.z - .12 * a3), vec3(0., .335, -1.655), vec3(.640, .026, .020), .018) < FOLGA) { cromo = 1.; if (p.z > 0. && nl.z > .3 && abs(p.y - .345) < .0055 && ax < .600) { cromo = 0.; cor = vec3(.004); } } }
}` },

cacamba: { placaY: 0.430, fio: '-239,24 -237,52 -229,94 -221,94 -213,105 -76,105 -68,94 -52,95 -44,106 -36,134 -28,139 4,140 28,136 100,95 165,92 213,88 229,81 237,60 239,22', fabrica: { cor: [152, 60, 22], roda: 6, aro: 'ouro' }, nome: 'Caçamba', larg: 1.92, comp: 4.78, alt: 1.42, fator: 1.1, malha: 'cacamba', tras: [.815, -1.42], frente: [.812, 1.55], e: .98, lan: [.832, .70, -2.40], asa: [.950, -2.24, .98], ret: [.87, .96, 1.11, .60], barra: [.900, .850, -2.30], teto: [1.408, -.08, .68], banco: [.10, -.02, .94], esc: [.56, .250, -2.30], motor: .84, paredao: [.525, -1.02], frase: 'Paredão de som na caçamba, batendo junto com a música.',
  pele: `
void pele(vec3 p, vec3 nl, float ax){
  if (p.z < -2.2 && nl.z >= -.3 && ax > .228 && caixa3(vec3(ax, p.y, p.z - .03 * ax * ax * ax), vec3(0., .430, -2.395), vec3(.885, .062, .060), .024) < FOLGA) cromo = 1.;
  if (nl.z < -.4 && p.y > .96 && p.z < -.3 && p.z > -.6) abre(jan(p.x, p.y, 1.010, 1.300, -.640, -.555, .640, .555, .04));
  if (nl.z > .15 && p.z > .1 && p.y > .955) abre(jan(p.x, p.y, .990, 1.335, -.755, -.630, .755, .630, .04));
  if (abs(nl.x) > .5 && p.y > .965 && p.z > -.45) abre(jan(p.z, p.y, .990, 1.320, -.395, -.310, .690, .180, .04));
  if (abs(nl.x) > .5) { junta = max(corte(p.z + .405) * fx(.23, .96, p.y), corte(p.z - .800) * fx(.23, .93, p.y)); junta = max(junta, corte(p.y - .235) * fx(-.405, .800, p.z)); fosco = fx(-.32, -.18, p.z) * fx(.800, .834, p.y); }
  if (nl.y > .6 && p.y < 1. && p.z > .6) { junta = max(junta, (1. - uSemCapo) * corte(ax - .760) * fx(.98, 2.20, p.z)); junta = max(junta, (1. - uSemCapo) * corte(p.z - .985) * fx(-.76, .76, p.x)); }
  if (p.z < -.60 && p.z > -2.30 && ax < .790 && p.y < .945) { cor = vec3(.010); rug = .6; f0r = .03; } if (p.y > .955 && p.z < -.60) cromo = 1.;
  if (nl.z < -.3 && p.z < -2.30) { vec2 q = vec2(ax, p.y); 
#ifdef LEVE
    if (cai(q, vec2(.850, .706), vec2(.074, .172), .012) < 0.) { float pk = p.x > 0. ? gPis.y : gPis.x; lenteT(q, vec2(.850, .792), vec2(.070, .084), .008, vec3(.36, .006, .012), vec3(1., 1., 0.)); lenteT(q, vec2(.850, .660), vec2(.070, .042), .006, vec3(.55, .17, .01), vec3(0., 0., pk * 5.)); lenteT(q, vec2(.850, .574), vec2(.070, .042), .006, vec3(.42), vec3(0.)); }
#endif
   
    if (p.y > .365 && p.y < .495) { if (ax > .23) { cromo = 1.; if (ax > .42 && ax < .84 && p.y > .462) { cromo = 0.; cor = vec3(.012) * (.6 + step(.5, fract(ax * 46.))); rug = .5; } } else placaEm(p, .430); }
    if (p.y > .56 && ax < .74) { if (placa_ < .5) nomeEm(p.xy, vec2(0., .690), .400); float t = cai(q, vec2(0., .868), vec2(.118, .026), .010); junta = max(junta, corte(t) * .8); if (t < 0.) { cor = vec3(.010); rug = .5; if (cai(q, vec2(0., .866), vec2(.088, .010), .006) < 0.) cromo = 1.; } chaveEm(p.xy, vec2(.165, .868), .0115); } if (p.y < .355) olhoGato(q, vec2(.700, .312), vec2(.070, .0135)); }
  if (p.z > 2.05) { vec2 q = vec2(ax, p.y); float zc = p.z + .13 * ax * ax * ax, dg = cai(q, vec2(0., .690), vec2(.800, .088), .020);
    if (dg < .004 && zc < 2.364) { float d = cai(q, vec2(.660, .690), vec2(.120, .066), .02); if (d < 0. && nl.z > .2) { cor = vec3(.02); luzF(cob(cai(q, vec2(.660, .714), vec2(.100, .010), .008)) + cob(cai(q, vec2(.660, .668), vec2(.100, .010), .008))); } else if (ALTO(zc - 2.3125) && ax < .503 && abs(fract((p.y - .690) / .034 + .5) - .5) * .034 < .0050) cromo = 1.; else { cor = vec3(.008); f0r = .02; rug = .55; } }
    else if (nl.z > .2 && ax < .56 && p.y > .26 && p.y < .40) { cor = vec3(.005); f0r *= .3; } }
}` },

bruta: { placaY: 0.735, fio: '-243,24 -241,96 -233,100 -200,104 -110,125 -69,129 -20,129 4,127 61,96 69,95 78,101 184,98 200,88 233,85 241,80 243,22', fabrica: { cor: [38, 85, 48], roda: 6, adesivo: 'faixas' }, nome: 'Bruta', larg: 1.95, comp: 4.86, alt: 1.30, fator: 1.15, malha: 'bruta', tras: [.840, -1.32], frente: [.832, 1.52], e: 1.02, lan: [.54, .735, -2.42], asa: [1.012, -2.18, 1.01], ret: [.865, .91, 1.06, .44], barra: [.842, .790, -2.25], teto: [1.302, -.42, 1], banco: [.03, -.26, .97], esc: [.60, .195, -2.31], motor: .68, frase: 'Capô comprido, quadril largo e motor grave.',
  pele: `
void pele(vec3 p, vec3 nl, float ax){
  if (nl.y > .45 && nl.z < -.05 && p.z < -.9 && p.z > -1.9 && p.y > 1.05) abre(jan(p.x, p.z, -1.740, -.980, -.560, -.500, .560, .500, .06));
  if (nl.z > .15 && p.z > .0 && p.y > .935) abre(jan(p.x, p.y, .960, 1.245, -.700, -.540, .700, .540, .04));
  if (abs(nl.x) > .45 && p.y > .94 && p.y < 1.25) { abre(jan(p.z, p.y, .965, 1.200, -1.070, -.880, -.470, -.470, .03)); abre(jan(p.z, p.y, .955, 1.200, -.446, -.446, .440, .020, .03)); }
  if (abs(nl.x) > .5) { junta = max(corte(p.z + .458) * fx(.25, .94, p.y), corte(p.z - .740) * fx(.25, .90, p.y)); junta = max(junta, corte(p.y - .255) * fx(-.458, .740, p.z)); fosco = fx(-.375, -.235, p.z) * fx(.775, .800, p.y); }
  if (nl.y > .6 && p.y < 1.04) { junta = max(junta, (1. - uSemCapo) * corte(ax - .765) * fx(.80, 2.30, p.z)); junta = max(junta, (1. - uSemCapo) * corte(p.z - .775) * fx(-.765, .765, p.x)); junta = max(junta, corte(ax - .70) * fx(-2.36, -1.96, p.z)); junta = max(junta, corte(p.z + 1.955) * fx(-.70, .70, p.x)); if (ax < .24 && p.z > .66 && p.z < .79 && p.y > .955) cor = vec3(.003); }
  if (nl.z < -.35 && p.z < -2.25) { vec2 q = vec2(ax, p.y); if (cai(q, vec2(0., .735), vec2(.815, .112), .022) < 0.) { if (ax < .222 && abs(p.y - .735) < .070) placaEm(p, .735); else { cor = vec3(.007); f0r = .05; } } }
  if (nl.z < -.3 && p.z < -2.25) { vec2 q = vec2(ax, p.y); if (p.y > .86 && placa_ < .5) { nomeEm(p.xy, vec2(.575, .900), .135); chaveEm(p.xy, vec2(0., .892), .0130); } if (p.y < .445) { olhoGato(q, vec2(.735, .392), vec2(.062, .0140)); lentinha(q, p.x, vec2(.420, .392), vec2(.066, .0200)); junta = max(junta, corte(p.y - .330) * step(ax, .86)); } }
  if (p.z > 2.15) { vec2 q = vec2(ax, p.y); float zc = p.z + .09 * ax * ax * ax, dg = cai(q, vec2(0., .655), vec2(.835, .122), .035);
    if (dg < .004 && zc < 2.399) { float r = length(q - vec2(.665, .655)); if (r < .0865 && nl.z > .2) { cor = vec3(.02); luzF(cob(r - .046) * .6 + cob(abs(r - .070) - .007)); } else if (r < .1065 && ALTO(zc - 2.3385)) cromo = 1.; else if (ALTO(zc - 2.3385) && ax < .533 && abs(p.y - .655) < .100 && abs(fract((p.y - .655) / .031 + .5) - .5) * .031 < .0045) cromo = 1.; else { cor = vec3(.008); f0r = .02; rug = .55; } }
    else if (nl.z > .2 && ax < .60 && p.y > .27 && p.y < .36) { cor = vec3(.004); f0r *= .3; } }
  { float a3 = ax * ax * ax; if (caixa3(vec3(ax, p.y, p.z + .09 * a3), vec3(0., .462, 2.415), vec3(.870, .036, .026), .024) < FOLGA || caixa3(vec3(ax, p.y, p.z - .06 * a3), vec3(0., .500, -2.402), vec3(.865, .036, .026), .024) < FOLGA) cromo = 1.; }
  if (gV > 0. && gV < .020 && p.y > .94) cromo = 1.;
}` },

cunha: { placaY: 0.455, fio: '-218,24 -209,88 -194,90 -172,88 -113,96 -106,99 -99,98 -92,101 -70,105 -18,108 11,103 113,67 201,44 209,41 216,34 218,22', fabrica: { cor: [225, 16, 88], roda: 5 }, nome: 'Cunha', larg: 1.98, comp: 4.36, alt: 1.10, fator: 1.2, malha: 'cunha', tras: [.858, -1.28], frente: [.820, 1.27], e: .98, lan: [.52, .70, -2.16], asa: [.898, -1.90, 1.03], ret: [.845, .78, .93, .46], barra: [.795, .790, -2.00], teto: [1.080, -.36, .9], banco: [-.16, -.16, .90], esc: [.12, .245, -2.14], motor: 1.18, frase: 'Uma reta só, do bico ao teto.',
  pele: `
void pele(vec3 p, vec3 nl, float ax){
  float v = p.y + p.z * .0544;
  if (nl.y > .6 && nl.z < .02 && p.z < -.66 && p.z > -1.0 && p.y > .95) abre(jan(p.x, p.z, -.915, -.715, -.500, -.520, .500, .520, .03));
  if (nl.z > .10 && p.z > .02 && p.z < 1.05 && p.y > .715) abre(max(jan(p.x, p.y, .742, 1.035, -.700, -.530, .700, .530, .05), (p.z + .22 * ax * ax - .06 - (1.052 - p.y) * 2.8177) * 1.1 - .010)); // onde o para-lama sobe por cima do vidro, o vidro acaba
  if (abs(nl.x) > .35 && p.y > .80 && p.z < .62 && p.z > -1.1) { abre(jan(p.z, v, .846, 1.012, -.960, -.640, -.420, -.420, .02)); abre(jan(p.z, v, .846, 1.012, -.392, -.392, .470, -.010, .02)); }
  if (abs(nl.x) > .5) { junta = max(corte(p.z + .60 + (p.y - .5) * .25) * fx(.22, .84, p.y), corte(p.z - .640) * fx(.22, .78, p.y)); junta = max(junta, corte(p.y - .222) * fx(-.53, .640, p.z)); { float t = clamp((.70 - p.z) / 1.45, 0., 1.); cor *= mix(1., .10, cob(abs(p.y - .560 - .030 * t) - .100 * t + .002) * step(-.79, p.z) * step(p.z, .70)); } }
  if (nl.y > .6 && p.z > 1.0) { junta = max(junta, (1. - uSemCapo) * corte(ax - .655) * fx(1.08, 1.98, p.z)); junta = max(junta, (1. - uSemCapo) * corte(p.z - 1.08) * fx(-.655, .655, p.x)); }
  if (nl.y > .5 && p.z < -.93 && ax < .56 && p.z > -1.86) { cor = vec3(.006); rug = .3; }
  if (nl.y > .7 && p.z < -1.86) junta = max(junta, corte(p.z + 1.90) * fx(-.72, .72, p.x));
  if (nl.z < -.3 && p.z < -2.0) { vec2 q = vec2(ax, p.y); if (cai(q, vec2(0., .690), vec2(.835, .122), .012) < 0.) { cor = vec3(.006); f0r = .05; vec2 g = abs(fract(q * vec2(34., 34.)) - .5); em += vec3(.012) * step(.36, max(g.x, g.y)) * step(q.x, .15); }
    if (ax < .215) placaEm(p, .455); if (p.y < .32) cor = vec3(.008); if (p.y > .33 && p.y < .56 && placa_ < .5) { nomeEm(p.xy, vec2(.545, .520), .140); olhoGato(q, vec2(.735, .395), vec2(.070, .0130)); lentinha(q, p.x, vec2(.370, .395), vec2(.062, .0170)); junta = max(junta, corte(p.y - .352)); } }
  if (p.z > 1.578 && p.z < 1.66 && p.y > .610 && ax > .34 && ax < .66 && (nl.z > .2 || cai(vec2(ax, p.y), vec2(.500, .673), vec2(.137, .036), .008) < .003)) { vec2 q = vec2(ax, p.y); cor = vec3(.02); luzF(cob(cai(q, vec2(.438, .673), vec2(.052, .024), .01)) + cob(cai(q, vec2(.565, .673), vec2(.052, .024), .01))); }
  if (nl.z > .2 && p.z > 1.95) { if (ax < .60 && p.y > .215 && p.y < .31) { cor = vec3(.005); f0r *= .3; } if (ax > .685 && ax < .81 && p.y > .27 && p.y < .33) em += vec3(1., .42, .04) * .25 * gLan; }
}` },

barca: { placaY: 0.505, fio: '-263,24 -261,91 -252,106 -243,106 -234,103 -181,103 -111,136 -84,139 -4,140 31,136 111,99 190,95 243,87 252,89 261,88 263,22', fabrica: { cor: [222, 72, 26], roda: 3 }, nome: 'Barca', larg: 2.06, comp: 5.26, alt: 1.40, fator: 1.3, malha: 'barca', tras: [.895, -1.47], frente: [.892, 1.62], e: 1.06, lan: [.60, .82, -2.66], asa: [1.050, -2.40, 1.09], ret: [.945, .98, 1.13, .66], barra: [.850, .850, -2.45], teto: [1.402, -.42, 1.05], banco: [.08, -.02, 1.02], esc: [.62, .200, -2.52], motor: .78, frase: 'Cinco metros de carro. Cada passe vale mais.',
  pele: `
void pele(vec3 p, vec3 nl, float ax){
  if (nl.z < -.2 && p.y > 1.05 && p.z < -1.0) abre(jan(p.x, p.y, 1.080, 1.335, -.710, -.620, .710, .620, .05));
  if (nl.z > .15 && p.z > .1 && p.y > 1.00) abre(jan(p.x, p.y, 1.030, 1.345, -.815, -.660, .815, .660, .05));
  if (abs(nl.x) > .45 && p.y > 1.02 && p.y < 1.36) { abre(jan(p.z, p.y, 1.050, 1.318, -1.340, -.985, -.360, -.360, .03)); abre(jan(p.z, p.y, 1.050, 1.318, -.290, -.290, .720, .200, .03)); }
  if (abs(nl.x) > .5) { junta = max(corte(p.z + .325) * fx(.24, 1.04, p.y), corte(p.z - .860) * fx(.24, 1.0, p.y)); junta = max(junta, corte(p.y - .245) * fx(-1.02, .860, p.z)); junta = max(junta, corte(p.z + 1.17 - .15 * smoothstep(.75, .3, p.y)) * fx(.24, 1.03, p.y)); cromo = max(cromo, max(fx(-.235, -.075, p.z), fx(-1.09, -.93, p.z)) * fx(.862, .884, p.y)); if (abs(p.y - .560) < .015 && ax > .992 && p.z > -.97 && p.z < 1.13) cromo = 1.; }
  if (nl.y > .6 && p.y < 1.10) { junta = max(junta, (1. - uSemCapo) * corte(ax - .840) * fx(1.10, 2.42, p.z)); junta = max(junta, (1. - uSemCapo) * corte(p.z - 1.100) * fx(-.84, .84, p.x)); junta = max(junta, corte(ax - .80) * fx(-2.60, -1.90, p.z)); junta = max(junta, corte(p.z + 1.895) * fx(-.80, .80, p.x)); }
  if (nl.z < -.3 && p.z < -2.45) { vec2 q = vec2(ax, p.y); if (cai(q, vec2(0., .800), vec2(.880, .082), .014) < 0.) { cor = vec3(.007); f0r = .05;
#ifdef LEVE
    float pk = p.x > 0. ? gPis.y : gPis.x; lenteT(q, vec2(.300, .806), vec2(.100, .054), .010, vec3(.36, .006, .012), vec3(1., 1., 0.)); lenteT(q, vec2(.508, .806), vec2(.100, .054), .010, vec3(.36, .006, .012), vec3(1., 1., 0.)); lenteT(q, vec2(.720, .806), vec2(.100, .054), .010, vec3(.55, .17, .01), vec3(0., 0., pk * 5.));
#endif
  } if (p.y > .872 && p.y < .886 && ax < .89) cromo = 1.; if (ax < .215) placaEm(p, .505); if (p.y < .712 && placa_ < .5) { nomeEm(p.xy, vec2(-.610, .668), .150); chaveEm(p.xy, vec2(0., .662), .0130); junta = max(junta, corte(p.y - .622)); if (p.y > .368 && p.y < .398 && ax < .985) { cor = vec3(.012); rug = .45; } if (abs(p.y - .403) < .0055 && ax < .985) cromo = 1.; olhoGato(q, vec2(.800, .320), vec2(.072, .0140)); lentinha(q, p.x, vec2(.480, .505), vec2(.075, .0210)); junta = max(junta, corte(p.y - .285) * step(ax, .9)); } }
  { float zc = p.z + .11 * ax * ax * ax; if (zc > 2.4985 && caixa3(vec3(ax, p.y, zc), vec3(0., .720, 2.555), vec3(.335, .170, .060), .030) < FOLGA) { cromo = 1.; if (ax < .3015 && p.y > .5805 && p.y < .8595 && zc < 2.6085 + FOLGA) { cromo = step(abs(fract(p.x / .0315 + .5) - .5) * .0315, .0046) * (ALTO(zc - 2.5865) ? 1. : 0.); cor = vec3(.004); f0r = .02; } } }
  if (nl.z > .2 && p.z > 2.30) { vec2 q = vec2(ax, p.y); 
    if (cai(q, vec2(.650, .730), vec2(.255, .085), .015) < 0.) { cor = vec3(.012); cromo = 0.; float d = min(cai(q, vec2(.530, .730), vec2(.098, .062), .012), cai(q, vec2(.772, .730), vec2(.098, .062), .012)); luzF(cob(abs(d + .014) - .006) + cob(d + .042) * .5); } else if (ax < .66 && p.y > .25 && p.y < .40) { cor = vec3(.005); f0r *= .3; } }
  if (gV > 0. && gV < .016 && p.y > 1.02) cromo = 1.;
}` }
};
for (const k in F.CARROS) F.CARROS[k].id = k;

// ------------------------------------------------------------------ a pele da frota: uma função só, que lê a ficha de cada carro
// uP: 0-1 vidro da frente, 2-3 vidro de trás, 4-9 três janelas de lado, 10-11 portas, 12 capô, 13 tampa, 14 placa, 15-16 painel de trás,
// ------------------------------------------------------------------ a frota: cada carro traz a própria folha pintada
// tPA cor (na chapa, é a sombra); tPB material, luz de posição, luz de freio ou farol. Quatro vistas: lado, frente, trás, topo.
F.VISTAS = [[0, 0, 1280, 384], [0, 384, 640, 448], [640, 384, 640, 448], [0, 832, 1280, 192]].map(v => [v[0] / 1280, v[1] / 1024, v[2] / 1280, v[3] / 1024]);
F.PELE_FROTA = `
uniform sampler2D tPA; uniform sampler2D tPB; uniform vec4 uVista[4];
#ifndef LOTE
uniform sampler2D tPC; vec3 gNor; float gTem = 0.; // a normal exata da chapa, no espaço do carro
#endif
 uniform vec4 uChassi; uniform vec4 uJan[33]; uniform vec4 uSel; in float vM; // uSel: placa y, nome x, y, meia largura | uChassi: eixo de trás, eixo da frente, raio do arco, altura do eixo
#ifdef LOTE
uniform vec4 uCel;
#endif
bool dentro(vec2 p, int k){ vec4 b = uJan[k]; return p.x > b.x && p.y > b.y && p.x < b.z && p.y < b.w; }
float polig(vec2 p, int k){ float d = 9., s = 1.; vec2 a = uJan[k + 3].zw; for (int i = 0; i < 8; i++) { vec4 q = uJan[k + (i >> 1)]; vec2 b = (i & 1) == 0 ? q.xy : q.zw, e = a - b, w = p - b, m = w - e * clamp(dot(w, e) / max(dot(e, e), 1e-9), 0., 1.); d = min(d, dot(m, m)); bvec3 c = bvec3(p.y >= b.y, p.y < a.y, e.x * w.y > e.y * w.x); if (all(c) || all(not(c))) s = -s; a = b; } return s * sqrt(d); }
void pele(vec3 p, vec3 nl, float ax){
  vec3 a = abs(nl); float meia = uJan[24].w; gPint = 1.; int fo = vM > 19.5 ? int(vM + .5) - 20 : -1; // vista já escolhida na oficina: 0 a 3 ; 4 é qualquer uma menos a de cima
  if (vM > .5 && fo < 0) { gCob = 1.; gPint = 0.; int m = int(vM + .5); // peça solta: cada número é um material
    if (m == 1) { gCob = 0.; gPint = 1.; } else if (m == 2) { cor = vec3(.016); rug = .45; f0r = .035; } else if (m == 3) cromo = 1.; else if (m == 4) { cor = vec3(.008); rug = .03; f0r = .05; }
    else if (m == 5) { float t = step(.5, fract((p.x + p.z) * 60.)) + step(.5, fract((p.y - p.z) * 60.)); cor = vec3(.010 + .012 * t); rug = .06; f0r = .05; }
    else if (m == 6) { cor = vec3(.55); rug = .05; if (nl.z > .4) em += FAROL * (.4 + 7. * gFar); } else if (m == 7) { cor = vec3(.40, .41, .44); rug = .25; f0r = .38; } else if (m == 8) { cor = vec3(.005); rug = .9; f0r = .008; }
    else if (m == 9) { cor = vec3(.25, .004, .010); em += VERM * (gFre * 5. + .25 * gLan); } else if (m == 10) { cor = vec3(.42, .010, .012); rug = .15; } else if (m == 11) { cor = vec3(.60, .40, .010); rug = .15; } else if (m == 12) { cor = vec3(.46, .26, .06); rug = .2; f0r = .30; }
    else if (m == 13) { cor = vec3(.55); rug = .12; } else if (m == 14) { cor = vec3(.02, .07, .34); rug = .15; } else if (m == 15) { cor = vec3(.075, .075, .082); rug = .3; f0r = .16; } else if (m == 16) cromo = 1.; else if (m == 17) { cor = vec3(.50, .15, .01); } else if (m == 18) { cor = vec3(.03, .30, .09); rug = .15; }
    else if (m == 19) { gV = -1.; if (uTipo.y < .5) discard; } return; }
  vec2 rd = vec2(min(abs(p.z - uChassi.x), abs(p.z - uChassi.y)), p.y - uChassi.w);
  if (nl.y < -.62 && p.y < uChassi.w + .06) { cor = vec3(.006); rug = .9; f0r = .01; gPint = 0.; gCob = 1.; return; }
#ifdef LOTE
  if (length(vec2(rd.x, rd.y)) < uChassi.w + .006 && a.x < .8 && ax > meia - .26) { cor = vec3(.008); rug = .8; f0r = .02; gPint = 0.; gCob = 1.; return; }
#else // os vidros primeiro: cada um tem uma caixa em volta, e quem está longe dela nem faz a conta
  { float r = uJan[24].x; if (a.x > .30 && p.y > uJan[24].y) for (int i = 0; i < 4; i++) { if (float(i) >= uJan[24].z) break; if (dentro(vec2(p.z, p.y), 27 + i)) gV = min(gV, polig(vec2(p.z, p.y), i * 4) - r); }
    if (a.x < .75 && p.y > uJan[24].y - .06) { // para-brisa e vigia: só o que está mesmo na superfície do vidro
      vec2 u = vec2(ax, p.y); vec4 S = uJan[25]; if (nl.z > .06 && dentro(u, 31)) gV = min(gV, max(polig(u, 16) - .024, abs(p.z - S.x - p.y * (S.y + p.y * S.z) + S.w * ax * ax) - .030));
      S = uJan[26]; if (nl.z < -.02 && dentro(u, 32)) gV = min(gV, max(polig(u, 20) - .024, abs(p.z - S.x - p.y * (S.y + p.y * S.z) + S.w * ax * ax) - .030)); } }
#endif
  int v; if (fo >= 0 && fo < 4) v = fo; else if (a.z * 1.55 > a.y && a.z > a.x * .95) v = nl.z > 0. ? 1 : 2; else if (a.x > a.y * .80 || nl.y < 0.) v = 0; else v = fo == 4 ? (a.z > a.x ? (nl.z > 0. ? 1 : 2) : 0) : 3; vec2 q = v == 0 ? vec2(p.z, p.y) : v == 3 ? vec2(p.z, ax) : vec2(ax, p.y);
  vec4 L = uVista[v], R = v == 0 ? vec4(0., 0., 1., .375) : v == 1 ? vec4(0., .375, .5, .4375) : v == 2 ? vec4(.5, .375, .5, .4375) : vec4(0., .8125, 1., .1875); vec2 t = clamp((q - L.xy) * L.zw, vec2(.0015, .004), vec2(.9985, .996)); t = R.xy + t * R.zw; float pm = sqrt(L.z * R.z * 1280. * L.w * R.w * 1024.);
#ifdef LOTE
  t = uCel.xy + t * uCel.zw; pm *= .30;
#endif
  float lod = clamp(log2(max(gW * pm * 1.15, .001)) - .35, 0., 5.); vec3 A = textureLod(tPA, t, lod).rgb, B = textureLod(tPB, t, lod).rgb; gCob = smoothstep(.08, .30, B.r); gPint = 1. - gCob;
#ifndef LOTE
  { float l = clamp(log2(max(gW * pm * .575, .001)) - .35, 0., 4.); vec2 r = vec2(textureLod(tPC, vec2(t.x * .5, t.y), l).r, textureLod(tPC, vec2(t.x * .5 + .5, t.y), l).r) * 2.007874 - 1.007874; r *= abs(r); float sx = (p.x < 0. ? -1. : 1.) * smoothstep(.0, .010 + gW, ax); /* no meio do carro a normal passa lisa de um lado para o outro */
    if (v == 0) { vec2 q = nl.yz + r; gNor = vec3(sign(nl.x) * sqrt(max(1. - dot(q, q), .02)), q); } else if (v == 3) { vec2 q = nl.xz + vec2(r.x * sx, r.y); gNor = vec3(q.x, sqrt(max(1. - dot(q, q), .02)), q.y); } else { vec2 q = nl.xy + vec2(r.x * sx, r.y); gNor = vec3(q, sign(nl.z) * sqrt(max(1. - dot(q, q), .02))); }
    gNor = normalize(gNor); gTem = fo < 0 || (v == 0 ? a.x : v == 3 ? a.y : a.z) > .45 ? 1. : 0.; }
#endif
 
  float bri = smoothstep(.45, .64, B.r); cor = mix(cor * (.06 + .94 * A), A, gCob); rug = mix(rug, mix(.42, .03, bri), gCob); f0r = mix(f0r, mix(.030, .062, bri), gCob); if (B.r > .87) cromo = 1.;
  vec2 e = B.gb * B.gb * 1.6; if (e.x + e.y > .002) { float mA = max(A.r, .004), ra = A.g / mA, ambar = smoothstep(.09, .17, ra) * (1. - smoothstep(.45, .62, ra)), claro = smoothstep(.55, .80, ra); vec3 c = A / max(max(A.r, max(A.g, A.b)), .02); float pk = p.x > 0. ? gPis.y : gPis.x;
    if (p.z < 0.) em += mix(c, vec3(1., .02, .035), (1. - ambar) * (1. - claro) * .7) * (e.x * gLan * 3.1 + e.y * (ambar > .5 ? pk * 6. : claro > .5 ? 0. : gFre * 6.5)); else em += (ambar > .5 ? vec3(1., .42, .05) : FAROL) * (e.x * gLan * 2.2 + e.y * (ambar > .5 ? pk * 6. : gFar * 6.5)); if (p.z < 0.) gLente = gCob * bri; }
  if (nl.z < -.40 && p.z < 0.) { if (uSel.w > 0. && abs(p.x - uSel.y) < uSel.w && abs(p.y - uSel.z) < uSel.w * .1463) { placa_ = 2.; gPx = 164. / uSel.w; gPl = vec2((p.x - uSel.y) / uSel.w * .5 + .5, (p.y - uSel.z) / (uSel.w * .2926) + .5); } if (ax < .215) placaEm(p, uSel.x); }
}`;
// ficha compacta -> carro: medidas em milímetros, vistas e janelas em 16 bits
F.registra = function (lista) { for (const [id, marca, nome, ano, grupo, m, frase, visual, J, fio] of lista) { const q = m.map(v => v / 1000), b = atob(J), n = b.length / 2, a = new Float32Array(n); for (let i = 0; i < n; i++) { let v = b.charCodeAt(2 * i) | b.charCodeAt(2 * i + 1) << 8; if (v > 32767) v -= 65536; a[i] = v / 4000; }
  const [larg, comp, alt, xt, zt, xd, zd, R, aro, lr, Ra, lx, ly, lz, fy, ay, az, ae, ty, tz, te, by, bz, be, ex, ey, ez, r0, r1, r2, r3, b0, b1, b2, py, nx, ny, nw, motor, voz, aberto, nj, jy, jr, fx] = q, vis = a.slice(0, 16), jan = new Float32Array(132); jan.set(a.slice(16, 16 + 96)); jan.set(a.slice(112, 120), 100); jan.set([jr, jy, Math.round(nj * 1000), larg / 2], 96); for (let k = 0; k < 6; k++) { const v = jan.subarray(k * 16, k * 16 + 16), X = [0, 1, 2, 3, 4, 5, 6, 7].map(i => v[i * 2]), Y = [0, 1, 2, 3, 4, 5, 6, 7].map(i => v[i * 2 + 1]), m = (k < 4 ? jr : .024) + .072; jan.set([Math.min(...X) - m, Math.min(...Y) - m, Math.max(...X) + m, Math.max(...Y) + m], 108 + k * 4); } for (let i = 0; i < 4; i++) { vis[i * 4 + 2] = 1 / vis[i * 4 + 2]; vis[i * 4 + 3] = 1 / vis[i * 4 + 3]; }
  F.CARROS[id] = { id, marca, nome, ano, grupo, frota: 1, larg, comp, alt, fator: Math.round((1 + (larg - 1.86) * (larg > 1.86 ? 1.5 : .53)) * 20) / 20, malha: id, tras: [xt, zt], frente: [xd, zd], e: R / .342, aro, lr, lan: [lx, ly, lz], fy, fx, asa: [ay, az, ae], teto: [ty, tz, te], banco: [by, bz, be], esc: [ex, ey, ez], ret: [r0, r1, r2, r3], barra: [b0, b1, b2], motor, voz: Math.round(voz * 1000), aberto: aberto > 0, frase, fabrica: visual, vis, jan, chassi: new Float32Array([zt, zd, Ra, R]), sel: new Float32Array([Math.abs(ex) < .265 && Math.abs(ey - py) < .107 ? ey + .175 : py, nx, ny, nw]) /* placa que caía atrás do escape sobe */, fio }; } };
}
