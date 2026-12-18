"use strict";
// =========================
// SIMULADOR DAS FASES: um "jogador robô" joga cada fase com as regras de verdade (js/jogo/motor/batalha.js).
//   node ferramentas/sim/fases.js [--fases 1,2,3] [--n 10] [--nivel 1] [--burro] [--base nada|tenda,caixas,holofote,torre]
// Mostra: % de vitórias, tempo médio, muros perdidos e recurso que sobrou. Meta: robô "esperto" vence quase
// sempre perdendo 0-1 muro; robô "burro" (joga devagar e sem suporte) ainda vence as primeiras fases.
// O deck de cada fase é o que a pessoa já teria ganhado nas caixas até ali (DECK_DA_FASE).
// =========================
const fs = require("fs"), vm = require("vm"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
function arg(n, p) { const i = process.argv.indexOf("--" + n); return i < 0 ? p : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith("--") ? true : process.argv[i + 1]; }
const ctx = { console: console, Math: Math };
vm.createContext(ctx);
["jogo/dados/cartas.js", "jogo/dados/zumbis.js", "jogo/dados/fases.js", "jogo/dados/horda.js", "jogo/dados/base.js", "jogo/motor/batalha.js", "jogo/motor/ia.js"].forEach(function(a) {
  vm.runInContext(fs.readFileSync(path.join(RAIZ, "js", a), "utf8").replace(/^const (\w+) =/gm, "var $1 ="), ctx, { filename: a });
});
// experiências sem mexer no jogo: --forca 1.5 (vida dos zumbis) e --danoz 1.3 (dano dos zumbis)
if (arg("forca", false)) ctx.FASES.forEach(function(f) { f.forca *= +arg("forca"); });
if (arg("danoz", false)) ctx.ZUMBIS.forEach(function(z) { z.dano *= +arg("danoz"); });
// construções da base (dão bônus na campanha): sem --base vale a base com que todo mundo começa; --base nada = sem bônus; ou a lista dos 4 lugares
const LUGARES = arg("base", false) === "nada" ? [] : arg("base", false) ? String(arg("base")).split(",") : ctx.BASE_PADRAO.lugares, BONUS = ctx.bonusDaBase(LUGARES);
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
  const Bt = ctx.Batalha; Bt.iniciar(nFase, dk[0], dk[1], niveis, false, BONUS);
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
  // a campanha abre direto em batalha, com a guarnição de graça; o robô ainda monta o que dá antes do primeiro zumbi chegar
  Bt.guarnecer();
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
      if (!burro && !arg("semfuria", false)) { Bt.coletarProntas(); if (Bt.furiaPronta() && B.zumbis.length >= 6) Bt.usarFuria(); }   // o esperto recolhe as barras e solta o Fogo total
    }
  }
  return { venceu: B.estado === "vitoria", t: t, muros: B.camada + (B.estado === "derrota" ? 1 : 0), sobra: B.recursos, total: B.total, mortos: B.mortos, furias: B.furia.usos, coletas: B.coletas || 0 };
}
// ---------- modo Humanos x Zumbis: robô humano contra robô da horda ----------
//   node ferramentas/sim/fases.js --versus [--n 40] [--h 2] [--z 2]   (h, z = nível do robô de cada lado: 0, 1, 2)
function versus(nh, nz, so) {   // so = id de uma carta: a horda só manda essa (para medir a força de cada uma)
  const V = ctx.VERSUS, Bt = ctx.Batalha, IA = ctx.IA, niveis = {}; V.deck.forEach(function(c) { niveis[c] = V.nivel; });
  Bt.iniciar(0, V.deck, V.suportes, niveis, true);
  const B = Bt.B, h = IA.novo(nh), z = IA.novo(nz), dt = 1 / 30;
  IA.prepararHumano(h); Bt.comecar();
  let t = 0;
  while (B.estado === "batalha" && t < 900) { Bt.passo(dt); B.eventos.length = 0; t += dt; IA.humano(h, dt); if (so) Bt.jogarHorda(so); else if (nz >= 0) IA.horda(z, dt); }
  return { humanos: B.estado === "vitoria", t: t, muros: B.camada + (B.estado === "derrota" ? 1 : 0), enviados: B.versus.enviados, jogadas: B.versus.jogadas, sobraPraga: B.versus.praga, sobra: B.recursos };
}
if (arg("versus", false)) {
  ["renda", "rendaCresce", "forca", "forcaCresce", "tempo", "pragaInicial", "bonusMuro", "bonusCamada", "premio"].forEach(function(k) { if (arg("v" + k, false) !== false) ctx.VERSUS[k] = +arg("v" + k); });   // experiências: --vrenda 20 --vforca 2
  if (arg("cartas", false)) {   // --cartas: cada carta sozinha contra o robô humano normal (e "nada": ninguém manda zumbi)
    const N = +arg("n", 12);
    ["nada"].concat(ctx.HORDA.map(function(c) { return c.id; })).forEach(function(id) {
      let v = 0, m = 0, env = 0, t = 0;
      for (let i = 0; i < N; i++) { const r = id === "nada" ? versus(+arg("h", 1), -1) : versus(+arg("h", 1), 1, id); if (r.humanos) v++; m += r.muros; env += r.enviados; t += r.t; }
      console.log(id.padEnd(14) + " humanos vencem " + String(Math.round(v / N * 100)).padStart(3) + "% · muros caídos " + (m / N).toFixed(1) + " · enviados " + Math.round(env / N) + " · " + Math.round(t / N) + "s");
    });
    process.exit(0);
  }
  const N = +arg("n", 30), pares = arg("h", false) !== false || arg("z", false) !== false ? [[+arg("h", 2), +arg("z", 2)]] : [[2, 2], [1, 1], [0, 0], [1, 2], [2, 1], [0, 1], [1, 0]];
  pares.forEach(function(p) {
    let v = 0, t = 0, m = 0, env = 0, pr = 0, sb = 0;
    for (let i = 0; i < N; i++) { const r = versus(p[0], p[1]); if (r.humanos) v++; t += r.t; m += r.muros; env += r.enviados; pr += r.sobraPraga; sb += r.sobra; }
    console.log("humano nv" + p[0] + " x horda nv" + p[1] + ": humanos vencem " + Math.round(v / N * 100) + "% · " + Math.floor(t / N / 60) + "m" + String(Math.round(t / N % 60)).padStart(2, "0") + "s · muros caídos " + (m / N).toFixed(1) + " · zumbis enviados " + Math.round(env / N) + " · sobra praga " + Math.round(pr / N) + " · sobra minério " + Math.round(sb / N));
  });
  process.exit(0);
}
const fases = String(arg("fases", "1,2,3,4,5,6,7,8,9,10")).split(",").map(Number), N = +arg("n", 8), nivel = +arg("nivel", 1), burro = !!arg("burro", false);
// nível médio das cartas: 1 até a fase 4, depois 2 (cópias das caixas)
fases.forEach(function(nf) {
  let v = 0, t = 0, muros = 0, sobra = 0, tot = 0, fu = 0, co = 0;
  for (let i = 0; i < N; i++) { const r = jogar(nf, burro, nf <= 4 ? nivel : nivel + 1); if (r.venceu) v++; t += r.t; muros += r.muros; sobra += r.sobra; tot = r.total; fu += r.furias; co += r.coletas; }
  console.log("fase " + nf + ": vence " + Math.round(v / N * 100) + "% · " + Math.floor(t / N / 60) + "m" + String(Math.round(t / N % 60)).padStart(2, "0") + "s · muros caídos " + (muros / N).toFixed(1) + " · sobra " + Math.round(sobra / N) + " · zumbis " + tot + " · fogo total " + (fu / N).toFixed(1) + " · coletas " + Math.round(co / N));
});
if (arg("debug", false)) { const B = ctx.Batalha.B; console.log("restam", B.zumbis.map(function(z) { return z.id + "@" + Math.round(z.x) + (z.sub ? "s" : "") + " hp" + Math.round(z.vida) + (z.batendo ? " batendo" : ""); }).join(", "), "| fila", B.fila.length, "| fabricas", B.fabricas.map(function(f) { return f.viva ? Math.round(f.vida) : "-"; }).join(","), "| esq", B.esquadroes.map(function(e) { return e.id + "@" + Math.round(e.x); }).join(" ")); }
