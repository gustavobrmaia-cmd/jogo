"use strict";

// =========================
// ENTRADA: teclado, mouse, toque e controle de videogame viram as mesmas AÇÕES.
//   Entrada.segurando("direita")  -> está apertado agora
//   Entrada.apertou("acao1")      -> apertou (uma vez só; fica guardado até o próximo passo de lógica, main.js chama consumir())
//   Entrada.eixo()                -> {x, y} de -1 a 1 (setas/WASD, analógico/direcional do controle, joystick de toque)
//   Entrada.ponteiro              -> {x, y} em unidades lógicas, .baixo, .apertou (mouse ou dedo no canvas)
//   Entrada.dispositivo           -> "teclado" | "mouse" | "toque" | "controle" (o último usado: mostrar a dica certa)
// Regras do Poki que ficam aqui: setas/espaço não rolam a página de fora; roda do mouse também não;
// nada de entrada durante anúncio (Avisos "anuncio").
// Para mudar as teclas de um jogo: edite TECLAS e BOTOES_CONTROLE.
// =========================
const Entrada = (function() {
  const ACOES = ["cima", "baixo", "esquerda", "direita", "confirmar", "voltar", "pausa", "acao1", "acao2"];
  const TECLAS = {
    ArrowUp: ["cima"], KeyW: ["cima"], ArrowDown: ["baixo"], KeyS: ["baixo"], ArrowLeft: ["esquerda"], KeyA: ["esquerda"],
    ArrowRight: ["direita"], KeyD: ["direita"], Enter: ["confirmar"], NumpadEnter: ["confirmar"], Space: ["confirmar", "acao1"],
    Escape: ["voltar", "pausa"], Backspace: ["voltar"], KeyP: ["pausa"], KeyJ: ["acao1"], KeyZ: ["acao1"], KeyK: ["acao2"], KeyX: ["acao2"],
    ShiftLeft: ["acao2"], ShiftRight: ["acao2"]
  };
  // controle no "mapeamento padrão" (Xbox/PlayStation/Switch Pro no navegador): 0=A 1=B 2=X 3=Y 8=Select 9=Start 12-15=direcional
  const BOTOES_CONTROLE = { 0: ["confirmar", "acao1"], 1: ["voltar", "acao2"], 2: ["acao2"], 3: ["acao1"], 8: ["voltar"], 9: ["pausa"],
    12: ["cima"], 13: ["baixo"], 14: ["esquerda"], 15: ["direita"] };
  const ZONA_MORTA = 0.25;
  const PREVINE = { ArrowUp: 1, ArrowDown: 1, ArrowLeft: 1, ArrowRight: 1, Space: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1 };

  const teclas = {}, toqueBotoes = {}, agora = {}, antes = {}, borda = {};
  const novas = {};   // apertos desde o último quadro: um toque mais curto que um quadro (celular lento) também conta
  const joy = { ativo: false, id: -1, x: 0, y: 0 }, controle = { x: 0, y: 0, botoes: {} };
  const ponteiro = { x: 0, y: 0, px: 0, py: 0, baixo: false, apertou: false, id: -1 };   // px,py: onde o dedo encostou (x,y já pode ter andado até o quadro seguinte)
  let bloqueado = false, dispositivo = "mouse", apertouPonteiro = false;

  function usou(d) {
    if (d === dispositivo) return;
    dispositivo = d;
    document.body.classList.toggle("navegando", d === "teclado" || d === "controle");
    Avisos.avisar("dispositivo", d);
  }
  function limpar() {
    Object.keys(teclas).forEach(function(k) { delete teclas[k]; });
    Object.keys(toqueBotoes).forEach(function(k) { delete toqueBotoes[k]; });
    ACOES.forEach(function(a) { novas[a] = borda[a] = false; });
    joy.ativo = false; joy.x = joy.y = 0; ponteiro.baixo = false; ponteiro.apertou = apertouPonteiro = false; moverPino();
    document.querySelectorAll(".btnToque.apertado").forEach(function(b) { b.classList.remove("apertado"); });
  }
  Avisos.ao("anuncio", function(sim) { bloqueado = sim; limpar(); });
  window.addEventListener("blur", limpar);

  // ---- teclado ----
  window.addEventListener("keydown", function(e) {
    if (PREVINE[e.code]) e.preventDefault();   // a página de fora não rola (e lista/barra das configurações: Telas cuida)
    if (e.code === "Enter" || e.code === "Space") e.preventDefault();   // botão com foco não "clica" sozinho (Telas cuida)
    if (bloqueado || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!e.repeat) (TECLAS[e.code] || []).forEach(function(a) { novas[a] = true; });
    teclas[e.code] = true; usou("teclado");
  }, { capture: true });
  window.addEventListener("keyup", function(e) { delete teclas[e.code]; }, { capture: true });
  window.addEventListener("wheel", function(e) { e.preventDefault(); }, { passive: false });
  window.addEventListener("contextmenu", function(e) { e.preventDefault(); });

  // ---- mouse e dedo no canvas ----
  const cv = Visor.canvas;
  cv.addEventListener("pointerdown", function(e) {
    if (bloqueado) return;
    usou(e.pointerType === "touch" ? "toque" : "mouse");
    const p = Visor.paraLogico(e.clientX, e.clientY);
    ponteiro.x = ponteiro.px = p.x; ponteiro.y = ponteiro.py = p.y; ponteiro.baixo = true; ponteiro.id = e.pointerId; apertouPonteiro = true;
    try { cv.setPointerCapture(e.pointerId); } catch (er) { /* nada */ }
  });
  cv.addEventListener("pointermove", function(e) {
    if (e.pointerType === "mouse") usou("mouse");
    if (ponteiro.baixo && e.pointerId !== ponteiro.id) return;
    const p = Visor.paraLogico(e.clientX, e.clientY); ponteiro.x = p.x; ponteiro.y = p.y;
  });
  function soltarPonteiro(e) { if (e.pointerId === ponteiro.id) ponteiro.baixo = false; }
  cv.addEventListener("pointerup", soltarPonteiro); cv.addEventListener("pointercancel", soltarPonteiro);
  window.addEventListener("pointerdown", function(e) { if (e.pointerType === "touch") usou("toque"); else if (e.pointerType === "mouse") usou("mouse"); }, { capture: true, passive: true });

  // ---- controles de toque na tela (joystick + botões; aparecem em celular e tablet) ----
  const elJoy = el("joy"), pino = el("joyPino");
  function moverPino() { if (pino) pino.style.transform = "translate(" + (joy.x * 70) + "%," + (joy.y * 70) + "%)"; }
  function joyEm(e) {
    const r = elJoy.getBoundingClientRect(), raio = r.width / 2;
    let x = (e.clientX - r.left - raio) / raio, y = (e.clientY - r.top - raio) / raio; const d = Math.hypot(x, y);
    if (d > 1) { x /= d; y /= d; }
    joy.x = x; joy.y = y; moverPino();
  }
  if (elJoy) {
    elJoy.addEventListener("pointerdown", function(e) { if (bloqueado) return; e.preventDefault(); usou("toque"); joy.ativo = true; joy.id = e.pointerId; try { elJoy.setPointerCapture(e.pointerId); } catch (er) { /* nada */ } joyEm(e); });
    elJoy.addEventListener("pointermove", function(e) { if (joy.ativo && e.pointerId === joy.id) joyEm(e); });
    const solta = function(e) { if (e.pointerId === joy.id) { joy.ativo = false; joy.x = joy.y = 0; moverPino(); } };
    elJoy.addEventListener("pointerup", solta); elJoy.addEventListener("pointercancel", solta);
  }
  document.querySelectorAll(".btnToque").forEach(function(b) {
    const acao = b.dataset.botao;
    b.addEventListener("pointerdown", function(e) { if (bloqueado) return; e.preventDefault(); usou("toque"); toqueBotoes[acao] = novas[acao] = true; b.classList.add("apertado"); vibrar(10); try { b.setPointerCapture(e.pointerId); } catch (er) { /* nada */ } });
    const solta = function() { delete toqueBotoes[acao]; b.classList.remove("apertado"); };
    b.addEventListener("pointerup", solta); b.addEventListener("pointercancel", solta);
  });

  // ---- controle de videogame (Gamepad API: lido a cada quadro) ----
  function lerControle() {
    controle.x = controle.y = 0; controle.botoes = {};
    const lista = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < (lista ? lista.length : 0); i++) {
      const g = lista[i]; if (!g || !g.connected) continue;
      const ax = g.axes[0] || 0, ay = g.axes[1] || 0;
      if (Math.hypot(ax, ay) > ZONA_MORTA) { controle.x += ax; controle.y += ay; usou("controle"); }
      g.buttons.forEach(function(b, k) { if (b && (b.pressed || b.value > 0.5) && BOTOES_CONTROLE[k]) { controle.botoes[k] = true; usou("controle"); } });
    }
    controle.x = limitar(controle.x, -1, 1); controle.y = limitar(controle.y, -1, 1);
  }

  // ---- uma vez por quadro (main.js): junta tudo e calcula o que foi apertado agora ----
  function atualizar() {
    lerControle();
    ACOES.forEach(function(a) { antes[a] = agora[a]; agora[a] = false; });
    if (!bloqueado) {
      Object.keys(teclas).forEach(function(k) { (TECLAS[k] || []).forEach(function(a) { agora[a] = true; }); });
      Object.keys(controle.botoes).forEach(function(k) { BOTOES_CONTROLE[k].forEach(function(a) { agora[a] = true; }); });
      Object.keys(toqueBotoes).forEach(function(a) { agora[a] = true; });
      const ex = controle.x + joy.x, ey = controle.y + joy.y;
      if (ex < -0.5) agora.esquerda = true; if (ex > 0.5) agora.direita = true; if (ey < -0.5) agora.cima = true; if (ey > 0.5) agora.baixo = true;
    }
    // o aperto fica guardado até consumir(): em tela de 120 Hz há quadros sem passo de lógica, e o toque não pode se perder neles
    ACOES.forEach(function(a) {
      if (novas[a] && !bloqueado) { agora[a] = true; borda[a] = true; } else if (agora[a] && !antes[a]) borda[a] = true;
      novas[a] = false; if (bloqueado) borda[a] = false;
    });
    if (apertouPonteiro) ponteiro.apertou = true;
    if (bloqueado) ponteiro.apertou = false;
    apertouPonteiro = false;
  }
  // depois do 1º passo de lógica (ou no fim do quadro, fora do jogo): o "apertou" não conta duas vezes
  function consumir() { ACOES.forEach(function(a) { borda[a] = false; }); ponteiro.apertou = false; }
  function eixo() {
    if (bloqueado) return { x: 0, y: 0 };
    let x = (agora.direita ? 1 : 0) - (agora.esquerda ? 1 : 0), y = (agora.baixo ? 1 : 0) - (agora.cima ? 1 : 0);
    const ax = controle.x + joy.x, ay = controle.y + joy.y;   // analógico/joystick: intensidade proporcional
    if (Math.hypot(ax, ay) > 0.15) { x = ax; y = ay; }
    const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
    return { x: x, y: y };
  }
  return { atualizar: atualizar, consumir: consumir, eixo: eixo, limpar: limpar, ACOES: ACOES,
    segurando: function(a) { return !!agora[a]; }, apertou: function(a) { return !!borda[a]; },
    get ponteiro() { return ponteiro; }, get dispositivo() { return dispositivo; }, get bloqueado() { return bloqueado; } };
})();
