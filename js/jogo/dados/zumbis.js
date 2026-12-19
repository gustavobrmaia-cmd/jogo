"use strict";

// =========================
// ZUMBIS (35 = 30 comuns + 5 chefes). Visual cartoon, nada de sangue: gosma verde e fumaça.
// comp (comportamento, motor/batalha.js): andador, corredor, cao, rastejante, bruto, cuspidor, explosivo, escudo,
//   escavador (anda pelo subsolo), gritador (acelera os outros), blindado, gigante, chefe.
// vida, vel (unidades/s), dano (por golpe), ritmo (golpes/s), muro (multiplicador do dano no muro),
// premio (recurso ao derrubar). bala: quanto o tiro comum machuca (blindado/escudo < 1; explosão sempre 1).
// Visual (arte/desenho.js): tam (escala), pele, roupa, calca, chapeu/extra (acessórios).
// =========================
const ZUMBIS = [
  // andadores
  { id: "z_civil", comp: "andador", vida: 100, vel: 34, dano: 13, ritmo: 1, premio: 6, tam: 1, pele: "#8fcf6a", roupa: "#e0574f", calca: "#4a5d8f" },
  { id: "z_fazendeiro", comp: "andador", vida: 120, vel: 32, dano: 14, ritmo: 1, premio: 7, tam: 1.05, pele: "#9cd17a", roupa: "#d9a441", calca: "#3f6fbf", chapeu: "palha" },
  { id: "z_operario", comp: "andador", vida: 150, vel: 31, dano: 15, ritmo: 1, premio: 8, tam: 1.05, pele: "#86c766", roupa: "#f08a2c", calca: "#3d4a66", chapeu: "capacete", bala: 0.85 },
  { id: "z_bombeiro", comp: "andador", vida: 210, vel: 30, dano: 17, ritmo: 1, premio: 10, tam: 1.1, pele: "#8fcf6a", roupa: "#d23b3b", calca: "#2e2e3a", chapeu: "bombeiro", bala: 0.8 },
  { id: "z_policial", comp: "andador", vida: 190, vel: 33, dano: 16, ritmo: 1.1, premio: 10, tam: 1.05, pele: "#7fc26a", roupa: "#3b5bdb", calca: "#26304f", chapeu: "quepe", bala: 0.75 },
  { id: "z_soldado", comp: "andador", vida: 260, vel: 31, dano: 18, ritmo: 1.1, premio: 12, tam: 1.1, pele: "#78b860", roupa: "#5f7a3a", calca: "#4b5a33", chapeu: "elmo", bala: 0.65 },
  // corredores e cães
  { id: "z_corredor", comp: "corredor", vida: 75, vel: 78, dano: 10, ritmo: 1.4, premio: 7, tam: 0.95, pele: "#a2d67c", roupa: "#36c2b4", calca: "#2b3a55", chapeu: "faixa" },
  { id: "z_atleta", comp: "corredor", vida: 110, vel: 88, dano: 12, ritmo: 1.5, premio: 9, tam: 1, pele: "#98d073", roupa: "#ffd23f", calca: "#e0574f", extra: "numero" },
  { id: "z_carteiro", comp: "corredor", vida: 130, vel: 70, dano: 13, ritmo: 1.3, premio: 9, tam: 1, pele: "#8fcf6a", roupa: "#3f6fbf", calca: "#2e3b5e", chapeu: "bone", extra: "bolsa" },
  { id: "z_cao", comp: "cao", vida: 70, vel: 105, dano: 9, ritmo: 2, premio: 6, tam: 0.8, pele: "#8a6a4a", roupa: "#7a5a3a" },
  { id: "z_lobo", comp: "cao", vida: 140, vel: 115, dano: 13, ritmo: 2, premio: 10, tam: 0.95, pele: "#7f8a99", roupa: "#5f6a7a" },
  // rastejantes
  { id: "z_rastejante", comp: "rastejante", vida: 90, vel: 26, dano: 11, ritmo: 1, premio: 6, tam: 0.9, pele: "#9cd17a", roupa: "#8a8fa3", calca: "#555a6e" },
  { id: "z_gosmento", comp: "rastejante", vida: 160, vel: 28, dano: 14, ritmo: 1, premio: 9, tam: 1, pele: "#6fd18a", roupa: "#4fa86a", calca: "#3a7a50", extra: "gosma" },
  // brutos
  { id: "z_bruto", comp: "bruto", vida: 520, vel: 24, dano: 38, ritmo: 0.7, muro: 1.4, premio: 22, tam: 1.45, pele: "#7fbf5f", roupa: "#9a6b4b", calca: "#4a3a2a" },
  { id: "z_lenhador", comp: "bruto", vida: 460, vel: 26, dano: 46, ritmo: 0.7, muro: 2, premio: 22, tam: 1.35, pele: "#88c766", roupa: "#c0392b", calca: "#34495e", chapeu: "gorro", extra: "machado" },
  { id: "z_lutador", comp: "bruto", vida: 600, vel: 27, dano: 42, ritmo: 0.8, muro: 1.3, premio: 25, tam: 1.4, pele: "#8fcf6a", roupa: "#ffffff", calca: "#e0574f", extra: "cinto" },
  // cuspidores (acertam quem está atrás do muro)
  { id: "z_cuspidor", comp: "cuspidor", vida: 120, vel: 30, dano: 16, ritmo: 0.5, alcance: 380, premio: 11, tam: 1, pele: "#b4d86a", roupa: "#7d5ba6", calca: "#3d2f5a", extra: "papo" },
  { id: "z_acido", comp: "cuspidor", vida: 170, vel: 29, dano: 20, ritmo: 0.5, alcance: 420, area: 50, premio: 14, tam: 1.05, pele: "#c6e05a", roupa: "#5a8f3a", calca: "#2f4f2a", extra: "papo" },
  // explosivos (quebram muro)
  { id: "z_inchado", comp: "explosivo", vida: 200, vel: 22, dano: 160, ritmo: 1, muro: 2.5, raio: 90, premio: 14, tam: 1.35, pele: "#a4d86e", roupa: "#e8b04a", calca: "#5a4a2a", extra: "barriga" },
  { id: "z_barril", comp: "explosivo", vida: 240, vel: 25, dano: 230, ritmo: 1, muro: 3, raio: 100, premio: 18, tam: 1.15, pele: "#8fcf6a", roupa: "#555", calca: "#333", extra: "barril" },
  // escudos (tiro comum quase não passa)
  { id: "z_porta", comp: "escudo", vida: 180, vel: 27, dano: 15, ritmo: 1, premio: 13, tam: 1.05, pele: "#8fcf6a", roupa: "#6a8f4a", calca: "#3d4a66", extra: "porta", bala: 0.4 },
  { id: "z_choque", comp: "escudo", vida: 280, vel: 28, dano: 18, ritmo: 1, premio: 17, tam: 1.1, pele: "#7fc26a", roupa: "#2c3e50", calca: "#1f2b38", chapeu: "capacete_choque", extra: "escudo", bala: 0.3 },
  // escavadores (andam pelo subsolo e atacam as fábricas)
  { id: "z_toupeira", comp: "escavador", vida: 160, vel: 30, dano: 22, ritmo: 1, premio: 14, tam: 0.95, pele: "#9cd17a", roupa: "#8a6a4a", calca: "#5a4a3a", extra: "pa" },
  { id: "z_minerador", comp: "escavador", vida: 260, vel: 28, dano: 28, ritmo: 1, premio: 18, tam: 1.05, pele: "#8fcf6a", roupa: "#d9a441", calca: "#3d4a66", chapeu: "lanterna", extra: "picareta" },
  // gritadores (aceleram os zumbis perto)
  { id: "z_gritador", comp: "gritador", vida: 150, vel: 30, dano: 12, ritmo: 1, premio: 14, tam: 1, pele: "#b8d88a", roupa: "#a64d79", calca: "#4a2a3a", extra: "boca" },
  { id: "z_banshee", comp: "gritador", vida: 220, vel: 34, dano: 14, ritmo: 1, premio: 18, tam: 1.05, pele: "#cfe7b0", roupa: "#e8e8f0", calca: "#c8c8d8", extra: "cabelo" },
  // blindados
  { id: "z_cavaleiro", comp: "blindado", vida: 420, vel: 22, dano: 24, ritmo: 0.9, premio: 22, tam: 1.15, pele: "#8fcf6a", roupa: "#a8b2c4", calca: "#7a8496", chapeu: "elmo_cavaleiro", bala: 0.35 },
  { id: "z_mergulhador", comp: "blindado", vida: 480, vel: 21, dano: 26, ritmo: 0.9, premio: 24, tam: 1.2, pele: "#8fcf6a", roupa: "#c98a3a", calca: "#8a5a2a", chapeu: "escafandro", bala: 0.3 },
  // gigantes
  { id: "z_gigante", comp: "gigante", vida: 1500, vel: 18, dano: 70, ritmo: 0.5, muro: 2, premio: 60, tam: 2.1, pele: "#7fbf5f", roupa: "#7a5a9a", calca: "#3d2f5a" },
  { id: "z_pedra", comp: "gigante", vida: 2100, vel: 16, dano: 85, ritmo: 0.45, muro: 2.4, premio: 75, tam: 2.3, pele: "#9aa39a", roupa: "#6b7280", calca: "#4b5563", bala: 0.7 },
  // chefes (um por fase par)
  { id: "b_acougueiro", comp: "chefe", poder: "investida", vida: 3200, vel: 22, dano: 80, ritmo: 0.6, muro: 2, premio: 150, tam: 2.4, pele: "#86c766", roupa: "#f0f0f0", calca: "#4a3a2a", extra: "avental" },
  { id: "b_rainha", comp: "chefe", poder: "gosma", vida: 4200, vel: 18, dano: 40, ritmo: 0.5, alcance: 450, area: 70, premio: 200, tam: 2.4, pele: "#c6e05a", roupa: "#7d3c98", calca: "#4a235a", chapeu: "coroa" },
  { id: "b_tanque", comp: "chefe", poder: "tanque", vida: 6500, vel: 15, dano: 120, ritmo: 0.5, muro: 3, premio: 260, tam: 2.7, pele: "#78b860", roupa: "#5f7a3a", calca: "#4b5a33", chapeu: "elmo", bala: 0.5 },
  { id: "b_necro", comp: "chefe", poder: "necro", vida: 6000, vel: 17, dano: 60, ritmo: 0.6, premio: 300, tam: 2.3, pele: "#b6c7a0", roupa: "#2c2c54", calca: "#1e1e3a", chapeu: "capuz", extra: "cajado" },
  { id: "b_colosso", comp: "chefe", poder: "colosso", vida: 12000, vel: 13, dano: 150, ritmo: 0.45, muro: 3, premio: 500, tam: 3.3, pele: "#6fae52", roupa: "#8a3a3a", calca: "#3a2a2a", extra: "corrente", bala: 0.8 }
];
const ZUMBI = {}; ZUMBIS.forEach(function(z) { ZUMBI[z.id] = z; });

// AMEAÇAS: o "tipo de problema" que cada zumbi é para a defesa. As cartas dizem contra quais são FORTES (campo "forte" em cartas.js):
// é o que o jogador olha na ficha da fase (trilha) para montar o deck. z.ameaca = uma destas 8.
const AMEACAS = ["enxame", "rapido", "blindado", "cuspidor", "bruto", "explosivo", "cavador", "chefe"];
const AMEACA_COMP = { andador: "enxame", rastejante: "enxame", gritador: "enxame", corredor: "rapido", cao: "rapido", escudo: "blindado", blindado: "blindado",
  cuspidor: "cuspidor", bruto: "bruto", gigante: "bruto", explosivo: "explosivo", escavador: "cavador", chefe: "chefe" };
ZUMBIS.forEach(function(z) { z.ameaca = AMEACA_COMP[z.comp] || "enxame"; });
