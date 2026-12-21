"use strict";

// =========================
// REFORÇOS DE CAMPO (v15, campanha e Sobrevivência): os zumbis derrubados enchem uma barra; cheia, a batalha congela e o jogador escolhe
// 1 de 3 melhorias que valem até o fim daquela batalha. Quem aplica é o motor (Batalha.escolherReforco); a tela é "reforco".
//   g = grupo (cor da carta: tropa, fogo, muro, ouro, raro) · v = o número que aparece no texto (r_<id> nos idiomas) · max = quantas vezes dá para pegar na mesma batalha · raro = sai menos e brilha
// Reforço novo: uma linha aqui, o efeito em aplicarReforco (motor/batalha.js), o ícone "r_<id>" em interface/pix.js e o texto r_<id>.
// =========================
const REFORCOS = [
  { id: "dano", g: "tropa", v: 20, max: 5 },        // tropa: +dano
  { id: "cadencia", g: "tropa", v: 20, max: 4 },    // tropa: atira mais rápido
  { id: "vida", g: "tropa", v: 30, max: 4 },        // tropa: +vida (e cura na hora)
  { id: "critico", g: "tropa", v: 12, max: 3 },     // chance de um tiro valer por 3
  { id: "morteiro", g: "fogo", v: 50, max: 4 },    // morteiro: +dano
  { id: "recarga", g: "fogo", v: 25, max: 3 },     // morteiro: recarrega mais rápido
  { id: "gelo", g: "fogo", v: 3, max: 2 },         // morteiro: quem sobra fica lento por v segundos
  { id: "raio", g: "fogo", v: 25, max: 3 },        // toda explosão nossa fica maior
  { id: "muro", g: "muro", v: 30, max: 3 },        // muros: +vida e conserto na hora
  { id: "espinhos", g: "muro", v: 15, max: 3 },    // quem bate no muro se machuca (v% da própria vida por golpe)
  { id: "renda", g: "ouro", v: 40, max: 3 },       // fábricas rendem mais
  { id: "desconto", g: "ouro", v: 15, max: 2 },    // cartas mais baratas
  { id: "apoio", g: "ouro", v: 30, max: 2 },       // apoios recarregam mais rápido
  { id: "cura", g: "tropa", v: 3, max: 2 },         // soldados se curam (v% por segundo)
  { id: "tropa", g: "tropa", v: 1, max: 9 },        // um esquadrão do deck chega de graça agora
  { id: "chuva", g: "raro", v: 2, max: 2, raro: true },     // morteiro: +v granadas por tiro
  { id: "cadeia", g: "raro", v: 20, max: 2, raro: true },   // v% de chance do zumbi explodir ao cair
  { id: "tempestade", g: "raro", v: 3, max: 3, raro: true } // um raio cai em v zumbis de tempos em tempos
];
const REFORCO = {}; REFORCOS.forEach(function(r) { REFORCO[r.id] = r; });
const REFORCO_CFG = {
  xp: 8, cresce: 6,             // abates para o 1º reforço e quantos a mais a cada um (8, 14, 20, 26...)
  peso: { gigante: 4, bruto: 2, blindado: 2, chefe: 10 },   // zumbi grande enche mais a barra
  chanceRaro: 0.3,              // chance de uma das 3 opções ser rara
  primeiras: ["dano", "morteiro", "tropa"],   // o 1º reforço da vida do jogador: três escolhas fáceis de entender
  raioCada: 6, raioDano: 110,   // tempestade: de quanto em quanto tempo e a força (cresce com a fase)
  cadeiaDano: 55, cadeiaRaio: 70
};

