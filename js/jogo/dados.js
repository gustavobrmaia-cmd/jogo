"use strict";

// =========================
// DADOS DO ZAP LANE: todos os números do jogo ficam aqui (para equilibrar, mexa aqui e rode ferramentas/sim/corridas.js).
// Medidas do mundo em "pixels do mundo": s = ao longo da rua (cresce para a frente), d = distância do meio da rua (para os lados).
//   |d| 0..13 carro do jogador · 19..39 faixa dos outros · 43..63 estacionados · 66..86 calçada · 86 parede
// =========================
const REGRAS = {
  limitePerdidos: 500,        // perdeu isto no total: acabou
  semTiroMax: 5,              // segundos sem soltar o laser: ele estoura sozinho
  estouroTempo: 1.1,          // quanto dura o estouro
  estouroPerde: 40,           // e quanto ele custa (além do que acertar)
  tiroMinimo: 0.22,           // um toque rápido ainda solta um raio deste tamanho (não dá para "piscar" o laser de graça)
  ptsParede: 10, ptsCruz: 30, // por segundo, por lado, vezes o combo
  comboSeg: 1.5, comboMax: 8, // a cada tantos segundos de laser limpo o combo sobe 1
  triz: 0.1, ptsTriz: 20, trizEspera: 4,   // soltou o botão com o obstáculo a menos de 0,1 s: "por um triz" (no máximo um a cada 4 s)
  ptsAlvo: 60,                // painel dourado na parede (vezes o combo)
  ptsEt: 70,                  // ET disfarçado no meio das pessoas (vezes o combo)
  febreSeg: 9,                // segundos de laser limpo com o combo no máximo para encher a FEBRE
  febreEt: 0.14, febreAlvo: 0.08, febreDura: 6, febreGraca: 0.9,   // ET e painel ajudam a encher; na febre nada tira ponto e tudo que o laser acerta dá
  ptsFebre: 30,               // cada coisa acertada na febre (vezes o combo)
  nivelPerda: 0.2, nivelPerdaMax: 3,      // a cada nível (= cada bairro novo) as perdas aumentam 15%
  policiaDe: 24, policiaCada: [30, 15],      // a polícia aparece a partir de 24 s; intervalo no começo e com a dificuldade no máximo
  velMin: 112, velMax: 285, velTempo: 80,   // velocidade: começa em velMin e chega perto de velMax (curva suave)
  difTempo: 55,              // o mesmo para a dificuldade (0 a 1)
  apertoDe: 45, apertoTempo: 70,   // a partir de quando (s) os trechos limpos começam a encolher, e em quanto tempo
  laserFrente: 15, laserTras: -17,           // de onde sai o laser, a partir do meio do carro
  parede: 86, meiaRua: 66, cruz: 74
};

// o que existe na rua: [comprimento em s, largura em d, onde fica (d do meio), pontos que tira]
const COISAS = {
  pessoa:   { c: 12, l: 14, d: 75, perde: 40, gente: true },
  arvore:   { c: 22, l: 26, d: 75, perde: 15 },
  palmeira: { c: 17, l: 28, d: 75, perde: 15 },
  hidrante: { c: 11, l: 12, d: 71, perde: 10 },
  lixeira:  { c: 14, l: 14, d: 79, perde: 10 },
  correio:  { c: 13, l: 14, d: 72, perde: 10 },
  banco:    { c: 24, l: 13, d: 79, perde: 10 },
  cone:     { c: 11, l: 11, d: 70, perde: 5 },
  vaso:     { c: 16, l: 16, d: 77, perde: 10 },
  barraca:  { c: 28, l: 24, d: 75, perde: 20 },
  mesa:     { c: 23, l: 23, d: 75, perde: 15 },
  carro:    { c: 42, l: 20, d: 53, perde: 25, auto: true },       // estacionado
  moto:     { c: 23, l: 10, d: 56, perde: 20, auto: true },
  carroVai: { c: 42, l: 20, d: 29, perde: 30, auto: true, anda: true },
  motoVai:  { c: 23, l: 10, d: 31, perde: 30, auto: true, anda: true },
  onibus:   { c: 76, l: 22, d: 30, perde: 35, auto: true, anda: true },
  policia:  { c: 44, l: 20, d: 29, perde: 50, auto: true, anda: true },    // cola do lado do carro e tapa o laser da frente ou o de trás
  barreira: { c: 25, l: 10, d: 71, perde: 10 },                            // obras
  et:       { c: 17, l: 15, d: 75, perde: 0, bom: true },                  // este é para acertar!
  carroCruz:{ c: 20, l: 42, d: 112, perde: 25, auto: true }       // esperando na rua que cruza
};

