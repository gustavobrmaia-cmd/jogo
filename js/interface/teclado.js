"use strict";

// =========================
// TECLADO (v15): no Web Fit da v14, 57% jogavam no PC. Espaço aperta o botão vermelho, C cria um robô, 1-4 soltam as
// habilidades na batalha, Espaço/Enter fecham a tela "NOVO ROBÔ!". Segurar a tecla não repete (não vira auto-clique).
// As teclas aparecem como selinhos (kbd) só em quem tem mouse/teclado (body.temTeclado).
// =========================
(function() {
  if (window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches) document.body.classList.add("temTeclado");
  window.addEventListener("keydown", function(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const espaco = e.code === "Space", enter = e.code === "Enter", c = e.code === "KeyC";
    const num = /^(Digit|Numpad)[1-4]$/.test(e.code) ? +e.code.slice(-1) : 0;
    if (!espaco && !c && !num && !enter) return;
    if (Poki.anuncioAberto || Paineis.janelaAberta() || Curto.ativo) return;
    if (espaco) e.preventDefault();   // não rola a página nem "clica" o botão que ficou com o foco
    if (e.repeat) return;
    if (espaco && document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    document.body.classList.add("temTeclado");
    if (Revela.aberta) { if (espaco || enter) Revela.fechar(); return; }
    if (CenaBatalha.aberta) { if (num) { const b = el("cenaHab").querySelectorAll("button")[num - 1]; if (b) b.click(); } return; }
    if (espaco) Tela.apertarTecla();
    else if (c) el("btnCriar").click();
  });
})();
