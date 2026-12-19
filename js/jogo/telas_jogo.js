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
    el("caixaSeguir").textContent = d.comprada ? t("voltar") : t("continuar");   // segue para o menu (o Jogar de lá já é a fase seguinte)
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
  // ---------- Base: 4 lugares (cada um com uma construção), pintura e cor das luzes ----------
  // sel = lugar marcado · ver = { pintura, luz } que o jogador está só experimentando (ainda não comprou)
  const VL = 104, VA = 132, VCHAO = 124;   // vitrine: largura de cada lugar, altura e onde fica o chão (em pixels do desenho)
  function textoObra(id) { return t("b_" + id) + " · " + t("e_" + id, OBRA[id].n); }
  function infoBase(texto) { el("baseInfo").textContent = texto || t("base_dica"); }
  function vitrineBase(b, sel, pint, corLuz) {
    const cv = el("baseTela"), g = cv.getContext("2d"), L = VL * b.lugares.length, larg = cv.getBoundingClientRect().width * (window.devicePixelRatio || 1), k = larg > L ? larg / L : 1;
    cv.width = Math.round(L * k); cv.height = Math.round(VA * k); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;   // tela na resolução do aparelho: o pixel do desenho não borra
    const ceu = g.createLinearGradient(0, 0, 0, VA); ceu.addColorStop(0, "#1b1440"); ceu.addColorStop(1, "#4a367e"); g.fillStyle = ceu; g.fillRect(0, 0, L, VA);
    g.fillStyle = "#2b2150"; g.fillRect(0, VCHAO - 2, L, VA); g.fillStyle = "#5a4a8c"; g.fillRect(0, VCHAO - 2, L, 1);
    b.lugares.forEach(function(id, i) {
      const f = ATLAS.q["nb_" + id + "_" + pint], x = i * VL + VL / 2;
      if (i === sel) { g.fillStyle = "rgba(255,204,51,.14)"; g.fillRect(i * VL, 0, VL, VA); }
      if (!f || !Cena.IMG.folhas[f[0]]) return;
      g.drawImage(Cena.IMG.folhas[f[0]], f[1], f[2], f[3], f[4], Math.round(x - f[5]), VCHAO - f[6], f[3], f[4]);
      g.globalCompositeOperation = "lighter";
      ((ATLAS.base || {})[id] || []).forEach(function(l) {   // as mesmas luzes da batalha (menos a mancha no chão da rua)
        if (l[1] > 0) return;
        const cor = l[3] === 1 ? "255,80,60" : l[3] === 2 ? "120,230,255" : l[3] === 3 ? "93,255,176" : corLuz, r = Math.min(l[2], 34), lx = x + l[0], ly = VCHAO + l[1], gr = g.createRadialGradient(lx, ly, 0, lx, ly, r);
        gr.addColorStop(0, "rgba(" + cor + "," + Math.min(0.9, l[4] + 0.2) + ")"); gr.addColorStop(1, "rgba(" + cor + ",0)"); g.fillStyle = gr; g.fillRect(lx - r, ly - r, r * 2, r * 2);
      });
      g.globalCompositeOperation = "source-over";
    });
  }
  function amostras(onde, lista, acao, tem, atual, moedas) {
    const g = el(onde); g.textContent = "";
    lista.forEach(function(o) {
      const bt = novo("button", "amostra " + acao + (o.id === atual ? " sel" : "") + (!tem[o.id] && moedas < o.preco ? " cara" : ""));
      bt.dataset.acao = acao; bt.dataset.id = o.id; bt.style.setProperty("--cor", acao === "luz" ? "rgb(" + o.cor + ")" : o.cor); bt.setAttribute("aria-label", t(acao === "luz" ? "luzes" : "pintura") + " " + o.id);
      if (!tem[o.id]) bt.appendChild(novo("span", "custo", fmt(o.preco)));
      g.appendChild(bt);
    });
  }
  function base(sel, ver) {
    const s = Progresso.d, b = s.base, pint = (ver && ver.pintura) || b.pintura, luzId = (ver && ver.luz) || b.luz, pi = Math.max(0, PINTURAS.map(function(o) { return o.id; }).indexOf(pint));
    const foco = document.activeElement, guarda = foco && foco.dataset && foco.dataset.acao && el("t-base").contains(foco) ? "[data-acao=\"" + foco.dataset.acao + "\"]" + (foco.dataset.id ? "[data-id=\"" + foco.dataset.id + "\"]" : foco.dataset.i ? "[data-i=\"" + foco.dataset.i + "\"]" : "") : "";
    el("baseMoedas").textContent = fmt(s.moedas);
    vitrineBase(b, sel, pi, (LUZES_BASE.filter(function(o) { return o.id === luzId; })[0] || LUZES_BASE[0]).cor);
    const lg = el("baseLugares"), go = el("baseObras"); lg.textContent = ""; go.textContent = "";
    b.lugares.forEach(function(id, i) { const bt = novo("button", "lugar" + (i === sel ? " sel" : "")); bt.dataset.acao = "lugar"; bt.dataset.i = i; bt.setAttribute("aria-label", t("b_" + id)); lg.appendChild(bt); });
    OBRAS.forEach(function(o) {
      const tem = !!b.obras[o.id], n = b.lugares.filter(function(x) { return x === o.id; }).length;
      const bt = novo("button", "carta grande obra" + (b.lugares[sel] === o.id ? " sel" : "") + (!tem && s.moedas < o.preco ? " cara" : ""));
      bt.dataset.acao = "obra"; bt.dataset.id = o.id; bt.setAttribute("aria-label", t("b_" + o.id)); bt.appendChild(Jogo.icone("nb_" + o.id + "_" + pi));
      bt.appendChild(novo("span", "custo" + (tem ? " tem" : ""), tem ? n + "/" + BASE_MAX_IGUAIS : fmt(o.preco)));
      go.appendChild(bt);
    });
    amostras("basePinturas", PINTURAS, "pintura", b.pinturas, pint, s.moedas); amostras("baseLuzes", LUZES_BASE, "luz", b.luzes, luzId, s.moedas);
    if (guarda) { const de = el("t-base").querySelector(guarda); if (de) de.focus({ preventScroll: true }); }   // refez os botões: devolve o foco de quem joga no teclado ou controle
  }
  // ---------- Humanos x Zumbis ----------
  function versus() {
    const rh = el("vsRetH"), rz = el("vsRetZ");
    if (!rh.firstChild) { rh.appendChild(Jogo.icone("n_fuzileiros_m0")); rz.appendChild(Jogo.icone("z_civil_a0")); }
    const bs = el("vsNiveis").children; for (let i = 0; i < bs.length; i++) bs[i].classList.toggle("marcado", +bs[i].dataset.n === Progresso.d.vsNivel);
  }
  // nov (opcional) = o que há de novo: acende o aviso no botão Cartas (carta ou cópia nova) e no Base (dá para comprar alguma coisa)
  function menu(nov) {
    const s = Progresso.d, bd = el("menuDeck"), bb = el("menuBase");
    if (bd && nov) bd.classList.toggle("aviso", !!nov.deck);
    if (bb) { const b = s.base, falta = function(lista, tem) { return lista.some(function(o) { return o.preco > 0 && o.preco <= s.moedas && !tem[o.id]; }); };
      bb.classList.toggle("aviso", !!b && (falta(OBRAS, b.obras || {}) || falta(PINTURAS, b.pinturas || {}) || falta(LUZES_BASE, b.luzes || {}))); }
    el("menuFase").textContent = t("fase_n", Math.min(s.fase, FASES.length)); el("menuMoedas").textContent = fmt(s.moedas);
    el("menuEstrelas").textContent = Progresso.totalEstrelas() + "/" + FASES.length * 3;
  }
  function infoDeck(texto) { el("deckInfo").textContent = texto || t("deck_dica"); }
  // ---------- Formações: 3 abas; grade de 4 fileiras (retaguarda à esquerda, vanguarda à direita, o inimigo fica à direita) x 2 faixas.
  // Só aparecem as tropas que andam e que a pessoa já tem. sel = tropa marcada (o próximo toque numa casa leva ela para lá).
  function infoForma(texto) { el("formaInfo").textContent = texto || t("forma_dica"); }
  function forma(sel) {
    const s = Progresso.d, f = Progresso.formaAtiva(), NF = MUNDO.forma.fileiras, abas = el("formaAbas"), g = el("formaGrade");
    abas.textContent = ""; g.textContent = ""; g.classList.toggle("escolhendo", !!sel);
    s.formas.forEach(function(x, i) { const b = novo("button", "btn aba" + (i === s.forma ? " marcado" : ""), t("forma_n", i + 1)); b.dataset.acao = "formaAba"; b.dataset.n = i; abas.appendChild(b); });
    for (let faixa = 0; faixa < 2; faixa++) for (let fil = NF - 1; fil >= 0; fil--) {
      const casa = novo("div", "formaCasa" + (fil === 0 ? " vanguarda" : "")); casa.dataset.acao = "formaCasa"; casa.dataset.f = fil; casa.dataset.x = faixa;
      CARTAS.forEach(function(c) {
        const p = f[c.id]; if (!p || p[0] !== fil || p[1] !== faixa || !Progresso.tem(c.id)) return;
        const b = novo("button", "formaPeca " + c.tipo + (sel === c.id ? " sel" : "")); b.dataset.acao = "formaPeca"; b.dataset.id = c.id; b.setAttribute("aria-label", t("c_" + c.id));
        b.appendChild(Jogo.iconeCarta(c.id)); casa.appendChild(b);
      });
      const aqui = novo("button", "formaAqui", "+"); aqui.dataset.acao = "formaCasa"; aqui.dataset.f = fil; aqui.dataset.x = faixa; aqui.setAttribute("aria-label", t("forma_frente") + " " + (NF - fil)); casa.appendChild(aqui);
      g.appendChild(casa);
    }
    infoForma(sel ? t("c_" + sel) + " · " + t("forma_onde") : null);
  }
  return { menu: menu, versus: versus, resultado: resultado, caixa: caixa, mapa: mapa, deck: deck, infoDeck: infoDeck, forma: forma, infoForma: infoForma, base: base, infoBase: infoBase, textoObra: textoObra, nomeDe: nomeDe };
})();
