"use strict";
// =========================
// TESTE DE FUMAÇA (v15): abre o jogo num navegador de verdade (Playwright) em 3 tamanhos de tela e passa pelos
// sistemas principais procurando erro de JavaScript e coisas que pararam de funcionar.
//   node ferramentas/testes/fumaca.js            (testa o código-fonte)
//   node ferramentas/testes/fumaca.js dist       (testa o build de dist/, depois de node ferramentas/construir.js)
//   node ferramentas/testes/fumaca.js . pasta    (salva prints na pasta)
// Sai com código 1 se algo falhar. Rode sempre antes de entregar um zip.
// =========================
const http = require("http"), fs = require("fs"), path = require("path");
const RAIZ = path.resolve(__dirname, "..", "..", process.argv[2] || "."), FOTOS = process.argv[3] ? path.resolve(process.argv[3]) : "";
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".json": "application/json" };
const servidor = http.createServer(function(req, res) {
  const arq = path.join(RAIZ, decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "index.html");
  if (!arq.startsWith(RAIZ)) { res.writeHead(403); res.end(); return; }
  fs.readFile(arq, function(e, dados) { if (e) { res.writeHead(404); res.end("nao achei"); return; } res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream" }); res.end(dados); });
});
const falhas = [];
function confere(nome, ok, extra) { console.log((ok ? "  ok   " : "  FALHA ") + nome + (extra !== undefined ? "  " + extra : "")); if (!ok) falhas.push(nome); }

(async function() {
  await new Promise(function(ok) { servidor.listen(0, ok); });
  const url = "http://localhost:" + servidor.address().port + "/index.html";
  const { chromium } = require("playwright");
  const br = await chromium.launch();
  const TELAS = [["pc", { viewport: { width: 1280, height: 720 } }], ["celular", { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true }], ["deitado", { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }]];
  for (const [nome, opt] of TELAS) {
    console.log("== " + nome);
    const pg = await (await br.newContext(opt)).newPage(), erros = [];
    pg.on("pageerror", function(e) { erros.push(e.message + " " + String(e.stack || "").split("\n")[1]); });
    const foto = async function(n) { if (FOTOS) { fs.mkdirSync(FOTOS, { recursive: true }); await pg.screenshot({ path: path.join(FOTOS, nome + "-" + n + ".png") }); } };
    const ev = function(f, a) { return pg.evaluate(f, a); };
    const mao = function() { return ev(function() { const m = document.getElementById("mao"); if (!m || m.classList.contains("escondido")) return null; const b = m.getBoundingClientRect(); return [Math.round(b.left + b.width * 0.3), Math.round(b.top + b.height * 0.04)]; }); };
    const perto = function(p, sel) { return ev(function(a) { const e = document.querySelector(a.sel); if (!e || !a.p) return false; const b = e.getBoundingClientRect(); return a.p[0] >= b.left - 30 && a.p[0] <= b.right + 30 && a.p[1] >= b.top - 30 && a.p[1] <= b.bottom + 40; }, { p: p, sel: sel }); };
    await pg.goto(url); await pg.waitForTimeout(2300);
    // ---- começo guiado: mão no botão, depois em Criar, juntar, time ----
    confere("mão no botão vermelho antes do 1º toque", await perto(await mao(), "#cvBotao"));
    await foto("1inicio");
    const bt = await (await pg.$("#cvBotao")).boundingBox();
    for (let k = 0; k < 10; k++) { await pg.mouse.click(bt.x + bt.width / 2, bt.y + bt.height / 2); await pg.waitForTimeout(60); }
    await pg.waitForTimeout(1500);   // a missão 1 se pega sozinha (+30 moedas)
    confere("mão em Criar mesmo clicando sem parar", await perto(await mao(), "#btnCriar"), JSON.stringify(await mao()));
    await pg.mouse.click(bt.x + bt.width / 2, bt.y + bt.height / 2); await pg.waitForTimeout(150);
    confere("a mão do tutorial não some com o clique", !!(await mao()));
    await pg.click("#btnCriar"); await pg.waitForTimeout(400);
    confere("criou o 1º robô", await ev(function() { return save.p.grade.filter(Boolean).length >= 1 && save.tutorial === 2; }));
    await ev(function() { save.p.moedas += 100; }); await pg.click("#btnCriar"); await pg.waitForTimeout(1600);
    confere("mão mostra o par para juntar", !!(await mao()) && await ev(function() { return save.tutorial === 2; }));
    await foto("2juntar");
    await ev(function() { const g = save.p.grade, i = g.findIndex(function(n, k) { return n && g.indexOf(n) !== k; }); Jogo.mover({ lista: "grade", i: i }, { lista: "grade", i: g.indexOf(g[i]) }); }); await pg.waitForTimeout(3600);
    confere("juntou e a mão aponta o time", await ev(function() { return save.stats.juncoes >= 1 && save.tutorial === 3; }) && !!(await mao()));
    await ev(function() { const i = save.p.grade.findIndex(Boolean); Jogo.mover({ lista: "grade", i: i }, { lista: "time", i: 0 }); }); await pg.waitForTimeout(500);
    confere("tutorial terminou", await ev(function() { return save.tutorial === 4; }));
    // ---- teclado (só faz sentido no PC, mas não pode dar erro em nenhum) ----
    const antes = await ev(function() { return { t: save.stats.toques, c: save.p.criados, m: (save.p.moedas += 5000) }; });
    await pg.keyboard.press("Space"); await pg.keyboard.press("Space"); await pg.keyboard.press("KeyC"); await pg.waitForTimeout(300);
    const depois = await ev(function() { return { t: save.stats.toques, c: save.p.criados }; });
    confere("Espaço aperta o botão e C cria robô", depois.t === antes.t + 2 && depois.c === antes.c + 1, JSON.stringify([antes.t, depois.t, antes.c, depois.c]));
    if (nome === "pc") confere("selinhos das teclas aparecem no PC", await ev(function() { return getComputedStyle(document.querySelector("#btnCriar kbd")).display !== "none" && document.getElementById("teclaBotao").textContent.length > 0; }));
    // ---- missão que não trava ----
    await ev(function() { save.missao = { tipo: "horda", alvo: 1, n: 11, ph: 2, desde: save.stats.tempo - 200 }; save.missaoSeq = 12; save.missaoCont = 11; save.missaoFila = []; }); await pg.waitForTimeout(600);
    const m1 = await ev(function() { return { n: save.missao.n, fila: save.missaoFila, seq: save.missaoSeq }; });
    confere("missão da horda parada foi adiada", m1.n === 12 && m1.fila.length === 1 && m1.fila[0].n === 11 && m1.fila[0].volta === 14 && m1.seq === 13, JSON.stringify(m1));
    confere("a fila de missões fica salva", await ev(function() { salvar(); carregarSave(); return save.missaoFila.length === 1 && save.missaoSeq === 13 && save.missao.n === 12; }));
    await ev(function() { save.missaoCont = 14; save.missao = { tipo: "toques", alvo: 1, n: 12, base: save.stats.toques - 1, desde: save.stats.tempo }; }); await pg.waitForTimeout(1800);
    const m2 = await ev(function() { return { n: save.missao.n, fila: save.missaoFila.length, seq: save.missaoSeq, vezes: save.missao.vezes }; });
    confere("a missão adiada volta depois", m2.n === 11 && m2.fila === 0 && m2.vezes === 1 && m2.seq === 13, JSON.stringify(m2));
    // ---- abas ----
    for (const aba of ["upgrades", "batalha", "compendio", "oficina", "config"]) { await ev(function(a) { Paineis.abrir(a); }, aba); await pg.waitForTimeout(250); }
    await foto("3abas"); await ev(function() { Paineis.fechar(); });
    confere("Fábrica barata e missões novas", await ev(function() { return custoUpgrade("fabrica", 0) === 2000 && MISSOES[8].tipo === "uptier" && MISSOES[9].id === "fabrica"; }), await ev(function() { return custoUpgrade("fabrica", 0); }));
    // ---- batalha: horda 0 até o fim ----
    await ev(function() { save.p.grade[0] = 6; save.p.grade[1] = 6; save.p.grade[2] = 5; save.p.maxTier = 6; save.p.avisouRenascer = true; Tela.atualizarVagas(); Paineis.abrir("batalha"); }); await pg.waitForTimeout(300);
    await ev(function() { document.querySelector('.card.horda[data-h="0"]').click(); }); await pg.waitForTimeout(300);
    await ev(function() { document.getElementById("btnLutar").click(); }); await pg.waitForTimeout(1500);
    await pg.keyboard.press("Digit1"); await foto("4batalha");
    let fim = null; for (let k = 0; k < 60 && !fim; k++) { await pg.waitForTimeout(1000); fim = await ev(function() { return Batalha.atual && Batalha.atual.fim ? Batalha.atual.fim.venceu : null; }); }
    confere("venceu a horda 0", fim === true);
    await ev(function() { const b = document.querySelector("#cenaFim .btn"); if (b) b.click(); }); await pg.waitForTimeout(900);
    confere("voltou da batalha", await ev(function() { return !CenaBatalha.aberta && save.hordasVencidas >= 1; }));
    // ---- roleta ----
    await ev(function() { Paineis.fechar(); if (Paineis.janelaAberta()) Paineis.fecharJanela(); Roleta.abrir(); }); await pg.waitForTimeout(400);
    await ev(function() { document.querySelector("#modalCaixa .linhaBtns button").click(); }); await pg.waitForTimeout(4300);
    await foto("5roleta");
    confere("roleta girou e deu prêmio", await ev(function() { return save.roleta.giros === 1 && document.querySelector("#modalCaixa .rlRes").children.length === 1; }));
    await ev(function() { Paineis.fecharJanela(); });
    // ---- conquistas, renascer e árvore ----
    await ev(function() { Paineis.abrir("compendio"); document.querySelectorAll(".abinhas button")[2].click(); }); await pg.waitForTimeout(300);
    confere("conquistas na tela", await ev(function() { return document.querySelectorAll(".card.conquista").length === CONQUISTAS.length; }));
    await ev(function() { Paineis.fechar(); save.p.avisouRenascer = false; save.p.grade[5] = 8; save.p.maxTier = 8; save.ph = 40; Tela.atualizarVagas(); }); await pg.waitForTimeout(900);
    confere("aviso de renascer", await ev(function() { return Paineis.janelaAberta() && save.p.avisouRenascer === true; }));
    await foto("6renascer");
    await ev(function() { Paineis.fecharJanela(); Jogo.renascer(); ArvoreTela.abrir(true); }); await pg.waitForTimeout(600);
    await foto("7arvore");
    confere("renasceu e a árvore abriu", await ev(function() { return save.renascimentos === 1 && Paineis.janelaAberta() && document.querySelectorAll(".no").length > 40; }));
    // ---- raid ----
    await ev(function() { Paineis.fecharJanela(); save.p.grade[0] = 7; save.p.grade[1] = 7; save.p.time[0] = 8; save.hordasVencidas = 3; Tela.atualizarVagas(); Ataque.soltar(2); }); await pg.waitForTimeout(500);
    confere("raid avisou", await ev(function() { return Ataque.ativo; }));
    await ev(function() { document.querySelector("#raidAviso button").click(); }); await pg.waitForTimeout(1500);
    confere("raid abriu a batalha", await ev(function() { return CenaBatalha.aberta; }));
    await foto("8raid");
    // ---- nada vazando para fora da tela ----
    confere("nada passa da tela", await ev(function() { return document.documentElement.scrollWidth <= window.innerWidth + 1 && document.documentElement.scrollHeight <= window.innerHeight + 1; }));
    confere("sem erro de JavaScript", erros.length === 0, erros.join(" | "));
  }
  await br.close(); servidor.close();
  console.log(falhas.length ? "\nFALHOU: " + falhas.length + " (" + falhas.join("; ") + ")" : "\nTUDO CERTO");
  process.exit(falhas.length ? 1 : 0);
})();
