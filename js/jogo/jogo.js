"use strict";

// =========================
// JOGO: junta o motor (motor.js, regras), a cena (cena.js, desenho), os sons e o placar. O main.js só conhece esta "cara":
//   Jogo.carregar(progresso) nova() passo(dt) desenhar(ctx, dt, rodando) reviver()  ·  Jogo.vivo, .pontos, .podeReviver
//   Avisos.avisar("fimDeJogo", { pontos, moedas, recorde }) abre a tela de fim.
// Aqui ficam as reações (o que aparece, toca e treme em cada acontecimento), o tutorial e a corrida de enfeite atrás do menu.
// =========================
const Jogo = (function() {
  const j = { c: null, parada: 0, lento: 0, fimT: 0, tickPts: 0, tickAc: 0, bateuRecorde: false, licao: 0, licaoOk: 0, moedasPagas: 0, tique: 0, avisouLimite: false, avisouRegra: false, demo: null, piloto: null };
  const COR_COMBO = ["#ffffff", "#ffffff", "#8df2ff", "#58f08a", "#ffe45a", "#ffb52b", "#ff7a3a", "#ff5ad8", "#ffffff"];
  // eventos: cor da faixa e som de cada um
  const EVENTO = { ladrao: ["#ffd23f", "sirene"], patos: ["#ffe45a", "quack"], ovni: ["#8dff6a", "et"], raio: ["#8fc8ff", "trovao"], turbo: ["#5ad0ff", "turbo"], caminhao: ["#ff8ac8", "buzina"] };
  function rotulo(b) { return b === "dobro" ? t("pontos_rotulo") : b === "cura" ? "-" + REGRAS.rotaCura : t("rota_" + b); }   // nome curto do prêmio da bifurcação
  const POW = ["CRASH!", "POW!", "ZAP!", "BAM!", "BZZT!"];
  function um(l) { return l[Math.floor(Math.random() * l.length)]; }

  function carregar(progresso) {
    const fontes = document.fonts && document.fonts.load ? Promise.all(['20px "Jersey 15"', '20px "Pixelify Sans"'].map(function(f) { return document.fonts.load(f, "AZЖ").catch(function() {}); })) : Promise.resolve();
    return Promise.all([Cena.carregar(progresso), Promise.race([fontes, new Promise(function(ok) { setTimeout(ok, 2500); })])]);
  }
  function habilidadesLevadas() { const d = Save.dados, r = {}; d.usa.forEach(function(id) { if (d.habs[id]) r[id] = d.habs[id]; }); return r; }

  // ---------- começar / continuar ----------
  function nova() {
    const d = Save.dados; Cena.limpar(); Cena.carro(d.carro);
    Object.assign(j, { parada: 0, lento: 0, fimT: 0, tickPts: 0, tickAc: 0, bateuRecorde: false, licao: d.aprendeu ? 0 : 1, licaoOk: 0, moedasPagas: 0, tique: 0, avisouLimite: false, avisouRegra: d.partidas > 2, dicaEt: false, ondas: {}, cruzes: 0 }); Som.ritmo(1);
    // cada corrida já abre com ação: na 1ª vez é sempre perseguir o ladrão e emendar no turbo; depois sorteia, sem repetir a última
    const ab = ["ladrao", "febre", "turbo"].filter(function(a) { return a !== j.abre; }); j.abre = d.aprendeu ? um(ab) : "ladrao";
    j.c = Corrida.nova({ abertura: j.abre, habilidades: habilidadesLevadas(), lugar: d.lugar, facil: d.partidas < 3, avisar: reagir });
    Cena.placa(null); Placar.nova(j.c); Sons.zerarEscala();
  }
  function reviver() {
    Corrida.reviver(j.c); j.fimT = 0; j.lento = 0; Cena.piscar("#6fe8ff", 0.8); Som.tocar("poder"); Cena.letreiro(t("de_volta"), { x: 0.5, y: 0.34, tam: 84, cor: "#6fe8ff", vida: 1.3 }); Placar.nova(j.c);
  }

  // ---------- um passo de lógica ----------
  function passo(dt) {
    const c = j.c; if (!c) return;
    if (j.fimT > 0) { j.fimT -= dt; c.s += c.v * dt * Math.max(0, j.fimT - 0.3) * 0.7; if (Math.random() < 0.5) Cena.fumaca(aleatorio(-12, 12), c.s + aleatorio(-20, 20), 1, 14); c.t += dt * 0.6; if (j.fimT <= 0) terminar(); return; }
    if (!c.vivo) return;
    if (j.parada > 0) { j.parada -= dt; return; }
    const k = j.lento > 0 ? 0.4 : 1; if (j.lento > 0) j.lento -= dt;
    // na bifurcação as setas para os lados escolhem o caminho (tela deitada: cima e baixo); fora dela, e no outro eixo, trocam frente/trás
    const deit = Cena.visao.deitado, esq = deit ? "cima" : "esquerda", dir = deit ? "baixo" : "direita", fk = podeVirar(c);
    if (Entrada.apertou("virarE") || fk && Entrada.apertou(esq)) Corrida.escolher(c, -1); else if (Entrada.apertou("virarD") || fk && Entrada.apertou(dir)) Corrida.escolher(c, 1);
    if (!(fk && deit) && Entrada.apertou("cima") || !(fk && !deit) && Entrada.apertou("direita")) Corrida.trocarLugar(c, "frente");
    else if (!(fk && deit) && Entrada.apertou("baixo") || !(fk && !deit) && Entrada.apertou("esquerda")) Corrida.trocarLugar(c, "tras");
    if (Entrada.apertou("acao2")) Corrida.trocarLugar(c);
    ["hab1", "hab2"].forEach(function(a, i) { if (Entrada.apertou(a)) { const id = Save.dados.usa[i]; if (id && !Corrida.usar(c, id)) Som.tocar("erro"); } });
    Corrida.passo(c, dt * k, Entrada.segurando("acao1") || Entrada.ponteiro.baixo);
    if (c.vivo) acompanhar(c, dt * k);
  }
  function podeVirar(c) { return !!(c.fork && c.fork.fork.visto && c.vivo && !c.curva); }
  // o que depende do tempo: "+12" pingando, contagem do estouro, tutorial, recorde
  function acompanhar(c, dt) {
    if (c.atirando && !(c.estouro > 0)) {
      j.tickAc += c.pontos - (j.ptAntes || 0); j.tickPts += dt;
      if (j.tickPts > 0.45) {
        const n = Math.round(j.tickAc), l = Math.random() < 0.5 ? -1 : 1, a = c.raios[l]; j.tickPts = 0; j.tickAc = 0;
        if (n > 0 && a && a.que !== "coisa") { Cena.letreiro("+" + n, { d: l * (a.que === "cruz" ? 74 : 70), s: Corrida.posLaser(c, c.lugar) + aleatorio(-6, 12), tam: Math.min(58, 30 + c.combo * 3 + (a.que === "cruz" ? 8 : 0)), cor: a.que === "cruz" ? "#7df9ff" : COR_COMBO[c.combo], vida: 0.55, sobe: 50 }); Som.tocar("pontinho"); }
      }
      j.tique = 0;
    } else {
      j.tickAc = 0; const falta = REGRAS.semTiroMax - c.semTiro, n = Math.ceil(falta);
      if (falta < 2.6 && n !== j.tique && c.vivo) { j.tique = n; Som.tocar("tique"); vibrar(12); Cena.letreiro(t("atire"), { x: 0.5, y: Cena.visao.deitado ? 0.2 : 0.2, tam: 60, cor: "#ff8a94", vida: 0.5, sobe: 0, canal: "atire" }); }
    }
    j.ptAntes = c.pontos;
    if (!j.bateuRecorde && Save.dados.recorde > 300 && c.pontos > Save.dados.recorde) { j.bateuRecorde = true; faixa(t("novo_recorde"), "#ffd23f"); Som.tocar("recorde"); confete(60); }
    if (!j.avisouLimite && c.perdidos >= 400) { j.avisouLimite = true; faixa(t("quase_fim"), "#ff4d5e"); Som.tocar("onda"); }
    if (!j.dicaEt && !j.licao && !podeVirar(c) && c.coisas.some(function(o) { return o.tipo === "et" && !o.hit && o.s - c.s > 60 && o.s - c.s < 330; })) { j.dicaEt = true; if (viu("et")) faixa(t("acerte_et"), "#8dff6a"); }
    if (j.licao) licao(c);
  }
  // tutorial: na 1ª corrida uma placa grande diz SEGURE ou SOLTE na hora certa, até a pessoa passar por 4 obstáculos
  function licao(c) {
    const sL = Corrida.posLaser(c, c.lugar), falta = Corrida.tempoAteCoisa(c, sL), em = [-1, 1].some(function(l) { const a = Corrida.oQueAcerta(c, l, sL); return a.que === "coisa" && !a.coisa.hit; });
    const solta = em || falta < (c.atirando ? 0.5 : 0.25), era = j.licaoSolta; j.licaoSolta = solta;
    if (era && !solta && c.t > 2) { j.licaoOk++; if (j.licaoOk >= 4) { j.licao = 0; Save.dados.aprendeu = true; Save.salvarLogo(); Cena.placa(null); faixa(t("aprendeu"), "#58f08a"); Som.tocar("recorde"); Medidas.marco("tutorial-ok"); return; } }
    if (solta) Cena.placa(c.atirando ? t("solte") : t("espere"), "#ff3b4e", c.atirando); else Cena.placa(c.atirando ? t("isso") : t("segure"), "#2fbf62", !c.atirando);
  }
  function faixa(texto, cor) { Cena.faixa(texto, cor); }
  function confete(n) { const c = j.c; for (let i = 0; i < n; i++) Cena.explode(aleatorio(-90, 90), c.s + aleatorio(-60, 160), 1, ["#ff3b6b", "#ffd23f", "#58f08a", "#46d8ff", "#b14dff", "#ffffff"], 60, { vz: aleatorio(40, 130), gr: 120, tam: 2, vida: aleatorio(0.8, 1.6) }); }

  // ---------- reações ----------
  function reagir(ev, x) {
    const c = j.c || {}; if (!c.s && c.s !== 0) return; const sL = Corrida.posLaser(c, c.lugar);
    if (ev === "tiro") { Cena.tremer(1); [-1, 1].forEach(function(l) { Cena.explode(l * 15, sL, 5, ["#ffffff", Cena.laser[1]], 70, { gr: 0 }); }); vibrar(6); }
    else if (ev === "solta") {
      Som.tocar("solta");
      if (x.limpo && x.pts >= 100) { const n = Math.round(x.pts), g = n >= 1800 ? 4 : n >= 800 ? 3 : n >= 350 ? 2 : n >= 130 ? 1 : 0; Cena.letreiro("+" + n, { linha: 0, canal: "l0", tam: 50 + g * 10, cor: ["#ffffff", "#8df2ff", "#ffe45a", "#ff7ad9", "#ffd23f"][g], vida: 0.9 }); if (g > 1) { Cena.letreiro(t("elogio" + g), { linha: 1, canal: "l1", tam: 44 + g * 12, cor: ["", "#58f08a", "#ffd23f", "#ff5ad8", "#ffffff"][g], borda: g === 4 ? "#b01e6a" : undefined, vida: 1.05, gira: aleatorio(-0.3, 0.3) }); if (g > 2) { confete(8 * g); Cena.piscar("#ffffff", 0.35); } } }
    }
    else if (ev === "combo") {
      if (x === 0) { Placar.quebrou(); return; }
      Sons.nivel = x; Som.tocar("combo"); Cena.pulso(); if (x % 2 === 0 && x > 2) Cena.letreiro(x >= REGRAS.comboMax ? t("combo_max") : "COMBO x" + x, { linha: 2, tam: 46 + x * 6, cor: COR_COMBO[x], borda: x >= 7 ? "#b01e6a" : undefined, vida: 0.9, canal: "combo", gira: aleatorio(-0.25, 0.25) });
      Cena.explode(0, c.s, 6 + x * 2, [COR_COMBO[x], "#ffffff", Cena.laser[0]], 120 + x * 10, { gr: 0 }); if (x % 2 === 0) Cena.anel(0, c.s, 34 + x * 6, COR_COMBO[x], 0.35); if (x >= REGRAS.comboMax) { Cena.zoom(0.03); Cena.piscar("#ffffff", 0.7); confete(24); Cena.tremer(4); Medidas.marco("combo-max"); } vibrar(8 + x * 2);
    }
    else if (ev === "cruz") { Som.tocar("cruz"); if (j.cruzes++ < 3) Cena.letreiro(t("cruzamento"), { linha: 1, canal: "l1", tam: 46, cor: "#7df9ff", vida: 0.7 }); Cena.explode(x.lado * 90, sL, 10, ["#7df9ff", "#ffffff", "#ffe45a"], 130, { gr: 0 }); Cena.tremer(2); }
    else if (ev === "alvo") { Som.tocar("alvo"); Cena.letreiro("+" + Math.round(x.pts), { d: x.alvo.lado * 74, s: x.alvo.s, tam: 62, cor: "#ffd23f", borda: "#7a3a00", vida: 1 }); Cena.moedas(x.alvo.lado * 82, x.alvo.s, 12); Cena.explode(x.alvo.lado * 84, x.alvo.s, 20, ["#ffd23f", "#fff2a8", "#ff3b6b"], 110); Cena.tremer(3); vibrar(15); }
    else if (ev === "triz") { Som.tocar("triz"); j.lento = 0.16; Cena.letreiro(t("por_um_triz"), { linha: 3, canal: "l3", tam: 58, cor: "#ffe45a", borda: "#a8206a", vida: 1, gira: 0.3 }); Cena.letreiro("+" + Math.round(x), { linha: 0, canal: "l0", tam: 44, cor: "#ffffff", vida: 0.9 }); Cena.piscar("#fff2a8", 0.35); Cena.explode(0, sL, 18, ["#ffe45a", "#ffffff"], 170, { gr: 0 }); vibrar(18); Medidas.marco("por-um-triz"); }
    else if (ev === "acerto" || ev === "imune") bateu(x, ev === "imune");
    else if (ev === "estouro") { Som.tocar("estouro"); Cena.tremer(11); Cena.piscar("#ff7a1f", 0.9); Cena.letreiro(t("estourou"), { x: 0.5, y: Cena.visao.deitado ? 0.41 : 0.46, tam: 92, cor: "#ff8a2e", borda: "#5a0f1a", vida: 1.3 }); if (!c.ativa.escudo) Cena.letreiro("-" + x, { linha: 3, canal: "l3", tam: 76, cor: "#ff4d5e", vida: 1.1 }); Cena.explode(0, c.s, 40, ["#ff7a1f", "#ffe45a", "#ffffff"], 190, { gr: 0 }); vibrar(90); Placar.perdeu(); regra(); }
    else if (ev === "onda") { if (!j.ondas[x]) faixa(t("onda_" + x), { livre: "#58f08a", rush: "#ff8a2e", multidao: "#ff5ad8", obras: "#ffb52b", apagao: "#8f8bff" }[x]); j.ondas[x] = true; Som.tocar(x === "apagao" ? "apaga" : "onda"); }
    else if (ev === "bairro") { if (c.curva) { j.bairroDepois = true; return; } Cena.faixa(t("bairro_" + BAIRROS[x].id), "#46d8ff", t("nivel", c.nivel) + (c.rota ? "  ·  " + rotulo(c.rota) : "")); Som.tocar("poder"); if (c.nivel === 3 || c.nivel === 5 || c.nivel === 9) Medidas.marco("nivel-" + c.nivel); Medidas.marco("bairro-" + BAIRROS[x].id); }
    else if (ev === "policia") { Som.tocar("sirene"); const novo = viu("policia"); Cena.faixa(novo ? t("troque") : t("policia"), "#5aa8ff", novo ? t("policia") : ""); vibrar(20); }
    else if (ev === "et") { const o = x.coisa, d = o.lado * o.d; Som.tocar("et"); Cena.letreiro("+" + Math.round(x.pts), { d: d * 0.8, s: o.s, tam: 72, cor: "#8dff6a", borda: "#0f4a2a", vida: 1.1 }); Cena.moedas(d, o.s, 16); Cena.faiscas(d, o.s, 26, ["#8dff6a", "#ffffff", "#ffe23a"], 280); Cena.anel(d, o.s, 60, "#8dff6a", 0.45); Cena.explode(d, o.s, 14, ["#8dff6a", "#58f08a", "#ff6ac0"], 120); Cena.zoom(0.03); Cena.tremer(3); Cena.piscar("#8dff6a", 0.4); vibrar(20); Medidas.marco("acertou-et"); }
    else if (ev === "febre") {
      if (!x) { Som.tocar("solta"); Som.ritmo(1); Cena.anel(0, c.s, 90, "#ffffff", 0.4); return; }
      Som.tocar("febre"); Som.ritmo(1.12); Cena.faixa(t("febre"), "#ffe23a", t("febre_sub")); Cena.piscar("#ffffff", 1); Cena.zoom(0.08); Cena.tremer(8); confete(40); Cena.ARCO.forEach(function(k, i) { if (i % 2 === 0) Cena.anel(0, c.s, 60 + i * 22, k, 0.4 + i * 0.07); }); Cena.faiscas(0, c.s, 50, Cena.ARCO, 380); vibrar(120); Medidas.marco("febre");
    }
    else if (ev === "festa") { const o = x.coisa, d = o.lado * o.d; Cena.acerto(o); Som.tocar("festa"); Cena.letreiro("+" + Math.round(x.pts), { d: d * 0.8, s: o.s, tam: 60, cor: um(Cena.ARCO), vida: 0.8 }); vibrar(12); }
    else if (ev === "lugar") { Som.tocar("troca"); Save.dados.lugar = x; Placar.lugar(x); Cena.explode(-14, Corrida.posLaser(c, x), 5, [Cena.laser[0], "#ffffff"], 50, { gr: 0 }); Cena.explode(14, Corrida.posLaser(c, x), 5, [Cena.laser[0], "#ffffff"], 50, { gr: 0 }); }
    else if (ev === "habilidade" && !x.fim) { Som.tocar(x.id === "buzina" ? "buzina" : "poder"); Cena.letreiro(t("hab_" + x.id) + "!", { x: 0.5, y: 0.36, tam: 76, cor: { lento: "#8df2ff", escudo: "#6fe8ff", buzina: "#ffd23f", duplo: "#ff5ad8", reparo: "#ff8ab0" }[x.id], vida: 1.1 }); Cena.piscar("#ffffff", 0.45); Cena.explode(0, c.s, 34, ["#ffffff", "#8df2ff", "#ffd23f"], 180, { gr: 0 }); vibrar(25); Medidas.marco("usou-" + x.id); }
    else if (ev === "fork") { Som.tocar("escolha"); vibrar(20); Placar.fork(c, viu("fork") || viu("fork2")); }
    else if (ev === "escolheu") { Som.tocar(x ? "troca" : "solta"); vibrar(12); }
    else if (ev === "vaiVirar") Cena.curvar(true);
    else if (ev === "virou") { Cena.curvar(false); Som.tocar("curva"); vibrar(40); Medidas.marco("virou"); if (x.op.bonus) Medidas.marco("rota-" + x.op.bonus); }
    else if (ev === "fimCurva") { Cena.tremer(3); if (j.bairroDepois) { j.bairroDepois = false; reagir("bairro", c.bairro); } }
    else if (ev === "evento") { const e = EVENTO[x.tipo]; faixa(t("ev_" + x.tipo), e[0]); Som.tocar(e[1]); vibrar(20); if (x.tipo === "turbo") { Cena.zoom(0.06); Cena.piscar("#5ad0ff", 0.5); } Medidas.marco("evento-" + x.tipo); }
    else if (ev === "quack") Som.tocar("quack");
    else if (ev === "raio") { Cena.raioCai(x.d, x.s); Som.tocar("trovao"); Cena.piscar("#dff0ff", 0.4); Cena.tremer(3); }
    else if (ev === "abduz") Som.tocar("abduz");
    else if (ev === "pegou") { const o = x.coisa, d = o.lado * o.d; Som.tocar("festa"); Som.tocar("alvo"); Cena.anima("exp", 8, d, o.s, 0.62); Cena.letreiro(t("pegou"), { linha: 1, canal: "l1", tam: 74, cor: "#ffd23f", borda: "#7a3a00", vida: 1.1 }); Cena.letreiro("+" + Math.round(x.pts), { linha: 0, canal: "l0", tam: 66, cor: "#ffffff", vida: 1.1 }); Cena.cacos(d, o.s, ["c_nota", "c_nota", "c_nota", "c_roda"], 14, 130); Cena.moedas(d, o.s, 14); Cena.anel(d, o.s, 64, "#ffd23f", 0.4); Cena.zoom(0.05); Cena.tremer(7); vibrar(60); Medidas.marco("pegou-ladrao"); }
    else if (ev === "salvos") { Som.tocar("recorde"); Cena.letreiro(t("salvos"), { linha: 1, canal: "l1", tam: 58, cor: "#ffe45a", vida: 1.2 }); Cena.letreiro("+" + Math.round(x.pts), { linha: 0, canal: "l0", tam: 60, cor: "#ffffff", vida: 1.1 }); confete(18); vibrar(20); }
    else if (ev === "presente") { const o = x.coisa, d = o.lado * o.d; Som.tocar("alvo"); Cena.letreiro("+" + Math.round(x.pts), { d: d, s: o.s, tam: 56, cor: "#ff8ac8", borda: "#7a1040", vida: 0.9 }); Cena.moedas(d, o.s, 8); Cena.explode(d, o.s, 14, ["#ff4d8a", "#ffe23a", "#ffffff"], 110); vibrar(12); }
    else if (ev === "acabou") { j.fimT = 1.25; Som.ritmo(1); Cena.zoom(0.1); Cena.anima("exp", 8, 0, c.s, 0.8); Cena.anel(0, c.s, 120, "#ffffff", 0.6); Cena.cacos(0, c.s, ["c_roda", "c_roda", "c_metal", "c_vidro"], 16, 170); Cena.faiscas(0, c.s, 60, ["#ffffff", "#ffe45a", "#ff8a2e"], 420); Cena.semAvisos(); Som.tocar("fimZap"); Cena.tremer(14); Cena.piscar("#ff2a4a", 1); Cena.explode(0, c.s, 70, ["#ff4d5e", "#ffd23f", "#ffffff", "#5f5678"], 200); Cena.fumaca(0, c.s, 12, 40); Cena.letreiro(t("fim_titulo").toUpperCase(), { x: 0.5, y: 0.36, tam: 110, cor: "#ffffff", borda: "#a01030", vida: 1.6, sobe: 10 }); Cena.placa(null); vibrar(200); Placar.perdeu(); }
  }
  function bateu(x, imune) {
    const o = x.coisa, m = COISAS[o.tipo], d = o.lado * o.d, c = j.c; Cena.acerto(o, imune); Placar.perdeu();
    if (imune) { Cena.letreiro(t("imune"), { d: d, s: o.s, tam: 44, cor: "#6fe8ff", vida: 0.8 }); Som.tocar("vidro"); return; }
    j.parada = 0.05; Som.tocar("batida");
    if (m.gente) { Som.tocar("grito"); if (Math.random() < 0.6) Cena.letreiro(um(t("gritos").split("|")), { d: d, s: o.s + 20, tam: 36, cor: "#c8243c", balao: true, vida: 1.1, sobe: 40 }); }
    else if (m.auto) { Som.tocar("vidro"); Som.tocar("alarme"); if (Math.random() < 0.5) Cena.letreiro(um(t("gritos_carro").split("|")), { d: d, s: o.s + 24, tam: 34, cor: "#1a1230", balao: true, vida: 1.1, sobe: 40 }); }
    else if (m.bicho) Som.tocar("quack");
    else { if (o.tipo === "hidrante") Som.tocar("agua"); if (Math.random() < 0.5) Cena.letreiro(um(POW), { d: d, s: o.s + 18, tam: 48, cor: "#ffe45a", borda: "#a01030", vida: 0.7, gira: aleatorio(-0.5, 0.5) }); }
    Cena.letreiro("-" + x.perde, { d: d * 0.72, s: o.s - 6, tam: 70, cor: "#ff4d5e", borda: "#3a0614", vida: 1 }); vibrar(45); regra();
    c.coisas.forEach(function(p) { if (p !== o && COISAS[p.tipo].gente && !p.hit && Math.abs(p.s - o.s) < 90) p.susto = c.t; });   // quem está perto leva um susto
  }
  // dicas que aparecem só nas primeiras vezes (contadas no save)
  function viu(k) { const d = Save.dados.viu; if ((d[k] || 0) >= 2) return false; d[k] = (d[k] || 0) + 1; return true; }
  function regra() { if (!j.avisouRegra) { j.avisouRegra = true; faixa(t("regra_500"), "#ff4d5e"); } }

  // ---------- fim: pontos viram moedas ----------
  function terminar() {
    const c = j.c, d = Save.dados, pts = Math.floor(c.pontos), novas = pts - j.moedasPagas, rec = pts > d.recorde; j.moedasPagas = pts;
    if (!c.contou) { c.contou = true; d.partidas++; } d.moedas += novas; if (rec) d.recorde = pts; Save.salvar();
    if (d.partidas === 3 || d.partidas === 10) Medidas.marco("partida-" + d.partidas);
    Cena.semAvisos(); Sons.zumbir(false); Avisos.avisar("fimDeJogo", { pontos: pts, moedas: novas, recorde: rec, tempo: c.t, combo: c.maiorCombo, trizes: c.trizes });
  }

  // ---------- corrida de enfeite (atrás do menu): o piloto automático joga sozinho, sem som ----------
  function enfeite(dt) {
    if (!j.demo || !j.demo.vivo) { j.demo = Corrida.nova({ avisar: function(ev, x) { const c = j.demo; if (!c) return; if (ev === "acerto") Cena.acerto(x.coisa, true); else if (ev === "vaiVirar" || ev === "virou") Cena.curvar(ev === "vaiVirar"); else if (ev === "raio") Cena.raioCai(x.d, x.s); else if (ev === "alvo") Cena.moedas(x.alvo.lado * 82, x.alvo.s, 8); else if (ev === "combo" && x > 1) Cena.explode(0, c.s, 12, ["#ffffff", Cena.laser[0]], 120, { gr: 0 }); } }); j.demo.t = 20; j.piloto = { atraso: 0.03, erro: 0.04, folga: 0.22 }; Cena.limpar(); Cena.carro(Save.dados.carro); }
    const c = j.demo; let r = Math.min(0.05, dt); if (r > 0) { Corrida.passo(c, r, Corrida.piloto(c, j.piloto)); c.perdidos = Math.min(c.perdidos, 300); }
    return c;
  }
  function desenhar(g, dt, rodando) {
    const tela = Telas.atual;
    if (["jogo", "pausa", "fim"].indexOf(Telas.base) < 0) {   // menu, e o que abre por cima dele
      if (tela === "carregando" || !Cena.visao.W) { g.fillStyle = "#2a1f52"; g.fillRect(0, 0, Visor.largura, Visor.altura); return; }
      if (!j.menu) { j.menu = true; j.demo = null; } Sons.zumbir(false); Cena.desenhar(g, enfeite(dt), dt, { enfeite: true }); return;
    }
    if (j.menu) { j.menu = false; }
    const c = j.c; if (!c) return;
    const k = !rodando ? 0 : j.parada > 0 ? 0 : j.lento > 0 || j.fimT > 0 ? 0.45 : 1;
    Cena.desenhar(g, c, tela === "jogo" ? (rodando ? Math.max(dt * k, 0.0001) : 0) : 0, null);
    const a = c.raios && (c.raios["1"] || c.raios["-1"]); Sons.zumbir(rodando && c.vivo && c.atirando, c.combo, c.estouro > 0 ? "ruim" : c.emFebre > 0 || a && a.que === "cruz" ? "cruz" : "");
    Placar.atualizar(c);
  }
  return { carregar: carregar, nova: nova, passo: passo, desenhar: desenhar, reviver: reviver, rotulo: rotulo,
    dobrar: function() { const n = Math.floor(j.c.pontos); Save.dados.moedas += n; Save.salvar(); return n; },
    refazerEnfeite: function() { j.demo = null; Cena.carro(Save.dados.carro); },
    get vivo() { return !!j.c && j.c.vivo && !(j.fimT > 0); }, get pontos() { return j.c ? Math.floor(j.c.pontos) : 0; }, get podeReviver() { return !!j.c && !j.c.revivido; }, get _estado() { return j; } };
})();

