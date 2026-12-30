// Ferramentas de WebGL2: programas, alvos de desenho, malhas e matrizes.
window.FINO = window.FINO || {};
{
const F = FINO;

F.liga = function (canvas) {
  const gl = canvas.getContext('webgl2', {alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!F.teste});
  if (!gl) return null;
  const meio = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  gl.getExtension('OES_texture_float_linear');
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const G = {gl, canvas, hdr: false, programas: []};

  // brilho em 8 bits cria degraus no escuro: usa meio-float quando o aparelho aceita
  if (meio) {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.activeTexture(gl.TEXTURE0 + 31); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, 4, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    G.hdr = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteTexture(t); gl.deleteFramebuffer(f);
  }

  const peca = (tipo, fonte) => { const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); return s; };
  G.programa = function (nome, vs, fs) {
    const p = gl.createProgram(), a = peca(gl.VERTEX_SHADER, vs), b = peca(gl.FRAGMENT_SHADER, fs);
    gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    const P = {p, nome, a, b, u: {}, nasceu: performance.now()}; G.programas.push(P); return P;
  };
  // a placa compila sozinha, em paralelo: pergunta se já acabou, sem fazer o jogo esperar
  const paralelo = gl.getExtension('KHR_parallel_shader_compile');
  G.pronto = P => P.ok || (paralelo ? !!gl.getProgramParameter(P.p, paralelo.COMPLETION_STATUS_KHR) : performance.now() - P.nasceu > 1500);
  G.apaga = P => { const i = G.programas.indexOf(P); if (i >= 0) G.programas.splice(i, 1); gl.deleteProgram(P.p); gl.deleteShader(P.a); gl.deleteShader(P.b); };
  // cada folha tem a sua tomada, a mesma em todos os programas: quem já está ligado não liga de novo
  const tomada = {}, ligado = []; let proxima = 0; const LIVRE = 31;
  G.livre = (alvo, t) => { gl.activeTexture(gl.TEXTURE0 + LIVRE); gl.bindTexture(alvo, t); };
  G.confere = function (so) {
    for (const P of so || G.programas) {
      if (P.ok) continue;
      if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) {
        const erro = P.nome + ': ' + (gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + (gl.getProgramInfoLog(P.p) || '');
        console.error(erro); throw new Error(erro);
      }
      gl.useProgram(P.p);
      const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) {
        const inf = gl.getActiveUniform(P.p, i), l = gl.getUniformLocation(P.p, inf.name);
        if (!l) continue;
        const nm = inf.name.replace(/\[0\]$/, ''); P.u[nm] = l;
        if (inf.type === gl.SAMPLER_2D || inf.type === gl.SAMPLER_2D_ARRAY) { if (tomada[nm] === undefined) tomada[nm] = proxima++; l.unidade = tomada[nm]; gl.uniform1i(l, l.unidade); }
      }
      P.ok = true;
    }
  };
  G.tex = function (P, nome, t, alvo) { const l = P.u[nome]; if (!l || ligado[l.unidade] === t) return; ligado[l.unidade] = t; gl.activeTexture(gl.TEXTURE0 + l.unidade); gl.bindTexture(alvo || gl.TEXTURE_2D, t); };
  G.texA = function (P, nome, t) { G.tex(P, nome, t, gl.TEXTURE_2D_ARRAY); };

  G.textura = function (w, h, fmt, filtro, repete) {
    const t = gl.createTexture(); G.livre(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro || gl.LINEAR);
    const r = repete ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, r); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, r);
    return t;
  };
  G.imagem = function (fonte, srgb, repete) {
    const t = gl.createTexture(); G.livre(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, fonte);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const r = repete ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, r); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, r);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  };
  G.alvo = function (w, h, prof, oito) {
    w = Math.max(1, w | 0); h = Math.max(1, h | 0);
    const A = {w, h, t: G.textura(w, h, G.hdr && !oito ? gl.RGBA16F : gl.RGBA8), f: gl.createFramebuffer(), rb: null};
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, A.t, 0);
    if (prof) {
      A.rb = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, A.rb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, A.rb);
    }
    return A;
  };
  G.solta = function (A) { if (!A) return; gl.deleteTexture(A.t); gl.deleteFramebuffer(A.f); if (A.rb) gl.deleteRenderbuffer(A.rb); };
  G.buffer = function (dados, uso) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, dados, uso || gl.STATIC_DRAW); return b; };

  // malha compactada de malhas.js -> buffer entrelaçado de 12 bytes por vértice
  G.malha = function (m) {
    const s = atob(m.d), n = s.length, b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = s.charCodeAt(i);
    const v = new Uint8Array(m.v * 12);
    for (let i = 0; i < m.v; i++) { for (let k = 0; k < 6; k++) v[i * 12 + k] = b[i * 6 + k]; v[i * 12 + 8] = b[m.v * 6 + i * 2]; v[i * 12 + 9] = b[m.v * 6 + i * 2 + 1]; }
    const ix = new Uint16Array(m.t * 3); let p = m.v * 8, alto = 0;
    for (let i = 0; i < ix.length; i++) { let c = 0, d = 0, x; do { x = b[p++]; c |= (x & 127) << d; d += 7; } while (x & 128); ix[i] = alto - c; if (!c) alto++; }
    return {vb: G.buffer(v), ib: ix, n: ix.length, o: m.o, e: m.e, u16: true};
  };
  // carro da frota: lista de partes [material, espelha, malha]; a metade direita nasce do espelho da esquerda
  G.malhaPartes = function (L, cortes = []) { const marcos = [], partes = []; let chapa = 0;
    const D = L.map(([mat, meio, m]) => { const s = atob(m.d), n = s.length, b = new Uint8Array(n); for (let i = 0; i < n; i++) b[i] = s.charCodeAt(i); const ix = new Uint16Array(m.t * 3); let p = m.v * 8, alto = 0; for (let i = 0; i < ix.length; i++) { let c = 0, d = 0, x; do { x = b[p++]; c |= (x & 127) << d; d += 7; } while (x & 128); ix[i] = alto - c; if (!c) alto++; } return { mat, meio, m, b, ix }; }), nv = D.reduce((a, d) => a + d.m.v * (d.meio ? 2 : 1), 0), ni = D.reduce((a, d) => a + d.ix.length * (d.meio ? 2 : 1), 0), ab = new ArrayBuffer(nv * 16), f = new Float32Array(ab), q = new Int8Array(ab), ib = new Uint16Array(ni); let v = 0, k = 0, nd = 0;
    for (const { mat, meio, m, b, ix } of D) { const k0 = k; for (let lado = 0; lado < (meio ? 2 : 1); lado++) { const v0 = v, e = m.e / 65535, nb = m.v * 6; for (let i = 0; i < m.v; i++, v++) { const x = m.o[0] + (b[i * 6] | b[i * 6 + 1] << 8) * e, y = m.o[1] + (b[i * 6 + 2] | b[i * 6 + 3] << 8) * e, z = m.o[2] + (b[i * 6 + 4] | b[i * 6 + 5] << 8) * e; f[v * 4] = lado ? -x : x; f[v * 4 + 1] = y; f[v * 4 + 2] = z; const nx = b[nb + i * 2] << 24 >> 24; q[v * 16 + 12] = lado ? -nx : nx; q[v * 16 + 13] = b[nb + i * 2 + 1]; q[v * 16 + 14] = mat; } for (let i = 0; i < ix.length; i += 3) { ib[k++] = v0 + ix[i]; ib[k++] = v0 + ix[i + (lado ? 2 : 1)]; ib[k++] = v0 + ix[i + (lado ? 1 : 2)]; } } nd++; if (cortes.includes(nd)) marcos.push(k); if (!mat || mat > 19) chapa = k; partes.push([mat, k0, k]); }
    return { vb: G.buffer(new Uint8Array(ab)), ib, n: ib.length, o: [0, 0, 0], e: 1, fim: marcos, partes, cru: { f, passo: 4, ix: ib, chapa, by: new Uint8Array(ab), bp: 16 }, attrs: [[0, 3, gl.FLOAT, false, 16, 0], [1, 2, gl.BYTE, true, 16, 12], [7, 1, gl.BYTE, false, 16, 14]] };
  };
  // peça feita na funilaria: 20 bytes por ponto (posição, normal, material, sombra)
  G.kit = function (m) { return { vb: G.buffer(new Uint8Array(m.ab)), ib: m.ix, n: m.ix.length, tipo: m.ix.BYTES_PER_ELEMENT === 4 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, o: [0, 0, 0], e: 1, attrs: [[0, 3, gl.FLOAT, false, 20, 0], [1, 2, gl.SHORT, true, 20, 12], [7, 1, gl.UNSIGNED_BYTE, false, 20, 16], [6, 1, gl.UNSIGNED_BYTE, true, 20, 17]] }; };
  // malha dos seis da casa aberta em números, para tirar o molde
  G.crua = function (m) { const s = atob(m.d), f = new Float32Array(m.v * 3), e = m.e / 65535, c = i => s.charCodeAt(i); for (let i = 0; i < m.v; i++) for (let k = 0; k < 3; k++) f[i * 3 + k] = m.o[k] + (c(i * 6 + k * 2) | c(i * 6 + k * 2 + 1) << 8) * e; const ix = new Uint16Array(m.t * 3); let p = m.v * 8, alto = 0; for (let i = 0; i < ix.length; i++) { let q = 0, d = 0, x; do { x = c(p++); q |= (x & 127) << d; d += 7; } while (x & 128); ix[i] = alto - q; if (!q) alto++; } const by = new Uint8Array(m.v * 12); for (let i = 0; i < m.v; i++) { for (let k = 0; k < 6; k++) by[i * 12 + k] = c(i * 6 + k); by[i * 12 + 8] = c(m.v * 6 + i * 2); by[i * 12 + 9] = c(m.v * 6 + i * 2 + 1); } return { f, passo: 3, ix, chapa: ix.length, by, bp: 12, u16: true }; };
  // folha pintada do carro: sem virar de ponta-cabeça
  G.folha = function (img, srgb) { const t = gl.createTexture(); G.livre(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texImage2D(gl.TEXTURE_2D, 0, srgb === 2 ? gl.R8 : srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, srgb === 2 ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, img); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  // folha feita na hora, em bytes
  G.bytes = function (b, w, h, srgb) { const t = gl.createTexture(); G.livre(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  // cria o VAO de uma malha com um buffer de instâncias opcional: attrs = [[local, tamanho, tipo, normaliza, passo, desloc]]
  G.vao = function (malha, inst, attrsInst, passo) {
    const a = gl.createVertexArray(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, malha.vb);
    if (malha.u16) {
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.UNSIGNED_SHORT, true, 12, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.BYTE, true, 12, 8);
    } else for (const [l, t, tp, nm, ps, ds] of malha.attrs) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, t, tp, nm, ps, ds); }
    if (malha.ib) { malha.ibo = malha.ibo || gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, malha.ibo); if (!malha.subiu) { gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, malha.ib, gl.STATIC_DRAW); malha.subiu = true; } }
    if (inst) {
      gl.bindBuffer(gl.ARRAY_BUFFER, inst);
      for (const [l, t, tp, nm, ds] of attrsInst) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, t, tp, nm, passo, ds); gl.vertexAttribDivisor(l, 1); }
    }
    gl.bindVertexArray(null); return a;
  };
  return G;
};

