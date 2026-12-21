"use strict";

// =========================
// PROGRESSO (fica em Save.dados): fases vencidas e estrelas, moedas, cartas (nível e cópias), deck, caixas e a base
// (s.base = { lugares: [4 construções], pintura, luz, obras/pinturas/luzes: o que já foi comprado }; ver dados/base.js).
// - deck: até 10 cartas das que a pessoa tem; suportes: até 3.
// - caixa: 1 por vitória (a 1ª vitória de algumas fases dá uma carta garantida: PREMIO_FASE), +1 com anúncio,
//   ou comprada com moedas. Cada caixa dá 3 prêmios: carta nova, cópias (sobem o nível sozinhas) ou moedas.
// =========================
const Progresso = (function() {
  const DECK_MAX = 8, SUP_MAX = 3, NIVEL_MAX = 5, PRECO_CAIXA = 300, PRECO_COPIA = 45;   // PRECO_COPIA: cada cópia que falta para o próximo nível, comprada com moedas
  function d() { return Save.dados; }
  function garantir() {
    const s = d();
    if (!s.fase) s.fase = 1;
    s.estrelas = s.estrelas || {}; s.cartas = s.cartas || {}; s.sups = s.sups || []; s.moedas = s.moedas || 0; s.caixas = s.caixas || 0;
    s.vitorias = s.vitorias || 0; s.tut = s.tut || 0; s.premios = s.premios || {};
    if (s.vsNivel === undefined) s.vsNivel = 1;   // dificuldade do computador no modo Humanos x Zumbis (0, 1, 2)
    while (s.fase < FASES.length && s.estrelas[s.fase]) s.fase++;   // quem já tinha vencido a última fase de uma versão antiga (10 fases) ganha a seguinte
    CARTAS_INICIAIS.forEach(function(id) { if (!s.cartas[id]) s.cartas[id] = { n: 1, c: 0 }; });
    SUPORTES_INICIAIS.forEach(function(id) { if (s.sups.indexOf(id) < 0) s.sups.push(id); });
    if (!s.deck || !s.deck.length) s.deck = CARTAS_INICIAIS.slice(0, DECK_MAX);
    if (!s.supDeck || !s.supDeck.length) s.supDeck = SUPORTES_INICIAIS.slice(0, SUP_MAX);
    s.deck = s.deck.filter(function(id) { return CARTA[id] && s.cartas[id]; }).slice(0, DECK_MAX);   // deck de 8 (v14): quem tinha 10 fica com as 8 primeiras
    s.supDeck = s.supDeck.filter(function(id) { return SUPORTE[id] && s.sups.indexOf(id) >= 0; });
    // base: construção de cada lugar, pintura e luz em uso, e o que já foi comprado (o que não tem preço já vem liberado)
    const b = s.base = s.base || {};
    if (!b.lugares || b.lugares.length !== BASE_PADRAO.lugares.length) b.lugares = BASE_PADRAO.lugares.slice();
    b.obras = b.obras || {}; b.pinturas = b.pinturas || {}; b.luzes = b.luzes || {};
    OBRAS.forEach(function(o) { if (!o.preco) b.obras[o.id] = 1; }); PINTURAS.forEach(function(o) { if (!o.preco) b.pinturas[o.id] = 1; }); LUZES_BASE.forEach(function(o) { if (!o.preco) b.luzes[o.id] = 1; });
    b.lugares = b.lugares.map(function(id, i) { return OBRA[id] && b.obras[id] ? id : BASE_PADRAO.lugares[i]; });
    if (!b.pinturas[b.pintura]) b.pintura = BASE_PADRAO.pintura;
    if (!b.luzes[b.luz]) b.luz = BASE_PADRAO.luz;
    // formações: 3 que o jogador edita (cada uma = { carta: [fileira, faixa] }); começam iguais às de fábrica (MUNDO.forma.padroes)
    const FP = MUNDO.forma.padroes, NF = MUNDO.forma.fileiras;
    if (!Array.isArray(s.formas) || s.formas.length !== FP.length) s.formas = [];
    s.formas = FP.map(function(pad, i) {
      const f = s.formas[i] || {}, r = {};
      Object.keys(pad).forEach(function(id) { const v = f[id]; r[id] = Array.isArray(v) && v[0] >= 0 && v[0] < NF && (v[1] === 0 || v[1] === 1) ? [v[0] | 0, v[1]] : pad[id].slice(); });
      return r;
    });
    if (!(s.forma >= 0 && s.forma < s.formas.length)) s.forma = 0;
    // v15: recorde da Sobrevivência, missões ativas ({ id, n }) e o degrau de cada uma; ataques = quantas vezes já mandou atacar (tutorial)
    s.recorde = s.recorde || 0; s.missNv = s.missNv || {}; s.ataques = s.ataques || 0; s.refVistos = s.refVistos || 0;
    s.missoes = (Array.isArray(s.missoes) ? s.missoes : []).filter(function(m) { return m && MISSAO[m.id]; }).slice(0, 3);
    if (!s.missoes.length && !Object.keys(s.missNv).length) s.missoes = MISSOES_INICIAIS.map(function(id) { return { id: id, n: 0 }; });
    while (s.missoes.length < 3) s.missoes.push(novaMissao(""));
  }
  // ---------- missões ----------
  function sobrevLiberada() { return d().fase > SOBREV.libera || d().vitorias > 0 && !!d().estrelas[SOBREV.libera]; }
  function novaMissao(fora) {
    const s = d(), l = MISSOES.filter(function(m) { return m.id !== fora && !s.missoes.some(function(x) { return x.id === m.id; }) && (!m.sobrev || sobrevLiberada()); });
    return { id: l[Math.floor(Math.random() * l.length)].id, n: 0 };
  }
  // a missão ativa com alvo, prêmio e se já foi cumprida (para as telas)
  function verMissao(i) {
    const s = d(), m = s.missoes[i], M = MISSAO[m.id], g = Math.min(s.missNv[m.id] || 0, M.alvos.length - 1), alvo = M.alvos[g];
    return { id: m.id, ico: M.ico, n: Math.min(m.n, alvo), alvo: alvo, premio: MISSAO_PREMIO[g], ok: m.n >= alvo };
  }
  function missoesProntas() { return d().missoes.filter(function(m, i) { return verMissao(i).ok; }).length; }
  // soma o resumo de uma batalha nas missões ativas; devolve as que acabaram de ser cumpridas
  function contarMissoes(r) {
    const s = d(), feitas = [];
    s.missoes.forEach(function(m, i) {
      const antes = verMissao(i).ok, M = MISSAO[m.id], v = r[M.conta] || 0;
      m.n = M.modo === "max" ? Math.max(m.n, v) : m.n + v;
      if (!antes && verMissao(i).ok) feitas.push(verMissao(i));
    });
    Save.salvarLogo(); return feitas;
  }
  function receberMissao(i) {   // paga o prêmio e põe outra missão no lugar; devolve as moedas (0 = ainda não cumprida)
    const s = d(), v = s.missoes[i] && verMissao(i); if (!v || !v.ok) return 0;
    s.moedas += v.premio; s.missNv[v.id] = (s.missNv[v.id] || 0) + 1; s.missoes[i] = novaMissao(v.id); Save.salvar(); return v.premio;
  }
  // ---------- Sobrevivência ----------
  // pagas = ondas que esta partida já pagou antes de a pessoa continuar com o vídeo (não paga duas vezes)
  function fimSobrev(ondas, pagas) {
    const s = d(), moedas = Math.max(0, ondas - (pagas || 0)) * SOBREV.moedas, novo = ondas > s.recorde;
    s.moedas += moedas; if (novo) s.recorde = ondas; Save.salvar();
    return { moedas: moedas, recorde: novo };
  }
  // ---------- melhorar carta com moedas: compra as cópias que faltam para o próximo nível ----------
  function custoMelhorar(id) { const f = tem(id) ? faltam(id) : 0; return f > 0 ? f * PRECO_COPIA : 0; }
  function melhorar(id) { const s = d(), c = custoMelhorar(id); if (!c || s.moedas < c) return false; s.moedas -= c; darCarta(id, faltam(id)); Save.salvar(); return true; }
  // ---------- formações ----------
  function formaAtiva() { return d().formas[d().forma]; }
  function escolherForma(n) { const s = d(); if (!(n >= 0 && n < s.formas.length)) return false; s.forma = n; Save.salvarLogo(); return true; }
  function moverNaForma(id, fileira, faixa) {
    const f = formaAtiva(); if (!f[id] || !(fileira >= 0 && fileira < MUNDO.forma.fileiras) || (faixa !== 0 && faixa !== 1)) return false;
    f[id] = [fileira, faixa]; Save.salvarLogo(); return true;
  }
  function restaurarForma() { const s = d(), pad = MUNDO.forma.padroes[s.forma], f = {}; Object.keys(pad).forEach(function(id) { f[id] = pad[id].slice(); }); s.formas[s.forma] = f; Save.salvarLogo(); }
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
    if (PREMIO_FASE[n] && !s.premios[n]) { garantido = PREMIO_FASE[n]; s.premios[n] = 1; s.garantido = garantido; }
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
  // deck cheio: a carta "entra" toma o lugar da "sai" (mesma posição na fileira de cartas)
  function trocarDeck(sai, entra) {
    const s = d(), i = s.deck.indexOf(sai);
    if (i < 0 || !s.cartas[entra] || s.deck.indexOf(entra) >= 0) return false;
    s.deck[i] = entra; Save.salvarLogo(); return true;
  }
  function trocarSuporte(sai, entra) {
    const s = d(), i = s.supDeck.indexOf(sai);
    if (i < 0 || s.sups.indexOf(entra) < 0 || s.supDeck.indexOf(entra) >= 0) return false;
    s.supDeck[i] = entra; Save.salvarLogo(); return true;
  }
  function alternarSuporte(id) {
    const s = d(), i = s.supDeck.indexOf(id);
    if (i >= 0) s.supDeck.splice(i, 1);
    else { if (s.sups.indexOf(id) < 0 || s.supDeck.length >= SUP_MAX) return false; s.supDeck.push(id); }
    Save.salvarLogo(); return true;
  }
  // ---------- base ----------
  // põe a construção no lugar i (compra na hora se ainda não tem). Devolve "ok", "moedas" (falta moeda) ou "max" (já tem o máximo de iguais)
  function porObra(i, id) {
    const s = d(), b = s.base, o = OBRA[id]; if (!o || i < 0 || i >= b.lugares.length) return "max";
    if (b.lugares[i] === id) return "ok";
    if (b.lugares.filter(function(x, k) { return x === id && k !== i; }).length >= BASE_MAX_IGUAIS) return "max";
    if (!b.obras[id]) { if (s.moedas < o.preco) return "moedas"; s.moedas -= o.preco; b.obras[id] = 1; }
    b.lugares[i] = id; Save.salvar(); return "ok";
  }
  // escolhe a pintura ou a cor das luzes (compra na hora se ainda não tem). Devolve "ok" ou "moedas"
  function escolherVisual(tipo, id) {
    const s = d(), b = s.base, lista = tipo === "pintura" ? PINTURAS : LUZES_BASE, tem = tipo === "pintura" ? b.pinturas : b.luzes, o = lista.filter(function(x) { return x.id === id; })[0];
    if (!o) return "moedas";
    if (!tem[id]) { if (s.moedas < o.preco) return "moedas"; s.moedas -= o.preco; tem[id] = 1; }
    b[tipo] = id; Save.salvar(); return "ok";
  }
  function bonusBase() { return bonusDaBase(d().base.lugares); }
  function totalEstrelas() { const e = d().estrelas; return Object.keys(e).reduce(function(a, k) { return a + e[k]; }, 0); }
  return { garantir: garantir, tem: tem, nivel: nivel, niveis: niveis, faltam: faltam, venceu: venceu, pegarCaixa: pegarCaixa, comprarCaixa: comprarCaixa,
    abrirCaixa: abrirCaixa, porObra: porObra, escolherVisual: escolherVisual, bonusBase: bonusBase, alternarDeck: alternarDeck, alternarSuporte: alternarSuporte, totalEstrelas: totalEstrelas,
    formaAtiva: formaAtiva, escolherForma: escolherForma, moverNaForma: moverNaForma, restaurarForma: restaurarForma,
    verMissao: verMissao, missoesProntas: missoesProntas, contarMissoes: contarMissoes, receberMissao: receberMissao, sobrevLiberada: sobrevLiberada, fimSobrev: fimSobrev, custoMelhorar: custoMelhorar, melhorar: melhorar,
    trocarDeck: trocarDeck, trocarSuporte: trocarSuporte, DECK_MAX: DECK_MAX, SUP_MAX: SUP_MAX, NIVEL_MAX: NIVEL_MAX, PRECO_CAIXA: PRECO_CAIXA, get d() { return d(); } };
})();
