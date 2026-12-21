"use strict";

// =========================
// CARTAS (15) E SUPORTES (5). Cada carta vira um ESQUADRÃO no campo (membros = soldados ou 1 veículo).
// tipo: "soldado" | "veiculo" | "defesa". lugar: onde aparece:
//   "atras"  = vaga atrás do muro da frente (atira por cima do muro)
//   "frente" = na frente do muro da frente (arame, minas, blindado que segura os zumbis)
//   "muro"   = não ocupa vaga: age no muro da frente (reforço)
//   "topo"   = em cima do muro da frente (2 por muro): metralhadora automática, sem ninguém; zumbi não alcança, mas cai junto com o muro
// arma: como cada membro ataca (motor/batalha.js). nivel: +15% de vida e dano por nível (cópias das caixas).
// Números ajustados com ferramentas/sim/fases.js.
// =========================
const CARTAS = [
  // ---------- soldados ----------
  { id: "fuzileiros", tipo: "soldado", custo: 200, lugar: "atras", membros: 3, vida: 70,                     // de vez em quando um deles joga uma granada
    arma: { tipo: "bala", dano: 11, cadencia: 1.1, alcance: 460, pente: 6, recarga: 1.6, granada: { cada: 24, dano: 32, raio: 56, alcance: 400, empurra: 0.55 } } },
  // metralhadora automática no alto do muro: não recarrega, mas o cano esquenta (a ponta fica em brasa) e ela para até esfriar
  { id: "metralhadora", tipo: "defesa", custo: 350, lugar: "topo", membros: 1, vida: 1,
    arma: { tipo: "bala", dano: 8, cadencia: 9, alcance: 520, calor: 0.06, esfria: 0.35, superaquece: 2.6 } },
  { id: "atiradores", tipo: "soldado", custo: 300, lugar: "atras", membros: 2, vida: 55,
    arma: { tipo: "bala", dano: 62, cadencia: 0.42, alcance: 950, pente: 4, recarga: 2.2, mira: "forte" } },
  { id: "lancachamas", tipo: "soldado", custo: 400, lugar: "atras", membros: 2, vida: 85,
    arma: { tipo: "chama", dano: 34, alcance: 230, area: 130, queima: 3 } },                               // dano por segundo
  { id: "bazuca", tipo: "soldado", custo: 450, lugar: "atras", membros: 2, vida: 65,
    arma: { tipo: "foguete", dano: 85, cadencia: 0.34, alcance: 560, raio: 65, pente: 1, recarga: 2.6 } },
  { id: "medicos", tipo: "soldado", custo: 250, lugar: "atras", membros: 2, vida: 60,
    arma: { tipo: "cura", dano: 14, alcance: 300 } },                                                         // cura por segundo
  { id: "granadeiros", tipo: "soldado", custo: 380, lugar: "atras", membros: 3, vida: 65,
    arma: { tipo: "granada", dano: 40, cadencia: 0.5, alcance: 600, raio: 60, empurra: 0.6 } },
  // ---------- veículos ----------
  { id: "jipe", tipo: "veiculo", custo: 500, lugar: "atras", membros: 1, vida: 450,
    arma: { tipo: "bala", dano: 8, cadencia: 7, alcance: 440, calor: 0.035, esfria: 0.4, superaquece: 2 } },
  { id: "tanque", tipo: "veiculo", custo: 900, lugar: "atras", membros: 1, vida: 1100, boca: [186, -147],   // boca: de onde o projétil sai no desenho (x a partir do meio, altura no mundo = pixels do desenho / 0,45)
    arma: { tipo: "canhao", dano: 160, cadencia: 0.3, alcance: 700, raio: 85, empurra: 1 } },  // recuo e zumbi voando
  { id: "misseis", tipo: "veiculo", custo: 800, lugar: "atras", membros: 1, vida: 480, boca: [19, -207],
    arma: { tipo: "salva", dano: 48, cadencia: 0.17, alcance: 980, raio: 52, salva: 6 } },
  { id: "blindado", tipo: "veiculo", custo: 650, lugar: "frente", membros: 1, vida: 1700,
    arma: { tipo: "bala", dano: 7, cadencia: 5, alcance: 380 } },                                            // segura os zumbis
  // ---------- defesas ----------
  { id: "arame", tipo: "defesa", custo: 150, lugar: "frente", membros: 1, vida: 380,
    arma: { tipo: "arame", dano: 4, lento: 0.5 } },
  { id: "torreta", tipo: "defesa", custo: 400, lugar: "atras", membros: 1, vida: 380,
    arma: { tipo: "bala", dano: 10, cadencia: 4.5, alcance: 480 } },
  { id: "minas", tipo: "defesa", custo: 250, lugar: "frente", membros: 4, vida: 1,
    arma: { tipo: "mina", dano: 140, raio: 75, empurra: 0.8 } },                                               // quem sobra voa longe
  { id: "reforco", tipo: "defesa", custo: 300, lugar: "muro", membros: 0, vida: 0,
    arma: { tipo: "reforco", dano: 900 } }                                                                    // conserta o muro da frente
];
const CARTA = {}; CARTAS.forEach(function(c) { CARTA[c.id] = c; });

