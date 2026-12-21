"use strict";
// =========================
// TESTES DA v16 (chamados por base.js em cada aparelho): a mina, a rua e as sombras novas desenham com e sem brilho e com imagem faltando,
// o letreiro não tapa o minimapa, a parada de impacto dura pouco, os retratos de veículo e os preços cabem nas cartas e a ação principal é laranja.
// =========================
module.exports = async function v16(abrir, opt, tipo, confere) {
  const pg = await abrir(opt), espera = (ms) => new Promise((r) => setTimeout(r, ms));
  await pg.ev(() => { CARTAS.forEach((c) => { Progresso.d.cartas[c.id] = { n: 2, c: 0 }; }); Progresso.d.deck = ["fuzileiros", "tanque", "misseis", "blindado", "jipe", "bazuca", "metralhadora", "lancachamas"]; Progresso.d.vitorias = 9; Progresso.garantir(); Telas.ir("menu"); Telas.ir("jogo", { fase: 3 }); });
  await espera(600);
  const im = await pg.ev(() => ({ n: ["mina", "mina_f", "rua_d", "beira"].filter((n) => !(Cena.IMG[n] && Cena.IMG[n].width >= 640)), l: ATLAS.mina.luzes.length, f: ATLAS.mina.luzes.filter((l) => l[0] < -10 || l[0] > ATLAS.mina.larg + 10 || l[1] < 0 || l[1] > 120 || l[3] > 5).length }));
  confere("v16 cenário: mina, fundo da mina, detalhe da rua e beirada carregam e as luzes caem dentro da mina", im.n.length === 0 && im.l > 10 && im.f === 0, JSON.stringify(im));
  // desenha a mesma batalha em 3 situações: completa, aparelho apertado (sem brilho) e sem as imagens novas (o arquivo não chegou)
  const ds = await pg.ev(() => { const g = Visor.canvas.getContext("2d"), q = Cena.qualidade, o = {}, faz = (n) => { try { for (let i = 0; i < 4; i++) Jogo.desenhar(g, 1 / 60); o[n] = "ok"; } catch (e) { o[n] = e.message; } };
    ["tanque", "fuzileiros", "bazuca"].forEach((id) => { Batalha.B.recursos = 9999; Batalha.jogarCarta(id); }); for (let i = 0; i < 300; i++) Batalha.passo(1 / 30);
    const f = q.fixo, s = q.semBrilho; q.fixo = true; q.semBrilho = false; faz("cheio"); q.semBrilho = true; faz("apertado");
    const g0 = {}; ["mina", "mina_f", "rua_d", "beira"].forEach((n) => { g0[n] = Cena.IMG[n]; delete Cena.IMG[n]; }); q.semBrilho = false; faz("faltando"); Object.assign(Cena.IMG, g0); q.fixo = f; q.semBrilho = s; return o; });
  confere("v16 desenho: a cena sai inteira com brilho, sem brilho e com imagem faltando", ds.cheio === "ok" && ds.apertado === "ok" && ds.faltando === "ok", JSON.stringify(ds));
  // letreiro x minimapa
  await pg.ev(() => { Cena.faixaR = null; Batalha.B.eventos.push({ t: "campoLimpo" }); }); await espera(700);
  const le = await pg.ev(() => { const r = Cena.faixaR; return r && { r: r, mapa: Cena.mapaEm(r.x, r.y0) !== null, alt: Visor.altura }; });
  confere("v16 letreiro: aparece numa faixa abaixo do minimapa e dentro da tela", !!le && !le.mapa && le.r.y0 > 0 && le.r.y1 < le.alt, JSON.stringify(le));
  // parada de impacto
  const tr = await pg.ev(() => { Batalha.B.eventos.push({ t: "ninhoCaiu", x: 900, premio: 1, restam: 1 }); Jogo.desenhar(Visor.canvas.getContext("2d"), 1 / 60); const v = Cena.trava, t0 = Batalha.B.tBatalha; Jogo.passo(1 / 60); const parou = Batalha.B.tBatalha === t0; for (let i = 0; i < 12; i++) Jogo.passo(1 / 60); return { v: v, parou: parou, voltou: Batalha.B.tBatalha > t0 }; });
  confere("v16 impacto: a explosão grande segura a batalha por um instante (até 0,15 s) e ela volta sozinha", tr.v > 0 && tr.v <= 0.15 && tr.parou && tr.voltou, JSON.stringify(tr));
  // cartas
  const ct = await pg.ev(() => [...document.querySelectorAll("#cartas .carta")].map((b) => { const c = b.querySelector(".custo"), k = b.querySelector("canvas.ico"), r = document.createRange(); r.selectNodeContents(c); return { id: b.dataset.id, perto: k.classList.contains("perto"), vazio: k.width < 20 || k.getBoundingClientRect().width < 10, custo: r.getBoundingClientRect().width <= c.getBoundingClientRect().width }; }));
  confere("v16 cartas: veículo aparece de perto, todo retrato tem desenho e o preço cabe com o minério do lado", ct.length === 8 && ct.every((c) => !c.vazio && c.custo) && ct.filter((c) => c.perto).length === 4, JSON.stringify(ct));
  const bt = await pg.ev(() => { Telas.ir("menu"); Telas.ir("caixa", { premios: [{ tipo: "moedas", valor: 10 }] }); const a = getComputedStyle(el("caixaSeguir")), b = getComputedStyle(el("caixaMais")); return { p: a.backgroundColor, v: b.backgroundColor, icone: !!el("caixaMais").querySelector(".ico-video") }; });
  confere("v16 botões: a ação principal é laranja e a de vídeo continua roxa com o ícone", bt.p === "rgb(255, 138, 31)" && bt.v === "rgb(155, 107, 255)" && bt.icone, JSON.stringify(bt));
  confere("v16 sem erro de JavaScript", pg.erros.length === 0, pg.erros.join(" | "));
  await pg.context().close();
};
