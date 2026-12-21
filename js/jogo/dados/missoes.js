"use strict";

// =========================
// MISSÕES (v15): 3 ativas por vez; cada batalha (campanha ou Sobrevivência) soma nelas. Cumprida, a pessoa recebe as moedas na tela de
// missões e entra outra no lugar. Cada tipo tem degraus: o alvo e o prêmio sobem a cada vez que ela volta (o último degrau se repete).
//   conta = campo do resumo da batalha (Jogo.resumo) · modo "soma" junta batalhas; "max" vale a melhor marca numa batalha só
// Texto: m_<id> nos idiomas, com {0} = alvo. Ícone em interface/pix.js (ico).
// =========================
const MISSOES = [
  { id: "ninhos", conta: "ninhos", alvos: [1, 4, 8, 14, 20], ico: "bruto" },
  { id: "morteiro", conta: "morteiro", alvos: [15, 60, 120, 200, 300], ico: "r_morteiro" },
  { id: "cartas", conta: "cartas", alvos: [6, 25, 45, 70, 100], ico: "r_dano" },
  { id: "abates", conta: "abates", alvos: [100, 250, 500, 900, 1400], ico: "enxame" },
  { id: "vitorias", conta: "vitorias", alvos: [2, 3, 4, 5, 6], ico: "trofeu" },
  { id: "perfeitas", conta: "perfeitas", alvos: [1, 2, 3, 4, 5], ico: "r_muro" },
  { id: "combo", conta: "combo", modo: "max", alvos: [15, 25, 40, 60, 80], ico: "r_critico" },
  { id: "reforcos", conta: "reforcos", alvos: [4, 10, 16, 24, 32], ico: "r_tempestade" },
  { id: "furia", conta: "furia", alvos: [1, 3, 5, 8, 12], ico: "r_raio" },
  { id: "ondas", conta: "ondas", modo: "max", alvos: [5, 8, 12, 16, 20], ico: "x_levanta", sobrev: true }   // só aparece com a Sobrevivência liberada
];
const MISSAO = {}; MISSOES.forEach(function(m) { MISSAO[m.id] = m; });
const MISSAO_PREMIO = [80, 130, 190, 260, 350], MISSOES_INICIAIS = ["ninhos", "morteiro", "cartas"];
