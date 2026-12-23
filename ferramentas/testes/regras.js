"use strict";
// =========================
// TESTE DAS REGRAS (sem navegador): node ferramentas/testes/regras.js  -> confere no motor cada regra pedida pelo dono do jogo
// =========================
const Corrida = require("../../js/jogo/motor.js"), D = require("../../js/jogo/dados.js"), R = D.REGRAS, DT = 1 / 60;
let falhas = 0; function confere(n, ok, x) { console.log((ok ? "  ok    " : "  FALHA ") + n + (ok || x === undefined ? "" : "  " + JSON.stringify(x))); if (!ok) falhas++; }
// rua reta sem nada (ou só com o que o teste põe)
function rua(op) { const ev = [], c = Corrida.nova(Object.assign({ avisar: (e, x) => ev.push([e, x]) }, op || {})); c.coisas.length = 0; c.alvos.length = 0; c.quadras = [{ s0: -400, s1: 90000, cruz: 0, bairro: 0 }]; c.geradoAte = 90074; c.proxTransito = 1e9; c.ev = ev; c.nEv = (n) => ev.filter((e) => e[0] === n).length; return c; }
function anda(c, seg, aperta) { for (let i = 0; i < seg * 60 - 0.5; i++) Corrida.passo(c, DT, typeof aperta === "function" ? aperta(c) : aperta); }
const por = (c, tipo, lado, ds) => { const m = D.COISAS[tipo], o = { tipo, lado, s: Corrida.posLaser(c, c.lugar) + ds, c: m.c, l: m.l, d: m.d, v: 0, hit: 0, cara: 0, fase: 0 }; c.coisas.push(o); return o; };

