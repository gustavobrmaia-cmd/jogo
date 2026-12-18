"use strict";

// =========================
// PERSONALIZAÇÃO DA BASE (tela "Base" do menu). O jogador escolhe:
// - a construção de cada um dos 4 LUGARES da base (os mesmos 4 aparecem atrás de cada muro; o comando é fixo);
// - a PINTURA das construções (só visual) e a cor das LUZES (só visual).
// Cada construção num lugar soma o seu bônus na batalha da campanha (Batalha.iniciar recebe a soma; no Humanos x Zumbis não vale).
// No máximo BASE_MAX_IGUAIS da mesma construção. Construções, pinturas e luzes com preço são compradas com moedas (uma vez).
// bonus: recursos = minério a mais no começo · muro = vida dos muros (+%) · morteiro = recarga do morteiro (-%)
//        apoio = recarga dos suportes (-%) · renda = minério das fábricas (+%) · cura = fração da vida que cada soldado recupera por segundo
// n = o número que aparece no texto do efeito (chave e_<id>). Desenhos: ferramentas/arte/base.py (quadros nb_<id>_<pintura>).
// =========================
const OBRAS = [
  { id: "tenda", preco: 0, bonus: { cura: 0.005 }, n: 0 },
  { id: "caixas", preco: 0, bonus: { recursos: 100 }, n: 100 },
  { id: "holofote", preco: 0, bonus: { morteiro: 0.10 }, n: 10 },
  { id: "torre", preco: 0, bonus: { muro: 0.05 }, n: 5 },
  { id: "antena", preco: 400, bonus: { apoio: 0.08 }, n: 8 },
  { id: "gerador", preco: 600, bonus: { renda: 0.08 }, n: 8 }
];
const OBRA = {}; OBRAS.forEach(function(o) { OBRA[o.id] = o; });
// a ordem das pinturas é a mesma de TEMAS em ferramentas/arte/base.py (o índice entra no nome do quadro)
const PINTURAS = [{ id: "oliva", preco: 0, cor: "#5e8048" }, { id: "areia", preco: 250, cor: "#c2a264" }, { id: "aco", preco: 250, cor: "#5a80b0" }, { id: "carmim", preco: 400, cor: "#a23c44" }];
const LUZES_BASE = [{ id: "ambar", preco: 0, cor: "255,240,170" }, { id: "gelo", preco: 150, cor: "150,225,255" }, { id: "verde", preco: 150, cor: "140,255,170" }, { id: "rosa", preco: 150, cor: "255,140,210" }];
const BASE_PADRAO = { lugares: ["tenda", "caixas", "holofote", "torre"], pintura: "oliva", luz: "ambar" };
const BASE_MAX_IGUAIS = 2;
// soma dos bônus das construções postas nos lugares
function bonusDaBase(lugares) {
  const r = { recursos: 0, muro: 0, morteiro: 0, apoio: 0, renda: 0, cura: 0 };
  (lugares || []).forEach(function(id) { const o = OBRA[id]; if (o) Object.keys(o.bonus).forEach(function(k) { r[k] += o.bonus[k]; }); });
  return r;
}