// =========================
// PLACAR (HUD em HTML): pontos, combo, barra dos 500 perdidos, botão frente/trás e as 2 habilidades com a recarga girando
// =========================
const Placar = (function() {
  const u = {}; let sacode = 0;
  function txt(id, v) { if (u[id] !== v) { u[id] = v; el(id).textContent = v; } }
  function nova(c) {
    const usa = Save.dados.usa;
    [0, 1].forEach(function(i) { const b = el("hab" + (i + 1)), id = usa[i]; b.classList.toggle("escondido", !id || !c.hab[id]); if (id) Icones.por(b.querySelector(".ic"), "i_" + id); u["r" + i] = -1; });
    lugar(c.lugar); Object.keys(u).forEach(function(k) { if (!/^r/.test(k)) delete u[k]; }); atualizar(c);
  }
  function lugar(l) { Icones.por(el("icLugar"), l === "frente" ? "i_frente" : "i_tras"); }
  function atualizar(c) {
    txt("hudPontos", milhar(Math.floor(c.pontos))); txt("perdaTexto", c.perdidos + "/" + REGRAS.limitePerdidos);
    const p = Math.round(c.perdidos / REGRAS.limitePerdidos * 100); if (u.p !== p) { u.p = p; el("perdaCheia").style.width = p + "%"; el("hudPerda").classList.toggle("perigo", p >= 70); }
    const fk = c.fork && c.fork.fork.visto && c.vivo && !c.curva ? c.fork : null; if (u.fk !== !!fk) { u.fk = !!fk; el("fork").classList.toggle("escondido", !fk); }
    if (fk) { const e = fk.fork.escolha, k = Math.max(0, Math.round((fk.s1 - c.s) / (c.v * REGRAS.forkAviso) * 40) / 40); if (u.esc !== e) { u.esc = e; [["cartaE", -1], ["cartaD", 1]].forEach(function(x) { el(x[0]).classList.toggle("sim", e === x[1]); el(x[0]).classList.toggle("nao", !!e && e !== x[1]); }); } if (u.fkK !== k) { u.fkK = k; el("fork").style.setProperty("--k", k); } }
    const rt = c.rota === "cura" ? "" : c.rota; if (u.rota !== rt) { u.rota = rt; el("icRota").classList.toggle("escondido", !rt); if (rt) Icones.por(el("icRota"), "i_" + rt); }
    txt("comboN", "x" + c.combo); if (u.cb !== c.combo) { u.cb = c.combo; const h = el("hudCombo"); h.dataset.n = c.combo; h.classList.remove("pula"); void h.offsetWidth; h.classList.add("pula"); }
    const cheia = c.combo >= REGRAS.comboMax || c.emFebre > 0; if (u.fb !== cheia) { u.fb = cheia; el("hudCombo").classList.toggle("febre", cheia); }
    const k = c.emFebre > 0 ? Math.round(c.emFebre / REGRAS.febreDura * 50) * 2 : cheia ? Math.round(c.febre * 50) * 2 : Math.round((c.comboT % REGRAS.comboSeg) / REGRAS.comboSeg * 20) * 5; if (u.k !== k) { u.k = k; el("comboCheia").style.width = k + "%"; }
    Save.dados.usa.forEach(function(id, i) { const h = c.hab[id]; if (!h) return; const tot = HAB[id].recarga[h.nivel - 1], r = Math.round(h.recarga / tot * 40) / 40, at = c.ativa[id] > 0; if (u["r" + i] !== r + (at ? 5 : 0)) { u["r" + i] = r + (at ? 5 : 0); const b = el("hab" + (i + 1)); b.style.setProperty("--k", r); b.classList.toggle("pronta", r === 0); b.classList.toggle("ativa", at); } });
  }
  function fork(c, titulo) {   // preenche os 2 cartões da bifurcação
    const deit = Cena.visao.deitado; el("forkTitulo").classList.toggle("escondido", !titulo); u.esc = null;
    [["cartaE", 0, deit ? "\u2191" : "\u2190"], ["cartaD", 1, deit ? "\u2193" : "\u2192"]].forEach(function(x) { const b = el(x[0]), op = c.fork.fork.op[x[1]]; b.dataset.b = BAIRROS[op.bairro].id; Icones.por(b.querySelector(".premio"), "i_" + op.bonus); b.querySelector("span").textContent = Jogo.rotulo(op.bonus); b.querySelector("kbd").textContent = x[2]; });
  }
  function perdeu() { const h = el("hudPerda"); h.classList.remove("bate"); void h.offsetWidth; h.classList.add("bate"); }
  function quebrou() { const h = el("hudCombo"); h.classList.remove("quebra"); void h.offsetWidth; h.classList.add("quebra"); }
  return { nova: nova, atualizar: atualizar, perdeu: perdeu, quebrou: quebrou, lugar: lugar, fork: fork };
})();
function milhar(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " "); }

// ícones em pixel tirados da folha de desenhos e usados na interface: <i class="ic" data-ic="i_config"></i>. Cada um é um canvas pequeno
// dentro do <i> (nunca toDataURL nem leitura de pixels: num quadro isolado de outro site isso é proibido e o jogo ficaria sem ícones)
const Icones = (function() {
  function por(e, nome) {
    if (!e || e.dataset.tem === nome) return; const f = Cena.folha(nome); if (!f) return; e.dataset.tem = nome;
    let cv = e.querySelector("canvas"); if (!cv) { cv = document.createElement("canvas"); e.appendChild(cv); }
    cv.width = f.w; cv.height = f.h; try { cv.getContext("2d").drawImage(f.img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h); } catch (x) { /* imagem não chegou */ }
  }
  function todos(raiz) { (raiz || document).querySelectorAll("[data-ic]").forEach(function(e) { por(e, e.dataset.ic); }); }
  return { por: por, todos: todos };
})();
