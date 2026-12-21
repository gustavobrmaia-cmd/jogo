"use strict";

// =========================
// CENA: desenha a batalha em PIXEL ART com os desenhos do atlas (img/atlas0.png, gerado por ferramentas/arte).
// - 1 unidade do mundo = 1 pixel de arte. A vista tem C.vw x C.vh pixels de arte e é desenhada num canvas à parte,
//   N vezes maior (N inteiro: os pixels ficam certinhos), e depois esticada para a área da tela (C.area).
// - 2.5D: quem está na rua tem uma profundidade "p" (-13 = fundo .. 13 = perto); desenha do fundo para a frente.
// - Em cima: céu e cidade em camadas (rolam mais devagar). Embaixo, em corte: a mina velha e, debaixo da base,
//   o BUNKER (img/cena/bunker.png: salas e os 4 galpões de fábrica). Na calçada do fundo: QG, torres, tendas (BASE).
// - Efeitos (tiros, explosões, gosma, falas) vêm dos eventos do motor (Batalha.B.eventos).
// Mundo: x 0..MUNDO.comprimento; y 0 = chão (negativo = para cima). Alturas de voo são achatadas por AY.
// =========================
const Cena = (function() {
  const A = ATLAS.cena, Q = ATLAS.q, AY = 0.45, CHAO_H = A.rua + A.sub;
  const IMG = { folhas: [], perto: [], pertoE: [] };
  const C = { x: 700, alvoX: 700, vw: 640, vh: 360, esc: 2, n: 2, rx: 0, ry: 0, topo: 176, tremor: 0, livre: 0, area: null, auto: true };
  // de onde sai o tiro, a partir do pé do desenho: [para a frente, para cima]
  const BOCA = { fuzileiros: [54, 57], metralhadora: [60, 57], atiradores: [69, 56], lancachamas: [56, 57], bazuca: [57, 64], medicos: [50, 57], granadeiros: [51, 56],
    jipe: [35, 66], tanque: [183, 76], misseis: [17, 100], blindado: [80, 77], torreta: [78, 37] };
  const NOVO = ATLAS.soldado || {};   // soldados já desenhados no estilo definitivo (os outros seguem com o desenho antigo)
  Object.keys(NOVO).forEach(function(id) { BOCA[id] = [NOVO[id].boca[0], -NOVO[id].boca[1]]; });
  const ALT_HELI = 98;   // altura mínima do pé do helicóptero na tela (o desenho tem 96 px: assim a hélice não sai por cima)
  const VEIC = ATLAS.veiculo || {};   // veículos e torreta do chão no estilo definitivo (em camadas: rodas, corpo e arma)
  Object.keys(VEIC).forEach(function(id) { BOCA[id] = [VEIC[id].boca[0], -VEIC[id].boca[1]]; });
  const fx = [], falas = [], textos = [], luzes = [], pocas = [];
  let radio = null, DT = 0.016;   // aviso do rádio (artilharia) e o tempo do quadro (para quem anima por conta própria)
  // construções da base, na calçada do fundo (x do mundo; os muros ficam em 640, 1010 e 1380): o comando (fixo) e os 4 LUGARES que o
  // jogador escolhe na tela "Base", repetidos atrás de cada muro (em ordem diferente em cada trecho). Desenhos: nb_<id>_<pintura>.
  const QG_X = 440, LUGARES_X = [[70, 170, 270, 588], [716, 800, 884, 962], [1086, 1170, 1254, 1332]];
  let BASE = [], PINT = 0, COR_LUZ = "255,240,170";
  function montarBase(cfg) {   // cfg = { lugares: [4 ids de OBRAS], pintura: id, luz: id } (o que fica em Progresso.d.base)
    cfg = cfg || BASE_PADRAO; const lg = cfg.lugares && cfg.lugares.length === 4 ? cfg.lugares : BASE_PADRAO.lugares;
    PINT = Math.max(0, PINTURAS.map(function(o) { return o.id; }).indexOf(cfg.pintura));
    COR_LUZ = (LUZES_BASE.filter(function(o) { return o.id === cfg.luz; })[0] || LUZES_BASE[0]).cor;
    BASE = [["qg", QG_X]];
    LUGARES_X.forEach(function(xs, t) { xs.forEach(function(x, i) { const id = lg[(i + t) % 4]; BASE.push([OBRA[id] ? id : BASE_PADRAO.lugares[i], x]); }); });
  }
  montarBase();
  let faixaOnda = null, cascaAviso = -99, pragaAviso = -99;
  let tela = null, g = null, telaF = null, gf = null, tempo = 0, pronto = false;
  // ---------- CLIMA: cada fase tem o seu (FASES[n].clima). O céu, a cor do ar, o escuro, a chuva, a névoa e os raios mudam. ----------
  // ceu = imagem do céu; ar = cor que as camadas de longe puxam (arL = cidade de longe, arM = do meio);
  // cor = quanto a cor do ar pinta a rua e quem está nela; veu = cor do escuro (a = quanto) — as luzes FURAM esse véu; e = força das janelas e neons acesos; chuva / nevoa / raio / po = quanto tem.
  const CLIMAS = {
    tarde:      { cor: 0, ceu: "ceu",   ar: "255,150,110", arL: 0,    arM: 0,    veu: "20,14,56",    a: 0,    e: 0,    po: 1 },
    ocaso:      { cor: 0.1, ceu: "ceu_o", ar: "110,60,150",  arL: 0.45, arM: 0.3,  veu: "22,12,60",    a: 0.3, e: 0.7,  po: 0.6 },
    noite:      { cor: 0.14, ceu: "ceu_n", ar: "26,44,120",   arL: 0.62, arM: 0.48, veu: "8,10,44",     a: 0.58,  e: 1 },
    chuva:      { cor: 0.16, ceu: "ceu_t", ar: "30,40,76",    arL: 0.66, arM: 0.5,  veu: "10,14,40",    a: 0.52, e: 1,    chuva: 1 },
    nevoa:      { cor: 0.2, ceu: "ceu_v", ar: "170,180,206", arL: 0.7,  arM: 0.5,  veu: "150,164,196", a: 0.3,  e: 0.35, nevoa: 1, corNevoa: "214,222,240" },
    tempestade: { cor: 0.18, ceu: "ceu_t", ar: "24,32,62",    arL: 0.7,  arM: 0.55, veu: "8,10,34",     a: 0.6, e: 1,    chuva: 1.8, raio: 1, corRaio: "200,220,255" },
    breu:       { cor: 0.16, ceu: "ceu_n", ar: "16,26,80",    arL: 0.72, arM: 0.58, veu: "4,6,30",      a: 0.66,  e: 1,    nevoa: 0.6, corNevoa: "90,110,190" },
    toxico:     { cor: 0.2, ceu: "ceu_x", ar: "14,80,62",    arL: 0.62, arM: 0.46, veu: "4,30,26",     a: 0.5, e: 0.9,  nevoa: 0.8, corNevoa: "110,255,160" },
    garoa:      { cor: 0.12, ceu: "ceu_o", ar: "80,50,120",   arL: 0.55, arM: 0.4,  veu: "18,12,50",    a: 0.4, e: 0.9,  chuva: 0.6 },
    sangue:     { cor: 0.18, ceu: "ceu_s", ar: "120,20,60",   arL: 0.6,  arM: 0.44, veu: "40,4,26",     a: 0.5, e: 1,    raio: 0.8, corRaio: "255,170,190", po: 0.8, corPo: "255,90,110" }
  };
  Object.keys(CLIMAS).forEach(function(k) { CLIMAS[k].nome = k; });
  let VINHETA = null, CL = CLIMAS.tarde, TINTA = { nome: "" }, luzesFx = [], veuCv = null, gv = null, FURO = null, clarao = 0, alerta = 0, brCv = null, gb = null, brCv2 = null, gb2 = null, ultPulso = -9, alvoCache = null, alvoT = -9;
  const longe = { t: 2, x: 0.5, f: 0, cor: "255,170,90" };   // clarão de batalha lá longe, atrás dos prédios
  const MANCHAS = {}, focos = [], conesL = [], gotas = [], pingos = [], marcas = [], pepitas = [];
  const raio = { espera: 4, f: 0, t: 9, pts: null }, combo = { n: 0, pop: 0, bonus: 0, tb: 9 };

  // ---------- imagens ----------
  function carregar(progresso, raiz) {
    raiz = raiz || ""; CEN.raiz = raiz;
    const lista = ATLAS.folhas.map(function(u, i) { return [u, function(im) { IMG.folhas[i] = im; }]; });
    ["ceu", "ceu_o", "ceu_n", "ceu_t", "ceu_v", "ceu_x", "ceu_s", "longe", "meio", "chao", "bunker", "longe_e", "meio_e", "mina", "mina_f", "rua_d", "beira"].forEach(function(n) { lista.push(["img/cena/" + n + ".png", function(im) { IMG[n] = im; }]); });
    for (let i = 0; i < 3; i++) {
      lista.push(["img/cena/perto" + i + ".png", (function(k) { return function(im) { IMG.perto[k] = im; }; })(i)]);
      lista.push(["img/cena/perto" + i + "_e.png", (function(k) { return function(im) { IMG.pertoE[k] = im; }; })(i)]);
    }
    let feitos = 0;
    // o cenário da fase que aparece primeiro (a do menu, ou a 1ª batalha de quem nunca jogou) vem junto; se demorar, o jogo abre com a cidade padrão
    const f0 = typeof Progresso !== "undefined" && Progresso.d ? FASES[Math.min(Progresso.d.fase || 1, FASES.length) - 1] : FASES[0];
    CEN.quero = (f0 && f0.cenario) || "";
    const primeiro = Promise.race([pedirCenario(CEN.quero), new Promise(function(ok) { setTimeout(ok, 5000); })]);
    return Promise.all(lista.map(function(it) {
      return new Promise(function(ok) {
        const im = new Image();
        im.onload = function() { it[1](im); feitos++; if (progresso) progresso(feitos / lista.length); ok(); };
        im.onerror = function() { feitos++; ok(); };
        im.src = raiz + it[0];
      });
    }).concat([primeiro])).then(function() { fazSombras(); pronto = !!(IMG.folhas[0] && IMG.chao); if (CEN.pronto && !CEN.pronto.chao) CEN.pronto.chao = chaoCom(CEN.pronto.rua); });
  }

  // ---------- CENÁRIO DA FASE ----------
  // Cada fase tem o seu fundo (FASES[n].cenario = pasta img/cena/<id>/, desenhada por ferramentas/arte/cenarios.py): a cidade de longe, a do
  // meio e a de perto (com as versões acesas "_e") e a faixa da rua (rua.png, colada por cima do chão padrão; a mina e o bunker não mudam).
  // SÓ o cenário da fase da vez é baixado. Enquanto ele não chega, ou se um arquivo falhar, o jogo desenha a CIDADE PADRÃO (IMG.longe,
  // IMG.meio, IMG.perto, IMG.chao) — nunca fundo preto, nunca erro. Quando chega com a fase já na tela, entra aos poucos (meio segundo).
  // Na memória ficam no máximo dois conjuntos: o da tela e um de reserva (o anterior, ou o da PRÓXIMA fase, que começa a baixar na hora da
  // vitória para a fase seguinte já abrir com o fundo dela). Humanos x Zumbis usa a cidade padrão.
  const CEN = { raiz: "", quero: "", pronto: null, reserva: null, pedidos: {}, falhou: {}, usado: null, velho: null, troca: 0, faseNova: false, adiantado: "" };
  const PADRAO = { id: "", get longe() { return IMG.longe; }, get longe_e() { return IMG.longe_e; }, get meio() { return IMG.meio; }, get meio_e() { return IMG.meio_e; },
    perto: IMG.perto, pertoE: IMG.pertoE, get chao() { return IMG.chao; } };
  const ARQ_CENARIO = ["longe", "longe_e", "meio", "meio_e", "rua", "perto0", "perto0_e", "perto1", "perto1_e", "perto2", "perto2_e"];
  function chaoCom(rua) {   // o chão padrão (rua + subsolo) com a rua do cenário por cima
    if (!rua || !IMG.chao) return null;
    const c = document.createElement("canvas"); c.width = IMG.chao.width; c.height = IMG.chao.height; const x = c.getContext("2d");
    x.drawImage(IMG.chao, 0, 0); x.drawImage(rua, 0, 0); return c;
  }
  function pedirCenario(id) {   // baixa o conjunto inteiro; a promessa devolve o conjunto pronto ou null (faltou arquivo: fica a cidade padrão)
    if (!id) return Promise.resolve(null);
    if (CEN.pronto && CEN.pronto.id === id) return Promise.resolve(CEN.pronto);
    if (CEN.reserva && CEN.reserva.id === id) return Promise.resolve(CEN.reserva);
    if (CEN.pedidos[id]) return CEN.pedidos[id];
    const f = CEN.falhou[id]; if (f && (f.n >= 3 || Date.now() - f.t < 10000 * f.n * f.n)) return Promise.resolve(null);   // tenta de novo depois de 10 s e de 40 s; depois desiste
    const S = { id: id, perto: [], pertoE: [] }; let inteiro = true;
    return CEN.pedidos[id] = Promise.all(ARQ_CENARIO.map(function(n) {
      return new Promise(function(ok) {
        const im = new Image(), m = /^perto(\d)(_e)?$/.exec(n);
        im.onload = function() { if (m) S[m[2] ? "pertoE" : "perto"][+m[1]] = im; else S[n] = im; ok(); };
        im.onerror = function() { inteiro = false; ok(); };
        im.src = CEN.raiz + "img/cena/" + id + "/" + n + ".png";
      });
    })).then(function() {
      delete CEN.pedidos[id];
      if (!inteiro) { CEN.falhou[id] = { n: (f ? f.n : 0) + 1, t: Date.now() }; return null; }
      delete CEN.falhou[id]; S.chao = chaoCom(S.rua);
      if (CEN.quero === id) CEN.pronto = S; else CEN.reserva = S;
      return S;
    });
  }
  function cenarioDaVez() {   // o conjunto a desenhar agora: o da fase que está na tela, se já chegou; senão a cidade padrão
    const B = Batalha.B, id = B ? (B.fase && B.fase.cenario) || "" : CEN.quero;
    if (id !== CEN.quero) {   // mudou a fase: o cenário que estava na tela vai para a reserva (voltar ao menu ou repetir a fase não baixa de novo)
      CEN.quero = id; CEN.faseNova = true; CEN.velho = null; CEN.troca = 0;
      if (!CEN.pronto || CEN.pronto.id !== id) {
        const antes = CEN.pronto, guardado = CEN.reserva && CEN.reserva.id === id ? CEN.reserva : null;
        CEN.pronto = guardado; if (antes) CEN.reserva = antes; else if (guardado) CEN.reserva = null;
      }
    }
    if (id && !CEN.pronto) {
      if (CEN.reserva && CEN.reserva.id === id) { CEN.pronto = CEN.reserva; CEN.reserva = null; }
      else pedirCenario(id);
    }
    if (B && B.estado === "vitoria" && B.fase.n && FASES[B.fase.n]) {   // venceu: a próxima fase é a da vez daqui a pouco (menu e próxima batalha); já vai buscando o cenário dela
      const px = FASES[B.fase.n].cenario; if (px && CEN.adiantado !== px) { CEN.adiantado = px; pedirCenario(px); }
    }
    const S = CEN.pronto && CEN.pronto.id === id ? CEN.pronto : PADRAO;
    if (S !== PADRAO && !S.chao) S.chao = chaoCom(S.rua);
    return S;
  }
  function cidadeLonge(S, K, T, e, af) {   // as duas camadas do fundo (com as luzes acesas por cima); af = quanto aparece (o cenário novo entra aos poucos)
    const hl = S.longe ? S.longe.height : 0, hm = S.meio ? S.meio.height : 0;
    gf.globalAlpha = af; ladrilha(gf, K.longe, C.x * 0.15, T - hl); aceso(gf, S.longe_e, C.x * 0.15, T - hl, e * 0.8 * af);
    gf.globalAlpha = af; ladrilha(gf, K.meio, C.x * 0.4, T - hm); aceso(gf, S.meio_e, C.x * 0.4, T - hm, e * af);
  }
  function cidadePerto(S, K, T, e, pisca, af) {   // a camada de perto, em 3 pedaços de 1000 px, na medida do mundo
    for (let k = -1; k <= 3; k++) {
      const i = (k + 3) % 3, im = K.perto[i]; if (!im) continue; const x = k * 1000 - C.x; if (x >= C.vw || x + 1000 <= 0) continue;
      gf.globalAlpha = af; gf.drawImage(im, R(x), T - im.height); gf.globalAlpha = 1;
      if (e > 0 && S.pertoE[i]) { gf.globalCompositeOperation = "lighter"; gf.globalAlpha = Math.min(1, e * (i === 1 ? pisca : 1)) * af; gf.drawImage(S.pertoE[i], R(x), T - im.height); gf.globalAlpha = 1; gf.globalCompositeOperation = "source-over"; }
    }
  }
  function cenarioInfo() {   // para os testes e para quem quiser saber o que está na tela
    const S = CEN.usado || PADRAO;
    return { quero: CEN.quero, id: S.id, pronto: !!(CEN.pronto && CEN.pronto.id === CEN.quero), trocando: CEN.troca > 0, falhou: Object.keys(CEN.falhou), arquivos: S === PADRAO ? [] : ARQ_CENARIO.map(function(n) { return "img/cena/" + S.id + "/" + n + ".png"; }) };
  }

  // ---------- qualidade automática ----------
  // Aparelho fraco (quadros demorando mais de 25 ms): diminui a resolução interna (C.n). Se não melhorou (a tela é de 30 Hz, por
  // exemplo, e a culpa não é nossa), volta ao que era e para de mexer.
  const QL = { max: 4, soma: 0, n: 0, antes: 0, ref: 0, fixo: false };
  function qualidade() {
    const agora = performance.now(), d = agora - QL.antes; QL.antes = agora;
    if (QL.fixo || d > 250 || d <= 0) return;
    QL.soma += d; QL.n++; if (QL.n < 120) return;
    const media = QL.soma / QL.n; QL.soma = 0; QL.n = 0;
    if (QL.ref) { if (media > QL.ref * 0.85) { QL.max++; QL.fixo = true; } QL.ref = 0; }
    else if (media > 25 && !QL.semBrilho) QL.semBrilho = true;   // aparelho apertado: primeiro desliga o brilho (o mais barato de perder)
    else if (media > 25 && C.n > 1) { QL.ref = media; QL.max = C.n - 1; }
  }

  // ---------- medidas e câmera ----------
  function layout() {
    const r = C.area || { x: 0, y: 0, w: Visor.largura, h: Visor.altura };
    // de perto: os bonecos grandes e a base enchendo a tela (em 1280x720 cada pixel de arte vira ~1,8 da tela)
    if (Visor.empe) { C.vw = 360; C.esc = r.w / C.vw; C.vh = Math.round(limitar(r.h / C.esc, 300, 800)); }
    else { C.vh = 310; C.esc = r.h / C.vh; C.vw = Math.ceil(r.w / C.esc); if (C.vw > 780) { C.vw = 780; C.esc = r.w / C.vw; C.vh = Math.ceil(r.h / C.esc); } }
    C.rx = r.x; C.ry = r.y; C.topo = C.vh - CHAO_H;
    C.n = limitar(Math.ceil(C.esc * Visor.escala * Visor.dpr - 0.05), 1, QL.max);
    const w = C.vw * C.n, h = C.vh * C.n;
    if (!tela) { tela = document.createElement("canvas"); g = tela.getContext("2d"); telaF = document.createElement("canvas"); gf = telaF.getContext("2d"); }
    if (tela.width !== w || tela.height !== h) { tela.width = telaF.width = w; tela.height = telaF.height = h; }
  }
  const riscos = []; let entrada = null, critT = -9;   // v15: raios do reforço "tempestade", entrada do chefe e o último número de crítico
  function limitarX() { const max = Math.max(-40, MUNDO.comprimento + 120 - C.vw); C.alvoX = limitar(C.alvoX, -40, max); C.x = limitar(C.x, -40, max); }
  function telaX(x) { return C.rx + (x - C.x) * C.esc; }
  function telaY(y) { return C.ry + y * C.esc; }                 // y em pixels de arte (da vista)
  function mundoX(sx) { return (sx - C.rx) / C.esc + C.x; }
  function arteY(sy) { return (sy - C.ry) / C.esc; }
  function faixaY(p) { return C.topo + A.rua * 0.58 + p * A.rua * 0.026; }           // pé de quem está na rua, pela profundidade
  function pisoSub() { return C.topo + A.piso; }                  // pé de quem está na galeria
  function ceuY(y) { return C.topo + A.rua * 0.58 + y * AY; }               // altura de voo -> pixel
  function olhar(x, rapido) { layout(); C.alvoX = x - C.vw * 0.5; limitarX(); if (rapido) C.x = C.alvoX; C.livre = 0; }
  function rolar(dx) { C.alvoX += dx / C.esc; C.x = C.alvoX; limitarX(); C.livre = 4; }

  // ---------- desenho de um quadro do atlas ----------
  function R(v) { return Math.round(v * C.n) / C.n; }
  function spr(nome, x, y, vira, alfa) {
    const f = Q[nome]; if (!f) return;
    const im = IMG.folhas[f[0]]; x = R(x); y = R(y);
    if (alfa !== undefined && alfa < 1) g.globalAlpha = Math.max(0, alfa);
    if (vira) { g.save(); g.translate(x, y); g.scale(-1, 1); g.drawImage(im, f[1], f[2], f[3], f[4], -f[5], -f[6], f[3], f[4]); g.restore(); }
    else g.drawImage(im, f[1], f[2], f[3], f[4], x - f[5], y - f[6], f[3], f[4]);
    g.globalAlpha = 1;
  }
  // girado/esticado em volta de um ponto do desenho (cx, cy em fração: 0.5, 0.5 = meio)
  function sprGira(nome, x, y, ang, esc, alfa, vira, cx, cy) {
    const f = Q[nome]; if (!f) return;
    g.save(); g.translate(R(x), R(y)); g.rotate(ang || 0); g.scale((vira ? -1 : 1) * (esc || 1), esc || 1);
    if (alfa !== undefined) g.globalAlpha = Math.max(0, alfa);
    g.drawImage(IMG.folhas[f[0]], f[1], f[2], f[3], f[4], -f[3] * (cx === undefined ? 0.5 : cx), -f[4] * (cy === undefined ? 0.5 : cy), f[3], f[4]);
    g.restore(); g.globalAlpha = 1;
  }
  // SOMBRA COM A FORMA DO BONECO: a silhueta dele (folha pequena, preta, feita uma vez) deitada no chão para o lado contrário da luz.
  // Aparelho apertado (QL.semBrilho) fica só com a mancha redonda.
  const SOMB = [];
  function fazSombras() {
    IMG.folhas.forEach(function(im, i) {
      if (!im || i === 0 || i === 3) return;   // só tropa (1) e zumbis (2)
      const c = document.createElement("canvas"); c.width = Math.ceil(im.width / 2); c.height = Math.ceil(im.height / 2); const x = c.getContext("2d");
      x.drawImage(im, 0, 0, c.width, c.height); x.globalCompositeOperation = "source-in"; x.fillStyle = "#0a0620"; x.fillRect(0, 0, c.width, c.height); SOMB[i] = c;
    });
  }
  function sombraDe(nome, x, y, vira, alfa) {
    const f = Q[nome], im = f && SOMB[f[0]]; if (!im || QL.semBrilho) return;
    const d = Math.min(0.25, Math.max(0.05, (C.topo + A.rua + 1 - y) / f[4]));   // nunca passa da beirada da rua
    g.save(); g.transform(vira ? -1 : 1, 0, -0.5, -d, R(x), R(y)); g.globalAlpha = (alfa === undefined ? 1 : alfa) * 0.36; g.imageSmoothingEnabled = true;
    g.drawImage(im, f[1] / 2, f[2] / 2, f[3] / 2, f[4] / 2, -f[5], -f[6], f[3], f[4]); g.restore(); g.imageSmoothingEnabled = false; g.globalAlpha = 1;
  }
  function clarear(nome, x, y, vira, forca) { g.globalCompositeOperation = "lighter"; spr(nome, x, y, vira, forca); g.globalCompositeOperation = "source-over"; }
  function sombra(x, y, rx) { g.fillStyle = "rgba(14,9,30,0.38)"; g.beginPath(); g.ellipse(R(x), R(y), rx, Math.max(2, rx * 0.2), 0, 0, 6.3); g.fill(); }
  function px(x, y, w, h, cor) { g.fillStyle = cor; g.fillRect(R(x), R(y), w, h); }
  function barra(x, y, w, k, cor) { px(x - w / 2 - 1, y - 1, w + 2, 4, "#150e2a"); px(x - w / 2, y, w, 2, "#3a2c52"); px(x - w / 2, y, Math.max(0, Math.round(w * limitar(k, 0, 1))), 2, cor); }
  function luz(x, y, r, cor, f) { luzes.push({ x: x, y: y, r: r, cor: cor, f: f === undefined ? 1 : f }); }

  // ---------- fundo ----------
  // DUAS telas: telaF (céu, cidade de longe, do meio e de perto, já tingidas pelo clima) e tela (rua, subsolo, base, tropa, zumbis).
  // Só a "tela" recebe o escuro que as luzes furam (escurecer): assim o céu e os neons não apagam junto.
  function ladrilha(c, im, desloc, y, h) {   // h = só as primeiras h linhas da imagem
    if (!im) return; const w = im.width; let x = -(((desloc % w) + w) % w);
    for (; x < C.vw; x += w) { if (h) c.drawImage(im, 0, 0, w, h, R(x), y, w, h); else c.drawImage(im, R(x), y); }
  }
  function tingir(im, cor, alfa) {
    if (!im || alfa <= 0) return im;
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d");
    x.drawImage(im, 0, 0); x.globalCompositeOperation = "source-atop"; x.fillStyle = "rgba(" + cor + "," + alfa + ")"; x.fillRect(0, 0, c.width, c.height);
    return c;
  }
  function camadas(cl, S) {   // as camadas do cenário tingidas para o clima da vez (refeitas só quando o clima ou o cenário muda)
    S = S || PADRAO; const chave = cl.nome + "|" + S.id;
    if (TINTA.nome === chave) return TINTA;
    TINTA = { nome: chave, longe: tingir(S.longe, cl.ar, cl.arL), meio: tingir(S.meio, cl.ar, cl.arM), perto: S.perto.map(function(im) { return tingir(im, cl.veu, cl.a * 0.8); }) };
    return TINTA;
  }
  function aceso(c, im, desloc, y, alfa) { if (!im || alfa <= 0) return; c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, alfa); ladrilha(c, im, desloc, y); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; }
  function fundoLonge(cl) {
    const S = cenarioDaVez();
    if (S !== CEN.usado) {   // mudou o que está na tela: se foi o cenário que chegou depois (mesma fase), entra aos poucos por cima do anterior
      if (CEN.usado && !CEN.faseNova && TINTA.longe) { CEN.velho = { S: CEN.usado, K: TINTA }; CEN.troca = 1; }
      CEN.usado = S;
    }
    CEN.faseNova = false;
    const T = C.topo, K = camadas(cl, S), ceu = IMG[cl.ceu] || IMG.ceu, hc = ceu ? ceu.height : A.ceu;
    gf.fillStyle = "#0e0830"; gf.fillRect(-8, -8, C.vw + 16, C.vh + 16);
    if (ceu) { const sx = Math.max(0, Math.min(ceu.width - C.vw, (ceu.width - C.vw) / 2 + C.x * 0.02)); gf.drawImage(ceu, R(-sx), T - hc + 2); }
    if (raio.f > 0) {   // relâmpago: o céu clareia e o risco aparece
      const cor = cl.corRaio || "200,220,255";
      gf.globalCompositeOperation = "lighter"; gf.fillStyle = "rgba(" + cor + "," + (raio.f * 0.3).toFixed(3) + ")"; gf.fillRect(0, 0, C.vw, T);
      if (raio.t < 0.2 && raio.pts) {
        gf.lineJoin = "miter"; gf.beginPath(); raio.pts.forEach(function(p, i) { if (i) gf.lineTo(p[0], p[1]); else gf.moveTo(p[0], p[1]); });
        gf.strokeStyle = "rgba(" + cor + ",0.45)"; gf.lineWidth = 5; gf.stroke(); gf.strokeStyle = "#ffffff"; gf.lineWidth = 1.5; gf.stroke();
      }
      gf.globalCompositeOperation = "source-over";
    }
    longe.t -= DT;   // a guerra não é só aqui: de vez em quando um clarão acende o céu atrás dos prédios
    if (longe.t <= 0) { longe.t = aleatorio(1.8, 5.5); longe.x = Math.random(); longe.f = 1; longe.cor = Math.random() < 0.72 ? "255,170,90" : "150,255,170"; }
    if (longe.f > 0) {
      const rl = 80 + 50 * longe.f; gf.globalCompositeOperation = "lighter"; gf.globalAlpha = Math.min(1, longe.f * (0.45 + 0.4 * cl.e));
      gf.drawImage(manchaImg(longe.cor), longe.x * C.vw - rl, T - 40 - rl * 0.6, rl * 2, rl * 1.2); gf.globalAlpha = 1; gf.globalCompositeOperation = "source-over";
      longe.f -= DT * 3;
    }
    ceuVivo(cl, T);
    const e = cl.e * (0.92 + 0.08 * Math.sin(tempo * 2.3)); let af = 1;
    if (CEN.troca > 0) { CEN.troca -= DT / 0.5; af = 1 - Math.max(0, CEN.troca); if (CEN.troca <= 0) CEN.velho = null; }
    if (CEN.velho) cidadeLonge(CEN.velho.S, CEN.velho.K, T, e, 1);
    cidadeLonge(S, K, T, e, af); gf.globalAlpha = 1;
    if (cl.chuva) {   // chuva de longe: mais fina e mais lenta (dá fundo)
      const n = Math.round(26 * cl.chuva * C.vw / 640); gf.strokeStyle = "rgba(170,190,240,0.2)"; gf.lineWidth = 1; gf.beginPath();
      for (let i = 0; i < n; i++) { const L = C.vw + 40, x = ((i * 97.3 - tempo * 70) % L + L) % L - 20, y = (i * 53.7 + tempo * (300 + (i % 5) * 40)) % (T + 20) - 10; gf.moveTo(x, y); gf.lineTo(x + 1.6, y - 7); }
      gf.stroke();
    }
    const pisca = Math.sin(tempo * 31) > 0.95 || Math.sin(tempo * 7.3 + 1) > 0.985 ? 0.45 : 1;   // um neon com mau contato
    if (CEN.velho) cidadePerto(CEN.velho.S, CEN.velho.K, T, e, pisca, 1);
    cidadePerto(S, K, T, e, pisca, af);
  }
  // CÉU VIVO: holofotes varrendo as nuvens, um avião com a luz piscando e, de vez em quando, tiros traçantes subindo de longe
  const tracos = []; let tracoT = 3;
  function ceuVivo(cl, T) {
    if (cl.e >= 0.6 && !QL.semBrilho) {
      gf.globalCompositeOperation = "lighter";
      for (let i = 0; i < 2; i++) {
        const x = ((i ? 0.78 : 0.2) * 1500 - C.x * 0.1) % (C.vw + 300), a = -Math.PI / 2 + (i ? -0.2 : 0.25) + Math.sin(tempo * (i ? 0.31 : 0.23) + i * 2) * 0.42, L = 330, y = T - 40;
        const gr = gf.createLinearGradient(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L); gr.addColorStop(0, "rgba(190,205,255,0.2)"); gr.addColorStop(1, "rgba(190,205,255,0)");
        gf.fillStyle = gr; gf.beginPath(); gf.moveTo(x - 2, y); gf.lineTo(x + Math.cos(a - 0.05) * L, y + Math.sin(a - 0.05) * L); gf.lineTo(x + Math.cos(a + 0.05) * L, y + Math.sin(a + 0.05) * L); gf.lineTo(x + 2, y); gf.closePath(); gf.fill();
      }
      gf.globalCompositeOperation = "source-over";
    }
    if (!cl.chuva) {
      const L = C.vw + 260, ax = L - ((tempo * 17 + 90) % L) - 60, ay = Math.max(16, T - 150) + Math.sin(tempo * 0.3) * 3;
      gf.fillStyle = "#1a1238"; gf.fillRect(R(ax), R(ay), 9, 2); gf.fillRect(R(ax + 7), R(ay - 2), 2, 2); gf.fillRect(R(ax + 3), R(ay + 1), 3, 2); gf.fillStyle = tempo % 1.2 < 0.16 ? "#ffffff" : "#ff5a4a"; gf.fillRect(R(ax - 1), R(ay), 1, 1);
    }
    tracoT -= DT;
    if (tracoT <= 0) { tracoT = aleatorio(3, 8); const x = Math.random() * C.vw, v = aleatorio(-0.5, 0.5), verde = Math.random() < 0.3; for (let k = 0; k < 7; k++) tracos.push({ x: x, y: T - 50, vx: v * 130 + aleatorio(-4, 4), vy: -130, t: -k * 0.09, cor: verde ? "#9dffb0" : "#ffb45a" }); }
    for (let i = tracos.length - 1; i >= 0; i--) { const p = tracos[i]; p.t += DT; if (p.t < 0) continue; if (p.t > 1.5) { tracos.splice(i, 1); continue; } p.x += p.vx * DT; p.y += p.vy * DT; p.vy += 26 * DT; gf.globalAlpha = 1 - p.t / 1.5; gf.fillStyle = p.cor; gf.fillRect(R(p.x), R(p.y), 1, 2); }
    gf.globalAlpha = 1;
  }
  function fundoPerto() {
    const T = C.topo, S = CEN.usado || PADRAO, chao = S.chao || IMG.chao;
    const h = IMG.mina ? A.rua : chao.height;   // com a mina nova só a rua sai do chão antigo
    if (CEN.velho && (CEN.velho.S.chao || IMG.chao) !== chao) { ladrilha(g, CEN.velho.S.chao || IMG.chao, C.x, T, h); g.globalAlpha = 1 - Math.max(0, CEN.troca); ladrilha(g, chao, C.x, T, h); g.globalAlpha = 1; }
    else ladrilha(g, chao, C.x, T, h);
    ladrilha(g, IMG.rua_d, C.x, T);
    espelho(CL);
    if (IMG.mina) { ladrilha(g, IMG.mina_f, C.x * 0.55, T + A.rua); ladrilha(g, IMG.mina, C.x, T + A.rua); luzesMina(T + A.rua); }
    if (IMG.bunker) { const bx = A.bunker - C.x; if (bx < C.vw && bx + IMG.bunker.width > 0) g.drawImage(IMG.bunker, R(bx), T + A.rua); }
  }
  // REFLEXO NO ASFALTO: o que brilha na cidade (a mesma imagem pequena do BRILHO, do quadro anterior) de cabeça para baixo na rua; na chuva ele fica forte e ondula.
  function espelho(cl) {
    if (QL.semBrilho || !brCv || brCv.width < 8) return;
    const T = C.topo, n = 8, hs = 9, f = cl.chuva ? 0.85 : 0.16 + 0.3 * cl.e;
    g.globalCompositeOperation = "lighter"; g.imageSmoothingEnabled = true;
    for (let i = 0; i < n; i++) {
      const sy = (T - (i + 1) * hs) / 2; if (sy < 0) break;
      g.save(); g.globalAlpha = f * (1 - i / (n + 1)); g.translate(cl.chuva ? Math.sin(tempo * 2.4 + i * 1.3) * (0.6 + i * 0.3) : 0, T + 10 + i * hs + hs); g.scale(1, -1);
      g.drawImage(brCv, 0, sy, brCv.width, hs / 2, 0, 0, C.vw, hs); g.restore();
    }
    g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.globalCompositeOperation = "source-over";
  }
  const COR_MINA = ["255,206,110", "70,190,255", "190,110,255", "80,255,180", "110,255,140", "255,200,80"];
  function luzesMina(y) {
    const M = ATLAS.mina, w = M.larg, k0 = Math.floor((C.x - 80) / w); if (!IMG.mina) return;
    for (let k = k0; k <= k0 + 1 + Math.ceil(C.vw / w); k++) M.luzes.forEach(function(l, i) {
      const wx = k * w + l[0], x = wx - C.x; if (x < -70 || x > C.vw + 70 || (IMG.bunker && wx > A.bunker - 10 && wx < A.bunker + IMG.bunker.width)) return;
      luz(x, y + l[1], l[2], COR_MINA[l[3]], l[3] === 0 ? 0.62 + 0.07 * Math.sin(tempo * 9 + i) + 0.05 * Math.sin(tempo * 23 + i * 3) : 0.3 + 0.12 * Math.sin(tempo * 1.6 + i * 1.7));
      if (l[3] === 4 && Math.random() < DT * 0.8) grao(wx + aleatorio(-6, 6), y + 62, 0, 20, "#8dffb4", 0.55, 1, 160, true);   // pingo de gosma
      if (l[3] > 0 && l[3] < 4 && Math.random() < DT * 0.5) grao(wx + aleatorio(-10, 10), y + l[1], aleatorio(-3, 3), -aleatorio(4, 12), ["", "#a4f4ff", "#e6baff", "#b4ffdc"][l[3]], 1.6, 1, -2, true);   // faísca que sobe do cristal
    });
  }
  // ---------- luz: manchas prontas (mais rápido que fazer um degradê por luz) ----------
  function manchaImg(cor) {
    let m = MANCHAS[cor]; if (m) return m;
    m = MANCHAS[cor] = document.createElement("canvas"); m.width = m.height = 64; const x = m.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(" + cor + ",0.55)"); gr.addColorStop(0.4, "rgba(" + cor + ",0.2)"); gr.addColorStop(1, "rgba(" + cor + ",0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return m;
  }
  function furoImg() {
    if (FURO) return FURO;
    FURO = document.createElement("canvas"); FURO.width = FURO.height = 64; const x = FURO.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.45, "rgba(255,255,255,0.8)"); gr.addColorStop(0.75, "rgba(255,255,255,0.3)"); gr.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    return FURO;
  }
  function foco(x, y, rx, ry, f) { focos.push(x, y, rx, ry, f); }   // luz parada: só fura o escuro
  // postes da rua acesos (um pisca, um está queimado): clareiam a calçada e ganham cone de luz
  function postes(cl) {
    if (cl.a < 0.1) return;
    const hp = IMG.perto[0] ? IMG.perto[0].height : 200, dc = typeof CENARIOS !== "undefined" && CEN.usado && CENARIOS[CEN.usado.id], cor = (dc && dc.poste) || "255,242,176";
    A.postes.forEach(function(p, i) {
      if (i % 5 === 3) return;
      const x = p[0] - C.x; if (x < -150 || x > C.vw + 150) return;
      const f = i % 3 === 1 && Math.sin(tempo * 17 + i * 5) > 0.82 ? 0.3 : 1, y = C.topo - hp + p[1] + 3;
      foco(x, y + 50, 78, 96, 0.7 * f); foco(x, faixaY(-5), 130, 42, 0.85 * f);
      luz(x, y, 13, cor, f * cl.e); conesL.push(x, y, f);
    });
  }
  // holofotes do muro: o campo de tiro e a base ficam claros; o resto fica no escuro (os zumbis saem de lá)
  function focosBase(cl, B) {
    if (cl.a < 0.1) return;
    const m = Batalha.muroFrente(), mx = m.x - C.x, y = faixaY(0);
    foco(mx + 160, y - 26, 330, 140, 0.8); foco(mx - 90, y - 34, 220, 150, 0.62);
    BASE.forEach(function(b) { const x = b[1] - C.x; if (x > -200 && x < C.vw + 200 && b[1] < m.x) foco(x, C.topo + 6, 150, 120, 0.45); });
  }
  function listaFeixes(B) {   // holofote das torres varrendo o campo dos zumbis (só as torres atrás do muro da frente)
    const frente = Batalha.muroFrente().x, y0 = C.topo + 7 - 86, l = [];
    BASE.forEach(function(b, i) { if (b[0] !== "torre" || b[1] > frente) return; const x = b[1] + 24 - C.x; if (x < -400 || x > C.vw + 60) return; l.push({ x: x, y: y0, ang: 0.36 + Math.sin(tempo * 0.7 + i) * 0.13 }); });
    return l;
  }
  function desenhaFeixes(c, l, alfa) {
    l.forEach(function(f) {
      const L = 380, a1 = f.ang - 0.075, a2 = f.ang + 0.075;
      const gr = c.createLinearGradient(f.x, f.y, f.x + Math.cos(f.ang) * L, f.y + Math.sin(f.ang) * L); gr.addColorStop(0, "rgba(" + COR_LUZ + "," + alfa + ")"); gr.addColorStop(1, "rgba(" + COR_LUZ + ",0)");
      c.fillStyle = gr; c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x + Math.cos(a1) * L, f.y + Math.sin(a1) * L); c.lineTo(f.x + Math.cos(a2) * L, f.y + Math.sin(a2) * L); c.closePath(); c.fill();
    });
  }
  // O ESCURO: um véu da cor da noite por cima da rua e de quem está nela, FURADO por cada luz (postes, holofotes, tiros, explosões).
  // No mesmo véu (um desenho só por quadro, na resolução da arte: barato) vão a névoa e a cor do clima.
  function escurecer(cl, feixes) {
    const a = cl.a * (1 - raio.f * 0.8);
    if (a >= 0.02 || cl.cor || cl.nevoa) {
      const w = Math.ceil(C.vw), h = Math.ceil(C.topo + A.rua);
      if (!veuCv) { veuCv = document.createElement("canvas"); gv = veuCv.getContext("2d"); }
      if (veuCv.width !== w || veuCv.height !== h) { veuCv.width = w; veuCv.height = h; }
      gv.globalCompositeOperation = "source-over"; gv.globalAlpha = 1; gv.clearRect(0, 0, w, h);
      if (a >= 0.02) {
        gv.fillStyle = "rgba(" + cl.veu + "," + a.toFixed(3) + ")"; gv.fillRect(0, 0, w, h);
        gv.globalCompositeOperation = "destination-out";
        const F = furoImg();
        for (let i = 0; i < focos.length; i += 5) { gv.globalAlpha = focos[i + 4]; gv.drawImage(F, focos[i] - focos[i + 2], focos[i + 1] - focos[i + 3], focos[i + 2] * 2, focos[i + 3] * 2); }
        const fura = function(l) { const r = l.r * 2.3; gv.globalAlpha = Math.min(1, l.f * 1.2); gv.drawImage(F, l.x - r, l.y - r, r * 2, r * 2); };
        luzes.forEach(fura); luzesFx.forEach(fura);
        gv.globalAlpha = 1; if (feixes) desenhaFeixes(gv, feixes, 0.85);
        gv.globalCompositeOperation = "source-over";
      }
      if (cl.nevoa) {   // bancos de névoa andando devagar por cima da rua
        const m = manchaImg(cl.corNevoa || "214,222,240");
        for (let i = 0; i < 6; i++) {
          const wn = 520 + (i * 67) % 200, L = C.vw + wn * 2, x = ((i * 310 + tempo * (5 + (i % 3) * 4) - C.x * (i % 2 ? 1 : 0.8)) % L + L) % L - wn, y = C.topo + (i % 2 ? 56 : 14) + (i * 13) % 20;
          gv.globalAlpha = cl.nevoa * (i % 2 ? 0.3 : 0.4); gv.drawImage(m, x - wn / 2, y - 36, wn, 72);
        }
        gv.globalAlpha = 1;
      }
      if (cl.cor) { gv.globalCompositeOperation = "destination-over"; gv.fillStyle = "rgba(" + cl.ar + "," + cl.cor + ")"; gv.fillRect(0, 0, w, h); gv.globalCompositeOperation = "source-over"; }   // a cor do ar, por baixo do véu
      g.globalCompositeOperation = "source-atop"; g.drawImage(veuCv, 0, 0); g.globalCompositeOperation = "source-over";   // sem suavizar: a luz fica em quadradinhos do tamanho do pixel da arte (e é mais leve)
    }
    focos.length = 0;
  }
  function passoRaio(cl, dt) {
    if (!cl.raio) { raio.f = 0; return; }
    raio.espera -= dt * cl.raio; raio.t += dt;
    if (raio.espera <= 0) {
      raio.espera = aleatorio(5, 12); raio.t = 0;
      let x = aleatorio(C.vw * 0.12, C.vw * 0.9), y = 0; raio.pts = [[x, 0]];
      while (y < C.topo - 40) { y += aleatorio(10, 26); x += aleatorio(-16, 16); raio.pts.push([x, y]); }
      Som.tocar("trovao"); C.tremor = Math.max(C.tremor, 0.12);
    }
    raio.f = raio.t < 0.08 ? 1 : raio.t < 0.16 ? 0.25 : raio.t < 0.24 ? 0.8 : Math.max(0, 0.8 - (raio.t - 0.24) * 2.2);
  }
  function chuvaPerto(cl, dt) {
    const n = Math.round(46 * cl.chuva * C.vw / 640), T = C.topo;
    while (gotas.length < n) gotas.push({ x: Math.random() * (C.vw + 80), y: Math.random() * (T + A.rua), v: aleatorio(460, 620), fim: T + aleatorio(12, A.rua - 4) });
    if (gotas.length > n) gotas.length = n;
    g.strokeStyle = "rgba(200,218,255,0.5)"; g.lineWidth = 1; g.beginPath();
    gotas.forEach(function(d) {
      d.y += d.v * dt; d.x -= d.v * 0.2 * dt;
      if (d.y >= d.fim) { if (pingos.length < 70) pingos.push({ x: d.x, y: d.fim, t: 0 }); d.x = Math.random() * (C.vw + 80); d.y = -aleatorio(10, 60); d.v = aleatorio(460, 620); d.fim = T + aleatorio(12, A.rua - 4); return; }
      g.moveTo(d.x, d.y); g.lineTo(d.x + 2.4, d.y - 12);
    });
    g.stroke(); g.fillStyle = "rgba(214,228,255,0.65)";
    for (let i = pingos.length - 1; i >= 0; i--) { const p = pingos[i]; p.t += dt; if (p.t > 0.2) { pingos.splice(i, 1); continue; } const k = p.t < 0.1 ? 1 : 2; g.fillRect(R(p.x - k - 1), R(p.y - k), 1, 1); g.fillRect(R(p.x + k), R(p.y - k), 1, 1); g.fillRect(R(p.x - 1), R(p.y), 2, 1); }
  }
  function poNoAr(cl) {   // poeira/brasas boiando na luz
    const cor = cl.corPo || "255,214,150"; g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 16; i++) {
      const x = ((i * 131.7 + tempo * (7 + (i % 4) * 3) - C.x * 0.6) % (C.vw + 20) + C.vw + 20) % (C.vw + 20) - 10, y = C.topo + 66 - (i * 71.3 + tempo * (8 + (i % 3) * 5)) % 200;
      g.fillStyle = "rgba(" + cor + "," + (cl.po * (0.28 + 0.24 * Math.sin(tempo * 2 + i * 1.9))).toFixed(3) + ")"; g.fillRect(R(x), R(y), 1 + (i % 3 === 0 ? 1 : 0), 1);
    }
    g.globalCompositeOperation = "source-over";
  }
  // ---------- a base: construções na calçada do fundo, luzes piscando e os holofotes das torres ----------
  function base(B) {
    const y = C.topo + 7, pisca = Math.floor(tempo * 1.6) % 2 === 0, LZ = ATLAS.base || {};
    BASE.forEach(function(b) {
      const x = b[1] - C.x; if (x < -130 || x > C.vw + 130) return;
      spr("nb_" + b[0] + "_" + PINT, x, y);
      (LZ[b[0]] || []).forEach(function(l) {   // [x, y, raio, tipo, força]: 0 lâmpada e 4 foco (cor escolhida) · 1 vermelha piscando · 2 janela azul · 3 verde piscando
        if (l[3] === 1) { if (pisca) luz(x + l[0], y + l[1], l[2], "255,80,60", l[4]); }
        else if (l[3] === 2) luz(x + l[0], y + l[1], l[2], "120,230,255", l[4]);
        else if (l[3] === 3) { if (!pisca) luz(x + l[0], y + l[1], l[2], "93,255,176", l[4]); }
        else luz(x + l[0], y + l[1], l[2], COR_LUZ, l[4]);
      });
    });
  }
  // ---------- morteiro do comandante: fica logo atrás do muro da frente; quem atira é o jogador ----------
  function morteiro(B, lista) {
    const wx = Batalha.muroFrente().x - Batalha.MORT_X, x = wx - C.x; if (x < -80 || x > C.vw + 80) return;
    const y = faixaY(-3), mt = B.morteiro, d = MUNDO.morteiro, rec = mt.rec || d.recarga, tiro = mt.cd > rec - 0.12;
    lista.push({ y: y, f: function() {
      sombra(x, y + 1, 30);
      spr("b_morteiro_" + (tiro ? 1 : 0), x, y + 2 + (tiro ? 1 : 0));
      if (tiro) luz(x + 16, y - 46, 34, "255,200,120", 0.9);
      if (B.estado === "batalha") barra(x - 4, y + 6, 30, 1 - Math.max(0, mt.cd) / rec, mt.cd > 0 ? "#ffd23f" : "#5dffb0");
    } });
  }

  // ---------- muros ----------
  function muros(B, lista) {
    B.muros.forEach(function(m) {
      const x = m.x - C.x; if (x < -80 || x > C.vw + 80) return;
      const y = C.topo + A.rua - 5, k = m.vida / m.max, tp = m.i + 1;
      lista.push({ y: y + 40, f: function() {
        if (!m.vivo) { spr("entulho" + tp, x, y - 2); return; }
        const tre = m.golpe > 0 ? (Math.random() < 0.5 ? 1 : -1) : 0;
        g.fillStyle = "rgba(10,6,32,0.3)"; g.beginPath(); g.moveTo(R(x + 26), R(y - 44)); g.lineTo(R(x + 74), R(y - 38)); g.lineTo(R(x + 62), R(y + 4)); g.lineTo(R(x - 4), R(y + 4)); g.closePath(); g.fill();   // a sombra do muro atravessada na rua
        spr("muro" + tp + "_" + (k > 0.66 ? 0 : k > 0.33 ? 1 : 2), x + tre, y);
        if (k > 1.001) spr("d_reforco", x + tre, y, false, 0.92);
        if (m.golpe > 0) clarear("muro" + tp + "_0", x + tre, y, false, 0.35);
        if (m === Batalha.muroFrente() || k < 1) barra(x + 2, y - 104, 40, k, k > 0.5 ? "#5dffb0" : k > 0.25 ? "#ffd23f" : "#ff4f6a");   // na cara do muro (em cima dele ficam as metralhadoras)
      } });
    });
  }

  // ---------- subsolo: fábricas e escavadores ----------
  function fabricas(B) {
    const y = pisoSub();
    B.fabricas.forEach(function(f) {
      const x = f.x - C.x; if (x < -90 || x > C.vw + 90) return;
      if (f.viva) {
        f.caiu = false;
        const tre = f.anima > 0 ? (Math.random() < 0.5 ? 1 : -1) : 0, q = B.estado === "batalha" ? Math.floor(tempo * 7 + f.i * 3) % 8 : 0;
        spr("fab_" + q, x + tre, y);
        if (q === 4) { luz(x - 5, y - 26, 46, "255,200,90", 0.9); if (x > -20 && x < C.vw + 20 && Math.random() < 0.5) faiscas(f.x - 5, y - 26, 3, true); }
        else if (q === 5) luz(x - 5, y - 26, 30, "255,200,90", 0.5);
        luz(x + 62, y - 20, 22, "255,210,90", 0.3);
        if (f.anima > 0) { clarear("fab_0", x + tre, y, false, 0.3); if (Math.random() < 0.3) faiscas(f.x + aleatorio(-40, 40), y - 20 - Math.random() * 40, 2, true); }
        if (f.vida < f.max) barra(x, y + 5, 60, f.vida / f.max, "#ffd23f");
        if (!B.versus && B.estado === "batalha") {
          if (f.carga >= 1) {   // barra de ouro pronta: pula e brilha até o jogador tocar
            const sy = y - 110 - Math.abs(Math.sin(tempo * 5 + f.i)) * 8;
            luz(x, sy, 54, "255,214,90", 0.6 + Math.sin(tempo * 8) * 0.2);
            px(x - 13, sy - 12, 26, 8, "#2a1800"); px(x - 18, sy - 5, 36, 16, "#2a1800");   // contorno do lingote
            px(x - 11, sy - 10, 22, 6, "#fff3a8"); px(x - 16, sy - 4, 32, 8, "#ffcc33"); px(x - 16, sy + 4, 32, 5, "#c98a12"); px(x - 13, sy - 2, 8, 3, "#fff8d0");
          } else { px(x - 17, y - 97, 34, 6, "#2a1800"); px(x - 16, y - 96, Math.round(32 * f.carga), 4, "#ffcc33"); }
        }
      } else if (f.caiu) spr("fab_q", x, y);
      else {   // galpão vazio: cavaletes e a planta da prensa; brilha quando dá para pagar
        const custo = Batalha.custoFabrica(), da = custo !== null && B.recursos >= custo && (B.estado === "batalha" || B.estado === "preparando");
        spr("fab_vaga", x, y, false, da ? 1 : 0.6);
        if (da) { luz(x, y - 38, 40, "79,216,255", 0.25 + Math.sin(tempo * 5) * 0.12); const sy = y - 76 - Math.abs(Math.sin(tempo * 5)) * 5; px(x - 2, sy - 7, 4, 14, "#ffe066"); px(x - 7, sy - 2, 14, 4, "#ffe066"); }
      }
    });
    defesaTunel(B, y);
  }
  // defesa das fábricas: CARGAS (luzes âmbar no teto do túnel; apagam enquanto recarregam) e SENTINELAS (a torreta de tripé, na boca do túnel)
  function defesaTunel(B, y) {
    const porta = Batalha.portaGaleria(); if (porta === null) return;
    if (B.estado === "batalha") {
      const pronta = B.galeria.cd <= 0, yT = C.topo + A.rua + 15;
      for (let k = 0; k < 10; k++) {
        const lx = porta + 34 + k * 64 - C.x; if (lx < -8 || lx > C.vw + 8) continue;
        px(lx - 2, yT - 1, 5, 5, "#1a1030"); px(lx - 1, yT, 3, 3, pronta ? ((Math.floor(tempo * 4) + k) % 5 ? "#ffb020" : "#fff3a8") : "#4a3f55");
        if (pronta) luz(lx, yT + 1, 11, "255,190,80", 0.4);
      }
    }
    const V = VEIC.torreta;
    B.guardas.forEach(function(gd) {
      const wx = Batalha.guardaX(gd); if (wx === null) return; const x = wx - C.x; if (x < -70 || x > C.vw + 70) return;
      const atira = gd.tiro > 0, mira = gd.alvoX !== null;
      g.save(); g.translate(R(x), R(y)); g.scale(0.74, 0.74); spr("nd_torreta_b", 0, 2); spr("nd_torreta_a0", atira ? -2 : 0, 2); g.restore();
      if (V && atira) { fogoBoca(x + V.boca[0] * 0.74, y + V.boca[1] * 0.74, 1, 0.5); luz(x + V.boca[0] * 0.74, y + V.boca[1] * 0.74, 22, "255,190,100", 0.8); }
      px(x - 3, y - 30, 3, 3, "#1a1030"); px(x - 2, y - 29, 1, 1, mira ? "#ff6a5a" : "#5dffb0"); luz(x - 2, y - 29, 10, mira ? "255,90,70" : "90,255,170", 0.5);   // sensor: verde parado, vermelho com alvo
    });
  }

  // ---------- esquadrões ----------
  // onde a chapa da metralhadora pisa no muro: a de perto na fileira da frente, a outra duas fileiras para o fundo (x no mundo, y na arte)
  function topoXY(x, faixa) { return { x: x + (faixa ? 1 : 9), y: C.topo + A.rua - 5 - (faixa ? 113 : 136) }; }
  function topoPos(e) { return topoXY(e.x, e.faixa); }
  function esquadrao(B, uid) { for (let i = 0; i < B.esquadroes.length; i++) if (B.esquadroes[i].uid === uid) return B.esquadroes[i]; return null; }
  function sprPe(nome, x, y, ang, alfa, vira) { const f = Q[nome]; if (f) sprGira(nome, x, y, ang, 1, alfa, vira, f[5] / f[3], f[6] / f[4]); }   // girado em volta do pé
  // metralhadora automática no alto do muro: gira sozinha para o zumbi em que atira; a ponta do cano vai ficando em brasa
  function torretaMuro(e, m, lista) {
    const P = topoPos(e), x = P.x - C.x; if (x < -120 || x > C.vw + 120 || !m.vivo) return;
    lista.push({ y: C.topo + A.rua + 36 + e.faixa, f: function() {
      const T = ATLAS.torreta, py = P.y - 25;   // o pivô da arma
      const alvo = m.mira > 0 && m.alvoX ? Math.atan2(faixaY(2) - 26 * (m.alvoT || 1) - py, Math.max(30, m.alvoX - P.x)) * 57.3 : 15 + Math.sin(tempo * 0.7 + e.uid) * 9;   // parada, varre o campo devagar
      m.angV = m.angV === undefined ? alvo : m.angV + (alvo - m.angV) * Math.min(1, DT * 10);
      let i = 0; for (let k = 1; k < T.ang.length; k++) if (Math.abs(T.ang[k] - m.angV) < Math.abs(T.ang[i] - m.angV)) i = k;
      m.angI = i; if (m.coiceV > 0) m.coiceV -= DT * 14;
      const c = m.quente > 0 ? (m.quente > 1 ? 3 : 2) : m.calor > 0.8 ? 3 : m.calor > 0.55 ? 2 : m.calor > 0.3 ? 1 : 0;
      const a = T.ang[i] / 57.3, co = m.coiceV > 0.5 ? 2 : m.coiceV > 0 ? 1 : 0, b = T.boca[i];
      spr("t_base", x, P.y);
      spr("t_arma_" + i + "_" + c, x - Math.round(Math.cos(a) * co), py - Math.round(Math.sin(a) * co));
      if (m.coiceV > 0.4) { fogoBoca(x + b[0], py + b[1], 1, (1 - m.coiceV) / 0.6, false, a); luz(x + b[0], py + b[1], 26, "255,190,100", 0.8); }
      if (c >= 2) luz(x + b[0] - 5, py + b[1], 8 + c * 2, "255,70,40", 0.45 + (c - 2) * 0.3);
      if (m.quente > 0 && Math.random() < 0.3) fumaca(P.x + b[0] - 4, py + b[1] - 4, true);   // esperando esfriar: sai vapor da ponta
    } });
  }
  // arame farpado deitado ao longo da rua: dois rolos (um no fundo, um na frente); os zumbis atravessam por dentro, entre um e outro
  function arameDeitado(e, m, lista) {
    const xm = e.x + m.dx + 40, x = xm - C.x; if (x < -130 || x > C.vw + 130) return;
    const k = m.vida / m.max, q = "arame_" + (k > 0.6 ? 0 : k > 0.28 ? 1 : 2), alfa = m.vivo ? 1 : Math.max(0, (m.morto === undefined ? 0.8 : m.morto) / 0.8);
    const B = Batalha.B, preso = m.vivo && B.zumbis.some(function(z) { return z.vivo && !z.sub && z.x > xm - 70 && z.x < xm + 70; });
    if (preso && Math.random() < 0.12) { const z = B.zumbis.filter(function(o) { return o.vivo && !o.sub && o.x > xm - 70 && o.x < xm + 70; })[0]; if (z) faiscas(z.x + aleatorio(-10, 10), faixaY(z.p) - aleatorio(6, 22), 2); }
    [-9, 8].forEach(function(p, i) {
      const y = faixaY(p);
      lista.push({ y: y + 0.5, f: function() {
        const treme = preso ? Math.round(Math.sin(tempo * 38 + i * 2.1)) : 0;
        sombra(x + (i ? -4 : 4), y + 2, 74);
        spr(q, x + (i ? -4 : 4) + treme, y + 2, i === 1, alfa);
        if (i === 1 && m.vivo && k < 1) barra(x, faixaY(-9) - 34, 30, k, "#c8c6e0");
      } });
    });
  }
  // clarão na boca do cano, em quadros desenhados (k = 0..1: do estalo ao fiapo de fumaça); d = 1 atirando para a direita, -1 para a esquerda
  function fogoBoca(x, y, d, k, grande, ang) {
    const pre = grande ? "bocag_" : "boca_", n = nq(pre), nome = pre + Math.min(n - 1, Math.floor(limitar(k, 0, 0.999) * n)), f = Q[nome]; if (!f) return;
    sprGira(nome, x, y, ang || 0, 1, 1, d < 0, f[5] / f[3], f[6] / f[4]);
  }
  function falando(uid, k) { for (let i = 0; i < falas.length; i++) if (falas[i].uid === uid && falas[i].k === k && falas[i].t < 2.1) return true; return false; }
  // soldado no estilo definitivo: o quadro sai do estado do motor (correndo, jogando granada, recarregando, atirando, falando, parado)
  function soldadoNovo(e, m, id, a, x, y, vira, morrendo, alfa) {
    const pre = "n_" + id + "_", P = NOVO[id], d = vira ? -1 : 1;
    if (morrendo) {
      if (m.atropelado) sprPe(pre + "m0", x - 2, y - 1, -1.45, alfa * 0.9, vira);   // derrubado pela horda: some no meio da poeira
      else sprPe(pre + "m0", x - 3, y - 1 + (1 - alfa) * 3, -(1 - alfa) * 1.5, alfa, vira);
      return;
    }
    if (m.tiroV > 0) m.tiroV -= DT / 0.22;
    if (m.pisado > 0) {   // um zumbi passou por cima: cai e levanta (se aguentou)
      sombra(x - 2, y + 1, 16); sprPe(pre + "m0", x - 2, y - 1, -1.3 * Math.sin(Math.min(1, m.pisado / 0.6) * Math.PI * 0.5 + 0.2), 1, vira);
      if (m.vida < m.max) barra(x - 2, y - 92, 16, m.vida / m.max, "#5dffb0"); return;
    }
    if (m.curaV > 0) m.curaV -= DT;
    const jato = !e.andando && ((a.tipo === "chama" && m.atirando) || m.curaV > 0);                                  // jato contínuo: fogo ou remédio
    const coice = Math.max(m.tiroV || 0, a.tipo !== "bala" && m.recuo > 0 ? m.recuo : 0);                            // bala: vem do evento do tiro; foguete e granada: do recuo do motor
    let nome, dy = 0, atira = false;
    if (e.andando) nome = pre + "a" + (Math.floor(tempo * 10 + m.k * 2) % 6);
    else if (m.lanca > 0 && Q[pre + "g0"]) nome = pre + "g" + Math.min(7, Math.floor((1 - m.lanca / 0.72) * 8));     // granada: pega, arma o braço, solta, volta
    else if (coice > 0 && !(m.recarga > 0 && coice < 0.5)) { nome = pre + "t" + Math.min(3, Math.floor((1 - coice) * 4)); atira = coice > 0.72; }   // coice e volta (o último tiro aparece antes da recarga)
    else if (m.recarga > 0 && Q[pre + "r0"]) nome = pre + "r" + Math.min(9, Math.floor((1 - m.recarga / (a.recarga || 1)) * 10));   // recarga inteira: carregador novo, ou foguete novo no tubo
    else if (jato) nome = pre + "t" + (Math.floor(tempo * 12 + m.k) % 4);                                            // segurando o jato: o corpo treme
    else if (falando(e.uid, m.k)) nome = pre + ["mb1", "mb2", "mb1", "m0"][Math.floor(tempo * 9) % 4];                // mexe a boca enquanto fala
    else if ((tempo * 0.8 + e.uid * 1.37 + m.k * 0.61) % 3.4 < 0.12) nome = pre + "mp";                               // pisca
    else nome = pre + "m" + (Math.floor(tempo * 1.6 + m.k * 0.6 + e.uid * 0.37) % 2);                                 // respira
    if (m.abaixa > 0 && !e.andando) dy = 3;
    if (m.comemora > 0) dy = -Math.abs(Math.sin(tempo * 9 + m.k * 1.3)) * 7;
    sombra(x - 1, y + 1, 13); sombraDe(nome, x, y, vira);
    spr(nome, x, y + dy, vira, 1);
    if (m.dor > 0) clarear(nome, x, y + dy, vira, 0.5);
    if (atira) { const bx = x + (P.boca[0] - 2) * d, by = y + dy + P.boca[1] - 1; if (a.tipo === "bala") fogoBoca(bx, by, d, (1 - coice) / 0.28); luz(bx + 4 * d, by, a.tipo === "bala" ? 24 : 34, "255,190,100", 0.7); }
    if (jato) {
      const bx = x + P.boca[0] * d, by = y + dy + P.boca[1];
      if (a.tipo === "chama") luz(bx + 12 * d, by, 34, "255,150,60", 0.75);
      else { luz(bx, by, 14, "90,255,170", 0.6); if (Math.random() < 0.7) grao(bx + C.x, by, aleatorio(50, 120) * d, aleatorio(-40, 4), "#5dffb0", 0.45, Math.random() < 0.3 ? 2 : 1, 90, true); }   // borrifo de remédio
    }
    if (CL.a >= 0.3 && !e.andando) luz(x + (P.lanterna[0] + 6) * d, y + dy + P.lanterna[1], 9, "255,244,190", 0.45);   // no escuro, a lanterna do ombro acende
    if (m.vida < m.max) barra(x - 2, y - 92, 16, m.vida / m.max, "#5dffb0");
  }
  // veículo em camadas: as rodas giram quando ele anda, a arma recua no tiro e o corpo dá um tranco junto
  function veiculoNovo(e, m, id, V, x, y, vira, morrendo, alfa) {
    if (m.tiroV > 0) m.tiroV -= DT / 0.16;
    if (e.andando) m.giroV = ((m.giroV || 0) + DT * 16) % 4;
    const d = vira ? -1 : 1, coice = Math.max(m.tiroV > 0 ? m.tiroV : 0, m.recuo > 0 ? m.recuo : 0), pre = "nv_" + id + "_";
    const treme = e.andando ? Math.round(Math.sin(tempo * 22)) : 0, afunda = morrendo ? (1 - alfa) * 6 : 0;
    const xc = x - d * Math.round(coice * V.tranco), yc = y + treme + afunda, xa = x - d * Math.round(coice * V.coice);
    sombra(x, y + 1, V.larg * 0.86); sombraDe(pre + "c", x, y, vira, alfa);
    spr(pre + "r" + Math.floor(m.giroV || 0), x, y + afunda, vira, alfa);
    spr(pre + "c", xc, yc, vira, alfa); spr(pre + "a", xa, yc, vira, alfa);
    if (m.dor > 0) { clarear(pre + "c", xc, yc, vira, 0.4); clarear(pre + "a", xa, yc, vira, 0.4); }
    const bx = V.boca[0] * d, by = V.boca[1];
    if (coice > 0.55) { if (id !== "misseis") fogoBoca(x + bx, y + by, d, (1 - coice) / 0.45, id === "tanque"); luz(x + bx, y + by, id === "tanque" ? 70 : 34, "255,190,100", 0.8); }
    if (e.carta.arma.calor && m.calor > 0.25) luz(x + bx - 12 * d, y + by, 12, "255,60,40", Math.min(1, m.calor) * 0.9);        // cano esquentando
    if (m.quente > 0 && m.vivo && Math.random() < 0.25) fumaca(e.x + m.dx + bx - 10 * d, y + by - 2);
    if (m.fumaca > 0 && m.vivo && Math.random() < 0.08 + m.fumaca * 0.14)   // depois do tiro o canhão fica fumegando até recarregar
      fumaca(e.x + m.dx + bx + aleatorio(-6, 8) * d, y + by - aleatorio(0, 6) - (2.2 - m.fumaca) * 6, true);
    if (morrendo && Math.random() < 0.4) fumaca(e.x + m.dx + aleatorio(-30, 30), y - 30);
    if (m.vivo && m.vida < m.max) barra(x, y - V.alt - 8, 34, m.vida / m.max, "#5dffb0");
  }
  // torreta do chão: tripé e sacos de areia parados; a arma (a mesma automática do muro) treme no tiro e fica em brasa
  function torretaChao(e, m, V, x, y, alfa) {
    if (m.tiroV > 0) m.tiroV -= DT / 0.12;
    const coice = m.tiroV > 0 ? m.tiroV : 0, c = m.quente > 0 ? 3 : m.calor > 0.75 ? 2 : m.calor > 0.4 ? 1 : 0;
    sombra(x + 20, y + 1, 44); sombraDe("nd_torreta_a0", x, y, false, alfa);
    spr("nd_torreta_b", x, y + 2, false, alfa); spr("nd_torreta_a" + c, x - Math.round(coice * V.coice), y + 2, false, alfa);
    if (m.dor > 0) clarear("nd_torreta_b", x, y + 2, false, 0.4);
    if (coice > 0.5) { fogoBoca(x + V.boca[0], y + V.boca[1], 1, (1 - coice) / 0.5); luz(x + V.boca[0], y + V.boca[1], 26, "255,190,100", 0.8); }
    if (m.calor > 0.4) luz(x + V.boca[0] - 10, y + V.boca[1], 14, "255,60,40", Math.min(1, m.calor) * 0.9);
    if (m.quente > 0 && Math.random() < 0.3) fumaca(e.x + m.dx + V.boca[0] - 8, y + V.boca[1] - 4);
    if (m.vivo && m.vida < m.max) barra(x + 10, y - V.alt - 8, 30, m.vida / m.max, "#5dffb0");
  }
  function membro(e, m, lista) {
    if (e.lugar === "topo") { torretaMuro(e, m, lista); return; }
    if (e.carta.arma.tipo === "arame") { arameDeitado(e, m, lista); return; }
    const id = e.id, a = e.carta.arma, x = e.x + m.dx - C.x; if (x < -220 || x > C.vw + 120) return;
    const y = faixaY(m.p);
    lista.push({ y: y, f: function() {
      const morrendo = !m.vivo, alfa = morrendo ? Math.max(0, (m.morto === undefined ? 0.8 : m.morto) / 0.8) : 1, vira = e.virado < 0;
      if (a.tipo === "mina") { if (!morrendo) { spr("d_minas", x, y + 2); if (Math.floor(tempo * 3 + m.k) % 2) luz(x, y - 10, 7, "255,80,80", 0.7); } return; }
      if (CL.a >= 0.25 && !morrendo) { if (e.tipo === "veiculo" && VEIC[id]) foco(x, y - 30, VEIC[id].larg * 0.7, 52, 0.42); else foco(x + 4, y - 30, 26, 40, 0.42); }   // de noite a tropa do jogador não some no escuro
      if (e.tipo === "veiculo") { if (VEIC[id]) veiculoNovo(e, m, id, VEIC[id], x, y, vira, morrendo, alfa); return; }
      if (id === "torreta") { if (VEIC.torreta) torretaChao(e, m, VEIC.torreta, x, y, alfa); return; }
      if (NOVO[id]) soldadoNovo(e, m, id, a, x, y, vira || (e.andando && e.alvoX < e.x - 1), morrendo, alfa);   // correndo para trás, vira o corpo
    } });
  }

  // ---------- zumbis ----------
  function quadroZumbi(z, t0) {
    const grande = z.d.comp === "chefe" || z.d.comp === "gigante", n = grande ? 4 : 6;
    if (z.batendo) return z.id + "_b" + (Math.floor((t0 + z.uid) * (grande ? 2.4 : 4)) % 2);
    return z.id + "_a" + (Math.floor(z.anima * (grande ? 2.2 : 3)) % n);
  }
  function zumbi(z, lista) {
    const x = z.x - C.x, larg = 60 + z.d.tam * 90; if (x < -larg || x > C.vw + larg) return;
    const base = z.sub ? pisoSub() : faixaY(z.p), y = base + (z.sub ? 0 : z.y * AY);
    lista.push({ y: z.sub ? -1000 + z.uid * 0.001 : base, f: function() {
      const nome = quadroZumbi(z, tempo), f = Q[nome]; if (!f) return;
      const vira = z.dir > 0, zi = ATLAS.zumbi && ATLAS.zumbi[z.id], alt = zi ? zi[0] : f[4];   // altura fixa do zumbi andando: a barra de vida não pula quando ele levanta o braço
      if (z.voando) { sombra(x, base + 1, 10 * z.d.tam); sprGira(nome, x, y - alt * 0.5, z.giro, 1, 1, vira); return; }
      if (z.sub) {   // na galeria o teto é baixo: o escavador é desenhado menor
        g.save(); g.translate(R(x), R(y)); g.scale(0.74, 0.74); spr(nome, 0, 0, vira); if (z.pisca > 0) clarear(nome, 0, 0, vira, 0.6); g.restore();
        if (z.vida < z.max) barra(x, y - alt * 0.74 - 5, 24, z.vida / z.max, "#ff6a5a");
        return;
      }
      sombra(x + 2, base + 1, 7 + z.d.tam * 8); if (y > base - 3) sombraDe(nome, x, base, vira);
      if (CL.a >= 0.25) {   // no escuro o zumbi não some: uma poça de luz verde no chão e o véu da noite mais fraco em volta dele
        const rr = 15 + z.d.tam * 15; g.globalCompositeOperation = "lighter"; g.imageSmoothingEnabled = true; g.globalAlpha = 0.5;
        g.drawImage(manchaImg("120,255,150"), x - rr, base - rr * 0.26, rr * 2, rr * 0.52); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.globalCompositeOperation = "source-over";
        foco(x, y - alt * 0.5, alt * 0.5 + 10, alt * 0.56 + 8, 0.55);
      }
      if (z.buff > 0) luz(x, y - alt * 0.5, alt * 0.6, "255,60,90", 0.35);
      if (z.gelado > 0) { luz(x, y - alt * 0.4, alt * 0.55, "110,200,255", 0.55); if (Math.random() < DT * 5) grao(z.x + aleatorio(-10, 10), y - Math.random() * alt, 0, 14, "#d8f6ff", 0.5, 1, 20, true); }
      const tr = z.pisca > 0.03 ? 1 : 0;   // tranco: leva o tiro e dá um soquinho para trás
      spr(nome, x + tr, y, vira);
      if (z.pisca > 0) clarear(nome, x + tr, y, vira, 0.6);
      if (CL.a >= 0.3) luz(x + (zi ? (vira ? -zi[1] : zi[1]) : (vira ? 5 : -5) * z.d.tam), y + (zi ? zi[2] : -f[4] * 0.8), 5 + z.d.tam * 2, "141,255,180", 0.5);   // no escuro, os olhos acendem
      if (z.queima > 0) { if (Math.random() < DT * 11) fogo(z.x + aleatorio(-8, 8) * z.d.tam, y - Math.random() * alt * 0.8, z.d.tam >= 1.5); luz(x, y - alt * 0.5, alt * 0.5, "255,150,60", 0.4); }
      if (z.chefe) barra(x, y - alt - 8, 70, z.vida / z.max, "#ff4fa3");
      else if (z.d.tam >= 1.3 && z.vida < z.max) barra(x, y - alt - 5, 24, z.vida / z.max, "#ff6a5a");
    } });
  }

  // ---------- coisas voando ----------
  function voos(B) {
    B.voos.forEach(function(v) {
      if (v.t < 0 || v.tipo === "cadeia") return;
      const p = Batalha.posVoo(v), x = p.x - C.x, y = ceuY(p.y);
      if (x < -80 || x > C.vw + 80) return;
      const dx = v.para.x - v.de.x, dy = (v.para.y - v.de.y - v.arco * 4 * (1 - 2 * p.k)) * AY, ang = Math.atan2(dy, dx);
      if (v.tipo === "cuspe") { sprGira("cuspe", x, y, ang, 1); luz(x, y, 10, "140,255,180", 0.5); }
      else if (v.tipo === "granada") sprGira("granada", x, y, tempo * 12, 1);
      else if (v.tipo === "morteiro") { sprGira("obus", x, y, ang - Math.PI / 2, 1); luz(x, y, 12, "255,200,120", 0.6); if (Math.random() < 0.6) fumaca(p.x - Math.cos(ang) * 10, y - Math.sin(ang) * 10, true); }
      else if (v.tipo === "canhao") { px(x - 6, y - 1, 8, 3, "#fff3c0"); px(x - 14, y, 8, 1, "#ffad2b"); luz(x, y, 14, "255,200,120", 0.7); if (Math.random() < 0.5) fumaca(p.x - 16, y, true); }
      else if (v.tipo === "missil") { sprGira("missil", x, y, ang, 1); luz(x - Math.cos(ang) * 40, y - Math.sin(ang) * 40, 22, "255,170,80", 0.8); if (Math.random() < 0.7) fumaca(p.x - Math.cos(ang) * 44, y - Math.sin(ang) * 44); }
      else if (v.tipo === "obus" || v.tipo === "bomba") { sprGira(v.tipo, x, y, ang - Math.PI / 2, 1); if (v.tipo === "obus") luz(x, y, 12, "255,190,100", 0.6); }
      else { sprGira("foguete", x, y, ang, 1); luz(x - Math.cos(ang) * 14, y - Math.sin(ang) * 14, 12, "255,170,80", 0.8); if (Math.random() < 0.5) fumaca(p.x - Math.cos(ang) * 16, y - Math.sin(ang) * 16, true); }
    });
    B.aereos.forEach(function(a) {
      const x = a.x - C.x; if (x < -200 || x > C.vw + 200) return;
      if (a.tipo === "heli") { const y = Math.max(ALT_HELI, ceuY(a.y)) + Math.sin(tempo * 3) * 3; spr("heli_" + (Math.floor(tempo * 24) % 2), x, y, a.vx < -60); }
      else spr("bombardeiro", x, Math.max(88, ceuY(a.y)));   // 88: o avião inteiro cabe na tela
    });
  }

  // ---------- efeitos ----------
  const CORES_FOGO = ["#fffbe0", "#ffe45c", "#ffad2b", "#f26a1b"], CORES_GOSMA = ["#8dffb4", "#3f8a5a", "#d8ffe0"], CORES_PO = ["#6a5a78", "#a898b0", "#4a3a6a"];
  function grao(x, y, vx, vy, cor, vida, tam, grav, brilha, rastro) { if (fx.length < 520) fx.push({ k: "p", x: x, y: y, vx: vx, vy: vy, cor: cor, t: 0, vida: vida, tam: tam || 1, grav: grav === undefined ? 300 : grav, brilha: brilha, rastro: rastro }); }
  // Efeito desenhado em quadros (folha img/atlas3.png): pre = "exp_", "fum_"... A cena conta sozinha quantos quadros a série tem.
  // o (opcional): vx, vy (anda), vira, brilha (fica por cima do escuro), luz (raio do clarão), some (apaga no fim), ang, t: -atraso
  const NQ = {};
  function nq(pre) { let n = NQ[pre]; if (n === undefined) { n = 0; while (Q[pre + n]) n++; NQ[pre] = n; } return n; }
  function anim(pre, x, y, dur, o) {
    if (fx.length >= 460) return; const e = { k: "q", pre: pre, n: nq(pre), x: x, y: y, t: 0, vida: dur };
    if (o) for (const c in o) e[c] = o[c];
    fx.push(e);
  }
  // explosão: tam 0 = pequena, 1 = média, 2 = grande; (x, y) = o chão onde estourou. Depois da bola de fogo sobe uma fumaça escura.
  const RAIO_EXP = [38, 54, 78], QUEDA = 0.42;   // QUEDA: segundos que o zumbi leva para cair (os 5 quadros)
  function explodir(x, y, tam, atraso) {
    const r = RAIO_EXP[tam], at = atraso || 0;
    fx.push({ k: "flash", x: x, y: y - r * 0.45, r: r * 1.45, t: -at, vida: 0.13 });   // 1) o clarão branco
    anim(tam >= 2 ? "expg_" : tam >= 1 ? "exp_" : "exps_", x, y, 0.55 + tam * 0.08, { t: -at, brilha: true, luz: r * 1.4, vira: Math.random() < 0.5 });   // 2) a bola de fogo
    fx.push({ k: "anel", x: x, y: y - 2, r: r * 2, cor: "#ffe2b0", t: -at, vida: 0.26 + tam * 0.05 });   // 3) a onda de choque rente ao chão
    fx.push({ k: "gat", t: -at, vida: 0.03, f: function() {   // 4) brasas com rastro e estilhaços soltando fumaça
      for (let k = 0; k < 7 + tam * 5; k++) grao(x + aleatorio(-r, r) * 0.3, y - aleatorio(4, r * 0.8), aleatorio(-150, 150), -aleatorio(60, 260), CORES_FOGO[k % 4], aleatorio(0.45, 1.1), 1 + (k % 3 === 0 ? 1 : 0), 300, true, true);
      for (let k = 0; k < 2 + tam * 2; k++) if (fx.length < 520) fx.push({ k: "p", x: x + aleatorio(-8, 8), y: y - 10, vx: aleatorio(-170, 170), vy: -aleatorio(180, 330), cor: k % 2 ? "#2a2238" : "#4a3a52", t: 0, vida: aleatorio(0.7, 1.1), tam: 2 + (k % 2), grav: 620, fumo: true });
    } });
    for (let k = 0; k <= tam; k++) anim("fume_", x + aleatorio(-r, r) * 0.45, y - r * 0.7 - k * 8, 0.9, { t: -at - 0.32 - k * 0.12, vy: -16, vira: k % 2 === 1 });   // 5) a fumaça escura subindo
    if (tam >= 1) fx.push({ k: "arde", x: x, y: y, r: r * 0.42, forte: tam >= 2, t: -at - 0.2, vida: 1.5 + tam * 0.8 });   // 6) o chão fica ardendo um instante
  }
  // coisa pequena que cai da arma e fica no chão um instante: 0 = cápsula de latão, 1 = carregador vazio, 2 = estojo do canhão
  function capsula(x, y, chao, vx, tipo) { if (fx.length < 400) fx.push({ k: "cap", x: x, y: y, vx: vx === undefined ? -aleatorio(25, 70) : vx, vy: -aleatorio(70, 130), chao: chao, tipo: tipo || 0, q: 0, t: 0, vida: tipo ? 2.4 : 1.5 }); }
  // nuvem de poeira de briga: a horda passando por cima de quem ficou (não dá para ver direito o que acontece lá dentro)
  function briga(x, y, forte) { fx.push({ k: "briga", x: x, y: y, t: 0, vida: forte ? 1.5 : 0.7, forte: !!forte, s: Math.random() * 9 }); }
  function fumaca(x, y, pequena) { anim(pequena ? "fump_" : "fum_", x, y, pequena ? 0.42 : 0.7, { vira: Math.random() < 0.5 }); }
  function fogo(x, y, grande) { anim(grande ? "chag_" : "cha_", x, y, 0.42, { vx: aleatorio(-8, 8), vy: -aleatorio(18, 34), brilha: true, vira: Math.random() < 0.5 }); }
  function faiscas(x, y, n, amarela) { for (let k = 0; k < n; k++) grao(x, y, aleatorio(-70, 70), -aleatorio(20, 110), amarela ? CORES_FOGO[k % 3] : "#c8f4ff", aleatorio(0.2, 0.5), 1, 320, true); }
  function poeira(x, y, n) {   // nuvenzinhas rentes ao chão + uns grãos pulando
    for (let k = 0; k < Math.ceil(n / 5); k++) anim("po_", x + (k ? aleatorio(-16, 16) : aleatorio(-4, 4)), y + 1, aleatorio(0.4, 0.6), { vira: k % 2 === 1, t: -k * 0.05 });
    for (let k = 0; k < n / 2; k++) grao(x + aleatorio(-8, 8), y, aleatorio(-30, 30), -aleatorio(8, 40), CORES_PO[k % 3], aleatorio(0.3, 0.7), 2, 60);
  }
  function gosma(x, y, n) { for (let k = 0; k < n; k++) grao(x, y, aleatorio(-70, 70), -aleatorio(30, 130), CORES_GOSMA[k % 3], aleatorio(0.3, 0.7), k % 2 + 1, 380, k % 3 === 0); }
  function pedacos(x, y, n, cores) { for (let k = 0; k < n; k++) grao(x + aleatorio(-12, 12), y - Math.random() * 70, aleatorio(-90, 90), -aleatorio(40, 160), cores[k % cores.length], aleatorio(0.6, 1.1), 2 + (k % 2), 420); }
  // bala visível: sai da boca da arma, voa até o alvo e estoura em gosma (o dano já foi contado pelo motor; isto é só o que se vê)
  function bala(x, y, x2, y2, tipo) {
    const d = Math.hypot(x2 - x, y2 - y) || 1, vel = tipo === 2 ? 2100 : 1500;
    fx.push({ k: "bala", x: x, y: y, x0: x, y0: y, vx: (x2 - x) / d * vel, vy: (y2 - y) / d * vel, t: 0, vida: Math.max(0.04, d / vel), tipo: tipo });
    luz(x - C.x, y, tipo === 2 ? 36 : 24, "255,214,130", 0.8);   // o disparo acende quem atirou e o chão em volta
  }
  function impacto(x, y, forte) {
    for (let k = 0; k < (forte ? 6 : 3); k++) grao(x, y, aleatorio(-40, 90), -aleatorio(10, 120), CORES_GOSMA[k % 3], aleatorio(0.25, 0.5), k % 2 + 1, 520);
    for (let k = 0; k < (forte ? 3 : 1); k++) grao(x, y, aleatorio(-110, 30), -aleatorio(30, 130), "#fff3c0", aleatorio(0.14, 0.26), 1, 500, true, true);   // faísca do tiro batendo
    anim(forte ? "gos_" : "imp_", x, y, forte ? 0.3 : 0.17, { brilha: !forte, vira: Math.random() < 0.5 }); luz(x - C.x, y, forte ? 26 : 15, "190,255,200", 0.75);
  }
  function texto(wx, ay, txt, cor, tam, vida) { textos.push({ x: wx, y: ay, txt: txt, cor: cor || "#ffe066", tam: tam || 30, t: 0, vida: vida || 1.2 }); }

  function brilhante(e) { return e.k === "bala" || e.k === "rastro" || e.k === "anel" || e.k === "alvo" || e.k === "flash" || ((e.k === "p" || e.k === "q") && !!e.brilha); }
  function efeitos(dt, comLuz) {   // comLuz = false: fumaça, gosma, corpos (levam o escuro) · true: tiros, fogo, explosões (por cima do escuro)
    for (let i = fx.length - 1; i >= 0; i--) {
      const e = fx[i]; if (brilhante(e) !== comLuz) continue;
      e.t += dt; if (e.t >= e.vida) { fx.splice(i, 1); continue; }
      if (e.t < 0) continue;   // efeito com atraso: ainda não começou
      const k = e.t / e.vida, x = e.x - C.x;
      if (e.k === "gat") { if (!e.feito) { e.feito = true; e.f(); } }
      else if (e.k === "flash") {   // clarão: um disco de luz que encolhe em dois ou três quadros
        const r = e.r * (1 - k * 0.5), m = manchaImg(e.cor || "255,246,214");
        g.globalCompositeOperation = "lighter"; g.imageSmoothingEnabled = true; g.globalAlpha = (1 - k) * 0.8;
        g.drawImage(m, x - r, e.y - r, r * 2, r * 2); g.drawImage(m, x - r * 0.45, e.y - r * 0.45, r * 0.9, r * 0.9);
        g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.globalCompositeOperation = "source-over";
        luz(x, e.y, e.r * 0.9, "255,200,120", (1 - k) * 0.8);
      } else if (e.k === "arde") {   // o chão ardendo depois da explosão: labaredas, brasas subindo e a luz tremendo
        if (Math.random() < dt * (e.forte ? 15 : 9)) fogo(e.x + aleatorio(-e.r, e.r), e.y - aleatorio(0, 5), e.forte && Math.random() < 0.35);
        if (Math.random() < dt * 5) grao(e.x + aleatorio(-e.r, e.r), e.y - 6, aleatorio(-10, 10), -aleatorio(30, 70), CORES_FOGO[1 + Math.floor(Math.random() * 3)], aleatorio(0.5, 1), 1, -30, true);
        if (Math.random() < dt * (e.forte ? 9 : 6) * (1 - k)) anim("fume_", e.x + aleatorio(-e.r, e.r) * 0.6, e.y - 16 - aleatorio(0, 14), aleatorio(1.1, 1.7), { vy: -aleatorio(26, 44), vx: aleatorio(4, 14), vira: Math.random() < 0.5, some: true });   // a coluna de fumaça continua subindo
        luz(x, e.y - 10, e.r * 1.7, "255,150,60", (1 - k) * (0.42 + 0.14 * Math.sin(tempo * 23 + e.x)));
      } else if (e.k === "bala") {
        e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.t + dt >= e.vida) { impacto(e.x, e.y, e.tipo === 2); }
        const L = e.tipo === 2 ? 40 : 24, n = Math.hypot(e.vx, e.vy), ux = e.vx / n, uy = e.vy / n, bx = e.x - C.x;
        const comp = Math.min(L, Math.hypot(e.x - e.x0, e.y - e.y0));
        g.globalCompositeOperation = "lighter"; g.lineCap = "butt";
        g.beginPath(); g.moveTo(R(bx - ux * comp * 1.9), R(e.y - uy * comp * 1.9)); g.lineTo(R(bx), R(e.y));
        g.strokeStyle = "rgba(255,120,30,0.2)"; g.lineWidth = e.tipo === 2 ? 7 : 4; g.stroke();   // o halo em volta do risco
        g.strokeStyle = "rgba(255,150,40,0.5)"; g.lineWidth = e.tipo === 2 ? 3 : 2; g.stroke();
        g.globalCompositeOperation = "source-over";
        g.strokeStyle = e.tipo === 2 ? "#ffffff" : "#ffe45c"; g.lineWidth = e.tipo === 2 ? 2 : 1; g.beginPath(); g.moveTo(R(bx - ux * comp), R(e.y - uy * comp)); g.lineTo(R(bx), R(e.y)); g.stroke();
        px(bx - 1, e.y - 1, e.tipo === 2 ? 3 : 2, 2, "#ffffff");
        luz(bx, e.y, e.tipo === 2 ? 16 : 9, "255,210,120", 0.6);
      } else if (e.k === "p") {
        e.vy += e.grav * dt; e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.fumo && Math.random() < dt * 16) fumaca(e.x, e.y, true);
        if (e.brilha) g.globalCompositeOperation = "lighter";
        const al = k > 0.7 ? (1 - k) / 0.3 : 1;
        if (e.rastro) { g.globalAlpha = al * 0.45; px(x - e.vx * 0.02, e.y - e.vy * 0.02, e.tam, e.tam, e.cor); g.globalAlpha = al * 0.2; px(x - e.vx * 0.042, e.y - e.vy * 0.042, e.tam, e.tam, e.cor); }
        g.globalAlpha = al; px(x, e.y, e.tam, e.tam, e.cor); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      } else if (e.k === "cap") {
        if (e.q < 2) {
          e.vy += 520 * dt; e.x += e.vx * dt; e.y += e.vy * dt;
          if (e.y >= e.chao && e.vy > 0) { e.y = e.chao; e.q++; if (e.q < 2) { e.vy *= -0.32; e.vx *= 0.5; } }
        }
        const pe = e.q < 2 && Math.floor(e.t * 22) % 2 === 1;   // girando no ar
        g.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
        if (e.tipo === 1) { if (pe) { px(x, e.y - 3, 5, 3, "#2a2e3e"); px(x, e.y - 3, 5, 1, "#5d6478"); } else { px(x, e.y - 5, 3, 5, "#2a2e3e"); px(x, e.y - 5, 1, 5, "#5d6478"); } }
        else if (e.tipo === 2) { if (pe) { px(x, e.y - 7, 3, 7, "#b0801e"); px(x, e.y - 7, 1, 7, "#ffe9a0"); } else { px(x, e.y - 3, 7, 3, "#b0801e"); px(x, e.y - 3, 7, 1, "#ffe9a0"); } }
        else if (pe) { px(x, e.y - 2, 1, 2, "#ffd23f"); } else { px(x, e.y - 1, 2, 1, "#ffd23f"); }
        g.globalAlpha = 1;
      } else if (e.k === "briga") {
        const n = e.forte ? 6 : 3, a = k < 0.15 ? k / 0.15 : k > 0.7 ? (1 - k) / 0.3 : 1;
        for (let j = 0; j < n; j++) {
          const f = 1 + Math.floor(e.t * 9 + j * 1.7 + e.s) % 3, ang = j * 2.4 + e.s + e.t * 3, r = (e.forte ? 16 : 9) * (0.5 + 0.5 * Math.sin(e.t * 7 + j));
          sprGira((e.forte ? "fume_" : "fum_") + f, x + Math.cos(ang) * r, e.y - 16 + Math.sin(ang) * r * 0.5 - (e.forte ? 8 : 0), 0, 1, a * 0.92, j % 2 === 1);
        }
        if (e.forte && Math.random() < dt * 14) grao(e.x + aleatorio(-14, 14), e.y - aleatorio(8, 34), aleatorio(-90, 90), -aleatorio(60, 160), ["#3f5230", "#63804a", "#d8d2c0", "#a898b0"][Math.floor(Math.random() * 4)], 0.5, 2, 520);   // pedaços de farda e poeira pulando
      } else if (e.k === "q") {
        if (k < 0) continue;   // ainda não começou (efeito com atraso)
        if (e.vx) e.x += e.vx * dt; if (e.vy) e.y += e.vy * dt;
        const nome = e.pre + Math.min(e.n - 1, Math.floor(k * e.n)), f = Q[nome], al = e.some && k > 0.6 ? (1 - k) / 0.4 : 1;
        if (f) { if (e.ang) sprGira(nome, e.x - C.x, e.y, e.ang, 1, al, e.vira, f[5] / f[3], f[6] / f[4]); else spr(nome, e.x - C.x, e.y, e.vira, al); }
        if (e.luz) luz(e.x - C.x, e.y - e.luz * 0.4, e.luz * (1 - k * 0.6), "255,170,80", (1 - k) * 0.9);
      } else if (e.k === "rastro") {
        g.globalCompositeOperation = "lighter"; g.globalAlpha = 1 - k;
        g.strokeStyle = e.cor; g.lineWidth = e.forte ? 2 : 1; g.beginPath(); g.moveTo(R(x), R(e.y)); g.lineTo(R(e.x2 - C.x), R(e.y2)); g.stroke();
        g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      } else if (e.k === "anel") {
        g.globalCompositeOperation = "lighter"; g.globalAlpha = (1 - k) * 0.9; g.strokeStyle = e.cor; g.lineWidth = 2;
        g.beginPath(); g.ellipse(R(x), R(e.y), e.r * k, e.r * k * 0.45, 0, 0, 6.3); g.stroke(); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      } else if (e.k === "alvo") {   // onde a granada do morteiro vai cair
        const r = e.r * (1 - k * 0.55); g.globalAlpha = 0.5 + k * 0.5; g.strokeStyle = "#ffe066"; g.lineWidth = 1.5; g.setLineDash([5, 4]); g.lineDashOffset = -tempo * 30;
        g.beginPath(); g.ellipse(R(x), R(e.y), r, r * 0.3, 0, 0, 6.3); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        px(x - 1, e.y - 3, 2, 6, "#ffe066"); px(x - 5, e.y - 1, 10, 2, "#ffe066");
      } else if (e.k === "corpo") {   // zumbi caindo de costas (quadros <id>_c0..c4), fica caído um instante e some
        const n = nq(e.id + "_c"), i = Math.min(n - 1, Math.floor(e.t / QUEDA * n));
        if (i === n - 2 && !e.bateu) { e.bateu = true; poeira(e.x + 14, e.y, 3); }   // bateu no chão: levanta poeira
        spr(e.id + "_c" + i, x, e.y, false, k > 0.72 ? (1 - k) / 0.28 : 1);
      } else if (e.k === "voa") {
        e.vy += 1100 * dt; e.x += e.vx * dt; e.yy += e.vy * dt;
        if (e.chao && e.yy >= 0 && e.vy > 0) {   // o corpo arremessado bate no chão: gosma e poeira
          gosma(e.x, e.y - 4, 6); poeira(e.x, e.y, 3); if (pocas.length < 40) pocas.push({ x: e.x, y: e.y + 2, t: 0 });
          if (e.id) fx.push({ k: "corpo", id: e.id, x: e.x, y: e.y, t: QUEDA, vida: 1.5, bateu: true });   // fica caído onde aterrissou
          fx.splice(i, 1); continue;
        }
        const f = Q[e.nome]; if (f) sprGira(e.nome, x, e.y + e.yy * AY - f[4] * 0.5, e.t * (e.giro || 10), 1, k > 0.8 ? (1 - k) / 0.2 : 1, false);
      } else if (e.k === "caixa") {
        const yy = Math.min(e.y, e.y - 260 + e.t * 170), noChao = yy >= e.y;
        spr(noChao ? "caixa" : "caixa_p", x, yy, false, k > 0.85 ? (1 - k) / 0.15 : 1);
      }
    }
  }
  function desenharPocas(dt) {
    for (let i = marcas.length - 1; i >= 0; i--) {   // chão queimado de cada explosão (some aos poucos)
      const m = marcas[i]; m.t += dt; if (m.t > 14) { marcas.splice(i, 1); continue; }
      const a = (m.t > 10 ? (14 - m.t) / 4 : 1) * 0.42, x = m.x - C.x; if (x < -60 || x > C.vw + 60) continue;
      g.fillStyle = "rgba(10,5,24," + a.toFixed(3) + ")"; g.beginPath(); g.ellipse(R(x), R(m.y), m.r, m.r * 0.26, 0, 0, 6.3); g.fill();
      g.beginPath(); g.ellipse(R(x + 2), R(m.y), m.r * 0.6, m.r * 0.15, 0, 0, 6.3); g.fill();
      for (let k = 0; k < 9; k++) { const an = k * 0.698 + m.x, r0 = m.r * 0.8, r1 = m.r * (1.1 + ((k * 37 + (m.x | 0)) % 10) * 0.06); for (let q = r0; q < r1; q += 3) g.fillRect(R(x + Math.cos(an) * q), R(m.y + Math.sin(an) * q * 0.26), 2, 1); }   // riscos do estouro
      if (m.t < 2.5 && Math.random() < 0.25) grao(m.x + aleatorio(-m.r, m.r) * 0.6, m.y, aleatorio(-6, 6), -aleatorio(14, 34), CORES_FOGO[2 + (i % 2)], 0.5, 1, -20, true);
    }
    for (let i = pocas.length - 1; i >= 0; i--) { const p = pocas[i]; p.t += dt; if (p.t > 7) { pocas.splice(i, 1); continue; } spr("poca" + (p.q === undefined ? (p.q = ["", "_1", "_2", "_3"][Math.floor(Math.random() * 4)]) : p.q), p.x - C.x, p.y, false, p.t > 5 ? (7 - p.t) / 2 * 0.8 : 0.8); }
  }
  function desenharLuzes(cl) {
    g.globalCompositeOperation = "lighter"; g.imageSmoothingEnabled = true;
    const yc = faixaY(2), kc = cl.chuva ? 0.95 : 0.55;   // toda luz forte perto da rua também acende o asfalto (mais ainda com ele molhado)
    luzes.forEach(function(l) {
      const m = manchaImg(l.cor); g.globalAlpha = Math.min(1, l.f); g.drawImage(m, l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
      const d = yc - l.y; if (l.r < 18 || d < -12 || d > 150) return;
      const rw = l.r * 1.7; g.globalAlpha = Math.min(1, l.f * kc * (1 - Math.max(0, d) / 150)); g.drawImage(m, l.x - rw, yc - rw * 0.21, rw * 2, rw * 0.42);
    });
    g.globalAlpha = 1;
    // cone de cada poste aceso (mais forte com chuva ou névoa) e o reflexo dele no asfalto molhado
    const fc = 0.1 + (cl.chuva ? 0.07 : 0) + (cl.nevoa ? 0.1 : 0), yb = faixaY(-4);
    for (let i = 0; i < conesL.length; i += 3) {
      const x = conesL[i], y = conesL[i + 1], f = conesL[i + 2];
      const gr = g.createLinearGradient(0, y, 0, yb); gr.addColorStop(0, "rgba(255,236,170," + (fc * f * 1.6).toFixed(3) + ")"); gr.addColorStop(1, "rgba(255,236,170,0)");
      g.fillStyle = gr; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.lineTo(x + 52, yb); g.lineTo(x - 52, yb); g.closePath(); g.fill();
      if (cl.chuva) for (let k = 0; k < 5; k++) { g.fillStyle = "rgba(255,230,150," + ((0.2 - k * 0.03) * f).toFixed(3) + ")"; const w = 16 - k * 2; g.fillRect(R(x - w / 2 + Math.sin(tempo * 3 + k * 1.7 + i) * 1.5), R(yb + 6 + k * 7), w, 2); }
    }
    conesL.length = 0;
    g.imageSmoothingEnabled = false; g.globalCompositeOperation = "source-over"; luzes.length = 0;
  }
  function marcarVagas(B) {
    const lugar = Cena.marcarVagas, l = lugar === "frente" ? Batalha.vagasFrente() : Batalha.vagasAtras(), pisca = 0.55 + Math.sin(tempo * 6) * 0.25;
    l.forEach(function(wx) {
      for (let f = 0; f < 2; f++) {
        const livre = !Batalha.ocupada(wx, lugar, null, f), x = wx - C.x, y = faixaY(f ? 9 : -8);
        if (!livre) continue;
        g.fillStyle = "rgba(255,230,102,0.16)"; g.beginPath(); g.ellipse(R(x), R(y), 30, 8, 0, 0, 6.3); g.fill();
        g.strokeStyle = "rgba(255,230,102," + pisca.toFixed(2) + ")"; g.lineWidth = 2; g.setLineDash([6, 4]); g.lineDashOffset = -tempo * 14; g.stroke(); g.setLineDash([]);
        const sy = y - 16 - Math.abs(Math.sin(tempo * 5 + wx * 0.05)) * 5;   // setinha pulando em cima de cada lugar livre
        g.fillStyle = "#150e2a"; g.fillRect(R(x - 4), R(sy - 9), 8, 7); g.fillRect(R(x - 7), R(sy - 3), 14, 3); g.fillRect(R(x - 5), R(sy), 10, 2); g.fillRect(R(x - 3), R(sy + 2), 6, 2); g.fillRect(R(x - 1), R(sy + 4), 2, 2);
        g.fillStyle = "#ffe066"; g.fillRect(R(x - 2), R(sy - 8), 4, 6); g.fillRect(R(x - 5), R(sy - 2), 10, 2); g.fillRect(R(x - 3), R(sy), 6, 2); g.fillRect(R(x - 1), R(sy + 2), 2, 2);
      }
    });
  }

  // ---------- RTS DE LADO: ninhos, postos avançados, ordens e minimapa ----------
  function anelChao(x, y, cor, forte) {
    g.fillStyle = "rgba(" + cor + ",0.16)"; g.beginPath(); g.ellipse(R(x), R(y), 30, 8, 0, 0, 6.3); g.fill();
    g.strokeStyle = "rgba(" + cor + "," + (forte ? 0.95 : 0.55 + Math.sin(tempo * 7) * 0.25).toFixed(2) + ")"; g.lineWidth = 2; g.setLineDash([6, 4]); g.lineDashOffset = -tempo * 14; g.stroke(); g.setLineDash([]);
    const sy = y - 16 - Math.abs(Math.sin(tempo * 5 + x * 0.05)) * 5;   // setinha pulando
    g.fillStyle = "#150e2a"; g.fillRect(R(x - 4), R(sy - 9), 8, 7); g.fillRect(R(x - 7), R(sy - 3), 14, 3); g.fillRect(R(x - 5), R(sy), 10, 2); g.fillRect(R(x - 3), R(sy + 2), 6, 2); g.fillRect(R(x - 1), R(sy + 4), 2, 2);
    g.fillStyle = "rgb(" + cor + ")"; g.fillRect(R(x - 2), R(sy - 8), 4, 6); g.fillRect(R(x - 5), R(sy - 2), 10, 2); g.fillRect(R(x - 3), R(sy), 6, 2); g.fillRect(R(x - 1), R(sy + 2), 2, 2);
  }
  function campo(B, lista) {
    if (!B.ninhos || !B.ninhos.length) return;
    const yN = faixaY(8), yP = faixaY(-14);
    B.postos.forEach(function(p) {
      const x = p.x - C.x; if (x < -70 || x > C.vw + 70) return;
      lista.push({ y: yP - 2, f: function() {
        spr(p.dono ? "posto_1" : "posto_0", x, yP);
        if (!p.dono && p.t > 0) barra(x, yP - 100, 44, p.t / MUNDO.campo.posto.tempo, "#5dffb0");
      } });
      if (p.dono) luz(x + 23, yP - 72, 26, "110,255,150", 0.55 + Math.sin(tempo * 4 + p.i) * 0.12);
    });
    B.ninhos.forEach(function(n) {
      const x = n.x - C.x; if (x < -130 || x > C.vw + 130) return;
      lista.push({ y: faixaY(-16), f: function() {
        if (!n.vivo) { spr("ninho_m", x, yN); return; }
        const k = n.vida / n.max, nome = "ninho_" + (k > 0.66 ? 0 : k > 0.33 ? 1 : 2), s = Math.sin(n.anima * 2.4) * 0.014, tre = n.pisca > 0 ? (Math.random() < 0.5 ? 1 : -1) : 0;
        g.save(); g.translate(R(x + tre), R(yN)); g.scale(1 + s, 1 - s); spr(nome, 0, 0); if (n.pisca > 0) clarear(nome, 0, 0, false, 0.4); g.restore();   // o ninho respira
        barra(x, yN - 150, 70, k, n.coberto ? "#8f86b0" : k > 0.5 ? "#c77dff" : k > 0.25 ? "#ff7ad9" : "#ff4f6a");
        if (n.coberto) {   // CASCA: enquanto houver zumbi em cima da terra o ninho quase não leva dano (arco de blocos piscando e um cadeado na barra)
          // REDOMA de energia: casca lisa, com faixas de luz correndo por ela e a borda brilhando
          const pul = 0.75 + Math.sin(tempo * 5) * 0.25, ox = R(x - 4), oy = R(yN), RX = 110, RY = 136; g.save();
          g.save(); g.translate(ox, oy); g.scale(RX, RY); const gd = g.createRadialGradient(0, 0, 0.3, 0, 0, 1); gd.addColorStop(0, "rgba(190,130,255,0.05)"); gd.addColorStop(0.72, "rgba(170,110,255,0.16)"); gd.addColorStop(1, "rgba(206,150,255,0.62)");
          g.beginPath(); g.arc(0, 0, 1, Math.PI, 0); g.closePath(); g.fillStyle = gd; g.fill(); g.restore(); g.beginPath(); g.ellipse(ox, oy, RX, RY, 0, Math.PI, 0); g.closePath(); g.save(); g.clip();
          g.globalAlpha = 0.16; g.fillStyle = "#ffffff"; for (let a = 0; a < 3; a++) { const bx = ox - RX - 40 + ((tempo * 46 + a * 105) % 315); g.beginPath(); g.moveTo(bx, oy); g.lineTo(bx + 16, oy); g.lineTo(bx + 76, oy - RY); g.lineTo(bx + 60, oy - RY); g.closePath(); g.fill(); }
          g.restore(); g.globalAlpha = 1; g.lineWidth = 5; g.strokeStyle = "rgba(40,16,80,0.85)"; g.beginPath(); g.ellipse(ox, oy, RX, RY, 0, Math.PI, 0); g.stroke(); g.lineWidth = 2; g.strokeStyle = "rgba(226,204,255," + (0.6 + 0.4 * pul).toFixed(2) + ")"; g.stroke();
          g.fillStyle = "#f4eaff"; for (let a = 0; a < 7; a++) { const an = Math.PI * ((a / 7 + tempo * 0.09) % 1); g.fillRect(R(ox + Math.cos(an) * RX) - 1, R(oy - Math.sin(an) * RY) - 1, 3, 3); }
          const u = 3, cx = R(x) - 18, cy = R(yN) - 96 + (Math.sin(tempo * 5) > 0 ? 0 : 3), ret = function(c, gx, gy, w, h) { g.fillStyle = c; g.fillRect(cx + gx * u, cy + gy * u, w * u, h * u); };   // cadeado grande no corpo do ninho
          ret("#150e2a", -1, 3, 14, 12); ret("#150e2a", 1, -1, 10, 5); ret("#d9bcff", 0, 4, 12, 10); ret("#d9bcff", 2, 0, 2, 4); ret("#d9bcff", 8, 0, 2, 4); ret("#d9bcff", 2, 0, 8, 2); ret("#8a5fd0", 0, 12, 12, 2); ret("#150e2a", 5, 7, 2, 4);
          g.restore();
        }
      } });
      if (n.vivo && n.coberto && B.estado === "batalha" && tempo - cascaAviso > 40 && B.esquadroes.some(function(e) { return e.x > n.x - 520; })) {   // a tropa chegou e o ninho está fechado: avisa (de vez em quando)
        cascaAviso = tempo; faixaOnda = { txt: t("ninho_protegido"), cor: "#c9a2ff", dur: 2.6, t: 0 }; }
      if (n.vivo) {
        const pr = B.proxima > 0 && B.proxima < 4 ? (4 - B.proxima) / 4 : 0, kv = n.vida / n.max;   // vai soltar a onda: a boca pulsa mais forte
        luz(x - 48, yN - 20, 44 + pr * 22, "120,255,130", 0.42 + Math.sin(n.anima * (3 + pr * 6)) * 0.14 + pr * 0.3);
        luz(x, yN - 74, 74, "160,90,255", 0.2 + Math.sin(n.anima * 1.7) * 0.07);
        if (Math.random() < DT * 5) grao(n.x + aleatorio(-70, 60), yN - aleatorio(0, 110), aleatorio(-8, 8), -aleatorio(6, 22), CORES_GOSMA[Math.random() < 0.5 ? 0 : 2], aleatorio(1, 2), 1, -4, true);   // esporos subindo
        if (n.pisca > 0 && Math.random() < DT * 34) { const hx = n.x - 46 + aleatorio(-16, 40), hy = yN - aleatorio(20, 96); gosma(hx, hy, 3); if (Math.random() < 0.4) anim("gos_", hx, hy, 0.3, { vira: Math.random() < 0.5 }); }   // apanhando: espirra gosma
        if (kv < 0.66 && Math.random() < DT * (kv < 0.33 ? 5 : 2.2)) fumaca(n.x + aleatorio(-40, 40), yN - aleatorio(60, 128), Math.random() < 0.5);   // ferido: solta fumaça
        if (Math.random() < 0.05) grao(n.x + (Math.random() < 0.5 ? -12 : 24), yN - 126, aleatorio(-5, 5), -aleatorio(12, 26), CORES_GOSMA[0], 1.2, 1, -8, true);   // gás saindo das chaminés
      }
    });
    // para onde vai quem recebeu ordem, e onde o dedo está soltando a tropa
    B.esquadroes.forEach(function(e) { if (e.ordem === "ponto" && Math.abs(e.alvoX - e.x) > 8) anelChao(e.alvoX - C.x, faixaY(e.faixa ? 9 : -8), "93,255,176"); });
    if (Cena.ordemEm) anelChao(Cena.ordemEm.x - C.x, faixaY(Cena.ordemEm.faixa ? 9 : -8), "93,255,176", true);
  }
  // minimapa: o campo inteiro numa faixa fina no alto (muros, tropa, zumbis, postos, ninhos e o pedaço que a câmera mostra)
  function mapaGeo() {
    const B = Batalha.B; if (!B || B.versus || !B.ninhos || !B.ninhos.length || B.estado !== "batalha") return null;
    const u = CONFIG.ladoMenor / 100, W = C.vw * C.esc, w = Math.round(Visor.empe ? W * 0.92 : Math.min(W * 0.5, u * 150)), h = Math.round(u * 4);
    return { x: Math.round(C.rx + (W - w) / 2), y: Math.round(C.mapaY || u * 14), w: w, h: h, u: u, x0: 200, x1: MUNDO.comprimento + 40 };
  }
  function mapaEm(sx, sy) { const M = mapaGeo(); if (!M || sx < M.x - M.u || sx > M.x + M.w + M.u || sy < M.y - M.u * 1.2 || sy > M.y + M.h + M.u * 2) return null; return M.x0 + limitar((sx - M.x) / M.w, 0, 1) * (M.x1 - M.x0); }
  function verMapa(wx) { C.alvoX = wx - C.vw * 0.5; limitarX(); C.livre = 6; }
  function minimapa(gt, B) {
    const M = mapaGeo(); if (!M) return;
    const X = function(wx) { return M.x + (limitar(wx, M.x0, M.x1) - M.x0) / (M.x1 - M.x0) * M.w; }, u = M.u, yb = M.y + M.h;
    gt.fillStyle = "#150e2a"; gt.fillRect(M.x - u * 0.6, M.y - u * 0.6, M.w + u * 1.2, M.h + u * 1.2);
    gt.fillStyle = "#5a47a4"; gt.fillRect(M.x - u * 0.3, M.y - u * 0.3, M.w + u * 0.6, M.h + u * 0.6);
    gt.fillStyle = "#2b2148"; gt.fillRect(M.x, M.y, M.w, M.h); gt.fillStyle = "rgba(255,255,255,0.07)"; gt.fillRect(M.x, M.y, M.w, M.h * 0.45);
    gt.fillStyle = "#3a3478"; gt.fillRect(M.x, M.y, X(Batalha.muroFrente().x) - M.x, M.h);   // o lado de cá do muro da frente
    gt.fillStyle = "#1c1533"; gt.fillRect(M.x, yb - u * 0.8, M.w, u * 0.8);
    B.postos.forEach(function(p) { gt.fillStyle = p.dono ? "#5dffb0" : "#8a86a0"; gt.fillRect(X(p.x) - u * 0.3, M.y + u * 1.1, u * 0.6, M.h - u * 1.9); gt.fillRect(X(p.x), M.y + u * 1.1, u * 1.5, u * 1.1); });   // bandeirinha
    B.muros.forEach(function(m) { gt.fillStyle = m.vivo ? "#e8e4ff" : "#5a5478"; gt.fillRect(X(m.x) - u * 0.5, m.vivo ? M.y + u * 0.5 : yb - u * 1.8, u, m.vivo ? M.h - u * 1.3 : u); });
    B.ninhos.forEach(function(n) {
      const x = X(n.x); gt.fillStyle = n.vivo ? (Math.floor(tempo * 3) % 2 ? "#d58cff" : "#b45cf0") : "#4a3d5e";
      gt.beginPath(); gt.arc(x, yb - u * 0.8, u * (n.vivo ? 2 : 1.2), Math.PI, 0); gt.fill();
      if (n.vivo) { gt.fillStyle = "#7fe86c"; gt.fillRect(x - u * 0.4, yb - u * 2, u * 0.8, u * 0.8); }
    });
    gt.fillStyle = "#7fe86c"; B.zumbis.forEach(function(z) { if (z.vivo && !z.sub) gt.fillRect(X(z.x) - u * 0.25, yb - u * (z.chefe ? 2.8 : 1.7), u * (z.chefe ? 1 : 0.5), u * (z.chefe ? 2 : 0.9)); });
    gt.fillStyle = "#4fd8ff"; B.esquadroes.forEach(function(e) { if (e.lugar !== "topo" && e.tipo !== "defesa") gt.fillRect(X(e.x) - u * 0.45, yb - u * 2.4, u * 0.9, u * 1.6); });
    if (B.proxima > 0 && B.estado === "batalha") {   // trégua: quanto falta para o ninho soltar a próxima onda (em pé, acima do mapa; deitado, abaixo)
      const seg = Math.ceil(B.proxima), txt = t("prox_onda", seg), tam = Math.round(u * 3.6), tx = M.x + M.w / 2, ty = Visor.empe ? M.y - u * 2.9 : yb + u * 2.8;
      gt.font = "800 " + tam + "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif"; gt.textAlign = "center"; gt.textBaseline = "middle";
      gt.lineWidth = Math.max(3, u * 0.9); gt.strokeStyle = "#150e2a"; gt.lineJoin = "round"; gt.strokeText(txt, tx, ty);
      gt.fillStyle = seg <= 3 && Math.floor(tempo * 4) % 2 ? "#ff8a5c" : "#5dffb0"; gt.fillText(txt, tx, ty);
      gt.textAlign = "left"; gt.textBaseline = "alphabetic";
    }
    const cx0 = X(C.x), cx1 = X(C.x + C.vw);   // o pedaço que a câmera mostra
    gt.strokeStyle = "#ffffff"; gt.lineWidth = Math.max(1, u * 0.35); gt.strokeRect(cx0, M.y - u * 0.2, Math.max(2, cx1 - cx0), M.h + u * 0.4);
  }

  // ---------- eventos do motor -> efeitos e som ----------
  let travaT = -9;
  function travar(s) { if (Cena.quieta || tempo - travaT < 0.5) return; travaT = tempo; Cena.trava = s; }   // no máximo duas vezes por segundo: dá peso sem engasgar
  function eventos(B) {
    const yRua = faixaY(0);
    B.eventos.forEach(function(e) {
      switch (e.t) {
        case "tiro": {
          const tam = e.tam || 1, y2 = faixaY(e.p2 === undefined ? 0 : e.p2) - (30 + Math.random() * 34) * tam, x2 = e.x2 - 8 * tam + aleatorio(-4, 4);
          if (e.topo) {   // metralhadora do muro: a bala sai da boca do cano lá no alto; as cápsulas caem atrás do muro
            const sq = esquadrao(B, e.uid); if (!sq) break;
            const P = topoPos(sq), mm = sq.membros[0], bc = ATLAS.torreta.boca[mm.angI || 0], bx = P.x + bc[0], by = P.y - 25 + bc[1];
            mm.coiceV = 1; bala(bx, by, x2, y2, 1); capsula(P.x - 6, P.y - 27, faixaY(sq.faixa ? 9 : -10) + 1, -aleatorio(40, 95));
            if (Math.random() < 0.2) fumaca(bx + 3, by - 2, true);
            Som.tocar("metralha"); break;
          }
          const b = BOCA[e.id] || [50, 57], y = faixaY(e.p || 0) - b[1], N = NOVO[e.id];
          bala(e.x + b[0], y, x2, y2, e.forte ? 2 : e.veiculo ? 1 : 0);
          if (N || VEIC[e.id]) { const sq = esquadrao(B, e.uid), mm = sq && sq.membros.filter(function(o) { return o.k === e.k; })[0]; if (mm) mm.tiroV = 1; }   // o boneco (ou a arma do veículo) dá o coice
          capsula(e.x + (N ? N.janela[0] : b[0] - 28), N ? faixaY(e.p || 0) + N.janela[1] : y - 2, faixaY(e.p || 0) + 1);   // a cápsula pula da arma, cai no chão e quica
          if (Math.random() < 0.3) fumaca(e.x + b[0] + 4, y - 2, true);
          Som.tocar(e.forte ? "tiroForte" : e.veiculo ? "metralha" : "tiro"); break;
        }
        case "tiroHeli": { const hb = ATLAS.apoio ? ATLAS.apoio.heli.boca : [30, -22], yh = Math.max(ALT_HELI, ceuY(e.y));   // sai da metralhadora da porta
          bala(e.x + hb[0], yh + hb[1], e.x2 + aleatorio(-6, 6), yRua - aleatorio(20, 50), 1); anim("boca_", e.x + hb[0], yh + hb[1], 0.09, { brilha: true, ang: Math.atan2(yRua - 35 - yh - hb[1], e.x2 - e.x - hb[0]) }); luz(e.x - C.x + hb[0], yh + hb[1], 20, "255,190,100", 0.7); Som.tocar("metralha"); break; }
        case "recargaTanque": capsula(e.x - 6, faixaY(e.p || 0) - 58, faixaY((e.p || 0) + 5) + 1, -aleatorio(50, 90), 2); Som.tocar("culatra"); break;   // o estojo vazio pula para fora e a culatra fecha
        case "radio": radio = { t: 0, dur: 2.6, txt: t("fala_artilharia") }; fx.push({ k: "alvo", x: e.x, y: faixaY(0), r: 150, t: 0, vida: 1.9 }); Som.tocar("radio"); break;
        case "assobio": Som.tocar("assobio"); fx.push({ k: "alvo", x: e.x, y: faixaY(0), r: 60, t: 0, vida: 0.8 }); break;
        case "arremessa": break;   // (o boneco inclina para trás em membro(); o som sai quando a granada larga a mão: "lanca")
        case "atropela": briga(e.x, faixaY(e.p || 0), e.morreu); poeira(e.x, faixaY(e.p || 0), e.morreu ? 8 : 3); if (e.morreu) C.tremor = Math.max(C.tremor, 0.15); Som.tocar("pisa"); break;
        case "torretaCaiu": { const P = topoXY(e.x, e.faixa); explodir(P.x, P.y - 2, 0); pedacos(P.x, P.y, 9, ["#4a5068", "#7a829c", "#e0a012"]); break; }
        case "canhao": fx.push({ k: "flash", x: e.x + BOCA.tanque[0] + 10, y: faixaY(e.p || 0) - BOCA.tanque[1], r: 52, t: 0, vida: 0.13 });
          for (let k = 0; k < 4; k++) fumaca(e.x + BOCA.tanque[0] + 4 + k * 8, faixaY(e.p || 0) - BOCA.tanque[1] - 2 - k * 3); poeira(e.x, faixaY(e.p || 0), 6); C.tremor = Math.max(C.tremor, 0.25); Som.tocar("canhao"); break;
        case "foguete": { const N = NOVO.bazuca, yb = faixaY(e.p || 0);   // o sopro sai por trás do tubo
          if (N) { fumaca(e.x + N.tras[0] - 6, yb + N.tras[1]); fumaca(e.x + N.tras[0] - 18, yb + N.tras[1] + 3, true); fumaca(e.x + N.boca[0] + 4, yb + N.boca[1], true); }
          else fumaca(e.x - 30, yb - 62);
          Som.tocar("foguete"); break; }
        case "salva": { const V = VEIC.misseis, yb = e.p === undefined ? yRua : faixaY(e.p);   // sopro por trás da caixa e fumaça na frente
          if (V) { for (let k = 0; k < 3; k++) fumaca(e.x + V.tras[0] - k * 9, yb + V.tras[1] + k * 4); fumaca(e.x + V.boca[0], yb + V.boca[1], true); } else { fumaca(e.x - 10, yRua - 104); fumaca(e.x - 22, yRua - 96); }
          Som.tocar("foguete"); break; }
        case "lanca": Som.tocar("lanca"); break;
        case "morteiro": { const y = faixaY(-3); for (let k = 0; k < 3; k++) fumaca(e.x + 16, y - 48 - k * 6, k > 0); poeira(e.x, y, 4);
          fx.push({ k: "alvo", x: e.x2, y: faixaY(0), r: MUNDO.morteiro.raio, t: 0, vida: e.dur }); C.tremor = Math.max(C.tremor, 0.1); Som.tocar("foguete"); break; }
        case "onda": if (Cena.quieta) break; if (!e.chefe) faixaOnda = { txt: t("onda_n", e.n), cor: "#ffe066", dur: 2.2, t: 0 };   // a onda do chefe tem a entrada dele (entradaChefe)
          if (e.chefe) alerta = 1; if (e.n > 1) Som.tocar("apito"); break;
        case "coleta": texto(e.x, pisoSub() - 110, "+" + e.valor, "#ffe066", 36, 1); soltaPepitas(e.x, pisoSub() - 70, 4); faiscas(e.x, pisoSub() - 70, 6, true); Som.tocar("moeda"); break;
        case "furia": faixaOnda = { txt: t("fogo_total"), cor: "#ffb347", grande: true, dur: 1.5, t: 0 }; clarao = Math.max(clarao, 0.9); C.tremor = Math.max(C.tremor, 0.5); Som.tocar("apito"); vibrar(60); break;
        case "furiaPronta": Som.tocar("combo"); break;
        case "ordem": Som.tocar("carta"); fx.push({ k: "anel", x: e.x, y: yRua - 4, r: 30, cor: "#5dffb0", t: 0, vida: 0.3 }); break;
        case "campoLimpo": faixaOnda = { txt: t("campo_limpo"), cor: "#5dffb0", dur: 2.4, t: 0 }; Som.tocar("apito"); break;   // a janela para avançar
        case "formacao": faixaOnda = { txt: t("forma_n", e.n), cor: "#aab4ff", dur: 1.1, t: 0 }; break;
        case "postura": faixaOnda = { txt: t(e.p === "atacar" ? "ordem_atacar" : "ordem_recuar"), cor: e.p === "atacar" ? "#ff9a3c" : "#4fd8ff", dur: 1.1, t: 0 }; Som.tocar("apito"); break;
        case "ninhoCaiu":
          for (let k = 0; k < 4; k++) explodir(e.x + aleatorio(-60, 60), yRua + 2, 2, k * 0.12);
          gosma(e.x, yRua - 50, 36); pedacos(e.x, yRua - 10, 28, ["#573763", "#84568f", "#7fe86c", "#33203c"]); poeira(e.x, yRua, 16);
          texto(e.x, C.topo - 70, "+" + fmt(e.premio), "#ffe066", 44, 1.8); soltaPepitas(e.x, C.topo + 20, 8);
          faixaOnda = { txt: t(e.restam ? "ninho_caiu" : "ninhos_fim"), cor: "#5dffb0", grande: true, dur: 2.2, t: 0 };
          travar(0.12); C.tremor = 0.9; clarao = Math.max(clarao, 0.8); Som.tocar("explosaoGrande"); Som.tocar("muroCaiu"); vibrar(90); break;
        case "horda": if (e.auto && tempo - pragaAviso > 20) { pragaAviso = tempo; faixaOnda = { txt: t("praga_transborda"), cor: "#b8f28a", dur: 2.2, t: 0 }; } break;   // versus: a praga encheu e a horda saiu sozinha
        case "tempoExtra": faixaOnda = { txt: t("tempo_extra", e.seg), cor: "#ff7ad9", dur: 1.5, t: 0 }; Som.tocar("apito"); break;   // versus: muro derrubado deu mais tempo à horda
        case "enxame": texto(e.x - 60, C.topo - 40, t("enxame"), "#ff7ad9", 34, 1.4); gosma(e.x - 50, yRua - 24, 14); C.tremor = Math.max(C.tremor, 0.35); Som.tocar("rugido"); break;
        case "postoTomado": texto(e.x, C.topo - 30, t("posto_tomado"), "#5dffb0", 32, 1.6); faiscas(e.x + 23, faixaY(-14) - 72, 8, true); Som.tocar("combo"); break;
        case "postoPerdido": texto(e.x, C.topo - 30, t("posto_perdido"), "#ff4f6a", 32, 1.6); Som.tocar("erro"); break;
        case "combo": combo.bonus = e.bonus; combo.tb = 0; soltaPepitas(C.x + C.vw - 60, C.topo - 30, 5); Som.tocar("combo"); break;
        case "vitoria": faixaOnda = { txt: t("vitoria"), cor: "#5dffb0", grande: true, dur: 2.6, t: 0 }; clarao = Math.max(clarao, 0.6);
          for (let k = 0; k < 8; k++) fx.push({ k: "gat", t: -0.1 - k * 0.3, vida: 0.03, f: function() {   // fogos estourando no céu
            const fxx = C.x + aleatorio(0.1, 0.9) * C.vw, fy = aleatorio(24, Math.max(40, C.topo - 40)), cor = ["#ffe066", "#5dffb0", "#4fd8ff", "#ff7ad9", "#ffffff"][k % 5];
            for (let j = 0; j < 22; j++) { const a = j / 22 * 6.283, v = aleatorio(70, 135); grao(fxx, fy, Math.cos(a) * v, Math.sin(a) * v - 20, cor, aleatorio(0.7, 1.2), 2, 90, true, true); }
            fx.push({ k: "flash", x: fxx, y: fy, r: 64, t: 0, vida: 0.22 });
          } });
          for (let k = 0; k < 70; k++) grao(C.x + Math.random() * C.vw, -10 - Math.random() * 60, aleatorio(-30, 30), aleatorio(60, 150), ["#ffe066", "#5dffb0", "#4fd8ff", "#ff4fa3", "#ffffff"][k % 5], aleatorio(1.4, 2.6), 2 + (k % 2), 30, true);
          break;
        case "derrota": faixaOnda = { txt: t("derrota"), cor: "#ff4f6a", grande: true, dur: 2, t: 0 }; alerta = 1; break;
        case "chama": {
          const b = BOCA.lancachamas, y = faixaY(e.p || 0) - b[1], ate = Math.max(60, (e.ate || 200) - b[0]);   // o jato sai do bocal e vai até o zumbi mais perto
          for (let k = 0; k < 3; k++) anim(k === 2 ? "chag_" : "cha_", e.x + b[0] + 2, y + aleatorio(-2, 2), 0.4, { vx: ate / 0.4 * aleatorio(0.7, 1.1), vy: aleatorio(-22, 22) - 12, brilha: true });   // labaredas voando até o zumbi
          for (let k = 0; k < 3; k++) grao(e.x + b[0] + 2, y + aleatorio(-2, 2), ate / 0.4 * aleatorio(0.7, 1.1), aleatorio(-22, 22) - 12, CORES_FOGO[k % 4], 0.4, 1 + (k % 2), -30, true);
          luz(e.x + b[0] + ate * 0.5 - C.x, y, ate * 0.6, "255,150,60", 0.35); Som.tocar("chama"); break;
        }
        case "explosao": {
          const sub = e.y > 100, y = sub ? pisoSub() - 20 : yRua - 14, tam = e.raio >= 95 ? 2 : e.raio >= 62 ? 1 : 0;   // três tamanhos desenhados (nada de esticar o desenho)
          explodir(e.x, sub ? pisoSub() : yRua + 2, tam); poeira(e.x, y + 14, 8); pedacos(e.x, y + 10, 6, ["#4a3a6a", "#6a5a78", "#ffad2b"]);
          faiscas(e.x, y, 6 + tam * 4, true);
          if (!sub) { if (marcas.length < 26) marcas.push({ x: e.x, y: faixaY(1), r: RAIO_EXP[tam] * 0.62, t: 0 }); fx.push({ k: "anel", x: e.x, y: yRua - 4, r: e.raio * 1.1, cor: "#ffd9a0", t: 0, vida: 0.28 }); }
          if (e.grande || e.raio >= 100) clarao = Math.max(clarao, 0.5);
          if (e.grande) travar(0.05);
          C.tremor = Math.max(C.tremor, e.grande ? 0.45 : 0.25); Som.tocar(e.grande ? "explosaoGrande" : "explosao"); vibrar(e.grande ? 40 : 15); break;
        }
        case "morte": {
          const sub = e.y > 100, y = sub ? pisoSub() : faixaY(e.p || 0);
          if (e.lanca && !sub && !e.estourou && !e.chefe && e.tam < 1.8)   // morreu na explosão: o corpo sai voando e cai mais longe
            fx.push({ k: "voa", id: e.id, nome: e.id + "_b0", x: e.x, y: y, yy: -24 * e.tam, vx: e.lanca * aleatorio(80, 230), vy: -aleatorio(340, 580), giro: (Math.random() < 0.5 ? -1 : 1) * aleatorio(5, 11), chao: true, t: 0, vida: 2.2 });
          else if (!e.estourou && !e.voando) fx.push({ k: "corpo", id: e.id, x: e.x, y: y, t: 0, vida: 1.5 });
          anim(e.tam >= 1.5 ? "gosg_" : "gos_", e.x, y - 26 * e.tam, 0.45, { vira: Math.random() < 0.5 }); gosma(e.x, y - 30 * e.tam, 5 + Math.round(e.tam * 3));
          if (!sub) { fx.push({ k: "anel", x: e.x, y: y - 3, r: 20 + e.tam * 16, cor: "#8dffb4", t: 0, vida: 0.2 }); luz(e.x - C.x, y - 24 * e.tam, 20 + 14 * e.tam, "150,255,180", 0.7); }
          if (!sub && pocas.length < 40) pocas.push({ x: e.x + 6, y: y + 2, t: 0 });
          if (e.chefe) { for (let k = 0; k < 6; k++) explodir(e.x + aleatorio(-70, 70), y - aleatorio(0, 120), k % 2 ? 2 : 1, k * 0.13); C.tremor = 0.8; clarao = 1; Som.tocar("vitoria"); }
          else Som.tocar("morte");
          if (e.premio > 0) {   // o minério do zumbi voa até o contador (zumbi grande solta mais e mostra o número)
            if (!sub) soltaPepitas(e.x, y - 40 * e.tam, e.chefe ? 12 : e.tam >= 1.3 ? 3 : 1);
            if (e.tam >= 1.3 && !sub) texto(e.x, y - 70 * e.tam, "+" + e.premio, "#ffd23f", 26, 0.9);
          }

          break;
        }
        case "voou": break;   // (o corpo arremessado agora sai do evento "morte")
        case "golpe": poeira(e.x + 14, yRua - 30, 2); if (e.gigante) C.tremor = Math.max(C.tremor, 0.2); Som.tocar("golpe"); break;
        case "golpeMuro": { const m = B.muros.filter(function(mm) { return mm.x === e.x; })[0]; if (m) m.golpe = 0.12; poeira(e.x + 22, yRua - aleatorio(10, 70), 2); faiscas(e.x + 20, yRua - aleatorio(16, 64), 2); Som.tocar("golpe"); break; }
        case "muroCaiu":
          pedacos(e.x, C.topo + 50, 22, e.camada === 0 ? ["#9c5828", "#c88238", "#b89a86"] : e.camada === 1 ? ["#8a86a0", "#5f5a78", "#bcb8cc"] : ["#7c88a8", "#b4c0d8", "#444c6c"]);
          poeira(e.x, C.topo + 50, 14); for (let k = 0; k < 3; k++) fumaca(e.x + aleatorio(-20, 20), C.topo + 20 - k * 22);
          texto(e.x - 60, C.topo - 60, "+" + fmt(e.bonus), "#ffe066", 44, 1.8);
          travar(0.1); C.tremor = 0.7; clarao = Math.max(clarao, 0.7); alerta = 1; Som.tocar("muroCaiu"); vibrar(80); break;
        case "gosma": anim("gos_", e.x, yRua - 20, 0.4); gosma(e.x, yRua - 20, 5); Som.tocar("gosma"); break;
        case "cospe": Som.tocar("cospe"); break;
        case "grito": fx.push({ k: "anel", x: e.x, y: yRua - 40, r: 200, cor: "#4fd8ff", t: 0, vida: 0.6 }); Som.tocar("grito"); break;
        case "rugido": fx.push({ k: "anel", x: e.x, y: yRua - 50, r: 260, cor: "#ff4fa3", t: 0, vida: 0.7 }); C.tremor = 0.4; Som.tocar("rugido"); break;
        case "necro": fx.push({ k: "anel", x: e.x, y: yRua - 50, r: 230, cor: "#ff4fa3", t: 0, vida: 0.8 }); Som.tocar("rugido"); break;
        case "arremesso": Som.tocar("rugido"); break;
        case "chefe": Som.tocar("rugido"); C.tremor = 0.5; alerta = 1; if (e.id && !Cena.quieta) entrada = { id: e.id, t: 0, dur: 2.3 }; break;
        // v15: reforços e regras especiais
        case "reforcoPronto": faixaOnda = null; Som.tocar("nivel"); clarao = Math.max(clarao, 0.5); break;
        case "reforcoEscolhido": Som.tocar("reforco"); clarao = Math.max(clarao, 0.7); { const mx = Batalha.muroFrente().x;
          fx.push({ k: "anel", x: mx, y: yRua - 30, r: 240, cor: "#ffe066", t: 0, vida: 0.7 }); faiscas(mx, yRua - 50, 18, true); } break;
        case "raio": { const y = faixaY(e.p || 0); riscos.push({ x: e.x, y: y, t: 0, pts: null }); faiscas(e.x, y - 26 * (e.tam || 1), 9); luz(e.x - C.x, y - 40, 70, "170,210,255", 1);
          fx.push({ k: "anel", x: e.x, y: y - 3, r: 46, cor: "#bfe4ff", t: 0, vida: 0.25 }); C.tremor = Math.max(C.tremor, 0.16); Som.tocar("raio"); break; }
        case "critico": if (tempo - critT > 0.1) { critT = tempo; texto(e.x + aleatorio(-10, 10), faixaY(e.p || 0) - 66 * e.tam - 14, String(e.v) + "!", "#ff7a3c", 30, 0.6); } break;
        case "levantou": poeira(e.x, faixaY(e.p || 0), 7); fx.push({ k: "anel", x: e.x, y: faixaY(e.p || 0) - 20, r: 54, cor: "#b8f28a", t: 0, vida: 0.4 }); if (Math.random() < 0.3) Som.tocar("grito"); break;
        case "gosmaCaiu": gosma(e.x, yRua - 14, 9); fx.push({ k: "anel", x: e.x, y: yRua - 4, r: 62, cor: "#b8f28a", t: 0, vida: 0.22 }); Som.tocar("gosma"); break;
        case "ondaVencida": faixaOnda = { txt: t("onda_ok", e.n), cor: "#5dffb0", dur: 1.9, t: 0 }; Som.tocar("combo"); soltaPepitas(C.x + C.vw / 2, C.topo - 20, 6); if (e.n % 5 === 0) { clarao = 1; Som.tocar("trovao"); } break;
        case "caiu": poeira(e.x, yRua, 5); break;
        case "saiDoChao": poeira(e.x, yRua, 10); pedacos(e.x, yRua, 6, ["#5a3a5a", "#4e3252", "#74506a"]); Som.tocar("golpe"); break;
        case "baixa": if (e.atropelado) { Som.tocar("baixa"); break; } fumaca(e.x, yRua - 40); if (e.veiculo) { explodir(e.x, yRua + 2, 2); pedacos(e.x, yRua - 10, 10, ["#4a5068", "#7a829c", "#3f5230"]); Som.tocar("explosaoGrande"); } else Som.tocar("baixa"); break;
        case "cura": { const sq = esquadrao(B, e.uid), mm = sq && sq.membros.filter(function(o) { return o.k === e.k; })[0]; if (mm) mm.curaV = 0.6; }   // o médico segura o borrifo
          texto(e.x, yRua - 110, "+", "#5dffb0", 30, 0.8); for (let k = 0; k < 3; k++) anim("cura_", e.x + aleatorio(-14, 14), yRua - 50 - k * 9, 0.7, { vy: -aleatorio(22, 40), brilha: true, some: true, t: -k * 0.1 }); break;
        case "recarrega": { const b = BOCA[e.id]; if (b && !NOVO[e.id]) capsula(e.x + b[0] - 22, faixaY(e.p || 0) - b[1] + 6, faixaY(e.p || 0) + 1, aleatorio(-12, 12), 1); Som.tocar("recarga"); break; }   // o carregador vazio cai
        case "superaqueceu":
          if (e.topo) { const P = topoXY(e.x, e.faixa); for (let k = 0; k < 3; k++) fumaca(P.x + 35, P.y - 25 - k * 8, true); }
          else for (let k = 0; k < 3; k++) fumaca(e.x + 50, yRua - 60 - k * 8, true);
          Som.tocar("chiado"); break;
        case "reforco": faiscas(e.x, C.topo - 10, 10); faiscas(e.x, C.topo + 30, 8); texto(e.x, C.topo - 90, "+", "#7ae8ff", 44); Som.tocar("reforco"); break;
        case "suprimentos": fx.push({ k: "caixa", x: e.x, y: faixaY(6), t: 0, vida: 3 }); texto(e.x, C.topo - 70, "+" + e.valor, "#ffe066", 40, 1.6); Som.tocar("moeda"); break;
        case "carta": poeira(e.x, yRua, 8); Som.tocar("carta"); break;
        case "fabrica": texto(e.x, pisoSub() - 110, "+", "#ffe066", 44); poeira(e.x, pisoSub(), 12); faiscas(e.x, pisoSub() - 50, 10, true); Som.tocar("reforco"); break;
        case "guarda": texto(e.x, pisoSub() - 70, "+", "#5dffb0", 40); poeira(e.x, pisoSub(), 8); faiscas(e.x, pisoSub() - 22, 10, true); Som.tocar("reforco"); break;
        case "tiroGuarda": { const V = VEIC.torreta, bx = e.x + (V ? V.boca[0] : 30) * 0.74, by = pisoSub() + (V ? V.boca[1] : -24) * 0.74, y2 = pisoSub() - aleatorio(8, 22);
          bala(bx, by, e.x2 + aleatorio(-4, 4), y2, 1); impacto(e.x2, y2, false); if (Math.random() < 0.5) capsula(e.x - 8, by, pisoSub(), -aleatorio(30, 70)); Som.tocar("metralha"); break; }
        case "fabricaCaiu": { const f = B.fabricas.filter(function(ff) { return ff.x === e.x; })[0]; if (f) f.caiu = true; explodir(e.x, pisoSub(), 2); pedacos(e.x, pisoSub(), 14, ["#96484a", "#7c88a8", "#f8c832"]); C.tremor = 0.5; Som.tocar("explosaoGrande"); break; }
        case "fala": { const tx = t(e.chave); if (!Cena.quieta && !falas.some(function(f) { return f.texto === tx; })) falas.push({ uid: e.uid, k: e.k, texto: tx, t: 0 }); break; }   // a mesma frase não aparece em dois balões ao mesmo tempo
        case "suporte": Som.tocar(e.id === "helicoptero" ? "heli" : e.id === "bombardeio" ? "aviao" : "apito"); break;
        case "arameCaiu": poeira(e.x + 40, yRua, 8); pedacos(e.x + 40, yRua + 10, 8, ["#5d6478", "#9aa4ba", "#2e3240"]); break;
      }
    });
    B.eventos.length = 0;
  }

  // ---------- minério voando até o contador ----------
  function alvoHud() {
    if (alvoCache && tempo - alvoT < 1) return alvoCache;
    const e = el("hudRec"); if (!e || !e.parentNode) return null; const r = e.parentNode.getBoundingClientRect(); if (!r.width) return null;
    alvoT = tempo; alvoCache = Visor.paraLogico(r.left + r.height * 0.6, r.top + r.height / 2); return alvoCache;
  }
  function soltaPepitas(wx, ay, n) {
    const alvo = alvoHud(); if (!alvo) return;
    for (let k = 0; k < n && pepitas.length < 40; k++) pepitas.push({ x0: telaX(wx) + aleatorio(-14, 14), y0: telaY(ay) + aleatorio(-10, 10), x1: alvo.x, y1: alvo.y, t: -k * 0.05, dur: aleatorio(0.5, 0.75), lado: aleatorio(-90, 90) });
  }
  function chegouPepita() {
    Som.tocar("pepita");
    if (tempo - ultPulso < 0.12) return; ultPulso = tempo;
    const c = el("hudRec") && el("hudRec").parentNode; if (c && c.animate) c.animate([{ transform: "scale(1.16)" }, { transform: "scale(1)" }], { duration: 150 });
  }
  // moldura escura nos cantos (puxa o olho para o meio) + clarão das explosões grandes + alerta vermelho (chefe, muro caindo)
  function moldura(gt, dt) {
    const w = C.vw * C.esc, h = C.vh * C.esc, cx = C.rx + w / 2, cy = C.ry + h * 0.45;
    if (!VINHETA) {
      VINHETA = document.createElement("canvas"); VINHETA.width = 128; VINHETA.height = 72; const x = VINHETA.getContext("2d"); x.scale(1, 72 / 128);
      const gv2 = x.createRadialGradient(64, 58, 44, 64, 58, 92); gv2.addColorStop(0, "rgba(10,4,30,0)"); gv2.addColorStop(1, "rgba(10,4,30,0.55)"); x.fillStyle = gv2; x.fillRect(0, 0, 128, 128);
    }
    gt.drawImage(VINHETA, C.rx, C.ry, w, h);
    let gr = null;
    if (alerta > 0) {
      alerta -= dt * 0.55; const f = Math.max(0, alerta) * (0.55 + 0.45 * Math.sin(tempo * 9));
      gr = gt.createRadialGradient(cx, cy, h * 0.42, cx, cy, Math.hypot(w, h) * 0.6); gr.addColorStop(0, "rgba(255,40,90,0)"); gr.addColorStop(1, "rgba(255,40,90," + (0.42 * f).toFixed(3) + ")");
      gt.fillStyle = gr; gt.fillRect(C.rx, C.ry, w, h);
    }
    const Bf = Batalha.B;
    if (Bf && Bf.furia && Bf.furia.t > 0) {   // FOGO TOTAL: as bordas ardem em laranja enquanto dura
      const f = Math.min(1, Bf.furia.t) * (0.6 + 0.4 * Math.sin(tempo * 11));
      gr = gt.createRadialGradient(cx, cy, h * 0.4, cx, cy, Math.hypot(w, h) * 0.6); gr.addColorStop(0, "rgba(255,150,40,0)"); gr.addColorStop(1, "rgba(255,150,40," + (0.4 * f).toFixed(3) + ")");
      gt.fillStyle = gr; gt.fillRect(C.rx, C.ry, w, h);
    }
    if (clarao > 0) { gt.fillStyle = "rgba(255,244,220," + (Math.min(1, clarao) * 0.26).toFixed(3) + ")"; gt.fillRect(C.rx, C.ry, w, h); clarao -= dt * 4.5; }
  }

  // ---------- por cima, na resolução da tela: balões de fala e números ----------
  function porCima(gt, B, dt) {
    for (let i = textos.length - 1; i >= 0; i--) {
      const e = textos[i]; e.t += dt; if (e.t > e.vida) { textos.splice(i, 1); continue; }
      const k = e.t / e.vida, x = telaX(e.x), y = telaY(e.y) - k * 46;
      gt.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; gt.font = "900 " + e.tam + "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif"; gt.textAlign = "center";
      gt.lineWidth = 6; gt.strokeStyle = "#150e2a"; gt.lineJoin = "round"; gt.strokeText(e.txt, x, y); gt.fillStyle = e.cor; gt.fillText(e.txt, x, y);
      gt.globalAlpha = 1; gt.textAlign = "left";
    }
    if (!B) { falas.length = 0; radio = null; return; }
    if (/^(jogo|pausa|reforco)$/.test(Telas.atual)) minimapa(gt, B);
    if (radio) {   // pedido de artilharia pelo rádio: aparelho, ondas e a frase
      const r = radio; r.t += dt;
      if (r.t > r.dur) radio = null;
      else {
        const u = Math.max(2, Math.round(C.esc * 1.5)), entra = Math.min(1, r.t * 7), tam = Math.round(u * 9.5);
        gt.font = "800 " + tam + "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif";
        const wt = gt.measureText(r.txt).width, w = wt + u * 30, h = u * 15;
        // deitado: no canto esquerdo, logo abaixo dos contadores (a dica do meio fica livre) · em pé: no meio, abaixo da dica
        const x = Math.round(Visor.empe ? C.rx + C.vw * C.esc / 2 - w / 2 : C.rx + u * 5 - (1 - entra) * u * 8), y = Math.round(Visor.empe ? C.ry + C.vh * C.esc * 0.3 - (1 - entra) * u * 5 : Math.max(88, C.ry + u * 4));
        gt.globalAlpha = r.t > r.dur - 0.4 ? (r.dur - r.t) / 0.4 : entra;
        gt.fillStyle = "#150e2a"; gt.fillRect(x - u, y - u, w + u * 2, h + u * 2); gt.fillStyle = "#2c3a2a"; gt.fillRect(x, y, w, h); gt.fillStyle = "#3f5230"; gt.fillRect(x, y, w, u);
        const rx = x + u * 3, ry = y + u * 4;   // o aparelho
        gt.fillStyle = "#150e2a"; gt.fillRect(rx - u, ry - u, u * 9, u * 10); gt.fillRect(rx + u * 5, ry - u * 5, u * 2, u * 5);
        gt.fillStyle = "#63804a"; gt.fillRect(rx, ry, u * 7, u * 8); gt.fillStyle = "#96b673"; gt.fillRect(rx, ry, u * 7, u); gt.fillStyle = "#252f1e"; gt.fillRect(rx + u, ry + u * 2, u * 5, u * 2);
        gt.fillStyle = "#c8c6e0"; gt.fillRect(rx + u * 5.5, ry - u * 4, u, u * 4);
        gt.fillStyle = Math.floor(r.t * 8) % 2 ? "#ff5a4a" : "#7a2a2a"; gt.fillRect(rx + u, ry + u * 5.5, u * 1.5, u * 1.5);
        gt.fillStyle = "#252f1e"; for (let i = 0; i < 3; i++) gt.fillRect(rx + u * 3.4 + i * u * 1.1, ry + u * 5.5, u * 0.6, u * 1.5);
        gt.fillStyle = "#b6f08a"; for (let i = 0; i < 7; i++) { const a = Math.round(u * (1.5 + 4.5 * Math.abs(Math.sin(r.t * 13 + i * 1.3)))); gt.fillRect(x + u * 13 + i * u * 1.6, y + h / 2 - a / 2, u, a); }   // a voz saindo
        gt.fillStyle = "#f2ffe0"; gt.textAlign = "left"; gt.textBaseline = "middle"; gt.fillText(r.txt, x + u * 26, y + h / 2 + u * 0.5); gt.textBaseline = "alphabetic";
        gt.globalAlpha = 1;
      }
    }
    if (faixaOnda) {
      const f = faixaOnda; f.t += dt; if (f.t > f.dur) faixaOnda = null;
      else {
        const entra = Math.min(1, f.t * 5), sai = f.t > f.dur - 0.35 ? (f.dur - f.t) / 0.35 : 1, x = C.rx + C.vw * C.esc / 2, y = C.ry + C.vh * C.esc * ((f.grande ? 0.29 : 0.2) + (mapaGeo() ? (Visor.empe ? 0.05 : 0.09) : 0) + (!f.grande && el("dica").textContent ? (Visor.empe ? 0.05 : 0.13) : 0)), W = C.vw * C.esc;   // com o minimapa na tela o letreiro desce (não tapa o mapa nem a contagem da trégua)
        let tam = f.grande ? 92 : Visor.empe ? 46 : 36; const fonte = "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif";
        gt.globalAlpha = Math.max(0, Math.min(entra, sai)); gt.textAlign = "center"; gt.textBaseline = "middle";
        gt.font = "900 " + tam + fonte; let larg = gt.measureText(f.txt).width; const cabe = W * (f.grande ? 0.9 : 0.8); if (larg > cabe) { tam = Math.floor(tam * cabe / larg); gt.font = "900 " + tam + fonte; larg = gt.measureText(f.txt).width; }
        const hh = Math.round(tam * (f.grande ? 1.15 : 1.2)), w = (f.grande ? W : Math.min(W, larg + tam * 2.4)) * (0.4 + 0.6 * entra), x0 = x - w / 2, b = Math.max(3, Math.round(tam * 0.06)), Mf = mapaGeo(), y0 = Math.round(Math.max(y - hh / 2, Mf ? Mf.y + Mf.h + Mf.u * (!Visor.empe && B.proxima > 0 ? 5 : 2.2) + b : 0)), p = f.grande ? 0 : hh * 0.36; Cena.faixaR = { x: x, y0: y0 - b, y1: y0 + hh + b };
        const fita = function(d) { gt.beginPath(); gt.moveTo(x0 - d - p, y0 - d); gt.lineTo(x0 + w + d + p, y0 - d); gt.lineTo(x0 + w + d, y0 + hh / 2); gt.lineTo(x0 + w + d + p, y0 + hh + d); gt.lineTo(x0 - d - p, y0 + hh + d); gt.lineTo(x0 - d, y0 + hh / 2); gt.closePath(); gt.fill(); };
        gt.fillStyle = "rgba(16,9,36,0.94)"; fita(b); const gr = gt.createLinearGradient(x0, 0, x0 + w, 0); gr.addColorStop(0, "#1b1138"); gr.addColorStop(0.5, "#3b2a72"); gr.addColorStop(1, "#1b1138"); gt.fillStyle = gr; fita(0);
        gt.fillStyle = f.cor; gt.fillRect(x0 + p * 0.4, y0 + b, (w - p * 0.8) * entra, b); gt.fillRect(x0 + p * 0.4 + (w - p * 0.8) * (1 - entra), y0 + hh - b * 2, (w - p * 0.8) * entra, b);
        if (entra >= 1) { const bx = x0 + ((f.t * 1.6) % 2.4) / 1.2 * w; gt.save(); gt.beginPath(); gt.rect(x0, y0 + b * 2, w, hh - b * 4); gt.clip(); gt.fillStyle = "rgba(255,255,255,0.13)"; gt.beginPath(); gt.moveTo(bx, y0); gt.lineTo(bx + hh * 0.5, y0); gt.lineTo(bx, y0 + hh); gt.lineTo(bx - hh * 0.5, y0 + hh); gt.closePath(); gt.fill(); gt.restore(); }   // um brilho passa pela fita
        const ty = y0 + hh / 2 + tam * 0.03, z = 1 + 0.35 * (1 - entra); gt.save(); gt.translate(x, ty); gt.scale(z, z); gt.lineWidth = Math.max(5, tam * 0.13); gt.strokeStyle = "#150e2a"; gt.lineJoin = "round"; gt.strokeText(f.txt, 0, 0); gt.fillStyle = f.cor; gt.fillText(f.txt, 0, 0); gt.restore();
        gt.globalAlpha = 1; gt.textAlign = "left"; gt.textBaseline = "alphabetic";
      }
    }
    for (let i = pepitas.length - 1; i >= 0; i--) {
      const p = pepitas[i]; p.t += dt; if (p.t < 0) continue;
      const k = p.t / p.dur; if (k >= 1) { pepitas.splice(i, 1); chegouPepita(); continue; }
      const u = k * k * (3 - 2 * k), sobe = Math.sin(k * Math.PI) * (1 - k), x = Math.round(p.x0 + (p.x1 - p.x0) * u + p.lado * sobe), y = Math.round(p.y0 + (p.y1 - p.y0) * u - 70 * sobe);
      gt.fillStyle = "#150e2a"; gt.fillRect(x - 9, y - 7, 18, 14); gt.fillStyle = "#ffb52b"; gt.fillRect(x - 6, y - 4, 12, 8); gt.fillStyle = "#ffe066"; gt.fillRect(x - 6, y - 4, 12, 3); gt.fillStyle = "#fff6c8"; gt.fillRect(x - 4, y - 4, 4, 2);
    }
    if (B.combo !== combo.n) { if (B.combo > combo.n) combo.pop = 1; combo.n = B.combo; }
    const idade = B.tBatalha - B.comboT, janela = MUNDO.combo.tempo;
    if (B.combo >= 5 && idade < janela && B.estado === "batalha" && Jogo.vivo && Jogo.ctlH) {   // sequência de abates (e o bônus de cada marco)
      const resto = 1 - idade / janela; combo.pop -= dt * 6; combo.tb += dt;
      const cor = B.combo >= 50 ? "#ff4fa3" : B.combo >= 25 ? "#ff7a3c" : B.combo >= 10 ? "#ffd23f" : "#ffffff";
      const tam = Math.round((B.combo >= 50 ? 86 : B.combo >= 25 ? 74 : B.combo >= 10 ? 64 : 54) * (1 + 0.3 * Math.max(0, combo.pop)));
      const x = C.rx + C.vw * C.esc - 28, y = C.ry + C.vh * C.esc * (Visor.empe ? 0.2 : 0.32), fonte = "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif";
      gt.globalAlpha = Math.min(1, resto * 3); gt.font = "900 " + tam + fonte; gt.textAlign = "right";
      gt.lineWidth = 10; gt.strokeStyle = "#150e2a"; gt.lineJoin = "round"; gt.strokeText("x" + B.combo, x, y); gt.fillStyle = cor; gt.fillText("x" + B.combo, x, y);
      gt.fillStyle = "#150e2a"; gt.fillRect(x - 124, y + 10, 124, 10); gt.fillStyle = cor; gt.fillRect(x - 122, y + 12, Math.round(120 * resto), 6);
      if (combo.tb < 1.4) { gt.globalAlpha = combo.tb > 1 ? (1.4 - combo.tb) / 0.4 : 1; gt.font = "900 40" + fonte; gt.strokeText("+" + combo.bonus, x, y + 58 - combo.tb * 10); gt.fillStyle = "#ffd23f"; gt.fillText("+" + combo.bonus, x, y + 58 - combo.tb * 10); }
      gt.globalAlpha = 1; gt.textAlign = "left";
    }
    if (Cena.mira) {   // mira do morteiro (mouse): anel que enche enquanto recarrega
      const m = Cena.mira, k = 1 - Math.max(0, B.morteiro.cd) / (B.morteiro.rec || MUNDO.morteiro.recarga), cor = k >= 1 ? "#ffe066" : "#c8c6e0";
      gt.lineWidth = 7; gt.strokeStyle = "#150e2a"; gt.beginPath(); gt.arc(m.x, m.y, 24, 0, 6.3); gt.stroke();
      gt.lineWidth = 3; gt.strokeStyle = "rgba(255,255,255,0.25)"; gt.beginPath(); gt.arc(m.x, m.y, 24, 0, 6.3); gt.stroke();
      gt.strokeStyle = cor; gt.beginPath(); gt.arc(m.x, m.y, 24, -Math.PI / 2, -Math.PI / 2 + 6.283 * k); gt.stroke();
      gt.fillStyle = "#150e2a"; gt.fillRect(m.x - 3, m.y - 12, 6, 24); gt.fillRect(m.x - 12, m.y - 3, 24, 6); gt.fillStyle = cor; gt.fillRect(m.x - 1, m.y - 10, 2, 20); gt.fillRect(m.x - 10, m.y - 1, 20, 2);
    }
    const baloes = [];
    for (let i = falas.length - 1; i >= 0; i--) {
      const f = falas[i]; f.t += dt; if (f.t > 2.4) { falas.splice(i, 1); continue; }
      const e = B.esquadroes.filter(function(o) { return o.uid === f.uid; })[0]; if (!e) { falas.splice(i, 1); continue; }
      const m = e.membros.filter(function(mm) { return mm.k === f.k; })[0] || e.membros[0]; if (!m) continue;
      const x = telaX(e.x + m.dx), y = telaY(faixaY(m.p) - (e.tipo === "veiculo" ? 126 : 104)), tam = 24;
      gt.font = "800 " + tam + "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif";
      const w = gt.measureText(f.texto).width + 26, h = tam + 18, sobe = Math.min(1, f.t * 6), bx = limitar(x - w / 2, 8, Visor.largura - w - 8);
      gt.globalAlpha = f.t > 2 ? (2.4 - f.t) / 0.4 : 1;
      const Mp = mapaGeo(), by = Math.max(Mp ? Mp.y + Mp.h + 10 : 86, y - h - (1 - sobe) * 10);   // nunca atrás dos botões de cima
      if (baloes.some(function(b) { return bx < b[0] + b[2] + 10 && bx + w + 10 > b[0] && by < b[1] + h + 14 && by + h + 14 > b[1]; })) { gt.globalAlpha = 1; continue; }   // nunca um balão por cima do outro
      baloes.push([bx, by, w]);
      gt.fillStyle = "#150e2a"; gt.fillRect(bx - 4, by - 4, w + 8, h + 8); gt.fillStyle = "#ffffff"; gt.fillRect(bx, by, w, h);
      gt.fillStyle = "#150e2a"; gt.fillRect(x - 10, by + h + 4, 16, 4); gt.fillRect(x - 6, by + h + 8, 8, 4); gt.fillStyle = "#ffffff"; gt.fillRect(x - 6, by + h, 8, 4); gt.fillRect(x - 2, by + h + 4, 4, 4);
      gt.fillStyle = "#150e2a"; gt.textAlign = "left"; gt.textBaseline = "middle"; gt.fillText(f.texto, bx + 13, by + h / 2 + 1); gt.textBaseline = "alphabetic";
      gt.globalAlpha = 1;
    }
  }

  // raio do reforço "tempestade": risco quebrado do céu até o zumbi, em dois traços
  function desenhaRiscos(dt) {
    for (let i = riscos.length - 1; i >= 0; i--) {
      const r = riscos[i]; r.t += dt; if (r.t > 0.26) { riscos.splice(i, 1); continue; }
      if (!r.pts || r.t > 0.12 && !r.b) { if (r.t > 0.12) r.b = true; r.pts = [[r.x + aleatorio(-40, 40), 0]]; let y = 0; while (y < r.y - 26) { y += aleatorio(14, 30); const k = Math.min(1, y / r.y); r.pts.push([r.pts[0][0] + (r.x - r.pts[0][0]) * k + aleatorio(-13, 13) * (1 - k * 0.6), Math.min(y, r.y)]); } r.pts.push([r.x, r.y]); }
      g.globalAlpha = Math.min(1, (0.26 - r.t) / 0.1);
      [[5, "#5a9cff"], [2, "#ffffff"]].forEach(function(l) { g.fillStyle = l[1]; for (let k = 1; k < r.pts.length; k++) { const a = r.pts[k - 1], b = r.pts[k], n = Math.max(1, Math.round((b[1] - a[1]) / 2)); for (let q = 0; q < n; q++) g.fillRect(R(a[0] + (b[0] - a[0]) * q / n - C.x - l[0] / 2), R(a[1] + (b[1] - a[1]) * q / n), l[0], 3); } });
      g.globalAlpha = 1; luz(r.x - C.x, r.y - 30, 90, "170,210,255", 0.9 * (1 - r.t / 0.26));
    }
  }
  // ENTRADA DO CHEFE: tarjas em cima e embaixo, o retrato dele entrando pelo lado e o nome grande. Não para a batalha.
  function entradaChefe(gt, dt) {
    if (!entrada) return;
    const e = entrada; e.t += dt; if (e.t > e.dur) { entrada = null; return; }
    const W = C.vw * C.esc, H = C.vh * C.esc, k = Math.min(1, e.t * 5) * Math.min(1, (e.dur - e.t) * 4), suave = k * k * (3 - 2 * k), h = Math.round(H * 0.24), y = C.ry + H * (Visor.empe ? 0.3 : 0.33);
    gt.fillStyle = "rgba(21,14,42," + (0.35 * suave).toFixed(3) + ")"; gt.fillRect(C.rx, C.ry, W, H);
    gt.save(); gt.beginPath(); gt.moveTo(C.rx, y + h * 0.14); gt.lineTo(C.rx + W * suave, y); gt.lineTo(C.rx + W * suave, y + h * 0.86); gt.lineTo(C.rx, y + h); gt.closePath(); gt.clip();
    const gr = gt.createLinearGradient(C.rx, 0, C.rx + W, 0); gr.addColorStop(0, "#6a0f3c"); gr.addColorStop(0.55, "#b3205c"); gr.addColorStop(1, "#4a0c34"); gt.fillStyle = gr; gt.fillRect(C.rx, y, W, h);
    gt.fillStyle = "rgba(255,255,255,0.08)"; for (let i = 0; i < 14; i++) { const x = C.rx + ((i * W / 10 - e.t * W * 0.5) % (W * 1.3) + W * 1.3) % (W * 1.3) - W * 0.15; gt.fillRect(x, y, W * 0.03, h); }
    const f = Q[e.id + "_a" + (Math.floor(tempo * 4) % 4)] || Q[e.id + "_a0"];
    if (f && IMG.folhas[f[0]]) { const alt = h * 1.55, esc = alt / f[4], ex = C.rx + W * (Visor.empe ? 0.84 : 0.8) + (1 - suave) * W * 0.4; gt.imageSmoothingEnabled = false; gt.drawImage(IMG.folhas[f[0]], f[1], f[2], f[3], f[4], ex - f[3] * esc / 2, y + h * 0.08, f[3] * esc, alt); gt.imageSmoothingEnabled = true; }
    gt.restore();
    const nome = t(e.id), x0 = C.rx + W * 0.05 - (1 - suave) * W * 0.3; let tam = Math.round(h * 0.42); const fonte = "px \"Jersey 15\", \"Pixelify Sans\", system-ui, sans-serif";
    gt.globalAlpha = suave; gt.textAlign = "left"; gt.lineJoin = "round"; gt.strokeStyle = "#150e2a";
    gt.font = "900 " + tam + fonte; const larg = gt.measureText(nome).width, cabe = W * (Visor.empe ? 0.58 : 0.6); if (larg > cabe) { tam = Math.round(tam * cabe / larg); gt.font = "900 " + tam + fonte; }
    gt.lineWidth = 12; gt.strokeText(nome, x0, y + h * 0.72); gt.fillStyle = "#ffffff"; gt.fillText(nome, x0, y + h * 0.72);
    gt.font = "900 " + Math.round(h * 0.19) + fonte; gt.lineWidth = 8; gt.strokeText(t("chefe"), x0, y + h * 0.32); gt.fillStyle = "#ffd23f"; gt.fillText(t("chefe"), x0, y + h * 0.32);
    gt.globalAlpha = 1;
  }

  // ---------- quadro ----------
  function desenhar(gt, B, dt) {
    tempo += dt; DT = dt; qualidade(); layout();
    if (!pronto) { gt.fillStyle = "#2a1a66"; gt.fillRect(0, 0, Visor.largura, Visor.altura); return; }
    if (C.livre > 0) C.livre -= dt;
    if (B && C.auto && C.livre <= 0 && !Cena.marcarVagas && !Cena.ordemEm && B.estado !== "vitoria") {   // na vitória a câmera fica onde o último ninho caiu (os fogos estouram ali)
      const mf = Batalha.muroFrente().x; let foco = mf;   // RTS: se tem tropa no campo, a câmera vai com a que está mais à frente
      if (B.ninhos && B.ninhos.length && B.estado === "batalha") B.esquadroes.forEach(function(e) { if ((e.ordem === "atacar" || e.ordem === "ponto") && e.x > foco) foco = e.x; });
      if (foco > mf + 40) {   // tropa no campo: enquadra ela e o que ela está atacando (o ninho, se já está perto), sem tirar a tropa da tela
        const nf = Batalha.ninhoFrente(), ate = nf && nf.x - foco < 420 ? nf.x + 30 : foco + 300;
        C.alvoX = Math.min(foco - 40, (foco + ate) / 2 - C.vw / 2);
      } else C.alvoX = foco - C.vw * (C.foco ? C.foco : B.estado === "preparando" ? 0.56 : Visor.empe ? 0.44 : 0.42);
    }
    limitarX();
    C.x += (C.alvoX - C.x) * Math.min(1, dt * 5);
    let tx = 0, ty = 0; if (C.tremor > 0) { C.tremor -= dt; tx = Math.round(aleatorio(-1, 1) * 5 * C.tremor); ty = Math.round(aleatorio(-1, 1) * 4 * C.tremor); }
    const cl = CL = CLIMAS[(B && B.fase && B.fase.clima) || "tarde"] || CLIMAS.tarde;
    passoRaio(cl, dt);
    gf.setTransform(C.n, 0, 0, C.n, tx * C.n, ty * C.n); gf.imageSmoothingEnabled = false;
    fundoLonge(cl);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, tela.width, tela.height);
    g.setTransform(C.n, 0, 0, C.n, tx * C.n, ty * C.n); g.imageSmoothingEnabled = false;
    fundoPerto(); postes(cl);
    let fe = null;
    if (B) {
      eventos(B);
      base(B);
      fabricas(B);
      const lista = [];
      B.zumbis.forEach(function(z) { if (z.vivo && z.sub) zumbi(z, lista); });
      lista.forEach(function(o) { o.f(); }); lista.length = 0;
      desenharPocas(dt);
      if (Cena.marcarVagas) marcarVagas(B);
      campo(B, lista);
      muros(B, lista); morteiro(B, lista);
      B.esquadroes.forEach(function(e) { e.membros.forEach(function(m) { membro(e, m, lista); }); });
      B.zumbis.forEach(function(z) { if (z.vivo && !z.sub) zumbi(z, lista); });
      // ar entre as filas: quem está no fundo fica um pouco mais apagado (três véus finos: dá para separar um boneco do outro no meio do bolo)
      [[-9, 0.13], [-4, 0.11], [1, 0.09]].forEach(function(v) { lista.push({ y: faixaY(v[0]), f: function() {
        const y0 = C.topo - 130, y1 = faixaY(v[0]) + 4, gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, "rgba(" + cl.ar + ",0)"); gr.addColorStop(0.6, "rgba(" + cl.ar + "," + v[1] + ")"); gr.addColorStop(1, "rgba(" + cl.ar + ",0)");
        g.globalCompositeOperation = "source-atop"; g.fillStyle = gr; g.fillRect(-10, y0, C.vw + 20, y1 - y0); g.globalCompositeOperation = "source-over";
      } }); });
      lista.push({ y: C.topo + A.rua + 20, f: function() { ladrilha(g, IMG.beira, C.x, C.topo + A.rua - 24); } });   // entulho e mato na beirada, na frente dos pés
      lista.sort(function(a, b) { return a.y - b.y; });
      lista.forEach(function(o) { o.f(); });
      efeitos(dt, false);
      focosBase(cl, B); if (cl.a >= 0.1) fe = listaFeixes(B);
    }
    escurecer(cl, fe);
    const n0 = luzes.length;
    if (B) {
      voos(B); efeitos(dt, true); desenhaRiscos(dt);
      if (fe) { g.globalCompositeOperation = "lighter"; desenhaFeixes(g, fe, 0.2); g.globalCompositeOperation = "source-over"; fe.forEach(function(f) { luz(f.x, f.y, 18, "255,244,190", 0.8); }); }
      B.muros.forEach(function(m) { if (m.golpe > 0) m.golpe -= dt; });
    }
    luzesFx = luzes.slice(n0);
    desenharLuzes(cl);
    if (cl.chuva) chuvaPerto(cl, dt);
    if (cl.po) poNoAr(cl);
    g.setTransform(1, 0, 0, 1, 0, 0);
    gt.imageSmoothingEnabled = true; gt.imageSmoothingQuality = "high";
    gt.drawImage(telaF, 0, 0, tela.width, tela.height, C.rx, C.ry, C.vw * C.esc, C.vh * C.esc);
    gt.drawImage(tela, 0, 0, tela.width, tela.height, C.rx, C.ry, C.vw * C.esc, C.vh * C.esc);
    brilho(gt, cl);
    moldura(gt, dt);
    porCima(gt, B, dt);
    entradaChefe(gt, dt);
  }

  // BRILHO: tudo o que é bem claro na cena (tiro, fogo, neon, olho de zumbi) ganha um halo. A cena é encolhida num canvas pequeno,
  // multiplicada por ela mesma (o que é médio ou escuro some) e somada por cima, em dois tamanhos (halo curto e halo largo).
  function brilho(gt, cl) {
    if (QL.semBrilho) return;
    const w = Math.ceil(C.vw / 2), h = Math.ceil(C.vh / 2), w2 = Math.ceil(w / 4), h2 = Math.ceil(h / 4);
    if (!brCv) { brCv = document.createElement("canvas"); gb = brCv.getContext("2d"); brCv2 = document.createElement("canvas"); gb2 = brCv2.getContext("2d"); }
    if (brCv.width !== w || brCv.height !== h) { brCv.width = w; brCv.height = h; brCv2.width = w2; brCv2.height = h2; }
    gb.globalCompositeOperation = "source-over"; gb.globalAlpha = 1; gb.imageSmoothingEnabled = true;
    gb.drawImage(telaF, 0, 0, w, h); gb.drawImage(tela, 0, 0, w, h);
    gb.globalCompositeOperation = "multiply"; gb.drawImage(brCv, 0, 0); gb.drawImage(brCv, 0, 0);
    gb2.globalCompositeOperation = "copy"; gb2.imageSmoothingEnabled = true; gb2.drawImage(brCv, 0, 0, w2, h2);
    const f = 0.3 + 0.2 * cl.e, dw = C.vw * C.esc, dh = C.vh * C.esc;
    gt.globalCompositeOperation = "lighter"; gt.imageSmoothingEnabled = true;
    gt.globalAlpha = f; gt.drawImage(brCv, 0, 0, w, h, C.rx, C.ry, dw, dh);
    gt.globalAlpha = Math.min(1, f * 1.25); gt.drawImage(brCv2, 0, 0, w2, h2, C.rx, C.ry, dw, dh);
    gt.globalAlpha = 1; gt.globalCompositeOperation = "source-over";
  }

  // o esquadrão debaixo do dedo/mouse (para arrastar)
  function esquadraoEm(sx, sy) {
    const B = Batalha.B; if (!B) return null;
    const wx = mundoX(sx), ay = arteY(sy); let melhor = null, dm = 1e9;
    B.esquadroes.forEach(function(e) {
      if (e.lugar === "muro" || e.lugar === "topo" || e.carta.arma.tipo === "mina") return;   // (a metralhadora do muro não se arrasta)
      e.membros.forEach(function(m) {
        const y = faixaY(m.p), alt = e.tipo === "veiculo" ? 120 : 100, meio = e.tipo === "veiculo" ? 70 : 26;
        const d = Math.abs(e.x + m.dx - wx) + Math.abs(ay - (y - alt * 0.4)) * 0.6;
        if (m.vivo && Math.abs(e.x + m.dx - wx) < meio && ay > y - alt && ay < y + 10 && d < dm) { dm = d; melhor = e; }
      });
    });
    return melhor;
  }
  // a vaga (x e faixa de profundidade) mais perto do dedo
  function vagaPerto(lugar, sx, sy) {
    const wx = mundoX(sx), l = lugar === "frente" ? Batalha.vagasFrente() : Batalha.vagasAtras();
    let melhor = null, dm = 1e9; l.forEach(function(v) { const d = Math.abs(v - wx); if (d < dm) { dm = d; melhor = v; } });
    if (melhor === null || dm > 110) return null;
    return { x: melhor, faixa: sy === undefined ? undefined : (arteY(sy) > faixaY(0) ? 1 : 0) };
  }
  function fabricaEm(sx, sy) {
    const B = Batalha.B; if (!B) return null; const wx = mundoX(sx), ay = arteY(sy);
    const dy = pisoSub() - ay; if (dy < -10) return null;
    return B.fabricas.filter(function(f) { return Math.abs(f.x - wx) < 72 && dy <= (f.viva && f.carga >= 1 ? 130 : 96); })[0] || null;
  }
  // o toque está no túnel (abaixo da rua, da boca do túnel para a frente)? É onde a carga do túnel explode.
  function galeriaEm(sx, sy) { const p = Batalha.B ? Batalha.portaGaleria() : null, ay = arteY(sy); return p !== null && ay > C.topo + A.rua + 4 && ay < pisoSub() + 16 && mundoX(sx) > p - MUNDO.guarda.dx - 10; }
  // o toque está no campo dos zumbis (na frente do muro e acima do subsolo)? É onde o morteiro pode cair.
  function campoDeTiro(sx, sy) { return !!Batalha.B && mundoX(sx) > Batalha.muroFrente().x + 14 && arteY(sy) < C.topo + A.rua + 4 && arteY(sy) > 30; }
  return { carregar: carregar, desenhar: desenhar, montarBase: montarBase, olhar: olhar, rolar: rolar, esquadraoEm: esquadraoEm, vagaPerto: vagaPerto, fabricaEm: fabricaEm,
    mundoX: mundoX, telaX: telaX, telaY: telaY, arteY: arteY, faixaY: faixaY, pisoSub: pisoSub, texto: texto, marcarVagas: null, ordemEm: null, mira: null, campoDeTiro: campoDeTiro, galeriaEm: galeriaEm, mapaEm: mapaEm, verMapa: verMapa,
    desenhaQuadro: function(gt, nome, x, y, esc) { const f = Q[nome]; if (!f || !IMG.folhas[f[0]]) return; gt.imageSmoothingEnabled = false; gt.drawImage(IMG.folhas[f[0]], f[1], f[2], f[3], f[4], x - f[3] * esc / 2, y - f[4] * esc, f[3] * esc, f[4] * esc); gt.imageSmoothingEnabled = true; },
    get cam() { return C; }, get entrando() { return !!entrada; }, get pronto() { return pronto; }, get efeitos() { return fx; }, IMG: IMG, qualidade: QL,
    quieta: false, limparEfeitos: function() { faixaOnda = null; riscos.length = 0; entrada = null; critT = -9; cascaAviso = -99; pragaAviso = -99; fx.length = 0; radio = null; falas.length = 0; textos.length = 0; pocas.length = 0; luzes.length = 0; luzesFx = []; marcas.length = 0; pepitas.length = 0; combo.n = 0; combo.tb = 9; clarao = 0; alerta = 0; },
    CLIMAS: CLIMAS,
    cenario: cenarioInfo, prepararCenario: pedirCenario };   // cenário por fase: o que está na tela / baixar um antes da hora (ex.: quando o jogador escolhe a fase no mapa)
})();
