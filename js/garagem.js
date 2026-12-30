// Garagem: tudo é visual, menos a largura do carro. Cada peça sai por uma façanha, nunca comprada.
window.FINO = window.FINO || {};
{
const F = FINO, cor = F.cor;
// q: dados da corrida que acabou; t: totais guardados; n: ordem de dificuldade, para sugerir a próxima peça
const chegou = nome => (q, t) => t.longe >= F.bairros.findIndex(b => b.nome === nome), com = (id, m) => (q, t) => (t.rodou[id] || 0) >= m, mil = n => n.toLocaleString('pt-BR');
const finos = (n, d) => ({ n: d, como: `Tire ${n} finos numa corrida`, ok: q => q.finos >= n }), total = (n, d) => ({ n: d, como: `Tire ${n} finos no total`, ok: (q, t) => t.finos >= n }), pts = (n, d) => ({ n: d, como: `Faça ${mil(n)} pontos numa corrida`, ok: (q, t) => Math.max(q.pontos, t.pontos) >= n }), km = (n, d) => ({ n: d, como: `Rode ${n} km numa corrida`, ok: (q, t) => Math.max(q.dist, t.dist) >= n * 1000 }), cm = (n, d) => ({ n: d, como: `Passe a ${n} cm ou menos de alguém`, ok: (q, t) => t.melhor !== null && t.melhor <= n }), seg = (n, d) => ({ n: d, como: `Emende ${n} finos sem parar`, ok: q => q.maiorCorrente >= n }), tur = (n, d) => ({ n: d, como: `Use ${n} turbos no total`, ok: (q, t) => t.turbos >= n }), lugar = (nome, frase, d) => ({ n: d, como: frase, ok: chegou(nome) });
const K = F.CARROS, carro = (id, o) => ({ id, nome: K[id].nome, ...o });

F.PECAS = {
  carro: { nome: 'Carro', itens: [carro('navalha', { patio: 'casa' }), carro('pulga', { patio: 'casa' }), carro('cacamba', { patio: 'casa', ...seg(5, 1) }), carro('bruta', { patio: 'casa', ...km(2, 2) }), carro('cunha', { patio: 'casa', n: 4, como: 'Use 2 turbos numa corrida', ok: q => q.turbos >= 2 }), carro('barca', { patio: 'casa', ...total(60, 5) })] },
  pintura: { nome: 'Pintura', itens: [
    { id: 'fabrica', nome: 'De fábrica', tom: 'fabrica' },
    { id: 'piche', nome: 'Piche', pinta: [.004, .004, .006], tom: '#1b1822' },
    { id: 'medida', nome: 'Sob medida', medida: 1, tom: 'medida' },
    { id: 'vinho', nome: 'Vinho', pinta: [.085, .002, .010], tom: '#7d0f22', ...lugar('Liberdade', 'Chegue na Liberdade', 1) },
    { id: 'cobre', nome: 'Cobre', pinta: [.36, .085, .018], tom: '#c4662b', ...lugar('Túnel', 'Entre no Túnel', 4) },
    { id: 'noite', nome: 'Azul-noite', pinta: [.006, .020, .15], tom: '#16399a', ...lugar('Marginal', 'Chegue na Marginal', 6) },
    { id: 'garrafa', nome: 'Verde-garrafa', pinta: [.004, .060, .030], tom: '#0f5a3e', ...lugar('Minhocão', 'Chegue no Minhocão', 8) },
    { id: 'gelo', nome: 'Gelo', pinta: [.52, .54, .60], tom: '#dfe3ee', ...lugar('Apagão', 'Chegue no Apagão', 10) },
    { id: 'violeta', nome: 'Violeta', pinta: [.105, .008, .26], tom: '#6a1fc0', ...pts(8000, 7) },
    { id: 'ouro', nome: 'Ouro', pinta: [.62, .33, .055], tom: '#e2a93a', n: 12, como: 'Dê uma volta inteira na cidade', ok: (q, t) => t.longe >= F.bairros.length }
  ] },
  // flocos, aspereza, pérola, cromo
  acab: { nome: 'Acabamento', itens: [
    { id: 'fabrica', nome: 'De fábrica' }, { id: 'verniz', nome: 'Verniz', acab: [0, 0, 0, 0] }, { id: 'metalico', nome: 'Metálico', acab: [1, 0, 0, 0] },
    { id: 'fosco', nome: 'Fosco', acab: [0, .62, 0, 0], n: 3, como: 'Rode 10 km no total', ok: (q, t) => t.km >= 10000 },
    { id: 'perola', nome: 'Pérola', acab: [.5, 0, .75, 0], gira: .10, ...pts(5000, 5) },
    { id: 'camaleao', nome: 'Camaleão', acab: [.6, 0, 1, 0], gira: .42, ...cm(15, 4) },
    { id: 'cromo', nome: 'Cromado', acab: [0, 0, 0, .92], ...pts(12000, 9) }
  ] },
  adesivo: { nome: 'Adesivo', itens: [
    { id: 'fabrica', nome: 'De fábrica' }, { id: 'sem', nome: 'Sem adesivo', curto: 'Sem' }, { id: 'faixas', nome: 'Faixas' }, { id: 'calcada', nome: 'Calçada' },
    { id: 'risco', nome: 'Risco', ...finos(5, 1) }, { id: 'numero', nome: 'Número', n: 2, como: 'Corra 5 vezes', ok: (q, t) => t.corridas >= 5 }, { id: 'yoru', nome: '夜', curto: '夜', jp: 1, ...lugar('Liberdade', 'Chegue na Liberdade', 2) },
    { id: 'pixo', nome: 'Pixo', ...lugar('Túnel', 'Entre no Túnel', 5) }, { id: 'letra', nome: 'Letreiro', ...cm(20, 3) }, { id: 'volume', nome: 'Volume', n: 4, como: 'Rode 1 km com a Caçamba', ok: com('cacamba', 1000) },
    { id: 'prototipo', nome: 'Protótipo', n: 8, como: 'Dirija os seis carros', ok: (q, t) => Object.keys(t.rodou).length >= 6 }
  ] },
  neon: { nome: 'Neon', itens: [
    { id: 'sem', nome: 'Sem neon', neon: null, tom: null }, { id: 'violeta', nome: 'Violeta', neon: '#8a1cff', tom: '#a848ff' }, { id: 'rosa', nome: 'Rosa', neon: '#ff1f9a', tom: '#ff4bb0' },
    { id: 'vermelho', nome: 'Vermelho', neon: '#ff0f2a', tom: '#ff2f45', ...finos(10, 2) }, { id: 'ambar', nome: 'Âmbar', neon: '#ff6a0a', tom: '#ff8a2a', ...seg(8, 4) },
    { id: 'azul', nome: 'Azul', neon: '#0a4cff', tom: '#3f7dff', n: 6, como: 'Use 3 turbos numa corrida', ok: q => q.turbos >= 3 }, { id: 'verde', nome: 'Verde', neon: '#08e07a', tom: '#2df09a', n: 3, como: 'Passe no vão entre dois carros 5 vezes', ok: (q, t) => t.vaos >= 5 },
    { id: 'branco', nome: 'Branco', neon: '#c8d2ff', tom: '#ffffff', ...cm(5, 7) }, { id: 'ritmo', nome: 'No ritmo', neon: '#ff1f9a', tom: 'pulso', pulsa: 1, ...tur(5, 5) }, { id: 'bairro', nome: 'Cor do bairro', neon: 'bairro', tom: 'arco', ...total(100, 8) }
  ] },
  farol: { nome: 'Farol', itens: [
    { id: 'frio', nome: 'Branco', farol: [.82, .90, 1.02], tom: '#eef4ff' }, { id: 'amarelo', nome: 'Amarelo', farol: [1.15, .74, .14], tom: '#ffc93a' }, { id: 'azul', nome: 'Azul', farol: [.30, .55, 1.35], tom: '#4f8dff', n: 2, como: 'Passe no vão entre dois carros', ok: (q, t) => t.vaos >= 1 },
    { id: 'rosa', nome: 'Rosa', farol: [1.15, .30, .80], tom: '#ff5fc0', ...total(30, 3) }, { id: 'verde', nome: 'Verde', farol: [.28, 1.10, .42], tom: '#4dff8a', ...lugar('Minhocão', 'Chegue no Minhocão', 8) }
  ] },
  lente: { nome: 'Lanterna', itens: [ { id: 'original', nome: 'Original', lente: 0 }, { id: 'fume', nome: 'Fumê', lente: 2 }, { id: 'cristal', nome: 'Cristal', lente: 1, ...km(1, 1) }, { id: 'barra', nome: 'Barra', lente: 3, ...seg(6, 3) }, { id: 'varre', nome: 'Varredura', lente: 4, ...lugar('Marginal', 'Chegue na Marginal', 6) } ] },
  // cor do vidro, escuro, bolha de sabão
  vidro: { nome: 'Vidro', itens: [ { id: 'claro', nome: 'Claro', vidro: [.004, .005, .008, .30, 0] }, { id: 'fume', nome: 'Fumê', vidro: [.003, .003, .004, .80, 0] }, { id: 'bolha', nome: 'Bolha de sabão', curto: 'Bolha', vidro: [.004, .002, .008, .55, 1], ...pts(10000, 8) } ] },
  fogo: { nome: 'Fogo', itens: [ { id: 'brasa', nome: 'Brasa', fogo: [1, .26, .04], tom: '#ff7a2a' }, { id: 'azul', nome: 'Azul', fogo: [.10, .34, 1], tom: '#3f7dff' }, { id: 'violeta', nome: 'Violeta', fogo: [.60, .08, 1], tom: '#b24bff', ...tur(8, 5) }, { id: 'verde', nome: 'Verde', fogo: [.10, 1, .30], tom: '#3dff7a', ...tur(20, 8) } ] },
  roda: { nome: 'Rodas', itens: [
    { id: 'fabrica', nome: 'De fábrica' },
    { id: 'estrela', nome: 'Estrela', roda: 0 }, { id: 'calota', nome: 'Calota', roda: 7 }, { id: 'tala', nome: 'Tala larga', curto: 'Tala', roda: 6, ...finos(8, 2) }, { id: 'turbina', nome: 'Turbina', roda: 5, ...tur(4, 4) }, { id: 'dupla', nome: 'Dupla', roda: 1, ...km(3, 4) }, { id: 'trama', nome: 'Trama', roda: 2, ...finos(25, 7) }, { id: 'disco', nome: 'Disco', roda: 3, ...km(6, 8) }, { id: 'fio', nome: 'Fio', roda: 4, ...cm(10, 5) } ] },
  aro: { nome: 'Cor da roda', itens: [ { id: 'fabrica', nome: 'De fábrica', tom: 'fabrica' }, { id: 'prata', nome: 'Prata', aro: [.42, .42, .46, 1], tom: '#c9ccd6' }, { id: 'preto', nome: 'Preto', aro: [.045, .045, .05, .8], tom: '#2a2a30' }, { id: 'branco', nome: 'Branco', aro: [.66, .66, .70, 0], tom: '#ffffff', n: 1, como: 'Corra 3 vezes', ok: (q, t) => t.corridas >= 3 }, { id: 'ouro', nome: 'Ouro', aro: [.66, .38, .08, 1], tom: '#e2a93a', ...pts(6000, 5) }, { id: 'neon', nome: 'Cor do neon', aro: 'neon', tom: 'arco', ...finos(12, 4) } ] },
  asa: { nome: 'Aerofólio', itens: [ { id: 'fabrica', nome: 'De fábrica' }, { id: 'rua', nome: 'Rua', asa: 2 }, { id: 'liso', nome: 'Sem aerofólio', curto: 'Sem', asa: 0 }, { id: 'pato', nome: 'Rabo de pato', curto: 'Pato', asa: 1, n: 3, como: 'Perca um retrovisor', ok: (q, t) => t.retrovisores >= 1 }, { id: 'gt', nome: 'GT', asa: 3, ...tur(10, 6) }, { id: 'duplo', nome: 'Duplo', asa: 4, ...pts(15000, 10) } ] },
  escape: { nome: 'Escape', itens: [ { id: 'fabrica', nome: 'De fábrica' }, { id: 'duplo', nome: 'Duplo' }, { id: 'central', nome: 'Central' }, { id: 'quatro', nome: 'Quatro bocas', curto: 'Quatro', ...km(2, 2) }, { id: 'lateral', nome: 'Lateral', n: 5, como: 'Rode 1 km com a Bruta', ok: com('bruta', 1000) }, { id: 'takeyari', nome: 'Takeyari', n: 7, como: 'Rode 1 km com a Barca', ok: com('barca', 1000) } ] },
  susp: { nome: 'Suspensão', itens: [ { id: 'fabrica', nome: 'De fábrica' }, { id: 'rua', nome: 'Rua', susp: 0, camb: 0 }, { id: 'baixa', nome: 'Baixa', susp: -.038, camb: .045 }, { id: 'chao', nome: 'No chão', susp: -.066, camb: .105, n: 6, como: 'Perca 5 retrovisores no total', ok: (q, t) => t.retrovisores >= 5 }, { id: 'alta', nome: 'Alta', susp: .075, camb: -.01, n: 3, como: 'Rode 5 km no total', ok: (q, t) => t.km >= 5000 } ] },
  teto: { nome: 'Teto', itens: [ { id: 'nada', nome: 'Nada' }, { id: 'bagageiro', nome: 'Bagageiro' }, { id: 'prancha', nome: 'Prancha', ...lugar('Marginal', 'Chegue na Marginal', 6) }, { id: 'luzes', nome: 'Faróis de milha', curto: 'Milha', ...lugar('Apagão', 'Chegue no Apagão', 10) }, { id: 'letreiro', nome: 'Letreiro', ...total(150, 9) } ] }
};
// o pátio: a frota inteira, por origem. O primeiro de cada grupo já vem aberto; os outros abrem com chave.
F.PATIOS = [['casa', 'Da casa'], ['jdm', 'Japão'], ['ale', 'Alemanha'], ['eur', 'Itália, Inglaterra e França', 'Europa'], ['eua', 'Muscle'], ['suv', 'SUVs e picapes'], ['mini', 'Compactos'], ['exo', 'Exóticos']];
{ const visto = {}; for (const id in K) if (K[id].frota) { const g = K[id].grupo; F.PECAS.carro.itens.push({ id, nome: K[id].nome, patio: g, chave: !!visto[g] }); visto[g] = 1; } }
F.FINOS_POR_CHAVE = 6;
F.chaves = () => { const d = F.guarda.d; return 3 + Math.floor(d.finos / F.FINOS_POR_CHAVE) - d.tem.carro.filter(id => K[id] && K[id].frota).length; };
F.GRUPOS = [['Carro', ['carro']], ['Cor', ['pintura', 'acab', 'adesivo']], ['Luz', ['neon', 'farol', 'lente', 'vidro', 'fogo']], ['Roda', ['roda', 'aro']], ['Corpo', ['asa', 'escape', 'susp', 'teto']], ['Placa', ['placa']]];

const CHAVE = 'fino.1', INICIO = { v: 1, longe: 0, finos: 0, vaos: 0, turbos: 0, retrovisores: 0, melhor: null, pontos: 0, dist: 0, km: 0, corridas: 0, rodou: {}, tem: {}, visual: {}, usa: { carro: 'navalha', medida: [285, 85, 34], placa: '1308' }, som: 1, viu: 0, graf: 0 };
for (const k in F.PECAS) { INICIO.tem[k] = []; INICIO.usa[k] = INICIO.usa[k] || F.PECAS[k].itens[0].id; } INICIO.usa.neon = 'violeta'; INICIO.usa.escape = 'fabrica'; INICIO.usa.asa = 'rua'; INICIO.usa.pintura = 'piche';
const VISUAL = Object.keys(F.PECAS).filter(k => k !== 'carro').concat('medida', 'of');
// placa 00-01, um centímetro: abre tudo enquanto estiver no carro
F.tem = (k, p) => (!p.como && !p.chave) || F.guarda.d.tem[k].includes(p.id) || F.guarda.d.usa.placa === '0001';
F.abre = id => { const d = F.guarda.d; if (F.chaves() < 1 || d.tem.carro.includes(id)) return false; d.tem.carro.push(id); F.guarda.grava(); return true; };
// cada carro guarda o próprio visual
F.padrao = id => { const o = {}; for (const k of VISUAL) o[k] = k === 'of' ? {} : k === 'medida' ? [...(K[id].fabrica && K[id].fabrica.cor || INICIO.usa.medida)] : ['pintura', 'acab', 'adesivo', 'roda', 'aro', 'asa', 'escape', 'susp'].includes(k) ? 'fabrica' : INICIO.usa[k]; for (const k of ['neon', 'farol', 'lente', 'vidro', 'teto', 'fogo']) if (K[id].fabrica && K[id].fabrica[k]) o[k] = K[id].fabrica[k]; return o; };
F.visualDe = id => { const d = F.guarda.d; return id === d.usa.carro ? d.usa : { ...F.padrao(id), ...d.visual[id], carro: id, placa: d.usa.placa }; };
F.troca = id => { const d = F.guarda.d, u = d.usa; if (id === u.carro) return; const o = {}; for (const k of VISUAL) o[k] = u[k]; d.visual[u.carro] = JSON.parse(JSON.stringify(o)); d.usa = JSON.parse(JSON.stringify(F.visualDe(id))); F.guarda.grava(); };
const solta = (q, t) => { const novas = []; for (const k in F.PECAS) for (const p of F.PECAS[k].itens) if (p.ok && !t.tem[k].includes(p.id) && p.ok(q, t)) { t.tem[k].push(p.id); novas.push({ k, p }); } return novas; };
F.guarda = { // o progresso fica neste aparelho; se o navegador não deixar gravar, vale só enquanto o jogo está aberto
  d: JSON.parse(JSON.stringify(INICIO)),
  le() { try { const x = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (x && x.v === 1) { const b = JSON.parse(JSON.stringify(INICIO)); this.d = { ...b, ...x, tem: { ...b.tem, ...x.tem }, usa: { ...b.usa, ...x.usa } }; if (!x.km) this.d.km = x.dist || 0; if (!x.visual) { this.d.visual = {}; for (const id of ['navalha', 'pulga', 'cacamba', 'bruta', 'cunha', 'barca']) if (id !== this.d.usa.carro) { const o = {}; for (const k of VISUAL) o[k] = this.d.usa[k]; this.d.visual[id] = JSON.parse(JSON.stringify(o)); } } if (!K[this.d.usa.carro]) this.d.usa.carro = 'navalha'; for (const k in F.PECAS) if (!F.PECAS[k].itens.some(p => p.id === this.d.usa[k])) this.d.usa[k] = INICIO.usa[k]; } } catch (e) { }
    this.ganhou = solta({ pontos: 0, dist: 0, finos: 0, turbos: 0, maiorCorrente: 0 }, this.d); if (this.ganhou.length) this.grava(); return this.d; }, // quem já jogava recebe o que já merecia
  grava() { try { localStorage.setItem(CHAVE, JSON.stringify(this.d)); } catch (e) { } }
};
// soma a corrida aos totais e devolve as peças novas
F.fecha = function (q) {
  const t = F.guarda.d; t.corridas++; const c0 = Math.floor(t.finos / F.FINOS_POR_CHAVE); t.finos += q.finos; q.chaves = Math.floor(t.finos / F.FINOS_POR_CHAVE) - c0; t.vaos += q.vaos; t.turbos += q.turbos; t.retrovisores += q.retrovisores; t.km += q.dist; t.rodou[q.carro] = (t.rodou[q.carro] || 0) + Math.round(q.dist); t.longe = Math.max(t.longe, q.longe); t.dist = Math.max(t.dist, q.dist); q.recPontos = q.pontos > t.pontos && t.corridas > 1; t.pontos = Math.max(t.pontos, q.pontos); q.recFino = q.melhor !== null && (t.melhor === null || q.melhor < t.melhor); if (q.recFino) t.melhor = q.melhor;
  const novas = solta(q, t); F.guarda.grava(); return novas;
};
// a peça trancada mais perto de sair
F.proxima = function () { const l = []; for (const k in F.PECAS) for (const p of F.PECAS[k].itens) if (!F.tem(k, p) && !p.chave) l.push({ k, p }); l.sort((a, b) => a.p.n - b.p.n); return l[0]; };

const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; s /= 100; l /= 100; const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
F.hsl = (h, s, l) => hsl(h, s, l).map(v => Math.pow(Math.max(v, .0), 2.2)); F.tomMedida = m => `hsl(${m[0]} ${m[1]}% ${Math.max(m[2], 8)}%)`;
const gira = (c, q) => { // mesma cor, outro matiz: é a que aparece de lado na pérola e no camaleão
  const s = c.map(v => Math.pow(Math.max(v, 0), 1 / 2.2)), mx = Math.max(...s), mn = Math.min(...s), d = mx - mn, l = (mx + mn) / 2; let h = 280; if (d > .02) h = 60 * (mx === s[0] ? ((s[1] - s[2]) / d + 6) % 6 : mx === s[1] ? (s[2] - s[0]) / d + 2 : (s[0] - s[1]) / d + 4); return F.hsl(h + q * 360, Math.max(60, d / (1 - Math.abs(2 * l - 1) + .001) * 100), Math.max(34, l * 100)); };
// a malha de cada carro mora num arquivo próprio (casa/ ou frota/) e só vem quando ele vai aparecer
F.malhas = F.malhas || {}; const vindo = {};
F.carrega = id => { const C = K[id]; if (!C || F.malhas[C.malha] || (F.jogo && F.jogo.pintor && F.jogo.pintor.V && F.jogo.pintor.V[C.malha])) return Promise.resolve(true); return vindo[id] = vindo[id] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = `${C.frota ? 'frota' : 'casa'}/${id}.js`; s.onload = () => (C.frota ? F.folhas(F.malhas[id]) : Promise.resolve()).then(() => { vindo[id] = null; ok(true); }, e => { vindo[id] = null; F.malhas[id] = null; no(e); }); s.onerror = () => { vindo[id] = null; s.remove(); no(new Error('não veio')); }; document.head.append(s); }); };
// os seis da casa descem um a um depois que o jogo abriu, para a garagem não esperar
F.trazCasa = async () => { for (const id in K) if (!K[id].frota) { await F.carrega(id).catch(() => { }); await new Promise(r => setTimeout(r, 250)); } };
// as folhas vêm como imagem dentro do arquivo: abre antes de usar
F.folhas = m => { const abre = s => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('folha')); i.src = 'data:image/webp;base64,' + s; }); return Promise.all([abre(m.A), abre(m.B), m.C ? abre(m.C) : 0]).then(([a, b, c]) => { m.A = a; m.B = b; m.C = c; }); };
// roda nova: a malha só desce quando alguém escolhe
F.carregaRoda = id => { const k = 'rd:' + id; if (F.malhas[k]) return Promise.resolve(true); return vindo[k] = vindo[k] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = `rodas/${id}.js`; s.onload = () => { vindo[k] = null; ok(true); }; s.onerror = () => { vindo[k] = null; s.remove(); no(new Error('não veio')); }; document.head.append(s); }); };
F.TOTAL_LOTES = 17;
F.chamaLote = () => { const s = document.createElement('script'); s.src = `frota/lote${Math.random() * F.TOTAL_LOTES | 0}.js`; s.onload = () => s.remove(); document.head.append(s); };
F.lote = (m, fo) => { F.folhas(fo).then(() => { F.loteNovo = [m, fo]; }, () => { }); };
// aparência do carro a partir do que está em uso (ou de uma prévia)
F.aparencia = function (usa, bairro) {
  const C = K[usa.carro] || K.navalha, fb = C.fabrica || {}, ach = (k, id) => F.PECAS[k].itens.find(p => p.id === id), fr = !!C.frota, it = k => usa[k] === 'fabrica' && fr && k === 'roda' ? { roda: 'propria' } : usa[k] === 'fabrica' && fr && k === 'asa' ? { asa: 'propria' } : usa[k] === 'fabrica' && fr && k === 'escape' ? { id: 'proprio' } : usa[k] === 'fabrica' ? { pintura: { pinta: fb.pinta || F.hsl(...(fb.cor || [0, 0, 2])) }, acab: ach('acab', fb.acab || 'verniz'), roda: { roda: fb.roda || 0 }, aro: ach('aro', fb.aro || 'prata'), asa: ach('asa', fb.asa || 'liso'), adesivo: { id: fb.adesivo || 'sem' }, escape: { id: fb.escape || 'duplo' }, susp: ach('susp', fb.susp || 'rua') }[k] : ach(k, usa[k]) || F.PECAS[k].itens[1];
  const n = it('neon').neon, pi = it('pintura'), ac = it('acab'), ar = it('aro'), vd = it('vidro').vidro, pinta = pi.medida ? F.hsl(...usa.medida) : pi.pinta, lum = pinta[0] * .3 + pinta[1] * .6 + pinta[2] * .1, nc = n ? (n === 'bairro' ? (bairro || F.bairros[0]).la : cor(n)) : [0, 0, 0], viva = n ? nc : [1, .03, .10], raiz = c => c.map(v => Math.pow(Math.min(1, v), .4545)), longe = (a, b) => Math.hypot(...raiz(a).map((v, i) => v - raiz(b)[i])), escuro = [.012, .011, .016], claro = [.78, .76, .84], cA = lum > .16 ? escuro : claro, cB = viva.map(v => Math.min(1, v * 1.1 + .02));
  return { carro: usa.carro, pinta, pinta2: gira(pinta, ac.gira || 0), acab: ac.acab, neon: nc, neonF: n ? .42 : 0, pulsa: it('neon').pulsa || 0, roda: it('roda').roda, aroDele: fr && usa.aro === 'fabrica', rodaCor: ar.aro === 'neon' ? viva.map(v => v * .5 + .03) : ar.aro, rodaMetal: ar.aro === 'neon' ? .2 : ar.aro[3], rodaLuz: ar.aro === 'neon' ? .55 : 0, viva, asa: it('asa').asa, escape: it('escape').id, susp: it('susp').susp, camb: it('susp').camb, teto: usa.teto, lente: it('lente').lente, farol: it('farol').farol, fogo: it('fogo').fogo, vidro: vd, adesivo: it('adesivo').id, adA: cA, adB: longe(cB, pinta) < .62 ? cA : cB };
};
}
