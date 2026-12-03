"use strict";
// =========================
// SIMULADOR DE BATALHA (v15). Luta as hordas com as regras de verdade (js/jogo/motor/batalha.js), sem tela:
//   node ferramentas/sim/batalha.js [--z 5,6,7] [--facil "0.3,0.25,..."] [--n 20]
// Para cada horda testa times de vários níveis (6 robôs: o melhor no nível N, os outros descendo) e mostra em
// quantas lutas vence SEM e COM as habilidades. Serve para achar "paredões" (horda que pede um salto de nível).
// --facil troca a lista de fatores de facilidade (composicao() em batalha.js) só na simulação.
// =========================
const fs = require("fs"), vm = require("vm"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
function arg(nome, padrao) { const i = process.argv.indexOf("--" + nome); return i < 0 ? padrao : process.argv[i + 1]; }

function mundo(facil) {
  const relogio = { ms: 0 };
  const ctx = { console: console, performance: { now: function() { return relogio.ms; } }, navigator: {}, localStorage: { getItem: function() { return null; }, setItem: function() {} },
    document: { getElementById: function() { return null; }, hidden: false }, Poki: { medir: function() {} },
    Equip: { ganhar: function() { return { t: "eng", r: 0 }; }, bonusVaga: function() { return null; } } };
  vm.createContext(ctx);
  ["nucleo/config.js", "nucleo/util.js", "nucleo/save.js", "jogo/dados/economia.js", "jogo/dados/robos.js", "jogo/dados/monstros.js", "jogo/dados/arvore.js",
    "jogo/dados/tracos.js", "jogo/dados/skins.js", "jogo/dados/conquistas.js", "jogo/motor/jogo.js"].forEach(function(a) { vm.runInContext(fs.readFileSync(path.join(RAIZ, "js", a), "utf8"), ctx, { filename: a }); });
  let bat = fs.readFileSync(path.join(RAIZ, "js/jogo/motor/batalha.js"), "utf8");
  if (facil) { const antes = bat; bat = bat.replace(/\[0\.3, [0-9., ]*\]\[z\] \|\| 1/, "[" + facil + "][z] || 1"); if (bat === antes) throw new Error("não achei a lista de facilidade em batalha.js"); }
  vm.runInContext(bat, ctx, { filename: "batalha.js" });
  vm.runInContext("arrumarVagas(); save.hordasVencidas = 9; globalThis.lutar = function(z, tiers, hab) { Batalha.iniciar(z, tiers); let t = 0; while (!Batalha.atual.fim && t < 120) { if (hab) ['missil', 'choque', 'conserto', 'sobrecarga'].forEach(function(h) { Batalha.usar(h); }); Batalha.passo(0.05); t += 0.05; } const v = !!(Batalha.atual.fim && Batalha.atual.fim.venceu); Batalha.sair(); save.p.moedas = 0; return v; };", ctx);
  return ctx;
}
const zs = String(arg("z", "0,1,2,3,4,5,6,7,8")).split(",").map(Number), N = +arg("n", 16), ctx = mundo(arg("facil", ""));
function time(top) { return [top, top - 1, top - 1, top - 2, top - 2, top - 3].map(function(n) { return Math.max(1, n); }); }
zs.forEach(function(z) {
  const nivel = 2 + z * 2.5, linhas = [];
  for (let top = 2; top <= 30; top++) {
    let s = 0, c = 0; for (let k = 0; k < N; k++) { if (ctx.lutar(z, time(top), false)) s++; if (ctx.lutar(z, time(top), true)) c++; }
    linhas.push({ top: top, s: s / N, c: c / N });
    if (s === N) break;
  }
  const com = linhas.filter(function(l) { return l.c >= 0.5; })[0], sem = linhas.filter(function(l) { return l.s >= 0.5; })[0];
  console.log("horda " + z + " (nível " + nivel + "): vence com habilidades a partir do melhor robô nível " + (com ? com.top : ">30") + " · sem habilidades: " + (sem ? sem.top : ">30"));
});
