"use strict";

// =========================
// SDK DO POKI (https://sdk.poki.com/html5 e /new-requirements). Regras que este arquivo garante sozinho:
// - init() -> gameLoadingFinished() quando dá para jogar -> gameplayStart() só depois da PRIMEIRA interação;
// - gameplayStart/gameplayStop nunca repetem seguidos (o Poki reprova: "start" depois de "start");
// - gameplayStop em pausa, menu, fim, anúncio e aba escondida (o jogo só diz Poki.jogando(true/false));
// - nenhum evento durante anúncio (os Game Events esperam numa fila);
// - durante o anúncio: Avisos "anuncio" true/false -> o som fica mudo e a entrada desligada (som.js, entrada.js);
// - commercialBreak() SÓ na volta para a gameplay (sair da pausa, jogar de novo, próxima fase): use
//   Poki.voltarAoJogo(), que faz intervalo -> gameplayStart. Nunca ao ir para menu/seleção de fase;
// - rewardedBreak() só quando a pessoa escolhe; prêmio só se assistiu (com bloqueador de anúncio: sem prêmio e
//   sem mensagem nossa, o Poki cuida disso);
// - sem timer de anúncio nosso (o Poki decide a frequência); rede de segurança: se o anúncio não começar em
//   poucos segundos ou o SDK sumir, o jogo segue. Nada trava esperando o Poki.
// Sem o SDK (teste local) tudo funciona igual, só sem anúncios.
// =========================
const Poki = (function() {
  const ESPERA_INTERVALO = 4000, ESPERA_PREMIADO = 8000, LIMITE_ANUNCIO = 90000;
  let sdk = null, premiadoOk = false, pronto = false, carregado = false;
  let querJogar = false, avisouJogando = false, interagiu = false, anuncio = false;
  const fila = [];   // Game Events de antes do SDK ficar pronto ou de durante um anúncio
  const historico = [];   // últimos eventos mandados (o teste automático confere a ordem)

  function chamar(nome, a, b, c) {
    if (!sdk || typeof sdk[nome] !== "function") return undefined;
    historico.push(nome); if (historico.length > 200) historico.shift();
    if (CONFIG.debugEventos) console.log("[poki]", nome, a !== undefined ? a : "", b !== undefined ? b : "", c !== undefined ? c : "");
    try { return sdk[nome](a, b, c); } catch (e) { return undefined; }
  }

  function iniciar() {
    if (!CONFIG.usarPoki || !window.PokiSDK) { pronto = true; return Promise.resolve(); }
    let init;
    try { init = window.PokiSDK.init(); } catch (e) { init = Promise.reject(e); }
    // init falha com bloqueador de anúncio: o jogo segue igual, só sem anúncio premiado
    return Promise.resolve(init).then(function() { premiadoOk = true; }, function() { premiadoOk = false; }).then(function() {
      sdk = window.PokiSDK; pronto = true;
      descarregarFila(); atualizar();
    });
  }
  // o jogo terminou de carregar e já dá para jogar (conta a "conversão para jogar" no painel)
  function carregou() { if (carregado) return; carregado = true; chamar("gameLoadingFinished"); atualizar(); }

  // ---- gameplayStart / gameplayStop: o jogo só diz se está na gameplay ----
  function jogando(sim) { querJogar = !!sim; atualizar(); }
  function atualizar() {
    const deve = querJogar && interagiu && carregado && !anuncio && !document.hidden;
    if (!sdk || deve === avisouJogando) return;
    avisouJogando = deve;
    chamar(deve ? "gameplayStart" : "gameplayStop");
  }
  ["keydown", "pointerdown", "touchstart", "mousedown"].forEach(function(ev) {
    window.addEventListener(ev, function() { if (!interagiu && !anuncio) { interagiu = true; Avisos.avisar("primeiraInteracao"); atualizar(); } }, { capture: true, passive: true });
  });
  document.addEventListener("visibilitychange", atualizar);

  // ---- anúncios ----
  function abrir() { if (anuncio) return; anuncio = true; atualizar(); Avisos.avisar("anuncio", true); }
  function fechar() { if (!anuncio) return; anuncio = false; Avisos.avisar("anuncio", false); descarregarFila(); atualizar(); }
  function comAnuncio(pedir, espera, limite) {   // abre, espera o SDK (com rede de segurança) e fecha
    return new Promise(function(ok) {
      let acabou = false, comecou = false;
      abrir();
      function fim(v) { if (acabou) return; acabou = true; clearTimeout(t1); clearTimeout(t2); fechar(); ok(v); }
      const t1 = setTimeout(function() { if (!comecou) fim(false); }, espera), t2 = setTimeout(function() { fim(false); }, limite);
      let pedido;
      try { pedido = pedir(function() { comecou = true; if (acabou) abrir(); }); } catch (e) { fim(false); return; }
      Promise.resolve(pedido).then(function(v) { return v; }, function() { return false; }).then(function(v) { if (acabou) { fechar(); return; } fim(v); });
    });
  }
  // intervalo comercial (pode ou não mostrar anúncio). Resolve sempre.
  function intervalo() {
    if (!sdk || anuncio) return Promise.resolve();
    return comAnuncio(function(onStart) { historico.push("commercialBreak"); return sdk.commercialBreak(onStart); }, ESPERA_INTERVALO, LIMITE_ANUNCIO).then(function() {});
  }
  // a volta para a gameplay: intervalo comercial e depois gameplayStart (ordem pedida pelo Poki)
  function voltarAoJogo() { jogando(false); return intervalo().then(function() { jogando(true); }); }
  function premiadoDisponivel() { return !!sdk && premiadoOk && !anuncio; }
  // anúncio premiado: resolve true só se a pessoa assistiu até o fim
  function premiado() {
    if (!premiadoDisponivel()) return Promise.resolve(false);
    return comAnuncio(function(onStart) { historico.push("rewardedBreak"); return sdk.rewardedBreak(onStart); }, ESPERA_PREMIADO, LIMITE_ANUNCIO + 30000).then(function(v) { return v === true; });
  }

  // ---- Game Events (measure). Nomes sem "/" nem "^" ----
  function limpar(s) { return String(s).replace(/[\/^]/g, "-").slice(0, 60); }
  function medir(categoria, oque, acao) {
    if (!CONFIG.usarPoki) return;
    const ev = [limpar(categoria), limpar(oque), limpar(acao)];
    if (CONFIG.debugEventos) console.log("[evento]", ev.join(" / "));
    if (!pronto || anuncio) { if (fila.length < 200) fila.push(ev); return; }
    chamar("measure", ev[0], ev[1], ev[2]);
  }
  function descarregarFila() { if (!pronto || anuncio) return; fila.splice(0).forEach(function(ev) { chamar("measure", ev[0], ev[1], ev[2]); }); }

  // ---- outros recursos do SDK ----
  // link externo: o Poki exige openExternalLink (nunca window.open direto)
  function abrirLink(url) { if (sdk && sdk.openExternalLink) chamar("openExternalLink", url); }
  // celular: tira o "Poki Pill" de cima da nossa interface (topPercent 0-50, topPx). Padrão (0, 24)
  function moverPilula(porcento, px) { chamar("movePill", porcento, px); }
  function linkCompartilhavel(params) { return sdk && sdk.shareableURL ? Promise.resolve(chamar("shareableURL", params || {})) : Promise.resolve(location.href); }
  function parametroUrl(nome) {
    if (sdk && sdk.getURLParam) { const v = chamar("getURLParam", nome); if (v) return v; }
    try { return new URLSearchParams(location.search).get(nome) || ""; } catch (e) { return ""; }
  }

  return { iniciar: iniciar, carregou: carregou, jogando: jogando, intervalo: intervalo, voltarAoJogo: voltarAoJogo,
    premiado: premiado, premiadoDisponivel: premiadoDisponivel, medir: medir, abrirLink: abrirLink, moverPilula: moverPilula,
    linkCompartilhavel: linkCompartilhavel, parametroUrl: parametroUrl,
    get temSdk() { return !!sdk; }, get anuncioAberto() { return anuncio; }, get interagiu() { return interagiu; },
    get jogandoAgora() { return avisouJogando; }, get historico() { return historico.slice(); } };
})();
