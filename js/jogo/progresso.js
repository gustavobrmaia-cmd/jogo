"use strict";

// =========================
// PROGRESSO (fica em Save.dados): fases vencidas e estrelas, moedas, cartas (nível e cópias), deck e caixas.
// - deck: até 10 cartas das que a pessoa tem; suportes: até 3.
// - caixa: 1 por vitória (a 1ª vitória de algumas fases dá uma carta garantida: PREMIO_FASE), +1 com anúncio,
//   ou comprada com moedas. Cada caixa dá 3 prêmios: carta nova, cópias (sobem o nível sozinhas) ou moedas.
// =========================
const Progresso = (function() {
  const DECK_MAX = 10, SUP_MAX = 3, NIVEL_MAX = 5, PRECO_CAIXA = 300;
  function d() { return Save.dados; }
  function garantir() {
    const s = d();
    if (!s.fase) s.fase = 1;
    s.estrelas = s.estrelas || {}; s.cartas = s.cartas || {}; s.sups = s.sups || []; s.moedas = s.moedas || 0; s.caixas = s.caixas || 0;
    s.vitorias = s.vitorias || 0; s.tut = s.tut || 0; s.premios = s.premios || {};
    if (s.vsNivel === undefined) s.vsNivel = 1;   // dificuldade do computador no modo Humanos x Zumbis (0, 1, 2)
    CARTAS_INICIAIS.forEach(function(id) { if (!s.cartas[id]) s.cartas[id] = { n: 1, c: 0 }; });
    SUPORTES_INICIAIS.forEach(function(id) { if (s.sups.indexOf(id) < 0) s.sups.push(id); });
    if (!s.deck || !s.deck.length) s.deck = CARTAS_INICIAIS.slice(0, DECK_MAX);
    if (!s.supDeck || !s.supDeck.length) s.supDeck = SUPORTES_INICIAIS.slice(0, SUP_MAX);
    s.deck = s.deck.filter(function(id) { return CARTA[id] && s.cartas[id]; });
    s.supDeck = s.supDeck.filter(function(id) { return SUPORTE[id] && s.sups.indexOf(id) >= 0; });
  }
  function tem(id) { return !!d().cartas[id]; }
  function nivel(id) { const c = d().cartas[id]; return c ? c.n : 0; }
  function niveis() { const r = {}; Object.keys(d().cartas).forEach(function(id) { r[id] = d().cartas[id].n; }); return r; }
  function faltam(id) { const c = d().cartas[id]; return c && c.n < NIVEL_MAX ? copiasParaNivel(c.n + 1) - c.c : 0; }
  // dá cópias de uma carta (ou a carta, se não tinha); devolve o que aconteceu para a tela da caixa mostrar
  function darCarta(id, copias) {
    const s = d(); let nova = false, subiu = 0;
    if (!s.cartas[id]) { s.cartas[id] = { n: 1, c: 0 }; nova = true; copias--; if (s.deck.length < DECK_MAX) s.deck.push(id); }
    const c = s.cartas[id]; c.c += Math.max(0, copias);
    while (c.n < NIVEL_MAX && c.c >= copiasParaNivel(c.n + 1)) { c.c -= copiasParaNivel(c.n + 1); c.n++; subiu++; }
    return { tipo: "carta", id: id, copias: Math.max(0, copias), nova: nova, subiu: subiu, nivel: c.n };
  }
  function darSuporte(id) { const s = d(); if (s.sups.indexOf(id) >= 0) return null; s.sups.push(id); if (s.supDeck.length < SUP_MAX) s.supDeck.push(id); return { tipo: "suporte", id: id, nova: true }; }
  function sorteia(l) { return l[Math.floor(Math.random() * l.length)]; }
  // abre uma caixa: garantido = "tanque" | "s:missil" | undefined
  function abrirCaixa(garantido) {
    const s = d(), premios = [], reservadas = Object.keys(PREMIO_FASE).map(function(k) { return PREMIO_FASE[k]; });
    if (garantido) premios.push(garantido.slice(0, 2) === "s:" ? darSuporte(garantido.slice(2)) : darCarta(garantido, 1));
    while (premios.filter(Boolean).length < 3) {
      const novas = CARTAS.filter(function(c) { return !s.cartas[c.id] && reservadas.indexOf(c.id) < 0; }), minhas = Object.keys(s.cartas).filter(function(id) { return s.cartas[id].n < NIVEL_MAX; });
      const supsNovos = SUPORTES.filter(function(x) { return s.sups.indexOf(x.id) < 0 && reservadas.indexOf("s:" + x.id) < 0; });
      const u = Math.random();
      if (u < 0.22 && novas.length && !premios.some(function(p) { return p && p.nova; })) premios.push(darCarta(sorteia(novas).id, 1));
      else if (u < 0.26 && supsNovos.length) premios.push(darSuporte(sorteia(supsNovos).id));
      else if (u < 0.8 && minhas.length) premios.push(darCarta(sorteia(minhas), 1 + Math.floor(Math.random() * 3)));
      else { const v = 30 + Math.floor(Math.random() * 6) * 10; s.moedas += v; premios.push({ tipo: "moedas", valor: v }); }
    }
    Save.salvar();
    return premios.filter(Boolean);
  }
  // fim de uma batalha vencida: moedas, estrelas, próxima fase e +1 caixa. Devolve o resumo para a tela.
  function venceu(n, estrelas) {
    const s = d(), antes = s.estrelas[n] || 0, primeira = !antes, base = FASES[n - 1].moedas;
    const moedas = Math.round(base * (primeira ? 1 : 0.5) * (0.7 + 0.15 * estrelas));
    s.moedas += moedas; s.estrelas[n] = Math.max(antes, estrelas); s.vitorias++; s.caixas++;
    if (n >= s.fase && n < FASES.length) s.fase = n + 1;
    let garantido;
    if (primeira && PREMIO_FASE[n] && !s.premios[n]) { garantido = PREMIO_FASE[n]; s.premios[n] = 1; s.garantido = garantido; }
    Save.salvar();
    return { moedas: moedas, primeira: primeira, garantido: garantido };
  }
  function pegarCaixa() { const s = d(); if (s.caixas <= 0) return null; s.caixas--; const g = s.garantido; s.garantido = undefined; return abrirCaixa(g); }
  function comprarCaixa() { const s = d(); if (s.moedas < PRECO_CAIXA) return null; s.moedas -= PRECO_CAIXA; return abrirCaixa(); }
  function alternarDeck(id) {
    const s = d(), i = s.deck.indexOf(id);
    if (i >= 0) { if (s.deck.length <= 3) return false; s.deck.splice(i, 1); }
    else { if (!s.cartas[id] || s.deck.length >= DECK_MAX) return false; s.deck.push(id); }
    Save.salvarLogo(); return true;
  }
  function alternarSuporte(id) {
    const s = d(), i = s.supDeck.indexOf(id);
    if (i >= 0) s.supDeck.splice(i, 1);
    else { if (s.sups.indexOf(id) < 0 || s.supDeck.length >= SUP_MAX) return false; s.supDeck.push(id); }
    Save.salvarLogo(); return true;
  }
  function totalEstrelas() { const e = d().estrelas; return Object.keys(e).reduce(function(a, k) { return a + e[k]; }, 0); }
  return { garantir: garantir, tem: tem, nivel: nivel, niveis: niveis, faltam: faltam, venceu: venceu, pegarCaixa: pegarCaixa, comprarCaixa: comprarCaixa,
    abrirCaixa: abrirCaixa, alternarDeck: alternarDeck, alternarSuporte: alternarSuporte, totalEstrelas: totalEstrelas,
    DECK_MAX: DECK_MAX, SUP_MAX: SUP_MAX, NIVEL_MAX: NIVEL_MAX, PRECO_CAIXA: PRECO_CAIXA, get d() { return d(); } };
})();
