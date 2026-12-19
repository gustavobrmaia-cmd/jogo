"use strict";

// =========================
// JOGO: a batalha (uma fase). Liga o motor (Batalha), o desenho (Cena) e os botões da tela (cartas, suportes...).
//   Jogo.carregar(progresso) -> Promise;  Jogo.iniciarFase(n);  Jogo.passo(dt);  Jogo.quadro();  Jogo.desenhar(ctx)
//   Jogo.acao(nome, botão) = botões da tela de jogo (carta, suporte, iniciar, fabrica, velocidade)
//   No fim avisa Avisos.avisar("fimBatalha", { vitoria, estrelas, fase, ... }).
// MORTEIRO: tocar/clicar no campo dos zumbis (sem carta escolhida) atira a granada ali; segurar continua atirando.
// Controles: clicar/tocar numa carta e depois num círculo do chão; arrastar um esquadrão muda ele de lugar;
// arrastar o chão rola a câmera. Teclado: 1-9/0 cartas, Espaço/Enter põe na melhor vaga (ou começa, ou atira o morteiro),
// A/D ou setas rolam, Q/E/R suportes, F fábrica, V velocidade. Controle: ↑↓ escolhe carta, A põe, X suporte.
// =========================
const Jogo = (function() {
  const j = { fase: 1, ativo: false, vivo: false, sel: null, vel: 1, reviveu: false, tFim: 0, avisou: false, aviso: "", tAviso: 0,
    pressionado: false, moveu: false, pego: null, arrastando: false, px0: 0, py0: 0, pxAnt: 0, selI: -1, tSeg: 0,
    vs: null, ctlH: true, ctlZ: false };   // vs = modo Humanos x Zumbis; ctlH/ctlZ = que lado a pessoa deste aparelho comanda
  let B = null, cache = {};

  function carregar(progresso) {
    Progresso.garantir();
    const fonte = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('700 20px "Jersey 15"'), new Promise(function(ok) { setTimeout(ok, 2500); })]).catch(function() {}) : Promise.resolve();
    return Promise.all([Cena.carregar(progresso), fonte]);
  }

  // ---------- ícones (um quadro do atlas num <canvas>) ----------
  function quadroCarta(id) {
    const c = CARTA[id];
    return c.tipo === "soldado" ? "n_" + id + "_m0" : c.tipo === "veiculo" ? "v_" + id + "_0" : id === "torreta" ? "d_torreta_0" : id === "metralhadora" ? "t_ico" : id === "arame" ? "arame_0" : "d_" + id;
  }
  function quadroSuporte(id) { return { artilharia: "obus", missil: "missil", helicoptero: "heli_0", bombardeio: "bombardeiro", suprimentos: "caixa_p" }[id]; }
  // retrato = só a parte de cima do boneco (cabeça, tronco e arma), para aparecer grande na carta
  function icone(nome, retrato) {
    const f = ATLAS.q[nome], cv = document.createElement("canvas"); cv.className = "ico";
    if (!f || !Cena.IMG.folhas[f[0]]) return cv;
    const h = retrato ? Math.round(f[4] * 0.56) : f[4], w = retrato ? Math.min(f[3], Math.round(h * 1.05)) : f[3], x0 = retrato ? Math.max(0, Math.min(f[3] - w, f[5] - Math.round(w * 0.42))) : 0;
    cv.width = w; cv.height = h; cv.getContext("2d").drawImage(Cena.IMG.folhas[f[0]], f[1] + x0, f[2], w, h, 0, 0, w, h);
    return cv;
  }
  function iconeCarta(id) { return icone(quadroCarta(id), CARTA[id].tipo === "soldado"); }

  // ---------- começo de uma fase ----------
  //   opc.espera: a batalha fica parada até o primeiro toque (quem chega pela 1ª vez cai direto aqui, sem menu)
  function iniciarFase(n, opc) {
    Progresso.garantir();
    const s = Progresso.d;
    j.fase = limitar(n || s.fase, 1, FASES.length);
    B = Batalha.iniciar(j.fase, s.deck, s.supDeck, Progresso.niveis(), false, Progresso.bonusBase());   // as construções da base valem na campanha
    Batalha.definirFormacao(Progresso.formaAtiva(), s.forma + 1); B.eventos.length = 0;   // a formação que o jogador deixou escolhida
    Cena.montarBase(s.base);
    Object.assign(j, { vs: null, ctlH: true, ctlZ: false });
    preparar();
    if (!vitrineOn) {   // JÁ NA AÇÃO: um esquadrão de guarda no muro e a horda a caminho (sem tela de preparo nem botão Começar)
      Batalha.guarnecer(); Batalha.comecar();
      j.espera = !!(opc && opc.espera) && !Poki.interagiu;
      Medidas.marco("batalha-1"); Poki.medir("fase", "f" + j.fase, "start");
    }
  }
  // MODO HUMANOS x ZUMBIS. cfg = { lado: "humanos" | "zumbis" | "local", nivel: 0..2 }
  //   humanos: a pessoa defende e o computador comanda a horda;  zumbis: o contrário;  local: 2 pessoas no mesmo aparelho
  function iniciarVersus(cfg) {
    const niveis = {}; VERSUS.deck.forEach(function(id) { niveis[id] = VERSUS.nivel; });
    B = Batalha.iniciar(0, VERSUS.deck, VERSUS.suportes, niveis, true);   // sem os bônus da base: os dois lados em pé de igualdade
    Progresso.garantir(); Cena.montarBase(Progresso.d.base);
    const nv = limitar(cfg.nivel === undefined ? 1 : cfg.nivel, 0, 2);
    j.vs = { lado: cfg.lado, nivel: nv, iaH: cfg.lado === "zumbis" ? IA.novo(nv) : null, iaZ: cfg.lado === "humanos" ? IA.novo(nv) : null };
    j.ctlH = cfg.lado !== "zumbis"; j.ctlZ = cfg.lado !== "humanos"; j.fase = 0;
    preparar();
    Poki.medir("versus", cfg.lado, "start");
  }
  function preparar() {
    Object.assign(j, { ativo: true, vivo: true, sel: null, vel: 1, reviveu: false, tFim: 0, avisou: false, aviso: "", tAviso: 0, tExtra: 0, extraVisto: undefined, pressionado: false, pego: null, arrastando: false, selI: -1, espera: false, noMapa: false, tMapa: 0 });
    Cena.limparEfeitos(); Cena.marcarVagas = null; Cena.cam.auto = true; Cena.olhar(Batalha.muroFrente().x, true);
    Cena.cam.foco = null;
    montarHud();
  }
  // fundo do menu: a fase atual montada com um esquadrão de guarda (ninguém joga; é só a vista)
  let vitrineOn = false;
  function vitrine() {
    vitrineOn = true; iniciarFase(Math.min(Progresso.d.fase, FASES.length)); vitrineOn = false;
    ["fuzileiros", "metralhadora", "atiradores"].forEach(function(id) { if (B.deck.indexOf(id) >= 0) Batalha.jogarCarta(id); });
    B.eventos.length = 0; j.vivo = false; Cena.cam.foco = Visor.empe ? 0.56 : 0.74;
  }
  function montarHud() {
    cache = {};
    const cs = el("cartas"); cs.textContent = "";
    B.deck.forEach(function(id, i) {
      const c = CARTA[id], b = document.createElement("button"); b.className = "carta " + c.tipo; b.dataset.acao = "carta"; b.dataset.id = id;
      b.appendChild(iconeCarta(id));
      const custo = document.createElement("span"); custo.className = "custo"; custo.textContent = c.custo; b.appendChild(custo);
      const tecla = document.createElement("span"); tecla.className = "tecla"; tecla.textContent = i < 9 ? i + 1 : 0; b.appendChild(tecla);
      const nv = B.niveis[id] || 1; if (nv > 1) { const e = document.createElement("span"); e.className = "nivel"; e.textContent = nv; b.appendChild(e); }
      cs.appendChild(b);
    });
    const ss = el("suportes"); ss.textContent = "";
    B.suportes.forEach(function(s, i) {
      const b = document.createElement("button"); b.className = "sup"; b.dataset.acao = "suporte"; b.dataset.i = i;
      b.appendChild(icone(quadroSuporte(s.id)));
      const r = document.createElement("i"); r.className = "recarga"; b.appendChild(r);
      const tecla = document.createElement("span"); tecla.className = "tecla"; tecla.textContent = "QER"[i] || ""; b.appendChild(tecla);
      ss.appendChild(b);
    });
    // a largura das cartas depende de quantas cartas e quantos botões de apoio dividem a faixa de baixo
    const pn = el("painel"); pn.style.setProperty("--nc", Math.max(1, B.deck.length)); pn.style.setProperty("--ns", B.suportes.length + 2); pn.style.setProperty("--col", B.deck.length <= 8 ? 4 : 5);   // suportes + fábrica + sentinela: a largura das cartas desconta todos
    el("hudFase").textContent = j.vs ? t("versus") : t("fase_n", j.fase);
    // modo versus: quem comanda a horda ganha a barra de cartas de zumbi; quem não defende perde as cartas de soldado
    const tela = el("t-jogo"), hz = el("horda"); hz.textContent = "";
    tela.classList.toggle("vs", !!j.vs); tela.classList.toggle("vs-zumbis", !!j.vs && !j.ctlH); tela.classList.toggle("vs-local", !!j.vs && j.ctlH && j.ctlZ);
    if (j.vs && j.ctlZ) HORDA.forEach(function(c, i) {
      const b = document.createElement("button"); b.className = "carta zumbi"; b.dataset.acao = "horda"; b.dataset.id = c.id;
      b.appendChild(icone(c.zumbi + "_a0"));
      if (c.n > 1) { const q = document.createElement("span"); q.className = "nivel"; q.textContent = "x" + c.n; b.appendChild(q); }
      const custo = document.createElement("span"); custo.className = "custo"; custo.textContent = c.custo; b.appendChild(custo);
      const r = document.createElement("i"); r.className = "recarga"; b.appendChild(r);
      const tr = document.createElement("span"); tr.className = "tranca"; b.appendChild(tr);
      const tecla = document.createElement("span"); tecla.className = "tecla"; tecla.textContent = j.ctlH ? TECLAS_HORDA_TXT[i] : (i < 9 ? i + 1 : 0); b.appendChild(tecla);
      hz.appendChild(b);
    });
    hud();
  }
  const TECLAS_HORDA = ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash"], TECLAS_HORDA_TXT = "ZXCVBNM,./";
  function poe(id, prop, v) { const k = id + "." + prop; if (cache[k] === v) return; cache[k] = v; const e = typeof id === "string" ? el(id) : id; if (e) e[prop] = v; }
  function classe(e, nome, sim, chave) { const k = chave + "." + nome; if (cache[k] === sim) return; cache[k] = sim; e.classList.toggle(nome, sim); }
  function hud() {
    if (!B) return;
    poe("hudRec", "textContent", fmt(Math.floor(B.recursos)));
    const vivos = B.zumbis.length, falta = B.fila.length + vivos, comNinho = !j.vs && B.ninhos.length > 0;
    let k = B.total ? 1 - falta / B.total : 0, txtOnda = falta > 0 ? String(falta) : "";
    if (comNinho) {   // campanha: a horda não acaba; a barra é o objetivo = o quanto dos ninhos já foi destruído (e quantos já caíram)
      let v = 0, m = 0; B.ninhos.forEach(function(n) { v += Math.max(0, n.vida); m += n.max; });
      k = m ? 1 - v / m : 0; txtOnda = B.ninhosMortos + "/" + B.ninhos.length;
    }
    classe(el("hudOnda").parentNode, "ninhos", comNinho, "hn");
    const pw = Math.round(limitar(k, 0, 1) * 100); if (!j.vs && cache.onda !== pw) { cache.onda = pw; el("hudOnda").style.width = pw + "%"; }
    if (j.vs) {
      const V = B.versus, seg = Math.max(0, Math.ceil(V.tempo)), pv = Math.round(limitar(1 - V.tempo / VERSUS.tempo, 0, 1) * 100);
      if (cache.onda !== "v" + pv) { cache.onda = "v" + pv; el("hudOnda").style.width = pv + "%"; }
      poe("hudOndaTxt", "textContent", Math.floor(seg / 60) + ":" + String(seg % 60).padStart(2, "0"));
      poe("hudPraga", "textContent", fmt(Math.floor(V.praga)));
      const teto = VERSUS.auto && VERSUS.auto.teto;   // praga acima do teto sai sozinha em zumbis: a ficha mostra o quanto falta e pisca quando enche
      if (teto) { const kp = Math.round(limitar(V.praga / teto, 0, 1) * 20) * 5; if (cache.kp !== kp) { cache.kp = kp; el("chipPraga").style.setProperty("--k", kp + "%"); } classe(el("chipPraga"), "cheia", V.praga >= teto * 0.97, "pc"); }
      if (V.extra !== undefined && V.extra !== j.extraVisto) { if (j.extraVisto !== undefined && V.extra > j.extraVisto) j.tExtra = 1.5; j.extraVisto = V.extra; }
      classe(el("hudOnda").parentNode, "mais", j.tExtra > 0, "hx");
      const hs = el("horda").children;
      for (let i = 0; i < hs.length; i++) {
        const c = HORDA[i], k = V.cartas[i], falta2 = Math.ceil((c.libera || 0) - B.tBatalha), tranc = falta2 > 0;
        classe(hs[i], "cara", !tranc && V.praga < c.custo, "h" + i); classe(hs[i], "trancada", tranc, "h" + i);
        const h = B.estado !== "batalha" ? 100 : Math.round(limitar(k.cd / c.recarga, 0, 1) * 100);
        if (cache["hh" + i] !== h) { cache["hh" + i] = h; hs[i].querySelector(".recarga").style.height = h + "%"; }
        const txt = tranc ? String(falta2) : ""; if (cache["ht" + i] !== txt) { cache["ht" + i] = txt; hs[i].querySelector(".tranca").textContent = txt; }
      }
    } else poe("hudOndaTxt", "textContent", txtOnda);
    classe(el("btnIniciar"), "escondido", B.estado !== "preparando", "ini");
    classe(el("btnIniciar"), "chama", B.estado === "preparando" && (B.esquadroes.length > 0 || !j.ctlH), "ini");
    poe("btnVel", "textContent", "x" + j.vel);
    const bfu = el("btnFuria"); classe(bfu, "escondido", !!j.vs, "fu");
    if (!j.vs) {   // FOGO TOTAL: enche com as mortes (as do morteiro valem muito mais) e esvazia enquanto dura
      const F = B.furia, aceso = F.t > 0, hf = Math.round((aceso ? 1 - F.t / MUNDO.furia.dura : 1 - F.v) * 100);
      classe(bfu, "pronto", Batalha.furiaPronta(), "fu"); classe(bfu, "aceso", aceso, "fu");
      if (cache.fuh !== hf) { cache.fuh = hf; bfu.querySelector(".recarga").style.height = hf + "%"; }
    }
    const bpo = el("btnPostura"), temCampo = !j.vs && B.ninhos.length > 0, atac = B.postura === "atacar";
    classe(bpo, "escondido", !temCampo, "po"); classe(bpo, "atacando", atac, "po");
    classe(bpo, "chama", temCampo && !atac && B.estado === "batalha" && !B.ordens && B.esquadroes.filter(Batalha.movel).length >= 2, "po");
    poe("txtPostura", "textContent", t(atac ? "btn_recuar" : "btn_atacar"));
    classe(el("btnForma"), "escondido", !temCampo, "fo"); poe("txtForma", "textContent", String(Progresso.d.forma + 1));
    classe(el("t-jogo"), "com-mapa", temCampo && B.estado === "batalha", "mapa");
    const custoF = Batalha.custoFabrica(), bf = el("btnFabrica");
    classe(bf, "escondido", custoF === null, "fab"); if (custoF !== null) { poe("fabCusto", "textContent", String(custoF)); classe(bf, "cara", B.recursos < custoF, "fab"); }
    // sentinela do túnel: some quando já comprou todas (ou não sobrou fábrica); pisca quando há cavador a caminho e ainda não tem nenhuma
    const custoG = Batalha.portaGaleria() === null ? null : Batalha.custoGuarda(), bg = el("btnGuarda"), cavando = B.estado === "batalha" && B.zumbis.some(function(z) { return z.vivo && z.sub; });
    classe(bg, "escondido", custoG === null, "gu");
    if (custoG !== null) { poe("guardaCusto", "textContent", String(custoG)); classe(bg, "cara", B.recursos < custoG, "gu"); classe(bg, "chama", cavando && !B.guardas.length && B.recursos >= custoG, "gu"); }
    const cs = el("cartas").children;
    for (let i = 0; i < cs.length; i++) { const id = cs[i].dataset.id; classe(cs[i], "cara", B.recursos < CARTA[id].custo, "c" + i); classe(cs[i], "sel", j.sel === id, "c" + i); }
    const ss = el("suportes").children;
    for (let i = 0; i < ss.length; i++) {
      const s = B.suportes[i], d = SUPORTE[s.id], pronto = Batalha.suportePronto(s), usado = d.porCamada && s.usadoCamada;
      classe(ss[i], "pronto", pronto, "s" + i);
      const h = B.estado !== "batalha" || usado ? 100 : Math.round(limitar(s.cd / d.recarga, 0, 1) * 100);
      if (cache["sh" + i] !== h) { cache["sh" + i] = h; ss[i].querySelector(".recarga").style.height = h + "%"; }
    }
    // RESPOSTA CERTA: a carta ou o suporte forte contra o que está em campo agora ganha uma seta verde (o enxame comum não conta: todo mundo dá conta dele)
    const agoraAm = performance.now();   // por relógio (não por quadro): em aparelho lento a seta não pode atrasar
    if (agoraAm - (j.tAm || 0) > 300) {
      j.tAm = agoraAm; const em = {};
      if (B.estado === "batalha") B.zumbis.forEach(function(z) { const a = z.vivo && z.d.ameaca; if (a && a !== "enxame") em[a] = 1; });
      const boa = function(f) { return (f || []).some(function(a) { return em[a]; }); };
      for (let i = 0; i < cs.length; i++) classe(cs[i], "boa", boa(CARTA[cs[i].dataset.id].forte), "cb" + i);
      for (let i = 0; i < ss.length; i++) classe(ss[i], "boa", boa(SUPORTE[B.suportes[i].id].forte), "sb" + i);
    }
    // dica / aviso
    let txt = "";
    if (j.espera) txt = t("toque_comecar");
    else if (j.tAviso > 0) txt = j.aviso;
    else if (j.vs && j.vivo) { if (B.estado === "preparando" || B.tBatalha < 9) txt = t(j.ctlH && j.ctlZ ? "vs_regra" : j.ctlH ? "vs_humanos_d" : "vs_zumbis_d"); }
    else if (j.vivo && j.ctlH && B.estado === "batalha" && !j.sel && Progresso.d.vitorias < 6 && Batalha.portaGaleria() !== null && !B.guardas.length && B.zumbis.some(function(z) { return z.vivo && z.sub; }) && (B.galeria.tiros < 2 || Batalha.custoGuarda() !== null && B.recursos >= Batalha.custoGuarda()))
      txt = t(B.galeria.tiros < 2 ? "guia_cavador" : "guia_sentinela");   // cavador no túnel: primeiro ensina o toque, depois a sentinela
    else if (Progresso.d.vitorias < 2 && j.vivo && B.estado === "batalha") {   // quem está chegando aprende jogando, uma coisa de cada vez
      if (j.sel) txt = t("guia_vaga");
      else if (Batalha.furiaPronta()) txt = t("guia_furia");
      else if (B.morteiro.tiros < 3 && B.zumbis.length) txt = t("guia_tiro");
      else if ((B.coletas || 0) < 2 && B.fabricas.some(function(f) { return f.viva && f.carga >= 1; })) txt = t("guia_coleta");
      else if (B.cartasJogadas < 1 && B.deck.some(function(id) { return B.recursos >= CARTA[id].custo; })) txt = t("guia_carta");
      else if (!B.ordens && B.ninhos.some(function(n) { return n.vivo; }) && B.esquadroes.filter(Batalha.movel).length >= 2) txt = t("guia_atacar");
    }
    poe("dica", "textContent", txt); classe(el("dica"), "chama", !!j.espera, "dica");
  }
  function aviso(txt) { j.aviso = txt; j.tAviso = 1.6; }
  // a formação escolhida mudou (botão da batalha, ou a tela de formações aberta da pausa): vale já na batalha em andamento
  function formaMudou() { if (B && !j.vs && B === Batalha.B && (B.estado === "batalha" || B.estado === "preparando")) Batalha.definirFormacao(Progresso.formaAtiva(), Progresso.d.forma + 1); }

  // ---------- ações ----------
  function selecionar(id) {
    j.sel = id && j.sel !== id ? id : null; j.selI = j.sel ? B.deck.indexOf(j.sel) : -1;
    Cena.marcarVagas = j.sel ? CARTA[j.sel].lugar : null;
    if (Cena.marcarVagas === "muro") Cena.marcarVagas = null;
  }
  function jogar(id, x, faixa) {
    if (!B || !j.vivo) return false;
    const r = Batalha.jogarCarta(id, x, faixa);
    if (typeof r === "string") { if (r !== "estado") { aviso(t(r === "recurso" ? "sem_recurso" : "sem_vaga")); Som.tocar("erro"); } return false; }
    if (B.recursos < CARTA[id].custo && j.sel === id) selecionar(null);
    return true;
  }
  function horda(id) {
    const r = Batalha.jogarHorda(id);
    if (r === true) { Som.tocar("carta"); return true; }
    if (r === "praga") aviso(t("sem_praga")); else if (r === "trancada") aviso(t("vs_trancada", Math.ceil((HORDA_ID[id].libera || 0) - B.tBatalha)));
    if (r !== "estado") Som.tocar("erro");
    return false;
  }
  function acao(nome, origem) {
    if (!B || !j.vivo) return;
    if (nome === "horda") { if (j.ctlZ) { if (B.estado === "preparando") aviso(t("guia_iniciar")); else horda(origem.dataset.id); } return; }
    if (nome === "iniciar") {
      if (B.estado !== "preparando") return;
      if (j.vs && j.vs.iaH) IA.prepararHumano(j.vs.iaH);   // o computador monta a defesa dele na hora
      Batalha.comecar(); selecionar(null); Som.tocar("inicio"); if (!j.vs) Medidas.marco("batalha-1");
      return;
    }
    if (!j.ctlH) return;   // daqui para baixo é tudo do lado dos humanos
    if (nome === "furia") { if (!j.vs && !Batalha.usarFuria()) { Som.tocar("erro"); if (B.furia.t <= 0) aviso(t("furia_dica")); } return; }
    if (nome === "coletar") { if (!Batalha.coletarProntas()) Som.tocar("erro"); return; }
    if (nome === "forma") {   // RTS: troca para a próxima das 3 formações (a tropa que está atacando se arruma na hora)
      if (j.vs || !B.ninhos.length) return;
      const s = Progresso.d; Progresso.escolherForma((s.forma + 1) % s.formas.length); formaMudou(); return;
    }
    if (nome === "postura") {   // RTS: manda toda a tropa atacar o ninho, ou chama todo mundo de volta para o muro
      if (j.vs || !B.ninhos.length || B.estado !== "batalha") return;
      if (B.postura !== "atacar" && !B.esquadroes.some(Batalha.movel)) { aviso(t("sem_tropa")); Som.tocar("erro"); return; }
      Batalha.mudarPostura(B.postura === "atacar" ? "defender" : "atacar"); return;
    }
    if (nome === "carta") {
      const id = origem.dataset.id, c = CARTA[id];
      if (B.recursos < c.custo) { aviso(t("sem_recurso")); Som.tocar("erro"); return; }
      if (c.lugar === "muro" || c.lugar === "topo") { jogar(id); return; }   // reforço e metralhadora do muro: um toque e já vão para o muro da frente
      selecionar(id);
    } else if (nome === "suporte") {
      const i = +origem.dataset.i;
      if (!Batalha.usarSuporte(i)) { Som.tocar("erro"); if (B.estado === "preparando") aviso(t("guia_iniciar")); }
    } else if (nome === "fabrica") { if (!Batalha.construirFabrica()) { aviso(t("sem_recurso")); Som.tocar("erro"); } }
    else if (nome === "guarda") { if (!Batalha.comprarGuarda()) { aviso(t("sem_recurso")); Som.tocar("erro"); } }
    else if (nome === "detonar") { if (!Batalha.detonar()) Som.tocar("erro"); }   // carga do túnel no cavador mais perto das fábricas
    else if (nome === "velocidade") { if (!j.vs) j.vel = j.vel === 1 ? 2 : 1; }
  }
  window.addEventListener("keydown", function(e) {
    if (!B || !j.vivo || Telas.atual !== "jogo" || Entrada.bloqueado || e.repeat) return;
    const c = e.code; let n = -1;
    if (/^Digit\d$/.test(c)) n = +c.slice(5); else if (/^Numpad\d$/.test(c)) n = +c.slice(6);
    const hz = TECLAS_HORDA.indexOf(c);
    if (j.ctlZ && hz >= 0) { const b = el("horda").children[hz]; if (b) acao("horda", b); return; }
    if (n >= 0) { const b = el(j.ctlH ? "cartas" : "horda").children[n === 0 ? 9 : n - 1]; if (b) acao(j.ctlH ? "carta" : "horda", b); }
    else if (c === "KeyQ" || c === "KeyE" || c === "KeyR") { const b = el("suportes").children["QER".indexOf(c.slice(3))]; if (b) acao("suporte", b); }
    else if (c === "KeyF") acao("fabrica"); else if (c === "KeyV") acao("velocidade"); else if (c === "KeyZ") acao("guarda"); else if (c === "KeyX") acao("detonar");
    else if (c === "KeyG") acao("furia"); else if (c === "KeyC") acao("coletar"); else if (c === "KeyT") acao("postura"); else if (c === "KeyY") acao("forma");
  });

  // ---------- entrada no campo (todo quadro) ----------
  function quadro(dt) {
    if (!B || !j.ativo) return;
    const p = Entrada.ponteiro;
    if (j.espera) {   // 1ª visita: a batalha espera o primeiro toque (é ele que avisa o Poki que o jogo começou)
      if (Poki.interagiu || Entrada.apertou("confirmar") || Entrada.apertou("acao1")) { j.espera = false; Som.tocar("inicio"); }
      else { hud(); return; }
    }
    if (j.vivo) {
      if (p.apertou) {
        // (vale o ponto onde o dedo ENCOSTOU: num arrasto rápido ele já andou quando este quadro roda, e a tropa escapava da mão)
        j.pressionado = true; j.moveu = false; j.tSeg = 0; j.px0 = j.pxAnt = p.px; j.py0 = p.py; j.arrastando = false;
        j.noMapa = !j.vs && Cena.mapaEm(p.px, p.py) !== null;   // dedo no minimapa: a câmera pula para lá
        if (j.noMapa) Cena.verMapa(Cena.mapaEm(p.px, p.py));
        j.pego = j.noMapa || j.sel || !j.ctlH ? null : Cena.esquadraoEm(p.px, p.py);
      }
      if (j.pressionado && p.baixo) {
        if (Math.abs(p.x - j.px0) + Math.abs(p.y - j.py0) > 14) j.moveu = true;
        if (j.noMapa) { const mx = Cena.mapaEm(p.x, j.py0); if (mx !== null) Cena.verMapa(mx); }
        else if (j.pego) {
          if (j.moveu && !j.arrastando) j.arrastando = true;
          if (j.arrastando) {   // RTS: solto na frente do muro, o esquadrão vai para aquele ponto do campo; atrás do muro, troca de vaga
            const wx = Cena.mundoX(p.x), mf = Batalha.muroFrente().x, noCampo = !j.vs && B.estado === "batalha" && Batalha.movel(j.pego) && wx > mf + 24;
            Cena.ordemEm = noCampo ? { x: Math.max(mf + 40, Math.min(Batalha.limiteAvanco(), wx)), faixa: Cena.arteY(p.y) > Cena.faixaY(0) ? 1 : 0 } : null;
            Cena.marcarVagas = noCampo ? null : j.pego.lugar;
            if (p.x > Visor.largura * 0.9) Cena.rolar(620 * dt); else if (p.x < Visor.largura * 0.1) Cena.rolar(-620 * dt);   // dedo na beirada: a câmera anda junto
          }
        }
        else if (j.moveu) Cena.rolar(j.pxAnt - p.x);
        else { j.tSeg += dt; if (j.ctlH && j.tSeg > 0.18 && !j.sel) { if (Cena.campoDeTiro(p.x, p.y)) Batalha.atirarMorteiro(Cena.mundoX(p.x)); else if (Cena.galeriaEm(p.x, p.y)) Batalha.detonar(Cena.mundoX(p.x)); } }   // segurando: continua atirando
        j.pxAnt = p.x;
      } else if (j.pressionado) {
        j.pressionado = false;
        if (j.noMapa) j.noMapa = false;
        else if (j.pego && j.arrastando) {
          if (Cena.ordemEm) Batalha.ordenar(j.pego, Cena.ordemEm.x, Cena.ordemEm.faixa);
          else { const v = Cena.vagaPerto(j.pego.lugar, p.x, p.y); if (v && Batalha.mover(j.pego, v.x, v.faixa)) Som.tocar("carta"); }
          Cena.marcarVagas = null; Cena.ordemEm = null;
        }
        else if (!j.moveu && j.ctlH) {
          if (j.sel) { const v = Cena.vagaPerto(CARTA[j.sel].lugar, j.px0, j.py0); if (v) jogar(j.sel, v.x, v.faixa); else selecionar(null); }
          else {
            const f = Cena.fabricaEm(j.px0, j.py0);
            if (f && !f.viva) acao("fabrica");
            else if (f && Batalha.coletar(f)) { /* recolheu a barra pronta */ }
            else if (Cena.campoDeTiro(j.px0, j.py0)) Batalha.atirarMorteiro(Cena.mundoX(j.px0));
            else if (Cena.galeriaEm(j.px0, j.py0)) Batalha.detonar(Cena.mundoX(j.px0));   // toque no túnel: a carga daquele ponto explode
          }
        }
        j.pego = null; j.arrastando = false;
      }
      const e = Entrada.eixo(); if (Math.abs(e.x) > 0.2 && !Entrada.bloqueado) Cena.rolar(e.x * 900 * dt);
      if (j.ctlH && (Entrada.apertou("cima") || Entrada.apertou("baixo"))) {
        const n = B.deck.length, d = Entrada.apertou("baixo") ? 1 : -1; j.selI = ((j.selI < 0 ? (d > 0 ? -1 : 0) : j.selI) + d + n) % n;
        const id = B.deck[j.selI]; j.sel = null; if (CARTA[id].lugar !== "muro" && CARTA[id].lugar !== "topo") selecionar(id); else j.sel = id;
      }
      if (Entrada.apertou("confirmar")) { if (j.sel) jogar(j.sel); else if (B.estado === "preparando" && (B.esquadroes.length || !j.ctlH)) acao("iniciar"); else if (B.estado === "batalha" && j.ctlH) Batalha.atirarMorteiro(); }
      Cena.mira = j.ctlH && B.estado === "batalha" && !j.sel && !j.pego && Entrada.dispositivo === "mouse" && Telas.atual === "jogo" && Cena.campoDeTiro(p.x, p.y) ? { x: p.x, y: p.y } : null;
      if (j.ctlH && Entrada.apertou("acao2")) { if (Batalha.coletarProntas() || Batalha.usarFuria() || Batalha.detonar()) return hud();
        const i = B.suportes.findIndex(function(s) { return Batalha.suportePronto(s); }); if (i >= 0) Batalha.usarSuporte(i); else if (j.sel) selecionar(null); }
    }
    if (!j.vivo) Cena.mira = null;
    if (j.tAviso > 0) j.tAviso -= dt; if (j.tExtra > 0) j.tExtra -= dt;
    hud();
  }

  // ---------- relógio ----------
  function passo(dt) {
    if (!B || !j.ativo || j.espera) return;
    const lento = B.lento > 0; if (lento) B.lento -= dt;   // câmera lenta: chefe caindo e o último zumbi da fase
    for (let k = 0; k < j.vel; k++) Batalha.passo(lento ? dt * 0.3 : dt);
    if (j.vs && j.vivo && !lento) { if (j.vs.iaH) IA.humano(j.vs.iaH, dt); if (j.vs.iaZ) IA.horda(j.vs.iaZ, dt); }
    if (j.vivo && (B.estado === "vitoria" || B.estado === "derrota")) {
      j.tFim += dt;
      if (!j.avisou) { j.avisou = true; selecionar(null); Som.tocar(B.estado === "vitoria" ? "vitoria" : "derrota"); }
      if (j.tFim > (B.estado === "vitoria" ? 2.4 : 1.8)) {
        j.vivo = false;
        const vit = B.estado === "vitoria";
        if (j.vs) {   // versus: "vitoria" do motor = os humanos aguentaram. Quem ganhou deste lado da tela depende do lado escolhido
          const ganhou = j.vs.lado === "local" ? null : (j.vs.lado === "humanos") === vit;
          Poki.medir("versus", j.vs.lado, ganhou === null ? "fim" : ganhou ? "complete" : "fail");
          Avisos.avisar("fimBatalha", { versus: { lado: j.vs.lado, nivel: j.vs.nivel }, humanos: vit, ganhou: ganhou, mortos: B.mortos, enviados: B.versus.enviados, muros: B.camada + (vit ? 0 : 1) });
          return;
        }
        const est = Batalha.estrelas(), res = vit ? Progresso.venceu(j.fase, est) : null;
        Poki.medir("fase", "f" + j.fase, vit ? "complete" : "fail");
        Avisos.avisar("fimBatalha", { vitoria: vit, estrelas: est, fase: j.fase, moedas: res ? res.moedas : 0, mortos: B.mortos, podeReviver: !vit && !j.reviveu });
      }
    }
  }
  // continuar depois da derrota (anúncio premiado): o último muro volta e chega reforço
  function reviver() {
    if (!B || B.estado !== "derrota" || j.vs) return;
    const m = B.muros[2]; m.vivo = true; m.vida = m.max * 0.7; B.camada = 2; B.estado = "batalha"; B.recursos += 1200;
    B.suportes.forEach(function(s) { s.cd = 0; s.usadoCamada = false; });
    B.zumbis.forEach(function(z) { if (z.x < m.x + 60 && !z.sub) z.x = m.x + 60 + Math.random() * 80; });
    Object.assign(j, { vivo: true, reviveu: true, tFim: 0, avisou: false });
  }

  function desenhar(g) {
    const L = Visor.largura, A = Visor.altura, painel = el("painel");
    const doca = Telas.atual === "menu" ? el("menuDoca") : null;   // no menu a cena fica acima da barra de baixo
    const hp = Telas.atual === "jogo" && painel ? painel.offsetHeight / Visor.escala : doca && doca.offsetParent ? (Visor.canvas.getBoundingClientRect().bottom - doca.getBoundingClientRect().top) / Visor.escala : 0;
    Cena.cam.area = { x: 0, y: 0, w: L, h: Math.max(200, A - hp) };
    if (!(j.tMapa-- > 0)) { j.tMapa = 30; const o = el("hudOnda").parentNode; Cena.cam.mapaY = o.offsetParent ? (o.getBoundingClientRect().bottom - Visor.canvas.getBoundingClientRect().top) / Visor.escala + CONFIG.ladoMenor * (Visor.empe ? 0.054 : 0.011) : 0; }   // minimapa logo abaixo da barra das ondas
    g.fillStyle = "#150e2a"; g.fillRect(0, 0, L, A);
    Cena.desenhar(g, B, Math.min(0.05, relogio()));
    trilha();
  }
  // a música acompanha a batalha: calma montando o exército, cresce a cada onda, muda no chefe, cala no fim
  function trilha() {
    if (B && j.vivo) {
      if (B.estado === "vitoria" || B.estado === "derrota") Musica.tocar("", 0);
      else { const chefe = B.zumbis.some(function(z) { return z.chefe; }); Musica.tocar(chefe ? "chefe" : "batalha", Telas.atual !== "jogo" || B.estado === "preparando" ? 0 : chefe ? 3 : Math.max(1, Math.min(3, 1 + B.onda))); }
    } else Musica.tocar("menu", Telas.atual === "menu" ? 2 : 1);
    Musica.passo();
  }
  let antes = 0;
  function relogio() { const a = performance.now(), d = antes ? (a - antes) / 1000 : 0; antes = a; return (Telas.atual === "jogo" || Telas.atual === "menu") && !Poki.anuncioAberto ? d * (j.vivo || j.tFim > 0 ? Math.max(1, j.vel) : 1) * (B && B.lento > 0 && j.vivo ? 0.4 : 1) : d * 0.0001; }

  return { carregar: carregar, iniciarFase: iniciarFase, iniciarVersus: iniciarVersus, get versus() { return j.vs; }, get ctlH() { return j.ctlH; }, get ctlZ() { return j.ctlZ; }, passo: passo, quadro: quadro, desenhar: desenhar, reviver: reviver, acao: acao, icone: icone,
    quadroCarta: quadroCarta, quadroSuporte: quadroSuporte, iconeCarta: iconeCarta, formaMudou: formaMudou, vitrine: vitrine, jogar: jogar,
    get espera() { return !!j.espera; }, get vivo() { return j.vivo; }, get ativo() { return j.ativo; }, get fase() { return j.fase; }, get B() { return B; }, _estado: j };
})();
