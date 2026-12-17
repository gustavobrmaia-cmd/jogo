"use strict";

// =========================
// CENA: desenha a batalha (vetorial, cartoon: contorno escuro grosso, cores vivas) e cuida da câmera.
// Tela empilhada: céu e campo em cima, subsolo com as fábricas embaixo; a câmera rola para os lados.
// Coordenadas do mundo: x 0..MUNDO.comprimento, y 0 = chão (negativo = para cima, positivo = subsolo).
// Cena.reservar(topo, baixo) diz quanto da tela a interface (HUD em cima, cartas embaixo) ocupa.
// Efeitos (tiros, explosões, gosma, falas) vêm dos eventos do motor (Batalha.B.eventos).
// =========================
const Cena = (function() {
  const C = { x: 900, alvoX: 900, zoom: 1, chao: 400, topo: 90, baixo: 180, vw: 1280, vh: 720, tremor: 0, livre: 0 };
  const TINTA = "#1d1630", LIN = 4;
  const fx = [], falas = [], nuvens = [];
  for (let i = 0; i < 9; i++) nuvens.push({ x: Math.random() * 3400, y: -330 - Math.random() * 260, s: 0.6 + Math.random() * 0.9, v: 6 + Math.random() * 10 });

  function reservar(topo, baixo) { C.topo = topo; C.baixo = baixo; }
  function layout() {
    C.vw = Visor.largura; C.vh = Visor.altura;
    const h = Math.max(200, C.vh - C.topo - C.baixo);
    // em pé a tela é estreita: aproxima (vê menos campo, mas tudo maior) e divide meio a meio céu/subsolo
    C.zoom = Visor.empe ? Math.min(h / 520, C.vw / 600) : Math.min(h / 610, C.vw / 820);
    C.chao = C.topo + h * (Visor.empe ? 0.5 : 0.66);
    limitarX();
  }
  function larguraVista() { return C.vw / C.zoom; }
  function limitarX() { const max = Math.max(0, MUNDO.comprimento + 140 - larguraVista()); C.alvoX = limitar(C.alvoX, -60, max); C.x = limitar(C.x, -60, max); }
  function telaX(x) { return (x - C.x) * C.zoom; }
  function telaY(y) { return C.chao + y * C.zoom; }
  function mundoX(sx) { return sx / C.zoom + C.x; }
  function mundoY(sy) { return (sy - C.chao) / C.zoom; }
  function olhar(x, rapido) { layout(); C.alvoX = x - larguraVista() * 0.5; limitarX(); if (rapido) C.x = C.alvoX; C.livre = 0; }
  function rolar(dx) { C.alvoX += dx / C.zoom; limitarX(); C.livre = 3; }

  // ---------- formas ----------
  function ret(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function pinta(g, cor, linha) { g.fillStyle = cor; g.fill(); if (linha !== 0) { g.lineWidth = linha || LIN; g.strokeStyle = TINTA; g.stroke(); } }
  function circ(g, x, y, r, cor, linha) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); pinta(g, cor, linha); }
  function elipse(g, x, y, rx, ry, cor, linha) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); pinta(g, cor, linha); }
  function mistura(a, b, k) {   // cor hex a -> b
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), c = function(s) { return Math.round(((pa >> s) & 255) * (1 - k) + ((pb >> s) & 255) * k); };
    return "rgb(" + c(16) + "," + c(8) + "," + c(0) + ")";
  }

  // ---------- cenário ----------
  function fundo(g, t) {
    const W = C.vw, chao = C.chao, z = C.zoom;
    const ceu = g.createLinearGradient(0, 0, 0, chao); ceu.addColorStop(0, "#5fb8ff"); ceu.addColorStop(1, "#c9ecff");
    g.fillStyle = ceu; g.fillRect(0, 0, W, chao + 2);
    circ(g, W * 0.82 - C.x * z * 0.03, chao - 520 * z, 60 * z, "#ffe066", 0);
    g.globalAlpha = 0.9;
    nuvens.forEach(function(n) {
      n.x += n.v * 0.016; if (n.x > 3600) n.x = -400;
      const sx = (n.x - C.x * 0.25) * z, sy = chao + n.y * z;
      if (sx < -300 || sx > W + 300) return;
      g.fillStyle = "#ffffff"; g.beginPath();
      [[0, 0, 46], [44, -16, 38], [86, 0, 40], [40, 12, 40]].forEach(function(c) { g.moveTo(sx + c[0] * n.s * z + c[2] * n.s * z, sy + c[1] * n.s * z); g.arc(sx + c[0] * n.s * z, sy + c[1] * n.s * z, c[2] * n.s * z, 0, Math.PI * 2); });
      g.fill();
    });
    g.globalAlpha = 1;
    // morros ao fundo (paralaxe)
    [[0.35, "#9bdc7a", 150, 260], [0.6, "#7cc95a", 95, 170]].forEach(function(cam) {
      g.fillStyle = cam[1]; g.beginPath(); g.moveTo(0, chao);
      for (let sx = 0; sx <= W + 40; sx += 40) { const wx = sx / z + C.x * cam[0]; g.lineTo(sx, chao - (cam[2] + Math.sin(wx / cam[3]) * 40 + Math.sin(wx / 97) * 18) * z); }
      g.lineTo(W, chao); g.closePath(); g.fill();
    });
    // árvores e cercas ao fundo
    for (let wx = Math.floor(C.x / 260) * 260; wx < C.x + larguraVista() + 260; wx += 260) {
      const sx = telaX(wx + ((wx * 7) % 90)), h = 70 + ((wx * 13) % 50);
      g.fillStyle = "#6b4a2f"; g.fillRect(sx - 6 * z, chao - h * z, 12 * z, h * z);
      circ(g, sx, chao - h * z, 34 * z, "#4fae3c", 0); circ(g, sx - 18 * z, chao - (h - 14) * z, 24 * z, "#5cbf46", 0);
    }
    // chão: grama em cima, terra e subsolo em camadas
    const fundoTela = C.vh;
    g.fillStyle = "#7a5233"; g.fillRect(0, chao, W, fundoTela - chao);
    [[30, "#8a5d3a"], [120, "#734c30"], [210, "#654229"], [320, "#573823"], [460, "#4a2f1d"]].forEach(function(c) { g.fillStyle = c[1]; g.fillRect(0, chao + c[0] * z, W, fundoTela); });
    // pedras e raízes
    for (let wx = Math.floor(C.x / 150) * 150; wx < C.x + larguraVista() + 150; wx += 150) {
      const r = Math.abs(Math.sin(wx * 12.9898) * 43758.5453) % 1, sx = telaX(wx + r * 100), sy = telaY(60 + r * 240);
      elipse(g, sx, sy, (10 + r * 16) * z, (7 + r * 9) * z, r > 0.5 ? "#8c8577" : "#a19a8a", 2 * z);
    }
    // túnel dos escavadores
    g.fillStyle = "rgba(30,18,10,0.35)"; g.fillRect(0, telaY(Batalha.ESC_Y - 32), W, 64 * z);
    // grama
    g.fillStyle = "#5fbf3f"; g.fillRect(0, chao - 6 * z, W, 20 * z);
    g.fillStyle = "#4aa62e"; for (let sx = (-C.x * z) % (24 * z); sx < W; sx += 24 * z) { g.beginPath(); g.moveTo(sx, chao - 6 * z); g.lineTo(sx + 6 * z, chao - 18 * z); g.lineTo(sx + 12 * z, chao - 6 * z); g.fill(); }
    g.lineWidth = LIN * z * 0.8; g.strokeStyle = TINTA; g.beginPath(); g.moveTo(0, chao + 14 * z); g.lineTo(W, chao + 14 * z); g.stroke();
  }

  function base(g, t) {
    const z = C.zoom, x = telaX(40), y = C.chao;
    if (telaX(260) < -50) return;
    // bunker com sacos de areia e bandeira
    g.save(); g.translate(x, y); g.scale(z, z);
    ret(g, 0, -120, 190, 120, 18); pinta(g, "#8e9a6b");
    ret(g, 26, -84, 60, 26, 6); pinta(g, "#2b2b3a");
    for (let i = 0; i < 6; i++) { ret(g, 10 + i * 32, -30, 34, 24, 10); pinta(g, "#d8c08a", 3); }
    g.lineWidth = 5; g.strokeStyle = TINTA; g.beginPath(); g.moveTo(150, -120); g.lineTo(150, -240); g.stroke();
    g.beginPath(); g.moveTo(150, -238);
    for (let k = 0; k <= 6; k++) g.lineTo(150 + k * 12, -238 + Math.sin(t * 6 + k * 0.8) * 5 * (k / 6));
    for (let k = 6; k >= 0; k--) g.lineTo(150 + k * 12, -200 + Math.sin(t * 6 + k * 0.8) * 5 * (k / 6));
    pinta(g, "#ff4d5e", 3);
    g.restore();
  }

  function muros(g, B, t) {
    const z = C.zoom;
    B.muros.forEach(function(m, i) {
      const x = telaX(m.x), y = C.chao; if (x < -120 || x > C.vw + 120) return;
      g.save(); g.translate(x, y); g.scale(z, z);
      if (!m.vivo) {   // escombros
        for (let k = 0; k < 6; k++) { ret(g, -50 + k * 17, -18 - (k % 3) * 8, 22, 16, 4); pinta(g, i === 0 ? "#a0703f" : i === 1 ? "#cdb27a" : "#9aa0a8", 3); }
        g.restore(); return;
      }
      const v = m.vida / m.max, h = 150 + i * 10, treme = m.golpe > 0 ? Math.sin(t * 60) * 2 : 0;
      g.translate(treme, 0);
      if (i === 0) {   // paliçada de madeira
        for (let k = 0; k < 5; k++) { const kh = h - (v < 0.35 && k % 2 ? 50 : 0) - (v < 0.65 && k === 4 ? 30 : 0); g.beginPath(); g.moveTo(-46 + k * 20, 0); g.lineTo(-46 + k * 20, -kh); g.lineTo(-36 + k * 20, -kh - 16); g.lineTo(-26 + k * 20, -kh); g.lineTo(-26 + k * 20, 0); pinta(g, k % 2 ? "#b07a45" : "#c48a52"); }
        ret(g, -54, -h * 0.65, 108, 14, 4); pinta(g, "#8a5a32");
      } else if (i === 1) {   // sacos de areia
        for (let r = 0; r < 6; r++) for (let k = 0; k < 3; k++) { if (v < 0.5 && r > 3 && k === 1) continue; ret(g, -52 + k * 34 + (r % 2) * 10, -24 - r * 26, 40, 28, 12); pinta(g, r % 2 ? "#d9c18c" : "#e6cf9a", 3); }
      } else {   // concreto
        ret(g, -50, -h, 100, h, 8); pinta(g, "#b8bec8");
        g.strokeStyle = "#8f96a2"; g.lineWidth = 3; for (let r = 1; r < 5; r++) { g.beginPath(); g.moveTo(-50, -r * h / 5); g.lineTo(50, -r * h / 5); g.stroke(); }
        ret(g, -58, -h - 12, 116, 16, 4); pinta(g, "#9aa1ab");
      }
      if (v < 0.7) { g.strokeStyle = TINTA; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, -h * 0.8); g.lineTo(-6, -h * 0.6); g.lineTo(-18, -h * 0.45); if (v < 0.4) { g.moveTo(18, -h * 0.5); g.lineTo(6, -h * 0.3); g.lineTo(16, -h * 0.15); } g.stroke(); }
      // barra de vida
      ret(g, -50, -h - 40, 100, 14, 6); pinta(g, "#2a2140", 3);
      ret(g, -47, -h - 37, 94 * Math.min(1, v), 8, 4); g.fillStyle = v > 1 ? "#7cf0ff" : v > 0.5 ? "#5fd35f" : v > 0.25 ? "#ffcc33" : "#ff4d5e"; g.fill();
      g.restore();
    });
  }

  function fabricas(g, B, t) {
    const z = C.zoom;
    B.fabricas.forEach(function(f, i) {
      const x = telaX(f.x), y = telaY(f.y); if (x < -120 || x > C.vw + 120) return;
      g.save(); g.translate(x, y); g.scale(z, z);
      if (!f.viva) { ret(g, -60, -50, 120, 100, 14); g.fillStyle = "rgba(0,0,0,0.18)"; g.fill(); g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = "rgba(255,255,255,0.35)"; g.stroke(); g.setLineDash([]); g.restore(); return; }
      g.lineWidth = 10; g.strokeStyle = "#5d6b7a"; g.beginPath(); g.moveTo(34, -50); g.lineTo(34, -f.y - 4); g.stroke();   // cano até a superfície
      ret(g, -62, -52, 124, 104, 14); pinta(g, "#ffb02e");
      ret(g, -48, -36, 40, 30, 6); pinta(g, "#7cf0ff", 3);
      const ang = t * 2.4 + i;
      g.save(); g.translate(24, 10); g.rotate(ang);
      for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); ret(g, -5, -26, 10, 12, 2); pinta(g, "#8a94a6", 2); }
      circ(g, 0, 0, 18, "#a8b2c4", 3); circ(g, 0, 0, 6, "#5d6b7a", 2);
      g.restore();
      ret(g, -50, 24, 60, 14, 4); pinta(g, "#5d6b7a", 3);
      for (let k = 0; k < 3; k++) { const cx = -44 + ((t * 30 + k * 20) % 56); ret(g, cx, 14, 10, 10, 2); pinta(g, "#ffe066", 2); }
      if (f.anima > 0) { g.strokeStyle = "#ff4d5e"; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 70, 0, Math.PI * 2); g.stroke(); }
      const v = f.vida / f.max; if (v < 1) { ret(g, -50, -72, 100, 10, 5); pinta(g, "#2a2140", 2); ret(g, -48, -70, 96 * v, 6, 3); g.fillStyle = v > 0.5 ? "#5fd35f" : "#ff4d5e"; g.fill(); }
      g.restore();
    });
  }

  // ---------- soldados e veículos ----------
  const FARDA = { fuzileiros: "#5f8f3a", metralhadora: "#6e8a3e", atiradores: "#4f6f3a", lancachamas: "#8a6a3a", bazuca: "#5a7a4a", medicos: "#eef0f4", granadeiros: "#6a7f45" };
  function soldado(g, e, m, t) {
    const id = e.id, a = e.carta.arma, morto = !m.vivo;
    const abaixa = m.abaixa > 0 ? 10 : 0, pulo = m.comemora > 0 ? Math.abs(Math.sin(m.comemora * 8)) * 18 : 0, recuo = m.recuo * 5;
    const andar = e.andando ? Math.sin(m.anima * 12) : 0;
    g.save();
    if (morto) { const mk = m.morto === undefined ? 0.8 : m.morto; g.globalAlpha = Math.max(0, mk / 0.8); g.rotate(-0.6 * (1 - mk / 0.8)); }
    g.translate(-recuo, -pulo + abaixa);
    if (e.virado < 0) g.scale(-1, 1);
    // pernas
    g.lineCap = "round"; g.strokeStyle = TINTA; g.lineWidth = 11;
    g.beginPath(); g.moveTo(-5, -26); g.lineTo(-7 - andar * 6, -2); g.moveTo(5, -26); g.lineTo(7 + andar * 6, -2); g.stroke();
    g.strokeStyle = "#3d4a2a"; g.lineWidth = 7; g.stroke();
    // corpo
    ret(g, -13, -56, 26, 32, 9); pinta(g, FARDA[id] || "#5f8f3a");
    if (id === "medicos") { g.fillStyle = "#ff4d5e"; g.fillRect(-3, -50, 6, 18); g.fillRect(-9, -44, 18, 6); }
    if (id === "lancachamas") { ret(g, -26, -58, 14, 30, 6); pinta(g, "#e0574f", 3); }
    if (id === "granadeiros") for (let k = 0; k < 3; k++) circ(g, -8 + k * 8, -30, 4, "#3d5a2a", 2);
    // cabeça e capacete
    circ(g, 0, -68, 12, m.dor > 0 ? "#ffffff" : "#ffd2a6", 3);
    circ(g, 4, -69, 2, TINTA, 0);
    g.beginPath(); g.arc(0, -71, 14, Math.PI, 0); pinta(g, id === "medicos" ? "#ffffff" : id === "atiradores" ? "#3f5a2f" : "#6a7f45", 3);
    if (id === "atiradores") { ret(g, -14, -76, 28, 6, 3); pinta(g, "#3f5a2f", 0); }
    // arma
    const recarrega = m.recarga > 0, mira = Math.min(1, m.mira * 3);
    g.save(); g.translate(6, -46); g.rotate(recarrega ? 0.7 : -0.05 * mira);
    if (a.tipo === "cura") { ret(g, -2, -6, 18, 14, 3); pinta(g, "#ffffff"); g.fillStyle = "#3ccf6e"; g.fillRect(4, -3, 6, 8); g.fillRect(3, -1, 8, 4); }
    else if (a.tipo === "chama") { ret(g, 0, -4, 34, 8, 3); pinta(g, "#555a66"); }
    else if (a.tipo === "foguete") { ret(g, -18, -10, 52, 12, 5); pinta(g, "#5a6b4a"); circ(g, 34, -4, 6, "#3a4030", 3); }
    else if (a.tipo === "granada") { if (m.recuo > 0.5) circ(g, 10, -14, 6, "#3d5a2a", 3); else { ret(g, 0, -4, 26, 8, 3); pinta(g, "#4a4f5a"); } }
    else {
      const longo = id === "atiradores" ? 48 : id === "metralhadora" ? 40 : 30;
      ret(g, -6, -5, longo, 9, 3); pinta(g, "#3a3f4c");
      if (a.calor) {   // cano esquentando: cinza -> vermelho -> laranja brilhando
        const c = m.quente > 0 ? 1 : m.calor; ret(g, longo - 20, -4, 20, 7, 3); g.fillStyle = c > 0.05 ? mistura("#5a5f6c", c > 0.8 ? "#ffb02e" : "#ff3b2f", Math.min(1, c * 1.2)) : "#5a5f6c"; g.fill();
      }
      if (id === "atiradores" && Math.sin(t * 3 + m.k) > 0.9) circ(g, 22, -8, 3, "#ffffff", 0);
      if (recarrega) { const k = (m.recarga * 3) % 1; ret(g, 4, 6 + k * 10, 8, 12, 2); pinta(g, "#c0a060", 2); }
    }
    g.restore();
    g.restore();
  }
  function veiculo(g, e, m, t) {
    const id = e.id, recuo = m.recuo * 14, bal = e.andando ? Math.sin(t * 20) * 2 : 0;
    g.save(); g.translate(-recuo * (id === "tanque" ? 1 : 0.3), bal);
    if (m.dor > 0) g.globalAlpha = 0.85;
    if (!m.vivo) { g.globalAlpha = Math.max(0, (m.morto === undefined ? 0.8 : m.morto) / 0.8); }
    if (id === "tanque") {
      ret(g, -70, -40, 140, 34, 14); pinta(g, "#5f7a3a");
      for (let k = 0; k < 5; k++) circ(g, -54 + k * 27, -12, 11, "#3a3f4c", 3);
      ret(g, -40, -74, 74, 38, 14); pinta(g, "#6e8a3e");
      ret(g, 26 - recuo, -64, 78, 14, 5); pinta(g, "#4a5a30");
      circ(g, -8, -82, 9, "#ffd2a6", 3); g.beginPath(); g.arc(-8, -84, 10, Math.PI, 0); pinta(g, "#6a7f45", 3);
    } else if (id === "jipe" || id === "blindado") {
      const bl = id === "blindado";
      ret(g, -62, bl ? -70 : -44, 124, bl ? 58 : 32, 12); pinta(g, bl ? "#7a8a5a" : "#6e8a3e");
      circ(g, -36, -10, 15, "#3a3f4c"); circ(g, 36, -10, 15, "#3a3f4c");
      if (!bl) { ret(g, -16, -66, 28, 24, 6); pinta(g, "#ffd2a6"); }
      const cx = bl ? 4 : 0, cy = bl ? -84 : -66;
      ret(g, cx - 6, cy - 6, 50, 10, 4);
      g.fillStyle = m.quente > 0 ? "#ff8a2e" : mistura("#3a3f4c", "#ff3b2f", Math.min(1, m.calor || 0)); g.fill(); g.lineWidth = 3; g.strokeStyle = TINTA; g.stroke();
      if (bl) { g.fillStyle = "#2b2b3a"; g.fillRect(-46, -58, 20, 12); g.fillRect(-14, -58, 20, 12); }
    } else if (id === "misseis") {
      ret(g, -66, -46, 132, 36, 10); pinta(g, "#6e7a4a"); circ(g, -40, -10, 15, "#3a3f4c"); circ(g, 40, -10, 15, "#3a3f4c");
      g.save(); g.translate(-10, -58); g.rotate(-0.35 - m.recuo * 0.1);
      ret(g, -30, -22, 80, 34, 8); pinta(g, "#8a9a5a");
      for (let k = 0; k < 6; k++) circ(g, 54, -14 + (k % 3) * 10, 4, "#ff4d5e", 2);
      g.restore();
    } else if (id === "torreta") {
      g.lineWidth = 6; g.strokeStyle = TINTA; g.beginPath(); g.moveTo(-20, 0); g.lineTo(0, -36); g.lineTo(20, 0); g.moveTo(0, -36); g.lineTo(0, 0); g.stroke();
      g.save(); g.translate(0, -44); g.rotate(-0.04 + Math.sin(t * 2) * 0.03);
      ret(g, -18, -14, 36, 26, 8); pinta(g, "#a8b2c4"); ret(g, 12, -6, 34, 9, 3); pinta(g, "#3a3f4c"); circ(g, -6, -2, 5, m.cd < 0.1 ? "#ff4d5e" : "#7cf0ff", 2);
      g.restore();
    } else if (id === "arame") {
      g.strokeStyle = "#8a8f9a"; g.lineWidth = 4;
      for (let k = 0; k < 4; k++) { g.beginPath(); g.ellipse(-30 + k * 22, -22, 16, 20, 0, 0, Math.PI * 2); g.stroke(); }
      g.lineWidth = 3; g.strokeStyle = TINTA; g.beginPath(); g.moveTo(-50, -2); g.lineTo(52, -2); g.stroke();
      [-48, 50].forEach(function(px) { ret(g, px - 4, -48, 8, 48, 2); pinta(g, "#8a5a32", 2); });
    } else if (id === "minas") {
      elipse(g, 0, -4, 14, 6, "#5a5f4a", 3); circ(g, 0, -8, 3, Math.sin(t * 6 + m.k) > 0 ? "#ff4d5e" : "#5a2a2a", 0);
    }
    g.restore();
  }
  function esquadroes(g, B, t) {
    const z = C.zoom;
    B.esquadroes.forEach(function(e) {
      e.membros.forEach(function(m) {
        const wx = e.x + m.dx, x = telaX(wx); if (x < -150 || x > C.vw + 150) return;
        g.save(); g.translate(x, telaY(m.p)); g.scale(z * (e.id === "minas" ? 1 : 1), z);
        if (e.tipo === "soldado") soldado(g, e, m, t); else veiculo(g, e, m, t);
        // barra de vida pequena se machucado
        if (m.vivo && m.vida < m.max && e.carta.arma.tipo !== "mina") { const w = e.tipo === "veiculo" ? 90 : 34, y = e.tipo === "veiculo" ? -110 : -98; ret(g, -w / 2, y, w, 7, 3); g.fillStyle = "#2a2140"; g.fill(); ret(g, -w / 2 + 1, y + 1, (w - 2) * m.vida / m.max, 5, 2); g.fillStyle = m.vida / m.max > 0.4 ? "#5fd35f" : "#ff4d5e"; g.fill(); }
        g.restore();
      });
      if (e.selecionado) { g.strokeStyle = "#ffe066"; g.lineWidth = 3; g.setLineDash([8, 6]); g.beginPath(); g.ellipse(telaX(e.x), telaY(4), 50 * z, 14 * z, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }
    });
  }

  // ---------- zumbis ----------
  function zumbi(g, z, t) {
    const d = z.d, s = d.tam, comp = d.comp, passo = Math.sin(z.anima * 5), bate = z.batendo ? Math.sin(t * 10) : 0;
    const pele = z.pisca > 0 ? mistura(d.pele, "#ffffff", 0.55) : d.pele;
    g.save(); g.scale(s, s);
    if (z.giro) g.rotate(-z.giro);
    if (comp === "cao") {
      ret(g, -24, -30, 48, 20, 10); pinta(g, pele);
      g.lineCap = "round"; g.lineWidth = 6; g.strokeStyle = TINTA;
      g.beginPath(); g.moveTo(-16, -14); g.lineTo(-18 + passo * 6, 0); g.moveTo(14, -14); g.lineTo(16 - passo * 6, 0); g.stroke();
      circ(g, -26, -32, 13, pele); g.fillStyle = "#ff4d5e"; g.fillRect(-36, -28, 10, 4); circ(g, -29, -36, 3, "#ffe066", 0);
      g.restore(); return;
    }
    const rast = comp === "rastejante";
    if (rast) g.rotate(-1.25);
    // pernas
    if (!rast) { g.lineCap = "round"; g.strokeStyle = TINTA; g.lineWidth = 12; g.beginPath(); g.moveTo(-5, -28); g.lineTo(-6 + passo * 8, -2); g.moveTo(5, -28); g.lineTo(6 - passo * 8, -2); g.stroke(); g.strokeStyle = d.calca || "#444"; g.lineWidth = 8; g.stroke(); }
    // corpo
    const barriga = d.extra === "barriga";
    if (barriga) elipse(g, 0, -44, 22, 22, d.roupa); else { ret(g, -14, -60, 28, 34, 10); pinta(g, d.roupa); }
    if (d.extra === "numero") { g.fillStyle = "#ffffff"; g.font = "bold 14px sans-serif"; g.fillText("7", -4, -38); }
    if (d.extra === "avental") { ret(g, -12, -54, 24, 30, 4); pinta(g, "#ffffff", 2); }
    if (d.extra === "cinto") { g.fillStyle = "#ffcc33"; g.fillRect(-14, -34, 28, 6); }
    // braços esticados (batendo: balançam)
    g.lineCap = "round"; g.strokeStyle = TINTA; g.lineWidth = 10; g.beginPath(); g.moveTo(-6, -52); g.lineTo(-30 - bate * 6, -50 + bate * 8); g.moveTo(4, -50); g.lineTo(-26 + bate * 4, -42 - bate * 6); g.stroke();
    g.strokeStyle = pele; g.lineWidth = 6; g.stroke();
    // cabeça
    circ(g, -2, -72, 14, pele);
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(-8, -74, 4.5, 0, Math.PI * 2); g.arc(1, -76, 3.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = TINTA; g.beginPath(); g.arc(-9, -74, 2, 0, Math.PI * 2); g.arc(0, -76, 1.6, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(-12, -64); g.lineTo(-2, -66 + (d.extra === "boca" ? 6 : 0)); g.lineWidth = 3; g.strokeStyle = TINTA; g.stroke();
    if (d.extra === "boca") circ(g, -8, -63, 5, "#3a1020", 2);
    // chapéus
    const ch = d.chapeu;
    if (ch === "palha") { elipse(g, -2, -84, 22, 6, "#f0d270", 3); ret(g, -12, -96, 20, 12, 5); pinta(g, "#f0d270", 3); }
    else if (ch === "capacete" || ch === "bombeiro") { g.beginPath(); g.arc(-2, -78, 16, Math.PI, 0); pinta(g, ch === "bombeiro" ? "#ffcc33" : "#ffb02e", 3); }
    else if (ch === "quepe") { ret(g, -16, -92, 28, 10, 4); pinta(g, "#26304f", 3); }
    else if (ch === "elmo") { g.beginPath(); g.arc(-2, -76, 17, Math.PI, 0); pinta(g, "#5f7a3a", 3); }
    else if (ch === "faixa") { g.fillStyle = "#ff4d5e"; g.fillRect(-16, -82, 28, 5); }
    else if (ch === "bone") { g.beginPath(); g.arc(-2, -80, 14, Math.PI, 0); pinta(g, "#3f6fbf", 3); ret(g, -24, -82, 14, 5, 2); pinta(g, "#3f6fbf", 2); }
    else if (ch === "gorro") { g.beginPath(); g.arc(-2, -80, 14, Math.PI, 0); pinta(g, "#c0392b", 3); }
    else if (ch === "lanterna") { g.beginPath(); g.arc(-2, -80, 15, Math.PI, 0); pinta(g, "#ffcc33", 3); circ(g, -14, -84, 5, "#fff6c2", 2); }
    else if (ch === "capacete_choque") { g.beginPath(); g.arc(-2, -76, 17, Math.PI, 0); pinta(g, "#2c3e50", 3); ret(g, -20, -78, 12, 14, 3); g.fillStyle = "rgba(150,200,255,0.5)"; g.fill(); }
    else if (ch === "elmo_cavaleiro") { ret(g, -18, -90, 32, 30, 8); pinta(g, "#a8b2c4", 3); g.fillStyle = TINTA; g.fillRect(-16, -78, 24, 3); }
    else if (ch === "escafandro") { circ(g, -2, -72, 19, "#c98a3a", 3); circ(g, -6, -72, 9, "rgba(150,220,255,0.6)", 2); }
    else if (ch === "coroa") { g.beginPath(); g.moveTo(-14, -84); g.lineTo(-10, -98); g.lineTo(-4, -88); g.lineTo(2, -100); g.lineTo(6, -88); g.lineTo(12, -98); g.lineTo(12, -84); pinta(g, "#ffcc33", 3); }
    else if (ch === "capuz") { g.beginPath(); g.arc(-2, -72, 19, Math.PI * 0.9, Math.PI * 0.1); pinta(g, "#2c2c54", 3); }
    // acessórios
    const ex = d.extra;
    if (ex === "porta") { ret(g, -46, -82, 22, 80, 4); pinta(g, "#a0703f"); circ(g, -30, -42, 3, "#ffcc33", 0); }
    else if (ex === "escudo") { ret(g, -46, -84, 20, 82, 6); pinta(g, "rgba(170,200,230,0.85)"); }
    else if (ex === "barril") { ret(g, -40, -56, 26, 34, 6); pinta(g, "#d23b3b"); g.fillStyle = "#ffe066"; g.fillRect(-36, -44, 18, 6); }
    else if (ex === "machado" || ex === "picareta" || ex === "pa" || ex === "cajado") {
      g.lineWidth = 5; g.strokeStyle = "#7a5a3a"; g.beginPath(); g.moveTo(-26, -40); g.lineTo(-40, -78); g.stroke();
      if (ex === "machado") { ret(g, -50, -88, 16, 14, 3); pinta(g, "#c8cdd6", 3); } else if (ex === "cajado") circ(g, -41, -82, 7, "#b06bff", 3); else { ret(g, -46, -90, 12, 14, 3); pinta(g, "#c8cdd6", 3); }
    } else if (ex === "bolsa") { ret(g, 8, -50, 16, 18, 4); pinta(g, "#c48a52", 3); }
    else if (ex === "papo") circ(g, -10, -60, 8, "#d8f07a", 3);
    else if (ex === "gosma") { g.fillStyle = "#6fe08a"; g.beginPath(); g.arc(-12, -50, 6, 0, Math.PI * 2); g.arc(10, -30, 5, 0, Math.PI * 2); g.fill(); }
    else if (ex === "cabelo") { g.strokeStyle = "#e8e8f0"; g.lineWidth = 4; g.beginPath(); for (let k = 0; k < 5; k++) { g.moveTo(-8 + k * 4, -84); g.lineTo(-2 + k * 6, -54 + Math.sin(t * 4 + k) * 4); } g.stroke(); }
    else if (ex === "corrente") { g.strokeStyle = "#8a8f9a"; g.lineWidth = 5; g.beginPath(); g.moveTo(-14, -58); g.lineTo(14, -30); g.stroke(); }
    if (z.queima > 0) for (let k = 0; k < 3; k++) { const fy = -30 - k * 18 - ((t * 60 + k * 13) % 20); g.fillStyle = k % 2 ? "#ffb02e" : "#ff5d3a"; g.beginPath(); g.arc(-6 + k * 8, fy, 6 - k, 0, Math.PI * 2); g.fill(); }
    if (z.buff > 0) { g.strokeStyle = "#ff4d5e"; g.lineWidth = 2; g.beginPath(); g.moveTo(14, -70); g.lineTo(24, -76); g.moveTo(14, -60); g.lineTo(26, -60); g.stroke(); }
    g.restore();
  }
  function zumbis(g, B, t) {
    const z = C.zoom, lista = B.zumbis.slice().sort(function(a, b) { return a.p - b.p; });
    lista.forEach(function(zb) {
      const x = telaX(zb.x); if (x < -160 || x > C.vw + 160) return;
      g.save(); g.translate(x, telaY(zb.y + zb.p * 0.5)); g.scale(z, z);
      if (zb.sub) {   // cavando: terra levantando
        g.fillStyle = "rgba(60,36,20,0.6)"; g.beginPath(); g.ellipse(18, -10, 30, 16, 0, 0, Math.PI * 2); g.fill();
        for (let k = 0; k < 3; k++) circ(g, 30 + k * 10, -20 - ((t * 40 + k * 9) % 16), 4, "#7a5233", 0);
      }
      zumbi(g, zb, t);
      if (zb.chefe || zb.vida < zb.max) { const w = zb.chefe ? 140 : 40 * zb.d.tam, y = -100 * zb.d.tam - 14; ret(g, -w / 2, y, w, zb.chefe ? 12 : 6, 3); g.fillStyle = "#2a2140"; g.fill(); ret(g, -w / 2 + 1, y + 1, (w - 2) * Math.max(0, zb.vida / zb.max), zb.chefe ? 10 : 4, 2); g.fillStyle = zb.chefe ? "#b06bff" : "#ff4d5e"; g.fill(); }
      g.restore();
    });
  }

  // ---------- projéteis e aviões ----------
  function voos(g, B, t) {
    const z = C.zoom;
    B.voos.forEach(function(v) {
      if (v.t < 0) return;
      const p = Batalha.posVoo(v), x = telaX(p.x), y = telaY(p.y);
      if (v.tipo === "cuspe") circ(g, x, y, 9 * z, "#9ef07a", 3 * z);
      else if (v.tipo === "granada") circ(g, x, y, 7 * z, "#3d5a2a", 2 * z);
      else if (v.tipo === "canhao") circ(g, x, y, 8 * z, "#2b2b3a", 0);
      else {
        const dx = v.para.x - v.de.x, dy = v.para.y - v.de.y, ang = Math.atan2(dy, dx) + (v.arco ? (0.5 - p.k) * 1.2 : 0);
        g.save(); g.translate(x, y); g.rotate(ang); g.scale(z, z);
        g.fillStyle = "rgba(255,180,80,0.8)"; g.beginPath(); g.moveTo(-18, 0); g.lineTo(-36 - Math.random() * 10, -4); g.lineTo(-36 - Math.random() * 10, 4); g.fill();
        ret(g, -18, -5, v.tipo === "missil" ? 46 : 26, 10, 4); pinta(g, v.tipo === "missil" || v.tipo === "obus" ? "#c8cdd6" : "#ff4d5e", 3);
        g.restore();
        if (Math.random() < 0.5) particula(p.x, p.y, "fumaca");
      }
    });
    B.aereos.forEach(function(a) {
      const x = telaX(a.x), y = telaY(a.y);
      g.save(); g.translate(x, y); g.scale(z, z);
      if (a.tipo === "heli") {
        if (a.vx < 0) g.scale(-1, 1);
        ret(g, -60, -10, 100, 40, 18); pinta(g, "#5f7a3a"); ret(g, 30, 0, 70, 12, 5); pinta(g, "#5f7a3a");
        ret(g, -50, -2, 30, 18, 6); pinta(g, "#7cf0ff", 3);
        g.lineWidth = 6; g.strokeStyle = TINTA; const r = Math.sin(t * 50) * 90; g.beginPath(); g.moveTo(-r, -22); g.lineTo(r, -22); g.stroke();
      } else {
        ret(g, -80, -14, 160, 28, 14); pinta(g, "#8a94a6"); g.beginPath(); g.moveTo(-10, 0); g.lineTo(-40, 40); g.lineTo(10, 40); g.lineTo(20, 0); pinta(g, "#a8b2c4");
        ret(g, 50, -10, 20, 12, 5); pinta(g, "#7cf0ff", 3);
      }
      g.restore();
    });
  }

  // ---------- efeitos ----------
  function particula(x, y, tipo, extra) {
    if (fx.length > 500) fx.shift();
    const p = { x: x, y: y, tipo: tipo, t: 0, vida: 0.6, vx: 0, vy: 0, r: 10 };
    if (tipo === "fumaca") { p.vida = 0.8; p.vx = aleatorio(-20, 20); p.vy = aleatorio(-50, -20); p.r = aleatorio(6, 12); }
    if (tipo === "poeira") { p.vida = 0.7; p.vx = aleatorio(-80, 80); p.vy = aleatorio(-120, -40); p.r = aleatorio(6, 14); }
    if (tipo === "gosma") { p.vida = 0.9; p.vx = aleatorio(-160, 160); p.vy = aleatorio(-320, -80); p.r = aleatorio(4, 9); p.grav = 900; }
    if (tipo === "faisca") { p.vida = 0.35; p.vx = aleatorio(-200, 200); p.vy = aleatorio(-260, -40); p.r = 3; p.grav = 600; }
    if (tipo === "pedaco") { p.vida = 1; p.vx = aleatorio(-220, 220); p.vy = aleatorio(-420, -160); p.r = aleatorio(5, 10); p.grav = 1000; p.giro = aleatorio(-10, 10); p.cor = extra; }
    Object.assign(p, typeof extra === "object" ? extra : {});
    p.chao = p.y <= 0 ? 0 : p.y + 50;   // o que cai para no chão (ou no fundo da fábrica)
    fx.push(p);
  }
  function efeitos(g, dt) {
    const z = C.zoom;
    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i]; p.t += dt; if (p.t >= p.vida) { fx.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; if (p.grav) p.vy += p.grav * dt;
      if (p.grav && p.y > p.chao) { p.y = p.chao; p.vy *= -0.3; p.vx *= 0.6; }
      const k = p.t / p.vida, x = telaX(p.x), y = telaY(p.y);
      if (x < -100 || x > C.vw + 100) continue;
      if (p.tipo === "fumaca" || p.tipo === "poeira") { g.globalAlpha = (1 - k) * 0.7; circ(g, x, y, p.r * (1 + k * 1.5) * z, p.tipo === "fumaca" ? "#b8b8c8" : "#c9a679", 0); }
      else if (p.tipo === "gosma") { g.globalAlpha = 1 - k; circ(g, x, y, p.r * z, "#7fe05a", 0); }
      else if (p.tipo === "faisca") { g.globalAlpha = 1 - k; circ(g, x, y, p.r * z, "#ffe066", 0); }
      else if (p.tipo === "pedaco") { g.globalAlpha = 1 - k; g.save(); g.translate(x, y); g.rotate(p.t * p.giro); ret(g, -p.r * z, -p.r * z * 0.6, p.r * 2 * z, p.r * 1.2 * z, 2); g.fillStyle = p.cor || "#8a8f9a"; g.fill(); g.restore(); }
      else if (p.tipo === "explosao") {
        g.globalAlpha = 1 - k; circ(g, x, y, p.r * (0.4 + k * 0.9) * z, k < 0.3 ? "#fff6c2" : "#ffb02e", 0);
        g.globalAlpha = (1 - k) * 0.8; g.lineWidth = 6 * z * (1 - k); g.strokeStyle = "#ff7a2e"; g.beginPath(); g.arc(x, y, p.r * (0.6 + k * 1.2) * z, 0, Math.PI * 2); g.stroke();
      } else if (p.tipo === "flash") { g.globalAlpha = 1 - k; circ(g, x, y, p.r * z, "#fff3a0", 0); }
      else if (p.tipo === "rastro") { g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = p.cor || "#fff3a0"; g.lineWidth = 2.5 * z; g.beginPath(); g.moveTo(x, y); g.lineTo(telaX(p.x2), telaY(p.y2)); g.stroke(); }
      else if (p.tipo === "chama") { g.globalAlpha = (1 - k) * 0.9; const xx = telaX(p.x + p.ate * k); circ(g, xx, telaY(p.y - k * 20), (8 + k * 18) * z, k < 0.4 ? "#ffe066" : "#ff7a2e", 0); }
      else if (p.tipo === "texto") { g.globalAlpha = 1 - k * k; g.font = "bold " + Math.round(p.r * z) + "px system-ui, sans-serif"; g.textAlign = "center"; g.lineWidth = 5 * z; g.strokeStyle = TINTA; g.strokeText(p.texto, x, y - k * 50 * z); g.fillStyle = p.cor || "#ffe066"; g.fillText(p.texto, x, y - k * 50 * z); g.textAlign = "left"; }
      else if (p.tipo === "anel") { g.globalAlpha = 1 - k; g.strokeStyle = p.cor || "#ff4d5e"; g.lineWidth = 5 * z; g.beginPath(); g.arc(x, y, p.r * (0.3 + k) * z, 0, Math.PI * 2); g.stroke(); }
      else if (p.tipo === "zumbiVoando") { g.globalAlpha = 1 - k * 0.5; g.save(); g.translate(x, y); g.scale(z, z); g.rotate(p.t * 9); zumbi(g, { d: ZUMBI[p.id], anima: 0, batendo: false, pisca: 0, queima: 0, buff: 0, giro: 0 }, 0); g.restore(); }
    }
    g.globalAlpha = 1;
  }
  // balões de fala em cima de um soldado
  function desenharFalas(g, B, dt) {
    const z = C.zoom;
    for (let i = falas.length - 1; i >= 0; i--) {
      const f = falas[i]; f.t += dt; if (f.t > 2.4) { falas.splice(i, 1); continue; }
      const e = B.esquadroes.filter(function(o) { return o.uid === f.uid; })[0]; if (!e) { falas.splice(i, 1); continue; }
      const m = e.membros.filter(function(mm) { return mm.k === f.k; })[0] || e.membros[0]; if (!m) continue;
      const x = telaX(e.x + m.dx), y = telaY(m.p - (e.tipo === "veiculo" ? 120 : 108)), tam = Math.max(13, 17 * z);
      g.font = "bold " + Math.round(tam) + "px system-ui, sans-serif";
      const w = g.measureText(f.texto).width + 18, h = tam + 14, sobe = Math.min(1, f.t * 6);
      g.globalAlpha = f.t > 2 ? (2.4 - f.t) / 0.4 : 1;
      g.save(); g.translate(x, y - (1 - sobe) * 10);
      ret(g, -w / 2, -h, w, h, 10); g.fillStyle = "#ffffff"; g.fill(); g.lineWidth = 3; g.strokeStyle = TINTA; g.stroke();
      g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, 10); g.lineTo(6, 0); g.fillStyle = "#ffffff"; g.fill();
      g.fillStyle = TINTA; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(f.texto, 0, -h / 2 + 1); g.textAlign = "left"; g.textBaseline = "alphabetic";
      g.restore(); g.globalAlpha = 1;
    }
  }

  // ---------- eventos do motor -> efeitos e som ----------
  function eventos(B) {
    B.eventos.forEach(function(e) {
      switch (e.t) {
        case "tiro":
          particula(e.x + 30, -44 + e.p, "flash", { r: e.veiculo ? 16 : 10, vida: 0.06 });
          particula(e.x + 30, -44 + e.p, "rastro", { x2: e.x2, y2: e.y2, vida: 0.07, cor: e.forte ? "#ffffff" : "#fff3a0" });
          Som.tocar(e.forte ? "tiroForte" : e.veiculo ? "metralha" : "tiro"); break;
        case "tiroHeli": particula(e.x, e.y, "rastro", { x2: e.x2, y2: -30, vida: 0.06 }); Som.tocar("metralha"); break;
        case "canhao": particula(e.x + 100, -60, "flash", { r: 34, vida: 0.12 }); for (let k = 0; k < 5; k++) particula(e.x + 100, -60, "fumaca"); C.tremor = Math.max(C.tremor, 0.25); Som.tocar("canhao"); break;
        case "foguete": case "salva": particula(e.x - 20, -50, "fumaca"); particula(e.x - 30, -50, "fumaca"); Som.tocar("foguete"); break;
        case "lanca": Som.tocar("lanca"); break;
        case "chama": particula(e.x + 30, -42 + e.p, "chama", { ate: e.ate, vida: 0.45 }); Som.tocar("chama"); break;
        case "explosao":
          particula(e.x, e.y - 10, "explosao", { r: e.raio * 1.1, vida: 0.45 });
          for (let k = 0; k < 6; k++) particula(e.x + aleatorio(-e.raio / 2, e.raio / 2), e.y - 10, k % 2 ? "fumaca" : "poeira");
          C.tremor = Math.max(C.tremor, e.grande ? 0.45 : 0.25); Som.tocar(e.grande ? "explosaoGrande" : "explosao"); vibrar(e.grande ? 40 : 15); break;
        case "morte":
          for (let k = 0; k < 7; k++) particula(e.x, e.y - 40 * e.tam, "gosma");
          particula(e.x, e.y - 30 * e.tam, "fumaca", { r: 18 * e.tam, vida: 0.7 }); particula(e.x, e.y - 30 * e.tam, "poeira");
          if (e.chefe) { for (let k = 0; k < 12; k++) particula(e.x, -80, "explosao", { r: 120, vida: 0.6, x: e.x + aleatorio(-120, 120), y: aleatorio(-200, 0) }); C.tremor = 0.8; Som.tocar("vitoria"); }
          else Som.tocar("morte");
          break;
        case "voou": particula(e.x, -40, "zumbiVoando", { id: e.id, vx: 260, vy: -600, grav: 1100, vida: 1.1 }); break;
        case "golpeMuro": { const m = B.muros.filter(function(mm) { return mm.x === e.x; })[0]; if (m) m.golpe = 0.12; particula(e.x + 30, -aleatorio(30, 120), "poeira"); Som.tocar("golpe"); break; }
        case "muroCaiu":
          for (let k = 0; k < 18; k++) particula(e.x + aleatorio(-40, 40), -aleatorio(20, 140), "pedaco", e.camada === 0 ? "#b07a45" : e.camada === 1 ? "#d9c18c" : "#b8bec8");
          for (let k = 0; k < 8; k++) particula(e.x, -60, "poeira");
          particula(e.x - 120, -200, "texto", { texto: "+" + fmt(e.bonus), r: 40, cor: "#ffe066", vida: 1.8 });
          C.tremor = 0.7; Som.tocar("muroCaiu"); vibrar(80); break;
        case "gosma": for (let k = 0; k < 5; k++) particula(e.x, e.y, "gosma"); Som.tocar("gosma"); break;
        case "cospe": Som.tocar("cospe"); break;
        case "grito": particula(e.x, -80, "anel", { r: 240, vida: 0.6, cor: "#ff4d5e" }); Som.tocar("grito"); break;
        case "rugido": particula(e.x, -120, "anel", { r: 300, vida: 0.7, cor: "#b06bff" }); C.tremor = 0.4; Som.tocar("rugido"); break;
        case "necro": particula(e.x, -100, "anel", { r: 260, vida: 0.8, cor: "#b06bff" }); Som.tocar("rugido"); break;
        case "arremesso": Som.tocar("rugido"); break;
        case "chefe": Som.tocar("rugido"); C.tremor = 0.5; break;
        case "caiu": particula(e.x, 0, "poeira"); particula(e.x, 0, "poeira"); break;
        case "saiDoChao": for (let k = 0; k < 6; k++) particula(e.x, 0, "poeira"); Som.tocar("golpe"); break;
        case "baixa": particula(e.x, -40, "fumaca", { r: e.veiculo ? 30 : 14, vida: 1 }); if (e.veiculo) { particula(e.x, -40, "explosao", { r: 90, vida: 0.5 }); Som.tocar("explosaoGrande"); } else Som.tocar("baixa"); break;
        case "cura": particula(e.x, -80, "texto", { texto: "+", r: 22, cor: "#3ccf6e", vida: 0.8 }); break;
        case "recarrega": Som.tocar("recarga"); break;
        case "superaqueceu": for (let k = 0; k < 4; k++) particula(e.x + 30, -50, "fumaca", { r: 8 }); Som.tocar("chiado"); break;
        case "reforco": for (let k = 0; k < 6; k++) particula(e.x, -aleatorio(20, 140), "faisca"); particula(e.x, -180, "texto", { texto: "+", r: 40, cor: "#7cf0ff" }); Som.tocar("reforco"); break;
        case "suprimentos": particula(e.x, -220, "texto", { texto: "+" + e.valor, r: 38, cor: "#ffe066", vida: 1.6 }); Som.tocar("moeda"); break;
        case "carta": for (let k = 0; k < 6; k++) particula(e.x, -20, "poeira"); Som.tocar("carta"); break;
        case "fabrica": particula(e.x, Batalha.FAB_Y - 60, "texto", { texto: "+", r: 40, cor: "#ffe066" }); Som.tocar("reforco"); break;
        case "fabricaCaiu": for (let k = 0; k < 10; k++) particula(e.x, Batalha.FAB_Y, "pedaco", "#ffb02e"); particula(e.x, Batalha.FAB_Y, "explosao", { r: 100 }); Som.tocar("explosaoGrande"); break;
        case "fala": falas.push({ uid: e.uid, k: e.k, texto: t(e.chave), t: 0 }); break;
        case "suporte": Som.tocar(e.id === "helicoptero" ? "heli" : e.id === "bombardeio" ? "aviao" : "apito"); break;
        case "arameCaiu": particula(e.x, -20, "poeira"); break;
      }
    });
    B.eventos.length = 0;
  }

  // ---------- quadro ----------
  let tempo = 0;
  function desenhar(g, B, dt) {
    tempo += dt;
    layout();
    // câmera: segue o alvo suavemente; parada há um tempo, vai mostrando a frente dos zumbis
    if (C.livre > 0) C.livre -= dt;
    C.x += (C.alvoX - C.x) * Math.min(1, dt * 6);
    let tx = 0, ty = 0; if (C.tremor > 0) { C.tremor -= dt; tx = aleatorio(-1, 1) * 10 * C.tremor; ty = aleatorio(-1, 1) * 8 * C.tremor; }
    g.save(); g.translate(tx, ty);
    fundo(g, tempo);
    if (B) {
      fabricas(g, B, tempo); base(g, tempo); muros(g, B, tempo);
      if (Cena.marcarVagas) marcarVagas(g, B);
      esquadroes(g, B, tempo); zumbis(g, B, tempo); voos(g, B, tempo);
      eventos(B); efeitos(g, dt); desenharFalas(g, B, dt);
      B.muros.forEach(function(m) { if (m.golpe > 0) m.golpe -= dt; });
    }
    g.restore();
  }
  function marcarVagas(g, B) {
    const z = C.zoom, lugar = Cena.marcarVagas;
    (lugar === "frente" ? Batalha.vagasFrente() : Batalha.vagasAtras()).forEach(function(x) {
      const sx = telaX(x); g.strokeStyle = "rgba(255,230,102,0.8)"; g.lineWidth = 3; g.setLineDash([6, 6]);
      g.beginPath(); g.ellipse(sx, telaY(4), 30 * z, 10 * z, 0, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
    });
  }
  // o esquadrão debaixo do dedo/mouse (para arrastar)
  function esquadraoEm(sx, sy) {
    const B = Batalha.B; if (!B) return null;
    const wx = mundoX(sx), wy = mundoY(sy); let melhor = null, dm = 1e9;
    B.esquadroes.forEach(function(e) {
      if (e.lugar === "muro" || e.carta.arma.tipo === "mina") return;
      e.membros.forEach(function(m) { const d = Math.abs(e.x + m.dx - wx); if (m.vivo && d < 50 && wy > -130 && wy < 30 && d < dm) { dm = d; melhor = e; } });
    });
    return melhor;
  }
  function vagaPerto(lugar, sx) {
    const wx = mundoX(sx), l = lugar === "frente" ? Batalha.vagasFrente() : Batalha.vagasAtras();
    let melhor = null, dm = 1e9; l.forEach(function(v) { const d = Math.abs(v - wx); if (d < dm) { dm = d; melhor = v; } });
    return dm < 120 ? melhor : null;
  }
  return { desenhar: desenhar, reservar: reservar, olhar: olhar, rolar: rolar, esquadraoEm: esquadraoEm, vagaPerto: vagaPerto,
    mundoX: mundoX, mundoY: mundoY, telaX: telaX, telaY: telaY, larguraVista: larguraVista, marcarVagas: null,
    get cam() { return C; }, limparEfeitos: function() { fx.length = 0; falas.length = 0; } };
})();
