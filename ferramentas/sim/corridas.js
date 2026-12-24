"use strict";
// SIMULADOR: node ferramentas/sim/corridas.js [partidas]  -> tempo, pontos e motivo das perdas para jogadores de vários níveis.
// Serve para equilibrar (dados.js): quem nunca jogou deve durar uns 2 a 3 min; médio, 4 a 5; quem joga bem, 6 a 9. Segurar sem parar ou ficar apertando: menos de 1 (o dono achou a v3, com 73 s para o novato, quase impossível, e a v4, com 320 s, fácil demais).
const Corrida = require("../../js/jogo/motor.js"), N = +(process.argv[2] || 60), DT = 1 / 60;
const JOGADORES = [
  ["não solta o botão", () => true],
  ["aperta sem parar", (c) => Math.floor(c.t * 5) % 2 === 0],
  ["nunca atira", () => false],
  ["iniciante", { atraso: 0.14, erro: 0.34, folga: 0.35, medo: 4.6, cego: 0.4, semTroca: true }],   // pessoa de verdade na 1ª vez: dedo atrasado, não repara em muita coisa, não sabe trocar frente/trás
  ["novato", { atraso: 0.14, erro: 0.2, folga: 0.3, medo: 4.3, cego: 0.3 }],
  ["médio", { atraso: 0.1, erro: 0.13, folga: 0.28, medo: 4.2, cego: 0.13 }],
  ["bom", { atraso: 0.06, erro: 0.08, folga: 0.22, medo: 4.3, cego: 0.05 }],
  ["craque", { atraso: 0.03, erro: 0.04, folga: 0.25, medo: 4.5, cego: 0.015 }]
];
// cego = chance de não reparar numa coisa; atraso/erro = mão; folga = quanto limpo exige para apertar; medo = quando atira de qualquer jeito
const SO = process.argv[3] || "";
JOGADORES.forEach(function(j) {
  if (SO && j[0].indexOf(SO) < 0) return;
  const ts = [], ps = [], cb = []; let est = 0, tipos = {}, ac = 0, tr = 0, fb = 0, et = 0, nv = [];
  for (let n = 0; n < N; n++) {
    const c = Corrida.nova({ abertura: ["ladrao", "febre", "turbo"][n % 3], avisar: function(e) { if (e === "estouro") est++; if (e === "triz") tr++; } }), p = typeof j[1] === "function" ? null : Object.assign({}, j[1]);
    while (c.vivo && c.t < 1200) Corrida.passo(c, DT, p ? Corrida.piloto(c, p) : j[1](c));
    ts.push(c.t); ps.push(c.pontos); cb.push(c.maiorCombo); ac += c.acertos; fb += c.febres; et += c.ets; nv.push(c.nivel); for (const k in c.tipos) tipos[k] = (tipos[k] || 0) + c.tipos[k];
  }
  ts.sort((a, b) => a - b); ps.sort((a, b) => a - b); const m = (l, q) => l[Math.floor((l.length - 1) * q)];
  console.log(j[0].padEnd(18), "tempo", m(ts, 0.1).toFixed(0) + "/" + m(ts, 0.5).toFixed(0) + "/" + m(ts, 0.9).toFixed(0) + " s", " pontos", Math.round(m(ps, 0.5)), " combo", Math.max.apply(null, cb), " acertos", (ac / N).toFixed(1), " estouros", (est / N).toFixed(1), " trizes", (tr / N).toFixed(1), " febres", (fb / N).toFixed(1), " ETs", (et / N).toFixed(1), " nível", nv.sort((a, b) => a - b)[N >> 1], SO ? " pol " + ((tipos.policia || 0) / N).toFixed(1) + " obras " + ((tipos.barreira || 0) / N).toFixed(1) : "");
});
