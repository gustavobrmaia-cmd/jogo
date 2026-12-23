"use strict";

// =========================
// CENA: desenha a corrida. O mundo é pintado num canvas pequeno (1 pixel do mundo = 1 pixel dele) e ampliado por um número INTEIRO,
// então o pixel art fica sempre nítido. Por cima, em alta resolução: brilhos (soma de luz), letreiros e avisos.
// Celular em pé: a rua sobe. Tela deitada (PC): o mesmo desenho girado 90 graus, o carro anda para a direita e dá para ver mais longe.
// Coordenadas: (d, s) do motor -> x = U/2 + d, y = yCarro - (s - c.s), em pixels do mundo na posição "em pé".
// =========================
const Cena = (function() {
  const R = REGRAS, folhas = [], bx = document.createElement("canvas"), gTela = bx.getContext("2d"); let g = gTela;   // g: onde se está pintando agora (a tela pequena ou uma das "fotos" da curva)
  const v = { W: 0, H: 0, U: 262, V: 560, esc: 3, deitado: false, yCarro: 390, yc: 280 };
  const q = { nivel: 2, media: 16, espera: 3, fixo: false };   // qualidade: 2 tudo, 1 sem brilho extra, 0 mínimo (cai sozinha em aparelho lento)
  let c = null, tremor = 0, clarao = 0, claraoCor = "#fff", t = 0, luzAmb = [255, 255, 255], noite = 0, parado = 0, pulsoCombo = 0, laserCor = CARROS[0].laser, carroId = "vermelho", enfeite = false;
  const ARCO = ["#ff3b5e", "#ff8a2e", "#ffe23a", "#58f08a", "#35d0ff", "#7a7aff", "#ff5ad8"];   // as cores da febre
  const anims = [], aneis = [], chamuscos = []; let zoom = 0, brilhoFebre = 0;
  const part = [], textos = [], marcas = [], rotF = {}, brilhos = {}, luzes = [];
  const AMB = { bairro: [255, 255, 255, 0], centro: [255, 216, 186, 0.25], neon: [126, 116, 214, 1], praia: [255, 250, 236, 0], neve: [236, 243, 255, 0], apagao: [44, 40, 92, 1] }; let apagou = 0;

  // ---------- carregar ----------
  function carregar(progresso) {
    let n = 0;
    return Promise.all(ATLAS_ARQ.map(function(a, i) {
      return new Promise(function(ok) { const im = new Image(); im.onload = im.onerror = function() { n++; progresso(n / ATLAS_ARQ.length); ok(); }; im.src = a; folhas[i] = im; });
    })).then(function() { Object.keys(ATLAS).forEach(function(k) { if (/^[ft]_/.test(k)) deitar(k); }); deitar("alvo"); medir(); });
  }
  // fachadas e telhados são desenhados de frente; aqui são deitados para cada lado da rua, com o chão (a porta) sempre virado para a rua:
  // à direita a coluna 0 é o chão; à esquerda o chão é a última coluna
  function deitar(k) {
    const a = ATLAS[k]; if (!a) return; const L = a[3], A = a[4]; rotF[k] = {};
    [-1, 1].forEach(function(l) {
      const cv = document.createElement("canvas"); cv.width = A; cv.height = L; const x = cv.getContext("2d"); x.imageSmoothingEnabled = false;
      if (l > 0) x.setTransform(0, 1, -1, 0, A, 0); else x.setTransform(0, -1, 1, 0, 0, L);
      try { x.drawImage(folhas[a[0]], a[1], a[2], L, A, 0, 0, L, A); } catch (e) { /* imagem não chegou */ }
      rotF[k][l] = cv;
    });
    rotF[k].cor = LATERAIS[k];   // cores prontas (ler pixels aqui travaria o jogo num quadro isolado de outro site)
  }
  let ultDt = 0;
  function medir() {
    const cv = Visor.canvas, menor = Math.min(cv.width, cv.height);
    v.esc = menor < 460 ? Math.max(1, Math.round(menor / 131) / 2) : Math.round(menor / 262);   // tela bem pequena: meia escala (1,5), senão a rua ficaria minúscula
    v.W = Math.ceil(cv.width / v.esc); v.H = Math.ceil(cv.height / v.esc); v.deitado = v.W > v.H;
    v.U = v.deitado ? v.H : v.W; v.V = v.deitado ? v.W : v.H; v.yCarro = Math.round(v.V * (v.deitado ? 0.79 : 0.68)); v.yc = Math.round(v.V * 0.5);
    if (bx.width !== v.W || bx.height !== v.H) { bx.width = v.W; bx.height = v.H; }
  }
  Avisos.ao("redimensionou", function() { if (folhas.length) medir(); });
  // posição do mundo -> unidades lógicas da tela (para letreiros e brilhos)
  function naTela(d, s) {
    const x = v.U / 2 + d, y = v.yCarro - (s - (c ? c.s : 0)), k = v.esc / (Visor.dpr * Visor.escala);
    return v.deitado ? { x: (v.W - y) * k, y: x * k } : { x: x * k, y: y * k };
  }

  // ---------- pedaços ----------
  function spr(nome, x, y) { const a = ATLAS[nome]; if (a) g.drawImage(folhas[a[0]], a[1], a[2], a[3], a[4], Math.round(x - a[3] / 2), Math.round(y - a[4] / 2), a[3], a[4]); }
  function sprG(nome, x, y, ang, esc) {   // girado (pessoa andando para trás, carro de lado...)
    const a = ATLAS[nome]; if (!a) return; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(ang); if (esc) g.scale(esc, esc); g.drawImage(folhas[a[0]], a[1], a[2], a[3], a[4], -Math.floor(a[3] / 2), -Math.floor(a[4] / 2), a[3], a[4]); g.restore();
  }
  function sombra(x, y, w, h, al) { g.fillStyle = "rgba(20,10,40," + (al || 0.28) + ")"; x = Math.round(x); y = Math.round(y); g.fillRect(x - w / 2 + 1, y - h / 2, w - 2, h); g.fillRect(x - w / 2, y - h / 2 + 1, w, h - 2); }
  function brilhoDe(cor) {
    if (!brilhos[cor]) {
      const b = document.createElement("canvas"); b.width = b.height = 64; const x = b.getContext("2d"), gr = x.createRadialGradient(32, 32, 1, 32, 32, 32);
      gr.addColorStop(0, cor); gr.addColorStop(0.25, cor + "99"); gr.addColorStop(0.6, cor + "2a"); gr.addColorStop(1, cor + "00"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); brilhos[cor] = b;
    }
    return brilhos[cor];
  }
  function brilho(d, s, raio, cor, al) { if (q.nivel > 0) luzes.push([d, s, raio, cor, al === undefined ? 1 : al]); }

  // ---------- prédios de cada quadra (sorteados pela semente dela) ----------
  function sorteio(sem) { let x = sem || 1; return function() { x = (x * 16807 + 11) % 2147483647; return x / 2147483647; }; }
  function predios(qd) {
    if (qd.predios) return qd.predios;
    const id = BAIRROS[qd.bairro].id, r = sorteio(qd.semente || 77), n = PREDIOS[id], l = { "-1": [], "1": [] };
    [-1, 1].forEach(function(lado) {
      let s = qd.s0, ant = -1;
      while (qd.s1 - s > 54) {
        let k = Math.floor(r() * n); if (k === ant) k = (k + 1) % n; const a = ATLAS["f_" + id + k]; ant = k;
        if (s + a[3] > qd.s1) { let ok = false; for (let j = 0; j < n; j++) if (s + ATLAS["f_" + id + j][3] <= qd.s1) { k = j; ok = true; break; } if (!ok) break; }
        const L = ATLAS["f_" + id + k][3]; l[lado].push({ s0: s, L: L, f: "f_" + id + k, t: "t_" + id + k }); s += L;
        if (r() < 0.22 && qd.s1 - s > 90) { const m = 16 + Math.floor(r() * 26); l[lado].push({ s0: s, L: m, f: "f_" + id + "_m", t: "t_" + id + "_m" }); s += m; }
      }
      if (qd.s1 - s > 0) l[lado].push({ s0: s, L: Math.min(96, Math.round(qd.s1 - s)), f: "f_" + id + "_m", t: "t_" + id + "_m" });
    });
    qd.predios = l; return l;
  }
  // ---------- a curva da bifurcação: duas "fotos" quadradas do mundo (a rua velha e a nova) giram em volta do carro, que faz um arco de 90 graus ----------
  // o cruzamento grande é igual dos 4 lados, então no meio do giro uma foto vira a outra sem emenda
  const fotos = [0, 1].map(function() { const cv = document.createElement("canvas"); return { cv: cv, x: cv.getContext("2d"), D: 0 }; }); let naFoto = false, noiteAntes = 0, falta = 0;
  function foto(n) {
    if (!c || !v.W) return; const f = fotos[n], D = 2 * Math.ceil(Math.hypot(v.U / 2, Math.max(v.yCarro, v.V - v.yCarro)) + R.curvaRaio + 6), a = { U: v.U, V: v.V, yCarro: v.yCarro, yc: v.yc };
    if (f.D !== D) { f.cv.width = f.cv.height = f.D = D; } g = f.x; naFoto = true; v.U = v.V = D; v.yCarro = D / 2; v.yc = D / 2 - (a.yCarro - a.yc);
    try { mundo(); } finally { g = gTela; naFoto = false; Object.assign(v, a); luzes.length = faixas.length = 0; }
  }
  function curvar(antes) {
    if (antes) { noiteAntes = noite; foto(0); return; }
    const a = AMB[BAIRROS[c.bairro].id]; luzAmb = [a[0], a[1], a[2]]; noite = a[3]; part.length = marcas.length = aneis.length = anims.length = chamuscos.length = 0; falta = 3;   // a 2ª foto sai uns quadros depois (só aparece no meio do giro): divide o peso em aparelho lento
  }
  function girando() {
    if (falta && --falta === 0) foto(1); if (!fotos[0].D) foto(0);
    const cv = c.curva, k = 1 - cv.t / cv.dur, th = k * Math.PI / 2, dir = cv.dir, r = R.curvaRaio, px = dir * (r - r * Math.cos(th)), py = r - r * Math.sin(th), troca = falta ? 0 : limitar((k - 0.3) / 0.4, 0, 1), por = function(n, ang, x, y, cy, al) { const f = fotos[n]; if (al <= 0) return; g.save(); g.globalAlpha = al; g.translate(v.U / 2, v.yCarro); g.rotate(ang); g.drawImage(f.cv, Math.round(-x - f.D / 2), Math.round(-y - f.D / 2 - cy)); g.restore(); };
    g.imageSmoothingEnabled = false; if (troca > 0) por(1, dir * (Math.PI / 2 - th), dir * py, -dir * px, r, 1); por(0, -dir * th, px, py, -r, 1 - troca);
    const fa = noiteAntes + (noite - noiteAntes) * troca; if (fa > 0.4) { g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.3 * fa; g.drawImage(farolC, v.U / 2 - 64, v.yCarro - 210); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
    for (let i = 0; i < 2; i++) solta((i ? 9 : -9) - dir * 4, c.s - 17, -dir * rnd(10, 46), -rnd(50, 130), rnd(0.35, 0.7), "", 1, { spr: "fumaca", atrito: 1.6 });
    if (q.nivel) for (let i = 0; i < 2; i++) solta((i ? 9 : -9), c.s - 18, -dir * rnd(60, 170), -rnd(60, 190), rnd(0.15, 0.35), um(["#ffffff", "#ffe45a", "#ff9d2e"]), 1, { risco: 0.05 });
    particulas(); jogador(dir * Math.sin(k * Math.PI) * 0.42);
  }
  const INCL = 0.0021;   // quanto o alto do prédio "foge" do centro da tela, por pixel de altura
  function predio(p, lado) {
    const y1 = v.yCarro + c.s - p.s0, y0 = y1 - p.L; if (y1 < -50 || y0 > v.V + 50) return;
    const rf = rotF[p.f], rt = rotF[p.t]; if (!rf || !rt) return;
    const A = rf[1].width, x0 = v.U / 2 + lado * R.parede, larg = v.U / 2 - R.parede, ofs = lado > 0 ? 0 : rf[1].height - p.L, kT = 1 + A * INCL;
    const ya = Math.round(v.yc + (y0 - v.yc) * kT), yz = Math.round(v.yc + (y1 - v.yc) * kT);
    // lateral que aparece (a de baixo se o prédio está acima do centro, e vice-versa)
    const lat = y1 < v.yc ? y1 : y0 > v.yc ? y0 : 0;
    if (lat) for (let j = 0; j < A; j += 3) { const a = Math.round(v.yc + (lat - v.yc) * (1 + j * INCL)), b = Math.round(v.yc + (lat - v.yc) * (1 + (j + 3) * INCL)); if (a !== b) { g.fillStyle = rf.cor[j]; g.fillRect(lado > 0 ? x0 + j : 0, Math.min(a, b), larg - j, Math.abs(a - b)); } }
    // telhado
    const xr = lado > 0 ? x0 + A : x0 - A - 64; g.drawImage(rt[lado], 0, lado > 0 ? 0 : Math.max(0, rt[1].height - p.L), 64, p.L, xr, ya, 64, yz - ya);
    if (naFoto) for (let k = 1; A + R.parede + k * 64 < v.U / 2; k++) { const o = rotF["t_" + p.f.slice(2).replace(/(\d|_m)$/, "") + (Math.abs(p.s0 + k * 7) % PREDIOS[p.f.slice(2).replace(/(\d|_m)$/, "")] | 0)] || rt; g.drawImage(o[lado], 0, 0, 64, o[1].height, lado > 0 ? xr + k * 64 : xr - k * 64, ya, 64, yz - ya); }   // na foto da curva a cidade continua para os lados
    // fachada, coluna por coluna
    tiras(rf[lado], lado, A, x0, y0, y1, ofs, p.L);
  }
  // fachada em perspectiva: colunas seguidas que caem na mesma altura de tela saem numa tira só (metade dos desenhos)
  function tiras(im, lado, A, x0, y0, y1, ofs, L) {
    let j0 = 0, a0 = 0, b0 = 0;
    for (let j = 0; j <= A; j++) {
      const k = 1 + j * INCL, a = Math.round(v.yc + (y0 - v.yc) * k), b = Math.round(v.yc + (y1 - v.yc) * k);
      if (j === A || j - j0 >= (q.nivel ? 2 : 4) && (a !== a0 || b !== b0)) { const n = j - j0; g.drawImage(im, lado > 0 ? j0 : A - j, ofs, n, L, lado > 0 ? x0 + j0 : x0 - j, a0, n, b0 - a0); j0 = j; }
      if (j === j0) { a0 = a; b0 = b; }
    }
  }
  function acesos(p, lado) {   // só as cores que brilham, por cima do escuro da noite
    const rf = rotF[p.f + "_e"]; if (!rf) return; const y1 = v.yCarro + c.s - p.s0, y0 = y1 - p.L; if (y1 < -30 || y0 > v.V + 30) return;
    const A = rf[1].width, x0 = v.U / 2 + lado * R.parede, ofs = lado > 0 ? 0 : rf[1].height - p.L;
    tiras(rf[lado], lado, A, x0, y0, y1, ofs, p.L);
  }

  // ---------- enfeites de cada quadra: marcas no asfalto, pombos (voam quando o carro chega) e varais de bandeirinhas ----------
  const DECO = { bairro: ["d_folhas", "d_petalas", "d_seta", "d_bueiro", "d_poca", "d_grade"], centro: ["d_folhasO", "d_seta", "d_bueiro", "d_poca", "d_grade", "d_grade"], neon: ["d_pocaN", "d_pocaN", "d_bueiro", "d_seta", "d_grade"], praia: ["d_folhas", "d_seta", "d_bueiro", "d_poca"], neve: ["d_poca", "d_seta", "d_bueiro", "d_grade"] };
  function deco(qd) {
    if (qd.deco) return qd.deco; const r = sorteio((qd.semente || 77) + 13), id = BAIRROS[qd.bairro].id, l = [], pb = [], v2 = [], tam = qd.s1 - qd.s0;
    for (let s = qd.s0 + 20 + r() * 50; s < qd.s1 - 30; s += 90 + r() * 120) { const k = DECO[id][Math.floor(r() * DECO[id].length)], lado = r() < 0.5 ? -1 : 1; l.push({ k: k, s: s, d: k === "d_seta" ? lado * 29 : k === "d_grade" ? lado * 60 : k === "d_bueiro" ? lado * (18 + r() * 24) : lado * (12 + r() * 46), g: k === "d_seta" ? (lado < 0 ? 2 : 0) : Math.floor(r() * 4) }); }
    if (id === "bairro" && r() < 0.6) l.push({ k: "d_amarelinha", s: qd.s0 + 60 + r() * (tam - 120), d: r() < 0.5 ? -76 : 76, g: 0 });
    if (tam > 160) if (r() < 0.55 && !qd.fork) { const s = qd.s0 + 40 + r() * (tam - 80), lado = r() < 0.5 ? -1 : 1; for (let i = 0; i < 3 + r() * 3; i++) pb.push({ s: s + (r() - 0.5) * 34, d: lado * (68 + r() * 14), a: Math.floor(r() * 4), voa: 0, q: r(), vd: (r() - 0.35) * 70 * lado, vs: 60 + r() * 90 }); }
    if (tam > 200 && !qd.fork && r() < 0.6) for (let s = qd.s0 + 70 + r() * 60; s < qd.s1 - 40; s += 280 + r() * 200) v2.push({ s: s, k: Math.floor(r() * 3) });
    qd.deco = { chao: l, pombos: pb, varal: v2 }; return qd.deco;
  }
  function chao(base) {
    const U2 = v.U / 2;
    c.quadras.forEach(function(qd) {
      deco(qd).chao.forEach(function(m) { const y = base - m.s; if (y < -40 || y > v.V + 40) return; g.globalAlpha = 0.8; if (m.g) sprG(m.k, U2 + m.d, y, m.g * Math.PI / 2); else spr(m.k, U2 + m.d, y); });
      g.globalAlpha = 1;
      if (noite < 0.5) { g.fillStyle = "rgba(34,18,70,.24)"; predios(qd)["-1"].forEach(function(p) { const a = rotF[p.f]; if (!a) return; const y1 = Math.round(base - p.s0), w = Math.round(a[1].width * 0.78); if (y1 < 0 || y1 - p.L > v.V) return; g.fillRect(U2 - R.parede, y1 - p.L + 5, w, p.L); g.fillRect(U2 - R.parede + w, y1 - p.L + 9, 3, p.L - 6); }); }   // sombra dos prédios da esquerda
    });
    chamuscos.forEach(function(m) { const y = base - m.s; if (y > -20 && y < v.V + 20) spr("chamusco", U2 + m.d, y); });
  }
  function pombos(base, dt) {
    c.quadras.forEach(function(qd) { deco(qd).pombos.forEach(function(p) {
      if (!p.voa && p.s - c.s < 74 + p.q * 40) { p.voa = 0.001; if (p.q < 0.2) for (let i = 0; i < 2; i++) solta(p.d, p.s, rnd(-14, 14), rnd(-14, 14), 0.8, "#ffffff", 1, { vz: 20, gr: 20 }); }
      if (p.voa) { p.voa += dt; p.s += (p.vs + c.v * 0.5) * dt; p.d += p.vd * dt * (1 + p.voa); } if (p.voa > 2.2) return;
      const y = base - p.s, x = v.U / 2 + p.d; if (y < -20 || y > v.V + 20) return; const z = p.voa * 46;
      if (p.voa) { g.globalAlpha = 0.2; sombra(x + 3, y + 3, 7, 5); g.globalAlpha = 1; sprG("pombo" + [1, 2, 3, 2][Math.floor(t * 16 + p.q * 9) % 4], x, y - z, Math.atan2(p.vd, p.vs + c.v * 0.5)); }
      else { const pica = Math.floor(t * 3 + p.q * 20) % 5 === 0 ? 1 : 0; sombra(x + 1, y + 2, 6, 6, 0.2); sprG("pombo0", x, y + pica, p.a * Math.PI / 2); }
    }); });
  }
  const VARAL = { bairro: ["#ff4d5e", "#ffd23f", "#35c0e8", "#58d06a", "#ff8ac8"], centro: ["#ffe9a8", "#ffffff"], neon: ["#ff4fd8", "#35f0ff", "#ffe23a", "#b6ff3a"], praia: ["#ff8a2e", "#ffffff", "#2ac8d8", "#ffe23a"], neve: ["#ff4d5e", "#ffd23f", "#3fc46a", "#35a0ff"] };
  const pecas = {};   // cada bandeirinha/lâmpada desenhada uma vez só
  function peca(id, cor) {
    const k = id + cor; if (pecas[k]) return pecas[k]; const n = pecas[k] = document.createElement("canvas"), x = n.getContext("2d"), r = function(co, a, b, w, h) { x.fillStyle = co; x.fillRect(a, b, w, h); }; n.width = 13; n.height = 8;
    r("rgba(26,18,48,.7)", 0, 0, 13, 1); if (id === "neon" || id === "centro" || id === "neve") { r("#1a1230", 4, 1, 5, 5); r(cor, 5, 1, 3, 4); } else { r(cor, 3, 1, 7, 2); r(cor, 4, 3, 5, 2); r(cor, 5, 5, 3, 2); r(cor, 6, 7, 1, 1); r("rgba(255,255,255,.4)", 3, 1, 7, 1); } return n;
  }
  function varais(base) {   // passam por cima de tudo e mais rápido que o chão (estão no alto)
    c.quadras.forEach(function(qd) { const id = BAIRROS[qd.bairro].id, cor = VARAL[id]; deco(qd).varal.forEach(function(m) {
      const y0 = v.yc + (base - m.s - v.yc) * 1.1; if (y0 < -30 || y0 > v.V + 30) return; const n = Math.floor(v.U / 13); g.globalAlpha = 0.92;
      for (let i = 0; i <= n; i++) { const x = Math.round(i / n * v.U), k = i / n * 2 - 1, y = Math.round(y0 + (1 - k * k) * 13 + Math.sin(t * 2.4 + i * 0.7 + m.k) * 1.2); const co = cor[(i + m.k) % cor.length]; g.drawImage(peca(id, co), x - 6, y - 1); if (i % 2 && (id === "neon" || id === "centro")) brilho(x - v.U / 2, c.s - (y + 2 - v.yCarro), 15, co, 0.5); }
      g.globalAlpha = 1;
    }); });
  }

  // ---------- à noite a cidade é escura e os faróis mostram as cores de verdade: mapa de luz multiplicado por cima do desenho ----------
  const lmC = document.createElement("canvas"), lm = lmC.getContext("2d"), farolC = document.createElement("canvas");
  (function() {
    farolC.width = 128; farolC.height = 190; const x = farolC.getContext("2d");
    [[26, 9, "66"], [17, 6, "88"], [9, 4, "aa"]].forEach(function(f) { const gr = x.createLinearGradient(0, 190, 0, 0); gr.addColorStop(0, "#fff0c8" + f[2]); gr.addColorStop(0.45, "#ffe9b8" + (f[2] === "66" ? "44" : "55")); gr.addColorStop(1, "#ffe9b800"); x.fillStyle = gr; [-7, 7].forEach(function(o) { x.beginPath(); x.moveTo(64 + o - f[1] / 2, 190); x.lineTo(64 + o + f[1] / 2, 190); x.lineTo(64 + o * 3.4 + f[0], 0); x.lineTo(64 + o * 3.4 - f[0], 0); x.fill(); }); });
  })();
  function mapaDeLuz(base) {
    const W = Math.ceil(v.U / 2), H = Math.ceil(v.V / 2), U2 = v.U / 2; if (lmC.width !== W || lmC.height !== H) { lmC.width = W; lmC.height = H; }
    lm.setTransform(1, 0, 0, 1, 0, 0); lm.globalCompositeOperation = "source-over"; lm.fillStyle = "rgb(" + luzAmb.map(Math.round).join(",") + ")"; lm.fillRect(0, 0, W, H); lm.setTransform(0.5, 0, 0, 0.5, 0, 0); lm.globalCompositeOperation = "lighter";
    const foco = function(x, y, r, cor, al) { lm.globalAlpha = al; lm.drawImage(brilhoDe(cor), x - r, y - r, r * 2, r * 2); }; lm.globalAlpha = noite; const y0 = v.yCarro;
    lm.drawImage(farolC, U2 - 64, y0 - 20 - 190); foco(U2, y0, 78, "#ffffff", noite * 0.9);
    c.coisas.forEach(function(o) {
      const m = COISAS[o.tipo], y = base - o.s; if (y < -90 || y > v.V + 90) return;
      if (!q.nivel) return;
      if (m.auto && m.anda && !o.hit) { const fr = o.vq > 0 || o.tipo === "policia" ? 1 : -1, x = U2 + o.lado * o.d; lm.globalAlpha = noite * 0.8; lm.save(); lm.translate(x, y - fr * o.c / 2); if (fr < 0) lm.scale(1, -1); lm.drawImage(farolC, -30, -88, 60, 88); lm.restore(); }
      else if (o.hit ? c.t - o.hit < 3 && (m.auto || m.gente) : m.gente || o.tipo === "barreira") foco(U2 + o.lado * o.d, y, o.hit ? 34 : 24, o.tipo === "et" ? "#8dff6a" : o.hit ? "#ffb060" : "#ffe9c8", noite * 0.8);   // celular, lampião, fogo
    });
    if (c.atirando && c.vivo) { const y = y0 - (Corrida.posLaser(c, c.lugar) - c.s); for (let d = -120; d <= 120; d += 40) foco(U2 + d, y, 46, c.emFebre > 0 ? ARCO[Math.abs(Math.floor(d / 40 + t * 9)) % 7] : laserCor[0], 0.8); }
    lm.globalAlpha = 1;
  }

  // ---------- partículas ----------
  function solta(d, s, vd, vs, vida, cor, tam, op) { if (part.length > (q.nivel === 2 ? 520 : q.nivel ? 300 : 140)) part.shift(); const p = { d: d, s: s, vd: vd, vs: vs, t: 0, vida: vida, cor: cor, tam: tam || 1, z: 0, vz: 0, gr: 0, atrito: 2, spr: "" }; if (op) Object.assign(p, op); part.push(p); return p; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function um(l) { return l[Math.floor(Math.random() * l.length)]; }
  function explode(d, s, n, cores, forca, op) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = forca * (0.3 + Math.random()); solta(d, s, Math.cos(a) * f, Math.sin(a) * f, rnd(0.3, 0.8), um(cores), Math.random() < 0.4 ? 2 : 1, Object.assign({ vz: rnd(20, 70), gr: 190 }, op || {})); } }
  // faíscas compridas (riscos de luz), pedaços do que quebrou, anéis de choque e animações quadro a quadro
  function faiscas(d, s, n, cores, forca, op) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = forca * (0.35 + Math.random()); solta(d, s, Math.cos(a) * f, Math.sin(a) * f, rnd(0.18, 0.5), um(cores), 1, Object.assign({ risco: rnd(0.03, 0.06), atrito: 3.2 }, op || {})); } }
  function cacos(d, s, lista, n, forca) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = forca * (0.3 + Math.random() * 0.9); solta(d, s, Math.cos(a) * f, Math.sin(a) * f + c.v * 0.15, rnd(0.7, 1.5), "", 1, { spr: um(lista), caco: true, giro: rnd(5, 16), vz: rnd(50, 130), gr: 260, atrito: 1.3 }); } }
  function anel(d, s, r1, cor, vida) { aneis.push({ d: d, s: s, r: r1, cor: cor, t: 0, vida: vida || 0.35 }); if (aneis.length > 14) aneis.shift(); }
  function anima(nome, n, d, s, vida) { anims.push({ nome: nome, n: n, d: d, s: s, t: 0, vida: vida }); if (anims.length > 12) anims.shift(); }
  function fumaca(d, s, n, f) { for (let i = 0; i < n; i++) solta(d + rnd(-4, 4), s + rnd(-4, 4), rnd(-f, f), rnd(-f, f), rnd(0.5, 1.1), "", 1, { spr: "fumaca", atrito: 1.4 }); }
  function moedas(d, s, n) { for (let i = 0; i < n; i++) solta(d, s, rnd(-70, 70) - Math.sign(d) * 40, rnd(-40, 90) + c.v, rnd(0.6, 1.1), "", 1, { spr: "moeda", vz: rnd(50, 110), gr: 230, atrito: 1 }); }

  // ---------- letreiros ----------
  // op: tam (unidades lógicas), cor, borda, vida, sobe, d/s (presos no mundo), x/y (fração da tela) ou linha (0 a 3: empilhados junto do carro, sem um cobrir o outro)
  function letreiro(texto, op) {
    const e = Object.assign({ texto: String(texto), t: 0, vida: 0.9, tam: 44, cor: "#ffffff", borda: "#1a1230", sobe: 60, gira: 0 }, op);
    if (e.canal) for (let i = textos.length - 1; i >= 0; i--) if (textos[i].canal === e.canal) textos.splice(i, 1);
    if (e.linha !== undefined) { const l = textos.filter(function(o) { return o.linha !== undefined; }); if (l.length > 1) textos.splice(textos.indexOf(l[0]), 1); }   // junto do carro ficam no máximo 2 letreiros de cada vez
    if (textos.length > 14) textos.shift(); textos.push(e); return e;
  }
  function desenharTextos(x, dt) {
    x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    for (let i = textos.length - 1; i >= 0; i--) {
      const e = textos[i]; e.t += dt; if (e.t >= e.vida) { textos.splice(i, 1); continue; }
      const k = e.t / e.vida, pop = e.t < 0.09 ? 0.5 + e.t / 0.09 * 0.75 : e.t < 0.2 ? 1.25 - (e.t - 0.09) / 0.11 * 0.25 : 1; let px, py;
      if (e.linha !== undefined) { const p = naTela(0, c.s); px = v.deitado ? p.x + 250 : p.x; py = v.deitado ? p.y + [0, 75, 150, 75][e.linha] - e.sobe * 0.4 * k : p.y - 120 - e.linha * 72 - e.sobe * 0.5 * k; }
      else if (e.d !== undefined) { const p = naTela(e.d, e.s); px = p.x; py = p.y - e.sobe * k; } else { px = Visor.largura * e.x; py = Visor.altura * e.y - e.sobe * k; }
      const usarFonte = function(tam) { x.font = peso() + tam + "px " + fonte(); }; let tam = Math.round(e.tam * pop); usarFonte(tam);
      const max = Visor.largura * 0.92; if (e.larg === undefined) e.larg = x.measureText(e.texto).width / tam; if (e.larg * tam > max) { tam = Math.floor(max / e.larg); usarFonte(tam); }
      const meia = e.larg * tam / 2 + 8; px = limitar(px, meia, Visor.largura - meia);
      x.save(); x.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; x.translate(px, py); if (e.gira) x.rotate(e.gira * (1 - Math.min(1, e.t * 5)));
      if (e.balao) { x.fillStyle = "#1a1230"; x.fillRect(-meia - 4, -tam * 0.62 - 4, meia * 2 + 8, tam * 1.2 + 8); x.fillStyle = "#ffffff"; x.fillRect(-meia, -tam * 0.62, meia * 2, tam * 1.2); x.fillStyle = e.cor; x.fillText(e.texto, 0, 0); }
      else { x.lineWidth = Math.max(5, tam * 0.2); x.strokeStyle = e.borda; x.strokeText(e.texto, 0, 0); x.fillStyle = e.cor2 || "rgba(0,0,0,.35)"; x.fillText(e.texto, 0, tam * 0.07); x.fillStyle = e.cor; x.fillText(e.texto, 0, 0); }
      x.restore();
    }
  }
  function fonte() { return IDIOMA === "vi" || IDIOMA === "ja" ? 'system-ui, "Noto Sans", "Noto Sans JP", sans-serif' : '"Jersey 15", "Pixelify Sans", system-ui, sans-serif'; }
  function peso() { return IDIOMA === "vi" || IDIOMA === "ja" ? "800 " : ""; }

  // ---------- faixa (avisos grandes que atravessam a tela) e placa (tutorial: SEGURE / SOLTE) ----------
  const faixas2 = []; let placaTx = "", placaCor = "", placaForte = false, placaT = 0;
  function faixa(texto, cor, cima) { if (faixas2.length > 2) faixas2.splice(1, 1); faixas2.push({ texto: texto, cor: cor, cima: cima || "", t: 0 }); }
  function placa(texto, cor, forte) { if (texto !== placaTx) placaT = 0; placaTx = texto || ""; placaCor = cor; placaForte = !!forte; }
  function caber(x, texto, tam, max) { x.font = peso() + tam + "px " + fonte(); const w = x.measureText(texto).width; if (w > max) { tam = Math.floor(tam * max / w); x.font = peso() + tam + "px " + fonte(); } return tam; }
  function desenharAvisos(x, dt) {
    const L = Visor.largura, A = Visor.altura; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    const f = faixas2[0];
    if (f) {
      f.t += dt; const vida = 1.4; if (f.t > vida) faixas2.shift(); else {
        const ent = Math.min(1, f.t / 0.16), sai = Math.max(0, (f.t - vida + 0.22) / 0.22), abre = ent * (1 - sai), y = A * (v.deitado ? 0.27 : 0.235), h = (f.cima ? 104 : 76) * abre, dx = (1 - ent) * -L * 0.6 + sai * L * 0.6;
        x.save(); x.globalAlpha = 0.86; x.fillStyle = "#1a1230"; x.fillRect(0, y - h / 2, L, h); x.globalAlpha = 1; x.fillStyle = f.cor; x.fillRect(0, y - h / 2 - 5, L, 5); x.fillRect(0, y + h / 2, L, 5);
        x.beginPath(); x.rect(0, y - h / 2, L, h); x.clip(); x.globalAlpha = 0.16; for (let i = -1; i < L / 60 + 1; i++) { const q = i * 60 + (f.t * 160) % 60; x.beginPath(); x.moveTo(q, y + h / 2); x.lineTo(q + 26, y + h / 2); x.lineTo(q + 56, y - h / 2); x.lineTo(q + 30, y - h / 2); x.fill(); } x.globalAlpha = 1;
        const c0 = L / 2 + dx; if (f.cima) { caber(x, f.cima, 32, L * 0.9); x.fillStyle = "#ffffff"; x.fillText(f.cima, c0, y - 29); }
        const tam = caber(x, f.texto, f.cima ? 60 : 58, L * 0.92), yy = y + (f.cima ? 15 : 0); x.lineWidth = tam * 0.16; x.strokeStyle = "#1a1230"; x.fillStyle = "rgba(0,0,0,.4)"; x.fillText(f.texto, c0, yy + 5); x.fillStyle = f.cor; x.fillText(f.texto, c0, yy); x.restore();
      }
    }
    if (placaTx) {
      placaT += dt; const y = A * (v.deitado ? 0.86 : 0.875), pop = placaT < 0.1 ? 0.7 + placaT * 4.5 : placaT < 0.2 ? 1.15 - (placaT - 0.1) * 1.5 : 1 + (placaForte ? Math.sin(t * 14) * 0.05 : 0);
      x.save(); x.translate(L / 2, y); x.scale(pop, pop); const tam = caber(x, placaTx, 78, L * 0.6), w = x.measureText(placaTx).width / 2 + 34, h = tam * 0.62; x.globalAlpha = placaForte ? 1 : 0.8;
      x.fillStyle = "#1a1230"; x.fillRect(-w - 7, -h, w * 2 + 14, h * 2); x.fillRect(-w, -h - 7, w * 2, h * 2 + 14); x.fillStyle = placaCor; x.fillRect(-w, -h, w * 2, h * 2); x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(-w, -h, w * 2, 6); x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(-w, h - 8, w * 2, 8);
      x.fillStyle = "rgba(0,0,0,.35)"; x.fillText(placaTx, 0, 5); x.fillStyle = "#ffffff"; x.fillText(placaTx, 0, 0); x.restore();
    }
  }

  // ---------- o que cada coisa mostra ----------
  const CORPO = { arvore: ["arvore0", "arvore1"], palmeira: ["palmeira0", "palmeira1"], hidrante: ["hidrante"], lixeira: ["lixeira"], correio: ["correio"], banco: ["banco"], cone: ["cone"], vaso: ["vaso0", "vaso1"], barraca: ["barraca0", "barraca1"], mesa: ["mesa0", "mesa1"], barreira: ["barreira0"], caixa: ["caixa"], presente: ["presente"], boneco: ["boneco"] };
  const QUEBRA = { arvore: "arvoreX", palmeira: "palmeiraX", hidrante: "quebra_f", lixeira: "lixeiraX", correio: "quebra_a", banco: "quebra_m", cone: "quebra_f", vaso: "quebra_v", barraca: "quebra_g", mesa: "quebra_m", barreira: "quebra_f", caixa: "quebra_m", boneco: "quebra_a", presente: "quebra_a" };
  const CACOS = { arvore: ["#3fae4a", "#7ad13f", "#2f7a3a"], palmeira: ["#3fae4a", "#7ad13f", "#c98a4a"], hidrante: ["#ff4438", "#c8f2ff"], lixeira: ["#ffd23f", "#ff7ab8", "#ffffff", "#3f9a8a"], correio: ["#ffffff", "#ffffff", "#2f78e0"], banco: ["#c9803a", "#8a5a34"], cone: ["#ff7a1f", "#ffffff"], vaso: ["#d8764a", "#ff5a8a", "#3fae4a"], barraca: ["#ff4d5e", "#ffffff", "#ffd23f"], mesa: ["#2aa8d8", "#ffffff", "#8a5a34"], barreira: ["#ff6a1f", "#ffffff", "#ffd23f"], caixa: ["#d8a05c", "#9a6230", "#f4e0b0"], boneco: ["#ffffff", "#cfdcf0", "#ff4d5e"], pata: ["#ffffff", "#ffe23a"], pato: ["#ffe23a", "#ffffff"], pessoa: ["#453b5a", "#6a5e84", "#ffd23f"], carro: ["#c8f2ff", "#ffd23f", "#8f8ab0"] };
  const PEDACOS = { arvore: ["c_folha", "c_folha", "c_madeira"], palmeira: ["c_folha", "c_madeira"], hidrante: ["c_metal"], lixeira: ["c_carta", "c_metal", "c_fruta"], correio: ["c_carta", "c_carta", "c_carta", "c_metal"], banco: ["c_madeira"], cone: ["c_metal"], vaso: ["c_tijolo", "c_folha"], barraca: ["c_fruta", "c_pano", "c_madeira", "c_fruta"], mesa: ["c_madeira", "c_pano"], barreira: ["c_madeira", "c_metal"], caixa: ["c_madeira", "c_carta", "c_pano"], boneco: ["c_neve", "c_neve", "c_pano"], pata: ["c_pena"], pato: ["c_pena"], pessoa: ["c_carta"], carro: ["c_roda", "c_metal", "c_vidro", "c_vidro"] };
  function arvoreDe(o) { const b = BAIRROS[Corrida.quadraEm(c, o.s).bairro].id; return b === "neve" ? "pinheiro" + o.cara % 2 : b === "centro" ? ["arvore0", "arvore3"][o.cara % 2] : ["arvore0", "arvore1", "arvore2"][o.cara % 3]; }
  function veiculo(o) { return o.tipo === "ladrao" || o.tipo === "caminhao" ? o.tipo : o.tipo === "policia" ? "policia" + (o.hit ? 0 : Math.floor(t * 9) % 2) : o.tipo === "onibus" ? "bus" + o.cara % 2 : /^moto/.test(o.tipo) ? "m" + o.cara % 4 : "v" + o.cara % 16; }
  function coisa(o) {   // o que o disco voador puxa ou o turbo joga longe sai girando
    if (!o.some || !(o.sobe || o.foge && o.tipo !== "et")) { coisa2(o); return; }
    const k = (c.t - o.some) / (o.sobe ? 0.6 : 0.5); if (k >= 1) return; const x = v.U / 2 + o.lado * o.d, y = v.yCarro - (o.s - c.s);
    g.save(); g.translate(x + (o.sobe ? 0 : o.lado * k * 30), y); g.rotate(k * (o.sobe ? 4 : 7) * o.lado); const e = o.sobe ? 1 - k * 0.8 : 1 + Math.sin(k * 3.14) * 0.6; g.scale(e, e); g.translate(-x, -y); coisa2(o); g.restore();
  }
  function coisa2(o) {
    const m = COISAS[o.tipo], x = v.U / 2 + o.lado * o.d, y = v.yCarro - (o.s - c.s); if (y < -60 || y > v.V + 60) return;
    const id = c.t - o.hit;   // há quanto tempo foi acertada
    if (o.some) g.globalAlpha = Math.max(0, 1 - (c.t - o.some) / 1.2);
    if (o.nasceu && c.t - o.nasceu < 0.3) { const k = (c.t - o.nasceu) / 0.3; sombra(x + 1, y + 3, m.l, m.c, 0.2); spr(o.tipo, x, y - Math.sin(k * 3.14) * 16); g.globalAlpha = 1; return; }   // caiu do caminhão
    if (m.bicho) {
      if (o.hit) { const z = id * 70, k = Math.max(0, 1 - id / 1.1); if (!k) return; g.globalAlpha = k; sprG(o.tipo + Math.floor(id * 16) % 4, x + o.lado * id * 40, y - z, id * 9); g.globalAlpha = 1; return; }   // sai voando
      const anda = o.anda && !o.chegou; sombra(x + 1, y + 3, m.l - 3, m.c - 5); sprG(o.tipo + (anda ? Math.floor(c.t * 11 + o.fase) % 4 : 0), x, y - (anda ? Math.abs(Math.sin(c.t * 11 + o.fase)) * 1.5 : 0), (o.para || 1) * Math.PI / 2 + (anda ? Math.sin(c.t * 11 + o.fase) * 0.16 : 0)); return;
    }
    if (o.tipo === "ladrao" && !o.hit) { const qt = o.quente && c.t - o.quente < 0.12; brilho(o.lado * o.d, o.s, qt ? 74 : 46, qt ? "#ffffff" : "#ffd23f", qt ? 0.7 : 0.4 + Math.sin(t * 9) * 0.15); if (Math.random() < 0.10 || qt) solta(o.lado * o.d + rnd(-6, 6), o.s - 14, rnd(-40, 40), rnd(-30, 60), rnd(0.6, 1.1), "", 1, { spr: Math.random() < 0.6 ? "c_nota" : "moeda", caco: Math.random() < 0.6, giro: 7, vz: rnd(20, 80), gr: 160 }); }
    if (o.tipo === "presente") brilho(o.lado * o.d, o.s, 26, "#ff8ac8", 0.35 + Math.sin(t * 8) * 0.15);
    if (o.tipo === "et") { sombra(x + 1, y + 4, 15, 9); const pula = Math.abs(Math.sin(c.t * 7 + o.fase)) * 3, up = v.deitado ? -Math.PI / 2 : 0, z = o.hit ? id * 90 : pula; sprG("et" + Math.floor(c.t * 8 + o.fase) % 4, x - (v.deitado ? z : 0), y - (v.deitado ? 0 : z), up + (o.hit ? id * 14 : Math.sin(c.t * 7 + o.fase) * 0.12), o.hit ? Math.max(0.2, 1 - id) : 1); if (!o.hit) { brilho(o.lado * o.d, o.s, 30, "#58f08a", 0.35 + Math.sin(t * 9) * 0.15); if (Math.random() < 0.05) solta(o.lado * o.d + rnd(-9, 9), o.s + rnd(-9, 9), 0, 0, 0.4, "", 1, { spr: "estrela" }); } }
    else if (m.gente) {
      if (o.hit || o.torrou) { const id = c.t - (o.hit || o.some), pulo = id < 0.42 ? Math.sin(id / 0.42 * 3.14) * 17 : 0, up = v.deitado ? -Math.PI / 2 : 0; sombra(x, y + 4, 14, 9); sprG("torrado" + Math.floor(id * 12) % 2, x - (v.deitado ? pulo : 0), y - (v.deitado ? 0 : pulo), up + (id < 0.42 ? id * 15 : Math.sin(id * 22) * 0.22), 1); }
      else { const fr = o.v ? Math.floor(c.t * 7 + o.fase) % 4 : 0, ang = o.v > 0 ? 0 : o.v < 0 ? Math.PI : o.lado > 0 ? -Math.PI / 2 : Math.PI / 2, susto = o.susto && c.t - o.susto < 0.4 ? Math.sin((c.t - o.susto) / 0.4 * 3.14) * 8 : 0; sombra(x + 2, y + 4, 16, 11); sprG("p" + o.cara % 12 + "_" + fr, x, y - susto, ang); if (susto) spr("balao", x - o.lado * 12, y - 20); if (noite > 0.6 && o.cara % 3 === 0) brilho(o.lado * o.d, o.s + 5, 15, "#bfe3ff", 0.5); }
    } else if (m.auto) {
      const nome = veiculo(o), a = ATLAS[nome]; let ang = o.tipo === "carroCruz" ? (o.lado > 0 ? -Math.PI / 2 : Math.PI / 2) : (m.anda ? o.vq < 0 : o.lado < 0) ? Math.PI : 0;
      let dx = 0; if (o.hit && id < 0.5) { ang += Math.sin(id * 40) * 0.09 * (1 - id * 2); dx = Math.round(Math.sin(id * 60) * 1.5); } if (o.hit && m.anda) ang += o.lado * (o.tipo === "policia" ? Math.min(6.6, id * 9 * Math.max(0.35, 1 - id * 0.6)) : Math.min(0.3, id * 0.7));
      if (o.tipo === "policia" && !o.hit) { const az = Math.floor(t * 9) % 2; brilho(o.lado * o.d - 8, o.s, az ? 56 : 30, "#2f8fff", az ? 0.8 : 0.25); brilho(o.lado * o.d + 8, o.s, az ? 30 : 56, "#ff2a4a", az ? 0.25 : 0.8); }
      if (o.tipo === "carroCruz") sombra(x + 1, y + 3, a[4] - 2, a[3] - 3); else sombra(x + 2, y + 2, a[3] - 2, a[4] - 3);
      if (ang % Math.PI) sprG(nome, x + dx, y, ang); else if (ang) sprG(nome, x + dx, y, ang); else spr(nome, x + dx, y);
      if (o.hit && Math.floor(id * 6) % 2 === 0 && id < 5 && o.tipo !== "policia") { g.fillStyle = "#ffd23f"; const lx = o.tipo === "carroCruz" ? a[4] / 2 - 2 : a[3] / 2 - 3, ly = o.tipo === "carroCruz" ? a[3] / 2 - 3 : a[4] / 2 - 2; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function(e) { g.fillRect(Math.round(x + e[0] * lx) - 1, Math.round(y + e[1] * ly) - 1, 3, 2); }); brilho(o.lado * o.d, o.s, 26, "#ffb52b", 0.5); }
    } else {
      const lista = CORPO[o.tipo], nome = o.hit || o.torrou ? QUEBRA[o.tipo] : o.tipo === "barreira" ? "barreira" + Math.floor(t * 4 + o.cara) % 2 : o.tipo === "arvore" ? o.arv || (o.arv = arvoreDe(o)) : lista[o.cara % lista.length], alto = o.tipo === "arvore" || o.tipo === "palmeira";
      if (!o.hit || alto) sombra(x + (alto ? 5 : 2), y + (alto ? 7 : 3), m.l + (alto ? 2 : 0), m.c + (alto ? 6 : 0), alto ? 0.26 : 0.28);
      if (o.tipo === "barreira" && !o.hit && nome === "barreira1") { brilho(o.lado * o.d, o.s - 9, 14, "#ffb52b", 0.6); brilho(o.lado * o.d, o.s + 9, 14, "#ffb52b", 0.6); }
      const giro = (o.tipo === "banco" || o.tipo === "barraca") && o.lado < 0 && !o.hit, treme = o.hit && id < 0.25 ? Math.round(Math.sin(id * 70) * 2) : 0;
      if (giro) sprG(nome, x, y, Math.PI); else if (alto && !o.hit) spr(nome, x + (x - v.U / 2) * 0.05 + Math.sin(t * 1.8 + o.cara) * 0.9, y + (y - v.yc) * 0.05 + Math.cos(t * 1.4 + o.cara) * 0.6);   // a copa é alta: foge do centro e balança com o vento
      else spr(nome, x + treme, y);
    }
    g.globalAlpha = 1;
  }

  // ---------- laser ----------
  // o raio: halo, corpo ondulado, miolo branco com pulsos correndo e (com combo) dois fios trançados em volta. Na febre vira arco-íris
  function raio(lado, a, sL, forte) {
    const febre = c.emFebre > 0, ruim = c.estouro > 0, x0 = v.U / 2 + lado * 13, fora = a.que === "cruz", w = fora ? v.U / 2 - 9 : Math.max(2, a.d - 13), y = v.yCarro - (sL - c.s), xf = x0 + lado * w;
    const cor = ruim ? ["#ff7a1f", "#fff0c0"] : laserCor, esp = (ruim ? 6 : febre ? 13 : 3.4 + c.combo * 0.42) + pulsoCombo * 3, R2 = function(u, yy, l, h) { g.fillRect(Math.round(lado > 0 ? x0 + u : x0 - u - l), Math.round(yy), l, Math.max(1, Math.round(h))); };
    g.fillStyle = febre ? ARCO[Math.floor(t * 12) % 7] : cor[0]; g.globalAlpha = 0.18; R2(0, y - esp / 2 - 4, w, esp + 8); g.globalAlpha = 0.34; R2(0, y - esp / 2 - 2, w, esp + 4); g.globalAlpha = 1;
    for (let u = 0; u < w; u += 4) {
      const o = Math.sin(u * 0.27 - t * 42) * 0.9 + Math.sin(u * 0.12 + t * 25) * 0.8, h = esp + o; if (febre) g.fillStyle = ARCO[((Math.floor(u / 10 - t * 16) % 7) + 7) % 7]; R2(u, y - h / 2, Math.min(4, w - u), h);
    }
    if (!febre) { g.fillStyle = cor[1]; R2(0, y - esp * 0.3, w, esp * 0.6); } g.fillStyle = "#ffffff"; R2(0, y - esp * 0.14, w, esp * (febre ? 0.2 : 0.28));
    for (let u = (t * 300) % 46 - 14; u < w; u += 46) { const p = Math.max(0, u), l = Math.min(14, w - p); if (l > 0) R2(p, y - esp * 0.36, l, esp * 0.72); }   // pulsos
    if (c.combo >= 3 || ruim) { const amp = esp / 2 + 2.4; for (let k = 0; k < 2; k++) { g.fillStyle = k ? cor[1] : febre ? "#ffffff" : cor[0]; for (let u = 0; u < w; u += 3) R2(u, y + Math.sin(u * 0.2 - t * 24 + k * Math.PI) * amp * (ruim ? 1 + Math.random() : 1), 3, 1); } }
    const bo = 3 + Math.floor(t * 40) % 2; g.fillStyle = "#ffffff"; R2(-2, y - bo, 4, bo * 2 + 1); R2(2, y - bo + 1, 2, bo * 2 - 1);                                  // clarão na boca do canhão
    if (!fora) { sprG("imp" + (febre ? Math.floor(t * 20) % 2 : Math.floor(t * 26 + (lado > 0 ? 2 : 0)) % 4), xf, y, Math.floor(t * 26) * 0.7, 1); brilho(lado * a.d, sL, 52 + c.combo * 3, febre ? ARCO[Math.floor(t * 9) % 7] : cor[0], febre ? forte * 0.7 : forte); brilho(lado * a.d, sL, 22, "#ffffff", (febre ? 0.4 : 0.8) * forte); }
    brilho(lado * 17, sL, 28, cor[0], (febre ? 0.25 : 0.6) * forte); if (!febre) faixas.push([lado, sL, fora ? 170 : a.d, cor[0], forte]);
  }
  const faixas = [];
  function faisca(lado, a, sL, dt) {
    const febre = c.emFebre > 0, n = (q.nivel ? 40 : 20) * (febre ? 1.6 : 1); let k = n * dt; k = Math.floor(k) + (Math.random() < k % 1 ? 1 : 0);
    const cores = febre ? ARCO : ["#ffffff", "#ffe45a", "#ff9d2e", laserCor[1], laserCor[0]];
    for (; k > 0; k--) {
      if (a.que === "cruz") solta(lado * rnd(40, v.U / 2), sL + rnd(-4, 4), lado * rnd(60, 220), rnd(-24, 24) + c.v * 0.3, rnd(0.2, 0.5), um(febre ? ARCO : [laserCor[1], "#ffffff", "#ffe45a", "#7df9ff"]), 1, { risco: 0.05 });
      else if (a.que === "parede" || febre) {
        solta(lado * (a.d - 1), sL, -lado * rnd(40, 210), rnd(-130, 130), rnd(0.16, 0.5), um(cores), 1, { risco: rnd(0.025, 0.055), atrito: 3 }); const x = Math.random(), id = BAIRROS[c.bairro].id;
        if (x < 0.10) solta(lado * (a.d + 2), sL, -lado * rnd(30, 95), rnd(-60, 60), rnd(0.5, 1.1), "", 1, { spr: um(id === "bairro" || id === "praia" ? ["c_madeira", "c_vidro", "c_folha"] : ["c_tijolo", "c_vidro", "c_tijolo"]), caco: true, giro: rnd(6, 15), vz: rnd(40, 100), gr: 250, atrito: 1.2 });
        else if (x < 0.15) solta(lado * a.d, sL, -lado * rnd(4, 16), rnd(-8, 8), rnd(0.6, 1.1), "", 1, { spr: "fumaca", atrito: 1 });
        else if (x < 0.42) solta(lado * (a.d - 2), sL, -lado * rnd(10, 60), rnd(-30, 30), rnd(0.5, 1), um(["#ff8a2e", "#ffd23f", "#ff4d2e"]), um([1, 2]), { vz: rnd(10, 60), gr: 150 });   // respingo derretido
      }
    }
  }
  function queimar(lado, sL) { const u = marcas[marcas.length - 1]; for (let i = marcas.length - 1; i >= 0 && i > marcas.length - 5; i--) { const m = marcas[i]; if (m.lado === lado && sL - m.s1 < 14 && sL >= m.s1 && m.s1 - m.s0 < 5) { m.s1 = sL; return u; } if (m.lado === lado) { marcas.push({ lado: lado, s0: sL - m.s1 < 14 && sL > m.s1 ? m.s1 : sL - 1, s1: sL, t: c.t }); return u; } } marcas.push({ lado: lado, s0: sL - 1, s1: sL, t: c.t }); return u; }

  // ---------- quadro ----------
  function atualizar(dt) {
    t += dt; tremor = Math.max(0, tremor - dt * 26); clarao = Math.max(0, clarao - dt * 3.2); pulsoCombo = Math.max(0, pulsoCombo - dt * 3); zoom = Math.max(0, zoom - dt * 0.22); brilhoFebre += ((c.emFebre > 0 ? 1 : 0) - brilhoFebre) * Math.min(1, dt * 6);
    for (let i = anims.length - 1; i >= 0; i--) if ((anims[i].t += dt) >= anims[i].vida) anims.splice(i, 1);
    for (let i = aneis.length - 1; i >= 0; i--) if ((aneis[i].t += dt) >= aneis[i].vida) aneis.splice(i, 1);
    while (chamuscos.length && (chamuscos[0].s < c.s - 300 || chamuscos.length > 30)) chamuscos.shift();
    const escuro = Corrida.quadraEm(c, c.s + 60).onda === "apagao", alvo = escuro ? AMB.apagao : AMB[BAIRROS[c.bairro].id], rap = Math.min(1, dt * (escuro || apagou ? 4 : 0.9)); if (escuro) apagou = 1.5; else apagou = Math.max(0, apagou - dt); const temp = c.evento && c.evento.tipo === "raio" ? 1 : 0; chuva += (temp - chuva) * Math.min(1, dt * 2.5); for (let i = 0; i < 3; i++) luzAmb[i] += (alvo[i] * (1 - chuva * [0.34, 0.28, 0.14][i]) - luzAmb[i]) * (temp || chuva > 0.1 ? Math.max(rap, Math.min(1, dt * 4)) : rap); if (!nave && c.evento && c.evento.tipo === "ovni") nave = { d: -150, s: c.s - 60, alvo: null }; noite += (alvo[3] - noite) * rap;
    for (let i = part.length - 1; i >= 0; i--) { const p = part[i]; p.t += dt; if (p.t >= p.vida) { part.splice(i, 1); continue; } p.d += p.vd * dt; p.s += p.vs * dt; const f = Math.max(0, 1 - p.atrito * dt); p.vd *= f; p.vs *= f; if (p.gr) { p.vz -= p.gr * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.45; } } }
    while (marcas.length && (c.t - marcas[0].t > 7 || marcas[0].s1 < c.s - 300)) marcas.shift();
    if (c.vivo && c.atirando) {
      const sL = Corrida.posLaser(c, c.lugar); [-1, 1].forEach(function(l) { const a = c.raios[l]; if (a) { faisca(l, a, sL, dt); if (a.que === "parede") queimar(l, sL); } });
      if (c.ativa.duplo) { const s2 = Corrida.posLaser(c, c.lugar === "frente" ? "tras" : "frente"); [-1, 1].forEach(function(l) { const a = Corrida.oQueAcerta(c, l, s2); faisca(l, a, s2, dt * 0.6); if (a.que === "parede") queimar(l, s2); }); }
    }
    c.coisas.forEach(function(o) {   // o que continua saindo do que foi acertado
      if (!o.hit) return; const id = c.t - o.hit, x = o.lado * o.d;
      if (o.tipo === "hidrante" && id < 4) for (let i = 0; i < 2; i++) solta(x + rnd(-2, 2), o.s, rnd(-34, 34), rnd(-34, 34), rnd(0.5, 0.9), um(["#c8f2ff", "#5fb4d8", "#ffffff"]), um([1, 2]), { vz: rnd(70, 120), gr: 210 });
      else if (COISAS[o.tipo].auto && id < 5 && Math.random() < dt * 12) solta(x + rnd(-4, 4), o.s + (o.lado < 0 ? -12 : 12), rnd(-8, 8), rnd(-8, 8), rnd(0.6, 1.2), "", 1, { spr: Math.random() < 0.6 ? "fuligem" : "fumaca", vz: 22, atrito: 1 });
      else if ((o.tipo === "arvore" || o.tipo === "palmeira") && id < 3 && Math.random() < dt * 9) solta(x + rnd(-8, 8), o.s + rnd(-8, 8), rnd(-6, 6), rnd(-6, 6), rnd(0.4, 0.9), um(["#ff8a2e", "#ffd23f"]), 1, { vz: 26, gr: 0 });
      else if (o.tipo === "pessoa" && id < 3 && Math.random() < dt * 14) solta(x, o.s, rnd(-6, 6), rnd(-6, 6), 0.7, "", 1, { spr: "fuligem", vz: 14 });
    });
    if (c.vivo && Math.random() < dt * 5) solta(rnd(-6, 6), c.s - 26, rnd(-5, 5), c.v * 0.5, rnd(0.3, 0.6), "", 1, { spr: "fumaca", atrito: 2 });
    if (c.emFebre > 0) for (let i = 0; i < 2; i++) solta(rnd(-9, 9), c.s - 24, rnd(-16, 16), c.v * 0.35, rnd(0.3, 0.7), um(ARCO), um([2, 3, 3]), {});
    else if (c.combo >= 3 && c.vivo && Math.random() < dt * 6 * c.combo) solta(rnd(-7, 7), c.s - 25, rnd(-10, 10), c.v * 0.45, rnd(0.2, 0.45), c.combo > 5 ? um(["#7df9ff", "#ffffff", "#5a8aff"]) : um(["#ff8a2e", "#ffd23f", "#ff4d2e"]), um([2, 3]));
  }
  function mundo() {
    if (c.curva && !naFoto) { if (v.deitado) g.setTransform(0, 1, -1, 0, v.W, 0); else g.setTransform(1, 0, 0, 1, 0, 0); luzes.length = faixas.length = 0; girando(); return; }
    if (v.deitado && !naFoto) g.setTransform(0, 1, -1, 0, v.W, 0); else g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false; const base = v.yCarro + c.s, U2 = v.U / 2; luzes.length = 0; faixas.length = 0;
    if (naFoto) { g.fillStyle = CHAO_FOTO[BAIRROS[c.quadras[0].bairro].id]; g.fillRect(0, 0, v.U, v.V); }
    if (tremor > 0 && !naFoto) g.translate(Math.round(rnd(-1, 1) * Math.min(4, tremor)), Math.round(rnd(-1, 1) * Math.min(4, tremor)));
    // chão
    c.quadras.forEach(function(qd) {
      const id = BAIRROS[qd.bairro].id, r = ATLAS["rua_" + id], z = ATLAS["cruz_" + id], x = Math.round(U2 - r[3] / 2);
      for (let s = qd.s0; s < qd.s1; s += r[4]) { const h = Math.min(r[4], qd.s1 - s), y = Math.round(base - s) - h; if (y < v.V + 4 && y + h > -4) g.drawImage(folhas[r[0]], r[1], r[2] + r[4] - h, r[3], h, x, y, r[3], h); }
      if (qd.fork) {   // cruzamento grande: miolo quadrado e a rua que atravessa, dos dois lados
        const k = ATLAS["cruzG_" + id], y = Math.round(base - qd.s1) - k[4], cy = y + k[4] / 2; if (y > v.V + 4 || y + k[4] < -4) return;
        for (let u = k[3] / 2; u < U2; u += r[4]) [-1, 1].forEach(function(l) { const w = Math.min(r[4], Math.ceil(U2 - u)); g.save(); g.translate(U2, cy); g.rotate(l * Math.PI / 2); g.drawImage(folhas[r[0]], r[1] + r[3] / 2 - 86, r[2] + r[4] - w, 172, w, -86, -u - w, 172, w); g.restore(); });
        g.drawImage(folhas[k[0]], k[1], k[2], k[3], k[4], U2 - k[3] / 2, y, k[3], k[4]);
        if (c.fork === qd && qd.fork.visto && !naFoto) [-1, 1].forEach(function(l) { const e = qd.fork.escolha === l, pu = Math.sin(t * 10) * 0.5 + 0.5; if (qd.fork.escolha && !e) return; for (let i = 0; i < 3; i++) { g.globalAlpha = e ? 0.35 + (Math.floor(t * 8) % 3 === i ? 0.65 : 0) : 0.25 + pu * 0.3; g.fillStyle = e ? "#ffe23a" : "#ffffff"; for (let j = 0; j < 9; j++) g.fillRect(Math.round(U2 + l * (30 + i * 13 + j) - 2), Math.round(cy - 9 + j), 4, (9 - j) * 2); } g.globalAlpha = 1; });   // setas acesas no chão
        return;
      }
      if (qd.cruz) { const y = Math.round(base - qd.s1) - z[4]; if (naFoto && y < v.V + 4 && y + z[4] > -4) [0, 1].forEach(function(l) { g.drawImage(folhas[z[0]], z[1] + (l ? z[3] - 12 : 0), z[2], 12, z[4], l ? x + z[3] : 0, y, x, z[4]); }); if (y < v.V + 4 && y + z[4] > -4) g.drawImage(folhas[z[0]], z[1], z[2], z[3], z[4], x, y, z[3], z[4]); }
    });
    chao(base);
    c.coisas.forEach(function(o) { if (o.tipo === "carroCruz") coisa(o); });
    // prédios: de longe do centro para perto
    const lista = []; c.quadras.forEach(function(qd) { const l = predios(qd); [-1, 1].forEach(function(lado) { l[lado].forEach(function(p) { const m = base - p.s0 - p.L / 2; if (m > -110 && m < v.V + 110) lista.push([p, lado, Math.abs(m - v.yc)]); }); }); });
    lista.sort(function(a, b) { return b[2] - a[2]; }); lista.forEach(function(e) { predio(e[0], e[1]); });
    // painéis dourados
    c.alvos.forEach(function(al) { const y = base - al.s; if (y < -30 || y > v.V + 30 || al.pego) return; const rf = rotF.alvo[al.lado], x = U2 + al.lado * R.parede; g.drawImage(rf, al.lado > 0 ? x + 2 : x - 2 - 14, Math.round(y - 15)); if (Math.floor(t * 5) % 2) { g.fillStyle = "#ffffff"; g.fillRect(al.lado > 0 ? x + 2 : x - 4, Math.round(y - 15 + (t * 40) % 28), 2, 3); } brilho(al.lado * (R.parede + 6), al.s, 40, "#ffc83d", 0.45 + Math.sin(t * 8) * 0.2); });
    // parede queimada pelo laser
    marcas.forEach(function(m) { const id = c.t - m.t, x = U2 + m.lado * (R.parede + 4), y = Math.round(base - m.s1), h = Math.max(1, Math.round(base - m.s0) - y); g.globalAlpha = id > 5 ? (7 - id) / 2 : 1; const xx = Math.round(x); g.fillStyle = "#1c1020"; g.fillRect(xx - 3, y, 6, h); if (h > 2) { g.fillRect(xx - 4, y + 1, 8, h - 2); } if (id < 2.2) { g.fillStyle = id < 0.12 ? "#ffffff" : id < 0.35 ? "#ffe45a" : id < 0.9 ? "#ff8a2e" : "#c8321f"; const e = id < 0.35 ? 4 : id < 0.9 ? 3 : 2; g.fillRect(xx - (e >> 1), y, e, h); } g.globalAlpha = 1; });
    // coisas: chão primeiro, copas de árvore por último
    const alto = []; c.coisas.forEach(function(o) { if (o.tipo === "carroCruz") return; if ((o.tipo === "arvore" || o.tipo === "palmeira") && !o.hit) alto.push(o); else coisa(o); });
    if ((!enfeite || c.vivo) && !naFoto) jogador();
    alto.forEach(coisa); if (naFoto) { luzFoto(lista); return; } pombos(base, ultDt); if (q.nivel > 0) varais(base);
    if ((c.v > 150 || c.turbo > 0) && ultDt) { g.fillStyle = "#ffffff"; g.globalAlpha = Math.min(0.3, (c.v - 150) / 400) + brilhoFebre * 0.2 + (c.turbo > 0 ? 0.25 : 0); for (let i = 0; i < 3 + brilhoFebre * 7 + (c.turbo > 0 ? 12 : 0); i++) { const h = Math.round(rnd(10, 34)); g.fillRect(Math.round(U2 + rnd(-64, 64)), Math.round(rnd(0, v.V)), 1, h); } g.globalAlpha = 1; }   // riscos de velocidade
    if (nave) disco(base); clima(base);
    // luz do bairro
    if (noite > 0.35 && !enfeite) { mapaDeLuz(base); g.globalCompositeOperation = "multiply"; g.drawImage(lmC, 0, 0, v.U, v.V); g.globalCompositeOperation = "source-over"; }
    else if (luzAmb[0] + luzAmb[1] + luzAmb[2] < 758) { g.globalCompositeOperation = "multiply"; g.fillStyle = "rgb(" + luzAmb.map(Math.round).join(",") + ")"; g.fillRect(-6, -6, v.U + 12, v.V + 12); g.globalCompositeOperation = "source-over"; }
    if (noite > 0.5) lista.forEach(function(e) { acesos(e[0], e[1]); });
    if (c.vivo && c.atirando) lasers(); else if (c.vivo && !enfeite) mira();
    aneis.forEach(function(a) { const k = a.t / a.vida, r = a.r * (1 - (1 - k) * (1 - k)), e = Math.max(1, Math.round((1 - k) * 4)), x = U2 + a.d, y = base - a.s; g.strokeStyle = a.cor; g.lineWidth = e; g.globalAlpha = 1 - k * 0.7; g.beginPath(); g.arc(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.max(1, Math.round(r)), 0, 6.3); g.stroke(); g.globalAlpha = 1; });
    anims.forEach(function(a) { spr(a.nome + Math.min(a.n - 1, Math.floor(a.t / a.vida * a.n)), U2 + a.d, base - a.s); });
    particulas(); raios2(base);
    if (c.vivo && !enfeite) bateria();
  }
  const CHAO_FOTO = { bairro: "#5a9a48", centro: "#5a4f6a", neon: "#2a2248", praia: "#e0c88c", neve: "#dfe8f6" };
  function luzFoto(lista) {
    if (luzAmb[0] + luzAmb[1] + luzAmb[2] < 758) { g.globalCompositeOperation = "multiply"; g.fillStyle = "rgb(" + luzAmb.map(Math.round).join(",") + ")"; g.fillRect(0, 0, v.U, v.V); g.globalCompositeOperation = "source-over"; } if (noite > 0.5) lista.forEach(function(e) { acesos(e[0], e[1]); });
  }

  // ---------- eventos: disco voador, chuva e raios, neve ----------
  let nave = null, chuva = 0; const relampagos = [];
  function disco(base) {
    const e = c.evento && c.evento.tipo === "ovni" ? c.evento : null, a = e && e.alvo, perto = a && (a.sobe ? c.t - a.some < 0.7 : c.t - (nave.quando || 0) < 0.6); if (a && a !== nave.alvo) { nave.alvo = a; nave.quando = c.t; }
    const ad = e ? (perto ? a.lado * a.d : Math.sin(t * 1.3) * 60) : 160, as = c.s + (e ? (perto ? limitar(a.s - c.s, 60, 380) : 200 + Math.sin(t * 0.9) * 60) : 620), f = Math.min(1, ultDt * (e ? 6 : 2.2)); nave.d += (ad - nave.d) * f; nave.s += (as - nave.s) * f + vMundo() * ultDt * (1 - f);
    const x = v.U / 2 + nave.d, y = base - nave.s, z = 20 + Math.sin(t * 4) * 3, up = v.deitado ? -Math.PI / 2 : 0; if (!e && nave.s > c.s + 560) { nave = null; return; } if (y < -80) return;
    g.fillStyle = "rgba(20,10,40,.26)"; g.beginPath(); g.ellipse(x + 5, y + 6, 26, 24, 0, 0, 6.3); g.fill();
    if (perto) { g.globalAlpha = 0.3 + Math.sin(t * 30) * 0.08; g.fillStyle = "#8dff6a"; g.beginPath(); g.ellipse(x, y, 25, 25, 0, 0, 6.3); g.fill(); g.globalAlpha = 0.8; g.strokeStyle = "#dfffd0"; g.lineWidth = 1; g.beginPath(); g.arc(Math.round(x) + 0.5, Math.round(y) + 0.5, 25 - (t * 60) % 22, 0, 6.3); g.stroke(); g.globalAlpha = 1; brilho(nave.d, nave.s, 70, "#58f08a", 0.7); }
    sprG("disco" + Math.floor(t * 6) % 2, x - (v.deitado ? z * 0.7 : 0), y - (v.deitado ? 0 : z * 0.7), up + Math.sin(t * 2.2) * 0.08, 1); brilho(nave.d, nave.s, 46, "#58f08a", 0.25);
  }
  function vMundo() { return c.vivo ? Corrida.vel(c) : 0; }
  function clima(base) {
    if (chuva > 0.02 && q.nivel) { g.fillStyle = "#bfe0ff"; g.globalAlpha = 0.4 * chuva; const n = Math.round(34 * chuva); for (let i = 0; i < n; i++) { const x = (i * 71.3 + Math.floor(t * 22 + i * 0.37) * 37) % v.U, y = (i * 53.7 + Math.floor(t * 22 + i * 0.61) * 91) % v.V; g.fillRect(Math.round(x), Math.round(y), 1, 7); } g.globalAlpha = 0.55 * chuva; for (let i = 0; i < 8; i++) g.fillRect(Math.round(rnd(U0(), v.U - U0())), Math.round(rnd(0, v.V)), 3, 1); g.globalAlpha = 1; }
    if (BAIRROS[c.bairro].id === "neve" && q.nivel) { g.fillStyle = "#ffffff"; g.globalAlpha = 0.9; for (let i = 0; i < 16; i++) { const x = (i * 67.9 + Math.sin(t * 0.9 + i) * 14 + v.U) % v.U, y = ((i * 97.3 + (c.s * 1.15 + t * 20)) % (v.V + 10)) - 5; g.fillRect(Math.round(x), Math.round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2); } g.globalAlpha = 1; }
  }
  function U0() { return v.U / 2 - R.parede; }
  function raios2(base) {   // o relâmpago: linha quebrada que desce do alto até o alvo, em 2 tons, por uma fração de segundo
    for (let i = relampagos.length - 1; i >= 0; i--) {
      const r = relampagos[i]; r.t += ultDt; if (r.t > 0.22) { relampagos.splice(i, 1); continue; } if (r.t > 0.07 && r.t < 0.11) continue;
      const x1 = v.U / 2 + r.d, y1 = base - r.s, so = sorteio(r.sem + Math.floor(r.t * 30)), n = 9, p = [[x1, y1]], ax = v.deitado ? -1 : 0, ay = v.deitado ? 0 : -1, L = 230; for (let k = 1; k <= n; k++) { const j = (so() - 0.5) * 30; p.push([x1 + ax * L * k / n + (ax ? 0 : j), y1 + ay * L * k / n + (ay ? 0 : j)]); }
      [["#7ab8ff", 5, 0.5], ["#ffffff", 2, 1]].forEach(function(e) { g.strokeStyle = e[0]; g.lineWidth = e[1]; g.globalAlpha = e[2]; g.beginPath(); p.forEach(function(k, i) { g[i ? "lineTo" : "moveTo"](Math.round(k[0]), Math.round(k[1])); }); g.moveTo(Math.round(p[4][0]), Math.round(p[4][1])); g.lineTo(Math.round(p[4][0] + 22 * (r.sem % 2 ? 1 : -1)), Math.round(p[4][1] + 16)); g.stroke(); }); g.globalAlpha = 1; brilho(r.d, r.s, 110, "#8fc8ff", 1);
    }
  }
  function raioCai(d, s) { relampagos.push({ d: d, s: s, t: 0, sem: 1 + Math.floor(Math.random() * 9999) }); explode(d, s, 10, ["#ffffff", "#8fc8ff", "#ffe45a"], 130); faiscas(d, s, 12, ["#ffffff", "#8fc8ff"], 260); anel(d, s, 46, "#bfe0ff", 0.32); chamuscos.push({ d: d, s: s }); fumaca(d, s, 3, 16); }
  function jogador(gira) {   // gira: durante a curva o carro aponta o nariz para dentro
    const x = v.U / 2, y = v.yCarro, tr = c.atirando ? Math.round(Math.sin(t * 60) * 0.6) : 0;
    if (brilhoFebre > 0.1) { for (let i = 3; i > 0; i--) { g.globalAlpha = 0.16 * brilhoFebre * (4 - i); spr("j_" + carroId, x + Math.sin(t * 16 + i) * 2, y + i * 11); } g.globalAlpha = 1; brilho(0, c.s, 74, ARCO[Math.floor(t * 9) % 7], 0.7 * brilhoFebre); }
    if (gira) { g.save(); g.translate(x + 2, y + 3); g.rotate(gira); sombra(0, 0, 26, 47, 0.32); g.restore(); } else sombra(x + 2, y + 3, 26, 47, 0.32);
    if (c.turbo > 0) { for (let i = 0; i < 2; i++) { const h = Math.round(16 + rnd(0, 14)); g.fillStyle = "#5ad0ff"; g.fillRect(x - 9 + i * 14, y + 22, 5, h); g.fillStyle = "#ffffff"; g.fillRect(x - 8 + i * 14, y + 22, 3, Math.round(h * 0.6)); } brilho(0, c.s - 34, 60, "#35b8ff", 0.8); for (let i = 1; i < 3; i++) { g.globalAlpha = 0.2; spr("j_" + carroId, x, y + i * 10); } g.globalAlpha = 1; }
    if (c.ativa.escudo) { g.globalAlpha = 0.35 + Math.sin(t * 12) * 0.12; g.fillStyle = "#6fe8ff"; for (let i = -31; i <= 31; i++) { const w = Math.round(22 * Math.sqrt(1 - (i / 32) * (i / 32))); g.fillRect(x - w, y + i, w * 2, 1); } g.globalAlpha = 1; brilho(0, c.s, 60, "#35d0ff", 0.6); }
    if (gira) sprG("j_" + carroId, x, y, gira); else spr("j_" + carroId, x + tr, y);
  }
  function lasers() { const sL = Corrida.posLaser(c, c.lugar); [-1, 1].forEach(function(l) { const a = c.raios[l]; if (a) raio(l, a, sL, 1); }); if (c.ativa.duplo) { const s2 = Corrida.posLaser(c, c.lugar === "frente" ? "tras" : "frente"); [-1, 1].forEach(function(l) { raio(l, Corrida.oQueAcerta(c, l, s2), s2, 0.8); }); } }
  // sem atirar: pontinhos mostram onde o laser vai pegar (verde = ponto, vermelho = perde)
  function mira() {
    const sL = Corrida.posLaser(c, c.lugar), y = Math.round(v.yCarro - (sL - c.s));
    [-1, 1].forEach(function(l) { const a = Corrida.oQueAcerta(c, l, sL), ruim = a.que === "coisa", fim = a.que === "cruz" ? v.U / 2 : a.d; g.fillStyle = ruim ? "#ff3b4e" : "#8dff6a"; g.globalAlpha = 0.75; for (let x = 18; x < fim - 2; x += 6) g.fillRect(Math.round(v.U / 2 + l * x) - 1, y, 2, 1); g.globalAlpha = 1; if (a.que !== "cruz") { const xx = Math.round(v.U / 2 + l * fim); g.fillRect(xx - 1, y - 3, 2, 7); g.fillRect(xx - 3, y, 7, 1); } });
  }
  function particulas() {
    part.forEach(function(p) {
      const x = Math.round(v.U / 2 + p.d), y = Math.round(v.yCarro - (p.s - c.s) - p.z), k = p.t / p.vida; if (x < -10 || x > v.U + 10 || y < -10 || y > v.V + 10) return;
      if (p.spr === "fumaca" || p.spr === "fuligem") { g.globalAlpha = 0.8 * (1 - k); spr(p.spr + Math.min(3, Math.floor(k * 4)), x, y); g.globalAlpha = 1; }
      else if (p.caco) { if (p.z > 1) { g.fillStyle = "rgba(20,10,40,.25)"; g.fillRect(x - 2, Math.round(y + p.z), 5, 2); } if (k > 0.8) g.globalAlpha = (1 - k) * 5; sprG(p.spr, x, y, Math.floor(p.z > 0.5 ? p.t * p.giro : p.giro) * Math.PI / 2); g.globalAlpha = 1; }
      else if (p.spr === "estrela") spr("estrela" + Math.min(3, Math.floor(k * 4)), x, y);
      else if (p.risco) { g.fillStyle = p.cor; const dx = p.vd * p.risco, dy = -(p.vs - 0) * p.risco, deit = Math.abs(dx) > Math.abs(dy), L = Math.min(9, Math.round(deit ? Math.abs(dx) : Math.abs(dy))) + 1, n = Math.min(3, Math.round(Math.abs(deit ? dy : dx)) + 1), l = Math.ceil(L / n);
        for (let i = 0; i < n; i++) { const u = i * l, w = deit ? Math.sign(dx) : Math.sign(dy), z = deit ? Math.sign(dy) : Math.sign(dx); if (deit) g.fillRect(w > 0 ? x - u - l + 1 : x + u, y - z * i, l, 1); else g.fillRect(x - z * i, w > 0 ? y - u - l + 1 : y + u, 1, l); } if (k < 0.5) g.fillRect(x, y, 2, 2); }
      else if (p.spr === "moeda") spr("moeda" + Math.floor(p.t * 14) % 4, x, y);
      else { g.fillStyle = p.cor; const w = k > 0.7 && p.tam > 1 ? p.tam - 1 : p.tam; g.fillRect(x, y, w, w); }
    });
  }
  // bateria atrás do carro: 10 quadradinhos = os 5 segundos que dá para ficar sem atirar
  function bateria() {
    const x = v.U / 2, y = v.yCarro + 35, k = c.estouro > 0 ? 0 : 1 - c.semTiro / R.semTiroMax, n = Math.ceil(k * 10), per = k < 0.45, pisca = per && Math.floor(t * (k < 0.25 ? 12 : 7)) % 2;
    g.fillStyle = pisca ? "#ff3b4e" : "#1a1230"; g.fillRect(x - 22, y, 44, 8); g.fillStyle = "#1a1230"; g.fillRect(x - 21, y + 1, 42, 6);
    for (let i = 0; i < 10; i++) { g.fillStyle = i < n ? (k > 0.6 ? "#58f08a" : k > 0.35 ? "#ffd23f" : "#ff3b4e") : "#3a2f5a"; g.fillRect(x - 20 + i * 4, y + 2, 3, 4); if (i < n) { g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(x - 20 + i * 4, y + 2, 3, 1); } }
  }

  function desenhar(x, corrida, dt, op) {
    c = corrida; if (!c || !v.W) return; enfeite = !!(op && op.enfeite);
    medirQualidade(dt); ultDt = dt; if (dt > 0) atualizar(dt); mundo();
    const zz = 1 + zoom, zc = naTela(0, c.s); if (zoom > 0) { x.save(); x.translate(zc.x, zc.y); x.scale(zz, zz); x.translate(-zc.x, -zc.y); }
    const k = v.esc / (Visor.dpr * Visor.escala); x.imageSmoothingEnabled = v.esc % 1 !== 0 && zoom <= 0; x.drawImage(bx, 0, 0, v.W * k, v.H * k);
    if (q.nivel > 0) {   // luz por cima, em alta resolução
      x.globalCompositeOperation = "lighter"; x.imageSmoothingEnabled = true;
      if (noite > 0.4) { x.globalAlpha = noite * 0.5; [-20, 20].forEach(function(d) { const p = naTela(d * 0.5, c.s + 62), b = brilhoDe("#ffe9a8"); x.drawImage(b, p.x - 70 * k, p.y - 70 * k, 140 * k, 140 * k); }); c.coisas.forEach(function(o) { if (o.hit || !COISAS[o.tipo].auto) return; const fr = (COISAS[o.tipo].anda ? o.vq > 0 : o.lado > 0) ? 1 : -1, p = naTela(o.lado * o.d, o.s + fr * (o.c / 2 + 8)), b = brilhoDe("#ffe9a8"); x.drawImage(b, p.x - 26 * k, p.y - 26 * k, 52 * k, 52 * k); }); }
      luzes.forEach(function(l) { const p = naTela(l[0], l[1]), r = l[2] * k; x.globalAlpha = Math.min(1, l[4]); x.drawImage(brilhoDe(l[3]), p.x - r, p.y - r, r * 2, r * 2); });
      faixas.forEach(function(f) { const a = naTela(f[0] * 13, f[1]), b = naTela(f[0] * f[2], f[1]), r = 17 * k * (1 + pulsoCombo * 0.6); x.globalAlpha = 0.6 * f[4]; const s = brilhoDe(f[3]); if (v.deitado) x.drawImage(s, 30, 0, 4, 64, 0, 0, 0.001, 0.001); if (v.deitado) x.drawImage(s, 0, 30, 64, 4, a.x - r, Math.min(a.y, b.y), r * 2, Math.abs(b.y - a.y)); else x.drawImage(s, 30, 0, 4, 64, Math.min(a.x, b.x), a.y - r, Math.abs(b.x - a.x), r * 2); });
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    }
    if (zoom > 0) x.restore();
    if (brilhoFebre > 0.02 && c.vivo) febreNaTela(x);
    if (!enfeite) alertas(x);
    if (clarao > 0) { x.globalAlpha = Math.min(0.55, clarao * 0.55); x.fillStyle = claraoCor; x.fillRect(0, 0, Visor.largura, Visor.altura); x.globalAlpha = 1; }
    if (!enfeite) { desenharAvisos(x, dt); desenharTextos(x, dt); }
  }
  // febre: moldura arco-íris correndo pela borda da tela e riscos de luz entrando
  function febreNaTela(x) {
    const L = Visor.largura, A = Visor.altura, n = 14, e = 11 + Math.sin(t * 14) * 3; x.save(); x.globalAlpha = brilhoFebre;
    const per = 2 * (L + A), p = per / Math.round(per / 56); let i = 0;
    for (let u = 0; u < per - 1; u += p, i++) { x.fillStyle = ARCO[((i - Math.floor(t * 18)) % 7 + 7) % 7]; if (u < L) x.fillRect(u, 0, Math.min(p + 1, L - u), e); else if (u < L + A) x.fillRect(L - e, u - L, e, p + 1); else if (u < 2 * L + A) x.fillRect(L - (u - L - A) - p, A - e, p + 1, e); else x.fillRect(0, A - (u - 2 * L - A) - p, e, p + 1); }
    x.globalCompositeOperation = "lighter"; x.globalAlpha = 0.16 * brilhoFebre; if (q.nivel > 1) for (let j = 0; j < n; j++) { const an = j / n * 6.283 + Math.sin(j * 7) * 0.2, r0 = Math.max(L, A) * (0.42 + ((t * 1.7 + j * 0.37) % 1) * 0.3), cx = L / 2, cy = A / 2; x.strokeStyle = ARCO[j % 7]; x.lineWidth = 7; x.beginPath(); x.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); x.lineTo(cx + Math.cos(an) * (r0 + 170), cy + Math.sin(an) * (r0 + 170)); x.stroke(); }
    x.restore();
  }
  // bordas vermelhas e contagem quando faltam menos de 2,5 s para o laser estourar
  let borda = null, bordaTam = "";
  function alertas(x) {
    const L = Visor.largura, A = Visor.altura, falta = R.semTiroMax - c.semTiro, k = c.vivo && !c.atirando ? limitar((2.6 - falta) / 2.6, 0, 1) : 0, perda = c.perdidos / R.limitePerdidos, f = Math.max(k, perda > 0.8 ? 0.35 + Math.sin(t * 6) * 0.12 : 0);
    if (f > 0) {
      const tam = Math.round(L) + "x" + Math.round(A); if (bordaTam !== tam) { bordaTam = tam; borda = x.createRadialGradient(L / 2, A / 2, Math.min(L, A) * 0.38, L / 2, A / 2, Math.max(L, A) * 0.62); borda.addColorStop(0, "rgba(255,30,60,0)"); borda.addColorStop(1, "rgba(255,30,60,.75)"); }
      x.globalAlpha = f * (0.75 + Math.sin(t * 18) * 0.25); x.fillStyle = borda; x.fillRect(0, 0, L, A); x.globalAlpha = 1;
    }
    if (k > 0 && !c.estouro) { const n = Math.ceil(falta), fr = falta % 1, p = naTela(0, c.s + 95); x.save(); x.globalAlpha = 0.35 + fr * 0.6; x.translate(p.x, p.y); x.scale(1 + (1 - fr) * 0.5, 1 + (1 - fr) * 0.5); x.font = peso() + "130px " + fonte(); x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 18; x.strokeStyle = "#1a1230"; x.strokeText(n, 0, 0); x.fillStyle = "#ff4d5e"; x.fillText(n, 0, 0); x.restore(); }
  }
  function medirQualidade(dt) {   // aparelho lento: tira brilho e partículas em vez de deixar travando
    if (q.fixo || dt <= 0 || dt > 0.09) return; q.media += (dt * 1000 - q.media) * 0.03; q.espera -= dt;
    if (q.espera < 0 && q.media > 27 && q.nivel > 0) { q.nivel--; q.espera = 4; q.media = 18; }
  }

  // ---------- reações aos avisos do motor ----------
  function acerto(o, imune) {
    const x = o.lado * o.d, m = COISAS[o.tipo], cor = CACOS[m.auto ? "carro" : o.tipo] || ["#ffffff"], febre = c.emFebre > 0, forte = m.auto || o.tipo === "barraca";
    explode(x, o.s, forte ? 14 : 10, cor, 100); cacos(x, o.s, PEDACOS[m.auto ? "carro" : o.tipo] || ["c_metal"], forte ? 7 : o.tipo === "correio" || m.gente ? 4 : 5, forte ? 120 : 90);
    faiscas(x, o.s, forte ? 18 : 11, febre ? ARCO : ["#ffffff", "#ffe45a", "#ff9d2e", laserCor[0]], forte ? 330 : 240); anel(x, o.s, forte ? 58 : 36, febre ? um(ARCO) : "#ffffff", forte ? 0.4 : 0.3); brilho(x, o.s, 90, "#ffb52b", 1);
    if (forte) { anima("exp", 8, x, o.s, 0.62); if (!m.anda) chamuscos.push({ d: x, s: o.s }); for (let i = 0; i < 3; i++) solta(x + rnd(-8, 8), o.s + rnd(-8, 8), rnd(-26, 26), rnd(-26, 26), rnd(0.8, 1.5), "", 1, { spr: "fuligem", vz: 26, atrito: 1.2 }); }
    else { fumaca(x, o.s, 3, 22); chamuscos.push({ d: x, s: o.s }); }
    if (febre) { moedas(x, o.s, 7); zoom = Math.max(zoom, 0.018); tremor = Math.max(tremor, 4); }
    else if (!imune) { tremor = Math.max(tremor, forte ? 9 : 6); zoom = Math.max(zoom, forte ? 0.045 : 0.028); clarao = Math.max(clarao, 0.35); claraoCor = "#ff2a4a"; }
  }
  function limpar() { part.length = textos.length = marcas.length = faixas2.length = anims.length = aneis.length = chamuscos.length = 0; zoom = brilhoFebre = apagou = chuva = 0; nave = null; relampagos.length = 0; placaTx = ""; tremor = clarao = 0; const a = AMB.bairro; luzAmb = [a[0], a[1], a[2]]; noite = 0; }
  return { carregar: carregar, medir: medir, desenhar: desenhar, letreiro: letreiro, acerto: acerto, curvar: curvar, raioCai: raioCai, explode: explode, moedas: moedas, fumaca: fumaca, faiscas: faiscas, anel: anel, anima: anima, cacos: cacos, ARCO: ARCO, zoom: function(n) { zoom = Math.max(zoom, n); }, limpar: limpar, naTela: naTela, faixa: faixa, placa: placa, semAvisos: function() { faixas2.length = textos.length = 0; placaTx = ""; },
    tremer: function(n) { tremor = Math.max(tremor, n); }, piscar: function(cor, n) { claraoCor = cor; clarao = Math.max(clarao, n || 0.6); }, pulso: function() { pulsoCombo = 1; },
    carro: function(id) { carroId = id; laserCor = CARRO[id].laser; }, folha: function(nome) { const a = ATLAS[nome]; return a ? { img: folhas[a[0]], x: a[1], y: a[2], w: a[3], h: a[4] } : null; },
    get laser() { return laserCor; }, get visao() { return v; }, qualidade: q, get textos() { return textos; }, get particulas() { return part; } };
})();
