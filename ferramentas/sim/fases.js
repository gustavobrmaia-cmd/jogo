"use strict";
// =========================
// SIMULADOR DAS FASES: um "jogador robô" joga cada fase com as regras de verdade (js/jogo/motor/batalha.js).
//   node ferramentas/sim/fases.js [--fases 1,2,3] [--n 10] [--nivel 1] [--burro]
// Mostra: % de vitórias, tempo médio, muros perdidos e recurso que sobrou. Meta: robô "esperto" vence quase
// sempre perdendo 0-1 muro; robô "burro" (joga devagar e sem suporte) ainda vence as primeiras fases.
// O deck de cada fase é o que a pessoa já teria ganhado nas caixas até ali (DECK_DA_FASE).
// =========================
const fs = require("fs"), vm = require("vm"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
function arg(n, p) { const i = process.argv.indexOf("--" + n); return i < 0 ? p : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith("--") ? true : process.argv[i + 1]; }
const ctx = { console: console, Math: Math };
vm.createContext(ctx);
["jogo/dados/cartas.js", "jogo/dados/zumbis.js", "jogo/dados/fases.js", "jogo/motor/batalha.js"].forEach(function(a) {
  vm.runInContext(fs.readFileSync(path.join(RAIZ, "js", a), "utf8").replace(/^const (\w+) =/gm, "var $1 ="), ctx, { filename: a });
});
// experiências sem mexer no jogo: --forca 1.5 (vida dos zumbis) e --danoz 1.3 (dano dos zumbis)
if (arg("forca", false)) ctx.FASES.forEach(function(f) { f.forca *= +arg("forca"); });
if (arg("danoz", false)) ctx.ZUMBIS.forEach(function(z) { z.dano *= +arg("danoz"); });
const DECK_DA_FASE = [
  [["fuzileiros", "metralhadora", "atiradores", "arame", "torreta", "reforco"], ["artilharia", "suprimentos"]],
  [["fuzileiros", "metralhadora", "atiradores", "arame", "torreta", "reforco", "tanque"], ["artilharia", "suprimentos"]],
  [["fuzileiros", "metralhadora", "atiradores", "arame", "torreta", "reforco", "tanque", "bazuca"], ["artilharia", "suprimentos"]],
  [["fuzileiros", "metralhadora", "atiradores", "arame", "torreta", "reforco", "tanque", "bazuca", "minas"], ["artilharia", "suprimentos", "missil"]],
  [["fuzileiros", "metralhadora", "atiradores", "arame", "torreta", "reforco", "tanque", "bazuca", "granadeiros", "minas"], ["artilharia", "suprimentos", "missil"]],
  [["fuzileiros", "metralhadora", "atiradores", "arame", "reforco", "tanque", "bazuca", "granadeiros", "minas", "medicos"], ["artilharia", "helicoptero", "missil"]],
  [["metralhadora", "atiradores", "arame", "reforco", "tanque", "bazuca", "granadeiros", "lancachamas", "minas", "medicos"], ["artilharia", "helicoptero", "missil"]],
  [["metralhadora", "atiradores", "arame", "reforco", "tanque", "bazuca", "granadeiros", "lancachamas", "jipe", "medicos"], ["bombardeio", "helicoptero", "missil"]],
  [["metralhadora", "atiradores", "arame", "reforco", "tanque", "bazuca", "granadeiros", "lancachamas", "misseis", "medicos"], ["bombardeio", "helicoptero", "missil"]],
  [["metralhadora", "atiradores", "arame", "reforco", "tanque", "bazuca", "granadeiros", "lancachamas", "misseis", "blindado"], ["bombardeio", "helicoptero", "missil"]]
];
const VALOR = ["tanque", "misseis", "metralhadora", "lancachamas", "bazuca", "granadeiros", "jipe", "atiradores", "blindado", "fuzileiros", "torreta", "medicos", "arame", "minas"];
function jogar(nFase, burro, nivel) {
  const dk = DECK_DA_FASE[nFase - 1], niveis = {}; dk[0].forEach(function(c) { niveis[c] = nivel; });
  const Bt = ctx.Batalha; Bt.iniciar(nFase, dk[0], dk[1], niveis);
  const B = Bt.B, CARTA = ctx.CARTA;
  const temNaFrente = function(id) { return B.esquadroes.some(function(e) { return e.id === id; }); };
  function tentaCarta() {
    // arame e minas primeiro (baratos) se não tiver; depois o mais valioso que dá para pagar
    for (const id of ["arame", "minas"]) if (dk[0].includes(id) && !temNaFrente(id) && B.recursos >= CARTA[id].custo && typeof Bt.jogarCarta(id) === "object") return true;
    const m = Bt.muroFrente();
    if (dk[0].includes("reforco") && m.vida < m.max * 0.45 && B.recursos >= 300 && B.estado === "batalha") { Bt.jogarCarta("reforco"); return true; }
    for (const id of VALOR) { if (!dk[0].includes(id) || id === "arame" || id === "minas") continue; if (B.recursos >= CARTA[id].custo && typeof Bt.jogarCarta(id) === "object") return true; }
    return false;
  }
  // preparação
  if (!burro && Bt.custoFabrica() !== null && B.recursos >= Bt.custoFabrica() + 600) Bt.construirFabrica();
  let g = 0; while (tentaCarta() && g++ < 20) {}
  Bt.comecar();
  let t = 0, prox = 0, tm = 0;
  const dt = 1 / 30;
  while (B.estado === "batalha" && t < 900) {
    Bt.passo(dt); B.eventos.length = 0; t += dt; prox -= dt; tm -= dt;
    if (tm <= 0 && B.zumbis.length) { Bt.atirarMorteiro(); tm = burro ? 4 : 1.6; }   // o esperto atira quase sempre; o burro, de vez em quando
    if (prox <= 0) {
      prox = burro ? 4 : 1;
      if (!burro && Bt.custoFabrica() !== null && B.fabricas.filter(function(f) { return f.viva; }).length < 3 && B.tBatalha < 70 && B.recursos >= Bt.custoFabrica() + 200) Bt.construirFabrica();
      else tentaCarta();
      if (!burro) B.suportes.forEach(function(s, i) { if (Bt.suportePronto(s)) Bt.usarSuporte(i); });
    }
  }
  return { venceu: B.estado === "vitoria", t: t, muros: B.camada + (B.estado === "derrota" ? 1 : 0), sobra: B.recursos, total: B.total, mortos: B.mortos };
}
const fases = String(arg("fases", "1,2,3,4,5,6,7,8,9,10")).split(",").map(Number), N = +arg("n", 8), nivel = +arg("nivel", 1), burro = !!arg("burro", false);
// nível médio das cartas: 1 até a fase 4, depois 2 (cópias das caixas)
fases.forEach(function(nf) {
  let v = 0, t = 0, muros = 0, sobra = 0, tot = 0;
  for (let i = 0; i < N; i++) { const r = jogar(nf, burro, nf <= 4 ? nivel : nivel + 1); if (r.venceu) v++; t += r.t; muros += r.muros; sobra += r.sobra; tot = r.total; }
  console.log("fase " + nf + ": vence " + Math.round(v / N * 100) + "% · " + Math.floor(t / N / 60) + "m" + String(Math.round(t / N % 60)).padStart(2, "0") + "s · muros caídos " + (muros / N).toFixed(1) + " · sobra " + Math.round(sobra / N) + " · zumbis " + tot);
});
if (arg("debug", false)) { const B = ctx.Batalha.B; console.log("restam", B.zumbis.map(function(z) { return z.id + "@" + Math.round(z.x) + (z.sub ? "s" : "") + " hp" + Math.round(z.vida) + (z.batendo ? " batendo" : ""); }).join(", "), "| fila", B.fila.length, "| fabricas", B.fabricas.map(function(f) { return f.viva ? Math.round(f.vida) : "-"; }).join(","), "| esq", B.esquadroes.map(function(e) { return e.id + "@" + Math.round(e.x); }).join(" ")); }