// SUPORTES: botões com recarga (segundos). "suprimentos" só 1 vez por camada (volta quando um muro cai).
const SUPORTES = [
  { id: "artilharia", recarga: 24, dano: 85, raio: 90, tiros: 5, atraso: 1.1 },   // pedido pelo rádio; os obuses caem do céu um a um
  { id: "missil", recarga: 38, dano: 420, raio: 125, subsolo: true },
  { id: "helicoptero", recarga: 48, dano: 9, duracao: 9 },
  { id: "bombardeio", recarga: 58, dano: 160, raio: 85, bombas: 8 },
  { id: "suprimentos", recarga: 6, valor: 700, porCamada: true }
];
const SUPORTE = {}; SUPORTES.forEach(function(s) { SUPORTE[s.id] = s; });

// FORTE CONTRA: as ameaças (AMEACAS em zumbis.js) contra as quais cada carta e cada suporte rende mais. Aparece na carta (tela de
// cartas) e na ficha da fase; o motor usa a mesma lista (carta.forte / suporte.forte).
const FORTE = {
  fuzileiros: ["enxame", "rapido"], metralhadora: ["enxame", "rapido"], atiradores: ["cuspidor", "bruto", "chefe"], lancachamas: ["enxame", "rapido"],
  bazuca: ["blindado", "bruto"], medicos: [], granadeiros: ["enxame", "explosivo"], jipe: ["rapido", "enxame"], tanque: ["blindado", "bruto", "chefe"],
  misseis: ["cuspidor", "enxame"], blindado: ["bruto", "explosivo"], arame: ["rapido"], torreta: ["enxame"], minas: ["blindado", "bruto"], reforco: ["explosivo"],
  artilharia: ["enxame", "cuspidor"], missil: ["bruto", "chefe", "cavador"], helicoptero: ["rapido", "enxame"], bombardeio: ["blindado", "enxame"], suprimentos: []
};
CARTAS.forEach(function(c) { c.forte = FORTE[c.id] || []; }); SUPORTES.forEach(function(x) { x.forte = FORTE[x.id] || []; });

// cartas e suportes que a pessoa já tem no começo (o resto vem das caixas)
const CARTAS_INICIAIS = ["fuzileiros", "metralhadora", "atiradores", "arame", "torreta", "reforco"];
const SUPORTES_INICIAIS = ["artilharia", "suprimentos"];
// caixa garantida depois de vencer pela 1ª vez a fase N (o resto é sorteado)
const PREMIO_FASE = { 1: "tanque", 2: "bazuca", 3: "s:missil", 4: "granadeiros", 5: "s:helicoptero", 6: "lancachamas", 7: "s:bombardeio", 8: "blindado", 9: "jipe", 10: "misseis", 11: "medicos", 12: "minas" };
// cópias para subir de nível: nível 2 com 2 cópias, 3 com +4, 4 com +8...
function copiasParaNivel(n) { return Math.pow(2, n - 1); }
function fatorNivel(n) { return 1 + 0.15 * ((n || 1) - 1); }
