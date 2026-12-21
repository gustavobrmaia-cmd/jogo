"use strict";

// =========================
// COMEÇO E LAÇO PRINCIPAL. Fluxo das telas e dos eventos do Poki (ordem pedida pela documentação):
//   carregando -> gameLoadingFinished -> MENU (a fase atual aparece no fundo, com um esquadrão de guarda)
//   Jogar -> batalha: gameplayStart (a 1ª batalha da sessão entra sem anúncio; as outras: commercialBreak -> gameplayStart)
//   pausa (botão, Esc/P, Start, aba escondida): gameplayStop -> [continuar] commercialBreak -> gameplayStart
//   fim da batalha: gameplayStop -> resultado -> caixa -> [próxima fase] commercialBreak -> gameplayStart
//                                 derrota -> [continuar com vídeo] rewardedBreak -> gameplayStart (só se assistiu)
//   menu, mapa e cartas: sem gameplay e sem anúncio (só a entrada numa batalha chama commercialBreak)
// =========================
(function() {
  let rodando = false, acumulado = 0, antes = 0, batalhas = 0, ultimo = null, ganhouExtra = false;
  function noJogo(nome) { return function(b) { Jogo.acao(nome, b); }; }
  function faseAtual() { return Math.min(Progresso.d.fase, FASES.length); }

  // ---------- telas ----------
  const novidade = { deck: false };   // o que há de novo para ver no menu (acende um aviso no botão)
  Telas.registrar("carregando", {});
  Telas.registrar("menu", {
    entrar: function(d) { if (!d.voltou) Jogo.vitrine(); TelasJogo.menu(novidade); },
    acoes: {
      jogar: function() { Telas.ir("jogo", { fase: faseAtual() }); },
      modos: function() { Telas.ir("modos"); },
      missoes: function() { Telas.abrir("missoes"); },
      mapa: function() { Telas.ir("mapa"); },
      deck: function() { novidade.deck = false; Telas.abrir("deck"); },
      base: function() { Telas.abrir("base"); },
      config: function() { Telas.abrir("config"); }
    }
  });
  Telas.registrar("jogo", {
    entrar: function(d) {
      if (d.voltou) d = { retomar: true };
      if (d.reforco && Poki.jogandoAgora) { rodando = true; return; }   // escolheu o reforço: segue na hora, ainda é a mesma gameplay
      if (d.fase || d.versus || d.sobrev) {
        if (d.versus) Jogo.iniciarVersus(d.versus); else if (d.sobrev) Jogo.iniciarSobrev(); else Jogo.iniciarFase(d.fase, { espera: !!d.direto });
        batalhas++;
        if (batalhas === 1) { rodando = true; Poki.jogando(true); Medidas.marco("partida-1"); return; }   // 1ª da sessão: sem anúncio (a pessoa acabou de chegar)
      }
      if (d.revive) { rodando = true; Poki.jogando(true); return; }   // voltou do anúncio premiado: sem intervalo comercial
      rodando = false;
      Poki.voltarAoJogo().then(function() { if (Telas.atual === "jogo") rodando = true; else Poki.jogando(false); });
    },
    sair: function() { rodando = false; },
    passo: function() { if (Entrada.apertou("pausa")) pausar(); },
    acoes: { pausar: function() { pausar(); }, carta: noJogo("carta"), suporte: noJogo("suporte"), iniciar: noJogo("iniciar"), fabrica: noJogo("fabrica"), guarda: noJogo("guarda"), furia: noJogo("furia"), postura: noJogo("postura"), forma: noJogo("forma"), velocidade: noJogo("velocidade"), horda: noJogo("horda") },
    voltar: function() { pausar(); }
  });
  function pausar() {
    if (Telas.atual !== "jogo" || !Jogo.vivo || Poki.anuncioAberto) return;
    Poki.jogando(false); Telas.ir("pausa");
  }
  // REFORÇO DE CAMPO: a batalha congela e o jogador escolhe 1 de 3 (motor: Batalha.opcoesReforco / escolherReforco). Continua sendo gameplay
  // (é uma jogada, não uma pausa): sem gameplayStop e sem anúncio. Só se a aba for escondida o Poki é avisado da parada.
  let tReforco = 0, escolhido = false;
  Avisos.ao("reforco", function() { if (Telas.atual === "jogo" && !Poki.anuncioAberto) Telas.ir("reforco"); });
  Telas.registrar("reforco", {
    entrar: function(d) { if (d.voltou) return; escolhido = false; tReforco = performance.now(); TelasJogo.reforco(Batalha.opcoesReforco(!Progresso.d.refVistos && !Progresso.d.vitorias)); },
    acoes: {
      pegar: function(b) {
        if (escolhido || performance.now() - tReforco < 450) return;   // meio segundo de guarda: quem estava atirando sem parar não escolhe sem querer
        if (!Batalha.escolherReforco(b.dataset.id)) return;
        escolhido = true; Progresso.d.refVistos++; Save.salvarLogo(); Poki.medir("reforco", b.dataset.id, "pego"); b.classList.add("pego"); el("refOpcoes").classList.add("feito");
        setTimeout(function() { if (Telas.atual === "reforco") Telas.ir("jogo", { retomar: true, reforco: true }); }, 260);
      }
    },
    voltar: function() {}
  });
  Telas.registrar("pausa", {
    entrar: function() { TelasJogo.pausa(); const b = document.getElementById("pausaForma"); if (b) b.classList.toggle("escondido", !!Jogo.versus || Jogo.sobrev); },   // formações só valem na campanha
    acoes: {
      continuar: function() { Telas.ir("jogo", { retomar: true }); },
      formacoes: function() { Telas.abrir("forma"); },
      config: function() { Telas.abrir("config"); },
      menu: function() { Telas.ir("menu"); }
    },
    passo: function() { if (Entrada.apertou("pausa") && !Entrada.apertou("voltar")) Telas.ir("jogo", { retomar: true }); },
    voltar: function() { Telas.ir("jogo", { retomar: true }); }
  });
  Telas.registrar("resultado", {
    entrar: function(d) { if (d.voltou) return; ultimo = d; ganhouExtra = false; TelasJogo.resultado(d); },
    acoes: {
      caixa: function() { Telas.ir("caixa", { premios: Progresso.pegarCaixa() }); },
      denovo: function() { Telas.ir("jogo", ultimo.sobrev ? { sobrev: true } : ultimo.versus ? { versus: ultimo.versus } : { fase: ultimo.fase }); },
      reviver: function(b) {
        if (b) b.disabled = true;
        Poki.premiado().then(function(assistiu) {
          if (b) b.disabled = false;
          if (assistiu && Telas.atual === "resultado") { Jogo.reviver(); Som.tocar("confirmar"); Poki.medir("premiado", "reviver", ultimo.sobrev ? "sobrev" : "f" + ultimo.fase); Telas.ir("jogo", { revive: true }); }
        });
      },
      menu: function() { if (ultimo && ultimo.vitoria) Progresso.pegarCaixa(); Telas.ir("menu"); }
    },
    voltar: function() { if (ultimo && ultimo.vitoria) Progresso.pegarCaixa(); Telas.ir("menu"); }
  });
  function proximaFase() { return ultimo && ultimo.vitoria && ultimo.fase < FASES.length ? ultimo.fase + 1 : 0; }
  Telas.registrar("caixa", {
    entrar: function(d) {
      if (d.voltou) return;
      this.comprada = !!d.comprada;
      TelasJogo.caixa(d.premios, { comprada: d.comprada, proxima: proximaFase(), jaGanhou: ganhouExtra });
      if ((d.premios || []).some(function(p) { return p.tipo !== "moedas"; })) novidade.deck = true;   // carta nova ou cópia: o botão Cartas do menu avisa
      Poki.medir("caixa", d.comprada ? "comprada" : "vitoria", "aberta");
    },
    acoes: {
      seguir: function() { Telas.ir(this.comprada ? "mapa" : "menu"); },   // depois de cada batalha passa-se pelo menu (cartas, base, mapa); o botão Jogar já mostra a fase seguinte
      maisUma: function(b) {
        if (b) b.disabled = true;
        Poki.premiado().then(function(assistiu) {
          if (b) b.disabled = false;
          if (assistiu && Telas.atual === "caixa") { ganhouExtra = true; novidade.deck = true; Poki.medir("premiado", "caixa", "aberta"); TelasJogo.caixa(Progresso.abrirCaixa(), { proxima: proximaFase(), jaGanhou: true }); }
        });
      }
    },
    voltar: function() { Telas.ir(this.comprada ? "mapa" : "menu"); }
  });
  // MODOS: Sobrevivência (sem fim, com recorde) e Humanos x Zumbis
  Telas.registrar("modos", {
    entrar: function() { TelasJogo.modos(); },
    acoes: {
      sobrev: function() { if (!Progresso.sobrevLiberada()) { Som.tocar("erro"); return; } Telas.ir("jogo", { sobrev: true }); },
      versus: function() { Telas.ir("versus"); },
      voltar: function() { Telas.ir("menu"); }
    },
    voltar: function() { Telas.ir("menu"); }
  });
  // MISSÕES: 3 ativas; a cumprida paga as moedas ao tocar em Receber e dá lugar a outra
  Telas.registrar("missoes", {
    entrar: function() { TelasJogo.missoes(); },
    acoes: {
      receber: function(b) { const v = Progresso.receberMissao(+b.dataset.i); if (!v) { Som.tocar("erro"); return; } Som.tocar("moeda"); Som.tocar("combo"); TelasJogo.missoes(+b.dataset.i, v); },
      voltar: function() { Telas.voltar(); }
    },
    voltar: null
  });
  // Humanos x Zumbis: escolhe o lado (contra o computador, na dificuldade marcada) ou 2 jogadores no mesmo aparelho
  Telas.registrar("versus", {
    entrar: function() { TelasJogo.versus(); },
    acoes: {
      vsHumanos: function() { Telas.ir("jogo", { versus: { lado: "humanos", nivel: Progresso.d.vsNivel } }); },
      vsZumbis: function() { Telas.ir("jogo", { versus: { lado: "zumbis", nivel: Progresso.d.vsNivel } }); },
      vsLocal: function() { Telas.ir("jogo", { versus: { lado: "local" } }); },
      vsNivel: function(b) { Progresso.d.vsNivel = +b.dataset.n; Save.salvar(); TelasJogo.versus(); },
      voltar: function() { Telas.ir("modos"); }
    },
    voltar: function() { Telas.ir("modos"); }
  });
  Telas.registrar("mapa", {
    entrar: function() { TelasJogo.mapa(); },
    acoes: {
      fase: function(b) { const n = +b.dataset.n; if (n <= Progresso.d.fase) Telas.abrir("ficha", { fase: n }); },   // a trilha abre a ficha da fase (o que vem, o deck, o prêmio)
      voltar: function() { Telas.ir("menu"); },
      comprar: function() { const p = Progresso.comprarCaixa(); if (!p) { Som.tocar("erro"); return; } ultimo = null; Telas.ir("caixa", { premios: p, comprada: true }); }
    },
    voltar: function() { Telas.ir("menu"); }
  });
  // FICHA DA FASE: aberta da trilha. Jogar começa a fase (o anúncio entre fases é o de sempre, na entrada da batalha).
  let fichaFase = 1;
  Telas.registrar("ficha", {
    entrar: function(d) { if (d.fase) fichaFase = d.fase; TelasJogo.ficha(fichaFase); },   // voltando das Cartas: refaz (o deck pode ter mudado)
    acoes: {
      jogar: function() { Telas.ir("jogo", { fase: fichaFase }); },
      deck: function() { Telas.abrir("deck"); },
      voltar: function() { Telas.voltar(); }
    },
    voltar: null
  });
  // CARTAS: deck de batalha em cima, coleção embaixo. Tocar abre a ficha da carta; com o deck cheio, "Usar" volta para cá esperando
  // o jogador tocar na carta do deck que vai sair (trocaDeck = { id, tipo }).
  let trocaDeck = null, cartaAberta = null;
  function tocouNoDeck(tipo) {
    return function(b) {
      const id = b.dataset.id, sup = tipo === "suporte";
      if (trocaDeck && trocaDeck.tipo === tipo && b.classList.contains("troca")) {   // escolheu quem sai
        const ok = sup ? Progresso.trocarSuporte(id, trocaDeck.id) : Progresso.trocarDeck(id, trocaDeck.id);
        Som.tocar(ok ? "carta" : "erro"); trocaDeck = null; TelasJogo.deck(); TelasJogo.infoDeck(); return;
      }
      trocaDeck = null; Telas.abrir("carta", { id: id, tipo: tipo });
    };
  }
  Telas.registrar("deck", {
    entrar: function() { TelasJogo.deck(trocaDeck); TelasJogo.infoDeck(trocaDeck ? t("trocar_dica") : ""); },
    sair: function(para) { if (para !== "carta") trocaDeck = null; },
    acoes: {
      carta: tocouNoDeck("carta"),
      suporte: tocouNoDeck("suporte"),
      formacoes: function() { trocaDeck = null; Telas.abrir("forma"); },
      voltar: function() { if (trocaDeck) { trocaDeck = null; TelasJogo.deck(); TelasJogo.infoDeck(); return; } Telas.voltar(); }
    },
    voltar: null
  });
  Telas.registrar("carta", {
    entrar: function(d) { if (d.id) cartaAberta = { id: d.id, tipo: d.tipo }; TelasJogo.carta(cartaAberta.id, cartaAberta.tipo); },
    acoes: {
      usar: function() {
        const c = cartaAberta, sup = c.tipo === "suporte", s = Progresso.d, lista = sup ? s.supDeck : s.deck, max = sup ? Progresso.SUP_MAX : Progresso.DECK_MAX;
        if (lista.indexOf(c.id) < 0 && lista.length >= max) { trocaDeck = { id: c.id, tipo: c.tipo }; Som.tocar("clique"); Telas.voltar(); return; }   // deck cheio: escolher quem sai
        if (!(sup ? Progresso.alternarSuporte(c.id) : Progresso.alternarDeck(c.id))) { Som.tocar("erro"); return; }
        Som.tocar("carta"); Telas.voltar();
      },
      melhorar: function() {   // compra com moedas as cópias que faltam para o próximo nível
        if (!Progresso.melhorar(cartaAberta.id)) { Som.tocar("erro"); return; }
        Som.tocar("nivel"); Poki.medir("melhorar", cartaAberta.id, "n" + Progresso.nivel(cartaAberta.id)); TelasJogo.carta(cartaAberta.id, cartaAberta.tipo, true);
      },
      voltar: function() { Telas.voltar(); }
    },
    voltar: null
  });
  // FORMAÇÕES: 3 formações que o jogador edita. Toque numa tropa e depois na casa (fileira x faixa) onde ela marcha no ATACAR.
  // Abre das Cartas ou da pausa; cada mudança já vale na batalha em andamento (Jogo.formaMudou).
  let formaSel = null;
  Telas.registrar("forma", {
    entrar: function() { formaSel = null; TelasJogo.forma(null); },
    acoes: {
      formaAba: function(b) { Progresso.escolherForma(+b.dataset.n); formaSel = null; TelasJogo.forma(null); Jogo.formaMudou(); },
      formaPeca: function(b) { formaSel = formaSel === b.dataset.id ? null : b.dataset.id; TelasJogo.forma(formaSel); },
      formaCasa: function(b) {
        if (!formaSel) { TelasJogo.infoForma(t("forma_dica")); Som.tocar("erro"); return; }
        Progresso.moverNaForma(formaSel, +b.dataset.f, +b.dataset.x); formaSel = null; TelasJogo.forma(null); Jogo.formaMudou();
      },
      formaPadrao: function() { Progresso.restaurarForma(); formaSel = null; TelasJogo.forma(null); Jogo.formaMudou(); },
      voltar: function() { Telas.voltar(); }
    },
    voltar: null
  });
  // ---------- Base: marca um lugar e escolhe a construção; pintura e luz valem para a base toda ----------
  // o que ainda não foi comprado pede dois toques: o primeiro mostra (e experimenta na vitrine) com o preço, o segundo compra
  let baseSel = 0, basePend = "";
  function baseMostra(texto, ver) { TelasJogo.base(baseSel, ver); TelasJogo.infoBase(texto); }
  function baseFalha(texto, ver) { Som.tocar("erro"); basePend = ""; baseMostra(texto, ver); }
  function baseMudou(texto, comprou) { basePend = ""; Som.tocar(comprou ? "moeda" : "carta"); Cena.montarBase(Progresso.d.base); TelasJogo.menu(); baseMostra(texto); }
  function baseVisual(tipo, id) {
    const s = Progresso.d, lista = tipo === "pintura" ? PINTURAS : LUZES_BASE, tem = tipo === "pintura" ? s.base.pinturas : s.base.luzes, o = lista.filter(function(x) { return x.id === id; })[0], ver = {};
    if (!o) return; ver[tipo] = id; const comprou = !tem[id];
    if (comprou && basePend !== tipo + ":" + id) {
      if (s.moedas < o.preco) { baseFalha(t("sem_moedas"), ver); return; }
      basePend = tipo + ":" + id; baseMostra(t("base_compra", fmt(o.preco)), ver); return;
    }
    if (Progresso.escolherVisual(tipo, id) !== "ok") { baseFalha(t("sem_moedas"), ver); return; }
    baseMudou("", comprou);
  }
  Telas.registrar("base", {
    entrar: function() { Progresso.garantir(); baseSel = 0; basePend = ""; baseMostra(); },
    acoes: {
      lugar: function(b) { baseSel = +b.dataset.i; basePend = ""; baseMostra(TelasJogo.textoObra(Progresso.d.base.lugares[baseSel])); },
      obra: function(b) {
        const id = b.dataset.id, s = Progresso.d, o = OBRA[id], nome = TelasJogo.textoObra(id), comprou = !s.base.obras[id];
        if (comprou && basePend !== "obra:" + id) {
          if (s.moedas < o.preco) { baseFalha(nome + " · " + t("sem_moedas")); return; }
          basePend = "obra:" + id; baseMostra(nome + " · " + t("base_compra", fmt(o.preco))); return;
        }
        const r = Progresso.porObra(baseSel, id);
        if (r === "moedas") baseFalha(nome + " · " + t("sem_moedas")); else if (r === "max") baseFalha(t("base_max", BASE_MAX_IGUAIS)); else baseMudou(nome, comprou);
      },
      pintura: function(b) { baseVisual("pintura", b.dataset.id); },
      luz: function(b) { baseVisual("luz", b.dataset.id); },
      voltar: function() { Telas.voltar(); }
    },
    voltar: null
  });
  Avisos.ao("redimensionou", function() { if (Telas.atual === "base") baseMostra(); else if (Telas.atual === "mapa") TelasJogo.linhaTrilha(true); });
  Telas.registrar("girar", {});
  Avisos.ao("fimBatalha", function(d) { rodando = false; Poki.jogando(false); Telas.ir("resultado", d); });
  Avisos.ao("progressoApagado", function() { Progresso.garantir(); Telas.ir("menu"); });
  Avisos.ao("idioma", function() { if (Jogo.ativo) el("hudFase").textContent = Jogo.nomeModo(); if (Telas.atual === "mapa") TelasJogo.mapa(); TelasJogo.menu(); });
  Avisos.ao("girar", function(sim) {
    if (sim) { pausar(); Telas.abrir("girar"); }
    else if (Telas.atual === "girar") Telas.voltar();
  });
  document.addEventListener("visibilitychange", function() { if (document.hidden) { if (Telas.atual === "reforco") Poki.jogando(false); else pausar(); } });
  Avisos.ao("anuncio", function(sim) { if (!sim) antes = 0; });   // o tempo do anúncio não vira um passo gigante

  // cortina de blocos ao entrar no menu e na batalha (só enfeite: não segura toque nem espera nada)
  let telaAntes = "carregando";
  Avisos.ao("tela", function(id) {
    const de = telaAntes; telaAntes = id; const c = el("cortina");
    if (!(id === "menu" && /^(resultado|caixa|pausa|modos|carregando)$/.test(de) || id === "jogo" && !/^(reforco|pausa|config|forma)$/.test(de))) return;
    if (!c.firstChild) for (let i = 0; i < 12; i++) { const b = document.createElement("i"); b.style.setProperty("--k", String(i)); c.appendChild(b); }
    c.className = ""; void c.offsetWidth; c.className = "abre"; clearTimeout(c._t); c._t = setTimeout(function() { c.className = ""; }, 620);
  });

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
    } else { acumulado = 0; if (Telas.atual === "menu" && !document.hidden) Jogo.passoVitrine(Math.min(0.04, dt)); }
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
      // quem chega pela 1ª vez cai direto na batalha da fase 1 (parada até o primeiro toque); quem já venceu alguma vê o menu. "?menu" força o menu (testes)
      Progresso.garantir();
      if (!Progresso.d.vitorias && Progresso.d.fase <= 1 && !/[?&]menu\b/.test(location.search)) Telas.ir("jogo", { fase: 1, direto: true });
      else Telas.ir("menu");
      if (Visor.girar) { pausar(); Telas.abrir("girar"); }
    });
  requestAnimationFrame(laco);
})();
