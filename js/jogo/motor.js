"use strict";

// =========================
// MOTOR DA CORRIDA: só regras, sem desenho nem som (roda também no Node, no simulador).
//   const c = Corrida.nova({ habilidades: { lento: 1 }, avisar: function(evento, dado) {} });
//   Corrida.passo(c, dt, segurando)   Corrida.trocarLugar(c)   Corrida.usar(c, "lento")   Corrida.reviver(c)
// Regras do dono: o carro anda sozinho no meio da rua; segurar solta 2 lasers (um de cada lado, da janela da frente ou de trás);
// parede e cruzamento vazio dão pontos enquanto o laser acerta; pessoa, árvore, objeto e veículo tiram; no máximo 5 s sem atirar
// (aí ele estoura sozinho); 500 pontos perdidos no total = fim.
// Eventos (avisar): parede, cruz, acerto, triz, fim-raio, combo, estouro, alvo, bairro, onda, habilidade, imune, acabou, tiro, solta
// =========================
const Corrida = (function() {
  const D = typeof module !== "undefined" ? require("./dados.js") : { REGRAS: REGRAS, COISAS: COISAS, BAIRROS: BAIRROS, TAM_BAIRRO: TAM_BAIRRO, HAB: HAB };
  const R = D.REGRAS, C = D.COISAS, LADOS = [-1, 1];
  const VISTA = 760;   // até onde a rua já está pronta à frente do carro

  function nova(op) {
    op = op || {};
    const c = { t: 0, s: 0, v: R.velMin, dif: 0, vivo: true, pontos: 0, perdidos: 0, combo: 1, comboT: 0, semTiro: 0, estouro: 0,
      atirando: false, raioT: 0, raioPts: 0, raioSujo: false, minimo: 0, lugar: op.lugar || "frente", bairro: 0, facil: !!op.facil,
      coisas: [], quadras: [], alvos: [], geradoAte: 0, nBloco: 0, proxTransito: 3, onda: "", rodou: 0,
      hab: {}, ativa: {}, acertos: 0, trizes: 0, maiorCombo: 1, limpoT: 0, tipos: {}, saiu: { "-1": 9, "1": 9 }, raios: { "-1": null, "1": null },
      avisar: op.avisar || function() {}, sorte: op.sorte || Math.random, revivido: false };
    Object.keys(op.habilidades || {}).forEach(function(id) { c.hab[id] = { nivel: op.habilidades[id], recarga: 0 }; });
    c.quadras.push({ s0: -400, s1: 0, cruz: 0, bairro: 0 }); c.geradoAte = 0;
    gerar(c);
    return c;
  }
  function entre(c, a, b) { return a + (b - a) * c.sorte(); }
  function mistura(a, b, k) { return a + (b - a) * k; }
  function curva(t, tempo) { return 1 - Math.exp(-t / tempo); }
  function velEm(t) { return mistura(R.velMin, R.velMax, curva(t, R.velTempo)) + Math.max(0, t - 150) * 0.12; }   // nunca para de acelerar

  // ---------- a rua que vem pela frente ----------
  function por(c, tipo, lado, s, extra) {
    const m = C[tipo], o = { tipo: tipo, lado: lado, s: s, c: m.c, l: m.l, d: m.d, v: 0, hit: 0, cara: Math.floor(c.sorte() * 1000), fase: c.sorte() * 6 };
    if (extra) Object.assign(o, extra);
    c.coisas.push(o); return o;
  }
  function sortear(c, pesos) {
    let soma = 0; for (const k in pesos) soma += pesos[k];
    let x = c.sorte() * soma; for (const k in pesos) { x -= pesos[k]; if (x <= 0) return k; } return Object.keys(pesos)[0];
  }
  // um grupo de coisas de um lado, de s0 a s1
  function grupo(c, lado, s0, s1, pesos, folga) {
    let s = s0 + entre(c, 0, 8), carro = -999;
    while (s < s1) {
      const tipo = sortear(c, pesos), m = C[tipo];
      if (m.auto && s - carro < 4) { s += 6; continue; }
      const o = por(c, tipo, lado, s + m.c / 2);
      if (m.gente && c.sorte() < 0.55) o.v = (c.sorte() < 0.5 ? -1 : 1) * entre(c, 8, 17);
      if (m.auto) carro = s + m.c;
      s += m.c + entre(c, 3, folga);
    }
  }
  function gerarQuadra(c) {
    const s0 = c.geradoAte, bairro = Math.floor(s0 / D.TAM_BAIRRO) % D.BAIRROS.length, B = D.BAIRROS[bairro], n = c.nBloco++;
    // dificuldade e velocidade previstas para quando o carro chegar lá
    const tCh = c.t + Math.max(0, s0 - c.s) / c.v, dif = curva(tCh, R.difTempo), v = velEm(tCh);
    const aperto = Math.max(0, Math.min(2.2, (tCh - R.apertoDe) / R.apertoTempo));   // depois de um tempo os trechos limpos encolhem: aí vem o dilema de verdade
    // ondas: de vez em quando uma quadra lotada ("rush") e, logo depois, uma quadra livre (hora de segurar e subir o combo)
    let onda = "";
    if (n >= 5) { const m = n % 9; if (m === 6) onda = "rush"; else if (m === 7) onda = "livre"; else if (m === 2 && n > 9) onda = "multidao"; }
    let comp = Math.round(entre(c, 300, 470) + (v - R.velMin) * 1.2), s = s0;
    if (onda === "livre") comp = Math.round(v * 3.4);
    const fim = s0 + comp;
    if (n === 0) {   // começo: rua limpa e depois um obstáculo de cada lado, para aprender a segurar e a soltar
      s = 300; por(c, "arvore", -1, s); por(c, "arvore", 1, s + 6); por(c, "pessoa", -1, s + 22); s += 120;
    }
    if (onda !== "livre") {
      const cheio = onda === "rush" ? 1.7 : onda === "multidao" ? 1.35 : 1;
      const pesos = onda === "multidao" ? { pessoa: 6, barraca: 1, cone: 1 } : B.coisas;
      while (s < fim) {
        s += v * mistura(1.75, 0.72, dif) * entre(c, 0.75, 1.3) / Math.sqrt(cheio) / (1 + aperto * 0.45);                  // trecho limpo
        const g = v * mistura(0.32, 1.2, dif) * entre(c, 0.6, 1.4) * cheio * (1 + aperto * 0.9), e = Math.min(fim - 12, s + g);   // trecho com coisas
        if (s >= fim - 20) break;
        const dois = c.sorte() < mistura(0.4, 0.75, dif), lado = c.sorte() < 0.5 ? -1 : 1, folga = mistura(26, 12, dif);
        grupo(c, lado, s, e, pesos, folga); if (dois) grupo(c, -lado, s, e, pesos, folga);
        s = e;
      }
    }
    // painéis dourados na parede
    const qAlvos = onda === "livre" ? 3 : c.sorte() < 0.55 ? 1 : 0;
    for (let k = 0; k < qAlvos; k++) c.alvos.push({ s: entre(c, s0 + 40, fim - 40), lado: c.sorte() < 0.5 ? -1 : 1, c: 26, pego: false });
    // o cruzamento: vazio dá muito ponto; com carro esperando, tira
    const cruz = { s0: s0, s1: fim, cruz: R.cruz, bairro: bairro, onda: onda, n: n, semente: Math.floor(c.sorte() * 1e6), aviso: false };
    if (n > 0 && onda !== "livre") LADOS.forEach(function(l) {
      if (c.sorte() < mistura(0.22, 0.6, dif)) por(c, "carroCruz", l, fim + R.cruz * (l < 0 ? 0.3 : 0.7), { espera: true });
    });
    c.quadras.push(cruz); c.geradoAte = fim + R.cruz;
  }
  function gerar(c) { while (c.geradoAte < c.s + VISTA + 300) gerarQuadra(c); }

  // trânsito que anda: na direita vai no mesmo sentido (mais devagar), na esquerda vem de frente; motos às vezes ultrapassam por trás
  function transito(c, dt) {
    c.proxTransito -= dt; if (c.proxTransito > 0 || c.t < 9) return;
    const rush = quadraEm(c, c.s + 300).onda, q = rush === "rush" ? 0.55 : rush === "livre" ? 2.5 : 1;
    c.proxTransito = mistura(5.2, 1.9, c.dif) * entre(c, 0.7, 1.35) * q;
    if (rush === "livre" || c.ativa.buzina) return;
    const lado = c.sorte() < 0.5 ? -1 : 1, x = c.sorte();
    let tipo = x < 0.62 ? "carroVai" : x < 0.9 ? "motoVai" : "onibus", v = lado > 0 ? c.v * entre(c, 0.45, 0.62) : -entre(c, 40, 70), s = c.s + VISTA - 60;
    if (tipo === "motoVai" && lado > 0 && c.sorte() < 0.5) { s = c.s - 330; v = c.v * 1.32; }   // moto que ultrapassa
    const meio = C[tipo].c / 2 + 30;
    if (c.coisas.some(function(o) { return o.lado === lado && C[o.tipo].anda && Math.abs(o.s - s) < meio + o.c / 2; })) return;
    por(c, tipo, lado, s, { v: v, vq: v });
  }
  function quadraEm(c, s) { for (let i = c.quadras.length - 1; i >= 0; i--) if (s >= c.quadras[i].s0) return c.quadras[i]; return c.quadras[0]; }
  function noCruzamento(c, s) { const q = quadraEm(c, s); return q.cruz && s >= q.s1 ? q : null; }

  // ---------- o que o laser acerta de um lado, numa posição s ----------
  function oQueAcerta(c, lado, s) {
    let perto = null, dist = 1e9;
    for (let i = 0; i < c.coisas.length; i++) {
      const o = c.coisas[i];
      if (o.lado !== lado || o.some || Math.abs(o.s - s) > o.c / 2) continue;
      const d = o.d - o.l / 2; if (d < dist && d > 8) { dist = d; perto = o; }
    }
    if (perto) return { que: "coisa", coisa: perto, d: dist };
    if (noCruzamento(c, s)) return { que: "cruz", d: 200 };
    return { que: "parede", d: R.parede };
  }
  function posLaser(c, lugar) { return c.s + (lugar === "frente" ? R.laserFrente : R.laserTras); }
  function somar(c, n) { c.pontos += n; c.raioPts += n; }
  function acertar(c, o) {
    o.hit = c.t || 0.001; const perde = C[o.tipo].perde;
    if (C[o.tipo].gente) o.v = -46;   // sai correndo para trás, torrado e bravo
    c.raioSujo = true; c.comboT = 0;
    if (c.combo > 1) { c.combo = 1; c.avisar("combo", 0); }
    if (c.ativa.escudo) { c.avisar("imune", { coisa: o }); return; }
    c.acertos++; c.tipos[o.tipo] = (c.tipos[o.tipo] || 0) + 1;
    perder(c, perde); c.avisar("acerto", { coisa: o, perde: perde });
  }
  function perder(c, n) { c.perdidos = Math.min(R.limitePerdidos, c.perdidos + n); }
  // quanto tempo falta para alguma coisa ainda inteira entrar na linha do laser (dos dois lados)
  function tempoAteCoisa(c, s, cego) {
    let m = 9;
    for (let i = 0; i < c.coisas.length; i++) {
      const o = c.coisas[i], vr = vel(c) - o.v; if (o.hit || o.some || (cego && naoViu(c, o, cego))) continue;
      const f = o.s - o.c / 2 - s; if (vr > 5 && f > 0) m = Math.min(m, f / vr);
    }
    return m;
  }
  function naoViu(c, o, p) { if (o.cego === undefined) o.cego = c.sorte() < p; return o.cego; }   // o piloto do simulador se distrai
  function vel(c) { return c.v * (c.ativa.lento ? 0.5 : 1); }

  function passo(c, dt, segurando) {
    if (!c.vivo) return;
    c.t += dt; c.dif = curva(c.t, R.difTempo); c.v = Math.min(330, velEm(c.t));
    if (c.facil && c.t < 25) c.v *= mistura(0.86, 1, c.t / 25);
    const v = vel(c); c.s += v * dt;
    Object.keys(c.ativa).forEach(function(id) { c.ativa[id] -= dt; if (c.ativa[id] <= 0) { delete c.ativa[id]; c.avisar("habilidade", { id: id, fim: true }); } });
    for (const id in c.hab) if (c.hab[id].recarga > 0) c.hab[id].recarga = Math.max(0, c.hab[id].recarga - dt);
    // coisas que andam
    const freio = c.ativa.lento ? 0.5 : 1;
    for (let i = c.coisas.length - 1; i >= 0; i--) {
      const o = c.coisas[i], m = C[o.tipo];
      if (o.s < c.s - 420 || o.s > c.s + 1300 || (o.some && c.t - o.some > 1.5)) { c.coisas.splice(i, 1); continue; }
      if (o.hit && m.anda) o.v += (0 - o.v) * Math.min(1, dt * 3);       // veículo acertado encosta
      else if (m.anda) {   // não atravessa quem vai na frente
        let alvo = o.vq;
        for (let k = 0; k < c.coisas.length; k++) { const p = c.coisas[k]; if (p !== o && p.lado === o.lado && C[p.tipo].anda) { const f = (p.s - o.s) * (o.v < 0 ? -1 : 1) - (p.c + o.c) / 2; if (f > -10 && f < 22) alvo = Math.abs(p.v) < Math.abs(alvo) ? p.v : alvo; } }
        o.v += (alvo - o.v) * Math.min(1, dt * 5);
      }
      if (o.v) o.s += o.v * dt * freio;
      if (m.gente && !o.hit && o.v && noCruzamento(c, o.s + Math.sign(o.v) * 14)) o.v = -o.v;   // pedestre dá meia-volta na esquina
      if (o.foge) o.d += dt * 40 * o.foge;
    }
    while (c.quadras.length > 2 && c.quadras[1].s0 < c.s - 420) c.quadras.shift();
    while (c.alvos.length && c.alvos[0].s < c.s - 420) c.alvos.shift();
    gerar(c); transito(c, dt);
    const q = quadraEm(c, c.s + 40);
    if (q.bairro !== c.bairro) { c.bairro = q.bairro; c.avisar("bairro", q.bairro); }
    const qf = quadraEm(c, c.s + 260); if (qf.onda && !qf.aviso) { qf.aviso = true; c.avisar("onda", qf.onda); }

    // ---- laser ----
    const era = c.atirando, sL = posLaser(c, c.lugar);
    if (c.minimo > 0) c.minimo -= dt;
    if (c.estouro > 0) c.estouro -= dt;
    const quer = segurando || c.minimo > 0 || c.estouro > 0;
    if (quer && !era) {
      c.atirando = true; c.minimo = R.tiroMinimo; c.raioT = 0; c.raioPts = 0; c.raioSujo = c.estouro > 0; c.avisar("tiro");
      if (!c.estouro && Math.min(c.saiu["-1"], c.saiu["1"]) < R.triz && !tapa(c, sL)) triz(c);
    } else if (!quer && era) {
      c.atirando = false;
      if (!c.raioSujo && c.raioT > 0.45 && tempoAteCoisa(c, sL) < R.triz) triz(c);
      c.avisar("solta", { pts: c.raioPts, t: c.raioT, limpo: !c.raioSujo });
    }
    LADOS.forEach(function(l) { const a = oQueAcerta(c, l, sL); if (a.que === "coisa" && !a.coisa.hit) c.saiu[l] = 0; else c.saiu[l] += dt; });
    if (c.atirando) {
      c.semTiro = 0; c.raioT += dt; c.minimo = Math.max(c.minimo, 0);
      const lugares = c.ativa.duplo ? ["frente", "tras"] : [c.lugar]; let limpo = true, ganhou = 0;
      lugares.forEach(function(lg) {
        const s = posLaser(c, lg);
        LADOS.forEach(function(l) {
          const a = oQueAcerta(c, l, s); if (lg === c.lugar) c.raios[l] = a; else c.raios[l + "b"] = a;
          if (a.que === "coisa") { limpo = false; if (!a.coisa.hit) acertar(c, a.coisa); }
          else if (!(c.estouro > 0)) {
            ganhou += (a.que === "cruz" ? R.ptsCruz : R.ptsParede) * dt * c.combo;
            if (a.que === "cruz") { const qc = noCruzamento(c, s); if (!qc["b" + l]) { qc["b" + l] = true; c.avisar("cruz", { lado: l }); } }
            else for (let k = 0; k < c.alvos.length; k++) { const al = c.alvos[k]; if (!al.pego && al.lado === l && Math.abs(al.s - s) < al.c / 2) { al.pego = true; somar(c, R.ptsAlvo * c.combo); c.avisar("alvo", { alvo: al, pts: R.ptsAlvo * c.combo }); } }
          }
        });
      });
      if (ganhou) somar(c, ganhou);
      if (limpo && !(c.estouro > 0)) {
        c.limpoT += dt; c.comboT += dt; const n = Math.min(R.comboMax, 1 + Math.floor(c.comboT / R.comboSeg));
        if (n > c.combo) { c.combo = n; c.maiorCombo = Math.max(c.maiorCombo, n); c.avisar("combo", n); }
      }
    } else {
      c.raios["-1"] = c.raios["1"] = null; c.semTiro += dt;
      if (c.semTiro >= R.semTiroMax) { c.semTiro = 0; c.estouro = R.estouroTempo; if (!c.ativa.escudo) perder(c, R.estouroPerde); c.comboT = 0; c.combo = 1; c.avisar("estouro", R.estouroPerde); }
    }
    if (c.perdidos >= R.limitePerdidos) { c.vivo = false; c.atirando = false; c.avisar("acabou"); }
  }
  function tapa(c, s, cego) { return LADOS.some(function(l) { const a = oQueAcerta(c, l, s); return a.que === "coisa" && !a.coisa.hit && !(cego && naoViu(c, a.coisa, cego)); }); }
  function triz(c) { if (c.t - (c.ultTriz || -9) < R.trizEspera) return; c.ultTriz = c.t; const p = R.ptsTriz * c.combo; c.trizes++; c.pontos += p; c.avisar("triz", p); }
  function trocarLugar(c, para) { const n = para || (c.lugar === "frente" ? "tras" : "frente"); if (n === c.lugar) return false; c.lugar = n; c.avisar("lugar", n); return true; }

  function usar(c, id) {
    const h = c.hab[id], d = D.HAB[id]; if (!h || !d || h.recarga > 0 || !c.vivo) return false;
    const k = h.nivel - 1; h.recarga = d.recarga[k];
    if (d.dur[k]) c.ativa[id] = d.dur[k];
    if (id === "reparo") c.perdidos = Math.max(0, c.perdidos - d.val[k]);
    if (id === "buzina") c.coisas.forEach(function(o) {   // gente corre para dentro, veículos somem na frente
      if (o.hit || o.some || o.s < c.s - 60 || o.s > c.s + 620) return;
      if (C[o.tipo].gente) { o.some = c.t || 0.001; o.foge = 0.9; } else if (C[o.tipo].anda) { o.some = c.t || 0.001; o.vq = o.v = c.v * 2.4; }
    });
    c.avisar("habilidade", { id: id, nivel: h.nivel }); return true;
  }
  function reviver(c) { c.vivo = true; c.revivido = true; c.perdidos = Math.floor(R.limitePerdidos / 2); c.semTiro = 0; c.estouro = 0; c.atirando = false; c.ativa.escudo = 3; }

  // ---------- piloto automático (menu e simulador): erro = atraso/tremor da mão em segundos, atencao = quanto enxerga à frente ----------
  function piloto(c, p) {
    const sL = posLaser(c, c.lugar);
    if (p.muda === undefined || c.t >= p.muda) {
      const limpoAgora = !tapa(c, sL, p.cego), falta = tempoAteCoisa(c, sL, p.cego), aperto = c.semTiro > (p.medo || 3.9);
      const quer = (limpoAgora && falta > (p.folga || 0.3)) || aperto;
      if (quer !== p.quer) { if (!p.prox) p.prox = c.t + Math.max(0, (p.atraso || 0) + (c.sorte() * 2 - 1) * (p.erro || 0)); if (c.t >= p.prox) { p.quer = quer; p.prox = 0; } }
      else p.prox = 0;
    }
    return !!p.quer;
  }
  return { nova: nova, passo: passo, usar: usar, reviver: reviver, trocarLugar: trocarLugar, piloto: piloto, oQueAcerta: oQueAcerta, posLaser: posLaser,
    quadraEm: quadraEm, noCruzamento: noCruzamento, tempoAteCoisa: tempoAteCoisa, vel: vel, VISTA: VISTA };
})();
if (typeof module !== "undefined") module.exports = Corrida;
