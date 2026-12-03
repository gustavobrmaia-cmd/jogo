"use strict";
// JOGADOR TÍPICO do simulador (roda dentro do mesmo "mundo" das regras do jogo; ver eco.js).
// Aperta o botão devagar (o Web Fit da v14 deu ~0,75 toque/s), faz uma ação de "gerência" a cada ~1,3 s (juntar,
// pôr no time, criar, comprar upgrade), pega as missões (automático no jogo), parte dos robôs dourados, o invasor
// e a roleta grátis. Não batalha (só ~20% batalham); as missões de horda/dourado passam depois de um tempo.
globalThis.simular = function(o) {
  const dt = 0.1, fim = o.minutos * 60, tiers = {}, log = [];
  let proxLog = 60, t = 0, accToque = 0, accAcao = 0, ups = 0, proxOuro = 35, proxInv = 200, proxRoleta = 0, missao = 0, missaoBase = null, missaoDesde = 0, criadosTotal = 0;
  save.tutorial = 0; arrumarVagas();
  function marca() { const m = save.p.maxTier; for (let n = 1; n <= m; n++) if (tiers[n] === undefined && save.renascimentos === 0) tiers[n] = t; }
  // ---- missões (mesma conta de interface/missoes.js) ----
  function gerarMissao(n) {
    if (n < MISSOES.length) return Object.assign({}, MISSOES[n]);
    const k = n - MISSOES.length, c = Math.min(k, 30);
    switch (k % 6) {
      case 0: return { tipo: "tier", alvo: Math.min(MAX_TIER, save.p.maxTier + 1), ph: 1 };
      case 1: return { tipo: "juntar", alvo: 20 + 5 * c };
      case 2: return { tipo: "horda", alvo: save.hordasVencidas + 1, ph: 2 };
      case 3: return { tipo: "criar", alvo: 20 + 5 * c };
      case 4: return { tipo: "ouro", alvo: 1 };
      default: { const u = UPGRADES.find(function(u) { return Jogo.tierAberto(u.tier) && nivelUp(u.id) < NIVEIS_UPGRADE; }); return u ? { tipo: "up", id: u.id, alvo: nivelUp(u.id) + 1 } : { tipo: "tier", alvo: save.p.maxTier + 1 }; }
    }
  }
  const CONT = { toques: function() { return save.stats.toques; }, criar: function() { return save.stats.criados || 0; }, juntar: function() { return save.stats.juncoes; }, ouro: function() { return save.stats.ouros || 0; }, monstro: function() { return save.stats.invasores || 0; } };
  const EST = { time: function() { return save.p.time.filter(Boolean).length; }, tier: function() { return save.p.maxTier; }, up: function(m) { return nivelUp(m.id); },
    uptier: function(m) { return Jogo.tierAberto(m.alvo) ? m.alvo : m.alvo - 1; }, horda: function() { return save.hordasVencidas; }, renascer: function() { return save.renascimentos; } };
  let mAtual = null;
  function passoMissao() {
    if (!mAtual) { mAtual = gerarMissao(missao); if (CONT[mAtual.tipo]) mAtual.base = CONT[mAtual.tipo](); missaoDesde = t; }
    const m = mAtual, v = CONT[m.tipo] ? CONT[m.tipo]() - m.base : EST[m.tipo](m);
    // quem não batalha: a missão de horda "passa" depois de 90 s (como se tivesse vencido); renascer só se o(a) jogador(a) renasce
    if (m.tipo === "horda" && t - missaoDesde > (o.esperaHorda || 60) && save.p.maxTier >= HORDAS[Math.min(8, m.alvo - 1)].nivel + 1) {
      const h = HORDAS[Math.min(8, m.alvo - 1)];
      save.hordasVencidas = Math.max(save.hordasVencidas, m.alvo); save.p.moedas += h.premio * Jogo.multMoedas();
      h.monstros.forEach(function(mo) { Jogo.descobrirMonstro(mo.id); });   // 3 monstros novos: moedas e PH
    }
    if (m.tipo === "renascer" && !o.renascer && t - missaoDesde > 5) { missao++; mAtual = null; return; }
    if (v >= m.alvo) {
      const base = Math.max(Jogo.custoCriar() * 3, Jogo.prodTime() * 30 + Jogo.valorToque() * 15);
      save.p.moedas += Math.round(base * (1 + 0.1 * Math.min(missao, 10)) * (1 + 0.25 * arv("missao")) * (1 + 0.5 * nivelUp("gerente")));
      if (m.ph) save.ph += m.ph;
      missao++; mAtual = null;
    }
  }
  // ---- surpresas (resumo de interface/surpresas.js e roleta.js) ----
  function renda(seg, minCriar) { return Math.max(Jogo.custoCriar() * minCriar, Jogo.prodTime() * seg + Jogo.valorToque() * seg / 6); }
  function passoSurpresas() {
    if (save.tutorial < 2) return;
    const querOuro = mAtual && mAtual.tipo === "ouro";
    proxOuro -= dt * (querOuro ? 4 : 1);
    if (proxOuro <= 0) {
      proxOuro = 75;
      if (Math.random() < (querOuro ? 0.7 : 0.3)) {   // pega ~30% dos que passam (Web Fit v14: 4.561 de 14.838)
        save.stats.ouros = (save.stats.ouros || 0) + 1;
        const s = Math.random();
        if (s < 0.4 && save.p.maxTier >= 3 && save.p.grade.indexOf(0) >= 0) Jogo.presente(Math.max(1, save.p.maxTier - 2));
        else if (s < 0.75) Jogo.ligarTurbo(20);
        else save.p.moedas += Math.max(Jogo.custoCriar() * 4, Jogo.prodTime() * 60 + Jogo.valorToque() * 40);
      }
    }
    const querMonstro = mAtual && mAtual.tipo === "monstro";
    if (save.hordasVencidas >= 1 || querMonstro) { proxInv -= dt * (querMonstro ? 6 : 1); if (proxInv <= 0) { proxInv = 200; save.stats.invasores = (save.stats.invasores || 0) + 1; save.p.moedas += Math.max(Jogo.custoCriar() * 5, Jogo.prodTime() * 90 + Jogo.valorToque() * 50); } }
    if (save.tutorial >= 4) {
      proxRoleta -= dt;
      if (proxRoleta <= 0) {
        proxRoleta = 600 + 60;   // demora um pouco para ver que o giro voltou
        const s = Math.random() * 100;
        if (s < 26) save.p.moedas += renda(240, 3); else if (s < 42) Jogo.ligarTurbo(Jogo.turboRestante() + 45);
        else if (s < 56) { if (!Jogo.presente(Math.max(1, save.p.maxTier - 1))) save.p.moedas += renda(300, 4); }
        else if (s < 68) save.ph += 2; else if (s < 80) { /* peça */ } else if (s < 90) save.p.moedas += renda(900, 8); else if (s < 96) save.ph += 6; else save.p.moedas += renda(3600, 20);
      }
    }
  }
  // ---- gerência: uma ação por vez ----
  function acao() {
    const p = save.p;
    if (save.tutorial === 0) return;
    // 1) juntar um par (grade com grade, ou grade com o time)
    for (let i = 0; i < p.grade.length; i++) if (p.grade[i] && p.grade[i] < MAX_TIER) {
      for (let j = i + 1; j < p.grade.length; j++) if (p.grade[j] === p.grade[i]) { Jogo.mover({ lista: "grade", i: j }, { lista: "grade", i: i }); return; }
      const k = p.time.indexOf(p.grade[i]); if (k >= 0) { Jogo.mover({ lista: "grade", i: i }, { lista: "time", i: k }); return; }
    }
    // 2) time: vaga livre ou trocar o pior pelo melhor da grade
    let melhor = -1; p.grade.forEach(function(n, i) { if (n && (melhor < 0 || n > p.grade[melhor])) melhor = i; });
    if (melhor >= 0) {
      const livre = p.time.indexOf(0);
      if (livre >= 0) { Jogo.mover({ lista: "grade", i: melhor }, { lista: "time", i: livre }); return; }
      let pior = 0; p.time.forEach(function(n, i) { if (n < p.time[pior]) pior = i; });
      if (p.grade[melhor] > p.time[pior]) { Jogo.mover({ lista: "grade", i: melhor }, { lista: "time", i: pior }); return; }
    }
    // 3) upgrade (o mais barato que dá para pagar; a missão de upgrade tem preferência) — metade das vezes ele(a) nem olha a aba
    const quer = mAtual && mAtual.tipo === "up" ? mAtual.id : mAtual && mAtual.tipo === "uptier" ? (principalDoTier(mAtual.alvo - 1) || {}).id : null;
    if (save.tutorial >= 4 && (quer || Math.random() < o.olhaUp)) {
      let alvo = null, custo = Infinity;
      UPGRADES.forEach(function(u) { const n = nivelUp(u.id); if (n >= NIVEIS_UPGRADE || !Jogo.tierAberto(u.tier)) return; const c = custoUpgrade(u.id, n) * (u.id === quer ? 0.01 : u.principal ? 0.5 : 1); if (c < custo) { custo = c; alvo = u.id; } });
      if (alvo && Jogo.comprarUpgrade(alvo)) { ups++; return; }
    }
    // 4) criar robô
    if (p.moedas >= Jogo.custoCriar() && p.grade.indexOf(0) >= 0) { if (Jogo.criar()) criadosTotal++; return; }
  }
  function tutorial() {
    const p = save.p, n = p.grade.filter(Boolean).length;
    if (save.tutorial === 0 && save.stats.toques >= 6) save.tutorial = 1;
    if (save.tutorial === 1 && n >= 1) save.tutorial = 2;
    if (save.tutorial === 2 && save.stats.juncoes > 0) save.tutorial = 3;
    if (save.tutorial === 3 && p.time.some(Boolean)) save.tutorial = 4;
  }
  if (o.olhaUp === undefined) o.olhaUp = 0.25;
  while (t < fim) {
    t += dt; __relogio.ms = t * 1000;
    accToque += dt * o.toques; while (accToque >= 1) { accToque -= 1; Jogo.tocar(); }
    Jogo.passo(dt);
    accAcao += dt; if (accAcao >= (o.acaoCada || 1.3)) { accAcao = 0; acao(); }
    tutorial(); passoMissao(); passoSurpresas(); marca();
    if (o.renascer && Jogo.podeRenascer() && save.p.maxTier >= CONFIG.tierRenascer && !save.p._esperaRen) { save.p._esperaRen = t + 20; }
    if (o.renascer && save.p._esperaRen && t >= save.p._esperaRen) {
      // gasta os pontos nos nós mais baratos abertos e recomeça
      let comprou = true; while (comprou) { comprou = false; let alvo = null, c = Infinity; ARVORE.forEach(function(no) { const n = nivelNo(no.id); if (n < no.max && noAberto(no.id) && custoNo(no.id, n) < c) { c = custoNo(no.id, n); alvo = no.id; } }); if (alvo && save.ph >= c) comprou = Jogo.comprarNo(alvo); }
      log.push("renasceu aos " + Math.floor(t / 60) + ":" + String(Math.round(t % 60)).padStart(2, "0") + " (PH que sobrou " + save.ph + ")");
      Jogo.renascer(); Jogo.novaPartida(""); mAtual = null;
    }
    if (o.verboso && t >= proxLog) { proxLog += 60; log.push(Math.round(t / 60) + " min: nível " + save.p.maxTier + " · moedas " + fmt(save.p.moedas) + " · renda/s " + fmt(Jogo.prodTime()) + " · criar " + fmt(Jogo.custoCriar()) + " · criados " + save.p.criados + " · ups " + JSON.stringify(save.p.up)); }
  }
  return { tiers: tiers, criados: criadosTotal, ups: ups, renascimentos: save.renascimentos, log: log };
};
