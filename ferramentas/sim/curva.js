"use strict";
// CURVA DE DIFICULDADE: node ferramentas/sim/curva.js  -> o que o jogador enfrenta em cada trecho da corrida (sem deixar perder):
// velocidade, % do tempo em que o laser da frente bateria em algo, vezes por minuto que é preciso soltar o botão e maior aperto entre um e outro.
// Serve para ver se a corrida esquenta cedo o bastante sem começar impossível.
const path = require("path"), Corrida = require(path.resolve(process.argv[2] || path.join(__dirname, "../.."), "js/jogo/motor.js")), N = 16, DT = 1 / 60;
const F = [[8, 20], [20, 35], [35, 50], [50, 70], [70, 90], [90, 120], [120, 150], [150, 180], [180, 240]], R = F.map(() => ({ n: 0, v: 0, b: 0, s: 0, perde: 0 }));
for (let k = 0; k < N; k++) {
  const p = { atraso: 0.1, erro: 0.13, folga: 0.28, medo: 4.2, cego: 0.13 }; let faixa = null, era = false;
  const c = Corrida.nova({ abertura: ["ladrao", "febre", "turbo"][k % 3], avisar: (e, x) => { if (e === "acerto" && faixa) faixa.perde += x.perde; } });
  while (c.t < 240) {
    const i = F.findIndex((f) => c.t >= f[0] && c.t < f[1]); faixa = R[i] || null; Corrida.passo(c, DT, Corrida.piloto(c, p)); c.perdidos = Math.min(c.perdidos, 120);
    if (!faixa) continue; const s = Corrida.posLaser(c, c.lugar), b = [-1, 1].some((l) => { const a = Corrida.oQueAcerta(c, l, s); return a.que === "coisa" && !a.coisa.hit; });
    faixa.n++; faixa.v += Corrida.vel(c); if (b) faixa.b++; if (b && !era) faixa.s++; era = b;
  }
}
console.log("trecho (s)   veloc.  bloqueado  soltar/min  perde/min (jogador médio)");
R.forEach((r, i) => console.log((F[i][0] + "-" + F[i][1]).padEnd(12), (r.v / r.n).toFixed(0).padStart(5), (100 * r.b / r.n).toFixed(0).padStart(9) + "%", (r.s / (r.n * DT) * 60).toFixed(0).padStart(10), (r.perde / (r.n * DT) * 60).toFixed(0).padStart(10)));
