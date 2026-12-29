// O que serve em cada carro. Peça que não combina com a carroceria some da bancada; o que já estava montado vira a mais parecida que serve.
window.FINO = window.FINO || {};
{
const F = FINO, M = F.MODS, P = F.PECAS, D = F.LATARIA;
const DA_CASA = { navalha: [1995, 'jdm'], pulga: [1970, 'mini'], cacamba: [1989, 'eua'], bruta: [1969, 'eua'], cunha: [1986, 'exo'], barca: [1964, 'eua'] };
// que tipo de carro é: o corpo, a idade e o espaço que ele tem para peça
F.classe = K => { if (K.classe) return K.classe; const E = F.encaixe(K.id), f = E.forma, [ano, gr] = DA_CASA[K.id] || [K.ano, K.grupo], alto = /^(jipe|suv|picape)$/.test(f), atras = /^(meio|tras)$/.test(f);
  return K.classe = { f, ano, gr, alto, atras, picape: f === 'picape', casa: /^(hatch|perua|suv|jipe)$/.test(f), hatch: /^(hatch|perua)$/.test(f), meio: f === 'meio', muscle: f === 'muscle', japa: gr === 'jdm' && !alto && !atras && ano <= 2003, velho: ano <= 1987, aberto: !!K.aberto, h: E.tf[0] - E.gc, vidro: E.zrt - E.zbl, vaoL: F.vaoLanterna ? F.vaoLanterna(K, E) : 1 }; };
const sim = () => true, chao = c => !c.alto, frenteM = c => !c.atras;
const SERVE = {
  frente: { serra: chao, corte: chao, presas: chao, endurance: chao, duasbocas: chao, degrau: chao, bico: chao, tubarao: chao, rali: c => c.h > .235, arrancada: c => !c.atras && c.f !== 'jipe' && c.h > .26, aberta: c => !c.alto && !c.atras && c.h > .27, tubular: c => c.alto || c.hatch, mato: c => c.alto, retro: c => c.velho && c.h > .24, queixo: c => c.japa },
  traseira: { quadra: chao, guelras: chao, tunel: chao, presas: chao, corrida: chao, caixote: chao, arraia: chao, aberta: c => !c.alto && !c.atras, queixo: c => c.japa, retro: c => c.velho, tubo: c => c.alto },
  lamina: { '*': chao, borracha: sim, pa: c => c.japa }, canards: { '*': chao }, difusor: { '*': chao },
  capo: Object.fromEntries('tomada tomadao gemeas reversa touro'.split(' ').map(k => [k, frenteM])),
  paralama: { trilha: c => c.alto || c.hatch },
  saia: { estribo: c => c.alto, cano: c => c.alto || c.muscle, prancha: chao, tirantes: chao, onda: chao, lamina: chao, dentes: chao, dupla: chao },
  lateral: { boca: c => !c.alto && !c.atras, canos: c => !c.alto && !c.atras, lamina: chao },
  retrovisor: { caminhao: c => c.alto, para_lama: c => !c.atras && !c.alto && (c.velho || c.japa && c.ano <= 1993), redondo: c => c.ano <= 1990, camera: c => c.ano >= 1990, corrida: chao },
  persiana: { '*': c => !c.casa && !c.picape && !c.aberto && c.vidro >= .28 },
  antena: { '*': c => !c.meio }, trava: { couro: frenteM }, farolD: { milhas: c => !c.meio && c.h > .28 }, lanternaD: { inteira: c => c.vaoL > .07 },
  asa: { '*': c => !c.casa && !c.picape, liso: sim, a_labio: sim, a_patinho: c => !c.picape, a_patao: c => !c.alto, a_virgula: c => !c.alto, a_baixa: sim, a_ponte: c => !c.alto, a_dupla90: c => !c.alto, a_arranque: c => !c.casa && !c.picape && !c.meio, a_arranhaceu: c => !c.casa && !c.picape && (c.japa || c.muscle || c.f === 'cupe') },
  teto: { '*': c => !c.aberto, nada: sim, bagageiro: c => !c.aberto && !c.meio, prancha: c => !c.aberto && !c.meio && c.f !== 'gt', luzes: c => !c.aberto && !c.meio && c.f !== 'gt', letreiro: c => !c.aberto && !c.meio, t_antenas: c => !c.aberto && !c.meio, t_espinha: c => !c.aberto && !c.alto && !c.picape },
  escape: { takeyari: c => c.japa, lateral: c => !c.alto && !c.meio, e_chamine: c => c.picape, e_capo: c => !c.alto && !c.atras, e_paralama: c => !c.alto && !c.atras, e_alto: c => !c.alto && !c.casa },
  lente: { barra: c => c.vaoL > .07 }, kit: { bambu: c => c.japa }
};
const ALTO = { frente: { serra: 'rua', corte: 'limpa', presas: 'bocao', endurance: 'colmeia', tubarao: 'rua', duasbocas: 'colmeia', degrau: 'bocao', bico: 'bocao', aberta: 'tubular', queixo: 'limpa' }, traseira: { '*': 'rua', retro: 'limpa', queixo: 'limpa' }, saia: { '*': 'reta', onda: 'larga', dupla: 'larga' }, asa: { '*': 'a_baixa', a_patao: 'a_patinho', a_virgula: 'a_patinho', pato: 'a_patinho' } };
const TROCA = {
  frente: { mato: 'rali', tubular: 'rali', retro: 'limpa', queixo: 'degrau', aberta: 'bocao', arrancada: 'limpa', rali: 'rua' }, traseira: { retro: 'limpa', queixo: 'caixote', aberta: 'corrida', tubo: 'rua' }, lamina: { pa: 'bico' },
  capo: { tomada: 'narinas', tomadao: 'extratores', gemeas: 'narinas', reversa: 'central', touro: 'duploressalto' }, paralama: { trilha: 'rebite' }, saia: { estribo: 'reta', cano: 'rente' },
  retrovisor: { caminhao: 'esportivo', para_lama: 'esportivo', redondo: 'capacete', camera: 'esportivo', corrida: 'esportivo' }, escape: { takeyari: 'e_orgao', e_chamine: 'e_titanio', e_capo: 'e_titanio', e_paralama: 'e_titanio', lateral: 'e_titanio', e_alto: 'e_titanio' },
  lente: { barra: 'original' }, asa: { rua: 'a_baixa', pato: 'a_patinho', duplo: 'a_dupla90', a_biplano: 'a_dupla90', a_triplano: 'a_dupla90', a_sakura: 'a_dupla90', a_baleia: 'a_patao', a_arranque: 'a_gt', a_arranhaceu: 'a_gt', '*': 'a_ponte' }, teto: { '*': 'nada' }
};
F.serve = (k, id, K) => { const r = SERVE[k]; if (!r || !K || id === 'fabrica') return true; const f = r[id] || r['*']; return !f || !!f(F.classe(K)); };
// a mais parecida que serve; sem nenhuma, fica a de fábrica
F.queServe = (k, id, K) => { let n = 0; while (id && id !== 'fabrica' && !F.serve(k, id, K) && n++ < 4) { const c = F.classe(K), a = c.picape && k === 'asa' ? { '*': 'a_labio' } : c.alto && ALTO[k], t = TROCA[k] || {}; id = a && (a[id] || a['*']) || t[id] || t['*'] || 'fabrica'; } return n >= 4 ? 'fabrica' : id; };
const carroDe = u => F.CARROS[(u || F.guarda.d.usa).carro] || F.CARROS.navalha;
F.opcoes = (k, K = carroDe()) => { const O = F.cat(k); return O && O.itens ? O.itens.filter(p => F.serve(k, p.id, K)) : []; };
// na hora de montar a aparência: troca o que não serve, sem mexer no que está guardado
F.ajeita = usa => { const K = carroDe(usa), of = usa.of || {}, n = { ...usa }, o = { ...of }; let mudou = false; for (const k of ['asa', 'teto', 'escape', 'lente']) { const q = F.queServe(k, usa[k], K); if (q !== usa[k]) { n[k] = q; mudou = true; } } for (const k in SERVE) if (M[k] && o[k]) { const q = F.queServe(k, o[k], K); if (q !== o[k]) { if (q === 'fabrica') delete o[k]; else o[k] = q; mudou = true; } } if (!mudou) return usa; n.of = o; return n; };
{ const antes = F.aparencia; F.aparencia = (usa, bairro) => antes(F.ajeita(usa), bairro); }
// ---- os kits mudam com o tipo do carro: cada `se` é [quando, troca na lataria, troca no resto]
const k = id => F.KITS.find(q => q.id === id), SE = {
  trilha: [[c => !c.alto, { frente: 'rali', saia: 'reta', paralama: 'rebite', capo: 'touro', retrovisor: null, farolD: 'milhas' }, { escape: 'e_titanio', teto: 'luzes', asa: 'a_patinho' }], [c => c.meio, { farolD: null, capo: 'duploressalto' }, { teto: 't_tomadao' }]],
  brutal: [[c => c.atras, { frente: 'limpa', capo: 'corte', motor: 'voito', sopro: 'compressor', lateral: null }, { asa: 'a_gt' }], [c => c.casa || c.picape, {}, { asa: 'a_patinho' }]],
  exposicao: [[c => c.casa || c.picape, {}, { asa: 'a_ponte' }]], prova: [[c => c.casa, {}, { asa: 'a_dupla90', escape: 'e_titanio' }]],
  caveira: [[c => c.atras || c.alto, { frente: 'limpa', frenteC: 'cru', traseira: 'corrida', traseiraC: 'cru', farolD: 'grade' }, { escape: 'e_titanio' }]], madrugada: [[c => c.casa, {}, { asa: 'a_ponte' }]], foguete: [[c => c.atras, {}, { asa: 'a_patinho' }]]
};
{ const q = k('periferia'), b = JSON.parse(JSON.stringify(q)); F.KITS.splice(F.KITS.indexOf(q) + 1, 0, { ...b, id: 'bambu', nome: 'Bambu' });
  q.of = { frente: 'limpa', lamina: 'rente', saia: 'larga', traseira: 'limpa', borda: 'polida', pneu: 'risco', som: 'muralha', pendura: 'dados', tubos: 'lados', capo: 'narinas', aroTam: '18', pos: { cf: .03, ct: .04, af: -.05, at: -.05 } }; q.usa = { asa: 'a_patinho', roda: 'r_arraste', aro: 'ouro', escape: 'e_orgao', acab: 'glitter', susp: 'baixa' };
  k('rali').usa.asa = 'a_dupla90'; M.kit.itens = [...F.KITS.map(({ id, nome }) => ({ id, nome })), M.kit.itens[M.kit.itens.length - 1]]; }
const RODA = { pequeno: -2, alto: 1 };
F.usaKit = id => { const q = k(id), u = F.guarda.d.usa, of = F.OF(), K = carroDe(), c = F.classe(K); if (!q) return; const fica = {}, n = JSON.parse(JSON.stringify(q.of)), us = { ...q.usa }; for (const z of ['cor2', 'cor2M', 'partes', 'vinil', 'vinilF', 'placaE', 'neonR', 'corD', 'corDM']) if (of[z] !== undefined) fica[z] = of[z];
  for (const [quando, a, b] of SE[id] || []) if (quando(c)) { for (const z in a) if (a[z] === null) delete n[z]; else n[z] = a[z]; Object.assign(us, b); }
  for (const z in SERVE) if (M[z] && n[z]) { const v = F.queServe(z, n[z], K); if (v === 'fabrica') { delete n[z]; delete n[z + 'C']; } else n[z] = v; } for (const z of ['asa', 'teto', 'escape']) if (us[z]) us[z] = F.queServe(z, us[z], K);
  if (n.aroTam) { const R = K.e * .342 * 2 / .0254, max_ = Math.floor(R * .80), min_ = Math.ceil(R * .52); n.aroTam = String(F.clamp(+n.aroTam, Math.min(min_, max_), max_)); }
  u.of = { ...fica, ...n, ...(id === 'fabrica' ? {} : { kit: id }) }; for (const z in us) { const p = P[z].itens.find(i => i.id === us[z]); if (p && F.tem(z, p)) u[z] = p.id; } };
}
