"use strict";

// =========================
// SALVAMENTO
// Save.config = configurações (idioma, volumes, mudo, vibrar, controles de toque)
// Save.dados  = progresso do jogo (o jogo guarda o que quiser aqui: Save.dados.recorde = 10; Save.salvar())
// Regras do Poki: aba anônima bloqueia o localStorage -> tudo em try/catch e o jogo continua (sem salvar).
// Nesse caso Save.persistente fica false e a tela de configurações avisa que o progresso não fica salvo.
// =========================
const Save = (function() {
  const CHAVE = "jogo-" + CONFIG.nome;
  function configPadrao() { return { idioma: "", volMusica: 70, volEfeitos: 90, mudo: false, vibrar: CONFIG.vibrar }; }
  function dadosPadrao() { return { recorde: 0, partidas: 0, moedas: 0, carros: ["vermelho"], carro: "vermelho", habs: {}, usa: [], lugar: "frente", aprendeu: false, viu: {} }; }
  const s = { versao: CONFIG.versaoSave, config: configPadrao(), dados: dadosPadrao(), primeiraVez: Date.now(), visitas: 0 };
  let persistente = true, agendado = 0;

  // quando CONFIG.versaoSave subir, converta aqui o formato antigo (v -> v+1)
  function migrar(velho) { return velho; }

  function carregar() {
    let bruto = null;
    try { bruto = JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (e) { persistente = false; }
    if (bruto && typeof bruto === "object") {
      if (bruto.versao !== CONFIG.versaoSave) bruto = migrar(bruto);
      Object.assign(s.config, bruto.config || {});
      Object.assign(s.dados, bruto.dados || {});
      if (bruto.primeiraVez) s.primeiraVez = bruto.primeiraVez;
      s.visitas = bruto.visitas || 0;
    }
    s.visitas++;
    salvar();
  }
  function salvar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(s)); persistente = true; } catch (e) { persistente = false; }
  }
  // salvar "logo" (junta vários pedidos seguidos num só)
  function salvarLogo() { if (!agendado) agendado = setTimeout(function() { agendado = 0; salvar(); }, 400); }
  function apagarProgresso() { s.dados = dadosPadrao(); salvar(); }
  window.addEventListener("pagehide", salvar);
  document.addEventListener("visibilitychange", function() { if (document.hidden) salvar(); });

  return { carregar: carregar, salvar: salvar, salvarLogo: salvarLogo, apagarProgresso: apagarProgresso,
    get config() { return s.config; }, get dados() { return s.dados; }, get visitas() { return s.visitas; },
    get persistente() { return persistente; } };
})();
