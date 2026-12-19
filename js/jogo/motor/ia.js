"use strict";

// =========================
// JOGADORES ROBÔS: jogam com as mesmas regras de uma pessoa (chamam Batalha.jogarCarta, jogarHorda...).
// Usados no modo Humanos x Zumbis contra o computador e no simulador (ferramentas/sim/fases.js --versus).
//   st = IA.novo(nivel)   nivel 0 (fácil), 1 (normal), 2 (difícil): muda a rapidez e a esperteza
//   IA.prepararHumano()   monta a defesa antes do Começar
//   IA.humano(st, dt)     defende: cartas, fábricas, suportes e morteiro
//   IA.horda(st, dt)      comanda os zumbis: escolhe o que mandar conforme a defesa do outro lado
// =========================
const IA = (function() {
  const VALOR = ["tanque", "misseis", "metralhadora", "lancachamas", "bazuca", "granadeiros", "jipe", "atiradores", "blindado", "fuzileiros", "torreta", "medicos", "arame", "minas"];
  function novo(nivel) { return { nivel: nivel === undefined ? 1 : nivel, t: 0.5, tm: 1, guarda: null, tGuarda: 0 }; }
  function tem(B, id) { return B.esquadroes.some(function(e) { return e.id === id; }); }
  function vivas(B) { return B.fabricas.filter(function(f) { return f.viva; }).length; }

  // ---------- humanos ----------
  function cartaHumano(B) {
    const dk = B.deck;
    for (let i = 0; i < 2; i++) { const id = ["arame", "minas"][i]; if (dk.indexOf(id) >= 0 && !tem(B, id) && B.recursos >= CARTA[id].custo && typeof Batalha.jogarCarta(id) === "object") return true; }
    const m = Batalha.muroFrente();
    if (dk.indexOf("reforco") >= 0 && m.vida < m.max * 0.45 && B.recursos >= 300 && B.estado === "batalha") { Batalha.jogarCarta("reforco"); return true; }
    for (let i = 0; i < VALOR.length; i++) { const id = VALOR[i]; if (dk.indexOf(id) < 0 || id === "arame" || id === "minas") continue; if (B.recursos >= CARTA[id].custo && typeof Batalha.jogarCarta(id) === "object") return true; }
    return false;
  }
  function prepararHumano(st) {
    const B = Batalha.B; if (!B) return;
    if ((!st || st.nivel > 0) && Batalha.custoFabrica() !== null && B.recursos >= Batalha.custoFabrica() + 600) Batalha.construirFabrica();
    let g = 0; while (cartaHumano(B) && g++ < 20) {}
  }
  function humano(st, dt) {
    const B = Batalha.B; if (!B || B.estado !== "batalha") return;
    st.t -= dt; st.tm -= dt;
    if (st.tm <= 0 && B.zumbis.length) { Batalha.atirarMorteiro(); st.tm = [4, 2.4, 1.6][st.nivel]; }
    const cavando = B.zumbis.some(function(z) { return z.vivo && z.sub; });
    st.tg = (st.tg || 0) - dt; if (cavando && st.tg <= 0) { Batalha.detonar(); st.tg = [8, 4, 2.6][st.nivel]; }   // carga do túnel
    if (st.t > 0) return;
    st.t = [3.2, 1.6, 1][st.nivel];
    if (st.nivel > 0 && Batalha.custoFabrica() !== null && vivas(B) < 3 && B.tBatalha < 70 && B.recursos >= Batalha.custoFabrica() + 200) Batalha.construirFabrica();
    else cartaHumano(B);
    if (st.nivel > 0 && cavando && Batalha.custoGuarda() !== null && B.guardas.length < st.nivel && B.recursos >= Batalha.custoGuarda() + 150) Batalha.comprarGuarda();   // sentinela: normal compra 1, difícil até 2
    if (st.nivel > 0) B.suportes.forEach(function(s, i) { if (Batalha.suportePronto(s)) Batalha.usarSuporte(i); });
  }

  // ---------- horda ----------
  // fácil: demora e escolhe ao acaso. normal: escolhe conforme a defesa, entre o que dá para pagar na hora.
  // difícil: mais rápido, e escolhe primeiro o que quer e junta praga até dar (quem gasta na hora só compra o barato).
  const POUPA = 0.4;   // chance de o robô normal juntar praga para um zumbi caro em vez de gastar no que dá na hora
  function horda(st, dt) {
    const B = Batalha.B; if (!B || !B.versus || B.estado !== "batalha") return;
    st.t -= dt; if (st.t > 0) return;
    st.t = [4.5, 1.5, 0.8][st.nivel] * (0.7 + Math.random() * 0.6);
    const m = Batalha.muroFrente(), atras = B.esquadroes.filter(function(e) { return e.lugar === "atras"; }).length, fabs = vivas(B);
    const peso = st.nivel === 0 ? { h_bando: 1, h_corredores: 1, h_escudos: 1, h_cuspidores: 1, h_bruto: 1, h_inchado: 1, h_toupeiras: 1, h_blindados: 1 }
      : { h_bando: 2, h_corredores: 1.6, h_escudos: atras >= 3 ? 2.5 : 1, h_cuspidores: atras >= 2 ? 2.5 : 0.6, h_bruto: 3,
        h_inchado: m.vida > m.max * 0.3 ? 2.5 : 0.8, h_toupeiras: fabs >= 2 ? 1.6 : 0.3, h_blindados: 3, h_gigante: 4, h_chefe: 6 };
    // o difícil escolhe primeiro o que quer mandar e junta praga até dar (senão só compraria o que é barato)
    if (st.guarda) { const r = Batalha.jogarHorda(st.guarda); if (r === "praga" && B.tBatalha < st.tGuarda) return; st.guarda = null; if (r === true) return; }
    const poupa = st.nivel === 2 || (st.nivel === 1 && Math.random() < POUPA);   // o normal às vezes também junta praga para um zumbi grande
    const ops = Object.keys(peso).filter(function(id) { const r = Batalha.hordaPronta(id); return r === true || (poupa && r === "praga"); });
    if (!ops.length) return;
    let tot = 0; ops.forEach(function(id) { tot += peso[id]; });
    let r = Math.random() * tot;
    for (let i = 0; i < ops.length; i++) { r -= peso[ops[i]]; if (r <= 0) { if (Batalha.jogarHorda(ops[i]) === "praga") { st.guarda = ops[i]; st.tGuarda = B.tBatalha + 12; } break; } }
  }

  return { novo: novo, humano: humano, horda: horda, prepararHumano: prepararHumano };
})();