// =========================
// REGRAS ESPECIAIS (fases 11 a 20): cada fase da Zona Vermelha muda uma regra do jogo (f.regra; texto regra_<id>, ícone "x_<id>" em pix.js).
// Os números que o motor usa ficam aqui; "dobro", "cavadores", "chefes" e "final" são só a composição da horda (fases.js).
// =========================
const REGRAS = {
  veloz: { vel: 1.3 },
  dobro: {},
  explode: { dano: 26, raio: 62 },      // zumbi estoura ao cair: machuca a tropa que estiver perto
  muros: { recursos: 1200 },            // muros fracos (f.muro), mas começa com mais minério
  regenera: { porSeg: 0.015 },           // parte da vida que volta por segundo
  chefes: {},
  cavadores: {},
  morteiro: { rec: 2 },                 // morteiro recarrega 2x mais devagar
  levanta: { chance: 0.35, vida: 0.5 }, // zumbi derrubado pode levantar uma vez
  final: {}
};

// =========================
// SOBREVIVÊNCIA: sem ninho e sem fim; ondas cada vez maiores até a última muralha cair. O recorde fica em Progresso.d.recorde.
// A onda k gasta "pontos" em zumbis do cardápio (cada um tem um preço ~ vida/100); a cada 5 vem um chefe.
// =========================
const SOBREV = {
  libera: 2,                    // fase vencida que abre o modo
  forca: 1.1, cresce: 0.2, forcaMax: 5, muro: 1.3,     // vida dos zumbis na 1ª onda, quanto cresce por onda, até onde o morteiro acompanha e a vida dos muros
  pontos: 9, maisPontos: 6, dura: 11,     // tamanho da 1ª onda, quanto aumenta e em quantos segundos ela sai
  tregua: 5, conserta: 0.12,                // respiro entre ondas e quanto o muro da frente se recupera
  aperto: 32,                               // quem não limpa em tantos segundos recebe a próxima por cima
  moedas: 9,                                // moedas por onda vencida
  temas: [   // [a partir da onda, zumbis]: sorteia um tema a cada onda e completa com civis
    [1, ["z_civil", "z_fazendeiro"]], [2, ["z_corredor", "z_cao"]], [3, ["z_cuspidor", "z_operario"]], [4, ["z_porta", "z_policial"]], [5, ["z_bruto", "z_civil"]],
    [6, ["z_gosmento", "z_inchado"]], [7, ["z_atleta", "z_lobo"]], [8, ["z_choque", "z_acido"]], [9, ["z_lenhador", "z_minerador"]], [10, ["z_soldado", "z_gritador"]],
    [12, ["z_cavaleiro", "z_barril"]], [14, ["z_gigante", "z_soldado"]], [16, ["z_mergulhador", "z_banshee"]], [18, ["z_pedra", "z_lutador"]]
  ],
  chefes: ["b_acougueiro", "b_rainha", "b_tanque", "b_necro", "b_colosso"],
  climas: ["ocaso", "noite", "chuva", "breu", "sangue"]
};
// monta a onda k (1, 2, 3...) da Sobrevivência: devolve [{ id, dt }] em ordem
function ondaSobrev(k) {
  const S = SOBREV, abertos = S.temas.filter(function(t) { return t[0] <= k; }), recentes = abertos.slice(-6);
  const tema = recentes[Math.floor(Math.random() * recentes.length)][1], l = [];
  let pts = S.pontos + S.maisPontos * (k - 1);
  const preco = function(id) { return Math.max(0.6, ZUMBI[id].vida / 110); };
  if (k % 5 === 0) { const c = S.chefes[Math.min(S.chefes.length - 1, k / 5 - 1)]; l.push(c); if (k > 25) l.push(S.chefes[Math.floor(Math.random() * 3)]); pts *= 0.7; }
  for (let i = 0; pts > 0 && l.length < 90; i++) { const id = i % 4 === 3 ? "z_civil" : tema[Math.random() < 0.6 ? 0 : 1]; l.push(id); pts -= preco(id); }
  const passo = Math.min(1.6, S.dura / l.length);
  return l.map(function(id, i) { return { id: id, dt: i * passo }; });
}
