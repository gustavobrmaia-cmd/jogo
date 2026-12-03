"use strict";
// =========================
// SIMULADOR DE ECONOMIA (v15). Roda as regras DE VERDADE do jogo (js/jogo/...) sem tela, com um "jogador típico":
//   node ferramentas/sim/eco.js [--toques 0.75] [--seeds 12] [--min 30] [--renascer]
// Mostra em que minuto ele chega em cada nível de robô. Calibrado com o Web Fit da v14 (jogador novo típico:
// nível 4 em ~1:05, 5 em ~1:50, 6 em ~3:20, 7 em ~6:40, 8 em ~10:10; ~0,75 toque/s no botão).
// Experiências sem editar o jogo: --set "código" (ex.: --set "ECO.razao = 2.2").
// Use sempre antes de mexer em preço/renda. O jogador modelo está em ferramentas/sim/jogador.js.
// =========================
const fs = require("fs"), vm = require("vm"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
const ARQS = ["nucleo/config.js", "nucleo/util.js", "nucleo/save.js", "jogo/dados/economia.js", "jogo/dados/robos.js", "jogo/dados/monstros.js",
  "jogo/dados/arvore.js", "jogo/dados/tracos.js", "jogo/dados/skins.js", "jogo/dados/conquistas.js", "jogo/motor/jogo.js"];

function novoMundo(seed) {
  const relogio = { ms: 0 };
  const ctx = { console: console, performance: { now: function() { return relogio.ms; } }, navigator: {}, localStorage: { getItem: function() { return null; }, setItem: function() {} },
    document: { getElementById: function() { return null; }, hidden: false }, Poki: { medir: function() {} }, __relogio: relogio };
  vm.createContext(ctx);
  // sorteio com semente (cada rodada sai igual)
  vm.runInContext("(function(){ let s = " + ((seed * 2654435761) >>> 0) + "; Math.random = function() { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; })();", ctx);
  ARQS.forEach(function(a) { vm.runInContext(fs.readFileSync(path.join(RAIZ, "js", a), "utf8"), ctx, { filename: a }); });
  // lista das missões fixas (o arquivo da interface mexe na tela; aqui só interessa a lista)
  const mis = fs.readFileSync(path.join(RAIZ, "js/interface/missoes.js"), "utf8");
  const i = mis.indexOf("const MISSOES = ["), f = mis.indexOf("];", i);
  vm.runInContext(mis.slice(i, f + 2).replace("const MISSOES", "var MISSOES"), ctx);
  vm.runInContext(fs.readFileSync(path.join(__dirname, "jogador.js"), "utf8"), ctx, { filename: "jogador.js" });
  const mexe = arg("set", "");   // experiência: --set "ECO.razao = 2.2" (roda depois de carregar as regras)
  if (mexe && mexe !== true) vm.runInContext(String(mexe), ctx);
  return ctx;
}

function arg(nome, padrao) { const i = process.argv.indexOf("--" + nome); return i < 0 ? padrao : (process.argv[i + 1] === undefined || process.argv[i + 1].startsWith("--") ? true : process.argv[i + 1]); }
function mmss(s) { return s === undefined ? "  -  " : Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0"); }

if (require.main === module) {
  const seeds = +arg("seeds", 12), minutos = +arg("min", 30), toques = +arg("toques", 0.75), renascer = !!arg("renascer", false), verboso = !!arg("v", false);
  const tempos = {}, extra = { criados: 0, ups: 0, renasc: 0 };
  for (let s = 1; s <= seeds; s++) {
    const ctx = novoMundo(s);
    const r = ctx.simular({ minutos: minutos, toques: toques, renascer: renascer, verboso: verboso && s === 1, acaoCada: +arg("acao", 1.3), olhaUp: +arg("olha", 0.25) });
    Object.keys(r.tiers).forEach(function(t) { (tempos[t] || (tempos[t] = [])).push(r.tiers[t]); });
    extra.criados += r.criados / seeds; extra.ups += r.ups / seeds; extra.renasc += r.renascimentos / seeds;
    if (verboso && s === 1) console.log(r.log.join("\n"));
  }
  const linha = Object.keys(tempos).map(Number).sort(function(a, b) { return a - b; }).filter(function(t) { return t >= 4; }).map(function(t) {
    const l = tempos[t].slice().sort(function(a, b) { return a - b; });
    return "n" + t + " " + mmss(l[Math.floor(l.length / 2)]) + (l.length < seeds ? "(" + l.length + "/" + seeds + ")" : "");
  });
  console.log("toques/s " + toques + " · " + seeds + " rodadas · " + minutos + " min" + (renascer ? " · renascendo" : ""));
  console.log(linha.join("  "));
  console.log("criados " + Math.round(extra.criados) + " · upgrades " + Math.round(extra.ups) + (renascer ? " · renascimentos " + extra.renasc.toFixed(1) : ""));
}
module.exports = { novoMundo: novoMundo };
