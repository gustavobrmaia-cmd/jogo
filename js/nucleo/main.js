"use strict";

// =========================
// COMEÇO E LAÇO PRINCIPAL. Fluxo das telas e dos eventos do Poki (ordem pedida pela documentação):
//   carregando -> gameLoadingFinished -> batalha da fase atual (gameplayStart no 1º toque/tecla)
//   pausa (botão, Esc/P, Start, aba escondida): gameplayStop -> [continuar] commercialBreak -> gameplayStart
//   fim da batalha: gameplayStop -> resultado -> caixa -> [próxima fase] commercialBreak -> gameplayStart
//                                 derrota -> [continuar com vídeo] rewardedBreak -> gameplayStart (só se assistiu)
//   mapa/deck: sem gameplay (o mapa NÃO chama commercialBreak; só a volta para a batalha chama)
// Nenhum anúncio na 1ª batalha da sessão (lição dos jogos anteriores: não espantar quem acabou de chegar).
// =========================
(function() {
  let rodando = false, esperandoInicio = false, acumulado = 0, antes = 0, batalhas = 0, ultimo = null, ganhouExtra = false;

  function interagiu() { if (!esperandoInicio) return; esperandoInicio = false; Poki.jogando(true); Medidas.marco("partida-1"); }
  function noJogo(nome) { return function(b) { interagiu(); Jogo.acao(nome, b); }; }

  // ---------- telas ----------
  Telas.registrar("carregando", {});
  Telas.registrar("jogo", {
    entrar: function(d) {
      if (d.voltou) d = { retomar: true };
      if (d.fase) {
        Jogo.iniciarFase(d.fase); batalhas++;
        if (batalhas === 1) { rodando = true; esperandoInicio = true; return; }   // 1ª: sem anúncio; gameplayStart no 1º toque
      }
      if (d.revive) { rodando = true; Poki.jogando(true); return; }   // voltou do anúncio premiado: sem intervalo comercial
      rodando = false; esperandoInicio = false;
      Poki.voltarAoJogo().then(function() { if (Telas.atual === "jogo") rodando = true; else Poki.jogando(false); });
    },
    sair: function() { rodando = false; esperandoInicio = false; },
    passo: function() {
      if (esperandoInicio && (Entrada.ACOES.some(Entrada.apertou) || Entrada.ponteiro.apertou)) interagiu();
      if (Entrada.apertou("pausa")) pausar();
    },
    acoes: { pausar: function() { pausar(); }, carta: noJogo("carta"), suporte: noJogo("suporte"), iniciar: noJogo("iniciar"), fabrica: noJogo("fabrica"), velocidade: noJogo("velocidade") },
    voltar: function() { pausar(); }
  });
  function pausar() {
    if (Telas.atual !== "jogo" || !Jogo.vivo || Poki.anuncioAberto) return;
    Poki.jogando(false); Telas.ir("pausa");
  }
  Telas.registrar("pausa", {
    acoes: {
      continuar: function() { Telas.ir("jogo", { retomar: true }); },
      config: function() { Telas.abrir("config"); },
      mapa: function() { Telas.ir("mapa"); }
    },
    passo: function() { if (Entrada.apertou("pausa") && !Entrada.apertou("voltar")) Telas.ir("jogo", { retomar: true }); },
    voltar: function() { Telas.ir("jogo", { retomar: true }); }
  });
  Telas.registrar("resultado", {
    entrar: function(d) { if (d.voltou) return; ultimo = d; ganhouExtra = false; TelasJogo.resultado(d); },
    acoes: {
      caixa: function() { Telas.ir("caixa", { premios: Progresso.pegarCaixa() }); },
      denovo: function() { Telas.ir("jogo", { fase: ultimo.fase }); },
      reviver: function(b) {
        if (b) b.disabled = true;
        Poki.premiado().then(function(assistiu) {
          if (b) b.disabled = false;
          if (assistiu && Telas.atual === "resultado") { Jogo.reviver(); Som.tocar("confirmar"); Poki.medir("premiado", "reviver", "f" + ultimo.fase); Telas.ir("jogo", { revive: true }); }
        });
      },
      mapa: function() { if (ultimo && ultimo.vitoria) Progresso.pegarCaixa(); Telas.ir("mapa"); }
    },
    voltar: function() { Telas.ir("mapa"); }
  });
  function proximaFase() { return ultimo && ultimo.vitoria && ultimo.fase < FASES.length ? ultimo.fase + 1 : 0; }
  Telas.registrar("caixa", {
    entrar: function(d) {
      if (d.voltou) return;
      this.comprada = !!d.comprada;
      TelasJogo.caixa(d.premios, { comprada: d.comprada, proxima: proximaFase(), jaGanhou: ganhouExtra });
      Poki.medir("caixa", d.comprada ? "comprada" : "vitoria", "aberta");
    },
    acoes: {
      seguir: function() { const p = proximaFase(); if (this.comprada || !p) Telas.ir("mapa"); else Telas.ir("jogo", { fase: p }); },
      maisUma: function(b) {
        if (b) b.disabled = true;
        Poki.premiado().then(function(assistiu) {
          if (b) b.disabled = false;
          if (assistiu && Telas.atual === "caixa") { ganhouExtra = true; Poki.medir("premiado", "caixa", "aberta"); TelasJogo.caixa(Progresso.abrirCaixa(), { proxima: proximaFase(), jaGanhou: true }); }
        });
      }
    },
    voltar: function() { Telas.ir("mapa"); }
  });
  Telas.registrar("mapa", {
    entrar: function() { TelasJogo.mapa(); },
    acoes: {
      fase: function(b) { const n = +b.dataset.n; if (n <= Progresso.d.fase) Telas.ir("jogo", { fase: n }); },
      deck: function() { Telas.abrir("deck"); },
      config: function() { Telas.abrir("config"); },
      comprar: function() { const p = Progresso.comprarCaixa(); if (!p) { Som.tocar("erro"); return; } ultimo = null; Telas.ir("caixa", { premios: p, comprada: true }); }
    },
    voltar: function() { Telas.ir("jogo", { fase: Math.min(Progresso.d.fase, FASES.length) }); }
  });
  Telas.registrar("deck", {
    entrar: function() { TelasJogo.deck(); TelasJogo.infoDeck(); },
    acoes: {
      carta: function(b) {
        const id = b.dataset.id;
        if (!Progresso.tem(id)) { TelasJogo.infoDeck(t("c_" + id) + " · " + t("carta_trancada")); Som.tocar("erro"); return; }
        if (!Progresso.alternarDeck(id)) Som.tocar("erro");
        TelasJogo.deck(); TelasJogo.infoDeck(t("c_" + id) + " · " + t("nivel_n", Progresso.nivel(id)));
      },
      suporte: function(b) {
        const id = b.dataset.id;
        if (Progresso.d.sups.indexOf(id) < 0) { TelasJogo.infoDeck(t("s_" + id) + " · " + t("carta_trancada")); Som.tocar("erro"); return; }
        if (!Progresso.alternarSuporte(id)) Som.tocar("erro");
        TelasJogo.deck(); TelasJogo.infoDeck(t("s_" + id));
      },
      voltar: function() { Telas.voltar(); }
    },
    voltar: null
  });
  Telas.registrar("girar", {});
  Avisos.ao("fimBatalha", function(d) { rodando = false; Poki.jogando(false); Telas.ir("resultado", d); });
  Avisos.ao("progressoApagado", function() { Progresso.garantir(); batalhas = 0; Telas.ir("jogo", { fase: 1 }); });
  Avisos.ao("idioma", function() { if (Jogo.ativo) el("hudFase").textContent = t("fase_n", Jogo.fase); if (Telas.atual === "mapa") TelasJogo.mapa(); });
  Avisos.ao("girar", function(sim) {
    if (sim) { pausar(); Telas.abrir("girar"); }
    else if (Telas.atual === "girar") Telas.voltar();
  });
  document.addEventListener("visibilitychange", function() { if (document.hidden) pausar(); });
  window.addEventListener("keydown", function(e) { if (Telas.atual === "jogo" && !Entrada.bloqueado && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) interagiu(); });   // qualquer tecla (1-9, Q, F...) conta como 1ª interação
  Avisos.ao("anuncio", function(sim) { if (!sim) antes = 0; });   // o tempo do anúncio não vira um passo gigante

  // ---------- laço ----------
  function laco(ms) {
    requestAnimationFrame(laco);
    const dt = antes ? Math.min(0.1, (ms - antes) / 1000) : 0; antes = ms;
    Entrada.atualizar();
    if (!Poki.anuncioAberto) Telas.passo();
    if (rodando && Telas.atual === "jogo" && !Poki.anuncioAberto && !document.hidden) {
      Jogo.quadro(dt);
      acumulado += dt; let n = 0;
      while (acumulado >= CONFIG.passoFixo && n < 6) { Jogo.passo(CONFIG.passoFixo); acumulado -= CONFIG.passoFixo; n++; }
      if (n === 6) acumulado = 0;
      Medidas.passo(dt);
    } else acumulado = 0;
    Entrada.consumir();
    Jogo.desenhar(Visor.comecar());
  }

  // ---------- começo ----------
  Save.carregar();
  Telas.ir("carregando");
  const barra = el("barraCarga");
  const esperaSdk = Promise.race([Poki.iniciar(), new Promise(function(ok) { setTimeout(ok, 6000); })]);   // SDK lento não segura o jogo
  Promise.all([carregarIdioma(detectarIdioma(Save.config.idioma)), esperaSdk, Jogo.carregar(function(p) { barra.style.width = Math.round(p * 100) + "%"; })])
    .then(function() {
      Save.config.idioma = IDIOMA; Save.salvarLogo(); traduzirDom();
      Poki.carregou(); Medidas.sessao();
      Telas.ir("jogo", { fase: Math.min(Progresso.d.fase, FASES.length) });
      if (Visor.girar) { pausar(); Telas.abrir("girar"); }
    });
  requestAnimationFrame(laco);
})();
