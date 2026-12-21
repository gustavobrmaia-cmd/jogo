"use strict";

// =========================
// CONFIGURAÇÃO GERAL DO JOGO (o que muda de um jogo para outro fica aqui)
// =========================
const CONFIG = {
  nome: "muralha",                // usado na chave do save; troque para cada jogo novo
  versaoSave: 1,               // suba quando mudar o formato do save (save.js migrar() converte o antigo)
  usarPoki: true,              // SDK do Poki (anúncios, gameplayStart/Stop, Game Events). Sem SDK tudo funciona igual
  debugEventos: false,         // true: mostra no console cada evento mandado ao Poki
  // Orientação no celular: "ambas" (recomendado pelo Poki), "deitado" ou "empe". Com uma só, quem estiver na outra
  // vê a tela "gire o aparelho" e o jogo pausa.
  orientacao: "ambas",
  // Resolução lógica: o lado MENOR da tela sempre mede LADO_MENOR unidades; o maior cresce com a tela (no PC do
  // Poki, 16:9 = 1280x720; celular em pé 19,5:9 = 720x1560). O jogo desenha em unidades lógicas (visor.js).
  ladoMenor: 720,
  pixelRatioMax: 2,            // nitidez em tela retina sem pesar no celular fraco
  irDiretoParaJogo: true,      // regra do Poki: o mínimo de telas antes de jogar. false = abre no menu
  passoFixo: 1 / 60,           // lógica a 60 passos/s, desenho a cada quadro
  reforcos: true,              // reforços de campo na batalha (os testes que não são deles desligam)
  vibrar: true                 // padrão da configuração "vibrar" (só celular)
};
