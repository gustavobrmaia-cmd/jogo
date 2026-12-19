"use strict";
// =========================
// TESTES DAS MECÂNICAS DA BATALHA (rodam dentro do jogo aberto no navegador de teste; chamados por base.js).
// O motor é adiantado à mão (Batalha.passo) dentro de cada cena, para o resultado não depender do relógio.
// Confere: metralhadora automática no alto do muro (esquenta, para, volta; zumbi não alcança; cai com o muro),
// fuzileiros recarregando e jogando granada (zumbi voa), arame deitado (freia, arranha e se gasta),
// artilharia pedida pelo rádio (obuses caindo um a um), canhão do tanque fumegando e recarregando,
// e a horda atropelando quem ficou para trás do muro caído.
// =========================
module.exports = async function mecanicas(pg, confere) {
  const MUNDO_FURIA = await pg.evaluate(() => MUNDO.furia), MUNDO_COLETA = await pg.evaluate(() => MUNDO.coleta);
  // passa pelo menu antes: quem chama pode estar numa batalha (até de Humanos x Zumbis), e ir de "jogo" para "jogo" não recomeça nada
  // a campanha já abre em batalha: o retrato do começo é tirado na hora, antes de o relógio andar
  const ini = await pg.evaluate(() => {
    Poki.jogando(false); Progresso.d.fase = Math.max(Progresso.d.fase, 6); Telas.ir("menu"); Telas.ir("jogo", { fase: 5 });
    const B = Batalha.B, o = { estado: B.estado, guarda: B.esquadroes.map((e) => e.id + (e.guarnicao ? "*" : "")).join(","), barato: B.deck.filter((c) => CARTA[c].tipo === "soldado").sort((a, b) => CARTA[a].custo - CARTA[b].custo)[0] + "*", rec: B.recursos - MUNDO.recursoInicial, gastou: B.gastou, jogadas: B.cartasJogadas,
      primeiro: +(B.fila[0].t - B.tBatalha).toFixed(2), semBotao: el("btnIniciar").classList.contains("escondido") || getComputedStyle(el("btnIniciar")).display === "none" };
    B.esquadroes.length = 0;   // daqui para a frente cada teste monta a própria defesa
    return o;
  });
  confere("campanha já começa na ação: em batalha, com um esquadrão de guarda de graça, 1º zumbi em " + 1.5 + " s", ini.estado === "batalha" && ini.guarda === ini.barato && ini.gastou === 0 && ini.jogadas === 0 && ini.primeiro === 1.5, JSON.stringify(ini));
  await pg.waitForTimeout(900);
  // base: as construções do jogador valem na campanha (base inicial: +100 de minério, muros +5%, morteiro 10% mais rápido, soldados se recuperam)
  const bb = await pg.evaluate(() => {
    const B = Batalha.B, f = FASES[4], o = { rec: B.recursos - MUNDO.recursoInicial, muro: +(B.muros[0].max / (MUNDO.vidaMuro[0] * f.muro)).toFixed(2), mort: +(B.morteiro.rec / MUNDO.morteiro.recarga).toFixed(2), apoio: B.bonus.apoio, renda: B.bonus.renda, cura: B.bonus.cura };
    o.faltam = OBRAS.map((x) => x.id).concat(["qg"]).filter((id) => [0, 1, 2, 3].some((i) => { const q = ATLAS.q["nb_" + id + "_" + i]; return !q || !Cena.IMG.folhas[q[0]] || !Cena.IMG.folhas[q[0]].width; })).join(",");
    o.luzes = Object.keys(ATLAS.base || {}).length; o.velhos = ["b_qg", "b_torre", "b_tenda", "b_caixas", "b_holofote", "b_antena", "b_gerador"].filter((n) => ATLAS.q[n]).join(",");
    return o;
  });
  const r = await pg.evaluate(() => {
    const o = {}, Bt = Batalha, B = Bt.B, dt = 1 / 30;
    let evs = [];
    // adianta o motor; "antes" roda a cada passo (segurar zumbis no lugar, deixá-los duros...)
    const passo = (seg, antes) => { for (let t = 0; t < seg; t += dt) { if (antes) antes(); Bt.passo(dt); B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0; } };
    const quantos = (tipo, f) => evs.filter((e) => e.t === tipo && (!f || f(e))).length;
    const duro = (z) => { z.vida = z.max = 1e6; };
    B.recursos = 99999; B.ondas = []; B.zumbis.length = 0;   // sem as ondas da fase: só os zumbis que o teste põe

    // ---- metralhadora: vai para o alto do muro, sozinha; cabem duas ----
    const mx = Bt.muroFrente().x;
    const g1 = Bt.jogarCarta("metralhadora"), g2 = Bt.jogarCarta("metralhadora"), g3 = Bt.jogarCarta("metralhadora");
    o.topo = typeof g1 === "object" && g1.lugar === "topo" && g1.tipo === "defesa" && g1.membros.length === 1 && g1.x === mx && typeof g2 === "object" && g2.faixa !== g1.faixa && g3 === "vaga";
    o.topoD = [typeof g1 === "object" ? g1.lugar + "/" + g1.tipo + "/" + g1.membros.length : g1, typeof g2 === "object" ? g2.faixa : g2, g3].join(" ");
    const fz = Bt.jogarCarta("fuzileiros");
    Bt.comecar();
    // ---- atira sozinha, sem recarregar; o cano esquenta, ela para e depois volta ----
    let zs = []; for (let k = 0; k < 4; k++) { const z = Bt.criarZumbi("z_civil", mx + 300 + k * 20, 0); zs.push(z); }
    const segura = () => zs.forEach((z, k) => { duro(z); z.x = mx + 300 + k * 20; });
    const m1 = g1.membros[0]; let tQuente = -1, tirosQuente = 0, voltou = false, t = 0, calorMax = 0;
    for (; t < 22 && !voltou; t += dt) {
      segura(); const jaQuente = m1.quente > 0; Bt.passo(dt);
      B.eventos.forEach((e) => { evs.push(e); if (e.t === "tiro" && e.uid === g1.uid) { if (jaQuente) tirosQuente++; else if (tQuente >= 0) voltou = true; } });
      B.eventos.length = 0; calorMax = Math.max(calorMax, m1.calor);
      if (tQuente < 0 && m1.quente > 0) tQuente = t;
    }
    o.esquenta = tQuente > 2 && tirosQuente === 0 && voltou && quantos("superaqueceu", (e) => e.topo) >= 1 && quantos("recarrega", (e) => e.uid === g1.uid) === 0 && quantos("tiro", (e) => e.topo && e.uid === g1.uid) > 20;
    o.esquentaD = "quente aos " + tQuente.toFixed(1) + "s, tiros com o cano quente " + tirosQuente + ", voltou " + voltou + ", tiros " + quantos("tiro", (e) => e.uid === g1.uid);
    // ---- fuzileiros: pente acaba -> recarrega (sem atirar enquanto isso) ----
    const tirosF = quantos("tiro", (e) => e.uid === fz.uid), recF = quantos("recarrega", (e) => e.uid === fz.uid);
    o.recarga = recF >= 3 && tirosF >= recF * 5 && tirosF <= (recF + 3) * 6 + 3;
    o.recargaD = "tiros " + tirosF + " recargas " + recF;
    // ---- granada: o fuzileiro joga, e quem está perto da explosão sai voando ----
    evs = []; zs.forEach((z, k) => { z.x = mx + 200 + k * 9; }); const seguraG = () => zs.forEach((z) => { if (!z.voando) duro(z); });
    fz.membros.forEach((m) => { m.gran = 0.05; });
    let voaram = 0; for (let tt = 0; tt < 4; tt += dt) { seguraG(); Bt.passo(dt); B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0; voaram = Math.max(voaram, zs.filter((z) => z.voando).length); }
    o.granada = quantos("arremessa") >= 1 && quantos("lanca", (e) => e.mao) >= 1 && quantos("explosao") >= 1 && voaram >= 1;
    o.granadaD = "arremessos " + quantos("arremessa") + " lançadas " + quantos("lanca", (e) => e.mao) + " explosões " + quantos("explosao") + " voando " + voaram;
    // ---- zumbi não alcança a metralhadora: bate no muro e ela continua inteira ----
    zs.forEach((z) => { z.vivo = false; }); B.zumbis.length = 0; evs = [];
    const muro = Bt.muroFrente(), vidaMuro0 = muro.vida; zs = [Bt.criarZumbi("z_civil", mx + 40, 0), Bt.criarZumbi("z_civil", mx + 46, 0)];
    passo(4, () => zs.forEach(duro));
    o.alcanca = muro.vida < vidaMuro0 && g1.membros[0].vivo && g2.membros[0].vivo && g1.membros[0].vida === g1.membros[0].max;
    o.alcancaD = "muro " + Math.round(vidaMuro0) + " -> " + Math.round(muro.vida);
    // ---- enfermaria da base: soldado ferido se recupera aos poucos, sem médico por perto ----
    const ferido = fz.membros.filter((m) => m.vivo)[0];
    if (ferido) { ferido.vida = ferido.max * 0.5; passo(2, () => zs.forEach(duro)); o.cura = ferido.vida > ferido.max * 0.505 && ferido.vida < ferido.max * 0.53; o.curaD = (ferido.vida / ferido.max).toFixed(3); ferido.vida = ferido.max; } else { o.cura = false; o.curaD = "sem soldado vivo"; }
    // ---- arame deitado: quem passa fica lento, se arranha, e o arame vai se gastando até acabar ----
    zs.forEach((z) => { z.vivo = false; }); B.zumbis.length = 0; evs = []; muro.vida = muro.max;
    const ar = Bt.jogarCarta("arame"), am = ar.membros[0];
    const dentro = Bt.criarZumbi("z_civil", ar.x + 100, 0), fora = Bt.criarZumbi("z_civil", ar.x + 400, 0); dentro.vida = dentro.max = fora.vida = fora.max = 5000;
    B.esquadroes.forEach((e) => { e.membros.forEach((m) => { m.cd = 99; }); });   // ninguém atira: só o arame age
    const xd = dentro.x, xf = fora.x; passo(1.5, () => B.esquadroes.forEach((e) => e.membros.forEach((m) => { m.cd = 99; m.gran = 99; })));
    const andouD = xd - dentro.x, andouF = xf - fora.x;
    o.arame = ar.lugar === "frente" && andouD > 3 && andouD < andouF * 0.7 && dentro.vida < 5000 && fora.vida === 5000 && am.vida < am.max && am.vivo;
    o.arameD = "andou no arame " + andouD.toFixed(1) + " x fora " + andouF.toFixed(1) + ", vida " + Math.round(dentro.vida) + ", arame " + Math.round(am.vida) + "/" + am.max;
    am.vida = 1; dentro.x = ar.x + 60; passo(1.2, () => B.esquadroes.forEach((e) => e.membros.forEach((m) => { m.cd = 99; m.gran = 99; })));
    o.arameFim = !am.vivo && quantos("arameCaiu") === 1;
    // ---- artilharia: pedido pelo rádio e os obuses caem um depois do outro ----
    dentro.vivo = fora.vivo = false; B.zumbis.length = 0; evs = [];
    const iA = B.suportes.findIndex((s) => s.id === "artilharia"); let art = "sem artilharia no deck";
    if (iA >= 0) {
      B.suportes[iA].cd = 0; const usou = Bt.usarSuporte(iA, mx + 300), obuses = B.voos.filter((v) => v.tipo === "obus");
      const comecos = obuses.map((v) => v.t).sort((a, b) => b - a), espacados = comecos.every((v, k) => k === 0 || comecos[k - 1] - v > 0.2);
      const radio0 = evs.length; B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0;
      const radioNaHora = quantos("radio") === 1, exp0 = quantos("explosao");
      passo(0.9); const cedo = quantos("explosao");   // ainda no rádio: nada caiu
      passo(3.6);
      o.artilharia = usou === true && obuses.length === SUPORTE.artilharia.tiros && obuses.length >= 4 && espacados && radioNaHora && cedo === exp0 && quantos("assobio") === obuses.length && quantos("explosao") === obuses.length && obuses.every((v) => v.de.y < -500 && Math.abs(v.para.x - (mx + 300)) <= 100);
      art = "obuses " + obuses.length + " espaçados " + espacados + " rádio " + radioNaHora + " cedo " + (cedo - exp0) + " assobios " + quantos("assobio") + " explosões " + quantos("explosao");
    }
    o.artilhariaD = art;
    // ---- tanque: atira, o cano fica fumegando, a culatra fecha (recarga) e só então atira de novo ----
    evs = []; const tq = Bt.jogarCarta("tanque"); let ordem = "";
    if (typeof tq === "object") {
      const alvo = Bt.criarZumbi("z_civil", tq.x + 300, 0); let fum = 0;
      for (let tt = 0; tt < 14 && quantos("canhao") < 2; tt += dt) { duro(alvo); alvo.x = tq.x + 300; alvo.voando = false; alvo.y = 0; Bt.passo(dt); B.eventos.forEach((e) => { evs.push(e); if (e.t === "canhao") ordem += "T"; if (e.t === "recargaTanque") ordem += "R"; }); B.eventos.length = 0; fum = Math.max(fum, tq.membros[0].fumaca || 0); }
      o.tanque = ordem === "TRT" && fum > 1.5; ordem += " fumaça " + fum.toFixed(1); alvo.vivo = false;
    } else ordem = String(tq);
    o.tanqueD = ordem;
    // ---- o muro cai: as metralhadoras dele caem junto; os soldados ficam e a horda passa por cima ----
    B.zumbis.length = 0; evs = []; const fzX = fz.x, vivos0 = fz.membros.filter((m) => m.vivo).length;
    fz.membros.forEach((m) => { m.vida = m.max; });
    zs = []; for (let k = 0; k < 8; k++) zs.push(Bt.criarZumbi("z_civil", mx + 30 + k * 6, 0));
    const calma = () => { zs.forEach(duro); B.esquadroes.forEach((e) => e.membros.forEach((m) => { m.cd = 99; m.gran = 99; })); };   // ninguém atira: o teste é a horda chegando e passando
    muro.vida = 1; for (let k = 0; k < 16 && muro.vivo; k++) passo(0.5, calma);
    const caiu = !muro.vivo && Bt.muroFrente() !== muro;
    o.muroCai = caiu && !g1.membros[0].vivo && !g2.membros[0].vivo && quantos("torretaCaiu") === 2 && fz.cercado === true && fz.x === fzX && (typeof tq !== "object" || tq.alvoX < Bt.muroFrente().x);
    o.muroCaiD = "caiu " + caiu + " torretas " + quantos("torretaCaiu") + " cercado " + fz.cercado + " x " + fzX + "->" + fz.x;
    passo(9, calma);
    const baixas = quantos("baixa", (e) => e.atropelado), pisadas = quantos("atropela");
    o.atropelo = pisadas >= vivos0 && baixas >= 1;
    o.atropeloD = "pisadas " + pisadas + " baixas " + baixas + " vivos " + fz.membros.filter((m) => m.vivo).length + "/" + vivos0;
    // ---- quem o jogador puxa para trás do muro novo se salva ----
    const fz2 = Bt.jogarCarta("fuzileiros");
    if (typeof fz2 === "object") { fz2.cercado = true; const v = Bt.vagaLivre("atras"); o.salva = !!v && Bt.mover(fz2, v.x, v.faixa) && fz2.cercado === false; } else o.salva = false;
    zs.forEach((z) => { z.vivo = false; }); B.zumbis.length = 0;
    // deixa montada uma cena com tudo para o desenho rodar de verdade nos próximos quadros
    Bt.jogarCarta("metralhadora"); Bt.jogarCarta("arame"); for (let k = 0; k < 6; k++) Bt.criarZumbi("z_civil", Bt.muroFrente().x + 150 + k * 30, 0);
    if (iA >= 0) { B.suportes[iA].cd = 0; Bt.usarSuporte(iA); }
    return o;
  });
  confere("base inicial vale na campanha: +100 de minério, muros +5%, morteiro 10% mais rápido, apoio e fábricas sem bônus", ini.rec === 100 && bb.muro === 1.05 && bb.mort === 0.9 && bb.apoio === 1 && bb.renda === 1 && bb.cura === 0.005, JSON.stringify(bb) + " rec " + ini.rec);
  confere("construções da base no estilo definitivo: 7 construções em 4 pinturas na folha nova, com as luzes; as antigas saíram", bb.faltam === "" && bb.luzes === 7 && bb.velhos === "", JSON.stringify(bb));
  confere("enfermaria da base: soldado ferido se recupera aos poucos", r.cura, r.curaD);
  confere("metralhadora: carta de defesa que vai para o alto do muro, sem soldado (cabem duas)", r.topo, r.topoD);
  confere("metralhadora: atira sozinha sem recarregar; o cano esquenta, ela para e volta", r.esquenta, r.esquentaD);
  confere("fuzileiros: o pente acaba e eles recarregam", r.recarga, r.recargaD);
  confere("fuzileiros jogam granada e os zumbis da explosão saem voando", r.granada, r.granadaD);
  confere("zumbi não alcança a metralhadora do muro (bate no muro)", r.alcanca, r.alcancaD);
  confere("arame deitado: freia e arranha quem passa, e vai se gastando", r.arame, r.arameD);
  confere("arame gasto some", r.arameFim);
  confere("artilharia: pedido pelo rádio, depois os obuses caem do céu um a um", r.artilharia, r.artilhariaD);
  confere("tanque: tiro, cano fumegando, recarga e tiro de novo", r.tanque, r.tanqueD);
  confere("muro cai: as metralhadoras dele caem junto, os soldados ficam e o tanque recua", r.muroCai, r.muroCaiD);
  confere("a horda passa por cima de quem ficou (atropelo)", r.atropelo, r.atropeloD);
  confere("esquadrão puxado para trás do muro novo se salva", r.salva);
  // o desenho de tudo isso (metralhadora no muro, arame, rádio, obuses, cápsulas) roda sem erro e o toque na carta monta a metralhadora
  await pg.waitForTimeout(1600);
  const d = await pg.evaluate(() => {
    const B = Batalha.B, topo0 = B.esquadroes.filter((e) => e.lugar === "topo" && e.membros[0].vivo).length;
    B.recursos = 99999; const carta = [...document.querySelectorAll("#cartas .carta")].filter((c) => c.dataset.id === "metralhadora")[0];
    if (carta) Jogo.acao("carta", carta);
    const q = ATLAS.q, tem = ["t_base", "t_ico", "arame_0", "arame_2", "t_arma_0_0", "t_arma_6_3"].every((n) => !!q[n]) && !!Cena.IMG.folhas[q.t_base[0]];
    // soldado no estilo definitivo: todos os quadros existem e o tiro do motor vira coice no boneco
    const quadros = ["m0", "m1", "mp", "mb1", "mb2", "t0", "t3", "r0", "r9", "g0", "g7", "a0", "a5"].filter((n) => !q["n_fuzileiros_" + n]);
    const coice = B.esquadroes.some((e) => e.id === "fuzileiros" && e.membros.some((m) => m.tiroV !== undefined));
    // as outras tropas a pé: todas no estilo definitivo, cada uma com os quadros que o jogo pede (quem recarrega tem recarga)
    const outras = { atiradores: 1, lancachamas: 0, bazuca: 1, medicos: 0, granadeiros: 0 }, semQuadro = [];
    Object.keys(outras).forEach((id) => { ["m0", "m1", "mp", "mb1", "mb2", "t0", "t3", "a0", "a5"].concat(outras[id] ? ["r0", "r9"] : []).forEach((n) => { if (!q["n_" + id + "_" + n]) semQuadro.push(id + "_" + n); });
      if (!(ATLAS.soldado[id] && ATLAS.soldado[id].boca)) semQuadro.push(id + ":pontos"); });
    // veículos em camadas (rodas em 4 fases, corpo e arma), torreta do chão (base + arma em 4 calores) e mina
    const semVeic = [];
    ["jipe", "tanque", "misseis", "blindado"].forEach((id) => { ["r0", "r1", "r2", "r3", "c", "a"].forEach((n) => { if (!q["nv_" + id + "_" + n]) semVeic.push(id + "_" + n); });
      const V = ATLAS.veiculo && ATLAS.veiculo[id]; if (!(V && V.boca && V.alt > 0 && V.larg > 0)) semVeic.push(id + ":pontos"); if (q["v_" + id + "_0"][0] === 0) semVeic.push(id + ":carta antiga"); });
    ["nd_torreta_b", "nd_torreta_a0", "nd_torreta_a3", "d_torreta_0", "d_minas"].forEach((n) => { if (!q[n] || q[n][0] === 0) semVeic.push(n); });
    if (!(CARTA.tanque.boca && CARTA.misseis.boca)) semVeic.push("boca nas cartas");
    // apoios e projéteis: todos já no desenho novo (fora da folha antiga)
    const semApoio = ["heli_0", "heli_1", "bombardeiro", "missil", "foguete", "obus", "bomba", "granada", "caixa", "caixa_p"].filter((n) => !q[n] || q[n][0] === 0);
    if (!(ATLAS.apoio && ATLAS.apoio.heli && ATLAS.apoio.heli.boca)) semApoio.push("heli:boca");
    // efeitos: cada série tem os quadros na folha dos efeitos; uma explosão vira o desenho novo (pequena, média ou grande conforme o raio)
    const fe = ATLAS.folhas.indexOf("img/atlas3.png"), semFx = [];
    [["exps_", 9], ["exp_", 10], ["expg_", 11], ["fum_", 6], ["fump_", 5], ["fume_", 6], ["gos_", 6], ["gosg_", 7], ["cha_", 6], ["chag_", 6], ["po_", 5], ["boca_", 3], ["bocag_", 4], ["imp_", 4], ["cura_", 1]].forEach((par) => {
      for (let i = 0; i < par[1]; i++) { const f = q[par[0] + i]; if (!f || f[0] !== fe) semFx.push(par[0] + i); } });
    if (!q.poca || q.poca[0] !== fe) semFx.push("poca");
    if (!(fe > 0 && Cena.IMG.folhas[fe] && Cena.IMG.folhas[fe].width > 0)) semFx.push("folha");
    // os 35 zumbis: todos na folha dos zumbis novos, com os quadros que a cena pede (4 passos para os grandes, 6 para os outros, 2 de golpe)
    const fz = ATLAS.folhas.indexOf("img/atlas2.png"), semZumbi = [];
    ZUMBIS.forEach((zd) => { const id = zd.id, n = zd.comp === "chefe" || zd.comp === "gigante" ? 4 : 6, nomes = ["b0", "b1", "c0", "c1", "c2", "c3", "c4"]; for (let i = 0; i < n; i++) nomes.push("a" + i);
      nomes.forEach((k) => { const f = q[id + "_" + k]; if (!f || f[0] !== fz) semZumbi.push(id + "_" + k); }); if (!(ATLAS.zumbi && ATLAS.zumbi[id])) semZumbi.push(id + ":olhos"); });
    return { carta: !!carta, topo0: topo0, topo1: B.esquadroes.filter((e) => e.lugar === "topo" && e.membros[0].vivo).length, sel: Jogo._estado.sel, tem: tem, estado: B.estado, faltam: quadros.join(","), coice: coice, pontos: !!(ATLAS.soldado && ATLAS.soldado.fuzileiros && ATLAS.soldado.fuzileiros.boca), semQuadro: semQuadro.join(","), semVeic: semVeic.join(","), semApoio: semApoio.join(","), semFx: semFx.join(","), nz: ZUMBIS.length, semZumbi: semZumbi.slice(0, 8).join(","), fz: fz >= 0 && !!Cena.IMG.folhas[fz] };
  });
  confere("fuzileiro novo: quadros de mira, boca, tiro, recarga, granada e corrida na folha; o tiro dá coice no boneco", d.faltam === "" && d.coice && d.pontos, JSON.stringify(d));
  confere("atiradores, lança-chamas, bazuca, médicos e granadeiros no estilo definitivo (quadros e pontos na folha)", d.semQuadro === "", d.semQuadro);
  confere("jipe, tanque, lança-mísseis, blindado, torreta do chão e mina no estilo definitivo (camadas e pontos na folha)", d.semVeic === "", d.semVeic);
  confere("helicóptero, bombardeiro, míssil, bombas, granada e caixa de suprimentos no estilo definitivo", d.semApoio === "", d.semApoio);
  // três explosões de raios diferentes: a cena tem de escolher o desenho pequeno, o médio e o grande
  d.exps = await pg.evaluate(async () => {
    const B = Batalha.B; if (!B) return "sem batalha"; const X = B.muros[0].x + 301.5;
    [52, 85, 125].forEach((r) => B.eventos.push({ t: "explosao", x: X, y: 0, raio: r }));
    await new Promise((r) => setTimeout(r, 200));
    return Cena.efeitos.filter((e) => e.k === "q" && e.x === X && e.pre.indexOf("exp") === 0).map((e) => e.pre).join(",");
  });
  // zumbi que morre: o corpo usa os quadros de queda (não some na hora nem gira o último passo)
  d.queda = await pg.evaluate(async () => {
    const B = Batalha.B; if (!B) return "sem batalha"; const X = B.muros[0].x + 233.5;
    B.eventos.push({ t: "morte", id: "z_civil", x: X, y: 0, p: 0, tam: 1, premio: 0 });
    await new Promise((r) => setTimeout(r, 200));
    const c = Cena.efeitos.filter((e) => e.k === "corpo" && e.x === X)[0];
    return c ? c.id + " " + (c.t > 0 && c.t < c.vida) + " " + !!ATLAS.q[c.id + "_c4"] : "sem corpo";
  });
  confere("zumbi morto cai de costas em quadros desenhados (c0..c4) e fica no chão um instante", d.queda === "z_civil true true", d.queda);
  confere("efeitos no estilo definitivo: explosão em 3 tamanhos, fumaça, gosma, chamas, poeira, clarão do cano e impacto na folha dos efeitos", d.semFx === "", d.semFx);
  confere("explosão pequena, média e grande saem conforme o raio", d.exps === "exps_,exp_,expg_", d.exps);
  confere("os 35 zumbis no estilo definitivo (andar, bater e cair: todos os quadros na folha dos zumbis, carregada)", d.nz === 35 && d.semZumbi === "" && d.fz, d.nz + " " + d.semZumbi + " " + d.fz);
  confere("folha nova carregada (metralhadora do muro e arame deitado)", d.tem, JSON.stringify(d));
  confere("toque na carta da metralhadora já monta no muro (sem escolher lugar)", !d.carta || (d.topo1 === d.topo0 + 1 && !d.sel), JSON.stringify(d));
  await pg.waitForTimeout(500);

  // =========================
  // O JOGADOR PESA NA BATALHA: Fogo total (enche com o morteiro) e barras de ouro das fábricas. Batalha nova, só o motor.
  // =========================
  const fa = await pg.evaluate(() => {
    Telas.ir("menu"); Telas.ir("jogo", { fase: 5 });
    const Bt = Batalha, B = Bt.B, dt = 1 / 30, o = {}; let evs = [];
    const mx = Bt.muroFrente().x, F = MUNDO.furia;
    B.esquadroes.length = 0; B.recursos = 99999;
    // um zumbi parado lá longe segura a fila da fase (campo vazio adianta a próxima onda); os do teste ficam onde o teste põe
    const longe = Bt.criarZumbi("z_civil", mx + 780, 0); let presos = [];
    const segura = () => { longe.x = mx + 780; longe.vida = longe.max = 1e9; presos.forEach((z) => { if (z.vivo) z.x = z.px; }); B.fila.forEach((f) => { if (f.t - B.tBatalha < 60) f.t += 600; }); };
    const passo = (seg) => { const fim = B.tBatalha + seg; while (B.tBatalha < fim - 1e-6 && B.estado === "batalha") { segura(); Bt.passo(dt); B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0; } };
    const n = (tipo, f) => evs.filter((e) => e.t === tipo && (!f || f(e))).length;
    const poe = (x, vida) => { const z = Bt.criarZumbi("z_civil", x, 0); z.px = x; if (vida) z.vida = z.max = vida; presos.push(z); return z; };
    // ---- morteiro enche muito; tropa enche pouco ----
    B.furia.v = 0; for (let k = 0; k < 3; k++) poe(mx + 200 + k * 8, 1);
    B.morteiro.cd = 0; o.atirou = Bt.atirarMorteiro(mx + 208); passo(2.5);
    o.ganhoMorteiro = +B.furia.v.toFixed(3);
    const fz = Bt.jogarCarta("fuzileiros"), v0 = B.furia.v; poe(mx + 110, 1); passo(4);
    o.ganhoTropa = +(B.furia.v - v0).toFixed(3);
    o.cedo = Bt.usarFuria();
    // ---- cheia: avisa, dispara, zera, recarrega o morteiro na hora ----
    // (um zumbi duro perto do muro ocupa a mira da tropa: os do morteiro ficam mais longe, para a tropa não roubar a morte)
    const duro = poe(mx + 150, 1e9);
    B.furia.v = 1 - F.morteiro / 2; poe(mx + 360, 1); B.morteiro.cd = 0; Bt.atirarMorteiro(mx + 360); passo(2.5);
    o.cheia = B.furia.v === 1 && n("furiaPronta") === 1 && Bt.furiaPronta();
    // cadência normal da tropa (antes do Fogo total)
    evs = []; passo(F.dura); const tirosNormal = n("tiro", (e) => e.uid === fz.uid);
    B.morteiro.cd = 9; o.usou = Bt.usarFuria();
    o.aoUsar = [B.furia.v, B.furia.t === F.dura, B.morteiro.cd === 0, B.furia.usos, B.eventos.filter((e) => e.t === "furia").length].join(" ");
    o.deNovo = Bt.usarFuria();
    // ---- enquanto dura: morteiro e tropa mais rápidos, e a barra não enche ----
    Bt.atirarMorteiro(mx + 360); const c0 = B.morteiro.cd, t0 = B.tBatalha; passo(0.2);
    o.ritmoMorteiro = +((c0 - B.morteiro.cd) / (B.tBatalha - t0)).toFixed(1);
    const mortos0 = B.mortos; poe(mx + 360, 1); passo(1.5); o.semGanho = B.furia.v === 0 && B.mortos === mortos0 + 1;
    evs = evs.filter((e) => e.t !== "tiro"); passo(F.dura - 1.7 - 0.05); const meio = B.furia.t > 0;
    passo(0.3);
    o.fim = meio && B.furia.t <= 0 && n("furiaFim") === 1;
    // tiros da tropa em tempo igual: conta de novo uma janela inteira com Fogo total
    B.furia.v = 1; Bt.usarFuria(); evs = []; passo(F.dura - 0.05); const tirosFuria = n("tiro", (e) => e.uid === fz.uid);
    o.tiros = tirosNormal + " -> " + tirosFuria; o.maisTiros = tirosFuria >= tirosNormal * 1.5;
    duro.vida = 1; passo(1.5);
    // ---- barra de ouro da fábrica: enche sozinha, espera o toque, paga na hora ----
    const f0 = B.fabricas[0], f1 = B.fabricas[1]; f0.carga = 0; evs = []; passo(MUNDO.coleta.tempo + 0.3);
    o.encheu = f0.carga === 1 && n("cargaPronta", (e) => e.i === 0) === 1;
    passo(2); o.espera = f0.carga === 1;
    const r0 = B.recursos; o.coletou = Bt.coletar(f0); o.pagou = +(B.recursos - r0).toFixed(2); o.zerou = f0.carga === 0 && B.eventos.filter((e) => e.t === "coleta" && e.valor === MUNDO.coleta.valor).length === 1;
    o.repete = Bt.coletar(f0); f1.carga = 1; o.fabricaFechada = f1.viva || Bt.coletar(f1); f1.carga = 0;
    f0.carga = 1; o.todas = Bt.coletarProntas();
    // ---- muros no estilo definitivo: 3 tipos x 3 estados, entulho e reforço, todos na folha nova ----
    const fn = ATLAS.folhas.indexOf("img/atlas1.png"), nomes = ["d_reforco"];
    for (let i = 1; i <= 3; i++) { nomes.push("entulho" + i); for (let k = 0; k < 3; k++) nomes.push("muro" + i + "_" + k); }
    o.semMuro = nomes.filter((nm) => { const q = ATLAS.q[nm]; return !q || q[0] !== fn || q[4] < 40; }).join(",");
    o.altos = [1, 2, 3].map((i) => ATLAS.q["muro" + i + "_0"][4]).join("/");
    return o;
  });
  confere("morteiro enche o Fogo total (3 mortes = " + (3 * MUNDO_FURIA.morteiro).toFixed(2) + "); a tropa enche pouco", fa.atirou && Math.abs(fa.ganhoMorteiro - 3 * MUNDO_FURIA.morteiro) < 0.002 && Math.abs(fa.ganhoTropa - MUNDO_FURIA.tropa) < 0.0005 && fa.cedo === false, JSON.stringify(fa));
  confere("Fogo total cheio avisa, dispara uma vez, zera a barra e recarrega o morteiro na hora", fa.cheia && fa.usou && fa.aoUsar === "0 true true 1 1" && fa.deNovo === false, fa.aoUsar + " " + JSON.stringify([fa.cheia, fa.usou, fa.deNovo]));
  confere("durante o Fogo total: morteiro recarrega " + MUNDO_FURIA.morteiroRitmo + "x, a tropa atira mais, a barra não enche, e acaba no tempo", fa.ritmoMorteiro === MUNDO_FURIA.morteiroRitmo && fa.maisTiros && fa.semGanho && fa.fim, fa.ritmoMorteiro + " tiros " + fa.tiros + " " + JSON.stringify([fa.semGanho, fa.fim]));
  confere("fábrica junta uma barra de ouro, espera o jogador e paga na hora da coleta (uma vez só; vaga sem fábrica não paga)", fa.encheu && fa.espera && fa.coletou && fa.pagou >= MUNDO_COLETA.valor && fa.pagou < MUNDO_COLETA.valor + 1 && fa.zerou && fa.repete === false && fa.fabricaFechada === false && fa.todas === 1, JSON.stringify(fa));
  confere("muros no estilo definitivo: 3 muros x 3 estados, entulho e reforço na folha nova", fa.semMuro === "" , fa.semMuro + " alturas " + fa.altos);

  // =========================
  // RTS DE LADO: a horda sai dos ninhos; o jogador manda a tropa para o campo, toma postos e derruba os ninhos. Batalha nova, só o motor.
  // =========================
  const rts = await pg.evaluate(() => {
    Telas.ir("menu"); Telas.ir("jogo", { fase: 5 });
    const Bt = Batalha, B = Bt.B, dt = 1 / 30, o = {}, C = MUNDO.campo; let evs = [], preso = null;
    const mx = Bt.muroFrente().x, n0 = B.ninhos[0], n1 = B.ninhos[1], p0 = B.postos[0];
    B.esquadroes.length = 0; B.recursos = 99999;
    const passo = (seg) => { const fim = B.tBatalha + seg; while (B.tBatalha < fim - 1e-6 && B.estado === "batalha") { B.fila.forEach((f) => { if (f.t - B.tBatalha < 60) f.t += 600; }); if (preso && preso.vivo) preso.x = preso.px; Bt.passo(dt); B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0; } };
    const n = (tipo, f) => evs.filter((e) => e.t === tipo && (!f || f(e))).length;
    const nasce = () => { B.zumbis.length = 0; B.fila[0].t = B.tBatalha; Bt.passo(dt); B.eventos.length = 0; const z = B.zumbis[B.zumbis.length - 1]; const x = z ? z.x : -1; B.zumbis.length = 0; return x; };
    // ---- o campo: N ninhos e um posto antes de cada um; a horda sai da boca do ninho da frente ----
    o.campo = B.ninhos.length + "/" + B.postos.length + "/" + C.porFase[4];
    o.pos = B.ninhos.every((nn, i) => nn.x === mx + C.ninhos[i] && B.postos[i].x === mx + C.postos[i] && B.postos[i].x < nn.x);
    o.vidas = B.ninhos.map((nn) => nn.max).join("/"); o.vidaCerta = n0.max === Math.round(C.vidaNinho * C.vidaFase[4]) && n1.max === Math.round(C.vidaNinho * C.vidaFase[4] * (1 + C.cresce));   // vida do ninho = base x o fator da fase (x 1+cresce a cada ninho)
    const x0 = nasce(); o.saida = x0 >= n0.x - 80 && x0 <= n0.x - 18;   // (nasce entre -70 e -20 e já dá o primeiro passo)
    // ---- ordem: um esquadrão vai para o ponto do campo que o jogador escolheu e fica; metralhadora do muro não sai; ninguém passa do ninho ----
    const at = Bt.jogarCarta("atiradores"), tq = Bt.jogarCarta("tanque"), mg = Bt.jogarCarta("metralhadora");
    const vidao = (e) => e.membros.forEach((m) => { m.vida = m.max = 1e6; });   // (o teste não é sobre quem morre: ninguém cai com o cuspe do ninho)
    vidao(at); vidao(tq); passo(0.1);
    o.movel = [Bt.movel(at), Bt.movel(tq), Bt.movel(mg)].join(" ");
    o.ordenou = Bt.ordenar(at, mx + 240, 1); o.topoNao = Bt.ordenar(mg, mx + 240);
    o.ordem = [at.ordem, at.alvoX - mx, at.faixa, B.ordens, B.eventos.filter((e) => e.t === "ordem").length].join(" ");
    passo(3); o.chegou = Math.abs(at.x - (mx + 240)) < 2 && !at.andando;
    Bt.ordenar(at, 99999); o.limite = at.alvoX === Bt.limiteAvanco() && at.alvoX === n0.x - 50 - C.folga;
    // ---- posto avançado: tropa em cima toma; rende minério e estende o morteiro; o morteiro passa a alcançar o ninho ----
    const alcMuro = Bt.alcanceMorteiro() - 0; Bt.ordenar(at, p0.x); evs = [];
    o.alcTropa = Bt.alcanceMorteiro() === at.x + MUNDO.vista && alcMuro >= at.x + MUNDO.vista - 1;
    passo(0.5 + C.posto.tempo * 0.5); o.tomando = !p0.dono && p0.t > 0;
    passo(C.posto.tempo * 0.5 + 0.4); o.tomou = p0.dono && n("postoTomado") === 1;
    const vidaN = n0.vida; B.morteiro.cd = 0; o.atirou = Bt.atirarMorteiro(n0.x - 30); o.caiOnde = B.voos.filter((v) => v.tipo === "morteiro").map((v) => v.para.x - (n0.x - 30))[0]; passo(1.6);
    o.morteiroNoNinho = n0.vida < vidaN - 20 && n("ninhoCaiu") === 0;
    // ---- ATACAR: todo mundo que anda vai para o ninho; a infantaria fica atrás do blindado; tropa nova já sai atacando ----
    Bt.mudarPostura("defender"); passo(6);   // todo mundo em casa antes de sair
    evs = []; o.atacar = Bt.mudarPostura("atacar");
    const fz = Bt.jogarCarta("fuzileiros"); vidao(fz); o.novo = fz.ordem;
    const v1 = n0.vida; passo(13);
    o.postura = B.postura + " " + [at.ordem, tq.ordem, mg.ordem || "-"].join(" ") + " " + n("postura", (e) => e.p === "atacar");
    o.formacao = at.x <= tq.x - 30 && fz.x <= tq.x - 30 && tq.x <= Bt.limiteAvanco() + 1 && tq.x > mx + 150;
    o.naMira = n0.x - 50 - tq.x <= MUNDO.vista && n0.vida < v1 - 100; o.ondeTq = Math.round(tq.x - mx) + " " + Math.round(at.x - mx) + " " + Math.round(fz.x - mx) + " ninho " + Math.round(v1 - n0.vida);
    // ---- o ninho se defende: cospe em quem chega e solta um enxame a cada terço de vida perdido ----
    o.cuspiu = n("cospe") >= 2;
    evs = []; B.zumbis.length = 0; const tot0 = B.total; n0.vida = n0.max * 0.6; passo(0.1); const e1 = n("enxame"), z1 = B.zumbis.length; n0.vida = n0.max * 0.3; passo(0.1);
    const ninhada = evs.filter((e) => e.t === "enxame"), idN = ninhadaDaFase(B.fase);
    o.enxame = e1 + " " + z1 + " " + n("enxame") + " " + B.zumbis.length + " " + (B.total - tot0);
    o.ninhadaOk = e1 === 1 && z1 >= 2 && ninhada.length === 2 && ninhada.every((e) => e.id === idN && e.n >= 2) && B.total - tot0 === ninhada[0].n + ninhada[1].n;
    B.zumbis.length = 0;
    // ---- RECUAR: cada um volta para uma vaga própria atrás do muro; zumbi sozinho no posto retoma ele ----
    evs = []; o.recuar = Bt.mudarPostura("defender");
    const vagas = [at, tq, fz].map((e) => e.alvoX + ":" + e.faixa + ":" + e.ordem); o.vagasTxt = vagas.join(" "); o.vagas = new Set(vagas).size === 3 && [at, tq, fz].every((e) => e.ordem === "casa" && e.alvoX < mx);
    passo(9); o.emCasa = [at, tq, fz].every((e) => Math.abs(e.x - e.alvoX) < 2);
    o.postoFica = p0.dono; preso = Bt.criarZumbi("z_civil", p0.x, 0); preso.px = p0.x; preso.vida = preso.max = 1e9; passo(0.3);
    o.perdeu = !p0.dono && n("postoPerdido") === 1; preso.vivo = false; B.zumbis.length = 0; preso = null;
    // ---- ninho derrubado: cancela a parte dele da horda, paga, enche o Fogo total, e a horda passa a sair do próximo ----
    n0.vida = n0.max; Bt.mudarPostura("atacar"); passo(11); evs = []; B.zumbis.length = 0;   // (vida cheia: o ninho só cai quando o teste mandar)
    const fila0 = B.fila.length, tot1 = B.total, rec0 = B.recursos; B.furia.v = 0;
    n0.marcos = 0; n0.vida = 5; B.morteiro.cd = 0; Bt.atirarMorteiro(n0.x - 30); passo(1.6);   // marcos = 0: a ninhada já saiu (o teste olha só o cancelamento)
    const ev = evs.filter((e) => e.t === "ninhoCaiu")[0] || {};
    o.caiu = !n0.vivo && B.ninhosMortos === 1 && ev.restam === 1 && ev.premio === C.premio;
    o.cancelou = ev.cancelou + " de " + fila0 + " -> " + B.fila.length + " total " + (tot1 - B.total); o.cancelouCerto = ev.cancelou === Math.floor(fila0 / 2) && B.fila.length === fila0 - ev.cancelou && tot1 - B.total === ev.cancelou;
    o.pagou = B.recursos - rec0 >= C.premio && B.recursos - rec0 < C.premio + 80; o.furia = +B.furia.v.toFixed(2);
    o.proximo = Bt.ninhoFrente() === n1 && Bt.limiteAvanco() === n1.x - 50 - C.folga; const x1 = nasce(); o.saida2 = x1 >= n1.x - 80 && x1 <= n1.x - 18;
    // ---- último ninho: não sobra horda (fase sem chefe) e a batalha está ganha ----
    passo(12); B.zumbis.length = 0; evs = []; n1.vida = 5; B.morteiro.cd = 0; o.alcanca2 = Bt.atirarMorteiro(n1.x - 30) && B.voos.some((v) => v.tipo === "morteiro" && Math.abs(v.para.x - (n1.x - 30)) < 2);
    passo(1.6); B.zumbis.length = 0; const ev2 = evs.filter((e) => e.t === "ninhoCaiu")[0] || {};
    o.fim = !n1.vivo && ev2.restam === 0 && B.fila.length === 0; Bt.passo(dt); o.estado = B.estado + " " + Bt.estrelas();
    // ---- desenhos na folha nova ----
    const fn = ATLAS.folhas.indexOf("img/atlas1.png");
    o.semDesenho = ["ninho_0", "ninho_1", "ninho_2", "ninho_m", "posto_0", "posto_1"].filter((nm) => { const q = ATLAS.q[nm]; return !q || q[0] !== fn || q[3] < 40; }).join(",");
    return o;
  });
  const CAMPO = await pg.evaluate(() => MUNDO.campo);
  confere("RTS: o campo tem os ninhos da fase com um posto antes de cada um, e a horda sai da boca do ninho da frente", rts.campo === "2/2/2" && rts.pos && rts.vidaCerta && rts.saida, JSON.stringify([rts.campo, rts.pos, rts.vidas, rts.saida]));
  confere("RTS: ordem manda o esquadrão para o ponto do campo (metralhadora do muro não sai; ninguém passa do ninho)", rts.movel === "true true false" && rts.ordenou && rts.topoNao === false && rts.ordem === "ponto 240 1 1 1" && rts.chegou && rts.limite, JSON.stringify([rts.movel, rts.ordenou, rts.topoNao, rts.ordem, rts.chegou, rts.limite]));
  confere("RTS: posto avançado é tomado com tropa em cima (" + CAMPO.posto.tempo + " s) e o morteiro passa a alcançar o ninho", rts.alcTropa && rts.tomando && rts.tomou && rts.atirou && rts.caiOnde === 0 && rts.morteiroNoNinho, JSON.stringify([rts.alcTropa, rts.tomando, rts.tomou, rts.atirou, rts.caiOnde, rts.morteiroNoNinho]));
  confere("RTS: ATACAR leva a tropa até o ninho (infantaria atrás do blindado, tropa nova já sai atacando) e o ninho apanha", rts.atacar && rts.postura === "atacar atacar atacar - 1" && rts.novo === "atacar" && rts.formacao && rts.naMira, JSON.stringify([rts.postura, rts.novo, rts.formacao, rts.naMira, rts.ondeTq]));
  confere("RTS: o ninho se defende: cospe em quem chega e, a cada 1/" + CAMPO.enxame.partes + " da vida perdida, solta a ninhada da fase", rts.cuspiu && rts.ninhadaOk, rts.enxame + " cuspiu " + rts.cuspiu);
  confere("RTS: RECUAR traz cada esquadrão para uma vaga própria atrás do muro; zumbi sozinho retoma o posto", rts.recuar && rts.vagas && rts.emCasa && rts.postoFica && rts.perdeu, JSON.stringify([rts.recuar, rts.vagas, rts.vagasTxt, rts.emCasa, rts.postoFica, rts.perdeu]));
  confere("RTS: ninho derrubado cancela a parte dele da horda, paga " + CAMPO.premio + ", enche o Fogo total e a horda passa a sair do próximo", rts.caiu && rts.cancelouCerto && rts.pagou && rts.furia === CAMPO.furia && rts.proximo && rts.saida2, JSON.stringify([rts.caiu, rts.cancelou, rts.pagou, rts.furia, rts.proximo, rts.saida2]));
  confere("RTS: derrubar o último ninho acaba com a horda e vence a fase", rts.alcanca2 && rts.fim && rts.estado === "vitoria 3", JSON.stringify([rts.alcanca2, rts.fim, rts.estado]));
  confere("RTS: ninho (3 estados + murcho) e posto (abandonado e tomado) estão na folha nova", rts.semDesenho === "", rts.semDesenho);

  // =========================
  // HORDA SEM FIM, TRÉGUA E FORMAÇÕES. Enquanto houver ninho vivo a horda não acaba (só defender não vence); a onda seguinte espera o
  // campo ficar limpo (até um limite) e, limpo, dá uma trégua contada; a tropa marcha em fileiras que o jogador monta.
  // =========================
  const v12 = await pg.evaluate(() => {
    Telas.ir("menu"); Telas.ir("jogo", { fase: 5 });
    const Bt = Batalha, B = Bt.B, dt = 1 / 30, o = {}, C = MUNDO.campo, S = C.semFim, os = B.fase.ondas, mx = Bt.muroFrente().x; let evs = [], preso = null;
    B.esquadroes.length = 0; B.recursos = 99999; B.eventos.length = 0;
    // adianta o motor matando na hora quem nasce; com "preso", um zumbi fica parado lá longe (o campo não está limpo)
    const passo = (seg) => { const fim = B.tBatalha + seg; while (B.tBatalha < fim - 1e-6 && B.estado === "batalha") { B.zumbis.length = 0; if (preso) { preso.x = preso.px; B.zumbis.push(preso); } Bt.passo(dt); B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0; } };
    const n = (tipo, f) => evs.filter((e) => e.t === tipo && (!f || f(e))).length;
    const falta = () => (B.fila.length ? B.fila[0].t - B.tBatalha : -1), puxa = (seg) => { if (!B.fila.length) return; const d = falta() - seg; B.fila.forEach((f) => { f.t -= d; }); };
    const ateSair = () => { let g = 0; while (g++ < 6000 && B.estado === "batalha" && !(B.onda >= 0 && B.fila.length && B.fila[0].onda > B.onda)) passo(dt); return g < 6000; };   // até a onda da vez sair inteira
    const prende = () => { preso = Bt.criarZumbi("z_civil", mx + 420, 0); preso.px = mx + 420; preso.vida = preso.max = 1e9; }, solta = () => { if (preso) preso.vivo = false; preso = null; B.zumbis.length = 0; };
    // ---- com zumbi vivo no campo a onda seguinte não vem (fica segurada a 1,5 s) ----
    prende(); o.saiu0 = ateSair() && B.onda === 0; puxa(2); evs = []; passo(4);
    o.segura = B.onda === 0 && falta() >= 1.4 && B.proxima === 0 && !B.limpo && n("campoLimpo") === 0; o.seguraTxt = B.onda + " " + falta().toFixed(2) + " " + B.proxima;
    // ---- campo limpo: avisa e a próxima onda fica a "tregua" segundos (a contagem aparece na tela) ----
    solta(); passo(0.1);
    o.tregua = n("campoLimpo", (e) => e.seg === C.tregua) === 1 && B.limpo && Math.abs(B.proxima - C.tregua) < 0.3 && Math.abs(falta() - C.tregua) < 0.3; o.treguaTxt = n("campoLimpo") + " " + B.proxima.toFixed(2);
    passo(C.tregua + 0.6); o.voltou = B.onda === 1 && n("onda") === 1;
    // ---- não dá para segurar a horda para sempre deixando um zumbi vivo: depois de "aperto" segundos a onda vem assim mesmo ----
    prende(); o.saiu1 = ateSair() && B.onda === 1; B.aperto = C.aperto - 0.4; puxa(1.6); passo(2.5); o.aperto = B.onda === 2; solta();
    // ---- acabaram as ondas da fase e o ninho segue vivo: nasce outra onda (cópia das duas últimas, menor no começo e crescendo) ----
    const esperado = (c) => { const tpl = os[Math.max(0, os.length - 2 + (c % 2))], mult = (S.inicio || 1) * Math.pow(1 + S.cresce, c) * Math.max(0.4, 1 - S.alivio * B.ninhosMortos); let q = 0; tpl.grupos.forEach((g) => { if (!/^b_/.test(g[0])) q += Math.max(1, Math.round(g[1] * mult)); }); return q; };
    B.fila.length = 0; evs = []; passo(dt);
    o.tam1 = B.extra + " " + B.fila.length + "/" + esperado(0); o.semFim1 = B.extra === 1 && B.fila.length === esperado(0) && B.fila.every((f) => f.onda === os.length) && B.estado === "batalha";
    puxa(0.02); Bt.passo(dt); B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0; Bt.passo(dt); B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0;   // (sem matar: o primeiro da onda extra nasce)
    o.extraZ = B.zumbis.length >= 1 && B.zumbis.every((z) => z.extra === true) && n("onda", (e) => e.extra === true) === 1;
    B.zumbis.length = 0; B.fila.length = 0; passo(dt);
    o.tam2 = B.extra + " " + B.fila.length + "/" + esperado(1); o.semFim2 = B.extra === 2 && B.fila.length === esperado(1) && B.estado === "batalha";
    // ---- zumbi de onda extra paga só uma parte do minério ----
    B.fila.forEach((f) => { f.t += 600; }); B.zumbis.length = 0; evs = [];
    const z1 = Bt.criarZumbi("z_civil", mx + 100, 0), z2 = Bt.criarZumbi("z_civil", mx + 100, 0); z2.extra = true; z1.vida = z2.vida = 1;
    B.morteiro.cd = 0; o.atirou = Bt.atirarMorteiro(mx + 100);
    for (let k = 0; k < 70 && B.estado === "batalha"; k++) { if (z1.vivo) z1.x = mx + 100; if (z2.vivo) z2.x = mx + 100; Bt.passo(dt); B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0; }
    const ps = evs.filter((e) => e.t === "morte").map((e) => e.premio).sort((a, b) => a - b);
    o.premio = ps.join("/"); o.premioCerto = ps.length === 2 && ps[1] > 0 && Math.abs(ps[0] - ps[1] * S.premio) <= 1;
    o.estado = B.estado;

    // ---- FORMAÇÕES: batalha nova; a formação salva vale desde o começo; cada carta tem [fileira, faixa] ----
    Telas.ir("menu"); Telas.ir("jogo", { fase: 5 });
    const B2 = Bt.B, F = MUNDO.forma, n0 = B2.ninhos[0]; evs = [];
    o.inicio = B2.formaN === Progresso.d.forma + 1 && B2.forma === Progresso.formaAtiva();
    B2.esquadroes.length = 0; B2.recursos = 99999; B2.eventos.length = 0;
    const passo2 = (seg) => { const fim = B2.tBatalha + seg; while (B2.tBatalha < fim - 1e-6 && B2.estado === "batalha") { B2.fila.forEach((f) => { if (f.t - B2.tBatalha < 60) f.t += 600; }); B2.zumbis.length = 0; Bt.passo(dt); B2.eventos.length = 0; } };
    const vidao = (e) => e.membros.forEach((m) => { m.vida = m.max = 1e6; });
    o.def = Bt.definirFormacao({ tanque: [0, 0], fuzileiros: [1, 0], atiradores: [2, 1], medicos: [3, 0] }, 2) === true && B2.formaN === 2 && B2.eventos.filter((e) => e.t === "formacao" && e.n === 2).length === 1;
    const tq = Bt.jogarCarta("tanque"), fz = Bt.jogarCarta("fuzileiros"), at = Bt.jogarCarta("atiradores"), md = Bt.jogarCarta("medicos"), bz = Bt.jogarCarta("bazuca"), mg = Bt.jogarCarta("metralhadora");
    [tq, fz, at, md, bz].forEach(vidao);
    o.fileiras = [tq, fz, at, md, bz].map((e) => Bt.fileiraDe(e)).join("");   // bazuca não está no mapa: vai na fileira de fábrica (infantaria de tiro = 1)
    passo2(0.2); Bt.mudarPostura("atacar"); o.faixas = [tq.faixa, fz.faixa, at.faixa, md.faixa].join("");
    passo2(18);
    const X = (e) => Math.round(e.x - mx); o.onde = [X(tq), X(fz), X(at), X(md)].join(" ");
    o.marcha = tq.x > mx + 150 && tq.x <= Bt.limiteAvanco() + 1 && tq.x - fz.x >= F.passo - 3 && fz.x - at.x >= F.passo - 3 && at.x - md.x >= F.passo - 3;   // cada fileira fica um "passo" atrás da que vai na frente; o médico por último
    o.olho = Math.abs(B2.olho - Math.max(tq.x, fz.x, at.x, md.x, bz.x)) < 1 && mg.lugar === "topo";
    // ---- trocar de formação no meio da batalha: quem passou para a frente avança, quem ficou para trás espera; a faixa muda na hora ----
    o.troca = Bt.definirFormacao({ tanque: [2, 0], fuzileiros: [0, 0], atiradores: [1, 0], medicos: [3, 0] }, 3) === true; o.faixa2 = at.faixa;
    const tq0 = tq.x; passo2(12); o.onde2 = [X(tq), X(fz), X(at), X(md)].join(" ");
    o.marcha2 = fz.x >= tq.x - 3 && fz.x - at.x >= F.passo - 3 && Math.abs(tq.x - tq0) < 2 && md.x <= at.x;
    o.semNinho = n0.vivo && B2.estado === "batalha";
    // ---- as 3 formações salvas: mexer, escolher e voltar à de fábrica ----
    const sv = Progresso.d, f0 = sv.forma, copia = JSON.stringify(sv.formas);
    o.salvas = sv.formas.length === 3 && sv.formas.every((f, i) => Object.keys(F.padroes[i]).every((id) => Array.isArray(f[id]) && f[id].length === 2));
    Progresso.escolherForma(1); o.escolhe = sv.forma === 1 && Progresso.escolherForma(7) === false && sv.forma === 1;
    o.move = Progresso.moverNaForma("atiradores", 0, 1) === true && Progresso.formaAtiva().atiradores.join() === "0,1" && Progresso.moverNaForma("atiradores", 9, 1) === false && Progresso.moverNaForma("nada", 0, 0) === false;
    Progresso.restaurarForma(); o.volta = JSON.stringify(Progresso.formaAtiva()) === JSON.stringify(F.padroes[1]);
    sv.formas = JSON.parse(copia); sv.forma = f0;   // (deixa o salvamento como estava)
    sv.formas[0].tanque = [9, 5]; delete sv.formas[2].medicos; Progresso.garantir(); o.conserta = sv.formas[0].tanque.join() === F.padroes[0].tanque.join() && sv.formas[2].medicos.join() === F.padroes[2].medicos.join();
    sv.formas = JSON.parse(copia); sv.forma = f0;
    return o;
  });
  const SF = CAMPO.semFim;
  confere("horda: com zumbi vivo no campo a onda seguinte não vem (fica segurada)", v12.saiu0 && v12.segura, JSON.stringify([v12.saiu0, v12.seguraTxt]));
  confere("horda: campo limpo avisa e dá uma trégua de " + CAMPO.tregua + " s até a próxima onda", v12.tregua && v12.voltou, JSON.stringify([v12.treguaTxt, v12.voltou]));
  confere("horda: depois de " + CAMPO.aperto + " s a onda vem mesmo com zumbi vivo (não dá para segurar a horda)", v12.saiu1 && v12.aperto, JSON.stringify([v12.saiu1, v12.aperto]));
  confere("horda sem fim: acabaram as ondas da fase e o ninho vive -> nasce outra onda (começa em " + SF.inicio * 100 + "% e cresce " + SF.cresce * 100 + "%); só defender não vence", v12.semFim1 && v12.extraZ && v12.semFim2 && v12.estado === "batalha", JSON.stringify([v12.tam1, v12.extraZ, v12.tam2, v12.estado]));
  confere("horda sem fim: zumbi de onda extra paga " + SF.premio * 100 + "% do minério", v12.atirou && v12.premioCerto, v12.premio);
  confere("formação: a salva vale desde o começo da batalha e cada carta marcha na sua fileira e faixa (médico por último)", v12.inicio && v12.def && v12.fileiras === "01231" && v12.faixas === "0010" && v12.marcha && v12.olho, JSON.stringify([v12.inicio, v12.def, v12.fileiras, v12.faixas, v12.onde, v12.olho]));
  confere("formação: trocar no meio da batalha reorganiza a tropa (quem foi para a frente avança, quem ficou para trás espera)", v12.troca && v12.faixa2 === 0 && v12.marcha2 && v12.semNinho, JSON.stringify([v12.troca, v12.faixa2, v12.onde2, v12.semNinho]));
  confere("formação: 3 formações salvas (mexer, escolher, voltar à de fábrica, consertar salvamento estragado)", v12.salvas && v12.escolhe && v12.move && v12.volta && v12.conserta, JSON.stringify([v12.salvas, v12.escolhe, v12.move, v12.volta, v12.conserta]));

  // ===== v13: defesa das fábricas (sentinela automática e carga do túnel) e zumbi que cai atrás da linha =====
  const v13 = await pg.evaluate(() => {
    Telas.ir("menu"); Telas.ir("jogo", { fase: 3 });
    const Bt = Batalha, B = Bt.B, dt = 1 / 30, o = {}, G = MUNDO.guarda, GA = MUNDO.galeria, k = 0.55 + 0.45 * B.fase.forca, meus = []; let evs = [];
    B.esquadroes.length = 0; B.zumbis.length = 0; B.recursos = 5000; B.eventos.length = 0;
    // adianta o motor só com os zumbis criados aqui (a horda da fase é apagada a cada passo)
    const passo = (seg) => { const fim = B.tBatalha + seg; while (B.tBatalha < fim - 1e-6 && B.estado === "batalha") { B.zumbis = B.zumbis.filter((z) => meus.indexOf(z) >= 0 && z.vivo); Bt.passo(dt); B.eventos.forEach((e) => evs.push(e)); B.eventos.length = 0; } };
    const n = (tipo, f) => evs.filter((e) => e.t === tipo && (!f || f(e))).length;
    const cria = (id, x, forte) => { const z = Bt.criarZumbi(id, x, 0); if (forte) z.vida = z.max = 1e6; meus.push(z); return z; };
    const limpa = () => { meus.forEach((z) => { z.vivo = false; }); meus.length = 0; B.zumbis.length = 0; evs = []; };
    const f0 = B.fabricas[0], porta = f0.x + G.dx;
    // ---- sem defesa o cavador chega e bate na fábrica ----
    let z = cria("z_toupeira", f0.x + 120, true); passo(6);
    o.semDefesa = z.sub && z.batendo && f0.vida < f0.max; o.semDefesaTxt = [z.sub, z.batendo, Math.round(f0.vida)].join(" "); limpa(); f0.vida = f0.max;
    // ---- sentinela: preço, lugar (na boca do túnel), compra e limite ----
    o.porta = Bt.portaGaleria() === porta; o.custo0 = Bt.custoGuarda() === G.custo[0];
    B.recursos = G.custo[0] - 1; o.semDinheiro = Bt.comprarGuarda() === false && B.guardas.length === 0;
    B.recursos = 5000; o.comprou = Bt.comprarGuarda() === true && B.guardas.length === 1 && B.recursos === 5000 - G.custo[0] && Bt.guardaX(B.guardas[0]) === porta && B.eventos.some((e) => e.t === "guarda");
    B.eventos.length = 0;
    // ---- ela atira sozinha em quem vem cavando (e só neles), com o dano certo, dentro do alcance ----
    z = cria("z_toupeira", porta + 200, true); const civil = cria("z_civil", porta + 200, true); passo(0.6);
    const tiros = n("tiroGuarda"); o.atira = tiros >= 1 && Math.abs((1e6 - z.vida) - tiros * G.dano * k) < 0.01 && civil.vida === 1e6; o.atiraTxt = tiros + " " + (1e6 - z.vida).toFixed(1) + " " + (tiros * G.dano * k).toFixed(1);
    limpa(); z = cria("z_toupeira", porta + G.alcance + 80, true); z.d = Object.assign({}, z.d, { vel: 0 }); passo(1.5); o.longe = n("tiroGuarda") === 0; limpa();
    // ---- com a sentinela, um cavador comum morre antes de encostar na fábrica ----
    z = cria("z_toupeira", porta + G.alcance - 10, false); passo(14); o.protege = !z.vivo && f0.vida === f0.max; o.protegeTxt = [z.vivo, Math.round(z.x - f0.x), Math.round(f0.vida)].join(" "); limpa();
    // ---- até 3 sentinelas, cada uma mais cara e mais adiante; depois o botão some (custo nulo) ----
    o.custos = [Bt.custoGuarda()]; Bt.comprarGuarda(); o.custos.push(Bt.custoGuarda()); Bt.comprarGuarda(); o.custos.push(Bt.custoGuarda());
    o.tres = B.guardas.length === 3 && o.custos.join() === [G.custo[1], G.custo[2], null].join() && Bt.comprarGuarda() === false && Bt.guardaX(B.guardas[2]) === porta + 2 * G.passo;
    // ---- a fábrica da frente caiu: as sentinelas recuam para a boca da fábrica seguinte ----
    Bt.construirFabrica(); const f1 = B.fabricas[1]; f0.viva = false; o.recua = f1.viva && Bt.portaGaleria() === f1.x + G.dx && Bt.guardaX(B.guardas[0]) === f1.x + G.dx; f0.viva = true; B.eventos.length = 0;
    // ---- carga do túnel: explode no ponto tocado, só pega quem está cavando, tem recarga e nunca cai em cima da fábrica ----
    B.guardas.length = 0; limpa();
    z = cria("z_toupeira", porta + 150, true); z.d = Object.assign({}, z.d, { vel: 0 }); const civ2 = cria("z_civil", porta + 150, true), ninho = B.ninhos[0], vn = ninho.vida;
    o.pronta = Bt.galeriaPronta(); o.detonou = Bt.detonar(porta + 150) === true; evs = B.eventos.slice(); B.eventos.length = 0;
    o.dano = Math.abs((1e6 - z.vida) - GA.dano * k) < 0.01 && civ2.vida === 1e6 && ninho.vida === vn && n("explosao", (e) => e.y > 100 && e.x === porta + 150) === 1; o.danoTxt = (1e6 - z.vida).toFixed(1) + " / " + (GA.dano * k).toFixed(1);
    o.recarga = Bt.detonar(porta + 150) === false && !Bt.galeriaPronta(); passo(GA.recarga + 0.1); o.voltou = Bt.galeriaPronta();
    evs = []; Bt.detonar(f0.x - 200); evs = B.eventos.slice(); B.eventos.length = 0; o.naPorta = n("explosao", (e) => e.x === f0.x + 25) === 1;
    // ---- sem dizer onde (tecla, controle): vai no cavador mais perto das fábricas; sem cavador não gasta a carga ----
    passo(GA.recarga + 0.1); evs = []; o.auto = Bt.detonar() === true && B.eventos.some((e) => e.t === "explosao" && Math.abs(e.x - z.x) < 1); B.eventos.length = 0;
    limpa(); passo(GA.recarga + 0.1); o.semAlvo = Bt.detonar() === false && Bt.galeriaPronta();
    // ---- abate com a carga conta como do jogador: enche o Fogo total como o morteiro ----
    z = cria("z_toupeira", porta + 150, false); z.vida = 1; const fu = B.furia.v; Bt.detonar(z.x); o.furia = !z.vivo && Math.abs(B.furia.v - fu - MUNDO.furia.morteiro) < 1e-6; limpa();
    // ---- ATRÁS DA LINHA: zumbi que cai atrás do muro sem ninguém para morder bate no muro pelas costas (nunca some correndo para a base) ----
    const mf = Bt.muroFrente(); mf.vida = mf.max;
    z = cria("z_corredor", mf.x - 180, true); passo(7);
    o.costas = z.costas === true && z.batendo && mf.vida < mf.max && Math.abs(z.x - (mf.x - 24)) <= 12; o.costasTxt = [z.costas, z.batendo, Math.round(z.x - mf.x), Math.round(mf.max - mf.vida)].join(" "); limpa();
    // (arremessado pelo colosso por cima do muro: cai, vira "costas" e faz o mesmo)
    z = Bt.criarZumbi("z_corredor", 0, 0, { x: mf.x - 60, y: -90, vx: -70, vy: 0, girov: -8 }); z.vida = z.max = 1e6; meus.push(z); const v0 = mf.vida; passo(8);
    o.jogado = !z.voando && z.costas === true && mf.vida < v0 && z.x > mf.x - 60; o.jogadoTxt = [z.voando, z.costas, Math.round(z.x - mf.x)].join(" "); limpa();
    // (com soldado atrás do muro ele vai atrás do soldado, e o soldado atira nele)
    mf.vida = mf.max; B.recursos = 5000; const esq = Bt.jogarCarta("fuzileiros"); z = cria("z_corredor", mf.x - 30, false); z.vida = z.max = 400; const v1 = mf.vida; passo(5);
    o.caca = typeof esq === "object" && (z.vida < 400 || !z.vivo) && mf.vida === v1; o.cacaTxt = [typeof esq, Math.round(z.vida), z.vivo, Math.round(esq.x - z.x)].join(" "); limpa();
    o.k = k;
    return o;
  });
  const GD = await pg.evaluate(() => [MUNDO.guarda, MUNDO.galeria]);
  confere("fábricas: sem defesa o cavador chega e bate na fábrica", v13.semDefesa, v13.semDefesaTxt);
  confere("sentinela: custa " + GD[0].custo[0] + ", fica na boca do túnel (à frente da fábrica mais avançada) e não sai sem minério", v13.porta && v13.custo0 && v13.semDinheiro && v13.comprou, JSON.stringify([v13.porta, v13.custo0, v13.semDinheiro, v13.comprou]));
  confere("sentinela: atira sozinha só em quem está cavando, com o dano da fase, e não alcança além de " + GD[0].alcance, v13.atira && v13.longe, JSON.stringify([v13.atiraTxt, v13.longe]));
  confere("sentinela: um cavador comum morre antes de encostar na fábrica", v13.protege, v13.protegeTxt);
  confere("sentinela: até 3 (" + GD[0].custo.join(", ") + "), cada uma mais adiante; fábrica da frente caiu, elas recuam para a seguinte", v13.tres && v13.recua, JSON.stringify([v13.custos, v13.tres, v13.recua]));
  confere("carga do túnel: explode onde o jogador toca, só pega cavador (nem rua nem ninho), recarrega em " + GD[1].recarga + " s e nunca cai em cima da fábrica", v13.pronta && v13.detonou && v13.dano && v13.recarga && v13.voltou && v13.naPorta, JSON.stringify([v13.pronta, v13.detonou, v13.danoTxt, v13.dano, v13.recarga, v13.voltou, v13.naPorta]));
  confere("carga do túnel: sem lugar vai no cavador mais perto; sem cavador não gasta; o abate enche o Fogo total", v13.auto && v13.semAlvo && v13.furia, JSON.stringify([v13.auto, v13.semAlvo, v13.furia]));
  confere("zumbi atrás da linha sem soldado por perto bate no muro pelas costas (não corre para sempre rumo à base)", v13.costas && v13.jogado, JSON.stringify([v13.costasTxt, v13.jogadoTxt]));
  confere("zumbi atrás da linha com soldado por perto vai atrás do soldado (e apanha dele)", v13.caca, v13.cacaTxt);
  // no Humanos x Zumbis a defesa do túnel não existe: a toupeira é a arma da horda contra as fábricas
  const v13vs = await pg.evaluate(() => {
    Telas.ir("menu"); Telas.ir("jogo", { versus: { lado: "humanos", nivel: 1 } });
    const Bt = Batalha, B = Bt.B, dt = 1 / 30, o = {}; if (B.estado === "preparando") Bt.comecar();
    B.recursos = 5000; B.zumbis.length = 0;
    const f0 = B.fabricas[0], z = Bt.criarZumbi("z_toupeira", f0.x + 110, 0), v0 = z.vida;
    o.versus = !!B.versus; o.porta = Bt.portaGaleria(); o.custo = Bt.custoGuarda(); o.comprou = Bt.comprarGuarda(); o.pronta = Bt.galeriaPronta();
    o.detonou = Bt.detonar(z.x); o.auto = Bt.detonar(); o.vida = z.vida === v0; o.guardas = B.guardas.length; o.gastou = 5000 - B.recursos;
    const r = document.getElementById("cv").getBoundingClientRect(); o.toque = Cena.galeriaEm(r.left + r.width * 0.3, r.top + r.height * 0.9);
    for (let i = 0; i < 30 * 8 && f0.vida === f0.max; i++) Bt.passo(dt);
    o.bateu = f0.vida < f0.max; o.botao = getComputedStyle(document.getElementById("btnGuarda")).display;
    Telas.ir("menu");
    return o;
  });
  confere("Humanos x Zumbis: sem sentinela e sem carga do túnel (a toupeira chega na fábrica); o botão da sentinela não aparece",
    v13vs.versus && v13vs.porta === null && v13vs.custo === null && !v13vs.comprou && !v13vs.pronta && !v13vs.detonou && !v13vs.auto && v13vs.vida && v13vs.guardas === 0 && v13vs.gastou === 0 && !v13vs.toque && v13vs.bateu && v13vs.botao === "none", JSON.stringify(v13vs));
  // ---- v14: FORTE CONTRA, ninho protegido, ninhada da fase e praga transbordando no versus ----
  const v14 = await pg.evaluate(() => {
    Telas.ir("menu"); Progresso.d.vitorias = Math.max(Progresso.d.vitorias, 5); Progresso.d.fase = Math.max(Progresso.d.fase, 6); Telas.ir("jogo", { fase: 6 });
    const Bt = Batalha, B = Bt.B, o = {}; if (B.estado === "preparando") Bt.comecar();
    B.zumbis.length = 0; B.fila.forEach((f) => { f.t += 999; });
    const blind = ZUMBIS.filter((z) => z.ameaca === "blindado")[0].id, enx = ZUMBIS.filter((z) => z.ameaca === "enxame")[0].id, x = Bt.muroFrente().x + 400;
    const a = Bt.criarZumbi(blind, x, 0), b = Bt.criarZumbi(enx, x, 0); a.vida = a.max = b.vida = b.max = 10000;
    Bt.dano(a, 100, true, CARTA.bazuca.forte); Bt.dano(b, 100, true, CARTA.bazuca.forte);
    o.forte = Math.round(10000 - a.vida); o.fraco = Math.round(10000 - b.vida); o.esperaForte = Math.round(100 * MUNDO.contra.forte); o.esperaFraco = Math.round(100 * MUNDO.contra.fraco);
    const n = B.ninhos[0]; for (let i = 0; i < 3; i++) Bt.passo(1 / 30); o.coberto = n.coberto === true; const v0 = n.vida; Bt.dano(n, 100, true); o.casca = Math.round(v0 - n.vida);
    B.zumbis.length = 0; Bt.passo(1 / 30); o.aberto = n.coberto === false; const v1 = n.vida; Bt.dano(n, 100, true); o.cheio = Math.round(v1 - n.vida);
    o.ninhada = ninhadaDaFase(FASES[5]); o.ninhadaAmeaca = ZUMBI[o.ninhada].ameaca; o.am1 = FASES[5].ameacas[0];
    Telas.ir("menu"); Telas.ir("jogo", { versus: { lado: "humanos", nivel: 1 } });
    const V = Bt.B.versus; if (Bt.B.estado === "preparando") Bt.comecar(); V.praga = VERSUS.auto.teto + 2000; const e0 = V.enviados;
    for (let i = 0; i < 30 * 4; i++) Bt.passo(1 / 30);
    o.autos = V.autos; o.enviou = V.enviados > e0; o.gastou = V.praga < VERSUS.auto.teto + 2000;
    Telas.ir("menu"); return o; });
  confere("forte contra: carta forte causa " + v14.esperaForte + "% no zumbi da ameaça dela e " + v14.esperaFraco + "% nos outros", v14.forte === v14.esperaForte && v14.fraco === v14.esperaFraco, JSON.stringify(v14));
  confere("ninho protegido: com zumbi em campo leva só a casca do dano; com o campo limpo abre e leva tudo; a ninhada é da 1ª ameaça da fase",
    v14.coberto && v14.casca < v14.cheio && v14.aberto && v14.cheio === 100 && v14.ninhadaAmeaca === v14.am1, JSON.stringify(v14));
  confere("Humanos x Zumbis: praga acima do teto sai sozinha em zumbis", v14.autos >= 1 && v14.enviou && v14.gastou, JSON.stringify([v14.autos, v14.enviou, v14.gastou]));
};
