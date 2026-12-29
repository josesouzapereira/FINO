// A pele das peças de oficina: cada ponto da malha diz de que material é feito.
window.FINO = window.FINO || {};
FINO.PELE_PECA = `
in float vM; in float vO; uniform vec4 uSel; uniform vec3 uTintas[4]; // segunda cor, tampa do motor, detalhe, neon
float hexa(vec2 q){ vec2 s = vec2(1., 1.7320508), a = mod(q, s) - s * .5, b = mod(q - s * .5, s) - s * .5, g = abs(dot(a, a) < dot(b, b) ? a : b); return .5 - max(dot(g, s * .5), g.x); }
float fio(float d, float w, float e){ return 1. - smoothstep(w - e, w + e, abs(d)); }
void pele(vec3 p, vec3 nl, float ax){
  gCob = 1.; gPint = 0.; int m = int(vM + .5); vec3 a = abs(nl);
  if (m == 1) { gCob = 0.; gPint = 1.; if (nl.z < -.40 && p.z < 0. && ax < .215) { placaEm(p, uSel.x); if (placa_ > .5) { gPint = 1. - gPc; gCob = gPc; } } return; }
  if (nl.z < -.40 && p.z < 0. && ax < .215 && (m < 6 || m == 7 || (m > 24 && m < 28))) placaEm(p, uSel.x); // para-choque de carbono, preto ou cromado também segura a placa
  if (m == 2) { cor = vec3(.016); rug = .45; f0r = .035; } else if (m == 3 || m == 16) cromo = 1.; else if (m == 4) { cor = vec3(.008); rug = .03; f0r = .05; }
  else if (m == 5) tramado(p, a);
  else if (m == 6) { cor = vec3(.55); rug = .05; em += FAROL * (.4 + 7. * gFar) * max(a.z, .2); } else if (m == 7) { cor = vec3(.40, .41, .44); rug = .25; f0r = .38; } else if (m == 8) { cor = vec3(.004); rug = .9; f0r = .008; }
  else if (m == 9) { cor = vec3(.25, .004, .010); em += VERM * (gFre * 5. + .25 * gLan); } else if (m == 10) { cor = vec3(.42, .010, .012); rug = .12; } else if (m == 11) { cor = vec3(.60, .40, .010); rug = .12; } else if (m == 12) { cor = vec3(.46, .26, .06); rug = .2; f0r = .30; }
  else if (m == 13) { cor = vec3(.55); rug = .10; } else if (m == 52) { cor = vec3(.55, .485, .35); rug = .12; } else if (m == 14) { cor = vec3(.02, .07, .34); rug = .12; } else if (m == 15) { cor = vec3(.075, .075, .082); rug = .3; f0r = .16; } else if (m == 17) { cor = vec3(.50, .15, .01); em += vec3(1., .33, .02) * .10 * gLan; } else if (m == 18) { cor = vec3(.03, .30, .09); rug = .15; }
  else if (m == 21) { vec2 q = plano(p, a) / .030; float e = gW / .030, d = hexa(q), k = 1. - smoothstep(.07 - e * .7, .11 + e * .7, d); cor = mix(vec3(.0015), vec3(.030), k); f0r = mix(.004, .06, k); rug = mix(.9, .22, k); }
  else if (m == 22) { vec2 q = plano(p, a) * mat2(.7071, .7071, -.7071, .7071) / .017; float e = gW / .017, k = max(fio(fract(q.x) - .5, .085, e), fio(fract(q.y) - .5, .085, e)); k = mix(k, .32, smoothstep(.35, .8, e)); cor = mix(vec3(.0015), vec3(.24, .24, .26), k); f0r = mix(.004, .30, k); rug = .30; }
  else if (m == 23) { float y = a.y > .7 ? p.z : p.y, t = fract(y / .028), e = gW / .028; float k = smoothstep(.30 - e, .30 + e, t); cor = mix(vec3(.0015), vec3(.010 + .020 * t), k); f0r = mix(.004, .055, k * t); rug = .25; }
  else if (m == 24) { /* colmeia de alumínio: tubos deitados, claros, e aletas finas e escuras no meio */ vec2 q = plano(p, a); float e = gW / .021, t = fract(q.y / .021), tb = 1. - smoothstep(.13 - e, .13 + e, abs(t - .5)), f = mix(.30 + .70 * step(.5, fract((q.x + .3 * q.y) / .0046)), .62, smoothstep(.0010, .0032, gW)); cor = mix(vec3(.052, .054, .058) * f, vec3(.34, .345, .36), tb); rug = mix(.55, .30, tb); f0r = mix(.035, .30, tb); }
  else if (m == 25) { cor = uTintas[0]; } else if (m == 26) { vec2 q = plano(p, a) * 34.; vec3 r = texture(tRuido, q * .021).rgb; float h = hu(ivec3(ivec2(floor(q + r.xy * 3.4)) + 300, 7)), k = 1. - smoothstep(.006, .02, gW); cor = vec3(mix(.016, .006 + .040 * h * h, k)); rug = .05; f0r = .045 + .06 * h * k; }
  else if (m == 27) { cor = vec3(.155, .160, .168); rug = .62; f0r = .03; } else if (m == 28) { cor = vec3(.011); rug = .75; f0r = .02; }
  else if (m == 29) { float t = fract(p.z * 5.2 + texture(tRuido, p.xz * 2.1).r * .16); vec3 c = mix(vec3(.42, .30, .16), vec3(.30, .10, .34), smoothstep(.15, .45, t)); c = mix(c, vec3(.08, .18, .52), smoothstep(.45, .72, t)); cor = mix(c, vec3(.40, .38, .36), smoothstep(.80, 1., t)); rug = .16; f0r = .34; }
  else if (m == 30) { cor = vec3(.48, .20, .09); rug = .18; f0r = .34; } else if (m == 31) { cor = vec3(.17, .03, .40); rug = .16; f0r = .28; }
  else if (m == 32) { cor = vec3(.02); em += uTintas[3] * (2.4 + .5 * mundo.w) + .25; } else if (m == 33) { cor = vec3(.20, .004, .008); em += VERM * (.25 * gLan + gFre * 5. + 2.6 * step(.5, fract(cam.w * 3.6))); }
  else if (m == 34) { float t = fract((p.z + p.x * .4 + p.y * .7) / .030); cor = vec3(.30, .23, .14) * (.55 + .45 * smoothstep(.0, .25, t)); rug = .8; f0r = .02; } else if (m == 35) { cor = vec3(.050, .046, .044) * (.7 + .6 * texture(tRuido, plano(p, a) * 3.).r); rug = .6; f0r = .05; }
  else if (m == 36) { cor = uTintas[1] * (.86 + .28 * texture(tRuido, plano(p, a) * 26.).r); rug = .34; f0r = .05; } else if (m == 37) { cor = vec3(.02, .022, .026); rug = .02; f0r = .09; }
  else if (m == 38) { vec2 q = plano(p, a); float r = texture(tRuido, vec2(q.x * .35, q.y * 6.)).r; cor = mix(vec3(.20, .085, .025), vec3(.34, .17, .06), r); rug = .30; } else if (m == 39) { float mi = 1. - vO; cor = vec3(.46, .30, .035) * (.35 + .65 * mi); rug = .06; em += mix(vec3(1., .46, .03), vec3(1., .74, .20), mi * mi) * (.10 + 2.7 * gFar) * (.10 + mi * mi) * max(a.z, .2); }
  else if (m == 40) { cor = vec3(.42, .38, .26) * (.8 + .4 * texture(tRuido, plano(p, a) * 9.).r); rug = .5; } else if (m == 41) { cor = uTintas[2] * .6; rug = .8; f0r = .02; }
  else if (m == 42) { cor = uTintas[2]; } else if (m == 43) { cor = vec3(.33, .335, .35) * (.8 + .4 * texture(tRuido, vec2(p.x * 1.2, p.y * 40. + p.z * 40.)).r); rug = .30; f0r = .30; }
  else if (m == 44) { cor = vec3(.40); rug = .06; em += FAROL * (1.1 + 2.6 * gFar); } else if (m == 45) { cor = vec3(.25, .004, .010); em += VERM * (1.6 * gLan + gFre * 4.5) + vec3(1., .5, .45) * .25 * (gLan + gFre); }
  else if (m == 46) { cor = vec3(.030); rug = .35; f0r = .08; em += uTintas[3] * .10 * mundo.w; }
  else if (m == 47 || m == 48) { vec2 q = p.zy; float r = length(q), an = atan(q.y, q.x), s = an * 5.7296 + r * 60., fu = 1. - smoothstep(.0042, .0060, length(vec2((fract(s) - .5) * .1745 * r, (fract(r * 46. + step(.5, fract(s * .5)) * .5) - .5) * .0217))), k = 1. - smoothstep(.003, .009, gW); cor = m == 47 ? vec3(.34) * (.86 + .14 * sin(r * 900.) * k) : vec3(.045, .042, .040); cor *= 1. - .85 * fu * k * step(.7, a.x); rug = m == 47 ? .22 : .45; f0r = m == 47 ? .36 : .10; em += vec3(1., .16, .02) * smoothstep(.6, 1., gFre) * .30; }
  else if (m == 49) { cor = uTintas[3] * .3; rug = .04; f0r = .08; em += uTintas[3] * .35; }
  if (placa_ > .5 && gPc > .5) cromo = 0.;
}`;
