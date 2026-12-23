"use strict";

// =========================
// COMEÇO E LAÇO PRINCIPAL. Fluxo das telas e dos eventos do Poki (ordem pedida pela documentação):
//   carregando -> gameLoadingFinished -> jogo (espera o 1º toque) -> gameplayStart
//   pausa (botão, Esc/P, Start, aba escondida): gameplayStop -> [continuar] commercialBreak -> gameplayStart
//   fim de jogo: gameplayStop -> [jogar de novo] commercialBreak -> gameplayStart
//                              -> [continuar com vídeo] rewardedBreak -> gameplayStart (só se assistiu)
//   menu: gameplayStop (o menu NÃO chama commercialBreak; só a volta para o jogo chama)
// Nenhum anúncio na 1ª partida da sessão (lição dos jogos anteriores: não espantar quem acabou de chegar).
// =========================
(function() {
  let rodando = false, esperandoInicio = false, acumulado = 0, antes = 0, partidasSessao = 0;

  // ---------- telas ----------
  Telas.registrar("carregando", {});
  Telas.registrar("menu", { acoes: {
    jogar: function() { Telas.ir("jogo", { novo: true }); },
    config: function() { Telas.abrir("config"); }
  } });
  function dicaInicio() {
    const d = Entrada.dispositivo;
    el("dicaInicio").textContent = esperandoInicio ? t(d === "toque" ? "dica_toque" : d === "controle" ? "dica_controle" : d === "teclado" ? "dica_teclado" : "dica_mouse") : "";
  }
  Avisos.ao("dispositivo", function() { if (Telas.atual === "jogo") dicaInicio(); });
  Avisos.ao("idioma", function() { dicaInicio(); el("hudPontos").textContent = Jogo.pontos; });
  Telas.registrar("jogo", {
    entrar: function(d) {
      if (d.voltou) d = { retomar: true };
      if (d.novo) {
        Jogo.nova(); partidasSessao++;
        if (partidasSessao === 1) { rodando = false; esperandoInicio = true; dicaInicio(); return; }   // 1ª: sem anúncio, espera o toque
      }
      if (d.revive) { rodando = true; Poki.jogando(true); return; }   // voltou do anúncio premiado: sem intervalo comercial
      rodando = false; esperandoInicio = false; dicaInicio();
      Poki.voltarAoJogo().then(function() { if (Telas.atual === "jogo") rodando = true; else Poki.jogando(false); });
    },
    sair: function() { rodando = false; esperandoInicio = false; dicaInicio(); },
    passo: function() {
      if (esperandoInicio && (Entrada.ACOES.some(Entrada.apertou) || Entrada.ponteiro.apertou)) {
        esperandoInicio = false; rodando = true; dicaInicio(); Poki.jogando(true); Medidas.marco("partida-1");
      }
      if (Entrada.apertou("pausa")) pausar();
    },
    acoes: { pausar: function() { pausar(); } },
    voltar: function() { pausar(); }
  });
  function pausar() {
    if (Telas.atual !== "jogo" || !Jogo.vivo || Poki.anuncioAberto || (esperandoInicio && !rodando)) return;   // esperando o 1º toque: nada roda, nada a pausar
    Poki.jogando(false); Telas.ir("pausa");
  }
  Telas.registrar("pausa", {
    acoes: {
      continuar: function() { Telas.ir("jogo", { retomar: true }); },
      config: function() { Telas.abrir("config"); },
      menu: function() { Telas.ir("menu"); }
    },
    passo: function() { if (Entrada.apertou("pausa") && !Entrada.apertou("voltar")) Telas.ir("jogo", { retomar: true }); },
    voltar: function() { Telas.ir("jogo", { retomar: true }); }
  });
  Telas.registrar("fim", {
    entrar: function(d) {
      el("fimPontos").textContent = fmt(d.pontos || 0); el("fimRecorde").textContent = fmt(Save.dados.recorde);
      // sem anúncio disponível (sem SDK ou com bloqueador) o botão premiado some: nada de mensagem nossa
      el("t-fim").querySelector(".premiado").classList.toggle("escondido", !(Jogo.podeReviver && Poki.premiadoDisponivel()));
    },
    acoes: {
      denovo: function() { Telas.ir("jogo", { novo: true }); },
      reviver: function(b) {
        if (b) b.disabled = true;
        Poki.premiado().then(function(assistiu) {
          if (b) b.disabled = false;
          if (assistiu && Telas.atual === "fim") { Jogo.reviver(); Som.tocar("confirmar"); Telas.ir("jogo", { revive: true }); }
        });
      },
      menu: function() { Telas.ir("menu"); }
    },
    voltar: function() { Telas.ir("menu"); }
  });
  Telas.registrar("girar", {});
  Avisos.ao("fimDeJogo", function(d) { rodando = false; Poki.jogando(false); Telas.ir("fim", d); });
  Avisos.ao("progressoApagado", function() { Telas.ir("menu"); });
  Avisos.ao("pontos", function(n) { el("hudPontos").textContent = fmt(n); });
  Avisos.ao("girar", function(sim) {
    if (sim) { pausar(); Telas.abrir("girar"); }
    else if (Telas.atual === "girar") Telas.voltar();
  });
  document.addEventListener("visibilitychange", function() { if (document.hidden) pausar(); });
  Avisos.ao("anuncio", function(sim) { if (!sim) antes = 0; });   // o tempo do anúncio não vira um passo gigante

  // ---------- laço ----------
  function laco(ms) {
    requestAnimationFrame(laco);
    const dt = antes ? Math.min(0.1, (ms - antes) / 1000) : 0; antes = ms;
    Entrada.atualizar();
    if (!Poki.anuncioAberto) Telas.passo();
    if (rodando && Telas.atual === "jogo" && !Poki.anuncioAberto && !document.hidden) {
      acumulado += dt; let n = 0;
      while (acumulado >= CONFIG.passoFixo && n < 6) { Jogo.passo(CONFIG.passoFixo); acumulado -= CONFIG.passoFixo; if (n === 0) Entrada.consumir(); n++; }
      if (n === 6) acumulado = 0;
      Medidas.passo(dt);
    } else { acumulado = 0; Entrada.consumir(); }   // jogando, quem consome é o passo de lógica (num quadro sem passo o toque espera o seguinte)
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
      Telas.ir(CONFIG.irDiretoParaJogo && !/[?&]menu\b/.test(location.search) ? "jogo" : "menu", { novo: true });   // "?menu" no endereço abre no menu (para testar)
      if (Visor.girar) { pausar(); Telas.abrir("girar"); }
    });
  requestAnimationFrame(laco);
})();