let c = rua(), s0 = c.s; anda(c, 1, false); confere("o carro vai reto sozinho", c.s > s0 + 90 && c.pontos === 0);
c = rua(); anda(c, 1, true); confere("segurar: 2 lasers, um de cada lado, os dois na parede", c.raios["-1"].que === "parede" && c.raios["1"].que === "parede");
const p1 = c.pontos; anda(c, 1, true); confere("parede dá pontos enquanto o laser acerta", p1 > 15 && c.pontos > p1 + 15, [p1, c.pontos]);
anda(c, 1, false); const p2 = c.pontos; anda(c, 1, false); confere("solto não dá pontos", c.pontos === p2);
c = rua(); c.quadras = [{ s0: -400, s1: -50, cruz: 0, bairro: 0 }, { s0: -50, s1: -40, cruz: 9000, bairro: 0 }]; anda(c, 1, true); confere("cruzamento vazio dá mais pontos que a parede (" + R.ptsCruz + " x " + R.ptsParede + ")", c.pontos > p1 * 2.5 && c.raios["1"].que === "cruz", [c.pontos, p1]);
["pessoa", "arvore", "hidrante", "lixeira", "banco", "carro", "moto", "carroVai", "motoVai", "onibus", "carroCruz"].forEach((t) => { const c = rua(); por(c, t, 1, 60); anda(c, 1.4, true); confere("acertar " + t + " tira " + D.COISAS[t].perde + " (uma vez só)", c.perdidos === D.COISAS[t].perde && c.nEv("acerto") === 1, c.perdidos); });
c = rua(); por(c, "carro", 1, 60); anda(c, 1.4, false); confere("passar sem atirar não tira nada", c.perdidos === 0);
c = rua(); por(c, "carro", 1, 60); por(c, "pessoa", 1, 60); anda(c, 1.4, true); confere("o laser para na primeira coisa (o carro protege a pessoa atrás)", c.perdidos === D.COISAS.carro.perde, c.perdidos);
c = rua(); anda(c, 4.9, false); confere("até 5 s sem atirar: tudo bem", c.perdidos === 0 && !c.nEv("estouro")); anda(c, 0.2, false); confere("passou de 5 s: o laser estoura sozinho e tira " + R.estouroPerde, c.perdidos === R.estouroPerde && c.nEv("estouro") === 1 && c.atirando, c.perdidos);
c = rua(); anda(c, 4.5, false); anda(c, 0.1, true); anda(c, 4.5, false); confere("um toque zera os 5 s", c.nEv("estouro") === 0);
c = rua(); c.perdidos = 490; por(c, "carro", 1, 30); anda(c, 1, true); confere("500 perdidos no total: acabou", !c.vivo && c.perdidos === 500 && c.nEv("acabou") === 1); const sf = c.s; anda(c, 1, true); confere("depois do fim nada mais anda", c.s === sf);
c = rua({ lugar: "tras" }); anda(c, 0.2, true); confere("dá para escolher frente ou trás", Corrida.posLaser(c, "tras") < c.s && Corrida.posLaser(c, "frente") > c.s && Corrida.trocarLugar(c) && c.lugar === "frente");
c = rua(); anda(c, R.comboSeg * 3.2, true); confere("laser limpo sobe o combo", c.combo === 4, c.combo); por(c, "arvore", -1, 20); anda(c, 0.5, true); confere("acertar zera o combo", c.combo === 1, c.combo);
c = rua(); c.alvos.push({ s: 60, lado: 1, c: 26, pego: false }); anda(c, 1, true); confere("painel dourado paga uma vez", c.nEv("alvo") === 1);
c = rua(); por(c, "carro", 1, 70); anda(c, 2, (c) => Corrida.tempoAteCoisa(c, Corrida.posLaser(c, "frente")) > 0.06 && c.coisas[0] && !Corrida.oQueAcerta(c, 1, Corrida.posLaser(c, "frente")).coisa); confere("soltar na última hora: por um triz (uma vez a cada 4 s)", c.nEv("triz") === 1 && c.perdidos === 0, [c.nEv("triz"), c.perdidos]);
// poderes
c = rua({ habilidades: { lento: 1, escudo: 1, buzina: 1, duplo: 1, reparo: 1 } }); const v0 = Corrida.vel(c); confere("poder lento: metade da velocidade", Corrida.usar(c, "lento") && Math.abs(Corrida.vel(c) - v0 / 2) < 0.01); confere("poder em recarga não liga de novo", !Corrida.usar(c, "lento")); anda(c, 4.2, true); confere("e acaba no tempo certo (4 s)", !c.ativa.lento);
c = rua({ habilidades: { escudo: 1 } }); Corrida.usar(c, "escudo"); por(c, "pessoa", 1, 40); anda(c, 1, true); confere("imunidade: acerta e não perde", c.perdidos === 0 && c.nEv("imune") === 1);
c = rua({ habilidades: { duplo: 1 } }); anda(c, 1, true); const u = c.pontos; Corrida.usar(c, "duplo"); anda(c, 1, true); confere("laser duplo: quase o dobro de pontos", c.pontos - u > u * 1.7, [u, c.pontos]);
c = rua({ habilidades: { reparo: 1 } }); c.perdidos = 200; Corrida.usar(c, "reparo"); confere("perdão: apaga 60", c.perdidos === 140);
c = rua({ habilidades: { buzina: 1 } }); por(c, "pessoa", 1, 60); por(c, "carroVai", -1, 90); Corrida.usar(c, "buzina"); anda(c, 1, true); confere("superbuzina: gente e trânsito saem da frente", c.perdidos === 0, c.perdidos);
c = rua(); c.perdidos = 500; c.vivo = false; Corrida.reviver(c); confere("continuar com vídeo: metade dos 500 e 3 s imune", c.vivo && c.perdidos === 250 && c.ativa.escudo === 3);
// ET, febre, polícia, níveis e ondas
c = rua(); por(c, "et", 1, 60); anda(c, 1.2, true); confere("ET: dá pontos, não tira nada e não zera o combo", c.perdidos === 0 && c.nEv("et") === 1 && c.ets === 1 && c.nEv("acerto") === 0);
c = rua(); c.combo = R.comboMax; anda(c, R.febreSeg + 0.5, (c) => c.emFebre <= 0); confere("combo no máximo por " + R.febreSeg + " s enche a febre", c.febres === 1 && c.nEv("febre") === 1);
c = rua(); c.febre = 0.999; c.combo = R.comboMax; anda(c, 0.2, true); const pf = c.pontos; por(c, "carro", 1, 60); por(c, "pessoa", -1, 60); anda(c, 1.2, true); confere("na febre acertar qualquer coisa dá pontos e não tira", c.perdidos === 0 && c.nEv("festa") === 2 && c.pontos > pf + 2 * R.ptsFebre * R.comboMax * 0.9, [pf, c.pontos, c.perdidos]);
anda(c, R.febreDura, true); confere("a febre acaba em " + R.febreDura + " s", c.emFebre <= 0 && c.nEv("febre") === 2); por(c, "carro", 1, 60); anda(c, 1.2, true); confere("depois da febre volta a perder", c.perdidos > 0);
c = rua(); c.nivel = 5; por(c, "pessoa", 1, 60); anda(c, 1.2, true); confere("nível 5: a mesma pessoa tira mais que no nível 1", c.perdidos > D.COISAS.pessoa.perde && c.perdidos % 5 === 0, c.perdidos);
c = rua(); c.t = R.policiaDe - 2; anda(c, 1, false); confere("antes de " + R.policiaDe + " s não tem polícia", c.nEv("policia") === 0);
const emp = (atira) => { const c = rua(); c.t = R.policiaDe + 1; c.proxPolicia = 0; let tapou = 0, livre = 0; for (let i = 0; i < 60 * 9; i++) { Corrida.passo(c, DT, atira); const o = c.coisas.find((o) => o.tipo === "policia"); c.proxPolicia = 99; if (o && o.perto && !o.hit) { const t = (l) => { const a = Corrida.oQueAcerta(c, o.lado, Corrida.posLaser(c, l)); return a.coisa === o; }; if (t("frente") !== t("tras")) tapou++; else if (t("frente")) livre++; } } c.tapou = tapou; c.livre = livre; return c; };
c = emp(false); confere("polícia emparelha e tapa só um dos lasers (dá para escapar trocando frente/trás)", c.nEv("policia") === 1 && c.tapou > 100 && c.livre === 0, [c.tapou, c.livre]); confere("e depois vai embora", !c.coisas.some((o) => o.tipo === "policia" && Math.abs(o.s - c.s) < 60));
{ const vistas = {}; let maiorNivel = 0, nBar = 0; for (let k = 0; k < 6; k++) { const c = Corrida.nova({ avisar: (e, x) => { if (e === "onda") vistas[x] = 1; } }); while (c.t < 170) { Corrida.passo(c, DT, false); c.perdidos = 0; nBar += c.coisas.filter((o) => o.tipo === "barreira").length ? 1 : 0; } maiorNivel = Math.max(maiorNivel, c.nivel); } confere("numa corrida longa aparecem rua livre, rush, multidão, obras e apagão", ["livre", "rush", "multidao", "obras", "apagao"].every((o) => vistas[o]) && nBar > 0, vistas); confere("o nível sobe a cada bairro", maiorNivel >= 6, maiorNivel); }
// clicar sem parar ou segurar sempre não compensa
const media = (f) => { let t = 0; for (let i = 0; i < 12; i++) { const c = Corrida.nova(); while (c.vivo && c.t < 200) Corrida.passo(c, DT, f(c)); t += c.t; } return t / 12; };
const m1 = media((c) => Math.floor(c.t * 6) % 2 === 0), m2 = media(() => true), m3 = media(() => false);
confere("spam (" + m1.toFixed(0) + " s), segurar sempre (" + m2.toFixed(0) + " s) e nunca atirar (" + m3.toFixed(0) + " s) perdem em menos de 1 minuto", m1 < 60 && m2 < 60 && m3 < 62);
console.log(falhas ? "\nFALHOU: " + falhas : "\nTUDO CERTO"); process.exit(falhas ? 1 : 0);
