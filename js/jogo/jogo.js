"use strict";

// =========================
// JOGO DE EXEMPLO (troque este arquivo pela ideia nova; mantenha a mesma "cara" para o main.js):
//   Jogo.carregar(progresso) -> Promise (baixar imagens/sons; progresso(0..1) enche a barra)
//   Jogo.nova()  Jogo.passo(dt)  Jogo.desenhar(ctx)  Jogo.reviver()
//   Jogo.vivo, Jogo.pontos, Jogo.podeReviver
//   Avisos.avisar("pontos", n) atualiza o placar; Avisos.avisar("fimDeJogo") abre a tela de fim.
// O exemplo: pegue as estrelas e fuja das bolas vermelhas. Mexe com setas/WASD, analógico do controle, joystick de
// toque ou arrastando o mouse/dedo; acao1 (Espaço, A, botão A) dá um impulso. Serve para testar a base inteira.
// =========================
const Jogo = (function() {
  const j = { vivo: false, pontos: 0, podeReviver: false, tempo: 0, x: 0, y: 0, vx: 0, vy: 0, impulso: 0, recarga: 0, invencivel: 0,
    estrelas: [], inimigos: [], proxInimigo: 0 };
  const RAIO = 26, VEL = 420;

  function carregar(progresso) {
    // aqui entram as imagens e sons do jogo novo (Promise.all de Som.carregar, imagens etc.)
    progresso(1);
    return Promise.resolve();
  }
  function centro() { const s = Visor.seguro; return { x: s.x + s.w / 2, y: s.y + s.h / 2 }; }
  function novaEstrela() { const s = Visor.seguro; j.estrelas.push({ x: aleatorio(s.x + 60, s.x + s.w - 60), y: aleatorio(s.y + 110, s.y + s.h - 60), fase: Math.random() * 6 }); }
  function novoInimigo() {
    const lado = Math.floor(Math.random() * 4), L = Visor.largura, A = Visor.altura;
    const x = lado === 0 ? -30 : lado === 1 ? L + 30 : aleatorio(0, L), y = lado === 2 ? -30 : lado === 3 ? A + 30 : aleatorio(0, A);
    const a = Math.atan2(j.y - y, j.x - x) + aleatorio(-0.5, 0.5), v = 150 + Math.min(260, j.tempo * 4);
    j.inimigos.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: aleatorio(16, 30) });
  }
  function nova() {
    const c = centro();
    Object.assign(j, { vivo: true, pontos: 0, podeReviver: true, tempo: 0, x: c.x, y: c.y, vx: 0, vy: 0, impulso: 0, recarga: 0, invencivel: 0, estrelas: [], inimigos: [], proxInimigo: 2 });
    for (let k = 0; k < 3; k++) novaEstrela();
    Avisos.avisar("pontos", 0);
  }
  function reviver() { j.vivo = true; j.podeReviver = false; j.invencivel = 3; j.inimigos.length = 0; j.proxInimigo = 2; }

  function passo(dt) {
    if (!j.vivo) return;
    j.tempo += dt; j.recarga = Math.max(0, j.recarga - dt); j.impulso = Math.max(0, j.impulso - dt); j.invencivel = Math.max(0, j.invencivel - dt);
    let e = Entrada.eixo(); const p = Entrada.ponteiro;
    if (p.baixo && Math.hypot(e.x, e.y) < 0.1) {   // mouse/dedo segurando: vai até o ponteiro
      const dx = p.x - j.x, dy = p.y - j.y, d = Math.hypot(dx, dy);
      e = d > 8 ? { x: dx / Math.max(d, 60), y: dy / Math.max(d, 60) } : { x: 0, y: 0 };
    }
    if (Entrada.apertou("acao1") && j.recarga <= 0) { j.impulso = 0.18; j.recarga = 0.8; Som.tocar("confirmar"); }
    const v = VEL * (j.impulso > 0 ? 2.6 : 1);
    j.vx = lerp(j.vx, e.x * v, Math.min(1, dt * 14)); j.vy = lerp(j.vy, e.y * v, Math.min(1, dt * 14));
    j.x = limitar(j.x + j.vx * dt, RAIO, Visor.largura - RAIO); j.y = limitar(j.y + j.vy * dt, RAIO, Visor.altura - RAIO);
    for (let i = j.estrelas.length - 1; i >= 0; i--) {
      const s = j.estrelas[i];
      if (Math.hypot(s.x - j.x, s.y - j.y) < RAIO + 22) { j.estrelas.splice(i, 1); novaEstrela(); j.pontos++; Avisos.avisar("pontos", j.pontos); Som.tocar("moeda"); vibrar(8); }
    }
    j.proxInimigo -= dt;
    if (j.proxInimigo <= 0) { novoInimigo(); j.proxInimigo = Math.max(0.45, 1.8 - j.tempo * 0.02); }
    for (let i = j.inimigos.length - 1; i >= 0; i--) {
      const m = j.inimigos[i]; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.x < -80 || m.y < -80 || m.x > Visor.largura + 80 || m.y > Visor.altura + 80) { j.inimigos.splice(i, 1); continue; }
      if (j.invencivel <= 0 && Math.hypot(m.x - j.x, m.y - j.y) < RAIO + m.r - 4) {
        j.vivo = false; Som.tocar("fim"); vibrar(120);
        const d = Save.dados; d.partidas++; if (j.pontos > d.recorde) d.recorde = j.pontos; Save.salvar();
        Avisos.avisar("fimDeJogo", { pontos: j.pontos });
        return;
      }
    }
  }

  function desenhar(g) {
    const L = Visor.largura, A = Visor.altura;
    g.fillStyle = "#1b1530"; g.fillRect(0, 0, L, A);
    g.strokeStyle = "rgba(255,255,255,0.05)"; g.lineWidth = 2;
    for (let x = 0; x < L; x += 80) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, A); g.stroke(); }
    for (let y = 0; y < A; y += 80) { g.beginPath(); g.moveTo(0, y); g.lineTo(L, y); g.stroke(); }
    const t = performance.now() / 1000;
    j.estrelas.forEach(function(s) { g.fillStyle = "#ffcc33"; g.beginPath(); g.arc(s.x, s.y + Math.sin(t * 3 + s.fase) * 5, 16, 0, Math.PI * 2); g.fill(); });
    j.inimigos.forEach(function(m) { g.fillStyle = "#ff4d5e"; g.beginPath(); g.arc(m.x, m.y, m.r, 0, Math.PI * 2); g.fill(); });
    if (j.vivo || j.pontos || j.tempo) {
      g.globalAlpha = j.invencivel > 0 && Math.floor(t * 10) % 2 ? 0.4 : 1;
      g.fillStyle = j.impulso > 0 ? "#ffffff" : "#4da3ff"; g.beginPath(); g.arc(j.x, j.y, RAIO, 0, Math.PI * 2); g.fill();
      g.globalAlpha = 1;
    }
  }
  return { carregar: carregar, nova: nova, passo: passo, desenhar: desenhar, reviver: reviver,
    get vivo() { return j.vivo; }, get pontos() { return j.pontos; }, get podeReviver() { return j.podeReviver; }, _estado: j };
})();
