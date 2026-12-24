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
  estouroPerde: 25,           // e quanto ele custa (além do que acertar)
  tiroMinimo: 0.22,           // um toque rápido ainda solta um raio deste tamanho (não dá para "piscar" o laser de graça)
  perdao: 0.12,               // soltou o botão até este tempo (s) depois de o laser encostar em algo: perdoado (só se já vinha segurando; ficar apertando sem parar não ganha perdão)
  ptsParede: 10, ptsCruz: 30, // por segundo, por lado, vezes o combo
  comboSeg: 1.5, comboMax: 8, // a cada tantos segundos de laser limpo o combo sobe 1
  triz: 0.1, ptsTriz: 20, trizEspera: 4,   // soltou o botão com o obstáculo a menos de 0,1 s: "por um triz" (no máximo um a cada 4 s)
  ptsAlvo: 40,                // painel dourado na parede (vezes o combo)
  ptsEt: 45,                  // ET disfarçado no meio das pessoas (vezes o combo)
  febreSeg: 8.5,               // segundos de laser limpo com o combo no máximo para encher a FEBRE
  febreEt: 0.08, febreAlvo: 0.05, febreDura: 6, febreGraca: 1.2,   // ET e painel ajudam a encher; na febre nada tira ponto e tudo que o laser acerta dá
  ptsFebre: 20,               // cada coisa acertada na febre (vezes o combo)
  nivelPerda: 0.1, nivelPerdaMax: 10,     // a cada nível (= cada bifurcação passada) as perdas aumentam 10%...
  perdaDe: 120, perdaTempo: 45,           // ...e depois de 2 min elas crescem com o tempo, para a corrida ter fim
  policiaDe: 30, policiaCada: [30, 15],      // a polícia aparece a partir de 30 s; intervalo no começo e com a dificuldade no máximo
  velMin: 126, velMax: 250, velTempo: 80,   // velocidade: começa em velMin e chega perto de velMax (curva suave)
  difTempo: 44,              // o mesmo para a dificuldade (0 a 1)
  apertoDe: 70, apertoTempo: 80,   // a partir de quando (s) os trechos limpos começam a encolher, e em quanto tempo
  // RITMO: a dificuldade anda num relógio próprio (c.td) que se ajusta a quem joga: acelera quando a pessoa passa um tempo sem perder nada e freia quando está perto de perder
  ritmoBom: 1.6, ritmoSubir: 10, ritmoErro: 0.75, ritmoFim: 0.45, ritmoNovo: 0.85,   // no máximo; segundos limpos para chegar nele; logo depois de errar; perto dos 500; nas 3 primeiras partidas
  // bifurcação: cruzamento grande em que dá para virar à esquerda ou à direita (sem escolher, segue reto). Cada lado tem um bairro e um prêmio
  forkDe: 1700, forkSeg: 17, forkAviso: 3.4, cruzG: 172, curvaRaio: 58,   // onde vem a 1ª; segundos de uma até a outra; tempo para escolher; tamanho; raio da curva
  rotaCura: 120, curaSempre: 200,          // prêmio "perdão": apaga 120 dos pontos perdidos; com 200 ou mais perdidos um dos lados é sempre ele (até o nível curaNivel)
  curaNivel: 6,
  // eventos sorteados no meio do caminho
  eventoDe: 9, eventoCada: [4.5, 2.5],         // o 1º a partir de 9 s; folga entre um e outro (começo, dificuldade máxima)
  abreFebre: 4.6,                          // a partida já abre com ação: ladrão + turbo (sempre na 1ª vez), febre com a rua lotada ou turbo
  ladraoVida: 0.7, ptsLadrao: 30, ptsLadraoFim: 80, ptsPatos: 60, ptsPresente: 25, turboDura: 3.6, turboVel: 0.6,
  laserFrente: 15, laserTras: -17,           // de onde sai o laser, a partir do meio do carro
  parede: 86, meiaRua: 66, cruz: 74
};

// o que existe na rua: [comprimento em s, largura em d, onde fica (d do meio), pontos que tira]
const COISAS = {
  pessoa:   { c: 12, l: 14, d: 75, perde: 30, gente: true },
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
  carro:    { c: 42, l: 20, d: 53, perde: 20, auto: true },       // estacionado
  moto:     { c: 23, l: 10, d: 56, perde: 15, auto: true },
  carroVai: { c: 42, l: 20, d: 29, perde: 20, auto: true, anda: true },
  motoVai:  { c: 23, l: 10, d: 31, perde: 20, auto: true, anda: true },
  onibus:   { c: 76, l: 22, d: 30, perde: 25, auto: true, anda: true },
  policia:  { c: 44, l: 20, d: 29, perde: 40, auto: true, anda: true },    // cola do lado do carro e tapa o laser da frente ou o de trás
  barreira: { c: 25, l: 10, d: 71, perde: 10 },                            // obras
  et:       { c: 17, l: 15, d: 75, perde: 0, bom: true },                  // este é para acertar!
  ladrao:   { c: 43, l: 20, d: 29, perde: 0, auto: true, anda: true, bom: true },   // evento: segurar o laser nele
  caminhao: { c: 66, l: 24, d: 30, perde: 25, auto: true, anda: true },    // evento: vai na frente deixando cair caixas e presentes
  caixa:    { c: 15, l: 15, d: 30, perde: 10 },
  presente: { c: 15, l: 15, d: 30, perde: 0, bom: true },
  pata:     { c: 15, l: 15, d: 76, perde: 30, bicho: true },               // evento: atravessam a rua
  pato:     { c: 11, l: 11, d: 76, perde: 30, bicho: true },
  boneco:   { c: 17, l: 17, d: 76, perde: 10 },                            // boneco de neve
  carroCruz:{ c: 20, l: 42, d: 112, perde: 20, auto: true }       // esperando na rua que cruza
};

