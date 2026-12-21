"use strict";
// =========================
// TESTES DA v15 (chamados por base.js em cada aparelho, numa página nova com os reforços ligados): reforços de campo, regras da Zona
// Vermelha, Sobrevivência, modos, missões, melhorar carta, barra do chefe, mão do tutorial e o menu com a batalha de fundo.
// =========================
module.exports = async function v15(abrir, opt, tipo, confere) {
  const pg = await abrir(opt, { reforcos: true }), espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const toca = async (sel) => { const r = await (await pg.$(sel)).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (tipo === "toque") await pg.touchscreen.tap(x, y); else await pg.mouse.click(x, y); await espera(120); };
  const vira = (tela, ms) => pg.waitForFunction((n) => Telas.atual === n, tela, { timeout: ms || 6000 }).then(() => true, () => false);
  const fora = (sel) => pg.ev((s) => [...document.querySelectorAll(s)].filter((e) => { if (!e.offsetParent) return false; const r = e.getBoundingClientRect(); return r.width < 1 || r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).map((e) => (e.id || e.className) + ":" + e.textContent.trim().slice(0, 16)), sel);
  const fim = async () => (await pg.log()).slice(-4).join(",");
  // ---- menu vivo: a batalha de fundo anda, em silêncio, sem gameplay e sem mexer no progresso ----
  const m0 = await pg.ev(() => { window.__sons = 0; const f = Som.tocar; return { t: Batalha.B.tBatalha, s: JSON.stringify([Save.dados.fase, Save.dados.moedas, Save.dados.vitorias, Save.dados.missoes]) }; });
  await espera(900);
  const m1 = await pg.ev(() => ({ t: Batalha.B.tBatalha, z: Batalha.B.zumbis.filter((z) => z.vivo).length, quieta: Cena.quieta, s: JSON.stringify([Save.dados.fase, Save.dados.moedas, Save.dados.vitorias, Save.dados.missoes]), estado: Batalha.B.estado, jog: Poki.jogandoAgora }));
  confere("v15 menu vivo: a batalha de fundo anda com zumbis em campo, quieta, sem gameplayStart e sem mexer no progresso", m1.t > m0.t && m1.z >= 2 && m1.quieta && m1.s === m0.s && m1.estado === "batalha" && !m1.jog && !(await pg.log()).includes("gameplayStart"), JSON.stringify([m0, m1]));
  confere("v15 menu: os 5 botões da barra cabem na tela", (await fora("#menuDoca .btn")).length === 0 && (await pg.ev(() => document.querySelectorAll("#menuDoca .btn").length)) === 5, JSON.stringify(await fora("#menuDoca .btn")));
  // ---- mão do tutorial: 1ª batalha aponta para o zumbi ----
  await toca('#t-menu [data-acao="jogar"]'); await vira("jogo");
  const mao = await pg.waitForFunction(() => !el("mao").classList.contains("escondido") && el("dica").textContent === t("guia_tiro"), null, { timeout: 12000 }).then(() => true, () => false);
  const mv = await pg.ev(() => { const r = el("mao").getBoundingClientRect(); return { x: r.left, y: r.top, w: innerWidth, h: innerHeight, dica: el("dica").textContent === t("guia_tiro") || el("dica").textContent === t("toque_comecar"), pega: getComputedStyle(el("mao")).pointerEvents }; });
  confere("v15 mão do tutorial: aparece na 1ª batalha, dentro da tela, apontando o zumbi, e não pega o toque", mao && mv.dica && mv.x > 0 && mv.x < mv.w && mv.y > 0 && mv.y < mv.h && mv.pega === "none", JSON.stringify(mv));
  await pg.waitForFunction(() => Poki.jogandoAgora, null, { timeout: 4000 }).catch(() => {});
  // ---- reforço: congela, 3 cartas, guarda contra toque sem querer, escolhe e segue sem anúncio nem stop ----
  const log0 = (await pg.log()).length;
  await pg.ev(() => { const B = Batalha.B; B.xp = 0; B.pendentes = 1; });
  const abriu = await vira("reforco", 4000);
  const cedo = await pg.ev(() => { const b = document.querySelector("#refOpcoes .refCarta"); if (b) b.click(); return { tela: Telas.atual, n: Batalha.B.nReforcos }; });
  await espera(700);
  const r1 = await pg.ev(() => ({ n: document.querySelectorAll("#refOpcoes .refCarta").length, ids: [...document.querySelectorAll("#refOpcoes .refCarta")].map((b) => b.dataset.id).sort().join(","), t: Batalha.B.tBatalha, texto: [...document.querySelectorAll("#refOpcoes .refTxt b")].every((b) => b.textContent.length > 4 && !/^r_|\{0\}/.test(b.textContent)), menor: Math.min(...[...document.querySelectorAll("#refOpcoes .refCarta")].map((b) => Math.min(b.getBoundingClientRect().width, b.getBoundingClientRect().height))) }));
  await espera(300); const t2 = await pg.ev(() => Batalha.B.tBatalha);
  confere("v15 reforço: a barra cheia abre 3 cartas com a batalha congelada; o 1º da vida são as três escolhas simples", abriu && r1.n === 3 && r1.texto && r1.t === t2 && r1.ids === "dano,morteiro,tropa", JSON.stringify([abriu, r1, t2]));
  confere("v15 reforço: toque no primeiro instante não escolhe sem querer", cedo.tela === "reforco" && cedo.n === 0, JSON.stringify(cedo));
  confere("v15 reforço: as cartas cabem na tela e são grandes para o dedo", (await fora("#refOpcoes .refCarta, #t-reforco h2")).length === 0 && r1.menor >= 60, JSON.stringify([await fora("#refOpcoes .refCarta, #t-reforco h2"), r1.menor]));
  await pg.keyboard.press("Escape", { delay: 120 }); await espera(120); const esc = await pg.ev(() => Telas.atual);
  if (tipo === "pc") { await pg.keyboard.press("ArrowRight", { delay: 120 }); await espera(200); await pg.keyboard.press("Enter", { delay: 120 }); } else await toca("#refOpcoes .refCarta");
  const voltou = await vira("jogo", 3000); await espera(250);
  const r2 = await pg.ev((t0) => ({ n: Batalha.B.nReforcos, anda: Batalha.B.tBatalha > t0, tem: Object.keys(Batalha.B.reforcos).length, xp: Batalha.B.pendentes }), t2), novos = (await pg.log()).slice(log0);
  confere("v15 reforço: Esc não fecha; escolher (" + (tipo === "pc" ? "teclado" : "toque") + ") vale 1 e a batalha segue sem anúncio, sem gameplayStop e sem gameplayStart repetido", esc === "reforco" && voltou && r2.n === 1 && r2.anda && r2.tem === 1 && novos.length === 0, JSON.stringify([esc, voltou, r2, novos]));
  // aba escondida com a escolha aberta: gameplayStop; ao escolher, volta como quem volta de uma pausa
  await pg.ev(() => { Batalha.B.xp = 0; Batalha.B.pendentes = 1; }); await vira("reforco", 4000); await espera(550);
  await pg.ev(() => { Object.defineProperty(document, "hidden", { value: true, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await espera(80);
  const parou = (await pg.log()).slice(-1)[0];
  await pg.ev(() => { Object.defineProperty(document, "hidden", { value: false, configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await toca("#refOpcoes .refCarta"); await vira("jogo", 3000); await pg.waitForFunction(() => Poki.jogandoAgora, null, { timeout: 5000 }).catch(() => {});
  const depois = (await pg.log()).slice(-1)[0];
  confere("v15 reforço: esconder a aba na escolha manda gameplayStop, e escolher depois manda gameplayStart", parou === "gameplayStop" && depois === "gameplayStart", parou + " / " + depois);
  // efeitos no motor
  const ef = await pg.ev(() => { CONFIG.reforcos = false; Progresso.d.deck = Progresso.d.deck.slice(); Telas.ir("menu"); Telas.ir("jogo", { fase: 2 }); const B = Batalha.B, o = {}, pega = (id) => Batalha.escolherReforco(id);
    const c0 = B.deck[0], custo = CARTA[c0].custo, muro = B.muros[0].max, rec = B.morteiro.rec, tropa = B.esquadroes.length;
    [["desconto"], ["muro"], ["recarga"], ["tropa"], ["dano"]].forEach((x) => { B.pendentes = 1; B.opcoes = [x[0]]; pega(x[0]); });
    o.custo = Batalha.custoCarta(c0) < custo; o.muro = +(B.muros[0].max / muro).toFixed(2); o.rec = B.morteiro.rec < rec || B.ref.mort !== undefined; o.tropa = B.esquadroes.length > tropa; o.dano = B.ref.dano > 1; o.n = B.nReforcos;
    B.pendentes = 0; o.semPendente = pega("dano") === false || B.nReforcos === 5; B.pendentes = 1; B.opcoes = null; const t = Batalha.opcoesReforco(false) || []; o.opcoes = t.length === 3 && new Set(t).size === 3; return o; });
  confere("v15 reforços no motor: cartas mais baratas, muro +30%, tropa de graça, mais dano; sempre 3 opções diferentes", ef.custo && ef.muro === 1.3 && ef.tropa && ef.dano && ef.opcoes, JSON.stringify(ef));
  // ---- regras da Zona Vermelha ----
  const rg = await pg.ev(() => { const o = []; Progresso.d.vitorias = 9; Progresso.d.fase = 20; for (let f = 11; f <= 20; f++) { Telas.ir("menu"); Telas.ir("jogo", { fase: f }); const B = Batalha.B; Jogo.passo(1 / 60); o.push([f, B.regra === FASES[f - 1].regra && !!REGRAS[B.regra] && t("regra_" + B.regra) !== "regra_" + B.regra, el("dica").textContent === t("regra_" + B.regra)]); } return { o: o, chefes: FASES.slice(10).filter((f) => f.regra === "chefes")[0].ondas.every((w) => w.grupos.some((g) => /^b_/.test(g[0]))) }; });
  confere("v15 Zona Vermelha: fases 11 a 20 têm a regra no motor, com nome, e a batalha abre lembrando a regra", rg.o.length === 10 && rg.o.every((x) => x[1] && x[2]) && rg.chefes, JSON.stringify(rg));
  // chefe: barra com nome e vida
  const ch = await pg.ev(async () => { const pausa = (ms) => new Promise((r) => setTimeout(r, ms)), B = Batalha.B, o = {}; B.zumbis.length = 0; Jogo.passo(1 / 60); await pausa(120); o.antes = el("chefeHud").classList.contains("escondido");
    B.fila.unshift({ t: 0, id: "b_rainha", onda: Math.max(0, B.onda) }); let z = null; for (let i = 0; i < 40 && !z; i++) { await pausa(100); z = B.zumbis.filter((q) => q.chefe)[0]; } if (z) z.vida = z.max / 2; for (let i = 0; i < 30 && (el("chefeHud").classList.contains("escondido") || !(parseInt(el("chefeVida").style.width, 10) <= 51)); i++) await pausa(100); o.nome = el("chefeNome").textContent === t("b_rainha"); o.vida = parseInt(el("chefeVida").style.width, 10); o.vis = !el("chefeHud").classList.contains("escondido"); return o; });
  confere("v15 chefe: barra com o nome e a vida dele, só quando há chefe em campo, dentro da tela", ch.antes && ch.vis && ch.nome && ch.vida > 20 && ch.vida <= 51 && (await fora("#chefeHud, #chefeNome")).length === 0, JSON.stringify([ch, await fora("#chefeHud, #chefeNome")]));
  // ---- modos e Sobrevivência ----
  await pg.ev(() => { Telas.acao("pausar"); Telas.ir("menu"); }); await espera(150);
  await toca("#menuModos"); await espera(200);
  confere("v15 modos: a tela abre do menu com os dois modos dentro da tela", (await pg.ev(() => Telas.atual)) === "modos" && (await fora("#t-modos .lado, #t-modos .btn")).length === 0, JSON.stringify(await fora("#t-modos .lado, #t-modos .btn")));
  const s0 = await pg.ev(() => JSON.stringify([Save.dados.fase, Save.dados.vitorias, Save.dados.caixas, Save.dados.estrelas])), moe = await pg.ev(() => Save.dados.moedas);
  await toca("#modoSobrev"); await pg.waitForFunction(() => Telas.atual === "jogo" && Poki.jogandoAgora, null, { timeout: 6000 }).catch(() => {});
  const sv = await pg.ev(() => ({ s: !!Batalha.B.sobrev, ninhos: Batalha.B.ninhos.length, nome: el("hudFase").textContent === t("sobrev"), onda: el("hudOndaTxt").textContent === t("onda_n", Batalha.B.sobrev.onda), tela: Telas.atual, orc: Batalha.B.fila.length + Batalha.B.zumbis.length }));
  confere("v15 Sobrevivência: commercialBreak -> gameplayStart; sem ninho, com a onda no alto", (await fim()) === "commercialBreak,adStart,adEnd,gameplayStart" && sv.s && sv.ninhos === 0 && sv.nome && sv.onda, (await fim()) + JSON.stringify(sv));
  const on = await pg.ev(() => { const B = Batalha.B; for (let i = 0; i < 30 * 240 && B.sobrev.vencidas < 3; i++) { Batalha.passo(1 / 30); B.pendentes = 0; if (i % 15 === 0) B.zumbis.forEach((z) => { if (z.vivo) Batalha.dano(z, 99999, true); }); } return { v: B.sobrev.vencidas, onda: B.sobrev.onda, estado: B.estado }; });
  confere("v15 Sobrevivência: limpar o campo chama a próxima onda, sem vitória", on.v === 3 && on.onda >= 3 && on.estado === "batalha", JSON.stringify(on));
  const acaba = () => pg.ev(() => { const B = Batalha.B; B.muros.forEach((m) => { m.vivo = false; m.vida = 0; }); B.camada = 2; B.estado = "derrota"; });
  await acaba(); await vira("resultado", 8000); await espera(1700);
  const f1 = await pg.ev(() => ({ rec: Save.dados.recorde, moedas: Save.dados.moedas, novo: !el("resRecorde").classList.contains("escondido"), ondas: el("resOndas").textContent, prem: !el("t-resultado").querySelector(".premiado").classList.contains("escondido") }));
  confere("v15 Sobrevivência: o fim mostra as ondas e o recorde, paga moedas, manda gameplayStop e não mexe na campanha", f1.rec === 3 && f1.moedas === moe + 27 && f1.novo && /3/.test(f1.ondas) && f1.prem && (await fim()).slice(-12) === "gameplayStop" && (await pg.ev(() => JSON.stringify([Save.dados.fase, Save.dados.vitorias, Save.dados.caixas, Save.dados.estrelas]))) === s0, JSON.stringify([f1, moe, await fim()]));
  confere("v15 resultado: tudo dentro da tela", (await fora("#resCaixa .btn, #resCaixa h2, #resOndas, #resMoedas")).length === 0, JSON.stringify(await fora("#resCaixa .btn, #resCaixa h2, #resOndas, #resMoedas")));
  await toca("#t-resultado .premiado"); await vira("jogo", 5000); await espera(300); await acaba(); await vira("resultado", 8000); await espera(200);
  const f2 = await pg.ev(() => ({ moedas: Save.dados.moedas, prem: el("t-resultado").querySelector(".premiado").classList.contains("escondido") }));
  confere("v15 Sobrevivência: continuar com o vídeo não paga as mesmas ondas duas vezes e só vale uma vez", f2.moedas === moe + 27 && f2.prem, JSON.stringify([f2, moe]));
  // ---- missões ----
  await pg.ev(() => { Telas.acao("menu"); Progresso.d.missoes = [{ id: "abates", n: 99999 }, { id: "morteiro", n: 1 }, { id: "cartas", n: 0 }]; Progresso.d.missNv = {}; Telas.ir("config"); Telas.ir("menu"); }); await espera(150);
  const aviso = await pg.ev(() => el("menuMissoes").classList.contains("aviso")), mm = await pg.ev(() => Save.dados.moedas);
  await toca("#menuMissoes"); await espera(200);
  const ms = await pg.ev(() => ({ tela: Telas.atual, n: document.querySelectorAll("#missoesLista .missao").length, prontas: document.querySelectorAll("#missoesLista .missao.ok").length, mortas: document.querySelectorAll("#missoesLista .missaoPr:disabled").length, txt: [...document.querySelectorAll(".missaoMeio b")].every((b) => !/\{0\}|^m_/.test(b.textContent)) }));
  confere("v15 missões: 3 linhas dentro da tela, aviso no menu quando uma está pronta, só ela deixa receber", aviso && ms.tela === "missoes" && ms.n === 3 && ms.prontas === 1 && ms.mortas === 2 && ms.txt && (await fora("#t-missoes .btn, #t-missoes .missao")).length === 0, JSON.stringify([aviso, ms, await fora("#t-missoes .btn, #t-missoes .missao")]));
  await toca("#missoesLista .missao.ok .missaoPr"); await espera(200);
  const mr = await pg.ev(() => ({ moedas: Save.dados.moedas, nv: Save.dados.missNv.abates, trocou: Save.dados.missoes[0].id !== "abates", n: Save.dados.missoes.length }));
  confere("v15 missões: receber paga uma vez e põe outra missão no lugar", mr.moedas === mm + 80 && mr.nv === 1 && mr.trocou && mr.n === 3, JSON.stringify([mr, mm]));
  const ct = await pg.ev(() => { Progresso.d.missoes = [{ id: "combo", n: 0 }, { id: "abates", n: 0 }, { id: "vitorias", n: 0 }]; Progresso.d.missNv = {}; const v = Progresso.contarMissoes({ combo: 4, abates: 10, vitorias: 0 }); Progresso.contarMissoes({ combo: 2, abates: 10, vitorias: 1 }); return { v: v.length, l: Progresso.d.missoes.map((m) => m.n).join(",") }; });
  confere("v15 missões: abates somam entre batalhas e a sequência guarda a maior", ct.l === "4,20,1", JSON.stringify(ct));
  // ---- melhorar carta ----
  const ml = await pg.ev(() => { const s = Progresso.d; s.cartas.fuzileiros = { n: 1, c: 0 }; s.moedas = 0; Telas.ir("menu"); Telas.acao("deck"); Telas.abrir("carta", { id: "fuzileiros" }); const o = { custo: Progresso.custoMelhorar("fuzileiros"), cinza: el("cartaMelhorar").classList.contains("desligado") };
    Telas.acao("melhorar"); o.sem = Progresso.nivel("fuzileiros"); s.moedas = o.custo + 5; Telas.acao("melhorar"); o.com = Progresso.nivel("fuzileiros"); o.sobra = s.moedas; s.cartas.fuzileiros = { n: 5, c: 0 }; o.topo = Progresso.custoMelhorar("fuzileiros"); return o; });
  confere("v15 melhorar carta: sem moeda não sobe; com moeda sobe 1 nível e cobra o preço; no máximo não cobra", ml.custo > 0 && ml.cinza && ml.sem === 1 && ml.com === 2 && ml.sobra === 5 && ml.topo === 0, JSON.stringify(ml));
  confere("v15 carta: os botões cabem na tela", (await fora("#t-carta .btn")).length === 0, JSON.stringify(await fora("#t-carta .btn")));
  const mg = await pg.ev(() => { const s = Progresso.d, g = [s.fase, s.estrelas]; s.fase = 10; s.estrelas = { 9: 2, 10: 3 }; Progresso.garantir(); const f = s.fase; s.fase = g[0]; s.estrelas = g[1]; return f; });
  confere("v15 progresso antigo: quem terminou as 10 fases da v14 entra com a 11 aberta", mg === 11, String(mg));
  const lg = await pg.log(), g = lg.filter((n) => n === "gameplayStart" || n === "gameplayStop");
  confere("v15 Poki: gameplayStart e gameplayStop sempre alternados", g.every((n, i) => i === 0 || n !== g[i - 1]), g.join(","));
  confere("v15 sem erro de JavaScript", pg.erros.length === 0, pg.erros.join(" | "));
  await pg.context().close();
};
