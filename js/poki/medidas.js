"use strict";

// =========================
// GAME EVENTS DE DIAGNÓSTICO (o que o painel do Poki mostra em Game Events > Other/Progress/Interaction)
// Lição dos jogos anteriores: medir desde o 1º teste. Já vem pronto:
// - playtime/<marca> reached: 30s, 1m, 2m, 3m, 5m, 10m, 15m, 20m, 30m, 60m (só tempo com a aba visível e fora
//   de anúncio). Com isso dá para estimar a média do teste e ver em que minuto as pessoas saem;
// - session/first-visit | returning, desktop | mobile | tablet, portrait | landscape, lang-xx;
// - marco/<nome> reached: Medidas.marco("tutorial-fim") nos passos importantes do jogo novo.
// =========================
const Medidas = (function() {
  const MARCAS = [30, 60, 120, 180, 300, 600, 900, 1200, 1800, 3600];
  let seg = 0, prox = 0;
  const feitos = {};
  function nome(s) { return s < 60 ? s + "s" : (s / 60) + "m"; }
  function passo(dt) {
    if (document.hidden || Poki.anuncioAberto) return;
    seg += dt;
    while (prox < MARCAS.length && seg >= MARCAS[prox]) { Poki.medir("playtime", nome(MARCAS[prox]), "reached"); prox++; }
  }
  function sessao() {
    Poki.medir("session", Save.visitas <= 1 ? "first-visit" : "returning", "start");
    Poki.medir("session", Visor.tablet ? "tablet" : Visor.toque ? "mobile" : "desktop", "start");
    Poki.medir("session", Visor.empe ? "portrait" : "landscape", "start");
    Poki.medir("session", "lang-" + IDIOMA, "start");
  }
  // marco de progresso: só a 1ª vez de cada um por sessão
  function marco(n) { if (feitos[n]) return; feitos[n] = true; Poki.medir("milestone", n, "reached"); }
  return { passo: passo, sessao: sessao, marco: marco, get segundos() { return seg; } };
})();
