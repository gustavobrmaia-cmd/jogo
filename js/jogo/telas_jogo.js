"use strict";

// =========================
// TELAS DO JOGO (fora da batalha): resultado, caixa de cartas, mapa das fases e deck.
// O fluxo (quem chama quem e os avisos ao Poki) fica no main.js; aqui é só montar e preencher cada tela.
// =========================
const TelasJogo = (function() {
  function novo(tag, classe, texto) { const e = document.createElement(tag); if (classe) e.className = classe; if (texto !== undefined) e.textContent = texto; return e; }
  function nomeDe(p) { return p.tipo === "suporte" ? t("s_" + p.id) : t("c_" + p.id); }

  // ---------- resultado ----------
  function resultado(d) {
    el("resVersus").classList.toggle("escondido", !d.versus);
    if (d.versus) {   // Humanos x Zumbis: sem estrelas, caixa nem vídeo; só quem venceu e o botão de jogar de novo
      el("resTitulo").textContent = d.ganhou === null ? t(d.humanos ? "vs_humanos_venceram" : "vs_horda_venceu") : t(d.ganhou ? "vitoria" : "derrota");
      el("resEstrelas").classList.add("escondido"); el("resMoedas").classList.add("escondido");
      el("resTexto").textContent = t(d.humanos ? "vs_humanos_venceram" : "vs_horda_venceu") + " · " + t("zumbis_derrubados", d.mortos);
      el("resVitoria").classList.add("escondido"); el("resDerrota").classList.add("escondido");
      Som.tocar(d.ganhou === false ? "derrota" : "vitoria");
      return;
    }
    el("resTitulo").textContent = t(d.vitoria ? "vitoria" : "derrota");
    const es = el("resEstrelas"); es.classList.toggle("escondido", !d.vitoria);
    for (let i = 0; i < 3; i++) es.children[i].className = i < d.estrelas ? "cheia" : "";
    el("resMoedas").classList.toggle("escondido", !d.vitoria); el("resMoedasN").textContent = "+" + fmt(d.moedas || 0);
    el("resTexto").textContent = d.vitoria ? t("zumbis_derrubados", d.mortos) : t("derrota_dica");
    el("resVitoria").classList.toggle("escondido", !d.vitoria); el("resDerrota").classList.toggle("escondido", !!d.vitoria);
    // sem anúncio disponível o botão premiado some (nada de mensagem nossa: regra do Poki)
    el("t-resultado").querySelector(".premiado").classList.toggle("escondido", !(d.podeReviver && Poki.premiadoDisponivel()));
    if (d.vitoria) for (let i = 0; i < d.estrelas; i++) setTimeout(function() { Som.tocar("estrela"); }, 250 + i * 220);
  }

  // ---------- caixa ----------
  function caixa(premios, d) {
    const lista = el("caixaPremios"); lista.textContent = "";
    (premios || []).forEach(function(p, i) {
      const c = novo("div", "premio" + (p.nova ? " nova" : ""));
      c.style.animationDelay = (i * 0.18) + "s";
      if (p.tipo === "moedas") { c.appendChild(novo("i", "ico-moeda grande")); c.appendChild(novo("b", "", "+" + p.valor)); }
      else {
        c.appendChild(p.tipo === "suporte" ? Jogo.icone(Jogo.quadroSuporte(p.id)) : Jogo.iconeCarta(p.id));
        c.appendChild(novo("b", "", nomeDe(p)));
        c.appendChild(novo("span", "etiqueta", p.nova ? t("carta_nova") : p.subiu ? t("nivel_n", p.nivel) : "+" + p.copias));
      }
      lista.appendChild(c);
    });
    const prox = d.proxima;
    el("caixaSeguir").textContent = d.comprada ? t("voltar") : prox ? t("proxima_fase") : t("menu");
    el("caixaMais").classList.toggle("escondido", !!d.comprada || !!d.jaGanhou || !Poki.premiadoDisponivel());
    Som.tocar("caixa");
  }

  // ---------- mapa ----------
  const ASTRO_X = { ceu: 50, ceu_o: 31, ceu_n: 74, ceu_t: 50, ceu_v: 36, ceu_x: 23, ceu_s: 50 };   // onde está o sol/lua em cada céu (% do fundo)
  function mapa() {
    const s = Progresso.d, g = el("mapaFases"); g.textContent = "";
    el("mapaMoedas").textContent = fmt(s.moedas); el("mapaEstrelas").textContent = Progresso.totalEstrelas() + "/" + FASES.length * 3;
    FASES.forEach(function(f, i) {
      const n = i + 1, b = novo("button", "fase" + (n > s.fase ? " trancada" : "") + (n === s.fase ? " atual" : "") + (f.chefe ? " chefe" : "")); b.dataset.acao = "fase"; b.dataset.n = n; b.disabled = n > s.fase;
      // cada fase mostra o céu do seu clima (noite, tempestade, lua vermelha...) com a cidade na frente
      const cl = Cena.CLIMAS[f.clima] || Cena.CLIMAS.tarde;
      b.style.backgroundImage = "linear-gradient(rgba(21,14,42,0) 35%, rgba(21,14,42,.8)), url(img/cena/meio.png), url(img/cena/" + cl.ceu + ".png)";
      b.style.backgroundPosition = "center, " + (n * 37 % 100) + "% 100%, " + (ASTRO_X[cl.ceu] || 50) + "% 86%";
      if (f.chefe) b.appendChild(novo("em", "ico-zumbi"));
      b.appendChild(novo("b", "", String(n)));
      const e = novo("span", "estrelinhas"); for (let k = 0; k < 3; k++) e.appendChild(novo("i", k < (s.estrelas[n] || 0) ? "cheia" : "")); b.appendChild(e);
      g.appendChild(b);
    });
    const bc = el("mapaComprar"); bc.textContent = ""; bc.appendChild(novo("span", "", t("comprar_caixa") + " ")); bc.appendChild(novo("i", "ico-moeda")); bc.appendChild(novo("span", "", String(Progresso.PRECO_CAIXA)));
    bc.classList.toggle("desligado", s.moedas < Progresso.PRECO_CAIXA);
  }

  // ---------- deck ----------
  function deck() {
    const s = Progresso.d, gc = el("deckCartas"), gs = el("deckSups"); gc.textContent = ""; gs.textContent = "";
    el("deckConta").textContent = s.deck.length + "/" + Progresso.DECK_MAX; el("supConta").textContent = s.supDeck.length + "/" + Progresso.SUP_MAX;
    CARTAS.forEach(function(c) {
      const tem = Progresso.tem(c.id), b = novo("button", "carta grande " + c.tipo + (tem ? "" : " trancada") + (s.deck.indexOf(c.id) >= 0 ? " sel" : ""));
      b.dataset.acao = "carta"; b.dataset.id = c.id;
      b.appendChild(Jogo.iconeCarta(c.id));
      b.appendChild(novo("span", "custo", String(c.custo)));
      if (tem) {
        const nv = Progresso.nivel(c.id), falta = Progresso.faltam(c.id), precisa = nv < Progresso.NIVEL_MAX ? copiasParaNivel(nv + 1) : 0;
        b.appendChild(novo("span", "nivel", String(nv)));
        const barra = novo("span", "copias"), dentro = novo("i"); dentro.style.width = (precisa ? Math.round((precisa - falta) / precisa * 100) : 100) + "%"; barra.appendChild(dentro); b.appendChild(barra);
      }
      gc.appendChild(b);
    });
    SUPORTES.forEach(function(x) {
      const tem = s.sups.indexOf(x.id) >= 0, b = novo("button", "carta grande sup2" + (tem ? "" : " trancada") + (s.supDeck.indexOf(x.id) >= 0 ? " sel" : ""));
      b.dataset.acao = "suporte"; b.dataset.id = x.id; b.appendChild(Jogo.icone(Jogo.quadroSuporte(x.id))); gs.appendChild(b);
    });
  }
  // ---------- Humanos x Zumbis ----------
  function versus() {
    const rh = el("vsRetH"), rz = el("vsRetZ");
    if (!rh.firstChild) { rh.appendChild(Jogo.icone(ATLAS.q.n_fuzileiros_m0 ? "n_fuzileiros_m0" : "s_fuzileiros_m")); rz.appendChild(Jogo.icone("z_civil_a0")); }
    const bs = el("vsNiveis").children; for (let i = 0; i < bs.length; i++) bs[i].classList.toggle("marcado", +bs[i].dataset.n === Progresso.d.vsNivel);
  }
  function menu() {
    const s = Progresso.d;
    el("menuFase").textContent = t("fase_n", Math.min(s.fase, FASES.length)); el("menuMoedas").textContent = fmt(s.moedas);
    el("menuEstrelas").textContent = Progresso.totalEstrelas() + "/" + FASES.length * 3;
  }
  function infoDeck(texto) { el("deckInfo").textContent = texto || t("deck_dica"); }
  return { menu: menu, versus: versus, resultado: resultado, caixa: caixa, mapa: mapa, deck: deck, infoDeck: infoDeck, nomeDe: nomeDe };
})();
