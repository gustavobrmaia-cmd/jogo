"use strict";

// =========================
// CENA: desenha a batalha em PIXEL ART com os desenhos do atlas (img/atlas0.png, gerado por ferramentas/arte).
// - 1 unidade do mundo = 1 pixel de arte. A vista tem C.vw x C.vh pixels de arte e é desenhada num canvas à parte,
//   N vezes maior (N inteiro: os pixels ficam certinhos), e depois esticada para a área da tela (C.area).
// - 2.5D: quem está na rua tem uma profundidade "p" (-13 = fundo .. 13 = perto); desenha do fundo para a frente.
// - Em cima: céu e cidade em camadas (rolam mais devagar). Embaixo, em corte: a mina velha e, debaixo da base,
//   o BUNKER (img/cena/bunker.png: salas e os 4 galpões de fábrica). Na calçada do fundo: QG, torres, tendas (BASE).
// - Efeitos (tiros, explosões, gosma, falas) vêm dos eventos do motor (Batalha.B.eventos).
// Mundo: x 0..MUNDO.comprimento; y 0 = chão (negativo = para cima). Alturas de voo são achatadas por AY.
// =========================
const Cena = (function() {
  const A = ATLAS.cena, Q = ATLAS.q, AY = 0.45, CHAO_H = A.rua + A.sub;
  const IMG = { folhas: [], perto: [] };
  const C = { x: 700, alvoX: 700, vw: 640, vh: 360, esc: 2, n: 2, rx: 0, ry: 0, topo: 176, tremor: 0, livre: 0, area: null, auto: true };
  // de onde sai o tiro, a partir do pé do desenho: [para a frente, para cima]
  const BOCA = { fuzileiros: [54, 57], metralhadora: [60, 57], atiradores: [69, 56], lancachamas: [56, 57], bazuca: [57, 64], medicos: [50, 57], granadeiros: [51, 56],
    jipe: [35, 66], tanque: [183, 76], misseis: [17, 100], blindado: [80, 77], torreta: [78, 37] };
  const fx = [], falas = [], textos = [], luzes = [], pocas = [];
  // construções da base, na calçada do fundo (x do mundo). Os muros ficam em 640, 1010 e 1380.
  const BASE = [["b_tenda", 150], ["b_caixas", 232], ["b_holofote", 300], ["b_qg", 440], ["b_torre", 582],
    ["b_antena", 712], ["b_holofote", 752], ["b_tenda", 818], ["b_caixas", 884], ["b_torre", 944],
    ["b_gerador", 1082], ["b_holofote", 1124], ["b_tenda", 1190], ["b_caixas", 1250], ["b_torre", 1312]];
  let faixaOnda = null;
  let tela = null, g = null, tempo = 0, pronto = false;

  // ---------- imagens ----------
  function carregar(progresso, raiz) {
    raiz = raiz || "";
    const lista = ATLAS.folhas.map(function(u, i) { return [u, function(im) { IMG.folhas[i] = im; }]; });
    ["ceu", "longe", "meio", "chao", "bunker"].forEach(function(n) { lista.push(["img/cena/" + n + ".png", function(im) { IMG[n] = im; }]); });
    for (let i = 0; i < 3; i++) lista.push(["img/cena/perto" + i + ".png", (function(k) { return function(im) { IMG.perto[k] = im; }; })(i)]);
    let feitos = 0;
    return Promise.all(lista.map(function(it) {
      return new Promise(function(ok) {
        const im = new Image();
        im.onload = function() { it[1](im); feitos++; if (progresso) progresso(feitos / lista.length); ok(); };
        im.onerror = function() { feitos++; ok(); };
        im.src = raiz + it[0];
      });
    })).then(function() { pronto = !!(IMG.folhas[0] && IMG.chao); });
  }

  // ---------- medidas e câmera ----------
  function layout() {
    const r = C.area || { x: 0, y: 0, w: Visor.largura, h: Visor.altura };
    // de perto: os bonecos grandes e a base enchendo a tela (em 1280x720 cada pixel de arte vira ~1,8 da tela)
    if (Visor.empe) { C.vw = 360; C.esc = r.w / C.vw; C.vh = Math.round(limitar(r.h / C.esc, 300, 800)); }
    else { C.vh = 310; C.esc = r.h / C.vh; C.vw = Math.ceil(r.w / C.esc); if (C.vw > 780) { C.vw = 780; C.esc = r.w / C.vw; C.vh = Math.ceil(r.h / C.esc); } }
    C.rx = r.x; C.ry = r.y; C.topo = C.vh - CHAO_H;
    C.n = limitar(Math.ceil(C.esc * Visor.escala * Visor.dpr - 0.05), 1, 4);
    const w = C.vw * C.n, h = C.vh * C.n;
    if (!tela) { tela = document.createElement("canvas"); g = tela.getContext("2d"); }
    if (tela.width !== w || tela.height !== h) { tela.width = w; tela.height = h; }
  }
  function limitarX() { const max = Math.max(-40, MUNDO.comprimento + 120 - C.vw); C.alvoX = limitar(C.alvoX, -40, max); C.x = limitar(C.x, -40, max); }
  function telaX(x) { return C.rx + (x - C.x) * C.esc; }
  function telaY(y) { return C.ry + y * C.esc; }                 // y em pixels de arte (da vista)
  function mundoX(sx) { return (sx - C.rx) / C.esc + C.x; }
  function arteY(sy) { return (sy - C.ry) / C.esc; }
  function faixaY(p) { return C.topo + A.rua * 0.58 + p * A.rua * 0.026; }           // pé de quem está na rua, pela profundidade
  function pisoSub() { return C.topo + A.piso; }                  // pé de quem está na galeria
  function ceuY(y) { return C.topo + A.rua * 0.58 + y * AY; }               // altura de voo -> pixel
  function olhar(x, rapido) { layout(); C.alvoX = x - C.vw * 0.5; limitarX(); if (rapido) C.x = C.alvoX; C.livre = 0; }
  function rolar(dx) { C.alvoX += dx / C.esc; C.x = C.alvoX; limitarX(); C.livre = 4; }

  // ---------- desenho de um quadro do atlas ----------
  function R(v) { return Math.round(v * C.n) / C.n; }
  function spr(nome, x, y, vira, alfa) {
    const f = Q[nome]; if (!f) return;
    const im = IMG.folhas[f[0]]; x = R(x); y = R(y);
    if (alfa !== undefined && alfa < 1) g.globalAlpha = Math.max(0, alfa);
    if (vira) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(im, f[1], f[2], f[3], f[4], -f[5], -f[6], f[3], f[4]); g.restore(); }
    else g.drawImage(im, f[1], f[2], f[3], f[4], x - f[5], y - f[6], f[3], f[4]);
    g.globalAlpha = 1;
  }
  // girado/esticado em volta de um ponto do desenho (cx, cy em fração: 0.5, 0.5 = meio)
  function sprGira(nome, x, y, ang, esc, alfa, vira, cx, cy) {
    const f = Q[nome]; if (!f) return;
    g.save(); g.translate(R(x), R(y)); g.rotate(ang || 0); g.scale((vira ? -1 : 1) * (esc || 1), esc || 1);
    if (alfa !== undefined) g.globalAlpha = Math.max(0, alfa);
    g.drawImage(IMG.folhas[f[0]], f[1], f[2], f[3], f[4], -f[3] * (cx === undefined ? 0.5 : cx), -f[4] * (cy === undefined ? 0.5 : cy), f[3], f[4]);
    g.restore(); g.globalAlpha = 1;
  }
  function clarear(nome, x, y, vira, forca) { g.globalCompositeOperation = "lighter"; spr(nome, x, y, vira, forca); g.globalCompositeOperation = "source-over"; }
  function sombra(x, y, rx) { g.fillStyle = "rgba(14,9,30,0.38)"; g.beginPath(); g.ellipse(R(x), R(y), rx, Math.max(2, rx * 0.2), 0, 0, 6.3); g.fill(); }
  function px(x, y, w, h, cor) { g.fillStyle = cor; g.fillRect(R(x), R(y), w, h); }
  function barra(x, y, w, k, cor) { px(x - w / 2 - 1, y - 1, w + 2, 4, "#150e2a"); px(x - w / 2, y, w, 2, "#3a2c52"); px(x - w / 2, y, Math.max(0, Math.round(w * limitar(k, 0, 1))), 2, cor); }
  function luz(x, y, r, cor, f) { luzes.push({ x: x, y: y, r: r, cor: cor, f: f === undefined ? 1 : f }); }

  // ---------- fundo ----------
  function ladrilha(im, desloc, y) {
    if (!im) return; const w = im.width; let x = -(((desloc % w) + w) % w);
    for (; x < C.vw; x += w) g.drawImage(im, R(x), y);
  }
  function fundo() {
    const T = C.topo;
    const hc = IMG.ceu ? IMG.ceu.height : A.ceu;
    g.fillStyle = "#0e0830"; g.fillRect(0, 0, C.vw, Math.max(0, T - hc + 4));
    if (IMG.ceu) { const sx = Math.max(0, Math.min(IMG.ceu.width - C.vw, (IMG.ceu.width - C.vw) / 2 + C.x * 0.02)); g.drawImage(IMG.ceu, R(-sx), T - hc + 2); }
    ladrilha(IMG.longe, C.x * 0.15, T - (IMG.longe ? IMG.longe.height : 0));
    ladrilha(IMG.meio, C.x * 0.4, T - (IMG.meio ? IMG.meio.height : 0));
    for (let k = -1; k <= 3; k++) { const im = IMG.perto[(k + 3) % 3]; if (!im) continue; const x = k * 1000 - C.x; if (x < C.vw && x + 1000 > 0) g.drawImage(im, R(x), T - im.height); }
    ladrilha(IMG.chao, C.x, T);
    if (IMG.bunker) { const bx = A.bunker - C.x; if (bx < C.vw && bx + IMG.bunker.width > 0) g.drawImage(IMG.bunker, R(bx), T + A.rua); }
  }
  // ---------- a base: construções na calçada do fundo, luzes piscando e os holofotes das torres ----------
  function base(B) {
    const y = C.topo + 7, pisca = Math.floor(tempo * 1.6) % 2 === 0;
    BASE.forEach(function(b) {
      const x = b[1] - C.x; if (x < -130 || x > C.vw + 130) return;
      spr(b[0], x, y);
      if (b[0] === "b_holofote") { luz(x, y - 78, 30, "255,240,170", 0.6); luz(x, y + 26, 70, "255,240,170", 0.16); }
      else if (b[0] === "b_antena") { if (pisca) luz(x, y - 104, 9, "255,80,60", 0.9); }
      else if (b[0] === "b_qg") { if (pisca) luz(x + 33, y - 105, 9, "255,80,60", 0.9); luz(x, y - 72, 60, "120,230,255", 0.22); luz(x + 71, y - 73, 16, "255,240,170", 0.5); }
      else if (b[0] === "b_gerador") { if (!pisca) luz(x + 3, y - 18, 6, "93,255,176", 0.8); }
      else if (b[0] === "b_tenda") luz(x, y - 10, 22, "255,210,122", 0.3);
    });
  }
  function feixes(B) {   // holofote das torres varrendo o campo dos zumbis (só as torres atrás do muro da frente)
    const frente = Batalha.muroFrente().x, y0 = C.topo + 7 - 87;
    g.globalCompositeOperation = "lighter";
    BASE.forEach(function(b, i) {
      if (b[0] !== "b_torre" || b[1] > frente) return;
      const x = b[1] + 21 - C.x; if (x < -400 || x > C.vw + 60) return;
      const ang = 0.36 + Math.sin(tempo * 0.7 + i) * 0.13, L = 380, a1 = ang - 0.075, a2 = ang + 0.075;
      const gr = g.createLinearGradient(x, y0, x + Math.cos(ang) * L, y0 + Math.sin(ang) * L); gr.addColorStop(0, "rgba(255,244,190,0.34)"); gr.addColorStop(1, "rgba(255,244,190,0)");
      g.fillStyle = gr; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + Math.cos(a1) * L, y0 + Math.sin(a1) * L); g.lineTo(x + Math.cos(a2) * L, y0 + Math.sin(a2) * L); g.closePath(); g.fill();
      luz(x, y0, 18, "255,244,190", 0.8);
    });
    g.globalCompositeOperation = "source-over";
  }
  // ---------- morteiro do comandante: fica logo atrás do muro da frente; quem atira é o jogador ----------
  function morteiro(B, lista) {
    const wx = Batalha.muroFrente().x - Batalha.MORT_X, x = wx - C.x; if (x < -80 || x > C.vw + 80) return;
    const y = faixaY(-3), mt = B.morteiro, d = MUNDO.morteiro, tiro = mt.cd > d.recarga - 0.12;
    lista.push({ y: y, f: function() {
      sombra(x, y + 1, 30);
      spr("b_morteiro_" + (tiro ? 1 : 0), x, y + 2 + (tiro ? 1 : 0));
      if (tiro) luz(x + 16, y - 46, 34, "255,200,120", 0.9);
      if (B.estado === "batalha") barra(x - 4, y + 6, 30, 1 - Math.max(0, mt.cd) / d.recarga, mt.cd > 0 ? "#ffd23f" : "#5dffb0");
    } });
  }

  // ---------- muros ----------
  function muros(B, lista) {
    B.muros.forEach(function(m) {
      const x = m.x - C.x; if (x < -80 || x > C.vw + 80) return;
      const y = C.topo + A.rua - 5, k = m.vida / m.max, tp = m.i + 1;
      lista.push({ y: y + 40, f: function() {
        if (!m.vivo) { spr("entulho" + tp, x, y - 2); return; }
        const tre = m.golpe > 0 ? (Math.random() < 0.5 ? 1 : -1) : 0;
        spr("muro" + tp + "_" + (k > 0.66 ? 0 : k > 0.33 ? 1 : 2), x + tre, y);
        if (k > 1.001) spr("d_reforco", x + tre, y, false, 0.92);
        if (m.golpe > 0) clarear("muro" + tp + "_0", x + tre, y, false, 0.35);
        if (m === Batalha.muroFrente() || k < 1) barra(x + 2, y - 122, 44, k, k > 0.5 ? "#5dffb0" : k > 0.25 ? "#ffd23f" : "#ff4f6a");
      } });
    });
  }

  // ---------- subsolo: fábricas e escavadores ----------
  function fabricas(B) {
    const y = pisoSub();
    B.fabricas.forEach(function(f) {
      const x = f.x - C.x; if (x < -90 || x > C.vw + 90) return;
      if (f.viva) {
        f.caiu = false;
        const tre = f.anima > 0 ? (Math.random() < 0.5 ? 1 : -1) : 0, q = B.estado === "batalha" ? Math.floor(tempo * 7 + f.i * 3) % 8 : 0;
        spr("fab_" + q, x + tre, y);
        if (q === 4) { luz(x - 5, y - 26, 46, "255,200,90", 0.9); if (x > -20 && x < C.vw + 20 && Math.random() < 0.5) faiscas(f.x - 5, y - 26, 3, true); }
        else if (q === 5) luz(x - 5, y - 26, 30, "255,200,90", 0.5);
        luz(x + 62, y - 20, 22, "255,210,90", 0.3);
        if (f.anima > 0) { clarear("fab_0", x + tre, y, false, 0.3); if (Math.random() < 0.3) faiscas(f.x + aleatorio(-40, 40), y - 20 - Math.random() * 40, 2, true); }
        if (f.vida < f.max) barra(x, y + 5, 60, f.vida / f.max, "#ffd23f");
      } else if (f.caiu) spr("fab_q", x, y);
      else {   // galpão vazio: cavaletes e a planta da prensa; brilha quando dá para pagar
        const custo = Batalha.custoFabrica(), da = custo !== null && B.recursos >= custo && (B.estado === "batalha" || B.estado === "preparando");
        spr("fab_vaga", x, y, false, da ? 1 : 0.6);
        if (da) { luz(x, y - 38, 40, "79,216,255", 0.25 + Math.sin(tempo * 5) * 0.12); const sy = y - 76 - Math.abs(Math.sin(tempo * 5)) * 5; px(x - 2, sy - 7, 4, 14, "#ffe066"); px(x - 7, sy - 2, 14, 4, "#ffe066"); }
      }
    });
  }

  // ---------- esquadrões ----------
  function membro(e, m, lista) {
    const id = e.id, a = e.carta.arma, x = e.x + m.dx - C.x; if (x < -220 || x > C.vw + 120) return;
    const y = faixaY(m.p);
    lista.push({ y: y, f: function() {
      const morrendo = !m.vivo, alfa = morrendo ? Math.max(0, (m.morto === undefined ? 0.8 : m.morto) / 0.8) : 1, vira = e.virado < 0;
      if (a.tipo === "mina") { if (!morrendo) { spr("d_minas", x, y + 2); if (Math.floor(tempo * 3 + m.k) % 2) luz(x, y - 5, 7, "255,80,80", 0.7); } return; }
      if (a.tipo === "arame") { sombra(x + 40, y + 1, 50); spr("d_arame", x + 40, y + 2, false, alfa); if (m.vivo && m.vida < m.max) barra(x + 40, y - 46, 30, m.vida / m.max, "#c8c6e0"); return; }
      if (e.tipo === "veiculo") {
        const atira = m.recuo > 0.55, nome = "v_" + id + "_" + (atira ? 1 : 0), treme = e.andando ? Math.round(Math.sin(tempo * 22)) : 0;
        sombra(x, y + 1, id === "tanque" ? 120 : 70);
        spr(nome, x - (atira ? 2 : 0), y + treme + (morrendo ? (1 - alfa) * 6 : 0), vira, alfa);
        if (m.dor > 0) clarear(nome, x, y + treme, vira, 0.4);
        if (atira && BOCA[id]) luz(x + BOCA[id][0], y - BOCA[id][1], id === "tanque" ? 70 : 34, "255,190,100", 0.8);
        if (morrendo && Math.random() < 0.4) fumaca(e.x + m.dx + aleatorio(-30, 30), y - 30);
        if (m.vivo && m.vida < m.max) barra(x, y - (id === "tanque" ? 132 : 104), 34, m.vida / m.max, "#5dffb0");
        return;
      }
      if (id === "torreta") {
        const atira = m.mira > 0.3 && m.quente <= 0, nome = "d_torreta_" + (atira ? 1 : 0);
        spr(nome, x, y + 2, false, alfa);
        if (atira) luz(x + 78, y - 37, 26, "255,190,100", 0.8);
        if (m.calor > 0.25) luz(x + 66, y - 36, 14, "255,60,40", Math.min(1, m.calor) * 0.9);
        if (m.quente > 0 && Math.random() < 0.3) fumaca(e.x + m.dx + 66, y - 40);
        if (m.vivo && m.vida < m.max) barra(x + 10, y - 62, 30, m.vida / m.max, "#5dffb0");
        return;
      }
      // soldado
      let nome = "s_" + id + "_m", dy = 0;
      if (morrendo) { sprGira("s_" + id + "_m", x - 6, y - 4 + (1 - alfa) * 4, -(1 - alfa) * 1.5, 1, alfa, vira, 0.4, 0.95); return; }
      if (e.andando) nome = "s_" + id + "_a" + (Math.floor(tempo * 10 + m.k * 2) % 6);
      else if (m.recarga > 0) nome = "s_" + id + "_r";
      else if (m.atirando ? Math.floor(tempo * 14) % 3 !== 0 : (m.mira > 0.31 || m.recuo > 0.6)) nome = "s_" + id + "_t";
      if (m.abaixa > 0) dy = 3;
      else if (!e.andando && nome.slice(-2) === "_m") dy = Math.floor(tempo * 1.7 + m.k * 0.6 + e.uid * 0.37) % 2;   // respiração: parado não é estátua
      if (m.comemora > 0) dy = -Math.abs(Math.sin(tempo * 9 + m.k * 1.3)) * 7;
      sombra(x - 2, y + 1, 14);
      spr(nome, x - (m.recuo > 0 ? Math.round(m.recuo * 2) : 0), y + dy, vira, 1);
      if (m.dor > 0) clarear(nome, x, y + dy, vira, 0.5);
      const b = BOCA[id];
      if (nome.slice(-2) === "_t" && b) luz(x + b[0], y - b[1], id === "lancachamas" ? 40 : 24, id === "medicos" ? "90,255,170" : "255,190,100", 0.7);
      if (a.calor && m.calor > 0.25) luz(x + b[0] - 10, y - b[1], 12, "255,60,40", Math.min(1, m.calor) * 0.9);
      if (m.quente > 0 && Math.random() < 0.25) fumaca(e.x + m.dx + b[0] - 8, y - b[1] - 2);
      if (m.vida < m.max) barra(x - 2, y - 100, 16, m.vida / m.max, "#5dffb0");
    } });
  }

  // ---------- zumbis ----------
  function quadroZumbi(z, t0) {
    const grande = z.d.comp === "chefe" || z.d.comp === "gigante", n = grande ? 4 : 6;
    if (z.batendo) return z.id + "_b" + (Math.floor((t0 + z.uid) * (grande ? 2.4 : 4)) % 2);
    return z.id + "_a" + (Math.floor(z.anima * (grande ? 2.2 : 3)) % n);
  }
  function zumbi(z, lista) {
    const x = z.x - C.x, larg = 60 + z.d.tam * 90; if (x < -larg || x > C.vw + larg) return;
    const base = z.sub ? pisoSub() : faixaY(z.p), y = base + (z.sub ? 0 : z.y * AY);
    lista.push({ y: z.sub ? -1000 + z.uid * 0.001 : base, f: function() {
      const nome = quadroZumbi(z, tempo), f = Q[nome]; if (!f) return;
      const vira = z.dir > 0;
      if (z.voando) { sombra(x, base + 1, 10 * z.d.tam); sprGira(nome, x, y - f[4] * 0.5, z.giro, 1, 1, vira); return; }
      sombra(x + 2, base + 1, 8 + z.d.tam * 9);
      if (z.buff > 0) luz(x, y - f[4] * 0.5, f[4] * 0.6, "255,60,90", 0.35);
      spr(nome, x, y, vira);
      if (z.pisca > 0) clarear(nome, x, y, vira, 0.6);
      if (z.queima > 0) { if (Math.random() < 0.5) fogo(z.x + aleatorio(-8, 8) * z.d.tam, y - Math.random() * f[4] * 0.8); luz(x, y - f[4] * 0.5, f[4] * 0.5, "255,150,60", 0.4); }
      if (z.chefe) barra(x, y - f[4] - 8, 70, z.vida / z.max, "#ff4fa3");
      else if (z.d.tam >= 1.3 && z.vida < z.max) barra(x, y - f[4] - 5, 24, z.vida / z.max, "#ff6a5a");
    } });
  }

  // ---------- coisas voando ----------
  function voos(B) {
    B.voos.forEach(function(v) {
      if (v.t < 0) return;
      const p = Batalha.posVoo(v), x = p.x - C.x, y = ceuY(p.y);
      if (x < -80 || x > C.vw + 80) return;
      const dx = v.para.x - v.de.x, dy = (v.para.y - v.de.y - v.arco * 4 * (1 - 2 * p.k)) * AY, ang = Math.atan2(dy, dx);
      if (v.tipo === "cuspe") { sprGira("cuspe", x, y, ang, 1); luz(x, y, 10, "140,255,180", 0.5); }
      else if (v.tipo === "granada") sprGira("granada", x, y, tempo * 12, 1);
      else if (v.tipo === "morteiro") { sprGira("obus", x, y, ang - Math.PI / 2, 1); luz(x, y, 12, "255,200,120", 0.6); if (Math.random() < 0.6) fumaca(p.x - Math.cos(ang) * 10, y - Math.sin(ang) * 10, true); }
      else if (v.tipo === "canhao") { px(x - 6, y - 1, 8, 3, "#fff3c0"); px(x - 14, y, 8, 1, "#ffad2b"); luz(x, y, 14, "255,200,120", 0.7); }
      else if (v.tipo === "missil") { sprGira("missil", x, y, ang, 1); luz(x - Math.cos(ang) * 40, y - Math.sin(ang) * 40, 22, "255,170,80", 0.8); if (Math.random() < 0.7) fumaca(p.x - Math.cos(ang) * 44, y - Math.sin(ang) * 44); }
      else if (v.tipo === "obus" || v.tipo === "bomba") { sprGira(v.tipo, x, y, ang - Math.PI / 2, 1); if (v.tipo === "obus") luz(x, y, 12, "255,190,100", 0.6); }
      else { sprGira("foguete", x, y, ang, 1); luz(x - Math.cos(ang) * 14, y - Math.sin(ang) * 14, 12, "255,170,80", 0.8); if (Math.random() < 0.5) fumaca(p.x - Math.cos(ang) * 16, y - Math.sin(ang) * 16, true); }
    });
    B.aereos.forEach(function(a) {
      const x = a.x - C.x; if (x < -200 || x > C.vw + 200) return;
      if (a.tipo === "heli") { const y = Math.max(74, ceuY(a.y)) + Math.sin(tempo * 3) * 3; spr("heli_" + (Math.floor(tempo * 24) % 2), x, y, a.vx < -60); }
      else spr("bombardeiro", x, Math.max(52, ceuY(a.y)));
    });
  }

  // ---------- efeitos ----------
  const CORES_FOGO = ["#fffbe0", "#ffe45c", "#ffad2b", "#f26a1b"], CORES_GOSMA = ["#8dffb4", "#3f8a5a", "#d8ffe0"], CORES_PO = ["#6a5a78", "#a898b0", "#4a3a6a"];
  function grao(x, y, vx, vy, cor, vida, tam, grav, brilha) { if (fx.length < 420) fx.push({ k: "p", x: x, y: y, vx: vx, vy: vy, cor: cor, t: 0, vida: vida, tam: tam || 1, grav: grav === undefined ? 300 : grav, brilha: brilha }); }
  function quadros(pre, n, x, y, dur, esc) { fx.push({ k: "q", pre: pre, n: n, x: x, y: y, t: 0, vida: dur, esc: esc || 1 }); }
  function fumaca(x, y, pequena) { quadros("fum_", 4, x, y, pequena ? 0.4 : 0.7, pequena ? 0.5 : 1); }
  function fogo(x, y) { grao(x, y, aleatorio(-10, 10), -aleatorio(20, 50), CORES_FOGO[Math.floor(Math.random() * 4)], 0.35, 2, -40, true); }
  function faiscas(x, y, n, amarela) { for (let k = 0; k < n; k++) grao(x, y, aleatorio(-70, 70), -aleatorio(20, 110), amarela ? CORES_FOGO[k % 3] : "#c8f4ff", aleatorio(0.2, 0.5), 1, 320, true); }
  function poeira(x, y, n) { for (let k = 0; k < n; k++) grao(x + aleatorio(-8, 8), y, aleatorio(-30, 30), -aleatorio(8, 40), CORES_PO[k % 3], aleatorio(0.3, 0.7), 2, 60); }
  function gosma(x, y, n) { for (let k = 0; k < n; k++) grao(x, y, aleatorio(-70, 70), -aleatorio(30, 130), CORES_GOSMA[k % 3], aleatorio(0.3, 0.7), k % 2 + 1, 380, k % 3 === 0); }
  function pedacos(x, y, n, cores) { for (let k = 0; k < n; k++) grao(x + aleatorio(-12, 12), y - Math.random() * 70, aleatorio(-90, 90), -aleatorio(40, 160), cores[k % cores.length], aleatorio(0.6, 1.1), 2 + (k % 2), 420); }
  // bala visível: sai da boca da arma, voa até o alvo e estoura em gosma (o dano já foi contado pelo motor; isto é só o que se vê)
  function bala(x, y, x2, y2, tipo) {
    const d = Math.hypot(x2 - x, y2 - y) || 1, vel = tipo === 2 ? 2100 : 1500;
    fx.push({ k: "bala", x: x, y: y, x0: x, y0: y, vx: (x2 - x) / d * vel, vy: (y2 - y) / d * vel, t: 0, vida: Math.max(0.04, d / vel), tipo: tipo });
  }
  function impacto(x, y, forte) {
    for (let k = 0; k < (forte ? 7 : 4); k++) grao(x, y, aleatorio(-40, 90), -aleatorio(10, 120), CORES_GOSMA[k % 3], aleatorio(0.25, 0.5), k % 2 + 1, 520);
    grao(x, y, 0, 0, "#ffffff", 0.06, forte ? 5 : 3, 0, true); luz(x - C.x, y, forte ? 22 : 13, "190,255,200", 0.7);
    if (forte) quadros("gos_", 4, x, y, 0.3, 0.7);
  }
  function texto(wx, ay, txt, cor, tam, vida) { textos.push({ x: wx, y: ay, txt: txt, cor: cor || "#ffe066", tam: tam || 30, t: 0, vida: vida || 1.2 }); }

  function efeitos(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const e = fx[i]; e.t += dt; if (e.t >= e.vida) { fx.splice(i, 1); continue; }
      const k = e.t / e.vida, x = e.x - C.x;
      if (e.k === "bala") {
        e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.t + dt >= e.vida) { impacto(e.x, e.y, e.tipo === 2); }
        const L = e.tipo === 2 ? 26 : 16, n = Math.hypot(e.vx, e.vy), ux = e.vx / n, uy = e.vy / n, bx = e.x - C.x;
        const comp = Math.min(L, Math.hypot(e.x - e.x0, e.y - e.y0));
        g.globalCompositeOperation = "lighter"; g.lineCap = "butt";
        g.strokeStyle = "rgba(255,150,40,0.45)"; g.lineWidth = e.tipo === 2 ? 3 : 2; g.beginPath(); g.moveTo(R(bx - ux * comp * 1.9), R(e.y - uy * comp * 1.9)); g.lineTo(R(bx), R(e.y)); g.stroke();
        g.globalCompositeOperation = "source-over";
        g.strokeStyle = e.tipo === 2 ? "#ffffff" : "#ffe45c"; g.lineWidth = e.tipo === 2 ? 2 : 1; g.beginPath(); g.moveTo(R(bx - ux * comp), R(e.y - uy * comp)); g.lineTo(R(bx), R(e.y)); g.stroke();
        px(bx - 1, e.y - 1, e.tipo === 2 ? 3 : 2, 2, "#ffffff");
        luz(bx, e.y, e.tipo === 2 ? 16 : 9, "255,210,120", 0.6);
      } else if (e.k === "p") {
        e.vy += e.grav * dt; e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.brilha) g.globalCompositeOperation = "lighter";
        g.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; px(x, e.y, e.tam, e.tam, e.cor); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      } else if (e.k === "q") {
        const nome = e.pre + Math.min(e.n - 1, Math.floor(k * e.n));
        if (e.esc === 1) { const f = Q[nome]; if (f) g.drawImage(IMG.folhas[f[0]], f[1], f[2], f[3], f[4], R(x - f[3] / 2), R(e.y - f[4] / 2), f[3], f[4]); }
        else sprGira(nome, x, e.y, 0, e.esc);
        if (e.pre === "exp_") luz(x, e.y, 60 * e.esc * (1 - k * 0.6), "255,170,80", (1 - k) * 0.9);
      } else if (e.k === "rastro") {
        g.globalCompositeOperation = "lighter"; g.globalAlpha = 1 - k;
        g.strokeStyle = e.cor; g.lineWidth = e.forte ? 2 : 1; g.beginPath(); g.moveTo(R(x), R(e.y)); g.lineTo(R(e.x2 - C.x), R(e.y2)); g.stroke();
        g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      } else if (e.k === "anel") {
        g.globalCompositeOperation = "lighter"; g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = e.cor; g.lineWidth = 2;
        g.beginPath(); g.ellipse(R(x), R(e.y), e.r * k, e.r * k * 0.45, 0, 0, 6.3); g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      } else if (e.k === "alvo") {   // onde a granada do morteiro vai cair
        const r = e.r * (1 - k * 0.55); g.globalAlpha = 0.5 + k * 0.5; g.strokeStyle = "#ffe066"; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.lineDashOffset = -tempo * 30;
        g.beginPath(); g.ellipse(R(x), R(e.y), r, r * 0.3, 0, 0, 6.3); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        px(x - 1, e.y - 3, 2, 6, "#ffe066"); px(x - 5, e.y - 1, 10, 2, "#ffe066");
      } else if (e.k === "corpo") {   // zumbi caindo para trás e sumindo
        const f = Q[e.nome]; if (f) sprGira(e.nome, x + k * 6, e.y - f[4] * 0.5 * (1 - k * 0.7), Math.min(1.5, k * 2.6), 1, k > 0.6 ? (1 - k) / 0.4 : 1, false);
      } else if (e.k === "voa") {
        e.vy += 1100 * dt; e.x += e.vx * dt; e.yy += e.vy * dt;
        const f = Q[e.nome]; if (f) sprGira(e.nome, x, e.y + e.yy * AY - f[4] * 0.5, e.t * 10, 1, k > 0.8 ? (1 - k) / 0.2 : 1, false);
      } else if (e.k === "caixa") {
        const yy = Math.min(e.y, e.y - 260 + e.t * 170), noChao = yy >= e.y;
        spr(noChao ? "caixa" : "caixa_p", x, yy, false, k > 0.85 ? (1 - k) / 0.15 : 1);
      }
    }
  }
  function desenharPocas(dt) {
    for (let i = pocas.length - 1; i >= 0; i--) { const p = pocas[i]; p.t += dt; if (p.t > 7) { pocas.splice(i, 1); continue; } spr("poca", p.x - C.x, p.y, false, p.t > 5 ? (7 - p.t) / 2 * 0.8 : 0.8); }
  }
  function desenharLuzes() {
    g.globalCompositeOperation = "lighter";
    luzes.forEach(function(l) {
      const gr = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      gr.addColorStop(0, "rgba(" + l.cor + "," + (0.55 * l.f).toFixed(3) + ")"); gr.addColorStop(0.4, "rgba(" + l.cor + "," + (0.2 * l.f).toFixed(3) + ")"); gr.addColorStop(1, "rgba(" + l.cor + ",0)");
      g.fillStyle = gr; g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    });
    g.globalCompositeOperation = "source-over"; luzes.length = 0;
  }
  function marcarVagas(B) {
    const lugar = Cena.marcarVagas, l = lugar === "frente" ? Batalha.vagasFrente() : Batalha.vagasAtras(), pisca = 0.55 + Math.sin(tempo * 6) * 0.25;
    l.forEach(function(wx) {
      for (let f = 0; f < 2; f++) {
        const livre = !Batalha.ocupada(wx, lugar, null, f), x = wx - C.x, y = faixaY(f ? 9 : -8);
        if (!livre) continue;
        g.fillStyle = "rgba(255,230,102,0.16)"; g.beginPath(); g.ellipse(R(x), R(y), 30, 8, 0, 0, 6.3); g.fill();
        g.strokeStyle = "rgba(255,230,102," + pisca.toFixed(2) + ")"; g.lineWidth = 2; g.setLineDash([6, 4]); g.lineDashOffset = -tempo * 14; g.stroke(); g.setLineDash([]);
        const sy = y - 16 - Math.abs(Math.sin(tempo * 5 + wx * 0.05)) * 5;   // setinha pulando em cima de cada lugar livre
        g.fillStyle = "#150e2a"; g.fillRect(R(x - 4), R(sy - 9), 8, 7); g.fillRect(R(x - 7), R(sy - 3), 14, 3); g.fillRect(R(x - 5), R(sy), 10, 2); g.fillRect(R(x - 3), R(sy + 2), 6, 2); g.fillRect(R(x - 1), R(sy + 4), 2, 2);
        g.fillStyle = "#ffe066"; g.fillRect(R(x - 2), R(sy - 8), 4, 6); g.fillRect(R(x - 5), R(sy - 2), 10, 2); g.fillRect(R(x - 3), R(sy), 6, 2); g.fillRect(R(x - 1), R(sy + 2), 2, 2);
      }
    });
  }

  // ---------- eventos do motor -> efeitos e som ----------
  function eventos(B) {
    const yRua = faixaY(0);
    B.eventos.forEach(function(e) {
      switch (e.t) {
        case "tiro": {
          const b = BOCA[e.id] || [50, 57], y = faixaY(e.p || 0) - b[1];
          const tam = e.tam || 1, y2 = faixaY(e.p2 === undefined ? 0 : e.p2) - (30 + Math.random() * 34) * tam;
          bala(e.x + b[0], y, e.x2 - 8 * tam + aleatorio(-4, 4), y2, e.forte ? 2 : e.veiculo ? 1 : 0);
          grao(e.x + b[0] - 28, y - 2, -aleatorio(25, 70), -aleatorio(70, 130), "#ffd23f", 0.6, 2, 520);   // cápsula pulando da arma
          if (Math.random() < 0.3) fumaca(e.x + b[0] + 4, y - 2, true);
          Som.tocar(e.forte ? "tiroForte" : e.veiculo ? "metralha" : "tiro"); break;
        }
        case "tiroHeli": bala(e.x + 30, Math.max(74, ceuY(e.y)) - 22, e.x2 + aleatorio(-6, 6), yRua - aleatorio(20, 50), 1); Som.tocar("metralha"); break;
        case "canhao": for (let k = 0; k < 4; k++) fumaca(e.x + 190 + k * 8, faixaY(e.p || 0) - 78 - k * 3); poeira(e.x, faixaY(e.p || 0), 6); C.tremor = Math.max(C.tremor, 0.25); Som.tocar("canhao"); break;
        case "foguete": fumaca(e.x - 30, faixaY(e.p || 0) - 62); Som.tocar("foguete"); break;
        case "salva": fumaca(e.x - 10, yRua - 104); fumaca(e.x - 22, yRua - 96); Som.tocar("foguete"); break;
        case "lanca": Som.tocar("lanca"); break;
        case "morteiro": { const y = faixaY(-3); for (let k = 0; k < 3; k++) fumaca(e.x + 16, y - 48 - k * 6, k > 0); poeira(e.x, y, 4);
          fx.push({ k: "alvo", x: e.x2, y: faixaY(0), r: MUNDO.morteiro.raio, t: 0, vida: e.dur }); C.tremor = Math.max(C.tremor, 0.1); Som.tocar("foguete"); break; }
        case "onda": faixaOnda = { txt: e.chefe ? t("chefe") : t("onda_n", e.n) + " / " + e.total, chefe: e.chefe, t: 0 }; if (e.n > 1) Som.tocar("apito"); break;
        case "chama": {
          const y = faixaY(e.p || 0) - 57, ate = Math.max(60, (e.ate || e.x + 200) - e.x - 56);
          for (let k = 0; k < 5; k++) grao(e.x + 60, y + aleatorio(-2, 2), ate / 0.4 * aleatorio(0.7, 1.1), aleatorio(-26, 26), CORES_FOGO[k % 4], 0.4, 2 + (k % 3), -30, true);
          luz(e.x + 60 + ate * 0.5 - C.x, y, ate * 0.6, "255,150,60", 0.35); Som.tocar("chama"); break;
        }
        case "explosao": {
          const sub = e.y > 100, y = sub ? pisoSub() - 20 : yRua - 14, esc = limitar(e.raio / 60, 0.7, 2.2);
          quadros("exp_", 7, e.x, y, 0.5, esc); poeira(e.x, y + 14, 8); pedacos(e.x, y + 10, 6, ["#4a3a6a", "#6a5a78", "#ffad2b"]);
          C.tremor = Math.max(C.tremor, e.grande ? 0.45 : 0.25); Som.tocar(e.grande ? "explosaoGrande" : "explosao"); vibrar(e.grande ? 40 : 15); break;
        }
        case "morte": {
          const sub = e.y > 100, y = sub ? pisoSub() : faixaY(e.p || 0), n = (ZUMBI[e.id].comp === "chefe" || ZUMBI[e.id].comp === "gigante") ? 4 : 6;
          if (!e.estourou && !e.voando) fx.push({ k: "corpo", nome: e.id + "_a" + (n - 1), x: e.x, y: y, t: 0, vida: 0.55 });
          quadros("gos_", 4, e.x, y - 26 * e.tam, 0.45, limitar(e.tam, 1, 2.4)); gosma(e.x, y - 30 * e.tam, 5 + Math.round(e.tam * 3));
          if (!sub && pocas.length < 40) pocas.push({ x: e.x + 6, y: y + 2, t: 0 });
          if (e.chefe) { for (let k = 0; k < 6; k++) quadros("exp_", 7, e.x + aleatorio(-70, 70), y - aleatorio(20, 160), 0.5 + k * 0.08, 1.4); C.tremor = 0.8; Som.tocar("vitoria"); }
          else Som.tocar("morte");
          if (e.premio > 0 && !sub) texto(e.x, y - 70 * e.tam, "+" + e.premio, "#ffd23f", 22, 0.9);
          break;
        }
        case "voou": fx.push({ k: "voa", nome: e.id + "_b0", x: e.x, y: yRua, yy: -30, vx: 240, vy: -620, t: 0, vida: 1.2 }); break;
        case "golpe": poeira(e.x + 14, yRua - 30, 2); if (e.gigante) C.tremor = Math.max(C.tremor, 0.2); Som.tocar("golpe"); break;
        case "golpeMuro": { const m = B.muros.filter(function(mm) { return mm.x === e.x; })[0]; if (m) m.golpe = 0.12; poeira(e.x + 22, yRua - aleatorio(10, 70), 2); Som.tocar("golpe"); break; }
        case "muroCaiu":
          pedacos(e.x, C.topo + 50, 22, e.camada === 0 ? ["#9c5828", "#c88238", "#b89a86"] : e.camada === 1 ? ["#8a86a0", "#5f5a78", "#bcb8cc"] : ["#7c88a8", "#b4c0d8", "#444c6c"]);
          poeira(e.x, C.topo + 50, 14); for (let k = 0; k < 3; k++) fumaca(e.x + aleatorio(-20, 20), C.topo + 20 - k * 22);
          texto(e.x - 60, C.topo - 60, "+" + fmt(e.bonus), "#ffe066", 44, 1.8);
          C.tremor = 0.7; Som.tocar("muroCaiu"); vibrar(80); break;
        case "gosma": quadros("gos_", 4, e.x, yRua - 20, 0.4, 1); gosma(e.x, yRua - 20, 5); Som.tocar("gosma"); break;
        case "cospe": Som.tocar("cospe"); break;
        case "grito": fx.push({ k: "anel", x: e.x, y: yRua - 40, r: 200, cor: "#4fd8ff", t: 0, vida: 0.6 }); Som.tocar("grito"); break;
        case "rugido": fx.push({ k: "anel", x: e.x, y: yRua - 50, r: 260, cor: "#ff4fa3", t: 0, vida: 0.7 }); C.tremor = 0.4; Som.tocar("rugido"); break;
        case "necro": fx.push({ k: "anel", x: e.x, y: yRua - 50, r: 230, cor: "#ff4fa3", t: 0, vida: 0.8 }); Som.tocar("rugido"); break;
        case "arremesso": Som.tocar("rugido"); break;
        case "chefe": Som.tocar("rugido"); C.tremor = 0.5; break;
        case "caiu": poeira(e.x, yRua, 5); break;
        case "saiDoChao": poeira(e.x, yRua, 10); pedacos(e.x, yRua, 6, ["#5a3a5a", "#4e3252", "#74506a"]); Som.tocar("golpe"); break;
        case "baixa": fumaca(e.x, yRua - 40); if (e.veiculo) { quadros("exp_", 7, e.x, yRua - 40, 0.5, 1.5); Som.tocar("explosaoGrande"); } else Som.tocar("baixa"); break;
        case "cura": texto(e.x, yRua - 110, "+", "#5dffb0", 30, 0.8); for (let k = 0; k < 3; k++) grao(e.x + aleatorio(-10, 10), yRua - 60, 0, -aleatorio(20, 40), "#5dffb0", 0.6, 2, 0, true); break;
        case "recarrega": Som.tocar("recarga"); break;
        case "superaqueceu": for (let k = 0; k < 3; k++) fumaca(e.x + 50, yRua - 60 - k * 8, true); Som.tocar("chiado"); break;
        case "reforco": faiscas(e.x, C.topo - 10, 10); faiscas(e.x, C.topo + 30, 8); texto(e.x, C.topo - 90, "+", "#7ae8ff", 44); Som.tocar("reforco"); break;
        case "suprimentos": fx.push({ k: "caixa", x: e.x, y: faixaY(6), t: 0, vida: 3 }); texto(e.x, C.topo - 70, "+" + e.valor, "#ffe066", 40, 1.6); Som.tocar("moeda"); break;
        case "carta": poeira(e.x, yRua, 8); Som.tocar("carta"); break;
        case "fabrica": texto(e.x, pisoSub() - 110, "+", "#ffe066", 44); poeira(e.x, pisoSub(), 12); faiscas(e.x, pisoSub() - 50, 10, true); Som.tocar("reforco"); break;
        case "fabricaCaiu": { const f = B.fabricas.filter(function(ff) { return ff.x === e.x; })[0]; if (f) f.caiu = true; quadros("exp_", 7, e.x, pisoSub() - 46, 0.6, 1.8); pedacos(e.x, pisoSub(), 14, ["#96484a", "#7c88a8", "#f8c832"]); C.tremor = 0.5; Som.tocar("explosaoGrande"); break; }
        case "fala": falas.push({ uid: e.uid, k: e.k, texto: t(e.chave), t: 0 }); break;
        case "suporte": Som.tocar(e.id === "helicoptero" ? "heli" : e.id === "bombardeio" ? "aviao" : "apito"); break;
        case "arameCaiu": poeira(e.x + 40, yRua, 6); break;
      }
    });
    B.eventos.length = 0;
  }

  // ---------- por cima, na resolução da tela: balões de fala e números ----------
  function porCima(gt, B, dt) {
    for (let i = textos.length - 1; i >= 0; i--) {
      const e = textos[i]; e.t += dt; if (e.t > e.vida) { textos.splice(i, 1); continue; }
      const k = e.t / e.vida, x = telaX(e.x), y = telaY(e.y) - k * 46;
      gt.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; gt.font = "900 " + e.tam + "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif"; gt.textAlign = "center";
      gt.lineWidth = 6; gt.strokeStyle = "#150e2a"; gt.lineJoin = "round"; gt.strokeText(e.txt, x, y); gt.fillStyle = e.cor; gt.fillText(e.txt, x, y);
      gt.globalAlpha = 1; gt.textAlign = "left";
    }
    if (!B) { falas.length = 0; return; }
    if (faixaOnda) {
      const f = faixaOnda; f.t += dt; if (f.t > 2.2) faixaOnda = null;
      else {
        const entra = Math.min(1, f.t * 5), tam = (f.chefe ? 78 : 60) * (1.25 - 0.25 * entra), x = C.rx + C.vw * C.esc / 2, y = C.ry + C.vh * C.esc * 0.24;
        gt.globalAlpha = f.t > 1.7 ? (2.2 - f.t) / 0.5 : entra; gt.font = "900 " + Math.round(tam) + "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif"; gt.textAlign = "center";
        gt.lineWidth = 10; gt.strokeStyle = "#150e2a"; gt.lineJoin = "round"; gt.strokeText(f.txt, x, y); gt.fillStyle = f.chefe ? "#ff4fa3" : "#ffe066"; gt.fillText(f.txt, x, y);
        gt.globalAlpha = 1; gt.textAlign = "left";
      }
    }
    if (Cena.mira) {   // mira do morteiro (mouse): anel que enche enquanto recarrega
      const m = Cena.mira, k = 1 - Math.max(0, B.morteiro.cd) / MUNDO.morteiro.recarga, cor = k >= 1 ? "#ffe066" : "#c8c6e0";
      gt.lineWidth = 7; gt.strokeStyle = "#150e2a"; gt.beginPath(); gt.arc(m.x, m.y, 24, 0, 6.3); gt.stroke();
      gt.lineWidth = 3; gt.strokeStyle = "rgba(255,255,255,0.25)"; gt.beginPath(); gt.arc(m.x, m.y, 24, 0, 6.3); gt.stroke();
      gt.strokeStyle = cor; gt.beginPath(); gt.arc(m.x, m.y, 24, -Math.PI / 2, -Math.PI / 2 + 6.283 * k); gt.stroke();
      gt.fillStyle = "#150e2a"; gt.fillRect(m.x - 3, m.y - 12, 6, 24); gt.fillRect(m.x - 12, m.y - 3, 24, 6); gt.fillStyle = cor; gt.fillRect(m.x - 1, m.y - 10, 2, 20); gt.fillRect(m.x - 10, m.y - 1, 20, 2);
    }
    for (let i = falas.length - 1; i >= 0; i--) {
      const f = falas[i]; f.t += dt; if (f.t > 2.4) { falas.splice(i, 1); continue; }
      const e = B.esquadroes.filter(function(o) { return o.uid === f.uid; })[0]; if (!e) { falas.splice(i, 1); continue; }
      const m = e.membros.filter(function(mm) { return mm.k === f.k; })[0] || e.membros[0]; if (!m) continue;
      const x = telaX(e.x + m.dx), y = telaY(faixaY(m.p) - (e.tipo === "veiculo" ? 126 : 104)), tam = 24;
      gt.font = "800 " + tam + "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif";
      const w = gt.measureText(f.texto).width + 26, h = tam + 18, sobe = Math.min(1, f.t * 6), bx = limitar(x - w / 2, 8, Visor.largura - w - 8);
      gt.globalAlpha = f.t > 2 ? (2.4 - f.t) / 0.4 : 1;
      const by = Math.max(86, y - h - (1 - sobe) * 10);   // nunca atrás dos botões de cima
      gt.fillStyle = "#150e2a"; gt.fillRect(bx - 4, by - 4, w + 8, h + 8); gt.fillStyle = "#ffffff"; gt.fillRect(bx, by, w, h);
      gt.fillStyle = "#150e2a"; gt.fillRect(x - 10, by + h + 4, 16, 4); gt.fillRect(x - 6, by + h + 8, 8, 4); gt.fillStyle = "#ffffff"; gt.fillRect(x - 6, by + h, 8, 4); gt.fillRect(x - 2, by + h + 4, 4, 4);
      gt.fillStyle = "#150e2a"; gt.textAlign = "left"; gt.textBaseline = "middle"; gt.fillText(f.texto, bx + 13, by + h / 2 + 1); gt.textBaseline = "alphabetic";
      gt.globalAlpha = 1;
    }
  }

  // ---------- quadro ----------
  function desenhar(gt, B, dt) {
    tempo += dt; layout();
    if (!pronto) { gt.fillStyle = "#2a1a66"; gt.fillRect(0, 0, Visor.largura, Visor.altura); return; }
    if (C.livre > 0) C.livre -= dt;
    if (B && C.auto && C.livre <= 0 && !Cena.marcarVagas) C.alvoX = Batalha.muroFrente().x - C.vw * (C.foco ? C.foco : B.estado === "preparando" ? 0.56 : Visor.empe ? 0.44 : 0.42);
    limitarX();
    C.x += (C.alvoX - C.x) * Math.min(1, dt * 5);
    let tx = 0, ty = 0; if (C.tremor > 0) { C.tremor -= dt; tx = Math.round(aleatorio(-1, 1) * 5 * C.tremor); ty = Math.round(aleatorio(-1, 1) * 4 * C.tremor); }
    g.setTransform(C.n, 0, 0, C.n, tx * C.n, ty * C.n); g.imageSmoothingEnabled = false;
    fundo();
    if (B) {
      eventos(B);
      base(B);
      fabricas(B);
      const lista = [];
      B.zumbis.forEach(function(z) { if (z.vivo && z.sub) zumbi(z, lista); });
      lista.forEach(function(o) { o.f(); }); lista.length = 0;
      desenharPocas(dt);
      if (Cena.marcarVagas) marcarVagas(B);
      muros(B, lista); morteiro(B, lista);
      B.esquadroes.forEach(function(e) { e.membros.forEach(function(m) { membro(e, m, lista); }); });
      B.zumbis.forEach(function(z) { if (z.vivo && !z.sub) zumbi(z, lista); });
      lista.sort(function(a, b) { return a.y - b.y; });
      lista.forEach(function(o) { o.f(); });
      voos(B); efeitos(dt); feixes(B); desenharLuzes();
      B.muros.forEach(function(m) { if (m.golpe > 0) m.golpe -= dt; });
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    gt.imageSmoothingEnabled = true; gt.imageSmoothingQuality = "high";
    gt.drawImage(tela, 0, 0, tela.width, tela.height, C.rx, C.ry, C.vw * C.esc, C.vh * C.esc);
    porCima(gt, B, dt);
  }

  // o esquadrão debaixo do dedo/mouse (para arrastar)
  function esquadraoEm(sx, sy) {
    const B = Batalha.B; if (!B) return null;
    const wx = mundoX(sx), ay = arteY(sy); let melhor = null, dm = 1e9;
    B.esquadroes.forEach(function(e) {
      if (e.lugar === "muro" || e.carta.arma.tipo === "mina") return;
      e.membros.forEach(function(m) {
        const y = faixaY(m.p), alt = e.tipo === "veiculo" ? 120 : 100, meio = e.tipo === "veiculo" ? 70 : 26;
        const d = Math.abs(e.x + m.dx - wx) + Math.abs(ay - (y - alt * 0.4)) * 0.6;
        if (m.vivo && Math.abs(e.x + m.dx - wx) < meio && ay > y - alt && ay < y + 10 && d < dm) { dm = d; melhor = e; }
      });
    });
    return melhor;
  }
  // a vaga (x e faixa de profundidade) mais perto do dedo
  function vagaPerto(lugar, sx, sy) {
    const wx = mundoX(sx), l = lugar === "frente" ? Batalha.vagasFrente() : Batalha.vagasAtras();
    let melhor = null, dm = 1e9; l.forEach(function(v) { const d = Math.abs(v - wx); if (d < dm) { dm = d; melhor = v; } });
    if (melhor === null || dm > 110) return null;
    return { x: melhor, faixa: sy === undefined ? undefined : (arteY(sy) > faixaY(0) ? 1 : 0) };
  }
  function fabricaEm(sx, sy) {
    const B = Batalha.B; if (!B) return null; const wx = mundoX(sx), ay = arteY(sy);
    if (ay < pisoSub() - 96 || ay > pisoSub() + 10) return null;
    return B.fabricas.filter(function(f) { return Math.abs(f.x - wx) < 72; })[0] || null;
  }
  // o toque está no campo dos zumbis (na frente do muro e acima do subsolo)? É onde o morteiro pode cair.
  function campoDeTiro(sx, sy) { return !!Batalha.B && mundoX(sx) > Batalha.muroFrente().x + 14 && arteY(sy) < C.topo + A.rua + 4 && arteY(sy) > 30; }
  return { carregar: carregar, desenhar: desenhar, olhar: olhar, rolar: rolar, esquadraoEm: esquadraoEm, vagaPerto: vagaPerto, fabricaEm: fabricaEm,
    mundoX: mundoX, telaX: telaX, telaY: telaY, arteY: arteY, faixaY: faixaY, pisoSub: pisoSub, texto: texto, marcarVagas: null, mira: null, campoDeTiro: campoDeTiro,
    desenhaQuadro: function(gt, nome, x, y, esc) { const f = Q[nome]; if (!f || !IMG.folhas[f[0]]) return; gt.imageSmoothingEnabled = false; gt.drawImage(IMG.folhas[f[0]], f[1], f[2], f[3], f[4], x - f[3] * esc / 2, y - f[4] * esc, f[3] * esc, f[4] * esc); gt.imageSmoothingEnabled = true; },
    get cam() { return C; }, get pronto() { return pronto; }, IMG: IMG,
    limparEfeitos: function() { faixaOnda = null; fx.length = 0; falas.length = 0; textos.length = 0; pocas.length = 0; luzes.length = 0; } };
})();