// bairros: mudam a cada bifurcação (o jogador escolhe); "coisas" = peso de cada coisa parada
const BAIRROS = [
  { id: "bairro", coisas: { arvore: 5, pessoa: 4, hidrante: 2, correio: 3, lixeira: 2, carro: 4, moto: 1, banco: 1, vaso: 1 } },
  { id: "centro", coisas: { pessoa: 6, arvore: 2, lixeira: 2, hidrante: 2, barraca: 2, carro: 5, moto: 2, banco: 2, cone: 1 } },
  { id: "neon",   coisas: { pessoa: 6, vaso: 2, lixeira: 2, barraca: 2, carro: 4, moto: 4, mesa: 2, cone: 1 } },
  { id: "praia",  coisas: { palmeira: 6, pessoa: 5, mesa: 3, barraca: 2, carro: 3, banco: 2, vaso: 1, lixeira: 1 } },
  { id: "neve",   coisas: { arvore: 6, pessoa: 5, boneco: 3, banco: 2, correio: 2, carro: 4, lixeira: 1 } }
];
const ROTAS = ["dobro", "ouro", "ets", "calma", "cura"];                    // prêmios da bifurcação
const EVENTOS = ["ladrao", "patos", "ovni", "raio", "turbo", "caminhao"];

// HABILIDADES: compradas com moedas, melhoram até o nível 3; o jogador leva 2 para a corrida. dur/val e recarga por nível
const HABILIDADES = [
  { id: "lento",  preco: [6000, 35000, 120000],  dur: [4, 5, 6.5],  recarga: [28, 25, 22] },
  { id: "escudo", preco: [20000, 80000, 220000],  dur: [3, 4, 5],    recarga: [34, 30, 26] },
  { id: "buzina", preco: [45000, 130000, 320000], dur: [3.5, 4.5, 6], recarga: [34, 30, 26] },
  { id: "duplo",  preco: [80000, 200000, 450000], dur: [4, 5, 6.5],  recarga: [36, 32, 28] },
  { id: "reparo", preco: [130000, 300000, 650000], val: [60, 90, 120], dur: [0, 0, 0], recarga: [60, 54, 48] }
];
const HAB = {}; HABILIDADES.forEach(function(h) { HAB[h.id] = h; });

// CARROS (skins): só visual; cada um tem a cor do seu laser
const CARROS = [
  { id: "vermelho", preco: 0,      laser: ["#ff3b6b", "#ffd0dc"] },
  { id: "taxi",     preco: 8000,   laser: ["#ffb300", "#fff3c4"] },
  { id: "picape",   preco: 25000,  laser: ["#38d15c", "#dcffe2"] },
  { id: "sorvete",  preco: 60000,  laser: ["#ff7ad9", "#ffe6f8"] },
  { id: "esporte",  preco: 110000,  laser: ["#2aa8ff", "#d6f0ff"] },
  { id: "joaninha", preco: 170000,  laser: ["#ff5a1f", "#ffe1c7"] },
  { id: "corrida",  preco: 250000,  laser: ["#ffffff", "#bfe3ff"] },
  { id: "pato",     preco: 380000, laser: ["#ffe000", "#fffbd0"] },
  { id: "tubarao",  preco: 550000, laser: ["#19e0e0", "#d8ffff"] },
  { id: "neon",     preco: 750000, laser: ["#b14dff", "#f0dcff"] },
  { id: "ovni",     preco: 1000000, laser: ["#6dff3b", "#eaffdf"] },
  { id: "ouro",     preco: 1500000, laser: ["#ffc83d", "#ffffff"] }
];
const CARRO = {}; CARROS.forEach(function(c) { CARRO[c.id] = c; });

if (typeof module !== "undefined") module.exports = { REGRAS: REGRAS, COISAS: COISAS, BAIRROS: BAIRROS, ROTAS: ROTAS, EVENTOS: EVENTOS, HABILIDADES: HABILIDADES, HAB: HAB, CARROS: CARROS, CARRO: CARRO };
