"use strict";

// =========================
// MOTOR DA BATALHA (só regras, sem tela: o simulador ferramentas/sim/fases.js roda este mesmo arquivo).
// Campo de lado: x = 0 (base, à esquerda) .. MUNDO.comprimento (zumbis entram pela direita).
// y = 0 é o chão; y > 0 é o subsolo (fábricas em y=FAB_Y; escavadores em y=ESC_Y). "p" = profundidade só visual.
// Estados: "preparando" (monta o exército; nada se mexe) -> comecar() -> "batalha" -> "vitoria" | "derrota".
// Na campanha o Jogo chama guarnecer() e comecar() na hora (a fase já abre em batalha); no Humanos x Zumbis quem começa é o botão Iniciar.
// A tela ouve B.eventos (tiros, explosões, mortes, falas...) e esvazia a lista a cada quadro.
// =========================
const Batalha = (function() {
  const FAB_Y = 175, ESC_Y = 250, ANDAR = 130, ANDAR_VEICULO = 85, MORT_X = 46;
  let B = null;

  function ev(e) { if (B) B.eventos.push(e); }
  let autor = null;
  function premio(z) { return z.d.premio * MUNDO.premioZumbi * (B.versus ? VERSUS.premio : 1) * (z.extra ? MUNDO.campo.semFim.premio : 1); }   // minério por zumbi derrubado
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ---------- começo ----------
  // bonus (opcional) = soma dos bônus das construções da base do jogador (bonusDaBase, em dados/base.js); só a campanha passa
  function iniciar(nFase, deck, suportes, niveis, versus, bonus, sobrev) {
    const bn = bonus || {}, bz = { muro: 1 + (bn.muro || 0), apoio: 1 - (bn.apoio || 0), morteiro: 1 - (bn.morteiro || 0), renda: 1 + (bn.renda || 0), cura: bn.cura || 0 };
    // versus: não é fase da campanha: sem ondas marcadas; quem manda os zumbis é o comandante da horda (jogarHorda)
    const f = versus ? { forca: VERSUS.forca, muro: VERSUS.muro, moedas: 0, ondas: [], clima: VERSUS.clima } : sobrev ? { forca: SOBREV.forca, muro: SOBREV.muro, moedas: 0, ondas: [], clima: sobrev.clima || SOBREV.climas[0], cenario: sobrev.cenario || "", ameacas: ["enxame"] } : FASES[nFase - 1];
    const RG = f.regra ? REGRAS[f.regra] || {} : {};
    B = { fase: f, n: nFase, estado: "preparando", t: 0, tBatalha: 0, recursos: MUNDO.recursoInicial + (bn.recursos || 0) + (RG.recursos || 0), eventos: [], bonus: bz,
      muros: MUNDO.muros.map(function(x, i) { const v = Math.round(MUNDO.vidaMuro[i] * f.muro * bz.muro); return { x: x, vida: v, max: v, vivo: true, i: i }; }),
      camada: 0, fabricas: MUNDO.fabricasX.map(function(x, i) { return { x: x, y: FAB_Y, viva: i === 0, vida: 750, max: 750, i: i, anima: 0, carga: 0 }; }),
      esquadroes: [], zumbis: [], voos: [], fila: [], suportes: [], aereos: [], seq: 1, guardas: [], galeria: { cd: 0, tiros: 0 },
      total: 0, mortos: 0, cartasJogadas: 0, niveis: niveis || {}, deck: deck.slice(), velocidade: 1, gastou: 0, onda: -1, morteiro: { cd: 0, tiros: 0, rec: MUNDO.morteiro.recarga * bz.morteiro * (RG.rec || 1), mortos: 0 }, combo: 0, comboT: -9, lento: 0, furia: { v: 0, t: 0, usos: 0 }, maiorCombo: 0,
      regra: f.regra || "", RG: RG, xp: 0, xpAlvo: REFORCO_CFG.xp, pendentes: 0, opcoes: null, reforcos: {}, nReforcos: 0,
      ref: { dano: 1, cad: 1, vida: 1, critico: 0, mort: 1, gelo: 0, raio: 1, espinhos: 0, desconto: 1, chuva: 0, cadeia: 0, tempestade: 0, tTemp: REFORCO_CFG.raioCada } };
    (suportes || []).forEach(function(id) { B.suportes.push({ id: id, cd: 0, usadoCamada: false }); });
    // agenda das ondas (cada onda começa "pausa" segundos depois da anterior terminar de sair)
    let t = 0;
    f.ondas.forEach(function(o, k) {
      t += o.pausa; let fim = t;
      o.grupos.forEach(function(g) { for (let i = 0; i < g[1]; i++) { B.fila.push({ t: t + i * g[2] + (k ? rnd(0, 0.6) : 0), id: g[0], onda: k }); fim = Math.max(fim, t + i * g[2]); } });
      t = fim;
    });
    B.fila.sort(function(a, b) { return a.t - b.t; });
    B.total = B.fila.length;
    B.ninhos = []; B.postos = []; B.postura = "defender"; B.ninhosMortos = 0; B.ordens = 0; B.extra = 0; B.limpo = false; B.proxima = 0; B.aperto = 0; B.forma = null; B.olho = -1;
    if (!versus && !sobrev && MUNDO.campo) montarCampo(nFase);
    if (sobrev) { B.sobrev = { onda: 0, vencidas: 0, t: 0 }; proximaOndaSobrev(2.5); }
    if (versus) B.versus = { praga: VERSUS.pragaInicial, tempo: VERSUS.tempo, cartas: HORDA.map(function(c) { return { id: c.id, cd: 0 }; }), enviados: 0, jogadas: 0, autoT: 0, autos: 0, extra: 0 };
    return B;
  }
  function comecar() {
    if (!B || B.estado !== "preparando") return;
    B.estado = "batalha";
    if (!B.versus && B.fila.length) { const d = B.fila[0].t - MUNDO.primeiraOnda; if (d > 0) B.fila.forEach(function(f) { f.t -= d; }); }   // já na ação: o primeiro zumbi não demora
    B.suportes.forEach(function(s) { s.cd = SUPORTE[s.id].recarga * 0.35 * B.bonus.apoio; });
    ev({ t: "inicio" }); fala(null, "fala_vem");
  }

  // guarnição inicial: a campanha começa direto em batalha, então o primeiro esquadrão a pé do deck já vem no muro, de graça
  function guarnecer() {
    if (!B || B.estado !== "preparando") return null;
    const id = B.deck.filter(function(c) { return CARTA[c] && CARTA[c].tipo === "soldado"; }).sort(function(a, b) { return CARTA[a].custo - CARTA[b].custo; })[0]; if (!id) return null;   // o soldado mais barato do deck
    const custo = CARTA[id].custo; B.recursos += custo;
    const e = jogarCarta(id);
    if (typeof e !== "object") { B.recursos -= custo; return null; }
    B.gastou -= custo; B.cartasJogadas--; e.guarnicao = true; return e;
  }
  // ---------- FOGO TOTAL (o jogador enche a barra com o morteiro e dispara) ----------
  function furiaPronta() { return !!B && !B.versus && B.estado === "batalha" && B.furia.v >= 1 && B.furia.t <= 0; }
  function usarFuria() {
    if (!furiaPronta()) return false;
    B.furia.v = 0; B.furia.t = MUNDO.furia.dura; B.furia.usos++; B.morteiro.cd = 0;
    ev({ t: "furia", dura: MUNDO.furia.dura }); fala(null, "fala_vem");
    return true;
  }
  function ganhaFuria(v) {
    if (B.versus || B.furia.t > 0 || B.furia.v >= 1) return;
    B.furia.v = Math.min(1, B.furia.v + v); if (B.furia.v >= 1) ev({ t: "furiaPronta" });
  }
  // ---------- barras prontas nas fábricas (o jogador toca para recolher) ----------
  function coletar(f) {
    if (!B || B.versus || B.estado !== "batalha" || !f || !f.viva || f.carga < 1) return false;
    f.carga = 0; B.recursos += MUNDO.coleta.valor; B.coletas = (B.coletas || 0) + 1; ev({ t: "coleta", x: f.x, i: f.i, valor: MUNDO.coleta.valor });
    return true;
  }
  function coletarProntas() { let n = 0; if (B) B.fabricas.forEach(function(f) { if (coletar(f)) n++; }); return n; }

  // ---------- REFORÇOS DE CAMPO (dados/reforcos.js): abates enchem a barra; cheia, o jogador escolhe 1 de 3 ----------
  function ganhaXp(z) {
    if (B.versus) return;
    B.xp += REFORCO_CFG.peso[z.d.comp] || 1;
    while (B.xp >= B.xpAlvo) { B.xp -= B.xpAlvo; B.pendentes++; B.xpAlvo += REFORCO_CFG.cresce; ev({ t: "reforcoPronto" }); }
  }
  function podeReforco(r) { return (B.reforcos[r.id] || 0) < r.max && !(r.id === "apoio" && !B.suportes.length); }
  // as 3 opções da vez (ficam guardadas até escolher). primeira = o 1º reforço da vida do jogador: as três mais simples
  function opcoesReforco(primeira) {
    if (!B || !B.pendentes) return null;
    if (B.opcoes) return B.opcoes;
    if (primeira) { B.opcoes = REFORCO_CFG.primeiras.slice(); return B.opcoes; }
    const comuns = REFORCOS.filter(function(r) { return !r.raro && podeReforco(r); }), raros = REFORCOS.filter(function(r) { return r.raro && podeReforco(r); }), l = [];
    if (raros.length && Math.random() < REFORCO_CFG.chanceRaro) l.push(raros[Math.floor(Math.random() * raros.length)].id);
    while (l.length < 3 && comuns.length) l.push(comuns.splice(Math.floor(Math.random() * comuns.length), 1)[0].id);
    if (!l.length) { B.pendentes = 0; return null; }   // já pegou tudo o que dá: a barra não abre mais nada
    B.opcoes = l.sort(function() { return Math.random() - 0.5; }); return B.opcoes;
  }
  function escolherReforco(id) {
    const r = REFORCO[id]; if (!B || !r || !B.pendentes || !B.opcoes || B.opcoes.indexOf(id) < 0) return false;
    B.pendentes--; B.opcoes = null; B.reforcos[id] = (B.reforcos[id] || 0) + 1; B.nReforcos++;
    const R = B.ref, k = r.v / 100;
    if (id === "dano") R.dano += k; else if (id === "cadencia") R.cad += k; else if (id === "critico") R.critico += k; else if (id === "morteiro") R.mort += k;
    else if (id === "recarga") B.morteiro.rec *= 1 - k; else if (id === "gelo") R.gelo += r.v; else if (id === "raio") R.raio += k; else if (id === "espinhos") R.espinhos += k;
    else if (id === "renda") B.bonus.renda += k; else if (id === "desconto") R.desconto -= k; else if (id === "cura") B.bonus.cura += k;
    else if (id === "chuva") R.chuva += r.v; else if (id === "cadeia") R.cadeia += k; else if (id === "tempestade") { R.tempestade += r.v; R.tTemp = 0.6; }
    else if (id === "apoio") { B.bonus.apoio *= 1 - k; B.suportes.forEach(function(s) { s.cd *= 1 - k; }); }
    else if (id === "vida") { const a = R.vida; R.vida += k; B.esquadroes.forEach(function(e) { e.membros.forEach(function(m) { if (!m.vivo || m.max <= 1) return; m.max *= R.vida / a; m.vida = m.max; }); }); }
    else if (id === "muro") B.muros.forEach(function(m) { if (!m.vivo) return; const mais = m.max * k; m.max += mais; m.vida = Math.min(m.max, m.vida + mais + m.max * 0.2); });
    else if (id === "tropa") reforcoTropa();
    ev({ t: "reforcoEscolhido", id: id, n: B.reforcos[id] });
    return true;
  }
  function reforcoTropa() {   // um esquadrão do deck chega de graça (sem vaga: vira minério)
    const l = B.deck.filter(function(c) { return CARTA[c] && (CARTA[c].tipo === "soldado" || CARTA[c].tipo === "veiculo"); }), id = l[Math.floor(Math.random() * l.length)] || "fuzileiros", c = custoCarta(id);
    B.recursos += c; const e = jogarCarta(id);
    if (typeof e === "object") { B.gastou -= c; B.cartasJogadas--; }   // sem vaga, o minério dela fica com o jogador
  }
  function custoCarta(id) { const c = CARTA[id].custo; return B && B.ref && B.ref.desconto < 1 ? Math.round(c * B.ref.desconto / 10) * 10 : c; }
  // força da fase para as armas do comandante (morteiro, sentinela, raio...). Na Sobrevivência ela para de crescer num ponto: aí a horda passa o jogador
  function forcaCmd() { return B.sobrev ? Math.min(B.fase.forca, SOBREV.forcaMax) : B.fase.forca; }
  function passoReforcos(dt) {   // tempestade: de tempos em tempos um raio cai em alguns zumbis à vista
    const R = B.ref; if (!R.tempestade) return;
    R.tTemp -= dt; if (R.tTemp > 0) return;
    const alc = alcanceMorteiro(), l = B.zumbis.filter(function(z) { return z.vivo && !z.sub && z.x <= alc; }); if (!l.length) { R.tTemp = 0.5; return; }
    R.tTemp = REFORCO_CFG.raioCada;
    for (let i = 0; i < R.tempestade && l.length; i++) { const z = l.splice(Math.floor(Math.random() * l.length), 1)[0]; ev({ t: "raio", x: z.x, p: z.p, tam: z.d.tam }); dano(z, REFORCO_CFG.raioDano * (0.6 + 0.4 * forcaCmd()), true); }
  }

  // ---------- SOBREVIVÊNCIA: uma onda atrás da outra, cada vez maior (dados em SOBREV) ----------
  function proximaOndaSobrev(espera) {
    const S = B.sobrev, k = ++S.onda; S.t = 0; S.vivosAntes = B.zumbis.length; B.fase.forca = SOBREV.forca * Math.pow(1 + SOBREV.cresce, k - 1);
    if (k > 1 && (k - 1) % 5 === 0) B.fase.clima = SOBREV.climas[((k - 1) / 5) % SOBREV.climas.length];
    const t0 = (B.tBatalha || 0) + espera, l = ondaSobrev(k); l.forEach(function(o) { B.fila.push({ t: t0 + o.dt, id: o.id, onda: k - 1 }); });
    B.total += l.length; S.n = l.length;
  }
  function passoSobrev(dt, vivos) {
    const S = B.sobrev; if (B.fila.length) { S.t = 0; return; }
    S.t += dt;
    if (!vivos) { S.vencidas = S.onda; const m = muroFrente(); m.vida = Math.max(m.vida, Math.min(m.max, m.vida + m.max * SOBREV.conserta)); ev({ t: "ondaVencida", n: S.onda }); B.limpo = true; proximaOndaSobrev(SOBREV.tregua); }
    else if (S.t > SOBREV.aperto) { S.vencidas = Math.max(S.vencidas, S.onda - 1); proximaOndaSobrev(1); }
  }

  // ---------- RTS DE LADO: ninhos (de onde a horda sai), postos avançados e ordens à tropa ----------
  const SITIO = { canhao: 1, foguete: 1, granada: 1, salva: 1 };
  const NINHO_D = { comp: "ninho", vel: 0, tam: 2.2, bala: 0.7, premio: 0, dano: 0, ritmo: 1 };   // "zumbi" parado: bala machuca menos, explosão machuca inteiro
  function montarCampo(nFase) {
    const C = MUNDO.campo, n = C.porFase[Math.min(C.porFase.length, Math.max(1, nFase)) - 1], m0 = MUNDO.muros[0];
    // o ninho é da ameaça que manda na fase (a mesma da ninhada dele): carta FORTE contra ela bate mais nele também, as outras batem menos
    const dn = Object.assign({}, NINHO_D, { ameaca: ZUMBI[ninhadaDaFase(B.fase)].ameaca });
    for (let i = 0; i < n; i++) {
      const vida = Math.round(C.vidaNinho * (C.vidaFase ? C.vidaFase[Math.min(C.vidaFase.length, Math.max(1, nFase)) - 1] : 1) * (1 + C.comForca * (B.fase.forca - 1)) * (1 + C.cresce * i));
      B.ninhos.push({ uid: B.seq++, ninho: true, i: i, id: "ninho", x: m0 + C.ninhos[i], y: 0, p: 0, vida: vida, max: vida, vivo: true, d: dn, cd: C.cuspe.cada, marcos: C.enxame.partes - 1, anima: 0, pisca: 0 });
      B.postos.push({ i: i, x: m0 + C.postos[i], dono: false, t: 0 });
    }
  }
  // SEM FIM: as ondas marcadas da fase acabaram e ainda há ninho: ele solta mais uma (sem chefe), maior que a anterior.
  function ondaSemFim() {
    const S = MUNDO.campo.semFim, os = B.fase.ondas, c = B.extra++, o = os[Math.max(0, os.length - 2 + (c % 2))];
    const mult = (S.inicio || 1) * Math.pow(1 + S.cresce, c) * Math.max(0.4, 1 - S.alivio * B.ninhosMortos), k = os.length + c, t0 = B.tBatalha + S.pausa;
    let n = 0;
    o.grupos.forEach(function(g) {
      if (/^b_/.test(g[0])) return;
      const q = Math.max(1, Math.round(g[1] * mult)), cada = g[2] * g[1] / q;   // mais zumbis no mesmo tempo: a onda sai mais cerrada
      for (let i = 0; i < q; i++) { B.fila.push({ t: t0 + i * cada + rnd(0, 0.6), id: g[0], onda: k }); n++; }
    });
    B.fila.sort(function(a, b) { return a.t - b.t; }); B.total += n;
  }
  function ninhoFrente() { let m = null; if (B) B.ninhos.forEach(function(n) { if (n.vivo && (!m || n.x < m.x)) m = n; }); return m; }
  function saidaX() { const n = ninhoFrente(); return n ? n.x - 70 + rnd(0, 50) : Math.min(MUNDO.comprimento, entradaX()) + rnd(0, 90); }   // os zumbis saem da boca do ninho da frente
  // até onde quem está em x0 atira (atrás do muro vale a vista do muro). No campo, quem vai atrás enxerga pelo olho da tropa da frente
  // (B.olho, medido a cada passo) se ela estiver a menos de forma.cobre: é o que deixa atirador e míssil lutarem da retaguarda.
  function vistaDe(x0) { const mf = muroFrente().x; let v = Math.max(mf, x0); if (x0 > mf && B.olho > v && B.olho - x0 <= MUNDO.forma.cobre) v = B.olho; return v + MUNDO.vista; }
  // FORMAÇÃO: fileira (0 = vanguarda) e faixa de cada tropa no ataque. Sem formação escolhida (ou tropa fora dela) vale o padrão:
  // veículo e arma curta na frente, médico no fundo, o resto da infantaria logo atrás dos blindados.
  function fileiraPadrao(e) { const a = e.carta.arma; return a.tipo === "cura" ? 3 : e.tipo === "veiculo" || (a.alcance || 300) < 300 ? 0 : 1; }
  function fileiraDe(e) { const f = B.forma && B.forma[e.id]; return f ? f[0] : fileiraPadrao(e); }
  function entrarEmForma(e) { const f = B.forma && B.forma[e.id]; if (f && (f[1] === 0 || f[1] === 1) && e.faixa !== f[1]) mudaFaixa(e, f[1]); }
  function definirFormacao(mapa, n) {
    if (!B || B.versus) return false;
    B.forma = mapa || null; B.formaN = n || 0;
    B.esquadroes.forEach(function(e) { if (movel(e) && e.ordem === "atacar") entrarEmForma(e); });
    ev({ t: "formacao", n: B.formaN });
    return true;
  }
  function movel(e) { return !!e && (e.tipo === "soldado" || e.tipo === "veiculo") && e.lugar !== "topo" && e.membros.some(function(m) { return m.vivo; }); }
  function limiteAvanco() { const n = ninhoFrente(); return n ? n.x - 50 - MUNDO.campo.folga : MUNDO.comprimento - 80; }
  // o jogador arrasta um esquadrão para um ponto do campo: ele vai e fica lá até nova ordem
  function ordenar(e, x, faixa) {
    if (!B || B.versus || B.estado !== "batalha" || !movel(e)) return false;
    if (faixa === 0 || faixa === 1) mudaFaixa(e, faixa);
    x = Math.max(MUNDO.vagaInicio, Math.min(limiteAvanco(), Math.round(x)));
    for (let k = 0; k < 6 && B.esquadroes.some(function(o) { return o !== e && movel(o) && o.faixa === e.faixa && Math.abs(o.alvoX - x) < 26; }); k++) { if (k === 0) mudaFaixa(e, 1 - e.faixa); else x -= 34; }   // não empilha em cima de outro
    e.alvoX = x; e.ordem = "ponto"; e.cercado = false; e.recuando = x < e.x; B.ordens++;
    ev({ t: "ordem", x: x, uid: e.uid });
    return true;
  }
  // postura de toda a tropa: "atacar" (avança até ter em quem atirar, até o ninho) ou "defender" (volta para as vagas do muro)
  function mudarPostura(p) {
    if (!B || B.versus || B.estado !== "batalha") return false;
    B.postura = p === "atacar" ? "atacar" : "defender"; B.ordens++;
    const moveis = B.esquadroes.filter(movel);
    if (B.postura === "atacar") moveis.forEach(function(e) { e.ordem = "atacar"; e.cercado = false; e.recuando = false; entrarEmForma(e); });
    else {
      moveis.forEach(function(e) { e.alvoX = -9999; });   // solta as vagas antes de distribuir de novo
      moveis.sort(function(a, b) { return b.x - a.x; }).forEach(function(e) {
        const v = vagaLivre(e.lugar === "frente" ? "frente" : "atras");
        if (v) { e.alvoX = v.x; mudaFaixa(e, v.faixa); } else e.alvoX = Math.round(muroFrente().x - 70 - Math.random() * 80);
        e.ordem = "casa"; e.recuando = e.alvoX < e.x; e.cercado = false;
      });
    }
    ev({ t: "postura", p: B.postura });
    return true;
  }
  // ATACAR: cada um anda até ter alvo no alcance (zumbi ou ninho), para e atira; sem alvo, segue. Tudo em FORMAÇÃO: ninguém passa da
  // fileira que vai na frente (fica "passo" atrás do líder dela; quem já passou espera) e os da mesma fileira e faixa param escalonados.
  function marchar(e, a) {
    const lim = limiteAvanco(), F = MUNDO.forma, r = fileiraDe(e), cura = a.tipo === "cura";
    let vez = 0, teto = 1e9, frente = -1; const lider = [];
    B.esquadroes.forEach(function(o) {
      if (o === e || !movel(o) || o.ordem !== "atacar") return;
      const ro = fileiraDe(o), luta = o.carta.arma.tipo !== "cura";
      if (ro === r && o.faixa === e.faixa && o.uid < e.uid) vez++;
      if (luta && o.x > frente) frente = o.x;
      if (luta && ro < r && (lider[ro] === undefined || o.x > lider[ro])) lider[ro] = o.x;
    });
    for (let k = 0; k < r; k++) if (lider[k] !== undefined) teto = Math.min(teto, lider[k] - F.passo * (r - k));
    if (cura) { e.alvoX = frente < 0 ? e.x : Math.min(lim, teto < 1e9 ? Math.max(e.x, teto) : frente - 60); return; }   // médico nunca puxa a fila
    const alc = Math.max(100, Math.min(a.alcance || 300, MUNDO.vista + F.passo * r) * 0.82 - vez * 34);
    let perto = 1e9;
    for (let i = 0; i < B.zumbis.length; i++) { const z = B.zumbis[i]; if (z.vivo && !z.sub && z.x > e.x - 30 && z.x - e.x < perto) perto = z.x - e.x; }
    B.ninhos.forEach(function(n) { if (n.vivo && n.x - 50 - e.x < perto) perto = n.x - 50 - e.x; });
    e.alvoX = perto <= alc ? e.x : Math.min(lim, e.x + 60);
    if (teto < 1e9) e.alvoX = Math.min(e.alvoX, Math.max(e.x, teto));
  }
  function barreira(x) {   // quem anda para a frente não atravessa zumbi: para encostado no primeiro
    let b = 1e9;
    for (let i = 0; i < B.zumbis.length; i++) { const z = B.zumbis[i]; if (z.vivo && !z.sub && !z.voando && !z.costas && z.x > x - 10 && z.x - 30 < b) b = z.x - 30; }
    return b;
  }
  function alcanceMorteiro() {   // o morteiro alcança até onde a tropa (ou um posto tomado) enxerga
    let x = muroFrente().x + MUNDO.vista + 60;
    if (!B.versus) { B.esquadroes.forEach(function(e) { if (movel(e) && e.x + MUNDO.vista > x) x = e.x + MUNDO.vista; }); B.postos.forEach(function(p) { if (p.dono && p.x + MUNDO.vista > x) x = p.x + MUNDO.vista; }); }
    return x;
  }
  function ninhoCaiu(n) {
    const C = MUNDO.campo; n.vivo = false; n.vida = 0; B.ninhosMortos++;
    const vivos = B.ninhos.filter(function(o) { return o.vivo; }).length, antes = vivos + 1;
    let k = 0, fora = 0;   // a parte dele da horda não vem mais (os chefes sempre vêm)
    B.fila = B.fila.filter(function(f) { if (/^b_/.test(f.id)) return true; k++; if (vivos === 0 || k % antes === 0) { fora++; return false; } return true; });
    B.total -= fora; B.recursos += C.premio; ganhaFuria(C.furia);
    ev({ t: "ninhoCaiu", x: n.x, i: n.i, restam: vivos, cancelou: fora, premio: C.premio });
  }
  function passoCampo(dt) {
    const C = MUNDO.campo, coberto = B.zumbis.some(function(z) { return z.vivo && !z.sub; });
    B.ninhos.forEach(function(n) {
      if (!n.vivo) return;
      n.anima += dt; if (n.pisca > 0) n.pisca -= dt;
      n.coberto = coberto;   // a horda protege o ninho (MUNDO.campo.cobre): com zumbi vivo no campo ele leva só a "casca" do dano
      n.cd -= dt;
      if (n.cd <= 0) {   // defende-se: cospe gosma em quem chega perto
        const alvo = membroMaisPerto(n.x, C.cuspe.alcance);
        if (alvo) { n.cd = C.cuspe.cada; B.voos.push({ tipo: "cuspe", de: { x: n.x - 44, y: -60 }, para: { x: alvo.x, y: -20 }, t: 0, dur: 0.9, arco: 160, dano: C.cuspe.dano * (0.6 + 0.4 * B.fase.forca), raio: C.cuspe.raio, alvo: alvo }); ev({ t: "cospe", x: n.x - 44 }); }
        else n.cd = 0.4;
      }
      const E = C.enxame, marco = Math.max(0, Math.ceil(n.vida / n.max * E.partes) - 1);   // a cada parte da vida perdida sai a ninhada da fase
      if (marco < n.marcos) {
        n.marcos = marco;
        const id = ninhadaDaFase(B.fase), kf = E.fase[Math.min(E.fase.length, Math.max(1, B.n)) - 1] || 1, q = Math.max(E.min, Math.min(E.max, Math.round(E.vida * kf / ZUMBI[id].vida)));
        for (let k = 0; k < q; k++) criarZumbi(id, n.x - 70 + rnd(0, 50), 0);
        B.total += q; ev({ t: "enxame", x: n.x, n: q, id: id });
      }
    });
    let tomados = 0;
    B.postos.forEach(function(p) {
      let amigo = false, inimigo = false;
      B.esquadroes.forEach(function(e) { if (movel(e) && Math.abs(e.x - p.x) < C.posto.raio) amigo = true; });
      const perto = p.dono ? 30 : 120;
      for (let i = 0; i < B.zumbis.length && !inimigo; i++) { const z = B.zumbis[i]; if (z.vivo && !z.sub && Math.abs(z.x - p.x) < perto) inimigo = true; }
      if (!p.dono) { if (amigo && !inimigo) { p.t += dt; if (p.t >= C.posto.tempo) { p.dono = true; p.t = 0; ev({ t: "postoTomado", x: p.x, i: p.i }); } } else p.t = Math.max(0, p.t - dt * 2); }
      else if (inimigo && !amigo) { p.dono = false; p.t = 0; ev({ t: "postoPerdido", x: p.x, i: p.i }); }
      if (p.dono) tomados++;
    });
    B.recursos += C.posto.renda * tomados * dt;
  }

  // ---------- muros e vagas ----------
  function muroFrente() { return B.muros[B.camada]; }
  function vagasAtras() {
    const lim = muroFrente().x - 50, l = [];
    for (let x = MUNDO.vagaInicio; x <= lim; x += MUNDO.vagaPasso) l.push(Math.round(x));
    return l;
  }
  function entradaX() { const m = muroFrente(); return m.x + MUNDO.entrada[Math.min(MUNDO.entrada.length - 1, B.muros.indexOf(m) < 0 ? 0 : B.muros.indexOf(m))]; }
  function vagasFrente() { const m = muroFrente().x, l = []; for (let k = 0; k < 6; k++) l.push(m + 80 + k * 85); return l; }
  // 2.5D: cada vaga tem 2 faixas de profundidade (0 = fundo, 1 = perto da tela): cabem 2 esquadrões no mesmo x
  // (o soldado na frente do tanque). A faixa só muda o desenho e a lotação; o combate continua pelo x.
  function ocupada(x, lugar, exceto, faixa) { return B.esquadroes.some(function(e) { return e !== exceto && e.lugar === lugar && (faixa === undefined || e.faixa === faixa) && Math.abs(e.alvoX - x) < 10; }); }
  function alvoValido(e) { const t = e.carta.arma.tipo; return t !== "mina" && t !== "arame" && e.lugar !== "topo"; }   // o que o zumbi consegue atacar
  function vagaLivre(lugar) {
    if (lugar === "topo") { const mx = muroFrente().x; for (let f = 1; f >= 0; f--) if (!ocupada(mx, "topo", null, f)) return { x: mx, faixa: f }; return null; }
    // a mais à frente que estiver livre (perto do muro); em cada x enche a faixa de perto e depois a do fundo
    const l = lugar === "frente" ? vagasFrente() : vagasAtras().reverse();
    for (let i = 0; i < l.length; i++) for (let f = 1; f >= 0; f--) if (!ocupada(l[i], lugar, null, f)) return { x: l[i], faixa: f };
    return null;
  }
  // as duas fileiras ficam desencontradas (a do fundo mais à frente): os soldados não viram um bolo
  function desloc(tipo, faixa) { return tipo === "soldado" ? (faixa ? -14 : 20) : 0; }
  function profundidade(faixa, k, veiculo) { return veiculo ? (faixa ? 7 : -8) : (faixa ? 3 : -12) + [1, 7, 4, 9][k % 4]; }

  // ---------- cartas ----------
  // devolve o esquadrão criado, ou um texto com o motivo ("recurso", "vaga", "estado")
  function jogarCarta(id, xPedido, faixaPedida) {
    if (!B || (B.estado !== "preparando" && B.estado !== "batalha")) return "estado";
    const c = CARTA[id]; if (!c) return "estado";
    const custo = custoCarta(id); if (B.recursos < custo) return "recurso";
    const nivel = B.niveis[id] || 1, fn = fatorNivel(nivel);
    if (c.lugar === "muro") {   // reforço: conserta e engrossa o muro da frente
      const m = muroFrente(); m.vida = Math.min(m.max * 1.3, m.vida + c.arma.dano * fn);
      B.recursos -= custo; B.gastou += custo; B.cartasJogadas++; ev({ t: "reforco", x: m.x }); return { carta: c, reforco: true };
    }
    let vaga = null;
    if (xPedido !== undefined && xPedido !== null && validaVaga(c.lugar, xPedido)) {
      const ordem = faixaPedida === 0 ? [0, 1] : [1, 0];
      for (let i = 0; i < 2 && !vaga; i++) if (!ocupada(xPedido, c.lugar, null, ordem[i])) vaga = { x: xPedido, faixa: ordem[i] };
    }
    if (!vaga) vaga = vagaLivre(c.lugar);
    if (!vaga) return "vaga";
    const x = vaga.x;
    B.recursos -= custo; B.gastou += custo; B.cartasJogadas++;
    const fv = fn * (c.vida > 1 ? B.ref.vida : 1), e = { uid: B.seq++, carta: c, id: id, nivel: nivel, lugar: c.lugar, tipo: c.tipo, x: x, alvoX: x, faixa: vaga.faixa, membros: [], virado: 1 };
    if (c.lugar === "topo") e.muro = muroFrente();
    const n = c.membros;
    for (let k = 0; k < n; k++) {
      const dx0 = c.tipo === "veiculo" ? 0 : (k - (n - 1) / 2) * (c.arma.tipo === "mina" ? 95 : 26);
      const m = { dx0: dx0, dx: dx0 + desloc(c.tipo, vaga.faixa), p: profundidade(vaga.faixa, k, c.tipo === "veiculo"),
        vida: c.vida * fv, max: c.vida * fv, cd: rnd(0, 0.5), pente: c.arma.pente || 0, recarga: 0, calor: 0, quente: 0, anima: 0, recuo: 0, mira: 0, vivo: true, abaixa: 0, comemora: 0, k: k,
        uid: B.seq++, gran: c.arma.granada ? rnd(3, c.arma.granada.cada) : 0, lanca: 0, fumaca: 0 };
      e.membros.push(m);
    }
    B.esquadroes.push(e);
    if (!B.versus && B.postura === "atacar" && movel(e)) { e.ordem = "atacar"; entrarEmForma(e); }   // tropa nova já sai para o ataque, no lugar dela na formação
    ev({ t: "carta", x: x, id: id });
    return e;
  }
  function validaVaga(lugar, x) {
    const l = lugar === "frente" ? vagasFrente() : lugar === "topo" ? [muroFrente().x] : vagasAtras();
    return l.some(function(v) { return Math.abs(v - x) < 1; });
  }
  // arrastar um esquadrão para outra vaga (troca de lugar se ocupada)
  function mover(e, x, faixa) {
    if (!e || !validaVaga(e.lugar, x)) return false;
    if (faixa === undefined) faixa = !ocupada(x, e.lugar, e, e.faixa) ? e.faixa : !ocupada(x, e.lugar, e, 1 - e.faixa) ? 1 - e.faixa : e.faixa;
    const outro = B.esquadroes.filter(function(o) { return o !== e && o.lugar === e.lugar && o.faixa === faixa && Math.abs(o.alvoX - x) < 10; })[0];
    if (outro) { outro.alvoX = e.alvoX; mudaFaixa(outro, e.faixa); }
    e.alvoX = x; mudaFaixa(e, faixa); e.cercado = false; e.ordem = "casa";   // quem o jogador puxa para trás do muro novo se salva
    return true;
  }
  function mudaFaixa(e, faixa) { e.faixa = faixa; e.membros.forEach(function(m) { m.p = profundidade(faixa, m.k, e.tipo === "veiculo"); m.dx = m.dx0 + desloc(e.tipo, faixa); }); }
  // fábrica nova no subsolo
  function custoFabrica() { const n = B.fabricas.filter(function(f) { return f.viva; }).length; return n >= B.fabricas.length ? null : MUNDO.custoFabrica[Math.min(n, MUNDO.custoFabrica.length - 1)] || 1000; }
  function construirFabrica() {
    const c = custoFabrica(); if (c === null || B.recursos < c || B.estado === "vitoria" || B.estado === "derrota") return false;
    const f = B.fabricas.filter(function(f) { return !f.viva; })[0]; if (!f) return false;
    B.recursos -= c; B.gastou += c; f.viva = true; f.vida = f.max; ev({ t: "fabrica", x: f.x });
    return true;
  }

  // ---------- suportes ----------
  function alvoAutomatico() {
    const z = B.zumbis.filter(function(z) { return z.vivo && !z.sub && !z.voando; });
    if (!z.length) { const n = ninhoFrente(); return n && n.x - 60 <= alcanceMorteiro() ? n.x - 30 : muroFrente().x + 300; }   // sem zumbi à vista: o ninho, se a tropa já enxerga ele
    let melhor = z[0].x, conta = -1;
    z.forEach(function(a) { let c = 0; z.forEach(function(b) { if (Math.abs(a.x - b.x) < 130) c += b.chefe ? 4 : 1; }); if (c > conta || (c === conta && a.x < melhor)) { conta = c; melhor = a.x; } });
    return melhor;
  }
  function suportePronto(s) { return B.estado === "batalha" && s.cd <= 0 && !(SUPORTE[s.id].porCamada && s.usadoCamada); }
  function usarSuporte(i, alvoX) {
    const s = B.suportes[i]; if (!s || !suportePronto(s)) return false;
    const d = SUPORTE[s.id]; if (alvoX === undefined || alvoX === null) alvoX = alvoAutomatico();
    s.cd = d.recarga * B.bonus.apoio;
    if (s.id === "suprimentos") { s.usadoCamada = true; B.recursos += d.valor; ev({ t: "suprimentos", x: muroFrente().x - 200, valor: d.valor }); fala(null, "fala_suprimentos"); return true; }
    if (s.id === "artilharia") {   // o pedido vai pelo rádio; depois do atraso os obuses caem do céu, um atrás do outro
      for (let k = 0; k < d.tiros; k++) { const cai = alvoX + rnd(-95, 95); B.voos.push({ tipo: "obus", de: { x: cai - 230, y: -780 }, para: { x: cai, y: 0 }, t: -(d.atraso || 0) - k * 0.3, dur: 0.8, arco: 0, dano: d.dano, raio: d.raio, empurra: 0.5, forte: d.forte }); }
      ev({ t: "radio", id: s.id, x: alvoX });
    }
    if (s.id === "missil") B.voos.push({ tipo: "missil", de: { x: alvoX - 300, y: -900 }, para: { x: alvoX, y: 0 }, t: 0, dur: 1.3, arco: 0, dano: d.dano, raio: d.raio, subsolo: true, forte: d.forte });
    if (s.id === "bombardeio") B.aereos.push({ tipo: "aviao", x: alvoX - 1400, y: -520, vx: 900, alvo: alvoX, bombas: d.bombas, solta: 0, dano: d.dano, raio: d.raio, forte: d.forte });
    if (s.id === "helicoptero") { B.aereos.push({ tipo: "heli", x: -200, y: -330, vx: 0, t: 0, dur: d.duracao, dano: d.dano, cd: 0, foguetes: 4, forte: d.forte }); fala(null, "fala_heli"); }
    ev({ t: "suporte", id: s.id, x: alvoX });
    return true;
  }

  // ---------- morteiro do comandante: o jogador toca no campo e a granada cai ali ----------
  function morteiroPronto() { return !!B && B.estado === "batalha" && B.morteiro.cd <= 0; }
  function atirarMorteiro(x) {
    if (!morteiroPronto()) return false;
    const m = muroFrente(), d = MUNDO.morteiro, k = (1 + d.comForca * (forcaCmd() - 1)) * (B.versus && VERSUS.morteiro || 1);   // o versus tem a força própria do morteiro
    if (x === undefined || x === null) x = alvoAutomatico();
    x = Math.max(m.x + 30, Math.min(alcanceMorteiro(), x));
    B.morteiro.cd = B.morteiro.rec; B.morteiro.tiros++;
    const dur = 0.5 + (x - m.x) / 1500;
    B.voos.push({ tipo: "morteiro", de: { x: m.x - MORT_X + 14, y: -52 }, para: { x: x, y: 0 }, t: 0, dur: dur, arco: 150, dano: d.dano * k * B.ref.mort, raio: d.raio });
    for (let i = 0; i < B.ref.chuva; i++) B.voos.push({ tipo: "morteiro", de: { x: m.x - MORT_X + 14, y: -52 }, para: { x: x + (i % 2 ? -1 : 1) * (48 + 40 * Math.floor(i / 2)) + rnd(-10, 10), y: 0 }, t: -0.1 * (i + 1), dur: dur, arco: 150, dano: d.dano * k * B.ref.mort * 0.6, raio: d.raio * 0.85 });   // reforço "chuva"
    ev({ t: "morteiro", x: m.x - MORT_X, x2: x, dur: dur });
    return true;
  }

  // ---------- DEFESA DAS FÁBRICAS: sentinelas automáticas na boca do túnel e cargas que o jogador detona com um toque ----------
  // a boca do túnel fica logo à frente da fábrica viva mais avançada; se ela cai, as sentinelas recuam para a seguinte
  function portaGaleria() { if (B.versus) return null;   // a defesa do túnel é só da campanha: no Humanos x Zumbis a toupeira é a arma da horda contra as fábricas (com a defesa, os humanos venciam quase sempre)
    let x = null; B.fabricas.forEach(function(f) { if (f.viva && (x === null || f.x > x)) x = f.x; }); return x === null ? null : x + MUNDO.guarda.dx; }
  function guardaX(g) { const p = portaGaleria(); return p === null ? null : p + g.i * MUNDO.guarda.passo; }
  function custoGuarda() { const c = MUNDO.guarda.custo; return B.versus || B.guardas.length >= c.length ? null : c[B.guardas.length]; }
  function comprarGuarda() {
    const c = custoGuarda(); if (c === null || B.recursos < c || portaGaleria() === null || B.estado === "vitoria" || B.estado === "derrota") return false;
    const g = { i: B.guardas.length, cd: 0.4, tiro: 0, alvoX: null };
    B.recursos -= c; B.gastou += c; B.guardas.push(g); ev({ t: "guarda", x: guardaX(g), i: g.i });
    return true;
  }
  function passoGuardas(dt) {
    if (B.galeria.cd > 0) B.galeria.cd -= dt;
    const d = MUNDO.guarda, porta = portaGaleria(); if (porta === null || !B.guardas.length) return;
    const k = 0.55 + 0.45 * forcaCmd();
    B.guardas.forEach(function(g) {
      const gx = porta + g.i * d.passo; let alvo = null;
      g.cd -= dt; if (g.tiro > 0) g.tiro -= dt;
      // mira em quem está mais perto das fábricas (inclusive quem já está batendo nelas)
      B.zumbis.forEach(function(z) { if (z.vivo && z.sub && z.x - gx <= d.alcance && z.x > porta - d.dx - 40 && (!alvo || z.x < alvo.x)) alvo = z; });
      g.alvoX = alvo ? alvo.x : null;
      if (alvo && g.cd <= 0) { g.cd = 1 / d.cadencia; g.tiro = 0.09; ev({ t: "tiroGuarda", x: gx, x2: alvo.x, i: g.i }); dano(alvo, d.dano * k, true); }
    });
  }
  function galeriaPronta() { return !!B && !B.versus && B.estado === "batalha" && B.galeria.cd <= 0; }
  // carga do túnel: explode no ponto tocado e só pega quem está cavando (sem x: no cavador mais perto das fábricas)
  function detonar(x) {
    if (!galeriaPronta()) return false;
    if (x === undefined || x === null) { let z0 = null; B.zumbis.forEach(function(z) { if (z.vivo && z.sub && (!z0 || z.x < z0.x)) z0 = z; }); if (!z0) return false; x = z0.x; }
    const d = MUNDO.galeria, porta = portaGaleria(); if (porta !== null) x = Math.max(x, porta - MUNDO.guarda.dx + 25);   // nunca em cima da própria fábrica: no máximo na porta dela
    B.galeria.cd = d.recarga; B.galeria.tiros++;
    autor = "morteiro"; explodir(x, ESC_Y, d.raio, d.dano * (0.55 + 0.45 * forcaCmd()), "zumbis"); autor = null;   // conta como abate do jogador (enche o Fogo total)
    return true;
  }

  // ---------- comandante da horda (modo versus) ----------
  // devolve true, ou o motivo: "estado", "trancada" (ainda não liberou), "recarga", "praga"
  function hordaPronta(id) {
    if (!B || !B.versus || B.estado !== "batalha") return "estado";
    const c = HORDA_ID[id], k = B.versus.cartas.filter(function(x) { return x.id === id; })[0]; if (!c || !k) return "estado";
    if ((c.libera || 0) > B.tBatalha) return "trancada";
    if (k.cd > 0) return "recarga";
    if (B.versus.praga < c.custo) return "praga";
    return true;
  }
  function jogarHorda(id) {
    const ok = hordaPronta(id); if (ok !== true) return ok;
    const c = HORDA_ID[id], k = B.versus.cartas.filter(function(x) { return x.id === id; })[0];
    B.versus.praga -= c.custo; k.cd = c.recarga; B.versus.jogadas++;
    for (let i = 0; i < c.n; i++) B.fila.push({ t: B.tBatalha + 0.15 + i * 0.4 + rnd(0, 0.15), id: c.zumbi, onda: 0 });
    B.fila.sort(function(a, b) { return a.t - b.t; });
    B.total += c.n; B.versus.enviados += c.n;
    ev({ t: "horda", id: id, n: c.n });
    return true;
  }
  // PRAGA TRANSBORDANDO (VERSUS.auto): com a praga acima do teto, a horda manda sozinha um grupo sorteado entre as cartas liberadas
  // (não olha nem mexe na recarga delas) e cobra mais caro que a jogada na mão. Devolve o id mandado, ou null.
  function hordaAuto() {
    const V = B.versus, A = VERSUS.auto; if (!V || !A || B.estado !== "batalha" || V.praga < A.teto) return null;
    const ops = HORDA.filter(function(c) { return (c.libera || 0) <= B.tBatalha && c.custo * A.multa <= V.praga; }); if (!ops.length) return null;
    const c = ops[Math.floor(Math.random() * ops.length)];
    V.praga -= c.custo * A.multa; V.autos++;
    for (let i = 0; i < c.n; i++) B.fila.push({ t: B.tBatalha + 0.15 + i * 0.4 + rnd(0, 0.15), id: c.zumbi, onda: 0 });
    B.fila.sort(function(a, b) { return a.t - b.t; });
    B.total += c.n; V.enviados += c.n;
    ev({ t: "horda", id: c.id, n: c.n, auto: true });
    return c.id;
  }

  // ---------- zumbis ----------
  function criarZumbi(id, x, y, voo) {
    const d = ZUMBI[id], chefe = d.comp === "chefe", forca = B.fase.forca * (chefe ? 0.7 : 1) * (MUNDO.vidaZumbi || 1);   // chefe já é forte: cresce menos
    const z = { uid: B.seq++, id: id, d: d, x: x, y: d.comp === "escavador" ? ESC_Y : 0, p: rnd(-13, 13), vida: d.vida * forca, max: d.vida * forca,
      vivo: true, sub: d.comp === "escavador", cd: rnd(0.2, 1), anima: rnd(0, 6), queima: 0, buff: 0, lento: 0, poder: rnd(4, 8), chefe: chefe,
      voando: false, vx: 0, vy: 0, giro: 0, girov: 0, batendo: false, pisca: 0 };
    if (voo) { z.voando = true; z.x = voo.x; z.y = voo.y; z.vx = voo.vx; z.vy = voo.vy; z.girov = voo.girov || 0; }
    B.zumbis.push(z);
    if (chefe) { ev({ t: "chefe", id: id }); fala(null, "fala_chefe"); }
    return z;
  }
  // forte = lista de ameaças contra as quais quem causou o dano é forte (carta.forte / suporte.forte): zumbi dessa ameaça leva mais
  // (MUNDO.contra.forte) e zumbi de outra ameaça leva menos (MUNDO.contra.fraco). Sem lista (morteiro, sentinela, carga) = dano normal.
  function dano(z, v, explosao, forte) {
    if (!z.vivo) return;
    const d = z.d; let k = 1;
    if (!explosao && d.bala) k = d.bala;
    if (forte && d.ameaca) { const ct = (B.versus && VERSUS.contra) || MUNDO.contra; k *= forte.indexOf(d.ameaca) >= 0 ? ct.forte : ct.fraco; }   // no versus a horda mistura tudo: forte/fraco mais suave
    if (z.ninho && z.coberto) k *= MUNDO.campo.cobre.casca;   // a ninhada protege o ninho (passoCampo)
    if (forte) { k *= B.ref.dano; if (v >= 3 && B.ref.critico && Math.random() < B.ref.critico) { k *= 3; ev({ t: "critico", x: z.x, y: z.y, p: z.p, tam: z.d.tam, v: Math.round(v * k) }); } }   // reforços da tropa
    z.vida -= v * k; z.pisca = 0.08;
    if (z.vida <= 0) matar(z);
  }
  function matar(z) {
    if (z.ninho) { ninhoCaiu(z); return; }
    if (B.regra === "levanta" && !z.levantou && !z.chefe && !z.sub && !z.voando && Math.random() < B.RG.chance) {   // regra da fase: levanta uma vez
      z.levantou = true; z.vida = z.max * B.RG.vida; z.lento = 1.2; ev({ t: "levantou", x: z.x, p: z.p, tam: z.d.tam }); return;
    }
    z.vivo = false; B.mortos++; if (autor === "morteiro") B.morteiro.mortos++;
    ganhaXp(z);
    if (B.ref.cadeia && !z.sub && Math.random() < B.ref.cadeia) B.voos.push({ tipo: "cadeia", de: { x: z.x, y: 0 }, para: { x: z.x, y: 0 }, t: 0, dur: 0.14, arco: 0, dano: REFORCO_CFG.cadeiaDano * (0.6 + 0.4 * forcaCmd()), raio: REFORCO_CFG.cadeiaRaio });
    if (B.regra === "explode" && !z.sub) { ev({ t: "gosmaCaiu", x: z.x }); B.esquadroes.forEach(function(e) { if (e.lugar === "topo") return; e.membros.forEach(function(m) { if (m.vivo && Math.abs(e.x + m.dx - z.x) < B.RG.raio) machucar({ esq: e, m: m }, B.RG.dano * Math.min(2, z.d.tam), z.d.ameaca); }); }); }
    // SEQUÊNCIA: abates seguidos (menos de MUNDO.combo.tempo s entre um e outro) contam; a cada marco vem um bônus de minério
    B.combo = B.tBatalha - B.comboT < MUNDO.combo.tempo ? B.combo + 1 : 1; B.comboT = B.tBatalha; if (B.combo > B.maiorCombo) B.maiorCombo = B.combo;
    if (MUNDO.combo.marcos.indexOf(B.combo) >= 0) { const bonus = B.combo * MUNDO.combo.bonus; B.recursos += bonus; ev({ t: "combo", n: B.combo, bonus: bonus }); }
    B.recursos += premio(z); ganhaFuria(autor === "morteiro" ? MUNDO.furia.morteiro : MUNDO.furia.tropa);
    ev({ t: "morte", x: z.x, y: z.y, p: z.p, id: z.id, tam: z.d.tam, voando: z.voando, chefe: z.chefe, lanca: z.lanca || 0, premio: Math.round(premio(z)) });
    if (z.chefe) B.lento = 1.1;   // câmera lenta (quem usa é o Jogo; o simulador ignora)
    if (z.d.comp === "explosivo") explodir(z.x, z.y, z.d.raio, 60, "zumbis");   // o inchado estoura e machuca os vizinhos
    if (z.chefe) fala(null, "fala_vitoria_chefe");
  }
  // explosão: machuca zumbis (e, se alvo = "tudo", também quem estiver perto: usada pelos explosivos)
  function explodir(x, y, raio, v, quem, extra) {
    if (B.ref.raio > 1) raio *= B.ref.raio;   // reforço "raio"
    ev({ t: "explosao", x: x, y: y, raio: raio });
    B.zumbis.forEach(function(z) {
      if (!z.vivo) return;
      const noSub = z.sub && y < 100 && !(extra && extra.subsolo);
      if (noSub || (!z.sub && y > 100)) return;
      const dist = Math.abs(z.x - x);
      if (dist <= raio) {
        const k = 1 - dist / raio * 0.5;
        z.lanca = z.x >= x - 6 ? 1 : -1; dano(z, v * k, true, extra && extra.forte); z.lanca = 0;
        if (autor === "morteiro" && B.ref.gelo && z.vivo && !z.sub) { z.lento = Math.max(z.lento, B.ref.gelo); z.gelado = z.lento; }
        if (z.vivo && !z.chefe && z.d.comp !== "gigante" && !z.sub && !z.voando && !(extra && extra.empurra)) z.tranco = Math.max(z.tranco || 0, (MUNDO.tranco || 0) * k / z.d.tam);
        if (extra && extra.empurra && z.vivo && !z.chefe && z.d.comp !== "gigante" && !z.sub) {
          const kE = extra.empurra / Math.max(1, z.d.tam), lado = extra.empurra >= 1 || z.x >= x - 10 ? 1 : -0.4;   // o canhão joga todos para trás; granada e mina espalham
          z.voando = true; z.vy = -rnd(380, 560) * (0.5 + 0.5 * kE); z.vx = rnd(160, 320) * kE * lado; z.girov = rnd(6, 12) * (lado > 0 ? 1 : -1);
        }
        else if (extra && extra.empurra && !z.vivo && !z.sub) ev({ t: "voou", x: z.x, id: z.id, tam: z.d.tam });
      }
    });
    if (y < 100) B.ninhos.forEach(function(n) { if (!n.vivo) return; const dist = Math.max(0, Math.abs(n.x - x) - 50); if (dist <= raio) dano(n, v * (1 - dist / raio * 0.5), true); });
    if (extra && extra.subsolo) B.zumbis.forEach(function(z) { if (z.vivo && z.sub && Math.abs(z.x - x) <= raio) dano(z, v, true, extra.forte); });
    // soldados perto se abaixam
    B.esquadroes.forEach(function(e) { if (Math.abs(e.x - x) < raio + 120) e.membros.forEach(function(m) { m.abaixa = 0.6; }); });
  }

  // o que está na frente do zumbi (o 1º obstáculo à esquerda dele): muro vivo ou membro de esquadrão
  function obstaculo(z) {
    let melhor = null, mx = -1;
    B.muros.forEach(function(m) { if (m.vivo && m.x < z.x + 5 && m.x > mx) { mx = m.x; melhor = { muro: m, x: m.x }; } });
    B.esquadroes.forEach(function(e) {
      if (!alvoValido(e) || e.cercado) return;   // quem ficou para trás de um muro caído não segura ninguém: a horda passa por cima (ver atropelar)
      e.membros.forEach(function(m) { if (!m.vivo) return; const x = e.x + m.dx; if (x < z.x + 5 && x > mx) { mx = x; melhor = { esq: e, m: m, x: x }; } });
    });
    return melhor;
  }
  function membroMaisPerto(x, alcance) {   // para o cuspidor: o soldado mais à frente dentro do alcance
    let melhor = null, mx = -1;
    B.esquadroes.forEach(function(e) { if (!alvoValido(e)) return; e.membros.forEach(function(m) { const mxx = e.x + m.dx; if (m.vivo && mxx < x && x - mxx <= alcance && mxx > mx) { mx = mxx; melhor = { esq: e, m: m, x: mxx }; } }); });
    return melhor;
  }
  // am = ameaça do zumbi que bateu (se houver): tropa FORTE contra ela apanha menos (MUNDO.contra.guarda); as outras apanham mais
  // (MUNDO.contra.exposto). Muro e fábrica apanham sempre igual.
  function machucar(alvo, v, am) {
    if (am && B.versus && VERSUS.golpe) v *= VERSUS.golpe;   // versus: os golpes dos zumbis têm a força própria do modo (MUNDO.danoZumbi é da campanha)
    if (alvo.muro) { alvo.muro.vida -= v; ev({ t: "golpeMuro", x: alvo.muro.x }); if (alvo.muro.vida <= 0 && alvo.muro.vivo) muroCaiu(alvo.muro); return; }
    if (alvo.fab) { alvo.fab.vida -= v; if (alvo.fab.vida <= 0 && alvo.fab.viva) { alvo.fab.viva = false; ev({ t: "fabricaCaiu", x: alvo.fab.x }); } return; }
    const m = alvo.m; if (!m || !m.vivo) return;
    if (am && alvo.esq && alvo.esq.carta) { const ct = (B.versus && VERSUS.contra) || MUNDO.contra; v *= alvo.esq.carta.forte.indexOf(am) >= 0 ? ct.guarda : ct.exposto; }
    m.vida -= v; m.dor = 0.15;
    if (m.vida <= 0) { m.vivo = false; ev({ t: "baixa", x: alvo.esq.x + m.dx, veiculo: alvo.esq.tipo === "veiculo", id: alvo.esq.id }); if (Math.random() < 0.5) fala(alvo.esq, "fala_medico"); }
  }
  function muroCaiu(m) {
    m.vivo = false; m.vida = 0;
    const vivas = B.fabricas.filter(function(f) { return f.viva; }).length, bonus = (B.versus ? VERSUS.bonusCamada : MUNDO.bonusCamada) + MUNDO.bonusFabricaCamada * vivas;
    ev({ t: "muroCaiu", x: m.x, bonus: bonus, camada: B.camada });
    if (B.camada >= 2) { B.estado = "derrota"; ev({ t: "derrota" }); return; }
    B.camada++; B.recursos += bonus;
    if (B.versus) { B.versus.praga += VERSUS.bonusMuro; if (VERSUS.tempoMuro) { B.versus.tempo += VERSUS.tempoMuro; B.versus.extra += VERSUS.tempoMuro; ev({ t: "tempoExtra", seg: VERSUS.tempoMuro }); } }   // muro caído: mais praga e mais relógio para a horda
    B.suportes.forEach(function(s) { s.usadoCamada = false; });
    // quem ficou na frente do novo muro recua para trás dele
    const frente = muroFrente().x;
    B.esquadroes.forEach(function(e) {
      if (e.lugar === "topo" && e.muro === m) { e.membros.forEach(function(mm) { mm.vivo = false; }); ev({ t: "torretaCaiu", x: m.x, faixa: e.faixa }); return; }
      if (e.alvoX > m.x + 10 && (e.ordem === "atacar" || e.ordem === "ponto")) return;   // quem está no campo, na frente do muro que caiu, segue lá
      if (e.lugar === "atras" && e.tipo === "soldado" && e.alvoX > frente - 50) { e.cercado = true; return; }   // ficam onde estão, atirando
      if (e.lugar === "atras" && e.alvoX > frente - 50) { const v = vagaLivre("atras"); if (v) { e.alvoX = v.x; mudaFaixa(e, v.faixa); } else e.alvoX = frente - 60 - Math.random() * 60; e.recuando = true; }
      if (e.lugar === "frente" && e.tipo === "veiculo") { const v = vagaLivre("frente"); if (v) { e.alvoX = v.x; mudaFaixa(e, v.faixa); } }
    });
    fala(null, "fala_firmes");
  }
  // a horda passa por cima de quem ficou para trás do muro caído: cada zumbi pisa uma vez em cada soldado que encontra
  function atropelar(z) {
    for (let i = 0; i < B.esquadroes.length; i++) {
      const e = B.esquadroes[i]; if (!e.cercado) continue;
      for (let k = 0; k < e.membros.length; k++) {
        const m = e.membros[k]; if (!m.vivo) continue;
        const x = e.x + m.dx; if (Math.abs(x - z.x) > 10 + z.d.tam * 8) continue;
        if (!z.pisou) z.pisou = {}; if (z.pisou[m.uid]) continue; z.pisou[m.uid] = 1;
        m.vida -= Math.max(m.max * 0.34, z.d.dano * 2.5) * Math.min(2, z.d.tam); m.dor = 0.3; m.pisado = 0.6;
        if (m.vida <= 0) { m.vivo = false; m.atropelado = true; ev({ t: "baixa", x: x, p: m.p, id: e.id, atropelado: true }); }
        ev({ t: "atropela", x: x, p: m.p, morreu: !m.vivo });
      }
    }
  }

  function passoZumbi(z, dt) {
    const d = z.d;
    z.anima += dt * (d.vel / 30); if (z.pisca > 0) z.pisca -= dt;
    if (z.voando) {   // arremessado (tanque) ou jogado pelo colosso
      z.vy += 1100 * dt; z.x += z.vx * dt; z.y += z.vy * dt; z.giro += z.girov * dt;
      if (z.y >= 0 && z.vy > 0) { z.y = 0; z.voando = false; z.giro = 0; z.vx = 0; ev({ t: "caiu", x: z.x }); dano(z, 15, true); }
      return;
    }
    if (z.tranco > 0) { const t = Math.min(z.tranco, 130 * dt); z.x += t; z.tranco -= t; }
    if (z.queima > 0) { z.queima -= dt; dano(z, 9 * dt, true); }
    if (z.buff > 0) z.buff -= dt;
    let vel = d.vel * (z.buff > 0 ? 1.5 : 1) * (z.lento > 0 ? 0.5 : 1) * (B.RG.vel || 1);
    if (z.gelado > 0) z.gelado -= dt;
    if (B.RG.porSeg && z.vida < z.max && !z.chefe) z.vida = Math.min(z.max, z.vida + z.max * B.RG.porSeg * dt);   // regra da fase: regenera
    z.lento = Math.max(0, z.lento - dt);
    z.cd -= dt;
    // ----- escavador: anda no subsolo até uma fábrica; sem fábrica, sai atrás do muro da frente
    if (z.sub) {
      const alvo = B.fabricas.filter(function(f) { return f.viva && f.x < z.x + 5; }).sort(function(a, b) { return b.x - a.x; })[0];
      if (!alvo) {
        if (z.x <= muroFrente().x - 40) { z.sub = false; z.y = 0; z.costas = true; ev({ t: "saiDoChao", x: z.x }); }
        else z.x -= vel * dt;
        return;
      }
      if (z.x - alvo.x > 40) { z.x -= vel * dt; z.batendo = false; return; }
      z.batendo = true;
      if (z.cd <= 0) { z.cd = 1 / d.ritmo; machucar({ fab: alvo }, d.dano); }
      if (alvo.viva) { alvo.anima = 0.3; dano(z, 24 * dt, true); }   // os operários reagem com a chave inglesa
      return;
    }
    // ----- poderes
    z.poder -= dt;
    if (d.comp === "gritador" && z.poder <= 0) { z.poder = 6; ev({ t: "grito", x: z.x }); B.zumbis.forEach(function(o) { if (o.vivo && Math.abs(o.x - z.x) < 260) o.buff = 4; }); }
    if (d.comp === "chefe") {
      if (d.poder === "investida" && z.poder <= 0) { z.poder = 10; z.buff = 1.6; ev({ t: "rugido", x: z.x }); }
      if (d.poder === "gosma" && z.poder <= 0) { z.poder = 16; for (let k = 0; k < 3; k++) criarZumbi("z_gosmento", z.x + rnd(-40, 60), 0); B.total += 3; }
      if (d.poder === "necro" && z.poder <= 0) { z.poder = 12; ev({ t: "necro", x: z.x }); for (let k = 0; k < 2; k++) criarZumbi("z_civil", z.x + rnd(20, 140), 0); B.total += 2; }
      if (d.poder === "colosso" && z.poder <= 0) {   // joga um zumbi por cima do muro
        z.poder = 11; const destino = muroFrente().x - rnd(80, 220), dist = z.x - destino, tvoo = 1.6;
        criarZumbi("z_corredor", 0, 0, { x: z.x - 30, y: -z.d.tam * 60, vx: -dist / tvoo, vy: -1100 * tvoo / 2 + 20, girov: -8 }); B.total++;
        ev({ t: "arremesso", x: z.x });
      }
    }
    // ----- cuspidor (e rainha): para quando tem soldado no alcance e cospe por cima do muro
    const alcance = d.alcance || 0;
    if (alcance) {
      const alvoM = membroMaisPerto(z.x, alcance);
      if (alvoM) {
        z.batendo = true;
        if (z.cd <= 0) { z.cd = 1 / d.ritmo; B.voos.push({ tipo: "cuspe", de: { x: z.x - 20, y: -z.d.tam * 50 }, para: { x: alvoM.x, y: -20 }, t: 0, dur: 0.9, arco: 160, dano: d.dano, raio: d.area || 0, alvo: alvoM, am: d.ameaca }); ev({ t: "cospe", x: z.x }); }
        return;
      }
    }
    // ----- anda até o obstáculo e bate nele
    // ATRÁS DA LINHA: quem saiu do túnel, foi arremessado pelo colosso ou jogado por uma explosão para trás do muro da frente caça os
    // soldados que estiverem lá; sem ninguém para morder, bate no muro da frente pelas costas (nunca fica andando para sempre rumo à base)
    const mfz = muroFrente();
    if (!z.costas && z.x < mfz.x - 8) z.costas = true;
    else if (z.costas && z.x > mfz.x + 30) z.costas = false;   // o muro dele caiu: agora está na frente da linha nova e volta a ser um zumbi comum
    if (z.costas) {
      let alvoC = null, dm = 1e9;
      B.esquadroes.forEach(function(e) { if (!alvoValido(e)) return; e.membros.forEach(function(m) { const xs = e.x + m.dx, dd = Math.abs(xs - z.x); if (m.vivo && xs < mfz.x + 30 && dd < dm) { dm = dd; alvoC = { esq: e, m: m, x: xs }; } }); });
      if (!alvoC) {
        const xa = mfz.x - 24;
        if (Math.abs(z.x - xa) <= 10) { z.batendo = true; z.dir = 1; if (z.cd <= 0) { z.cd = 1 / d.ritmo; machucar({ muro: mfz }, d.dano * (d.muro || 1)); ev({ t: "golpe", x: mfz.x, muro: true, gigante: d.tam > 1.8 }); } return; }
        z.batendo = false; z.dir = Math.sign(xa - z.x) || 1; z.x += z.dir * vel * dt;
        return;
      }
      if (dm <= 20) { z.batendo = true; if (z.cd <= 0) { z.cd = 1 / d.ritmo; machucar(alvoC, d.dano, d.ameaca); ev({ t: "golpe", x: alvoC.x }); } return; }
      z.batendo = false; z.x += Math.sign(alvoC.x - z.x) * vel * dt; z.dir = Math.sign(alvoC.x - z.x);
      return;
    }
    const ob = obstaculo(z), alcanceGolpe = 14 + d.tam * 12;
    if (ob && z.x - ob.x <= alcanceGolpe) {
      z.batendo = true;
      if (d.comp === "explosivo") { machucar(ob, d.dano * (ob.muro ? (d.muro || 1) : 1), d.ameaca); explodirPerto(z); return; }
      if (z.cd <= 0) { z.cd = 1 / d.ritmo; machucar(ob, d.dano * (ob.muro ? (d.muro || 1) : 1) * (z.buff > 0 && d.poder === "investida" ? 2 : 1), d.ameaca); ev({ t: "golpe", x: ob.x, muro: !!ob.muro, gigante: d.tam > 1.8 });
        if (ob.muro && B.ref.espinhos) dano(z, Math.min(z.max, d.vida * 0.7 * forcaCmd()) * B.ref.espinhos * (z.chefe ? 0.1 : d.comp === "gigante" ? 0.3 : 1), true); }
      return;
    }
    z.batendo = false;
    z.x -= vel * dt;
    if (B.camada > 0) atropelar(z);
  }
  function explodirPerto(z) {   // explosivo chegou: estoura no muro/soldado e machuca quem estiver em volta
    z.vivo = false; B.mortos++; B.recursos += premio(z); ganhaXp(z);
    ev({ t: "explosao", x: z.x, y: 0, raio: z.d.raio, grande: true });
    B.esquadroes.forEach(function(e) { if (e.lugar === "topo") return; e.membros.forEach(function(m) { if (m.vivo && Math.abs(e.x + m.dx - z.x) < z.d.raio) machucar({ esq: e, m: m }, z.d.dano * 0.4, z.d.ameaca); }); });
    ev({ t: "morte", x: z.x, y: 0, p: z.p, id: z.id, tam: z.d.tam, estourou: true });
  }

  // ---------- esquadrões ----------
  function alvoTiro(e, m, alcance, modo) {
    const x0 = e.x + m.dx, vista = vistaDe(x0); let melhor = null;
    for (let i = 0; i < B.zumbis.length; i++) {
      const z = B.zumbis[i];
      if (!z.vivo || z.sub || z.x - x0 > alcance || z.x > vista || (z.x < x0 - 30 && !(z.costas && x0 - z.x < 260))) continue;
      if (z.voando && modo !== "qualquer") continue;
      if (!melhor) { melhor = z; continue; }
      if (modo === "forte" ? z.vida > melhor.vida : z.x < melhor.x) melhor = z;
    }
    // o NINHO: quem tem arma pesada (canhão, foguete, granada, salva) bate nele sempre que não tem zumbi colado; os outros, só sem zumbi na mira
    const pesada = SITIO[e.carta.arma.tipo];
    if (!melhor || (pesada && melhor.x - x0 > MUNDO.campo.colado)) for (let i = 0; i < B.ninhos.length; i++) {
      const n = B.ninhos[i], borda = n.x - 50;
      if (n.vivo && n.x > x0 && borda - x0 <= alcance && borda <= vista && (!melhor || !melhor.ninho || n.x < melhor.x)) melhor = n;
    }
    return melhor;
  }
  function passoEsquadrao(e, dt) {
    const a = e.carta.arma, fn = fatorNivel(e.nivel), ritmo = (B.furia.t > 0 ? MUNDO.furia.ritmo : 1) * B.ref.cad;
    // andar até a vaga (arrastado ou recuando)
    if (e.ordem === "atacar" && B.estado === "batalha" && !B.versus) marchar(e, a);
    if (Math.abs(e.alvoX - e.x) > 1) {
      const v = (e.tipo === "veiculo" ? ANDAR_VEICULO : ANDAR) * dt, d = e.alvoX - e.x;
      let nx = e.x + (Math.abs(d) < v ? d : Math.sign(d) * v);
      if (d > 0 && !B.versus && B.estado === "batalha" && nx > muroFrente().x) nx = Math.max(e.x, Math.min(nx, barreira(e.x)));   // no campo ninguém atravessa zumbi
      e.andando = nx !== e.x; e.x = nx; e.virado = d < 0 && e.recuando ? -1 : 1;
    } else { e.andando = false; e.recuando = false; e.virado = 1; }
    if (B.estado !== "batalha") return;
    if (B.bonus.cura && e.tipo === "soldado") e.membros.forEach(function(m) { if (m.vivo && m.vida < m.max) m.vida = Math.min(m.max, m.vida + m.max * B.bonus.cura * dt); });   // enfermaria da base
    e.membros.forEach(function(m) {
      if (!m.vivo) return;
      m.anima += dt; if (m.recuo > 0) m.recuo = Math.max(0, m.recuo - dt * 4); if (m.abaixa > 0) m.abaixa -= dt; if (m.dor > 0) m.dor -= dt;
      if (m.comemora > 0) m.comemora -= dt;
      m.calor = Math.max(0, m.calor - (a.esfria || 0) * dt);
      if (m.fumaca > 0) m.fumaca -= dt; if (m.pisado > 0) m.pisado -= dt;
      if (m.quente > 0) { m.quente -= dt; if (m.quente <= 0) m.calor = 0.3; return; }
      if (m.recarga > 0) { m.recarga -= dt * ritmo; if (m.recarga <= 0) m.pente = a.pente; return; }   // Fogo total: troca o pente mais rápido também
      if (m.carregar && m.cd <= 1) { m.carregar = false; ev({ t: "recargaTanque", x: e.x + m.dx, p: m.p }); }   // canhão: o estojo sai e a culatra fecha um segundo antes do próximo tiro
      m.cd -= dt * ritmo;   // Fogo total: a tropa atira mais rápido
      const x0 = e.x + m.dx;
      if (a.granada) {   // fuzileiro: quando junta zumbi no alcance, larga o fuzil numa mão e joga uma granada
        const g = a.granada;
        if (m.lanca > 0) {
          m.lanca -= dt;
          if (!m.jogou && m.lanca <= 0.34) {
            m.jogou = true; const dist = Math.max(80, m.alvoG - x0), dur = Math.max(0.45, Math.min(0.95, dist / 470));
            B.voos.push({ tipo: "granada", de: { x: x0 + 16, y: -150 }, para: { x: m.alvoG, y: -6 }, t: 0, dur: dur, arco: 120, dano: g.dano * fn, raio: g.raio, empurra: g.empurra, mao: true, forte: e.carta.forte });
            ev({ t: "lanca", x: x0, p: m.p, mao: true });
          }
          return;
        }
        m.gran -= dt;
        if (m.gran <= 0) {
          const vistaG = vistaDe(x0), perto = B.zumbis.filter(function(z) { return z.vivo && !z.sub && !z.voando && z.x > x0 + 70 && z.x - x0 <= g.alcance && z.x <= vistaG; }).sort(function(p, q) { return p.x - q.x; });
          if (perto.length >= 2) { m.gran = g.cada * rnd(0.8, 1.2); m.lanca = 0.72; m.jogou = false; m.alvoG = perto[Math.min(perto.length - 1, 2)].x - 12; ev({ t: "arremessa", x: x0, p: m.p, uid: e.uid, k: m.k }); if (Math.random() < 0.5) fala(e, "fala_granada"); return; }
          m.gran = 0.8;
        }
      }
      if (a.tipo === "arame") {   // deixa lento e arranha quem passa; vai se gastando
        B.zumbis.forEach(function(z) { if (z.vivo && !z.sub && z.x > x0 - 30 && z.x < x0 + 110) { z.lento = 0.2; dano(z, a.dano * fn * dt, true, e.carta.forte); m.vida -= 3 * dt * (z.d.tam); } });
        if (m.vida <= 0) { m.vivo = false; ev({ t: "arameCaiu", x: x0 }); }
        return;
      }
      if (a.tipo === "mina") {
        const z = B.zumbis.filter(function(z) { return z.vivo && !z.sub && !z.voando && Math.abs(z.x - x0) < 22; })[0];
        if (z) { m.vivo = false; explodir(x0, 0, a.raio, a.dano * fn, "zumbis", { empurra: a.empurra, forte: e.carta.forte }); }
        return;
      }
      if (a.tipo === "cura") {
        if (m.cd > 0) return; m.cd = 0.5;
        let pior = null, pv = 1;
        B.esquadroes.forEach(function(o) { if (Math.abs(o.x - x0) > a.alcance) return; o.membros.forEach(function(om) { if (om.vivo && om.vida / om.max < pv && o.carta.tipo !== "defesa") { pv = om.vida / om.max; pior = om; } }); });
        if (pior && pv < 0.98) { pior.vida = Math.min(pior.max, pior.vida + a.dano * fn * 0.5); ev({ t: "cura", x: x0, uid: e.uid, k: m.k }); }
        return;
      }
      if (a.tipo === "chama") {
        const alvos = B.zumbis.filter(function(z) { return z.vivo && !z.sub && z.x > x0 && z.x - x0 <= a.alcance; });
        m.atirando = alvos.length > 0;
        if (!m.atirando) { const nn = B.ninhos.filter(function(n) { return n.vivo && n.x > x0 && n.x - 50 - x0 <= a.alcance; })[0];   // sem zumbi por perto: queima o ninho
          if (nn) { m.atirando = true; m.mira = 0.2; dano(nn, a.dano * fn * dt, true); if (m.cd <= 0) { m.cd = 0.12; ev({ t: "chama", x: x0, p: m.p, ate: Math.min(a.alcance, nn.x - 50 - x0 + 40) }); } return; } }
        if (m.atirando) { m.mira = 0.2; alvos.forEach(function(z) { if (z.x - x0 <= a.area + (alvos[0].x - x0)) { dano(z, a.dano * fn * dt, true, e.carta.forte); z.queima = a.queima; } }); if (m.cd <= 0) { m.cd = 0.12; ev({ t: "chama", x: x0, p: m.p, ate: Math.min(a.alcance, alvos[0].x - x0 + 40) }); } }
        return;
      }
      if (m.cd > 0) return;
      const z = alvoTiro(e, m, a.alcance, a.mira);
      if (!z) return;
      m.mira = 0.4;
      if (a.tipo === "bala") {
        m.cd = 1 / a.cadencia * rnd(0.9, 1.1);
        dano(z, a.dano * fn, false, e.carta.forte);
        ev({ t: "tiro", x: x0, p: m.p, x2: z.x, p2: z.p, tam: z.d.tam, y2: -z.d.tam * 28, veiculo: e.tipo === "veiculo", id: e.id, forte: a.dano > 40, topo: e.lugar === "topo", uid: e.uid, k: m.k, pente: m.pente });
        m.alvoX = z.x; m.alvoT = z.d.tam;
        if (a.calor) { m.calor += a.calor; if (m.calor >= 1) { m.quente = a.superaquece; ev({ t: "superaqueceu", x: x0, topo: e.lugar === "topo", faixa: e.faixa }); if (Math.random() < 0.6) fala(e.lugar === "topo" ? null : e, "fala_quente"); } }
      } else if (a.tipo === "foguete" || a.tipo === "canhao" || a.tipo === "granada") {
        m.cd = 1 / a.cadencia * rnd(0.9, 1.1);
        const reto = a.tipo !== "granada", dur = Math.max(0.25, (z.x - x0) / (a.tipo === "canhao" ? 1500 : reto ? 750 : 520));
        const bc = e.carta.boca || (e.tipo === "veiculo" ? [20, -40] : [42, -122]);
        B.voos.push({ tipo: a.tipo, de: { x: x0 + bc[0], y: bc[1] }, para: { x: z.x - z.d.vel * dur * 0.8, y: -10 }, t: 0, dur: dur, arco: reto ? 0 : 140, dano: a.dano * fn, raio: a.raio, empurra: a.empurra, forte: e.carta.forte });
        m.recuo = 1; if (a.tipo === "canhao") { m.fumaca = 2.2; m.carregar = true; }
        ev({ t: a.tipo === "canhao" ? "canhao" : a.tipo === "granada" ? "lanca" : "foguete", x: x0, p: m.p });
        if (a.tipo === "canhao" && Math.random() < 0.25) fala(e, "fala_fogo");
      } else if (a.tipo === "salva") {
        m.cd = 1 / a.cadencia;
        const vistaS = vistaDe(x0), alvos = B.zumbis.filter(function(o) { return o.vivo && !o.sub && o.x - x0 <= a.alcance && o.x > x0 && o.x <= vistaS; });
        for (let k = 0; k < a.salva; k++) { const o = z.ninho ? z : alvos[Math.floor(Math.random() * alvos.length)] || z; B.voos.push({ tipo: "foguete", de: { x: x0 + (e.carta.boca ? e.carta.boca[0] : 0), y: e.carta.boca ? e.carta.boca[1] : -50 }, para: { x: o.x + rnd(-30, 30), y: -10 }, t: -k * 0.12, dur: 0.8, arco: 220, dano: a.dano * fn, raio: a.raio, forte: e.carta.forte }); }
        m.recuo = 1; ev({ t: "salva", x: x0, p: m.p });
      }
      if (a.pente) { m.pente--; if (m.pente <= 0) { m.recarga = a.recarga; ev({ t: "recarrega", x: x0, p: m.p, id: e.id, uid: e.uid, k: m.k }); if (Math.random() < 0.12) fala(e, "fala_recarregando"); } }
    });
    e.membros.forEach(function(m) { if (!m.vivo) { if (m.morto === undefined) m.morto = 0.8; m.morto -= dt; } });   // some depois da animação
    e.membros = e.membros.filter(function(m) { return m.vivo || m.morto > 0; });
  }

  // ---------- voos (granadas, foguetes, obuses, cuspe) ----------
  function posVoo(v) { const k = Math.max(0, Math.min(1, v.t / v.dur)); return { x: v.de.x + (v.para.x - v.de.x) * k, y: v.de.y + (v.para.y - v.de.y) * k - v.arco * 4 * k * (1 - k), k: k }; }
  function passoVoos(dt) {
    for (let i = B.voos.length - 1; i >= 0; i--) {
      const v = B.voos[i]; v.t += dt;
      if (v.tipo === "obus" && !v.assobiou && v.t >= 0) { v.assobiou = true; ev({ t: "assobio", x: v.para.x }); }
      if (v.t < v.dur) continue;
      B.voos.splice(i, 1);
      if (v.tipo === "cuspe") {
        if (v.raio) B.esquadroes.forEach(function(e) { if (e.lugar === "topo") return; e.membros.forEach(function(m) { if (m.vivo && Math.abs(e.x + m.dx - v.para.x) < v.raio) machucar({ esq: e, m: m }, v.dano, v.am); }); });
        else machucar(v.alvo, v.dano, v.am);
        ev({ t: "gosma", x: v.para.x, y: v.para.y });
        continue;
      }
      autor = v.tipo === "morteiro" ? "morteiro" : null;   // quem derrubou: os abates do morteiro (e os que eles causam em cadeia) enchem o Fogo total
      explodir(v.para.x, 0, v.raio, v.dano, "zumbis", { empurra: v.empurra, subsolo: v.subsolo, forte: v.forte });
      autor = null;
    }
  }
  function passoAereos(dt) {
    for (let i = B.aereos.length - 1; i >= 0; i--) {
      const a = B.aereos[i];
      if (a.tipo === "aviao") {
        a.x += a.vx * dt;
        if (a.bombas > 0 && a.x > a.alvo - 320) { a.solta -= dt; if (a.solta <= 0) { a.solta = 0.09; a.bombas--; B.voos.push({ tipo: "bomba", de: { x: a.x, y: a.y + 20 }, para: { x: a.x + 160, y: 0 }, t: 0, dur: 0.7, arco: 0, dano: a.dano, raio: a.raio, forte: a.forte }); } }
        if (a.x > MUNDO.comprimento + 1500) B.aereos.splice(i, 1);
      } else {   // helicóptero: vem, fica sobre os zumbis da frente atirando e vai embora
        a.t += dt;
        const z = B.zumbis.filter(function(z) { return z.vivo && !z.sub; }).sort(function(p, q) { return p.x - q.x; })[0];
        const destino = a.t > a.dur ? MUNDO.comprimento + 600 : (z ? z.x - 220 : muroFrente().x + 200);
        a.vx = (destino - a.x) * 1.8; a.vx = Math.max(-500, Math.min(600, a.vx)); a.x += a.vx * dt;
        a.cd -= dt;
        if (z && a.t <= a.dur && a.cd <= 0 && Math.abs(z.x - a.x) < 500) {
          a.cd = 0.12; dano(z, a.dano, false, a.forte); ev({ t: "tiroHeli", x: a.x, y: a.y, x2: z.x });
          if (a.foguetes > 0 && Math.random() < 0.06) { a.foguetes--; B.voos.push({ tipo: "foguete", de: { x: a.x, y: a.y }, para: { x: z.x, y: -10 }, t: 0, dur: 0.5, arco: 0, dano: 90, raio: 60, forte: a.forte }); }
        }
        if (a.t > a.dur + 4) B.aereos.splice(i, 1);
      }
    }
  }

  // ---------- falas (balão em cima de um soldado; a tela mostra; não é toda hora) ----------
  let ultimaFala = 0;
  function fala(e, chave) {
    if (!B || B.t - ultimaFala < 3.5) return;
    if (!e) { const vivos = B.esquadroes.filter(function(o) { return o.tipo === "soldado" && o.membros.some(function(m) { return m.vivo; }); }); e = vivos[Math.floor(Math.random() * vivos.length)]; }
    if (!e) return;
    const m = e.membros.filter(function(m) { return m.vivo; })[0]; if (!m) return;
    ultimaFala = B.t; ev({ t: "fala", uid: e.uid, k: m.k, chave: chave });
  }

  // ---------- relógio ----------
  function passo(dt) {
    if (!B) return;
    B.t += dt;
    B.olho = -1;   // a tropa mais à frente no campo: quem vem atrás dela enxerga pelo olho dela (vistaDe)
    if (!B.versus) { const mf = muroFrente().x; B.esquadroes.forEach(function(e) { if (e.x > mf && e.x > B.olho && movel(e)) B.olho = e.x; }); }
    B.esquadroes.forEach(function(e) { passoEsquadrao(e, dt); });
    B.esquadroes = B.esquadroes.filter(function(e) { return e.membros.length > 0; });
    if (B.estado !== "batalha") return;
    B.tBatalha += dt;
    // recurso das fábricas
    const vivas = B.fabricas.filter(function(f) { return f.viva; }).length;
    B.recursos += MUNDO.rendaFabrica * B.bonus.renda * vivas * dt;
    B.fabricas.forEach(function(f) {
      if (f.anima > 0) f.anima -= dt;
      if (!B.versus && f.viva && f.carga < 1) { f.carga = Math.min(1, f.carga + dt / MUNDO.coleta.tempo); if (f.carga >= 1) ev({ t: "cargaPronta", x: f.x, i: f.i }); }
    });
    passoGuardas(dt); passoReforcos(dt);
    if (B.furia.t > 0) { B.furia.t -= dt; if (B.furia.t <= 0) { B.furia.t = 0; ev({ t: "furiaFim" }); } }
    // suportes recarregando
    B.suportes.forEach(function(s) { if (s.cd > 0) s.cd -= dt; });
    // zumbis novos (sem campo vazio: se todo mundo morreu e a próxima onda demora, ela vem antes)
    const vivos = B.zumbis.some(function(z) { return z.vivo; });
    if (B.versus) {   // a praga junta sozinha e cada vez mais rápido; o relógio corre a favor dos humanos
      const V = B.versus; V.praga += (VERSUS.renda + VERSUS.rendaCresce * B.tBatalha) * dt; V.tempo -= dt;
      B.fase.forca = VERSUS.forca + VERSUS.forcaCresce * B.tBatalha;   // os zumbis que entram ficam mais fortes com o tempo
      V.cartas.forEach(function(k) { if (k.cd > 0) k.cd -= dt; });
      if (VERSUS.auto) { if (V.praga >= VERSUS.auto.teto) { V.autoT -= dt; if (V.autoT <= 0) { V.autoT = VERSUS.auto.cada; hordaAuto(); } } else V.autoT = Math.min(V.autoT, VERSUS.auto.cada); }
      B.onda = Math.min(3, Math.floor(B.tBatalha / 50));
    }
    const comNinho = !B.versus && !!ninhoFrente();
    if (B.sobrev) { passoSobrev(dt, vivos); if (B.limpo && vivos) B.limpo = false; B.proxima = B.limpo && B.fila.length ? Math.max(0, B.fila[0].t - B.tBatalha) : 0; } else
    if (comNinho && !B.fila.some(function(f) { return !/^b_/.test(f.id); })) ondaSemFim();   // enquanto houver ninho, sempre há uma próxima onda
    if (!comNinho) {
      if (!B.versus && !vivos && B.fila.length && B.fila[0].t - B.tBatalha > 4) { const adianta = B.fila[0].t - B.tBatalha - 4; B.fila.forEach(function(f) { f.t -= adianta; }); }
      B.limpo = false; B.proxima = 0;
    } else if (B.onda >= 0 && B.fila.length && B.fila[0].onda > B.onda) {   // a onda atual já saiu inteira: a próxima espera o campo ficar limpo
      const C = MUNDO.campo, falta = B.fila[0].t - B.tBatalha;
      let muda = 0;
      if (vivos) { B.aperto += dt; B.limpo = false; if (B.aperto < C.aperto && falta < 1.5) muda = 1.5 - falta; }   // segura (até o limite do aperto)
      else if (!B.limpo) { B.limpo = true;       // limpou: trégua certa para avançar. Só UMA por onda: a ninhada do ninho não dá trégua nova (o relógio da horda não para)
        if (B.treguaOnda !== B.onda) { B.treguaOnda = B.onda; muda = C.tregua - falta; ev({ t: "campoLimpo", seg: C.tregua }); } }
      if (muda) B.fila.forEach(function(f) { f.t += muda; });
      B.proxima = B.limpo ? B.fila[0].t - B.tBatalha : 0;
    } else { B.limpo = false; B.proxima = 0; B.aperto = 0; }
    if (B.morteiro.cd > 0) B.morteiro.cd -= dt * (B.furia.t > 0 ? MUNDO.furia.morteiroRitmo : 1);
    while (B.fila.length && B.fila[0].t <= B.tBatalha) { const f = B.fila.shift();
      if (B.sobrev && f.onda > B.onda) { B.onda = f.onda; ev({ t: "onda", n: f.onda + 1, total: 0, extra: false, chefe: (f.onda + 1) % 5 === 0 }); }
      if (!B.versus && f.onda > B.onda) { B.onda = f.onda; const od = B.fase.ondas[f.onda]; ev({ t: "onda", n: f.onda + 1, total: B.fase.ondas.length, extra: !od, chefe: !!od && od.grupos.some(function(g) { return /^b_/.test(g[0]); }) }); }
      const zn = criarZumbi(f.id, saidaX(), 0); if (zn && !B.versus && !B.sobrev && f.onda >= B.fase.ondas.length) zn.extra = true; }
    if (B.ninhos.length) passoCampo(dt);
    B.zumbis.forEach(function(z) { if (z.vivo) passoZumbi(z, dt); });
    B.zumbis = B.zumbis.filter(function(z) { return z.vivo; });
    passoVoos(dt); passoAereos(dt);
    if (B.estado === "batalha" && !B.sobrev && (B.versus ? B.versus.tempo <= 0 : !B.fila.length && !B.zumbis.length)) {
      if (B.versus) B.versus.tempo = 0;
      B.estado = "vitoria"; ev({ t: "vitoria" }); B.lento = Math.max(B.lento || 0, 0.7);
      B.esquadroes.forEach(function(e) { e.membros.forEach(function(m) { m.comemora = 3; }); }); fala(null, "fala_vitoria");
    }
  }
  function estrelas() { return B && B.estado === "vitoria" ? 3 - B.camada : 0; }

  return { iniciar: iniciar, comecar: comecar, guarnecer: guarnecer, furiaPronta: furiaPronta, usarFuria: usarFuria, coletar: coletar, coletarProntas: coletarProntas, passo: passo, jogarCarta: jogarCarta, mover: mover, usarSuporte: usarSuporte,
    construirFabrica: construirFabrica, custoFabrica: custoFabrica, custoGuarda: custoGuarda, comprarGuarda: comprarGuarda, guardaX: guardaX, portaGaleria: portaGaleria, detonar: detonar, galeriaPronta: galeriaPronta, hordaAuto: hordaAuto, dano: dano, suportePronto: suportePronto, alvoAutomatico: alvoAutomatico,
    vagasAtras: vagasAtras, vagasFrente: vagasFrente, ocupada: ocupada, vagaLivre: vagaLivre, posVoo: posVoo, estrelas: estrelas, muroFrente: muroFrente,
    atirarMorteiro: atirarMorteiro, opcoesReforco: opcoesReforco, escolherReforco: escolherReforco, custoCarta: custoCarta, morteiroPronto: morteiroPronto, MORT_X: MORT_X, jogarHorda: jogarHorda, hordaPronta: hordaPronta, criarZumbi: criarZumbi,
    ordenar: ordenar, mudarPostura: mudarPostura, definirFormacao: definirFormacao, fileiraDe: fileiraDe, movel: movel, limiteAvanco: limiteAvanco, ninhoFrente: ninhoFrente, alcanceMorteiro: alcanceMorteiro,
    get B() { return B; }, FAB_Y: FAB_Y, ESC_Y: ESC_Y };
})();
