"use strict";

// =========================
// TELAS DO JOGO (fora da batalha): resultado, caixa de cartas, mapa das fases e deck.
// O fluxo (quem chama quem e os avisos ao Poki) fica no main.js; aqui é só montar e preencher cada tela.
// =========================
const TelasJogo = (function() {
  function novo(tag, classe, texto) { const e = document.createElement(tag); if (classe) e.className = classe; if (texto !== undefined) e.textContent = texto; return e; }
  function nomeDe(p) { return p.tipo === "suporte" ? t("s_" + p.id) : t("c_" + p.id); }

  // ---------- resultado ----------
  // número que sobe contando (com o tique das moedas); quem pediu menos movimento vê o valor final direto
  const semMovimento = function() { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); };
  function contar(e, ate, espera, antes) {
    const txt = function(v) { e.textContent = (antes || "") + fmt(Math.round(v)); };
    if (semMovimento() || !(ate > 0)) { txt(ate || 0); return; }
    const t0 = performance.now() + espera, dur = Math.min(900, 300 + ate * 1.2); let som = 0; txt(0); const vez = e._vez = (e._vez || 0) + 1;
    (function passo() {
      if (e._vez !== vez) return; const k = limitar((performance.now() - t0) / dur, 0, 1); txt(ate * (1 - Math.pow(1 - k, 3)));
      if (k > 0 && performance.now() - som > 60) { som = performance.now(); Som.tocar("conta"); }
      if (k < 1) requestAnimationFrame(passo); else { txt(ate); Som.tocar("moeda"); }
    })();
  }
  function numeros(d) {   // o que a batalha rendeu: zumbis, maior sequência e reforços
    const g = el("resNumeros"); g.textContent = "";
    [["enxame", d.mortos], ["r_critico", d.combo], ["r_tempestade", d.reforcos]].forEach(function(x) { if (!x[1]) return; const c = novo("span", "resN"); c.appendChild(Pix.icone(x[0])); c.appendChild(novo("b", "", (x[0] === "r_critico" ? "x" : "") + x[1])); g.appendChild(c); });
  }
  function missoesFeitas(l) {
    const g = el("resMissoes"); g.textContent = "";
    (l || []).forEach(function(m, i) { const c = novo("div", "resMissao"); c.style.animationDelay = (0.9 + i * 0.25) + "s"; c.appendChild(Pix.icone("certo")); c.appendChild(novo("span", "", t("missao_ok") + " " + t("m_" + m.id, m.alvo))); g.appendChild(c); setTimeout(function() { if (Telas.atual === "resultado") Som.tocar("combo"); }, 900 + i * 250); });
  }
  function resultado(d) {
    el("resVersus").classList.toggle("escondido", !d.versus); el("resNumeros").classList.toggle("escondido", !!d.versus); el("resMissoes").textContent = "";
    el("resRecorde").classList.toggle("escondido", !d.novoRecorde); el("resOndas").classList.toggle("escondido", !d.sobrev);
    el("resRaios").classList.toggle("escondido", !(d.vitoria || d.novoRecorde || d.ganhou));
    el("resCaixa").className = "caixa " + (d.vitoria || d.novoRecorde || d.ganhou ? "ganhou" : "perdeu");
    if (d.versus) {   // Humanos x Zumbis: sem estrelas, caixa nem vídeo; só quem venceu e o botão de jogar de novo
      el("resTitulo").textContent = d.ganhou === null ? t(d.humanos ? "vs_humanos_venceram" : "vs_horda_venceu") : t(d.ganhou ? "vitoria" : "derrota");
      el("resEstrelas").classList.add("escondido"); el("resMoedas").classList.add("escondido");
      el("resTexto").textContent = t(d.humanos ? "vs_humanos_venceram" : "vs_horda_venceu") + " · " + t("zumbis_derrubados", d.mortos);
      el("resVitoria").classList.add("escondido"); el("resDerrota").classList.add("escondido");
      Som.tocar(d.ganhou === false ? "derrota" : "vitoria");
      return;
    }
    el("resTitulo").textContent = d.sobrev ? t("sobrev") : t(d.vitoria ? "vitoria" : "derrota");
    const es = el("resEstrelas"); es.classList.toggle("escondido", !d.vitoria);
    for (let i = 0; i < 3; i++) es.children[i].className = i < d.estrelas ? "cheia" : "";
    const paga = d.vitoria || d.sobrev; el("resMoedas").classList.toggle("escondido", !paga); if (paga) contar(el("resMoedasN"), d.moedas || 0, d.vitoria ? 750 : 350, "+");
    numeros(d); missoesFeitas(d.missoes);
    if (d.sobrev) contar(el("resOndas"), d.ondas || 0, 150, t("ondas_vencidas", "").trim() + " ");
    el("resTexto").textContent = d.sobrev ? t("recorde_n", Progresso.d.recorde) : d.vitoria ? t("zumbis_derrubados", d.mortos) : t(FASES[d.fase - 1] && !Batalha.B.ordens ? "guia_atacar" : "derrota_dica");
    el("resTexto").classList.toggle("escondido", !!d.vitoria);
    el("resVitoria").classList.toggle("escondido", !d.vitoria); el("resDerrota").classList.toggle("escondido", !!d.vitoria);
    // sem anúncio disponível o botão premiado some (nada de mensagem nossa: regra do Poki)
    el("t-resultado").querySelector(".premiado").classList.toggle("escondido", !(d.podeReviver && Poki.premiadoDisponivel()));
    if (d.vitoria) for (let i = 0; i < d.estrelas; i++) setTimeout(function() { if (Telas.atual === "resultado") { Som.tocar("bate"); vibrar(12); } }, 280 + i * 220);
    if (d.novoRecorde) setTimeout(function() { Som.tocar("raro"); }, 500);
  }

  // ---------- caixa ----------
  // o caixote cai, treme e abre num clarão; os prêmios saem virando, um de cada vez (carta nova por último ganha brilho e som próprios)
  function caixa(premios, d) {
    const lista = el("caixaPremios"), cx = el("caixote"), rs = el("caixaRaios"), rapido = semMovimento(), abre = rapido ? 0 : 780; lista.textContent = "";
    cx.className = "caixote"; rs.className = "raios"; void cx.offsetWidth; cx.classList.add("abrindo"); rs.classList.add("abrindo");
    (premios || []).slice().sort(function(a, b) { return (a.nova ? 1 : 0) - (b.nova ? 1 : 0); }).forEach(function(p, i) {
      const c = novo("div", "premio" + (p.nova ? " nova" : p.subiu ? " subiu" : ""));
      c.style.animationDelay = (abre / 1000 + i * 0.26) + "s";
      if (p.tipo === "moedas") { c.appendChild(novo("i", "ico-moeda grande")); c.appendChild(novo("b", "", "+" + p.valor)); }
      else {
        c.appendChild(p.tipo === "suporte" ? Jogo.icone(Jogo.quadroSuporte(p.id)) : Jogo.iconeCarta(p.id));
        c.appendChild(novo("b", "", nomeDe(p)));
        c.appendChild(novo("span", "etiqueta", p.nova ? t("carta_nova") : p.subiu ? t("nivel_n", p.nivel) : "+" + p.copias));
      }
      lista.appendChild(c);
      setTimeout(function() { if (Telas.atual === "caixa") Som.tocar(p.nova ? "raro" : p.subiu ? "nivel" : p.tipo === "moedas" ? "moeda" : "vira"); }, abre + i * 260);
    });
    el("caixaSeguir").textContent = d.comprada ? t("voltar") : t("continuar");   // segue para o menu (o Jogar de lá já é a fase seguinte)
    el("caixaMais").classList.toggle("escondido", !!d.comprada || !!d.jaGanhou || !Poki.premiadoDisponivel());
    if (!rapido) { setTimeout(function() { if (Telas.atual === "caixa") Som.tocar("treme"); }, 300); setTimeout(function() { if (Telas.atual === "caixa") { Som.tocar("abre"); vibrar(30); } }, abre - 40); }
    Som.tocar("caixa");
  }

  // ---------- reforço de campo: 3 cartas (ícone, texto e quantas já tem) ----------
  function icoReforco(id) { return id === "tropa" ? Jogo.icone("n_fuzileiros_m0", true) : Pix.icone("r_" + id); }
  function tidos(onde) {   // os reforços que já valem nesta batalha
    const g = el(onde), R = Batalha.B && Batalha.B.reforcos; g.textContent = "";
    Object.keys(R || {}).forEach(function(id) { const e = novo("span", "refTido g-" + REFORCO[id].g); e.appendChild(icoReforco(id)); if (R[id] > 1) e.appendChild(novo("b", "", "x" + R[id])); g.appendChild(e); });
  }
  function reforco(opcoes) {
    const g = el("refOpcoes"), B = Batalha.B; g.textContent = ""; g.className = "refOpcoes";
    (opcoes || []).forEach(function(id, i) {
      const r = REFORCO[id], n = B.reforcos[id] || 0, b = novo("button", "refCarta g-" + r.g); b.dataset.acao = "pegar"; b.dataset.id = id; b.style.animationDelay = (i * 0.07) + "s"; if (i === 1) b.setAttribute("data-foco", "");
      const ic = novo("span", "refIco"); ic.appendChild(icoReforco(id)); b.appendChild(ic);
      if (!Visor.toque) b.appendChild(novo("i", "tecla", String(i + 1)));
      const tx = novo("span", "refTxt"); if (r.raro) tx.appendChild(novo("em", "", t("raro"))); tx.appendChild(novo("b", "", t("r_" + id, r.v))); 
      if (r.max > 1 && r.max < 9) { const pp = novo("span", "refPips"); for (let k = 0; k < r.max; k++) pp.appendChild(novo("i", k < n ? "cheio" : k === n ? "novo" : "")); tx.appendChild(pp); }
      b.appendChild(tx); g.appendChild(b);
    });
    tidos("refTidos"); Som.tocar((opcoes || []).some(function(id) { return REFORCO[id].raro; }) ? "raro" : "vira");
  }
  function pausa() { tidos("pausaRefs"); }

  // ---------- modos e missões ----------
  function modos() {
    const rs = el("modoRetS"), rv = el("modoRetV"), livre = Progresso.sobrevLiberada();
    if (!rs.firstChild) { rs.appendChild(Pix.icone("sobrev")); rv.appendChild(Jogo.icone("z_civil_a0")); }
    el("modoSobrev").classList.toggle("trancado", !livre);
    el("modoRecorde").textContent = livre ? (Progresso.d.recorde ? t("recorde_n", Progresso.d.recorde) : t("carta_nova")) : t("sobrev_trancada", SOBREV.libera);
  }
  function missoes(pagou, valor) {
    const g = el("missoesLista"); g.textContent = ""; el("missoesMoedas").textContent = fmt(Progresso.d.moedas);
    Progresso.d.missoes.forEach(function(x, i) {
      const m = Progresso.verMissao(i), c = novo("div", "missao" + (m.ok ? " ok" : "") + (pagou === i ? " entra" : ""));
      const ic = novo("span", "missaoIco"); ic.appendChild(Pix.icone(m.ico)); c.appendChild(ic);
      const meio = novo("div", "missaoMeio"); meio.appendChild(novo("b", "", t("m_" + m.id, m.alvo)));
      const bar = novo("span", "missaoBarra"), i1 = novo("i"); i1.style.width = Math.round(m.n / m.alvo * 100) + "%"; bar.appendChild(i1); bar.appendChild(novo("em", "", fmt(m.n) + "/" + fmt(m.alvo))); meio.appendChild(bar); c.appendChild(meio);
      const pr = novo("button", "btn missaoPr" + (m.ok ? " chama" : "")); pr.dataset.acao = "receber"; pr.dataset.i = i; pr.disabled = !m.ok;
      pr.appendChild(novo("i", "ico-moeda")); pr.appendChild(novo("span", "", "+" + m.premio)); if (m.ok) pr.setAttribute("aria-label", t("receber")); c.appendChild(pr);
      g.appendChild(c);
    });
    if (valor) { const f = novo("div", "voaMoeda", "+" + valor); g.appendChild(f); setTimeout(function() { f.remove(); }, 1000); }
  }

  // ---------- peças comuns da v14: selos de ameaça, o que o deck responde, nome da fase ----------
  // preenche um <div class="ams"> com os selos. opt.nomes = com o nome ao lado; opt.cobre = { ameaça: true } do deck (as outras ficam apagadas)
  function ams(onde, lista, opt) {
    onde.textContent = "";
    (lista || []).forEach(function(id) {
      const fora = !!(opt && opt.cobre && !opt.cobre[id]), selo = Pix.ameaca(id, fora && !(opt && opt.nomes));
      if (opt && opt.nomes) { const w = novo("span", "amNome" + (fora ? " falta" : "")); w.appendChild(selo); w.appendChild(novo("b", "", t("am_" + id))); onde.appendChild(w); }
      else onde.appendChild(selo);
    });
  }
  function cobertura(deck, sups) {
    const c = {};
    deck.forEach(function(id) { (CARTA[id].forte || []).forEach(function(a) { c[a] = true; }); });
    sups.forEach(function(id) { (SUPORTE[id].forte || []).forEach(function(a) { c[a] = true; }); });
    return c;
  }
  function nomeFase(n) { const f = FASES[n - 1]; return t("fase_n", n) + (f && f.cenario ? " · " + t("cen_" + f.cenario) : ""); }
  function fundoFase(e, f) {   // o céu do clima da fase com a cidade do cenário dela na frente
    const cl = Cena.CLIMAS[f.clima] || Cena.CLIMAS.tarde;
    e.style.backgroundImage = "url(img/cena/" + (f.cenario ? f.cenario + "/" : "") + "meio.png), url(img/cena/" + cl.ceu + ".png)";
    e.style.backgroundPosition = "50% 100%, " + (ASTRO_X[cl.ceu] || 50) + "% 80%";
  }
  const ICO_REGRA = { veloz: "rapido", dobro: "enxame", explode: "explosivo", muros: "x_muros", regenera: "r_cura", chefes: "chefe", cavadores: "cavador", morteiro: "x_morteiro", levanta: "x_levanta", final: "trofeu" };
  function icoRegra(r) { return ICO_REGRA[r] || "chefe"; }
  function estrelinhas(n) { const e = novo("span", "estrelinhas"); for (let k = 0; k < 3; k++) e.appendChild(novo("i", k < n ? "cheia" : "")); return e; }

  // ---------- mapa: a TRILHA das fases ----------
  // Cada fase é um trecho com o cenário dela; o botão da fase fica em zigue-zague e uma linha liga todos (dourada até onde a pessoa chegou).
  // Em pé a trilha sobe (fase 1 embaixo); deitado ela vai para a direita. Tocar numa fase aberta abre a FICHA dela.
  const ASTRO_X = { ceu: 50, ceu_o: 31, ceu_n: 74, ceu_t: 50, ceu_v: 36, ceu_x: 23, ceu_s: 50 };   // onde está o sol/lua em cada céu (% do fundo)
  const ZZ = [30, 62, 74, 44];   // zigue-zague: posição do botão dentro do trecho (%)
  function mapa() {
    const s = Progresso.d, g = el("mapaFases"); g.textContent = "";
    el("mapaMoedas").textContent = fmt(s.moedas); el("mapaEstrelas").textContent = Progresso.totalEstrelas() + "/" + FASES.length * 3;
    FASES.forEach(function(f, i) {
      const n = i + 1, est = n > s.fase ? "trancada" : n === s.fase && !s.estrelas[n] ? "atual" : "feita", tr = novo("div", "trecho " + est + (f.regra ? " zona2" : "") + (n === ZONA2 + 1 ? " abre" : ""));
      fundoFase(tr, f); tr.style.setProperty("--zz", String(ZZ[i % ZZ.length]));
      const b = novo("button", "no " + est + (f.chefe ? " chefe" : "")); b.dataset.acao = "fase"; b.dataset.n = n; b.disabled = n > s.fase;
      if (n > s.fase) b.appendChild(Pix.icone("cadeado")); else b.appendChild(novo("b", "", String(n)));
      b.appendChild(estrelinhas(s.estrelas[n] || 0));
      if (f.chefe) b.appendChild(novo("em", "ico-zumbi"));
      if (n === Math.min(s.fase, FASES.length)) b.setAttribute("data-foco", "");   // o teclado/controle já começa na fase da vez
      if (f.regra) { const rg = novo("span", "noRegra"); rg.appendChild(Pix.icone(icoRegra(f.regra))); b.appendChild(rg); }
      if (n === s.fase) { const q = novo("span", "aqui"); q.appendChild(Jogo.icone("n_fuzileiros_m0", true)); b.appendChild(q); }
      tr.appendChild(b); tr.appendChild(novo("span", "placa", t("cen_" + f.cenario)));
      if (n === ZONA2 + 1) tr.appendChild(novo("span", "zonaNome", t("zona2")));
      g.appendChild(tr);
    });
    const bc = el("mapaComprar"); bc.textContent = ""; bc.appendChild(novo("span", "", t("comprar_caixa") + " ")); bc.appendChild(novo("i", "ico-moeda")); bc.appendChild(novo("span", "", String(Progresso.PRECO_CAIXA)));
    bc.classList.toggle("desligado", s.moedas < Progresso.PRECO_CAIXA);
    linhaTrilha(true);
  }
  // a linha que liga as fases (refeita quando a tela muda de tamanho); centra = leva a rolagem até a fase da vez
  function linhaTrilha(centra) {
    const rola = el("trilhaRola"), g = el("mapaFases"); if (!g || !g.children.length || !rola.offsetParent) return;
    let sv = el("trilhaLinha");
    if (!sv) { sv = document.createElementNS("http://www.w3.org/2000/svg", "svg"); sv.id = "trilhaLinha"; rola.appendChild(sv); }
    const r0 = g.getBoundingClientRect(), pts = [], feita = Math.min(Progresso.d.fase, FASES.length);
    Array.prototype.forEach.call(g.querySelectorAll(".no"), function(b) { const r = b.getBoundingClientRect(); pts.push(Math.round(r.left + r.width / 2 - r0.left) + "," + Math.round(r.top + r.height / 2 - r0.top)); });
    sv.setAttribute("width", g.scrollWidth); sv.setAttribute("height", g.scrollHeight);
    sv.style.left = g.offsetLeft + "px"; sv.style.top = g.offsetTop + "px";
    sv.innerHTML = '<polyline class="tudo" points="' + pts.join(" ") + '"/><polyline class="feito" points="' + pts.slice(0, feita).join(" ") + '"/>';
    if (centra) { const at = g.querySelector(".no.atual") || g.querySelector(".no.feita:last-of-type"); if (at) { const r = at.getBoundingClientRect(), rr = rola.getBoundingClientRect(); rola.scrollLeft += r.left + r.width / 2 - (rr.left + rr.width / 2); rola.scrollTop += r.top + r.height / 2 - (rr.top + rr.height / 2); } }
  }

  // ---------- ficha da fase: o que vem (ameaças e zumbis), se o deck responde e o prêmio ----------
  function ficha(n) {
    const s = Progresso.d, f = FASES[n - 1], am = ameacasDaFase(f), cob = cobertura(s.deck, s.supDeck);
    el("fichaTitulo").textContent = nomeFase(n); fundoFase(el("fichaFaixa"), f);
    const es = el("fichaEstrelas").children; for (let k = 0; k < 3; k++) es[k].className = k < (s.estrelas[n] || 0) ? "cheia" : "";
    const fr = el("fichaRegra"); fr.textContent = ""; fr.classList.toggle("escondido", !f.regra);   // Zona Vermelha: a regra especial da fase
    if (f.regra) { fr.appendChild(Pix.icone(icoRegra(f.regra))); const q = novo("span"); q.appendChild(novo("small", "", t("regra"))); q.appendChild(novo("b", "", t("regra_" + f.regra))); fr.appendChild(q); }
    ams(el("fichaAm"), am, { nomes: true, cobre: cob });
    // quem vem: os zumbis da fase (chefe primeiro, depois os que mais pesam), cada um com o selo da ameaça que ele é
    const peso = {}; f.ondas.forEach(function(o) { o.grupos.forEach(function(g) { const z = ZUMBI[g[0]]; if (z) peso[g[0]] = (peso[g[0]] || 0) + g[1] * z.vida * (z.comp === "chefe" ? 100 : 1); }); });
    const fz = el("fichaZumbis"); fz.textContent = "";
    Object.keys(peso).sort(function(x, y) { return peso[y] - peso[x]; }).slice(0, 7).forEach(function(id) {
      const r = novo("span", "retrato" + (ZUMBI[id].comp === "chefe" ? " chefe" : "")); r.appendChild(Jogo.icone(id + "_a0", true)); r.appendChild(Pix.ameaca(ZUMBI[id].ameaca)); fz.appendChild(r);
    });
    // a ninhada: o zumbi que o ninho desta fase solta quando apanha
    const fn = el("fichaNinhada"), idN = typeof ninhadaDaFase === "function" ? ninhadaDaFase(f) : null; fn.textContent = ""; fn.classList.toggle("escondido", !idN || !ZUMBI[idN]);
    if (idN && ZUMBI[idN]) { fn.appendChild(novo("span", "", t("ficha_ninhada"))); const r = novo("span", "retrato pequeno"); r.appendChild(Jogo.icone(idN + "_a0", true)); if (ZUMBI[idN].ameaca) r.appendChild(Pix.ameaca(ZUMBI[idN].ameaca)); fn.appendChild(r); }
    // seu deck: marca as cartas que respondem a alguma ameaça desta fase
    const fd = el("fichaDeck"); fd.textContent = "";
    s.deck.forEach(function(id) {
      const boa = (CARTA[id].forte || []).some(function(x) { return am.indexOf(x) >= 0; }), m = novo("span", "mini " + CARTA[id].tipo + (boa ? " boa" : ""));
      m.appendChild(Jogo.iconeCarta(id)); if (boa) m.appendChild(Pix.icone("certo")); fd.appendChild(m);
    });
    s.supDeck.forEach(function(id) {   // os suportes também contam na resposta às ameaças
      const boa = (SUPORTE[id].forte || []).some(function(x) { return am.indexOf(x) >= 0; }), m = novo("span", "mini suporte" + (boa ? " boa" : ""));
      m.appendChild(Jogo.icone(Jogo.quadroSuporte(id))); if (boa) m.appendChild(Pix.icone("certo")); fd.appendChild(m);
    });
    el("fichaCobre").textContent = t("deck_cobre", am.filter(function(x) { return cob[x]; }).length, am.length);
    // prêmio: moedas e, na 1ª vitória, a carta garantida da fase
    const fp = el("fichaPremio"); fp.textContent = "";
    const cm = novo("span", "chip"); cm.appendChild(novo("i", "ico-moeda")); cm.appendChild(novo("b", "", "+" + f.moedas)); fp.appendChild(cm);
    const pr = PREMIO_FASE[n];
    if (pr && !(s.premios || {})[n]) {
      const sup = /^s:/.test(pr), id = pr.replace(/^s:/, ""), c = novo("span", "chip premioCarta");
      c.appendChild(sup ? Jogo.icone(Jogo.quadroSuporte(id)) : Jogo.iconeCarta(id)); c.appendChild(novo("b", "", t((sup ? "s_" : "c_") + id))); fp.appendChild(c);
    }
  }

  // ---------- cartas: o DECK DE BATALHA em cima (8 cartas + 3 suportes) e a COLEÇÃO embaixo ----------
  // Tocar numa carta abre a ficha dela (Usar / Tirar). Com o deck cheio, "Usar" volta para cá em modo de TROCA: o próximo toque
  // numa carta do deck põe a nova no lugar dela. troca = { id, tipo } da carta esperando lugar.
  function botaoCarta(id, opt) {
    const c = CARTA[id], tem = Progresso.tem(id), b = novo("button", "carta grande " + c.tipo + (tem ? "" : " trancada") + (opt && opt.classe ? " " + opt.classe : ""));
    b.dataset.acao = "carta"; b.dataset.id = id;
    b.appendChild(Jogo.iconeCarta(id));
    b.appendChild(novo("span", "custo", String(c.custo)));
    if (tem) {
      const nv = Progresso.nivel(id), falta = Progresso.faltam(id), precisa = nv < Progresso.NIVEL_MAX ? copiasParaNivel(nv + 1) : 0;
      b.appendChild(novo("span", "nivel", String(nv)));
      const barra = novo("span", "copias"), dentro = novo("i"); dentro.style.width = (precisa ? Math.round((precisa - falta) / precisa * 100) : 100) + "%"; barra.appendChild(dentro); b.appendChild(barra);
    } else b.appendChild(Pix.icone("cadeado"));
    return b;
  }
  function botaoSuporte(id, opt) {
    const tem = Progresso.d.sups.indexOf(id) >= 0, b = novo("button", "carta grande sup2" + (tem ? "" : " trancada") + (opt && opt.classe ? " " + opt.classe : ""));
    b.dataset.acao = "suporte"; b.dataset.id = id; b.appendChild(Jogo.icone(Jogo.quadroSuporte(id)));
    if (!tem) b.appendChild(Pix.icone("cadeado"));
    return b;
  }
  function deck(troca) {
    const s = Progresso.d, sl = el("deckSlots"), ss = el("deckSupSlots"), gc = el("deckCartas"), gs = el("deckSups");
    sl.textContent = ""; ss.textContent = ""; gc.textContent = ""; gs.textContent = "";
    const tc = troca && troca.tipo === "carta", ts = troca && troca.tipo === "suporte";
    for (let i = 0; i < Progresso.DECK_MAX; i++) sl.appendChild(s.deck[i] ? botaoCarta(s.deck[i], { classe: "sel" + (tc ? " troca" : "") }) : novo("div", "vago"));
    for (let i = 0; i < Progresso.SUP_MAX; i++) ss.appendChild(s.supDeck[i] ? botaoSuporte(s.supDeck[i], { classe: "sel" + (ts ? " troca" : "") }) : novo("div", "vago"));
    el("deckConta").textContent = s.deck.length + "/" + Progresso.DECK_MAX; el("supConta").textContent = s.supDeck.length + "/" + Progresso.SUP_MAX;
    el("deckMedio").textContent = t("custo_medio") + " " + Math.round(s.deck.reduce(function(x, id) { return x + CARTA[id].custo; }, 0) / Math.max(1, s.deck.length));
    ams(el("deckCobre"), AMEACAS, { cobre: cobertura(s.deck, s.supDeck) });
    // coleção: o que não está no deck; primeiro o que a pessoa tem, depois o que ainda vem das caixas
    const fora = CARTAS.filter(function(c) { return s.deck.indexOf(c.id) < 0; });
    fora.filter(function(c) { return Progresso.tem(c.id); }).concat(fora.filter(function(c) { return !Progresso.tem(c.id); })).forEach(function(c) { gc.appendChild(botaoCarta(c.id, { classe: tc && troca.id === c.id ? "espera" : "" })); });
    const sf = SUPORTES.filter(function(x) { return s.supDeck.indexOf(x.id) < 0; });
    sf.filter(function(x) { return s.sups.indexOf(x.id) >= 0; }).concat(sf.filter(function(x) { return s.sups.indexOf(x.id) < 0; })).forEach(function(x) { gs.appendChild(botaoSuporte(x.id, { classe: ts && troca.id === x.id ? "espera" : "" })); });
    el("t-deck").classList.toggle("trocando", !!troca);
  }
  // ---------- ficha da carta (ou do suporte): números, contra quem é forte e o botão Usar / Tirar ----------
  function carta(id, tipo, subiu) {
    const s = Progresso.d, sup = tipo === "suporte", d = sup ? SUPORTE[id] : CARTA[id], tem = sup ? s.sups.indexOf(id) >= 0 : Progresso.tem(id), noDeck = (sup ? s.supDeck : s.deck).indexOf(id) >= 0;
    const ic = el("cartaIco"); ic.textContent = ""; ic.className = "cartaIco carta grande " + (sup ? "sup2" : d.tipo) + (tem ? "" : " trancada");
    ic.appendChild(sup ? Jogo.icone(Jogo.quadroSuporte(id)) : Jogo.iconeCarta(id));
    el("cartaNome").textContent = t((sup ? "s_" : "c_") + id);
    const nv = sup ? 1 : Progresso.nivel(id), fator = sup ? 1 : fatorNivel(nv);
    el("cartaNivel").textContent = !tem ? t("carta_trancada") : sup ? t("suportes") : t("nivel_n", nv);
    const barra = el("cartaBarra"); barra.classList.toggle("escondido", sup || !tem);
    if (!sup && tem) { const falta = Progresso.faltam(id), precisa = nv < Progresso.NIVEL_MAX ? copiasParaNivel(nv + 1) : 0; el("cartaCopias").style.width = (precisa ? Math.round((precisa - falta) / precisa * 100) : 100) + "%"; }
    const st = el("cartaStats"); st.textContent = "";
    const linha = function(chave, valor) { const e = novo("div", "stat"); e.appendChild(novo("span", "", t(chave))); e.appendChild(novo("b", "", String(valor))); st.appendChild(e); };
    if (sup) { if (d.dano) linha("st_dano", d.dano); linha("st_recarga", d.recarga + " s"); }
    else {
      linha("st_custo", d.custo);
      if (d.vida > 1) linha("st_vida", Math.round(d.vida * Math.max(1, d.membros) * fator));
      if (d.arma && d.arma.dano) linha("st_dano", Math.round(d.arma.dano * fator));
      if (d.arma && d.arma.alcance) linha("st_alcance", d.arma.alcance);
    }
    el("cartaForteCx").classList.toggle("escondido", !(d.forte && d.forte.length)); ams(el("cartaForte"), d.forte, { nomes: true });
    const ct = typeof MUNDO !== "undefined" && MUNDO.contra, ex = el("cartaExplica"); ex.textContent = "";   // os números saem do motor (MUNDO.contra), nunca escritos no texto
    if (ct && ct.forte > 1) ex.textContent = t("forte_explica", Math.round((ct.forte - 1) * 100)) + (ct.fraco < 1 ? " " + t("fraco_explica", Math.round((1 - ct.fraco) * 100)) : "");
    const bu = el("cartaUsar"); bu.textContent = t(noDeck ? "tirar" : "usar"); bu.classList.toggle("escondido", !tem);
    bu.classList.toggle("perigo", noDeck);
    const bm = el("cartaMelhorar"), cm = sup || !tem ? 0 : Progresso.custoMelhorar(id); bm.textContent = ""; bm.classList.toggle("escondido", !cm); bm.classList.toggle("desligado", s.moedas < cm);
    if (cm) { bm.appendChild(novo("span", "", t("nivel_n", nv + 1))); const q = novo("span", "precoM"); q.appendChild(novo("i", "ico-moeda")); q.appendChild(novo("b", "", fmt(cm))); bm.appendChild(q); }
    if (subiu) { const cx = el("cartaIco"); cx.classList.remove("subiu"); void cx.offsetWidth; cx.classList.add("subiu"); }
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
    const s = Progresso.d, bd = el("menuDeck"), bb = el("menuBase"), n = Math.min(s.fase, FASES.length), f = FASES[n - 1];
    if (bd && nov) bd.classList.toggle("aviso", !!nov.deck);
    if (bb) { const b = s.base, falta = function(lista, tem) { return lista.some(function(o) { return o.preco > 0 && o.preco <= s.moedas && !tem[o.id]; }); };
      bb.classList.toggle("aviso", !!b && (falta(OBRAS, b.obras || {}) || falta(PINTURAS, b.pinturas || {}) || falta(LUZES_BASE, b.luzes || {}))); }
    el("menuFase").textContent = nomeFase(n); el("menuMoedas").textContent = fmt(s.moedas);
    el("menuEstrelas").textContent = Progresso.totalEstrelas() + "/" + FASES.length * 3;
    ams(el("menuAm"), ameacasDaFase(f));
    // o botão Jogar mostra o lugar da fase da vez; embaixo, a trilha em miniatura (feitas, a da vez piscando, chefes com moldura)
    fundoFase(el("menuCena"), f); el("menuNum").textContent = String(n);
    if (el("menuMissoes")) el("menuMissoes").classList.toggle("aviso", Progresso.missoesProntas() > 0);
    if (el("menuModos")) el("menuModos").classList.toggle("aviso", Progresso.sobrevLiberada() && !s.recorde);
    const pp = el("menuPips"), z2 = n > ZONA2; pp.textContent = ""; pp.classList.toggle("zona2", z2);   // só as 10 fases da zona em que a pessoa está
    FASES.forEach(function(x, i) { if ((i >= ZONA2) !== z2) return; pp.appendChild(novo("i", (i + 1 < s.fase || s.estrelas[i + 1] ? "feita" : i + 1 === s.fase ? "atual" : "") + (x.chefe ? " chefe" : ""))); });
    // logo letra por letra (cada letra cai no lugar e um brilho passa por elas); refeito só quando o texto muda (troca de idioma)
    const lg = el("menuLogo"), txt = t("titulo");
    if (lg.dataset.txt !== txt) {
      lg.dataset.txt = txt; lg.textContent = ""; lg.setAttribute("aria-label", txt); let k = 0;
      txt.split(" ").forEach(function(pal) { const w = novo("span", "pal"); pal.split("").forEach(function(ch) { const l = novo("span", "lt", ch); l.style.setProperty("--k", String(k++)); w.appendChild(l); }); lg.appendChild(w); lg.appendChild(document.createTextNode(" ")); });
    }
    // a carta garantida de quem vencer a fase da vez
    const pr = PREMIO_FASE[n], mp = el("menuPremio"), mostra = !!pr && !(s.premios || {})[n];
    mp.classList.toggle("escondido", !mostra);
    if (mostra) { const sup = /^s:/.test(pr), id = pr.replace(/^s:/, ""), pi = el("menuPremioIco"); pi.textContent = ""; pi.appendChild(sup ? Jogo.icone(Jogo.quadroSuporte(id)) : Jogo.iconeCarta(id)); el("menuPremioNome").textContent = t((sup ? "s_" : "c_") + id); }
    // ícones da barra de baixo (uma vez só)
    if (!el("docaMapa").firstChild) { el("docaMapa").appendChild(Pix.icone("mapa")); el("docaDeck").appendChild(Jogo.iconeCarta("fuzileiros")); el("docaBase").appendChild(Pix.icone("base")); el("docaMissoes").appendChild(Pix.icone("missao")); el("docaVs").appendChild(Pix.icone("sobrev")); }
  }
  function infoDeck(texto) { el("deckInfo").textContent = texto || t("deck_dica2"); }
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
  return { reforco: reforco, pausa: pausa, modos: modos, missoes: missoes, menu: menu, versus: versus, resultado: resultado, caixa: caixa, mapa: mapa, linhaTrilha: linhaTrilha, ficha: ficha, carta: carta, deck: deck, infoDeck: infoDeck, forma: forma, infoForma: infoForma, base: base, infoBase: infoBase, textoObra: textoObra, nomeDe: nomeDe };
})();