// ---- matrizes 4x4 em coluna
F.m4 = {
  persp(o, fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); o.fill(0); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; },
  mult(o, a, b) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  // câmera em (x,y,d) com guinada, arfagem e rolagem; d é a distância à frente (z do GL = -d)
  camera(o, x, y, d, guina, arfa, rola) {
    const cy = Math.cos(guina), sy = Math.sin(guina), cp = Math.cos(arfa), sp = Math.sin(arfa), cr = Math.cos(rola), sr = Math.sin(rola);
    // frente (guina positiva olha para a direita)
    const fx = sy * cp, fy = sp, fz = -cy * cp;
    let rx = cy, ry = 0, rz = sy;                       // direita sem rolagem
    let ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx; // cima = direita x frente
    const r2x = rx * cr + ux * sr, r2y = ry * cr + uy * sr, r2z = rz * cr + uz * sr;
    ux = ux * cr - rx * sr; uy = uy * cr - ry * sr; uz = uz * cr - rz * sr; rx = r2x; ry = r2y; rz = r2z;
    const pz = -d;
    o[0] = rx; o[4] = ry; o[8] = rz; o[12] = -(rx * x + ry * y + rz * pz);
    o[1] = ux; o[5] = uy; o[9] = uz; o[13] = -(ux * x + uy * y + uz * pz);
    o[2] = -fx; o[6] = -fy; o[10] = -fz; o[14] = fx * x + fy * y + fz * pz;
    o[3] = 0; o[7] = 0; o[11] = 0; o[15] = 1; return o;
  }
};
F.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
F.mist = (a, b, t) => a + (b - a) * t;
F.suave = (a, b, x) => { const t = F.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// cor #rrggbb -> linear
F.cor = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); };
// sorteio repetível
F.sorte = function (semente) { let a = (semente ^ 0x9E3779B9) >>> 0; const r = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.entre = (x, y) => x + (y - x) * r(); r.um = l => l[(r() * l.length) | 0]; r.chance = p => r() < p; return r; };
}