// bairros: mudam a cada tantos pixels; "coisas" = peso de cada coisa parada
const BAIRROS = [
  { id: "bairro", coisas: { arvore: 5, pessoa: 4, hidrante: 2, correio: 3, lixeira: 2, carro: 4, moto: 1, banco: 1, vaso: 1 } },
  { id: "centro", coisas: { pessoa: 6, arvore: 2, lixeira: 2, hidrante: 2, barraca: 2, carro: 5, moto: 2, banco: 2, cone: 1 } },
  { id: "neon",   coisas: { pessoa: 6, vaso: 2, lixeira: 2, barraca: 2, carro: 4, moto: 4, mesa: 2, cone: 1 } },
  { id: "praia",  coisas: { palmeira: 6, pessoa: 5, mesa: 3, barraca: 2, carro: 3, banco: 2, vaso: 1, lixeira: 1 } }
];
const TAM_BAIRRO = 4000;

// HABILIDADES: compradas com moedas, melhoram até o nível 3; o jogador leva 2 para a corrida. dur/val e recarga por nível
const HABILIDADES = [
  { id: "lento",  preco: [3000, 12000, 40000],  dur: [4, 5, 6.5],  recarga: [28, 25, 22] },
  { id: "escudo", preco: [8000, 25000, 70000],  dur: [3, 4, 5],    recarga: [34, 30, 26] },
  { id: "buzina", preco: [15000, 40000, 100000], dur: [3.5, 4.5, 6], recarga: [34, 30, 26] },
  { id: "duplo",  preco: [25000, 60000, 140000], dur: [4, 5, 6.5],  recarga: [36, 32, 28] },
  { id: "reparo", preco: [40000, 90000, 200000], val: [60, 90, 120], dur: [0, 0, 0], recarga: [60, 54, 48] }
];
const HAB = {}; HABILIDADES.forEach(function(h) { HAB[h.id] = h; });

// CARROS (skins): só visual; cada um tem a cor do seu laser
const CARROS = [
  { id: "vermelho", preco: 0,      laser: ["#ff3b6b", "#ffd0dc"] },
  { id: "taxi",     preco: 4000,   laser: ["#ffb300", "#fff3c4"] },
  { id: "picape",   preco: 10000,  laser: ["#38d15c", "#dcffe2"] },
  { id: "sorvete",  preco: 20000,  laser: ["#ff7ad9", "#ffe6f8"] },
  { id: "esporte",  preco: 35000,  laser: ["#2aa8ff", "#d6f0ff"] },
  { id: "joaninha", preco: 55000,  laser: ["#ff5a1f", "#ffe1c7"] },
  { id: "corrida",  preco: 80000,  laser: ["#ffffff", "#bfe3ff"] },
  { id: "pato",     preco: 120000, laser: ["#ffe000", "#fffbd0"] },
  { id: "tubarao",  preco: 170000, laser: ["#19e0e0", "#d8ffff"] },
  { id: "neon",     preco: 240000, laser: ["#b14dff", "#f0dcff"] },
  { id: "ovni",     preco: 330000, laser: ["#6dff3b", "#eaffdf"] },
  { id: "ouro",     preco: 500000, laser: ["#ffc83d", "#ffffff"] }
];
const CARRO = {}; CARROS.forEach(function(c) { CARRO[c.id] = c; });

if (typeof module !== "undefined") module.exports = { REGRAS: REGRAS, COISAS: COISAS, BAIRROS: BAIRROS, TAM_BAIRRO: TAM_BAIRRO, HABILIDADES: HABILIDADES, HAB: HAB, CARROS: CARROS, CARRO: CARRO };
