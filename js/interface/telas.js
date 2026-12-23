"use strict";

// =========================
// TELAS: só uma <section class="tela"> fica ativa (index.html). Cada tela pode ter entrar/sair/voltar/passo e
// ações (os botões com data-acao="nome" chamam acoes.nome). Telas.ir("pausa"); Telas.voltar().
// Navegação sem mouse (teclado e controle): direcional/setas mudam o foco, confirmar aperta, voltar volta;
// em lista (idioma) e barra (volume) o esquerda/direita muda o valor. Clique e toque funcionam direto.
// =========================
const Telas = (function() {
  const telas = {}, pilha = [];
  let atual = "";
  function registrar(id, def) { telas[id] = Object.assign({ acoes: {} }, def); }
  function elDe(id) { return el("t-" + id); }
  function focaveis() { const s = elDe(atual); return s ? Array.prototype.filter.call(s.querySelectorAll("button, select, input"), function(e) { return e.offsetParent !== null && !e.disabled; }) : []; }

  // troca a tela sem mexer na pilha (ir = limpa a pilha; abrir = empilha a atual; voltar = desempilha)
  function trocar(id, dados) {
    if (id === atual) return;
    const velha = telas[atual];
    if (velha && velha.sair) velha.sair(id);
    if (elDe(atual)) elDe(atual).classList.remove("ativa");
    atual = id;
    elDe(id).classList.add("ativa");
    const nova = telas[id];
    if (nova && nova.entrar) nova.entrar(dados || {});
    if (id !== "jogo" && (document.body.classList.contains("navegando") || !Visor.toque)) { const fs = focaveis(), f = fs.filter(function(e) { return e.hasAttribute("data-foco"); })[0] || fs[0]; if (f) f.focus({ preventScroll: true }); }   // data-foco = o botão principal da tela (ex.: Jogar)
    Avisos.avisar("tela", id);
  }
  function ir(id, dados) { pilha.length = 0; trocar(id, dados); }
  // por cima da atual (configurações abertas da pausa): voltar() retorna para a de baixo
  function abrir(id, dados) { if (atual) pilha.push(atual); trocar(id, dados); }
  function voltar() {
    const def = telas[atual];
    if (def && def.voltar) { def.voltar(); return; }
    if (pilha.length) trocar(pilha.pop(), { voltou: true });
  }
  function acao(nome, origem) {
    const def = telas[atual]; if (!def || !def.acoes[nome]) return;
    Som.tocar(nome === "voltar" || nome === "nao" ? "voltar" : "clique");
    def.acoes[nome](origem);
  }
  document.getElementById("ui").addEventListener("click", function(e) {
    const b = e.target.closest("[data-acao]"); if (!b || Entrada.bloqueado) return;
    acao(b.dataset.acao, b);
  });

  // navegação por teclado/controle (chamado a cada quadro pelo main.js)
  function passo() {
    const def = telas[atual], era = atual; if (!def) return;
    if (def.passo) def.passo();
    if (atual !== era || atual === "jogo" || Entrada.bloqueado) return;   // a tela trocou neste quadro: a mesma tecla não vale de novo na tela nova
    const lista = focaveis(); if (!lista.length) return;
    let i = lista.indexOf(document.activeElement);
    const foco = lista[i], ajusta = foco && (foco.tagName === "SELECT" || foco.type === "range");
    const mover = function(d) { i = i < 0 ? 0 : (i + d + lista.length) % lista.length; lista[i].focus({ preventScroll: true }); if (lista[i].closest(".rola")) lista[i].scrollIntoView({ block: "nearest" }); Som.tocar("clique"); };
    if (Entrada.apertou("baixo") || (!ajusta && Entrada.apertou("direita"))) mover(1);
    else if (Entrada.apertou("cima") || (!ajusta && Entrada.apertou("esquerda"))) mover(-1);
    else if (ajusta && (Entrada.apertou("direita") || Entrada.apertou("esquerda"))) {
      const d = Entrada.apertou("direita") ? 1 : -1;
      if (foco.tagName === "SELECT") foco.selectedIndex = (foco.selectedIndex + d + foco.options.length) % foco.options.length;
      else foco.value = limitar(+foco.value + d * (+foco.step || 1), +foco.min, +foco.max);
      foco.dispatchEvent(new Event(foco.tagName === "SELECT" ? "change" : "input", { bubbles: true }));
      Som.tocar("clique");
    } else if (Entrada.apertou("confirmar") && foco) {
      if (foco.type === "checkbox") { foco.checked = !foco.checked; foco.dispatchEvent(new Event("change", { bubbles: true })); Som.tocar("clique"); }
      else if (foco.tagName === "BUTTON") foco.click();
    } else if (Entrada.apertou("voltar")) { Som.tocar("voltar"); voltar(); }
  }
  // janelinha de confirmação por cima da tela atual: Telas.confirmar("Apagar?").then(function(sim) {...})
  let responder = null;
  function fimConfirmar(sim) { const r = responder; responder = null; if (pilha.length) trocar(pilha.pop(), { voltou: true }); if (r) r(sim); }
  registrar("confirmar", { acoes: { sim: function() { fimConfirmar(true); }, nao: function() { fimConfirmar(false); } }, voltar: function() { fimConfirmar(false); } });
  function confirmar(texto) {
    return new Promise(function(ok) { el("confirmarTexto").textContent = texto; responder = ok; abrir("confirmar"); });
  }
  // para o teste: botões que não fazem nada (sem data-acao, ou com uma ação que a tela não tem) e telas do HTML que ninguém registrou
  function pontasSoltas() {
    const r = [];
    document.querySelectorAll(".tela").forEach(function(s) {
      const id = s.id.slice(2), def = telas[id];
      if (!def) { r.push("tela " + id + " sem registro"); return; }
      s.querySelectorAll("button, [data-acao]").forEach(function(b) {
        if (b.dataset.botao) return;   // botão do controle de toque: quem cuida é a Entrada
        if (!b.dataset.acao || !def.acoes[b.dataset.acao]) r.push(id + "/" + (b.dataset.acao || b.id || b.textContent.trim() || "botão"));
      });
    });
    return r;
  }
  return { registrar: registrar, ir: ir, abrir: abrir, voltar: voltar, acao: acao, passo: passo, confirmar: confirmar, pontasSoltas: pontasSoltas,
    get atual() { return atual; }, get base() { return pilha[0] || atual; }, get anterior() { return pilha[pilha.length - 1] || ""; } };
})();
