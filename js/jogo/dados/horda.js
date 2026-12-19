"use strict";

// =========================
// MODO HUMANOS x ZUMBIS (versus). Um lado defende a muralha como na campanha; o outro COMANDA A HORDA:
// gasta "praga" (junta sozinha, cada vez mais rápido) para mandar grupos de zumbis.
// Os humanos vencem se ainda tiverem muro de pé quando o relógio zerar; a horda vence se derrubar os 3 muros.
// Cada carta da horda: zumbi, n (quantos), custo (praga), recarga (s), libera (só depois de tantos segundos de luta).
// Números ajustados com: node ferramentas/sim/fases.js --versus   (robô x robô; --cartas mede cada carta sozinha)
// Meta: robôs do mesmo nível dividem as vitórias; o nível mais alto ganha do mais baixo; a partida chega ao último muro.
// =========================
const HORDA = [
  { id: "h_bando", zumbi: "z_civil", n: 6, custo: 60, recarga: 3 },
  { id: "h_corredores", zumbi: "z_atleta", n: 4, custo: 90, recarga: 6 },
  { id: "h_escudos", zumbi: "z_choque", n: 3, custo: 120, recarga: 8 },
  { id: "h_cuspidores", zumbi: "z_acido", n: 2, custo: 130, recarga: 9 },
  { id: "h_bruto", zumbi: "z_lutador", n: 1, custo: 130, recarga: 7 },
  { id: "h_inchado", zumbi: "z_barril", n: 1, custo: 130, recarga: 9 },
  { id: "h_toupeiras", zumbi: "z_toupeira", n: 1, custo: 140, recarga: 20 },   // sozinha já derruba 2 muros se ninguém cuidar: uma só e com recarga longa
  { id: "h_blindados", zumbi: "z_cavaleiro", n: 2, custo: 180, recarga: 12, libera: 40 },
  { id: "h_gigante", zumbi: "z_gigante", n: 1, custo: 240, recarga: 20, libera: 60 },
  { id: "h_chefe", zumbi: "b_acougueiro", n: 1, custo: 420, recarga: 50, libera: 110 }
];
const HORDA_ID = {}; HORDA.forEach(function(c) { HORDA_ID[c.id] = c; });

const VERSUS = {
  tempo: 200,            // segundos que os humanos precisam aguentar
  tempoMuro: 0,         // + isto no relógio a cada muro derrubado: a horda que chegou ao último muro tem tempo de terminar o serviço
  // PRAGA TRANSBORDANDO: praga parada não ganha jogo. Acima do "teto" a horda manda sozinha, a cada "cada" segundos, um grupo sorteado
  // entre as cartas já liberadas (sem olhar a recarga), cobrando o custo x "multa" (quem escolhe na mão gasta melhor).
  auto: { teto: 600, cada: 1.5, multa: 1.25 },
  // forte/fraco e força dos golpes próprios do versus (a horda mistura todas as ameaças; os números da campanha deixavam os humanos sem chance)
  contra: { forte: 1.2, fraco: 1, guarda: 0.9, exposto: 1 },   // só um bônus para a carta forte (com fraco < 1 os humanos nunca venciam)
  morteiro: 1.45,        // x o dano do morteiro da campanha (lá ele foi enfraquecido para o deck pesar mais)
  golpe: 0.77,
  forca: 3.5,            // vida dos zumbis no começo (como "forca" de uma fase)
  forcaCresce: 0.012,    // + isto por segundo de luta
  muro: 1,
  clima: "noite",
  pragaInicial: 120,
  renda: 30,             // praga por segundo no começo
  rendaCresce: 0.3,      // + isto por segundo de luta (aos 100 s rende 60/s)
  bonusMuro: 200,        // praga extra quando um muro cai
  bonusCamada: 600,      // minério que os humanos ganham quando um muro cai (na campanha é 1500)
  premio: 0.3,           // o minério por zumbi derrubado vale isto do normal (a horda manda muito mais zumbi que uma fase)
  // os humanos jogam com o mesmo deck para os dois lados ficarem justos (não depende do progresso de ninguém)
  deck: ["fuzileiros", "metralhadora", "atiradores", "arame", "reforco", "tanque", "bazuca", "granadeiros", "minas", "medicos"],
  suportes: ["artilharia", "helicoptero", "missil"],
  nivel: 2
};
