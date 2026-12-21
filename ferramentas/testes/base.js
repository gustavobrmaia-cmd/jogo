"use strict";
// =========================
// TESTE DA BASE (Playwright, navegador de verdade). Confere as regras do Poki e os aparelhos, sem prints:
//   node ferramentas/testes/base.js           (código-fonte)
//   node ferramentas/testes/base.js dist      (o build de dist/, depois de node ferramentas/construir.js)
// Usa um SDK do Poki FALSO (registra a ordem dos eventos; anúncio de mentira de 0,4 s) no lugar do de verdade.
// Aparelhos: PC 16:9, quadro do Poki 836x470, celular em pé e deitado, tablet. Entradas: teclado, mouse, toque,
// controle de videogame (falso). Sai com código 1 se algo falhar. Rode antes de cada zip.
// =========================
const http = require("http"), fs = require("fs"), path = require("path");
const RAIZ = path.resolve(__dirname, "..", "..", process.argv[2] || ".");
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };
let trocaConfig = null;   // um teste troca uma linha do config.js (orientação obrigatória)
const servidor = http.createServer(function(req, res) {
  const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "index.html", arq = path.join(RAIZ, rel);
  if (!arq.startsWith(RAIZ)) { res.writeHead(403); res.end(); return; }
  fs.readFile(arq, function(e, d) {
    if (e) { res.writeHead(404); res.end(); return; }
    if (trocaConfig && /config\.js$|jogo\.min\.js$/.test(rel)) d = Buffer.from(String(d).replace(trocaConfig[0], trocaConfig[1]));
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream" }); res.end(d);
  });
});
const SDK_FALSO = `(function(){ const cfg = window.__pokiCfg || {}, log = []; window.__poki = { log: log };
  const l = function(n) { log.push(n); };
  const anuncio = function(onStart, valor) { return new Promise(function(ok) { setTimeout(function() { if (onStart) onStart(); l("adStart");
    setTimeout(function() { l("adEnd"); ok(valor); }, cfg.adMs || 600); }, 50); }); };
  window.PokiSDK = { init: function() { l("init"); return cfg.adblock ? Promise.reject(new Error("adblock")) : Promise.resolve(); },
    gameLoadingFinished: function() { l("gameLoadingFinished"); }, gameplayStart: function() { l("gameplayStart"); }, gameplayStop: function() { l("gameplayStop"); },
    commercialBreak: function(onStart) { l("commercialBreak"); return anuncio(onStart, undefined); },
    rewardedBreak: function(onStart) { l("rewardedBreak"); return anuncio(onStart, cfg.premio !== false); },
    measure: function(a, b, c) { l("measure:" + a + "/" + b + "/" + c); }, openExternalLink: function() { l("link"); }, movePill: function() { l("movePill"); },
    shareableURL: function() { return Promise.resolve("https://poki.com/x"); }, getURLParam: function() { return ""; } }; })();`;
const CONTROLE_FALSO = `window.__pad = { id: "falso", index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0],
  buttons: Array.from({ length: 17 }, function() { return { pressed: false, value: 0 }; }) };
  Object.defineProperty(navigator, "getGamepads", { value: function() { return [window.__pad]; }, configurable: true });`;

const falhas = [];
function confere(nome, ok, extra) { if (!ok) { falhas.push(nome); console.log("  FALHA " + nome + (extra !== undefined ? "  " + extra : "")); } else console.log("  ok    " + nome); }
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

(async function() {
  await new Promise((ok) => servidor.listen(0, ok));
  const url = "http://localhost:" + servidor.address().port + "/index.html";
  const { chromium } = require("playwright");
  const br = await chromium.launch();
  async function abrir(opt, extra) {
    const ctx = await br.newContext(opt);
    await ctx.route(/game-cdn\.poki\.com/, (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: SDK_FALSO }));
    const pg = await ctx.newPage(), erros = [];
    pg.on("pageerror", (e) => erros.push(e.message + " " + String(e.stack || "").split("\n")[1]));
    await pg.addInitScript("window.__pokiCfg = " + JSON.stringify((extra && extra.poki) || {}) + ";" + CONTROLE_FALSO + ((extra && extra.init) || ""));
    await pg.goto(extra && extra.direto ? url : url + "?menu");   // "?menu": abre no menu como quem já jogou; sem ele, quem nunca jogou cai direto na batalha
    try { await pg.waitForFunction(() => typeof Telas !== "undefined" && Telas.atual && Telas.atual !== "carregando", null, { timeout: 8000 }); }
    catch (e) { console.log("  não carregou: " + erros.join(" | ")); throw e; }
    pg.ev = (f, a) => pg.evaluate(f, a); pg.erros = erros;
    if (!(extra && extra.reforcos)) await pg.evaluate(() => { CONFIG.reforcos = false; });   // os reforços (que congelam a batalha para escolher) têm os testes deles em v15.js
    pg.log = () => pg.evaluate(() => window.__poki.log.filter((n) => !/^measure/.test(n)));
    return pg;
  }
  const semRepetir = (log) => { const g = log.filter((n) => n === "gameplayStart" || n === "gameplayStop"); return g.every((n, i) => i === 0 || n !== g[i - 1]); };
  // nenhum evento de gameplay (nem measure) entre adStart e adEnd
  const nadaNoAnuncio = (log) => { let dentro = false; for (const n of log) { if (n === "adStart") dentro = true; else if (n === "adEnd") dentro = false; else if (dentro) return false; } return true; };

  // ---- ajudantes do jogo ----
  const B = (pg, f) => pg.ev("(function(){ const B = Batalha.B; return (" + f + "); })()");
  const telaAtual = (pg) => pg.ev(() => Telas.atual);
  const esperaTela = (pg, nome, ms) => pg.waitForFunction((n) => Telas.atual === n, nome, { timeout: ms || 8000 }).then(() => true, () => false);
  const perder = (pg) => pg.ev(() => { const B = Batalha.B; B.muros.forEach(function(m) { m.vivo = false; m.vida = 0; }); B.camada = 2; B.estado = "derrota"; });
  const vencer = (pg) => pg.ev(() => { const B = Batalha.B; B.fila.length = 0; B.zumbis.length = 0; B.estado = "vitoria"; });
  const pad = async (pg, n) => { await pg.ev((k) => { window.__pad.buttons[k].pressed = true; }, n); await espera(90); await pg.ev((k) => { window.__pad.buttons[k].pressed = false; }, n); await espera(110); };
  const toca = async (pg, tipo, x, y) => { if (tipo === "toque") await pg.touchscreen.tap(x, y); else await pg.mouse.click(x, y); await espera(160); };
  const centro = async (pg, sel) => { const r = await (await pg.$(sel)).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  const vaga = (pg) => pg.ev(() => { const v = Batalha.vagaLivre("atras"); return [Cena.telaX(v.x) * Visor.escala, Cena.telaY(Cena.faixaY(v.faixa ? 8 : -8)) * Visor.escala]; });
  const botaoPremiado = (pg, tela, normal) => pg.ev((a) => { const p = el(a[0]).querySelector(".premiado"), n = el(a[0]).querySelector(a[1]); const ra = p.getBoundingClientRect(), rb = n.getBoundingClientRect();
    return { visivel: !p.classList.contains("escondido") && ra.width > 0, cor: getComputedStyle(p).backgroundColor, video: !!p.querySelector(".ico-video"), normalMaior: rb.width >= ra.width - 1 && rb.height >= ra.height - 1, normalAntes: rb.top < ra.top - 1 || (Math.abs(rb.top - ra.top) < 2 && rb.left <= ra.left) }; }, [tela, normal]);
  const verde = (c) => { const m = c.match(/\d+/g).map(Number); return m[1] > m[0] + 30 && m[1] > m[2] + 30; };

  const PARTE = process.env.PARTE || "";   // PARTE=base | v15 | especiais : roda só essa parte (para rodar em paralelo); vazio = tudo
  const APARELHOS = [
    ["PC 16:9", { viewport: { width: 1280, height: 720 } }, "pc"],
    ["quadro do Poki 836x470", { viewport: { width: 836, height: 470 } }, "pc"],
    ["celular em pé", { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, "toque"],
    ["celular deitado", { viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, "toque"],
    ["tablet", { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, "toque"]
  ];
  for (const [nome, opt, tipo] of APARELHOS) {
    if (PARTE === "especiais") break;
    if (process.env.SO && nome.indexOf(process.env.SO) < 0) continue;   // SO="quadro" node ferramentas/testes/base.js : roda só os aparelhos com esse pedaço no nome
    console.log("== " + nome);
    if (PARTE === "v15") { await require("./v15.js")(abrir, opt, tipo, confere); await require("./v16.js")(abrir, opt, tipo, confere); continue; }
    // ---- quem nunca jogou: cai direto na batalha da fase 1, parada até o primeiro toque ----
    const pd = await abrir(opt, { direto: true });
    await espera(900);
    const d0 = await pd.ev(() => { const B = Batalha.B, fora = [...document.querySelectorAll("#hud .chip, #hud .btn, #painel .carta, #painel .sup, #dica")].filter((e) => { if (!e.offsetParent) return false; const r = e.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; });
      return { tela: Telas.atual, fase: Jogo.fase, espera: Jogo.espera, estado: B.estado, t: B.tBatalha, guarda: B.esquadroes.length, zumbis: B.zumbis.length, dica: el("dica").textContent === t("toque_comecar"), fora: fora.length, log: window.__poki.log.filter((n) => !/^measure/.test(n)).join(",") }; });
    confere("1ª visita: abre direto na batalha da fase 1, parada, com a guarda no muro e o aviso de tocar; sem gameplayStart", d0.tela === "jogo" && d0.fase === 1 && d0.espera && d0.estado === "batalha" && d0.t === 0 && d0.guarda === 1 && d0.zumbis === 0 && d0.dica && d0.fora === 0 && d0.log === "init,gameLoadingFinished", JSON.stringify(d0));
    await toca(pd, tipo, opt.viewport.width * 0.75, opt.viewport.height * 0.3); await espera(400);
    const d1 = await pd.ev(() => ({ espera: Jogo.espera, t: Batalha.B.tBatalha, log: window.__poki.log.filter((n) => !/^measure/.test(n)).join(",") }));
    confere("1º toque: a batalha anda e o Poki recebe gameplayStart", !d1.espera && d1.t > 0 && d1.log === "init,gameLoadingFinished,gameplayStart", JSON.stringify(d1));
    const veio = await pd.waitForFunction(() => Batalha.B.zumbis.length > 0, null, { timeout: 5000 }).then(() => true, () => false), tVeio = await pd.ev(() => Batalha.B.tBatalha);
    confere("o primeiro zumbi chega em menos de 3 s de jogo", veio && tVeio < 3, String(tVeio));
    confere("1ª visita sem erro de script", pd.erros.length === 0, pd.erros.join(" | "));
    await pd.context().close();
    const pg = await abrir(opt);
    // ---- tela e página ----
    const tela = await pg.ev(() => { const r = Visor.canvas.getBoundingClientRect(); return { cobre: Math.abs(r.width - innerWidth) < 2 && Math.abs(r.height - innerHeight) < 2, rola: document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1, ladoMenor: Math.round(Math.min(Visor.largura, Visor.altura)), toque: Visor.toque, tablet: Visor.tablet }; });
    confere("canvas cobre a tela inteira e a página não rola", tela.cobre && !tela.rola, JSON.stringify(tela));
    confere("unidades lógicas (lado menor = 720)", tela.ladoMenor === 720, tela.ladoMenor);
    confere(tipo === "toque" ? "aparelho de toque detectado" + (nome === "tablet" ? " (tablet)" : "") : "PC detectado (sem toque)", tipo === "toque" ? tela.toque && (nome !== "tablet" || tela.tablet) : !tela.toque);
    // ---- SDK: ordem no começo ----
    await espera(700);
    let log = await pg.log();
    confere("init -> gameLoadingFinished e nada de gameplayStart no menu", log[0] === "init" && log[1] === "gameLoadingFinished" && !log.includes("gameplayStart"), log.join(","));
    const mn = await pg.ev(() => { const fora = [...document.querySelectorAll("#t-menu .logo, #t-menu .btn, #t-menu .chip")].filter((e) => { const r = e.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; });
      return { tela: Telas.atual, fora: fora.length, guarda: Batalha.B.esquadroes.length, fase: el("menuFase").textContent, fonte: document.fonts.check('700 20px "Jersey 15"') }; });
    confere("abre no menu: logo e botões dentro da tela, muralha de guarda no fundo, fonte em pixel carregada", mn.tela === "menu" && mn.fora === 0 && mn.guarda === 3 && mn.fase.length > 0 && mn.fonte, JSON.stringify(mn));
    let c = await centro(pg, "#t-menu .jogar"); await toca(pg, tipo, c[0], c[1]); await espera(250);
    log = await pg.log();
    confere("Jogar -> fase 1 sem anúncio, gameplayStart, já em batalha com a guarda no muro e uma dica na tela", (await telaAtual(pg)) === "jogo" && log.join(",") === "init,gameLoadingFinished,gameplayStart" && (await B(pg, "B.estado")) === "batalha" && (await B(pg, "B.esquadroes.length")) === 1 && (await pg.ev(() => el("btnIniciar").offsetParent === null)) && (await pg.ev(() => el("dica").textContent)).length > 0, log.join(","));
    const cabe = await pg.ev(() => { const fora = [...document.querySelectorAll("#hud .chip, #hud .btn, #painel .carta, #painel .sup, #btnFuria")].filter((e) => { if (!e.offsetParent) return false; const r = e.getBoundingClientRect(); return r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; });
      const cs = [...document.querySelectorAll("#painel .carta")].map((e) => e.getBoundingClientRect()); const bf = el("btnFuria").getBoundingClientRect(); return { fora: fora.length, furia: Math.round(Math.min(bf.width, bf.height)), cartas: cs.length, menor: Math.round(Math.min.apply(null, cs.map((r) => Math.min(r.width, r.height)))), campo: Math.round(Cena.cam.area.h / Visor.altura * 100) }; });
    confere("HUD, cartas e botão do Fogo total cabem na tela; cartas com tamanho de dedo; campo com mais da metade da tela", cabe.fora === 0 && cabe.furia >= (tipo === "toque" ? 44 : 40) && cabe.cartas === 6 && cabe.menor >= (tipo === "toque" ? 40 : 34) && cabe.campo >= 55, JSON.stringify(cabe));
    // ---- montar o exército: carta + lugar marcado ----
    c = await centro(pg, "#cartas .carta"); await toca(pg, tipo, c[0], c[1]);
    log = await pg.log();
    confere("toque numa carta escolhe a carta", log[log.length - 1] === "gameplayStart" && (await pg.ev(() => Jogo._estado.sel)) === "fuzileiros", log.join(","));
    let v = await vaga(pg); await toca(pg, tipo, v[0], v[1]);
    // minério: 1500 do começo + 100 do depósito da base inicial - 200 da carta (+ o que a fábrica rendeu nesses segundos de batalha)
    const rec1 = await B(pg, "B.recursos");
    confere("toque no lugar marcado põe o esquadrão (2º: a guarda já estava lá)", (await B(pg, "B.esquadroes.length")) === 2 && rec1 >= 1400 && rec1 < 1460, await B(pg, "B.esquadroes.length + '/' + B.recursos"));
    await pg.ev(() => Jogo.acao("carta", el("cartas").children[0])); await espera(60);   // solta a carta
    if (tipo === "pc") {
      await pg.keyboard.press("Digit3"); await espera(80); await pg.keyboard.down("Enter"); await espera(90); await pg.keyboard.up("Enter"); await espera(120);
      confere("teclado: 3 escolhe a carta e Enter põe no campo", (await B(pg, "B.esquadroes.length")) === 3, await B(pg, "B.esquadroes.length"));
      await pg.keyboard.press("Digit3"); await espera(60);
      const prevenido = await pg.ev(() => { const r = {}; ["ArrowDown", " "].forEach((k) => { const e = new KeyboardEvent("keydown", { key: k, code: k === " " ? "Space" : k, bubbles: true, cancelable: true }); window.dispatchEvent(e); r[k] = e.defaultPrevented; window.dispatchEvent(new KeyboardEvent("keyup", { key: k, code: k === " " ? "Space" : k, bubbles: true })); }); const w = new WheelEvent("wheel", { deltaY: 100, cancelable: true }); window.dispatchEvent(w); r.roda = w.defaultPrevented; return r; });
      confere("setas, espaço e roda do mouse não rolam a página de fora", prevenido.ArrowDown && prevenido[" "] && prevenido.roda, JSON.stringify(prevenido));
    }
    // controle de videogame (em todos os aparelhos: o Poki tem gente jogando com controle no PC e na TV)
    const n0 = await B(pg, "B.esquadroes.length");
    await pad(pg, 13); await pad(pg, 0); await pad(pg, 1);
    confere("controle: direcional escolhe a carta e A põe no campo", (await B(pg, "B.esquadroes.length")) === n0 + 1, n0 + " -> " + await B(pg, "B.esquadroes.length"));
    // arrastar o campo rola a câmera
    const cam0 = await pg.ev(() => Cena.cam.x);
    if (tipo === "pc") { await pg.mouse.move(opt.viewport.width * 0.7, opt.viewport.height * 0.2); await pg.mouse.down(); await pg.mouse.move(opt.viewport.width * 0.3, opt.viewport.height * 0.2, { steps: 6 }); await pg.mouse.up(); }
    else { const s = await pg.context().newCDPSession(pg), y = opt.viewport.height * 0.2, w = opt.viewport.width;
      await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: w * 0.7, y: y, id: 7 }] });
      for (let k = 1; k <= 6; k++) { await s.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: w * (0.7 - k * 0.07), y: y, id: 7 }] }); await espera(30); }
      await s.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    await espera(150);
    confere("arrastar o campo rola a câmera", (await pg.ev(() => Cena.cam.x)) > cam0 + 20, Math.round(cam0) + " -> " + Math.round(await pg.ev(() => Cena.cam.x)));
    // ---- a batalha já está valendo desde o toque em Jogar ----
    confere("sem botão Começar: a batalha já está andando", (await B(pg, "B.estado")) === "batalha" && (await B(pg, "B.tBatalha")) > 0 && (await pg.ev(() => el("btnIniciar").offsetParent === null)));
    // ---- FOGO TOTAL: vazio avisa como encher; cheio pisca; o toque dispara ----
    await pg.ev(() => { Jogo._estado.sel = null; Jogo._estado.selI = -1; Cena.marcarVagas = null; Batalha.B.furia.v = 0.3; });   // sem carta na mão: o toque no campo é do morteiro
    c = await centro(pg, "#btnFuria"); await toca(pg, tipo, c[0], c[1]);
    const fu0 = await pg.ev(() => ({ t: Batalha.B.furia.t, dica: el("dica").textContent === t("furia_dica"), pronto: el("btnFuria").classList.contains("pronto") }));
    confere("Fogo total vazio: o botão não dispara e a dica explica como encher", fu0.t === 0 && fu0.dica && !fu0.pronto, JSON.stringify(fu0));
    await pg.ev(() => { Batalha.B.furia.v = 1; }); await espera(150);
    const fu1 = await pg.ev(() => el("btnFuria").classList.contains("pronto"));
    await toca(pg, tipo, c[0], c[1]);
    const fu2 = await pg.ev(() => ({ t: Batalha.B.furia.t, v: Batalha.B.furia.v, usos: Batalha.B.furia.usos, aceso: el("btnFuria").classList.contains("aceso") }));
    confere("Fogo total cheio: o botão pisca e o toque dispara", fu1 && fu2.t > 0 && fu2.v === 0 && fu2.usos === 1, JSON.stringify(fu2));
    if (tipo === "pc") { await pg.ev(() => { Batalha.B.furia.t = 0; Batalha.B.furia.v = 1; }); await pg.keyboard.press("g"); await espera(120); confere("teclado: G dispara o Fogo total", (await B(pg, "B.furia.usos")) === 2); }
    await pg.ev(() => { Batalha.B.furia.t = 0; Batalha.B.furia.v = 0; });
    // ---- barra de ouro da fábrica: tocar nela recolhe ----
    const ouro = await pg.ev(() => { const B = Batalha.B, f = B.fabricas[0]; f.carga = 1; Cena.cam.auto = false; Cena.olhar(f.x, true); return null; }); await espera(250);
    const pto = await pg.ev(() => { const f = Batalha.B.fabricas[0]; return [Cena.telaX(f.x) * Visor.escala, Cena.telaY(Cena.pisoSub() - 104) * Visor.escala, Math.floor(Batalha.B.recursos), Batalha.B.morteiro.tiros, Batalha.B.coletas || 0, MUNDO.coleta.valor]; });
    await toca(pg, tipo, pto[0], pto[1]);
    const col = await pg.ev(() => ({ carga: Batalha.B.fabricas[0].carga, rec: Math.floor(Batalha.B.recursos), coletas: Batalha.B.coletas || 0, tiros: Batalha.B.morteiro.tiros }));
    confere("tocar na barra de ouro recolhe o minério (e não gasta o morteiro)", col.carga < 0.2 && col.coletas === pto[4] + 1 && col.rec >= pto[2] + pto[5] && col.tiros === pto[3], JSON.stringify(col) + " antes " + pto[2]);
    if (tipo === "pc") { await pg.ev(() => { Batalha.B.fabricas[0].carga = 1; }); await pg.keyboard.press("c"); await espera(120); confere("teclado: C recolhe as barras prontas", (await B(pg, "B.coletas")) === pto[4] + 2); }
    // ---- morteiro: tocar no campo dos zumbis atira uma granada ali; logo em seguida ainda está recarregando ----
    await pg.ev(() => { Cena.cam.auto = true; Cena.cam.livre = 0; }); await espera(700);
    const alvo = await pg.ev(() => { const x = Batalha.muroFrente().x + 180; return [Cena.telaX(x) * Visor.escala, Cena.telaY(Cena.faixaY(0) - 20) * Visor.escala, x]; });
    await toca(pg, tipo, alvo[0], alvo[1]);
    const mt = await pg.ev(() => ({ tiros: Batalha.B.morteiro.tiros, cd: Batalha.B.morteiro.cd, voo: Batalha.B.voos.filter((v) => v.tipo === "morteiro").map((v) => Math.round(v.para.x))[0] }));
    confere("tocar no campo atira o morteiro onde tocou", mt.tiros === 1 && mt.cd > 0 && Math.abs((mt.voo || 0) - alvo[2]) < 30, JSON.stringify(mt) + " alvo " + Math.round(alvo[2]));
    await toca(pg, tipo, alvo[0], alvo[1]);
    confere("morteiro recarregando não atira de novo", (await B(pg, "B.morteiro.tiros")) === 1);
    // ---- RTS DE LADO: minimapa, arrastar a tropa para o campo e botão ATACAR / RECUAR ----
    const mm = await pg.ev(() => { const r = Visor.canvas.getBoundingClientRect(), pts = []; for (let y = 0; y < 240; y += 2) for (let x = 2; x < r.width; x += 4) { const l = Visor.paraLogico(r.left + x, r.top + y); if (Cena.mapaEm(l.x, l.y) !== null) pts.push([r.left + x, r.top + y]); }
      if (!pts.length) return null; const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]), bs = [...document.querySelectorAll("#hud button")].map((b) => b.getBoundingClientRect());
      return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), largura: innerWidth, botoes: Math.max(...bs.map((b) => b.bottom)), esqBotoes: Math.min(...bs.map((b) => b.left)), ninho: Batalha.B.ninhos[0].x, cam: Cena.cam.x, vw: Cena.cam.vw }; });
    const livreMapa = !!mm && (mm.x1 < mm.esqBotoes - 8 || mm.y0 >= mm.botoes + 2);   // o toque no minimapa não pode cair nos botões de cima
    confere("RTS: minimapa aparece na batalha, dentro da tela e longe dos botões de cima", !!mm && mm.x0 >= 0 && mm.x1 <= mm.largura && mm.x1 - mm.x0 > mm.largura * 0.35 && livreMapa, JSON.stringify(mm));
    if (mm) {
      const myM = (mm.y0 + mm.y1) / 2;
      await toca(pg, tipo, mm.x0 + (mm.x1 - mm.x0) * 0.04, myM); await espera(450);
      const camE = await pg.ev(() => Cena.cam.x);
      const xN = await pg.ev(() => { const r = Visor.canvas.getBoundingClientRect(), n = Batalha.B.ninhos[0].x; let m = null, d = 1e9; for (let x = 2; x < r.width; x += 2) { const l = Visor.paraLogico(r.left + x, 0), w = Cena.mapaEm(l.x, Cena.cam.mapaY + 2); if (w !== null && Math.abs(w - n) < d) { d = Math.abs(w - n); m = r.left + x; } } return m; });
      await toca(pg, tipo, xN, myM);
      for (let k = 0; k < 25; k++) { await espera(120); if (await pg.ev(() => Math.abs(Cena.cam.x - Cena.cam.alvoX) < 2)) break; }   // espera a câmera chegar (em tela grande ela demora mais)
      const camN = await pg.ev(() => ({ x: Cena.cam.x, vw: Cena.cam.vw, n: Batalha.B.ninhos[0].x, tiros: Batalha.B.morteiro.tiros }));
      confere("RTS: tocar no minimapa leva a câmera para lá (base e depois o ninho) sem gastar o morteiro", camE < mm.cam - 200 && camN.n > camN.x + 20 && camN.n < camN.x + camN.vw - 20 && camN.tiros === 1, Math.round(mm.cam) + " -> " + Math.round(camE) + " -> " + JSON.stringify(camN));
      await pg.ev(() => { Cena.cam.livre = 0; }); await espera(1700);   // a câmera volta para o muro e para (senão a tropa escapa do dedo)
    }
    // arrastar um esquadrão para a frente do muro: ele recebe a ordem de ir para aquele ponto
    const dr = await pg.ev(() => { const B = Batalha.B, r = Visor.canvas.getBoundingClientRect(), W = innerWidth; let m = null;
      B.esquadroes.filter(Batalha.movel).forEach((e) => e.membros.forEach((mb) => { if (!mb.vivo) return; const lx = Cena.telaX(e.x + mb.dx), ly = Cena.telaY(Cena.faixaY(mb.p) - 40), cx = r.left + lx * Visor.escala, cy = r.top + ly * Visor.escala; const pego = Cena.esquadraoEm(lx, ly); if (cx > 24 && cx < W * 0.85 && pego === e && (!m || cx > m.x)) m = { x: cx, y: cy, uid: e.uid }; }));
      if (!m) return null; const destino = Batalha.muroFrente().x + 150; m.x2 = Math.min(W * 0.86, r.left + Cena.telaX(destino) * Visor.escala); m.ordens = B.ordens; m.muro = Batalha.muroFrente().x; return m; });
    confere("RTS: tem esquadrão ao alcance do dedo para arrastar", !!dr, JSON.stringify(dr));
    if (dr) {
      let meio = null;
      if (tipo === "pc") { await pg.mouse.move(dr.x, dr.y); await pg.mouse.down(); await pg.mouse.move(dr.x2, dr.y, { steps: 8 }); await espera(120); meio = await pg.ev(() => !!Cena.ordemEm && !Cena.marcarVagas); await pg.mouse.up(); }
      else { const s = await pg.context().newCDPSession(pg);
        await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: Math.round(dr.x), y: Math.round(dr.y), id: 9 }] });
        for (let k = 1; k <= 8; k++) { await s.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: Math.round(dr.x + (dr.x2 - dr.x) * k / 8), y: Math.round(dr.y), id: 9 }] }); await espera(30); }
        await espera(120); meio = await pg.ev(() => !!Cena.ordemEm && !Cena.marcarVagas);
        await s.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
      await espera(250);
      const od = await pg.ev((uid) => { const B = Batalha.B, e = B.esquadroes.filter((x) => x.uid === uid)[0]; return e ? { ordem: e.ordem, alvo: Math.round(e.alvoX - Batalha.muroFrente().x), ordens: B.ordens, marca: !!Cena.ordemEm } : null; }, dr.uid);
      confere("RTS: arrastar o esquadrão para o campo mostra o destino e dá a ordem de ir para lá", meio === true && !!od && od.ordem === "ponto" && od.alvo > 40 && od.alvo < 260 && od.ordens === dr.ordens + 1 && !od.marca, JSON.stringify(od) + " meio " + meio);
    }
    // botão ATACAR / RECUAR (ao lado do Fogo total)
    const bp = await pg.ev(() => { const b = el("btnPostura"), r = b.getBoundingClientRect(), f = el("btnFuria").getBoundingClientRect(), tx = el("txtPostura"); return { vis: b.offsetParent !== null, l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, fl: f.left, cabe: tx.scrollWidth <= tx.clientWidth + 1, txt: tx.textContent === t("btn_atacar"), W: innerWidth, H: innerHeight }; });
    confere("RTS: botão ATACAR cabe na tela, tem tamanho de dedo, não encosta no Fogo total e o texto cabe", bp.vis && bp.l >= 0 && bp.r <= bp.fl + 1 && bp.b <= bp.H && bp.w >= (tipo === "toque" ? 44 : 40) && bp.cabe && bp.txt, JSON.stringify(bp));
    c = await centro(pg, "#btnPostura"); await toca(pg, tipo, c[0], c[1]); await espera(200);
    const pa = await pg.ev(() => ({ p: Batalha.B.postura, ordens: Batalha.B.esquadroes.filter(Batalha.movel).map((e) => e.ordem).join(","), cls: el("btnPostura").classList.contains("atacando"), txt: el("txtPostura").textContent === t("btn_recuar"), cabe: el("txtPostura").scrollWidth <= el("txtPostura").clientWidth + 1 }));
    confere("RTS: tocar em ATACAR manda toda a tropa que anda para o ataque (o botão vira RECUAR)", pa.p === "atacar" && /^(atacar,?)+$/.test(pa.ordens) && pa.cls && pa.txt && pa.cabe, JSON.stringify(pa));
    c = await centro(pg, "#btnPostura"); await toca(pg, tipo, c[0], c[1]); await espera(200);
    const pdf = await pg.ev(() => ({ p: Batalha.B.postura, ordens: Batalha.B.esquadroes.filter(Batalha.movel).map((e) => e.ordem).join(","), casa: Batalha.B.esquadroes.filter(Batalha.movel).every((e) => e.alvoX < Batalha.muroFrente().x || e.lugar === "frente") }));
    confere("RTS: tocar em RECUAR chama todo mundo de volta para trás do muro", pdf.p === "defender" && /^(casa,?)+$/.test(pdf.ordens) && pdf.casa, JSON.stringify(pdf));
    if (tipo === "pc") { await pg.keyboard.press("t"); await espera(120); const k1 = await B(pg, "B.postura"); await pg.keyboard.press("t"); await espera(120); confere("teclado: T alterna ATACAR / RECUAR", k1 === "atacar" && (await B(pg, "B.postura")) === "defender", k1); }
    // ---- FORMAÇÕES na batalha: botão ao lado do ATACAR (troca entre as 3 salvas) e a barra de cima contando ninhos derrubados ----
    const bf = await pg.ev(() => { const b = el("btnForma"), r = b.getBoundingClientRect(), p = el("btnPostura").getBoundingClientRect(), Bb = Batalha.B; return { vis: b.offsetParent !== null, l: r.left, r: r.right, b: r.bottom, w: Math.round(r.width), h: Math.round(r.height), pl: p.left, n: el("txtForma").textContent, forma: Bb.formaN, hud: el("hudOndaTxt").textContent, esperado: Bb.ninhosMortos + "/" + Bb.ninhos.length, ninhos: document.querySelector(".ondas").classList.contains("ninhos"), H: innerHeight }; });
    confere("formação: botão na batalha cabe na tela, tem tamanho de dedo e não encosta no ATACAR; a barra de cima conta os ninhos", bf.vis && bf.l >= 0 && bf.r <= bf.pl + 1 && bf.b <= bf.H && Math.min(bf.w, bf.h) >= (tipo === "toque" ? 44 : 40) && bf.n === String(bf.forma) && bf.ninhos && bf.hud === bf.esperado, JSON.stringify(bf));
    c = await centro(pg, "#btnForma"); await toca(pg, tipo, c[0], c[1]); await espera(200);
    const bf2 = await pg.ev(() => ({ n: el("txtForma").textContent, forma: Batalha.B.formaN, salvo: Progresso.d.forma + 1, igual: Batalha.B.forma === Progresso.formaAtiva() }));
    confere("formação: tocar no botão passa para a próxima formação salva e ela já vale na batalha", bf2.forma === bf.forma % 3 + 1 && bf2.n === String(bf2.forma) && bf2.salvo === bf2.forma && bf2.igual, JSON.stringify(bf2));
    if (tipo === "pc") { await pg.keyboard.press("y"); await espera(150); const k2 = await B(pg, "B.formaN"); confere("teclado: Y troca de formação", k2 === bf2.forma % 3 + 1, String(k2)); }
    await pg.ev(() => { Progresso.escolherForma(0); Jogo.formaMudou(); });
    await pg.ev(() => { Cena.cam.livre = 0; }); await espera(500);
    // ---- defesa das fábricas: botão da sentinela, toque no túnel (sem botão por cima dele) e teclas ----
    await pg.ev(() => { const Bb = Batalha.B; Bb.recursos = 3000; Bb.zumbis.forEach((z) => { z.vivo = false; }); Bb.fila.forEach((f) => { f.t += 90; }); Bb.galeria.cd = 0; Cena.cam.livre = 0; }); await espera(400);
    const gd = await pg.ev(() => { const b = el("btnGuarda"), r = b.getBoundingClientRect(), f = el("btnFabrica").getBoundingClientRect(); return { vis: b.offsetParent !== null, l: r.left, r: r.right, b: r.bottom, w: Math.round(r.width), h: Math.round(r.height), fr: f.right, W: innerWidth, H: innerHeight, custo: el("guardaCusto").textContent, precos: MUNDO.guarda.custo, n: Batalha.B.guardas.length }; });
    confere("sentinela: botão ao lado da fábrica, cabe na tela, tem tamanho de dedo e mostra o preço", gd.vis && gd.l >= gd.fr - 1 && gd.r <= gd.W && gd.b <= gd.H && Math.min(gd.w, gd.h) >= (tipo === "toque" ? 44 : 40) && gd.custo === String(gd.precos[0]) && gd.n === 0, JSON.stringify(gd));
    c = await centro(pg, "#btnGuarda"); await toca(pg, tipo, c[0], c[1]); await espera(250);
    const gd2 = await pg.ev(() => ({ n: Batalha.B.guardas.length, custo: el("guardaCusto").textContent, rec: Batalha.B.recursos }));
    confere("sentinela: um toque compra, desconta o minério e o botão passa ao preço da próxima", gd2.n === 1 && gd2.custo === String(gd.precos[1]) && gd2.rec < 3000 - gd.precos[0] + 60, JSON.stringify(gd2));
    const tn = await pg.ev(() => { const Bb = Batalha.B, wx = Batalha.portaGaleria() + 105, z = Batalha.criarZumbi("z_toupeira", wx, 0); z.vida = z.max = 9000; z.d = Object.assign({}, z.d, { vel: 0 }); window.__cav = z; Bb.guardas.length = 0;
      const r = el("cv").getBoundingClientRect(), lx = Cena.telaX(wx), ly = Cena.telaY(Cena.pisoSub() - 16), x = r.left + lx * Visor.escala, y = r.top + ly * Visor.escala, e = document.elementFromPoint(x, y);
      return { x: x, y: y, livre: !e || !e.closest("button, .carta, .sup"), em: Cena.galeriaEm(lx, ly), rua: Cena.galeriaEm(lx, Cena.telaY(Cena.faixaY(0) - 20)), tiros: Bb.galeria.tiros }; });
    await espera(250);
    confere("túnel: cavador a caminho mostra a dica de tocar nele", await pg.ev(() => el("dica").textContent === t("guia_cavador")), await pg.ev(() => el("dica").textContent));
    await toca(pg, tipo, tn.x, tn.y); await espera(250);
    const tn2 = await pg.ev(() => ({ tiros: Batalha.B.galeria.tiros, vida: window.__cav.vida, pronta: Batalha.galeriaPronta() }));
    confere("túnel: o cavador aparece sem botão por cima e um toque nele detona a carga (só no túnel, não na rua)", tn.livre && tn.em && !tn.rua && tn2.tiros === tn.tiros + 1 && tn2.vida < 9000 && !tn2.pronta, JSON.stringify([tn, tn2]));
    if (tipo === "pc") {
      await pg.ev(() => { Batalha.B.galeria.cd = 0; Batalha.B.recursos = 3000; }); const v0 = await pg.ev(() => window.__cav.vida);
      await pg.keyboard.press("x"); await espera(150); await pg.keyboard.press("z"); await espera(150);
      const tk = await pg.ev(() => ({ vida: window.__cav.vida, n: Batalha.B.guardas.length }));
      confere("teclado: X detona a carga no cavador mais perto e Z compra a sentinela", tk.vida < v0 && tk.n === 1, JSON.stringify(tk));
    }
    await pg.ev(() => { const Bb = Batalha.B; window.__cav.vivo = false; Bb.recursos = 3000; while (Batalha.comprarGuarda()) { /* compra todas */ } }); await espera(250);
    confere("sentinela: com as 3 compradas o botão some", await pg.ev(() => Batalha.B.guardas.length === 3 && el("btnGuarda").offsetParent === null));
    await pg.ev(() => { Batalha.B.guardas.length = 0; Cena.cam.livre = 0; }); await espera(300);
    // ---- clima (céu, luz, chuva: um por fase) e música da batalha ----
    const amb = await pg.ev(() => ({ climas: FASES.every((f) => !!Cena.CLIMAS[f.clima]), ceus: Object.keys(Cena.CLIMAS).every((k) => !!Cena.IMG[Cena.CLIMAS[k].ceu]), musica: Musica.nome, nivel: Musica.nivel }));
    confere("toda fase tem clima e o céu de cada clima carregou", amb.climas && amb.ceus, JSON.stringify(amb));
    confere("na batalha toca a trilha de batalha", amb.musica === "batalha" && amb.nivel >= 1, JSON.stringify(amb));
    // ---- pausa (Start do controle) e volta (com intervalo comercial) ----
    await pad(pg, 9);
    log = await pg.log();
    confere("Start do controle pausa -> gameplayStop", (await telaAtual(pg)) === "pausa" && log[log.length - 1] === "gameplayStop", log.slice(-3).join(","));
    const tp = await B(pg, "B.tBatalha"); await espera(300);
    confere("na pausa a batalha para", (await B(pg, "B.tBatalha")) === tp);
    await pad(pg, 13); await pad(pg, 0);
    const pf = await pg.ev(() => ({ tela: Telas.atual, pecas: document.querySelectorAll("#formaGrade .formaPeca").length, cabe: el("t-forma").querySelector(".caixa").getBoundingClientRect().bottom <= innerHeight + 1 }));
    confere("controle navega nos menus (abriu as formações pela pausa, com as peças e cabendo na tela)", pf.tela === "forma" && pf.pecas >= 1 && pf.cabe, JSON.stringify(pf));
    await pad(pg, 1);
    confere("B volta para a pausa", (await telaAtual(pg)) === "pausa");
    await pg.ev(() => { el("t-pausa").querySelector('[data-acao="config"]').focus(); }); await pad(pg, 0);
    confere("controle abre as configurações pela pausa", (await telaAtual(pg)) === "config");
    await pad(pg, 1);
    confere("B volta das configurações para a pausa", (await telaAtual(pg)) === "pausa");
    await pg.ev(() => Telas.acao("continuar")); await espera(150);
    const noAnuncio = await pg.ev(() => ({ aberto: Poki.anuncioAberto, bloqueado: Entrada.bloqueado, calado: Som.calado }));
    const ta = await B(pg, "B.tBatalha"); await espera(100); const tb = await B(pg, "B.tBatalha");
    confere("no anúncio: entrada desligada, som calado, jogo parado", noAnuncio.aberto && noAnuncio.bloqueado && noAnuncio.calado && ta === tb, JSON.stringify(noAnuncio));
    await espera(900);
    log = await pg.log();
    let fimLog = log.slice(log.lastIndexOf("gameplayStop"));
    confere("continuar: gameplayStop -> commercialBreak -> gameplayStart", fimLog.join(",") === "gameplayStop,commercialBreak,adStart,adEnd,gameplayStart", fimLog.join(","));
    // ---- derrota, continuar com vídeo, tentar de novo ----
    await perder(pg);
    confere("muralha caiu -> tela de resultado e gameplayStop", (await esperaTela(pg, "resultado")) && (await pg.log()).slice(-1)[0] === "gameplayStop");
    let botao = await botaoPremiado(pg, "t-resultado", '[data-acao="denovo"]');
    confere("botão premiado: visível, com ícone de vídeo, não verde; normal do mesmo tamanho, ao lado/acima", botao.visivel && botao.video && !verde(botao.cor) && botao.normalMaior && botao.normalAntes, JSON.stringify(botao));
    await pg.ev(() => Telas.acao("reviver", el("t-resultado").querySelector(".premiado"))); await espera(1000);
    log = await pg.log();
    const rev = log.slice(log.lastIndexOf("rewardedBreak") - 1);
    confere("continuar com vídeo: gameplayStop -> rewardedBreak -> gameplayStart (sem intervalo comercial) e o muro volta", rev.join(",") === "gameplayStop,rewardedBreak,adStart,adEnd,gameplayStart" && (await telaAtual(pg)) === "jogo" && (await B(pg, "B.estado")) === "batalha", rev.join(","));
    await perder(pg); await esperaTela(pg, "resultado");
    confere("só dá para continuar uma vez por batalha", (await telaAtual(pg)) === "resultado" && await pg.ev(() => el("t-resultado").querySelector(".premiado").classList.contains("escondido")));
    await pg.ev(() => Telas.acao("denovo")); await espera(1000);
    log = await pg.log();
    confere("tentar de novo: commercialBreak -> gameplayStart, de volta à batalha com a guarda no muro", log.slice(-4).join(",") === "commercialBreak,adStart,adEnd,gameplayStart" && (await B(pg, "B.estado")) === "batalha" && (await B(pg, "B.esquadroes.length")) === 1, log.slice(-4).join(","));
    // ---- vitória, caixa de cartas, próxima fase ----
    await pg.ev(() => { Jogo.jogar("fuzileiros"); Jogo.acao("iniciar"); }); await espera(200); await vencer(pg);
    confere("vitória -> resultado com 3 estrelas e gameplayStop", (await esperaTela(pg, "resultado")) && (await pg.ev(() => el("resEstrelas").querySelectorAll(".cheia").length)) === 3 && (await pg.log()).slice(-1)[0] === "gameplayStop");
    confere("vitória salva: fase 2 liberada, moedas e 1 caixa", await pg.ev(() => Save.dados.fase === 2 && Save.dados.moedas > 0 && Save.dados.caixas === 1 && Save.dados.estrelas[1] === 3));
    c = await centro(pg, '#t-resultado [data-acao="caixa"]'); await toca(pg, tipo, c[0], c[1]); await espera(900);
    const cx = await pg.ev(() => ({ tela: Telas.atual, premios: el("caixaPremios").children.length, caixas: Save.dados.caixas, fora: [...document.querySelectorAll("#t-caixa .premio, #t-caixa .btn")].filter((e) => { const r = e.getBoundingClientRect(), k = el("t-caixa").querySelector(".caixa").getBoundingClientRect(); return e.offsetParent && (r.left < k.left - 1 || r.right > k.right + 1 || r.bottom > innerHeight + 1); }).length }));
    confere("caixa aberta: 3 prêmios, tudo dentro da tela", cx.tela === "caixa" && cx.premios === 3 && cx.caixas === 0 && cx.fora === 0, JSON.stringify(cx));
    botao = await botaoPremiado(pg, "t-caixa", '[data-acao="seguir"]');
    confere("caixa extra por vídeo: botão premiado certo e o normal ao lado/acima", botao.visivel && botao.video && !verde(botao.cor) && botao.normalMaior && botao.normalAntes, JSON.stringify(botao));
    await pg.ev(() => Telas.acao("maisUma", el("caixaMais")));
    for (let k = 0; k < 30; k++) { await espera(200); log = await pg.log(); if (log[log.length - 1] === "adEnd") break; }   // espera o vídeo de mentira acabar (aparelho lento demora mais)
    await espera(300); log = await pg.log();
    confere("caixa extra: rewardedBreak sem gameplayStart, mais 3 prêmios e o botão some", log.slice(-3).join(",") === "rewardedBreak,adStart,adEnd" && (await telaAtual(pg)) === "caixa" && await pg.ev(() => el("caixaPremios").children.length === 3 && el("caixaMais").classList.contains("escondido")), log.slice(-3).join(","));
    // o menu é a passagem entre as batalhas: a caixa volta para ele (sem anúncio), com o Jogar já na fase seguinte e o aviso de carta nova
    const nLog = (await pg.log()).length;
    c = await centro(pg, '#t-caixa [data-acao="seguir"]'); await toca(pg, tipo, c[0], c[1]); await espera(600);
    const mnC = await pg.ev(() => ({ tela: Telas.atual, fase: el("menuFase").textContent, aviso: el("menuDeck").classList.contains("aviso"), botao: el("caixaSeguir").textContent === t("continuar") }));
    confere("depois da caixa vem o menu (sem anúncio): Jogar na fase 2 e aviso de novidade no botão Cartas", mnC.tela === "menu" && /2/.test(mnC.fase) && mnC.aviso && mnC.botao && (await pg.log()).length === nLog, JSON.stringify(mnC));
    c = await centro(pg, '#t-menu [data-acao="deck"]'); await toca(pg, tipo, c[0], c[1]); await espera(300);
    await pg.ev(() => Telas.voltar()); await espera(300);
    confere("abrir as cartas apaga o aviso do botão", await pg.ev(() => Telas.atual === "menu" && !el("menuDeck").classList.contains("aviso")));
    c = await centro(pg, '#t-menu [data-acao="jogar"]'); await toca(pg, tipo, c[0], c[1]); await espera(1000);
    log = await pg.log();
    confere("Jogar no menu: commercialBreak -> gameplayStart na fase 2", log.slice(-4).join(",") === "commercialBreak,adStart,adEnd,gameplayStart" && (await pg.ev(() => Jogo.fase)) === 2, log.slice(-4).join(","));
    // ---- mapa e cartas ----
    await pad(pg, 9); await pg.ev(() => Telas.acao("menu")); await espera(150);
    confere("pausa -> menu (sem anúncio)", (await telaAtual(pg)) === "menu" && (await pg.log()).slice(-1)[0] === "gameplayStop");
    // ---- Base: 4 lugares, 6 construções, pintura e luz; o que não foi comprado pede dois toques (preço, depois compra) ----
    c = await centro(pg, '#t-menu [data-acao="base"]'); await toca(pg, tipo, c[0], c[1]); await espera(250);
    const bs = await pg.ev(() => {
      const s = Progresso.d, b = s.base, moedas0 = s.moedas, o = { tela: Telas.atual }, clica = (sel) => el("t-base").querySelector(sel).click();
      const r = el("t-base").querySelector(".caixa").getBoundingClientRect(), cv = el("baseTela");
      o.botoes = [el("baseLugares"), el("baseObras"), el("basePinturas"), el("baseLuzes")].map((e) => e.children.length).join("/");
      o.cabe = r.top >= -1 && r.left >= -1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1;
      o.menor = Math.round(Math.min.apply(null, [...el("t-base").querySelectorAll("button")].map((x) => { const q = x.getBoundingClientRect(); return Math.min(q.width, q.height); })));
      o.pintado = (function() { const d = cv.getContext("2d").getImageData(0, 0, cv.width, cv.height).data, cores = {}; for (let i = 0; i < d.length; i += 4 * 97) cores[d[i] + "," + d[i + 1] + "," + d[i + 2]] = 1; return Object.keys(cores).length > 12; })();
      o.padrao = b.lugares.join(",") + " " + b.pintura + " " + b.luz;
      s.moedas = 0; clica('.lugar[data-i="1"]'); clica('[data-acao="obra"][data-id="antena"]'); o.semMoeda = b.lugares[1] + " " + !b.obras.antena;
      s.moedas = 1000; clica('[data-acao="obra"][data-id="antena"]'); o.primeiro = b.lugares[1] + " " + s.moedas;
      clica('[data-acao="obra"][data-id="antena"]'); o.comprou = b.lugares[1] + " " + s.moedas;
      clica('.lugar[data-i="2"]'); clica('[data-acao="obra"][data-id="antena"]'); clica('.lugar[data-i="3"]'); clica('[data-acao="obra"][data-id="antena"]'); o.max = b.lugares.join(",") + " " + s.moedas;
      clica('[data-acao="pintura"][data-id="aco"]'); o.ver = b.pintura + " " + s.moedas; clica('[data-acao="pintura"][data-id="aco"]');
      clica('[data-acao="luz"][data-id="gelo"]'); clica('[data-acao="luz"][data-id="gelo"]'); o.visual = b.pintura + " " + b.luz + " " + s.moedas;
      const bn = Progresso.bonusBase(); o.bonus = [bn.recursos, bn.muro, bn.morteiro, bn.apoio.toFixed(2), bn.renda, bn.cura].join("/");
      o.salvo = JSON.stringify(Save.dados.base.lugares) === JSON.stringify(b.lugares) && Save.dados.base.pintura === "aco";
      // volta à base inicial para o resto do teste valer como antes
      s.moedas = moedas0; b.lugares = BASE_PADRAO.lugares.slice(); b.pintura = BASE_PADRAO.pintura; b.luz = BASE_PADRAO.luz; delete b.obras.antena; delete b.pinturas.aco; delete b.luzes.gelo; Cena.montarBase(b); Save.salvar();
      return o;
    });
    confere("base: a tela abre do menu, cabe na tela, com 4 lugares, 6 construções, 4 pinturas e 4 luzes, e a vitrine desenhada", bs.tela === "base" && bs.botoes === "4/6/4/4" && bs.cabe && bs.menor >= 34 && bs.pintado && bs.padrao === "tenda,caixas,holofote,torre oliva ambar", JSON.stringify(bs));
    confere("base: sem moeda não compra; com moeda o 1º toque só mostra o preço e o 2º compra e põe no lugar; no máximo 2 iguais", bs.semMoeda === "caixas true" && bs.primeiro === "caixas 1000" && bs.comprou === "antena 600" && bs.max === "tenda,antena,antena,torre 600", JSON.stringify(bs));
    confere("base: pintura e luz se experimentam antes, compram no 2º toque e ficam salvas; os bônus saem das construções postas", bs.ver === "oliva 600" && bs.visual === "aco gelo 200" && bs.bonus === "0/0.05/0/0.16/0/0.005" && bs.salvo, JSON.stringify(bs));
    await pg.ev(() => Telas.acao("voltar")); await espera(150);
    confere("base -> voltar cai no menu", (await telaAtual(pg)) === "menu");
    // ---- TRILHA DAS FASES: os 10 lugares em zigue-zague; tocar numa fase aberta mostra a FICHA dela (ameaças, quem vem, deck, prêmio) ----
    await pg.ev(() => Telas.acao("mapa")); await espera(250);
    const mp = await pg.ev(() => { const r = el("trilhaRola").getBoundingClientRect(), a = document.querySelector("#mapaFases .no.atual").getBoundingClientRect(), tr = document.querySelector("#mapaFases .no.trancada");
      tr.click();   // fase trancada: o toque não abre nada
      return { tela: Telas.atual, fases: el("mapaFases").children.length, abertas: el("mapaFases").querySelectorAll(".no:not(.trancada)").length, trancadasMortas: [...el("mapaFases").querySelectorAll(".no.trancada")].every((b) => b.disabled),
        linha: !!el("trilhaLinha") && el("trilhaLinha").querySelectorAll("polyline").length === 2, aVista: a.left >= r.left - 1 && a.right <= r.right + 1 && a.top >= r.top - 1 && a.bottom <= r.bottom + 1, nomes: [...document.querySelectorAll("#mapaFases .placa")].filter((p) => p.textContent.length > 1).length }; });
    confere("trilha: 20 fases com nome, 2 abertas, as trancadas não abrem, a linha desenhada e a fase da vez à vista", mp.tela === "mapa" && mp.fases === 20 && mp.abertas === 2 && mp.trancadasMortas && mp.linha && mp.aVista && mp.nomes === 20, JSON.stringify(mp));
    c = await centro(pg, "#mapaFases .no.atual"); await toca(pg, tipo, c[0], c[1]); await espera(300);
    const fi = await pg.ev(() => { const cx = el("t-ficha").querySelector(".caixa"), r = cx.getBoundingClientRect(), fora = [...el("t-ficha").querySelectorAll(".btn")].filter((b) => { const q = b.getBoundingClientRect(); return q.left < -1 || q.top < -1 || q.right > innerWidth + 1 || q.bottom > innerHeight + 1; }).length;
      return { tela: Telas.atual, titulo: el("fichaTitulo").textContent, ameacas: el("fichaAm").querySelectorAll(".am").length, esperadas: ameacasDaFase(FASES[1]).length, zumbis: el("fichaZumbis").querySelectorAll(".retrato").length, deck: el("fichaDeck").querySelectorAll(".mini").length, tem: Save.dados.deck.length + Save.dados.supDeck.length,
        cobre: el("fichaCobre").textContent.length > 4, premio: el("fichaPremio").children.length, cabe: r.top >= -1 && r.bottom <= innerHeight + 1 && cx.scrollHeight <= cx.clientHeight + 1, fora: fora }; });
    confere("ficha da fase: nome, ameaças, quem vem, o deck do jogador e o prêmio, tudo cabendo sem rolar", fi.tela === "ficha" && /2/.test(fi.titulo) && fi.ameacas === fi.esperadas && fi.ameacas >= 1 && fi.zumbis >= 1 && fi.deck === fi.tem && fi.cobre && fi.premio >= 1 && fi.cabe && fi.fora === 0, JSON.stringify(fi));
    // ---- CARTAS: deck de batalha (8 + 3 suportes) em cima, coleção embaixo; tocar abre a ficha da carta (Usar / Tirar) ----
    await pg.ev(() => Telas.acao("deck")); await espera(200);
    const dk = await pg.ev(async () => { const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms)), d = Save.dados, antes = d.deck.slice(), cx = el("t-deck").querySelector(".caixa");
      const r = { tela: Telas.atual, lugares: el("deckSlots").children.length, vagos: el("deckSlots").querySelectorAll(".vago").length, lugSup: el("deckSupSlots").children.length, colecao: el("deckCartas").children.length, colSup: el("deckSups").children.length, antes: antes.length, sups: d.supDeck.length,
        cobre: el("deckCobre").querySelectorAll(".am").length, cabe: cx.getBoundingClientRect().bottom <= innerHeight + 1 && cx.scrollHeight <= cx.clientHeight + 1 };
      el("deckSlots").querySelector(".carta").click(); await pausa(60);   // carta do deck: a ficha oferece Tirar
      r.ficha = Telas.atual; r.nome = el("cartaNome").textContent.length > 1; r.stats = el("cartaStats").children.length; r.tirar = el("cartaUsar").textContent === t("tirar"); r.forte = el("cartaForte").querySelectorAll(".am").length;
      el("cartaUsar").click(); await pausa(60); r.meio = d.deck.length; r.voltou = Telas.atual;
      el("deckCartas").querySelector('.carta[data-id="' + antes[0] + '"]').click(); await pausa(60); r.usar = el("cartaUsar").textContent === t("usar");
      el("cartaUsar").click(); await pausa(60); r.depois = d.deck.length; r.fim = Telas.atual;
      el("deckCartas").querySelector(".carta.trancada").click(); await pausa(60); r.trancada = Telas.atual === "carta" && el("cartaUsar").classList.contains("escondido"); Telas.voltar(); await pausa(60);
      return r; });
    confere("cartas: 8 lugares (com os vagos) e 3 de suporte, o resto na coleção; a ficha da carta tira e põe no deck; carta trancada só mostra", dk.tela === "deck" && dk.lugares === 8 && dk.vagos === 8 - dk.antes && dk.lugSup === 3 && dk.colecao === 15 - dk.antes && dk.colSup === 5 - dk.sups && dk.cobre === 8 && dk.cabe
      && dk.ficha === "carta" && dk.nome && dk.stats >= 3 && dk.tirar && dk.meio === dk.antes - 1 && dk.voltou === "deck" && dk.usar && dk.depois === dk.antes && dk.fim === "deck" && dk.trancada, JSON.stringify(dk));
    const tk = await pg.ev(async () => { const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms)), d = Save.dados, guarda = JSON.stringify([d.deck, d.cartas]);
      CARTAS.forEach((x) => { if (!d.cartas[x.id]) d.cartas[x.id] = { n: 1, c: 0 }; }); d.deck = CARTAS.slice(0, 8).map((x) => x.id); const entra = CARTAS[9].id, sai = d.deck[2]; Telas.voltar(); Telas.acao("deck"); await pausa(60);
      el("deckCartas").querySelector('.carta[data-id="' + entra + '"]').click(); await pausa(60); el("cartaUsar").click(); await pausa(60);
      const r = { tela: Telas.atual, pedindo: el("t-deck").classList.contains("trocando"), dica: el("deckInfo").textContent === t("trocar_dica"), cheio: d.deck.length };
      el("deckSlots").querySelector('.carta[data-id="' + sai + '"]').click(); await pausa(60);
      r.trocou = d.deck.length === 8 && d.deck[2] === entra && d.deck.indexOf(sai) < 0; r.acabou = !el("t-deck").classList.contains("trocando") && Telas.atual === "deck";
      const v = JSON.parse(guarda); d.deck = v[0]; d.cartas = v[1]; TelasJogo.deck(); return r; });
    confere("deck cheio: Usar pede a troca e tocar numa carta do deck põe a nova no lugar dela", tk.tela === "deck" && tk.pedindo && tk.dica && tk.cheio === 8 && tk.trocou && tk.acabou, JSON.stringify(tk));
    // ---- FORMAÇÕES: editor aberto pela tela de cartas (3 abas, 4 fileiras x 2 faixas; toca na peça e depois na casa) ----
    await pg.ev(() => { el("t-deck").querySelector('[data-acao="formacoes"]').click(); }); await espera(300);
    const fe = await pg.ev(() => {
      const T = el("t-forma"), g = el("formaGrade"), cx = T.querySelector(".caixa").getBoundingClientRect(), pecas = [...g.querySelectorAll(".formaPeca")], o = { tela: Telas.atual, abas: el("formaAbas").children.length, casas: g.querySelectorAll(".formaCasa").length, pecas: pecas.length };
      o.donas = Object.keys(Progresso.formaAtiva()).filter((id) => Progresso.tem(id)).length;
      o.cabe = cx.top >= -1 && cx.bottom <= innerHeight + 1 && cx.left >= -1 && cx.right <= innerWidth + 1;
      o.menor = Math.round(Math.min.apply(null, [...T.querySelectorAll("button")].filter((x) => x.offsetParent !== null).map((x) => { const q = x.getBoundingClientRect(); return Math.min(q.width, q.height); })));
      if (!pecas.length) return o;
      const id = pecas[0].dataset.id, antes = Progresso.formaAtiva()[id].join(), alvo = antes === "2,1" ? [1, 0] : [2, 1], casa = '.formaCasa[data-f="' + alvo[0] + '"][data-x="' + alvo[1] + '"]';
      pecas[0].click(); o.sel = !!g.querySelector('.formaPeca.sel[data-id="' + id + '"]') && g.classList.contains("escolhendo");
      g.querySelector(casa + " .formaAqui").click();
      o.moveu = Progresso.formaAtiva()[id].join() === alvo.join() && !!g.querySelector(casa + ' .formaPeca[data-id="' + id + '"]');
      T.querySelector('[data-acao="formaPadrao"]').click(); o.padrao = Progresso.formaAtiva()[id].join() === MUNDO.forma.padroes[Progresso.d.forma][id].join();
      el("formaAbas").children[2].click(); o.aba = Progresso.d.forma === 2 && el("formaAbas").children[2].classList.contains("marcado");
      el("formaAbas").children[0].click(); o.aba = o.aba && Progresso.d.forma === 0;
      return o;
    });
    confere("formações: editor abre pelas cartas, cabe na tela, tem 3 abas, 8 casas e as cartas do jogador; tocar na peça e na casa muda a fileira; dá para voltar ao padrão", fe.tela === "forma" && fe.abas === 3 && fe.casas === 8 && fe.pecas === fe.donas && fe.pecas >= 1 && fe.cabe && fe.menor >= 30 && fe.sel && fe.moveu && fe.padrao && fe.aba, JSON.stringify(fe));
    await pg.ev(() => Telas.acao("voltar")); await espera(150);
    confere("formações -> voltar cai nas cartas", (await telaAtual(pg)) === "deck");
    await pg.ev(() => { Telas.acao("voltar"); }); await espera(100);   // cartas -> ficha da fase
    const vf = await telaAtual(pg); await pg.ev(() => { Telas.acao("voltar"); }); await espera(100);   // ficha -> trilha
    confere("cartas -> voltar cai na ficha da fase, e dela na trilha", vf === "ficha" && (await telaAtual(pg)) === "mapa", vf + " -> " + await telaAtual(pg));
    await pg.ev(() => { el("mapaFases").querySelector('.no[data-n="1"]').click(); }); await espera(200);
    c = await centro(pg, '#t-ficha [data-acao="jogar"]'); await toca(pg, tipo, c[0], c[1]); await espera(1000);
    log = await pg.log();
    confere("mapa -> fase 1: commercialBreak -> gameplayStart (o mapa não mostra anúncio sozinho)", log.slice(-5).join(",") === "gameplayStop,commercialBreak,adStart,adEnd,gameplayStart" && (await pg.ev(() => Jogo.fase)) === 1, log.slice(-5).join(","));
    // ---- RESPOSTA CERTA: carta forte contra o que está em campo ganha a seta verde (o enxame comum não acende nada) ----
    const sb = await pg.ev(async () => { const pausa = (ms) => new Promise((ok) => setTimeout(ok, ms)), B = Batalha.B, acesas = () => [...document.querySelectorAll("#cartas .carta.boa")].map((b) => b.dataset.id).sort().join(",");
      B.zumbis.length = 0; B.fila.forEach((f) => { f.t += 999; }); const comum = Batalha.criarZumbi(ZUMBIS.filter((z) => z.ameaca === "enxame")[0].id, Batalha.muroFrente().x + 420, 0); comum.vida = comum.max = 99999; await pausa(900);
      const r = { soEnxame: acesas() }; const z = Batalha.criarZumbi(ZUMBIS.filter((q) => q.ameaca === "rapido")[0].id, Batalha.muroFrente().x + 460, 0); z.vida = z.max = 99999; await pausa(900);
      r.esperado = B.deck.filter((id) => (CARTA[id].forte || []).indexOf("rapido") >= 0).sort().join(","); r.aceso = acesas();
      B.zumbis.length = 0; await pausa(900); r.depois = acesas(); B.fila.forEach((f) => { f.t -= 999; }); return r; });
    confere("resposta certa: com zumbi rápido em campo acendem só as cartas fortes contra ele; só com enxame, nenhuma", sb.soEnxame === "" && sb.esperado.length > 0 && sb.aceso === sb.esperado && sb.depois === "", JSON.stringify(sb));
    // ---- Humanos x Zumbis ----
    const foraDe = (sel) => pg.ev((s) => [...document.querySelectorAll(s)].filter((e) => { const r = e.getBoundingClientRect(); return r.width < 1 || r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1; }).length, sel);
    await pad(pg, 9); await pg.ev(() => Telas.acao("menu")); await espera(150);
    c = await centro(pg, '#t-menu [data-acao="modos"]'); await toca(pg, tipo, c[0], c[1]); await espera(250);
    c = await centro(pg, '#t-modos [data-acao="versus"]'); await toca(pg, tipo, c[0], c[1]); await espera(250);
    const vt = await pg.ev(() => ({ tela: Telas.atual, retratos: el("vsRetH").children.length + el("vsRetZ").children.length, marcado: el("vsNiveis").querySelectorAll(".marcado").length }));
    vt.fora = await foraDe("#t-versus .lado, #t-versus .btn");
    confere("menu -> modos -> Humanos x Zumbis: escolha do lado com tudo dentro da tela", vt.tela === "versus" && vt.fora === 0 && vt.retratos === 2 && vt.marcado === 1, JSON.stringify(vt));
    c = await centro(pg, '#vsNiveis [data-n="2"]'); await toca(pg, tipo, c[0], c[1]);
    confere("nível do computador fica salvo", await pg.ev(() => Save.dados.vsNivel === 2 && el("vsNiveis").children[2].classList.contains("marcado")));
    const salvo = await pg.ev(() => JSON.stringify([Save.dados.fase, Save.dados.moedas, Save.dados.caixas]));
    c = await centro(pg, '#t-versus [data-acao="vsZumbis"]'); await toca(pg, tipo, c[0], c[1]); await espera(1000);
    log = await pg.log();
    const vz = await pg.ev(() => ({ tela: Telas.atual, vs: !!Jogo.versus, h: Jogo.ctlH, z: Jogo.ctlZ, cartas: el("horda").children.length, semSoldados: getComputedStyle(el("cartas")).display === "none", estado: Batalha.B.estado }));
    vz.fora = await foraDe("#horda .carta, #btnIniciar");
    confere("comandar a horda: commercialBreak -> gameplayStart; 10 cartas de zumbi na tela e as dos soldados somem", log.slice(-4).join(",") === "commercialBreak,adStart,adEnd,gameplayStart" && vz.tela === "jogo" && vz.vs && !vz.h && vz.z && vz.cartas === 10 && vz.fora === 0 && vz.semSoldados && vz.estado === "preparando", JSON.stringify(vz) + " " + log.slice(-4).join(","));
    await pg.ev(() => Jogo.acao("iniciar")); await espera(300);
    const va = await B(pg, "({ praga: B.versus.praga, z: B.fila.length + B.zumbis.length, esq: B.esquadroes.length, estado: B.estado })");
    c = await centro(pg, "#horda .carta"); await toca(pg, tipo, c[0], c[1]); await espera(200);
    const vd = await B(pg, "({ jogadas: B.versus.jogadas, z: B.fila.length + B.zumbis.length, cd: B.versus.cartas[0].cd, enviados: B.versus.enviados })");
    const semExtra = await pg.ev(() => { const B = Batalha.B; B.furia.v = 1; B.fabricas[0].carga = 1; const r = { pronta: Batalha.furiaPronta(), usou: Batalha.usarFuria(), coletou: Batalha.coletar(B.fabricas[0]), botao: el("btnFuria").offsetParent !== null }; B.furia.v = 0; B.fabricas[0].carga = 0; return r; });
    confere("Humanos x Zumbis não tem Fogo total nem barras de ouro (e o botão some)", !semExtra.pronta && !semExtra.usou && !semExtra.coletou && !semExtra.botao, JSON.stringify(semExtra));
    const semCampo = await pg.ev(() => { const B = Batalha.B, e = B.esquadroes.filter((x) => x.tipo === "soldado")[0]; return { ninhos: B.ninhos.length, postos: B.postos.length, postura: Batalha.mudarPostura("atacar"), ordem: Batalha.ordenar(e, Batalha.muroFrente().x + 200), botao: el("btnPostura").offsetParent !== null, mapa: Cena.mapaEm(Visor.largura / 2, (Cena.cam.mapaY || 0) + 2) }; });
    confere("Humanos x Zumbis não tem ninhos, postos, ordens nem minimapa (o modo fica como era)", semCampo.ninhos === 0 && semCampo.postos === 0 && semCampo.postura === false && semCampo.ordem === false && !semCampo.botao && semCampo.mapa === null, JSON.stringify(semCampo));
    confere("Humanos x Zumbis não mostra o botão de formação", await pg.ev(() => el("btnForma").offsetParent === null && Batalha.definirFormacao({}, 1) === false));
    confere("Humanos x Zumbis não usa os bônus da base (os dois lados em pé de igualdade)", (await B(pg, "[B.bonus.muro, B.bonus.apoio, B.bonus.morteiro, B.bonus.renda, B.bonus.cura].join('/')")) === "1/1/1/1/0");
    confere("o computador arma a defesa; tocar na carta da horda gasta praga, manda os zumbis e põe a carta em recarga", va.estado === "batalha" && va.esq >= 3 && vd.jogadas === 1 && vd.z >= va.z + 6 && vd.cd > 0 && vd.enviados === 6, JSON.stringify([va, vd]));
    await perder(pg);
    const rz = (await esperaTela(pg, "resultado")) && await pg.ev(() => ({ titulo: el("resTitulo").textContent === t("vitoria"), denovo: el("resVersus").querySelector(".btn").offsetParent !== null, semVideo: el("t-resultado").querySelector(".premiado").offsetParent === null, semEstrelas: el("resEstrelas").offsetParent === null, semCaixa: el("resVitoria").offsetParent === null }));
    confere("muros no chão -> a horda venceu: resultado sem estrelas, caixa nem vídeo, com jogar de novo e gameplayStop", rz && rz.titulo && rz.denovo && rz.semVideo && rz.semEstrelas && rz.semCaixa && (await pg.log()).slice(-1)[0] === "gameplayStop", JSON.stringify(rz));
    c = await centro(pg, "#resVersus .btn"); await toca(pg, tipo, c[0], c[1]); await espera(1000);
    confere("jogar de novo repete o mesmo modo", await pg.ev(() => Telas.atual === "jogo" && !!Jogo.versus && !Jogo.ctlH && Batalha.B.estado === "preparando"));
    // defender contra a horda do computador: as 10 cartas cabem, o computador manda zumbis e o relógio dá a vitória
    await pad(pg, 9); await pg.ev(() => { Telas.acao("menu"); Telas.acao("modos"); Telas.acao("versus"); Telas.acao("vsHumanos"); }); await espera(1000);
    const vh = await pg.ev(() => ({ h: Jogo.ctlH, z: Jogo.ctlZ, cartas: el("cartas").children.length, horda: el("horda").children.length }));
    vh.fora = await foraDe("#cartas .carta, #suportes .sup, #btnFabrica, #btnIniciar");
    confere("defender: 10 cartas e 3 suportes dentro da tela, sem barra da horda", vh.h && !vh.z && vh.cartas === 10 && vh.horda === 0 && vh.fora === 0, JSON.stringify(vh));
    await pg.ev(() => { Jogo.jogar("fuzileiros"); Jogo.acao("iniciar"); });
    const mandou = await pg.waitForFunction(() => Batalha.B.versus.enviados > 0, null, { timeout: 20000 }).then(() => true, () => false);
    await pg.ev(() => { Batalha.B.versus.tempo = 0.05; });
    const rh = (await esperaTela(pg, "resultado")) && await pg.ev(() => el("resTitulo").textContent === t("vitoria") && el("resVersus").querySelector(".btn").offsetParent !== null);
    confere("o computador comanda a horda; o relógio zera com muro de pé -> vitória de quem defende", mandou && rh);
    confere("o versus não mexe no progresso da campanha", (await pg.ev(() => JSON.stringify([Save.dados.fase, Save.dados.moedas, Save.dados.caixas]))) === salvo);
    // 2 jogadores no mesmo aparelho: as duas barras na tela, sem uma cobrir a outra
    await pg.ev(() => { Telas.acao("menu"); Telas.acao("modos"); Telas.acao("versus"); Telas.acao("vsLocal"); }); await espera(1000);
    const vl = await pg.ev(() => { const a = el("horda").getBoundingClientRect(), b = el("painel").getBoundingClientRect(), k = el("hud").lastElementChild.getBoundingClientRect(); return { h: Jogo.ctlH, z: Jogo.ctlZ, cartas: el("cartas").children.length, horda: el("horda").children.length, separadas: a.bottom <= b.top + 1 }; });
    vl.fora = await foraDe("#cartas .carta, #horda .carta, #suportes .sup, #btnIniciar");
    confere("2 jogadores: cartas dos soldados e da horda todas dentro da tela, sem se cobrir", vl.h && vl.z && vl.cartas === 10 && vl.horda === 10 && vl.separadas && vl.fora === 0, JSON.stringify(vl));
    await pg.ev(() => { Jogo.jogar("fuzileiros"); Jogo.acao("iniciar"); }); await espera(200);
    if (tipo === "pc") { await pg.keyboard.press("z"); await espera(150); confere("teclado: Z joga a 1ª carta da horda", (await B(pg, "B.versus.enviados")) === 6); }
    await perder(pg);
    confere("2 jogadores: o resultado diz quem venceu", (await esperaTela(pg, "resultado")) && await pg.ev(() => el("resTitulo").textContent === t("vs_horda_venceu")));
    await pg.ev(() => { Telas.acao("denovo"); }); await espera(1000);
    log = await pg.ev(() => window.__poki.log);
    confere("gameplayStart/Stop nunca repetem seguidos", semRepetir(log));
    confere("nenhum evento durante anúncio (nem Game Events)", nadaNoAnuncio(log));
    confere("Game Events de sessão mandados", log.some((n) => /^measure:session\/(first-visit|returning)/.test(n)) && log.some((n) => /^measure:session\/lang-/.test(n)));
    // ---- mecânicas da batalha (metralhadora do muro, recarga, granada, arame, artilharia, tanque, atropelo): ver mecanicas.js ----
    if (nome === "PC 16:9" || nome === "celular em pé") await require("./mecanicas.js")(pg, confere);
    // ---- idiomas: nenhum texto faltando nem estourando o botão ----
    if (nome === "PC 16:9" || nome === "celular em pé" || nome === "quadro do Poki 836x470") {
      await pg.ev(() => { Poki.jogando(false); Telas.ir("mapa"); TelasJogo.deck(); TelasJogo.resultado({ vitoria: false, podeReviver: true, mortos: 3 }); TelasJogo.caixa(Progresso.abrirCaixa(), { proxima: 2 }); });
      const ruins = [];
      for (const id of ["pt", "en", "es", "fr", "de", "it", "nl", "pl", "tr", "ru", "ro", "id", "vi", "uk", "ja"]) {
        await pg.ev((i) => trocarIdioma(i), id); await espera(60);
        await pg.ev(() => { TelasJogo.mapa(); TelasJogo.menu(); TelasJogo.modos(); TelasJogo.missoes(); TelasJogo.reforco(["cadeia", "espinhos", "tempestade"]); TelasJogo.ficha(16); TelasJogo.deck(); TelasJogo.carta("lancachamas", "carta"); TelasJogo.resultado({ vitoria: false, podeReviver: true, mortos: 3 }); el("caixaSeguir").textContent = t("proxima_fase"); el("dica").textContent = t("guia_vaga"); TelasJogo.base(0); TelasJogo.infoBase(TelasJogo.textoObra("antena") + " · " + t("base_compra", 400)); });
        for (const tt of ["menu", "modos", "missoes", "reforco", "versus", "config", "pausa", "resultado", "caixa", "mapa", "ficha", "deck", "carta", "base", "jogo"]) {
          const r = await pg.ev((tt) => { document.querySelectorAll(".tela").forEach((s) => s.classList.toggle("ativa", s.id === "t-" + tt));
            const faltando = [...document.querySelectorAll("#t-" + tt + " [data-t]")].filter((e) => e.textContent === e.dataset.t || !e.textContent).map((e) => e.dataset.t);
            const estoura = [...document.querySelectorAll("#t-" + tt + " .btn, #t-" + tt + " .campo, #t-" + tt + " .chip, #t-" + tt + " .rotulo, #t-" + tt + " .stat span, #t-" + tt + " .amNome, #t-" + tt + " .placa, #t-" + tt + " h2, #t-" + tt + " h3, #t-" + tt + " .refTxt b, #t-" + tt + " .missaoMeio b, #t-" + tt + " .lado b, #t-" + tt + " .lado small, #t-" + tt + " .fichaRegra b")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent.trim().slice(0, 20));
            const fora = [...document.querySelectorAll("#t-" + tt + " .btn, #t-" + tt + " .dica")].filter((e) => { if (!e.offsetParent) return false; const r = e.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > innerWidth + 1); }).map((e) => "fora:" + e.textContent.trim().slice(0, 20));
            return faltando.concat(estoura, fora); }, tt);
          if (r.length) ruins.push(id + "/" + tt + ": " + r.join("|"));
        }
      }
      await pg.ev(() => { document.querySelectorAll(".tela").forEach((s) => s.classList.toggle("ativa", s.id === "t-" + Telas.atual)); trocarIdioma("en"); });
      confere("15 idiomas sem texto faltando, cortado ou fora da tela", !ruins.length, ruins.slice(0, 6).join(" ; "));
    }
    confere("sem erro de JavaScript", pg.erros.length === 0, pg.erros.join(" | "));
    await pg.context().close();
    if (PARTE !== "base") { await require("./v15.js")(abrir, opt, tipo, confere); await require("./v16.js")(abrir, opt, tipo, confere); }
  }
  if (PARTE === "base" || PARTE === "v15") { await br.close(); servidor.close(); console.log(falhas.length ? "\nFALHOU: " + falhas.length + " (" + falhas.join("; ") + ")" : "\nTUDO CERTO"); process.exit(falhas.length ? 1 : 0); }

  console.log("== situações especiais");
  // salvar e recarregar
  let pg = await abrir({ viewport: { width: 1280, height: 720 } });
  await pg.ev(() => { Save.config.volMusica = 35; Save.dados.moedas = 12; Save.salvar(); });
  await pg.reload(); await pg.waitForFunction(() => typeof Telas !== "undefined" && Telas.atual !== "carregando");
  confere("configuração e progresso ficam salvos ao recarregar", await pg.ev(() => Save.config.volMusica === 35 && Save.dados.moedas === 12 && Save.visitas === 2));
  await pg.context().close();
  // quem já venceu alguma fase abre no menu (só a 1ª visita cai direto na batalha)
  pg = await abrir({ viewport: { width: 1280, height: 720 } }, { direto: true });
  const antesV = await pg.ev(() => Telas.atual);
  await pg.ev(() => { Progresso.d.vitorias = 1; Progresso.d.fase = 2; Save.salvar(); });
  await pg.reload(); await pg.waitForFunction(() => typeof Telas !== "undefined" && Telas.atual !== "carregando");
  confere("1ª visita abre na batalha; quem já venceu abre no menu", antesV === "jogo" && (await pg.ev(() => Telas.atual)) === "menu", antesV + " -> " + await pg.ev(() => Telas.atual));
  await pg.context().close();
  // aba anônima (localStorage bloqueado): joga normal e avisa que não salva
  pg = await abrir({ viewport: { width: 1280, height: 720 } }, { init: 'Object.defineProperty(window, "localStorage", { get: function() { throw new Error("bloqueado"); } });' });
  await pg.mouse.click(640, 300); await espera(200);
  await pg.ev(() => { Poki.jogando(false); Telas.ir("pausa"); Telas.abrir("config"); });
  confere("sem localStorage: o jogo roda e avisa que não salva", (await pg.ev(() => !Save.persistente && !el("avisoSave").classList.contains("escondido"))) && pg.erros.length === 0, pg.erros.join("|"));
  await pg.context().close();
  // bloqueador de anúncio: joga normal, sem botão premiado, sem mensagem nossa
  pg = await abrir({ viewport: { width: 1280, height: 720 } }, { poki: { adblock: true } });
  await pg.mouse.click(640, 300); await espera(200);
  await pg.ev(() => Telas.acao("jogar")); await espera(250); await perder(pg); await esperaTela(pg, "resultado");
  confere("com bloqueador: jogo roda, derrota sem botão premiado", (await pg.ev(() => Telas.atual === "resultado" && el("t-resultado").querySelector(".premiado").classList.contains("escondido"))) && pg.erros.length === 0);
  await pg.context().close();
  // vídeo premiado não assistido até o fim: sem prêmio
  pg = await abrir({ viewport: { width: 1280, height: 720 } }, { poki: { premio: false } });
  await pg.mouse.click(640, 300); await espera(200);
  await pg.ev(() => Telas.acao("jogar")); await espera(250); await perder(pg); await esperaTela(pg, "resultado");
  await pg.ev(() => Telas.acao("reviver", el("t-resultado").querySelector(".premiado"))); await espera(1000);
  confere("anúncio premiado sem sucesso: não revive", await pg.ev(() => Telas.atual === "resultado" && !Jogo.vivo));
  await pg.context().close();
  // jogo que exige deitado: celular em pé vê "gire o aparelho"
  trocaConfig = [/orientacao:\s*"ambas"/, 'orientacao: "deitado"'];
  pg = await abrir({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  confere("orientação obrigatória: pede para girar", await pg.ev(() => Telas.atual === "girar"));
  await pg.setViewportSize({ width: 915, height: 412 }); await espera(400);
  confere("girou: volta para o jogo", await pg.ev(() => Telas.atual !== "girar"));
  trocaConfig = null; await pg.context().close();

  // CENÁRIO POR FASE: cada fase tem o seu fundo (img/cena/<id>/), baixado só quando é a vez dela; se faltar arquivo, fica a cidade padrão
  console.log("== cenários por fase");
  pg = await abrir({ viewport: { width: 1280, height: 720 } });
  const baixados = () => pg.ev(() => Array.from(new Set(performance.getEntriesByType("resource").map((r) => (/img\/cena\/([a-z]+)\//.exec(r.name) || [])[1]).filter(Boolean))).sort());
  const fundoPintado = () => pg.ev(() => {   // uma linha de pontos no meio do céu/cidade: tem de ter desenho (várias cores), nunca uma cor só
    const cv = Visor.canvas, y = Math.round(cv.height * 0.12), d = cv.getContext("2d").getImageData(0, y, cv.width, 1).data, cores = new Set();
    for (let i = 0; i < d.length; i += 16) cores.add(d[i] + "," + d[i + 1] + "," + d[i + 2]);
    return cores.size;
  });
  await pg.waitForFunction(() => Cena.cenario().pronto && Cena.cenario().id === Cena.cenario().quero, null, { timeout: 8000 }).catch(() => {});
  const ini = await pg.ev(() => ({ c: Cena.cenario(), esperado: FASES[Math.min(Progresso.d.fase, FASES.length) - 1].cenario }));
  confere("o menu já abre com o cenário da fase atual", ini.c.id === ini.esperado && ini.c.id !== "", JSON.stringify(ini));
  confere("no começo só o cenário da fase da vez é baixado", JSON.stringify(await baixados()) === JSON.stringify([ini.esperado]), JSON.stringify(await baixados()));
  await pg.ev(() => { Progresso.d.vitorias = 9; Progresso.d.fase = FASES.length; });
  const vistos = [], nF = await pg.ev(() => FASES.length);
  for (let f = 1; f <= nF; f++) {
    await pg.ev((n) => { Telas.ir("menu"); Telas.ir("jogo", { fase: n }); }, f);
    await pg.waitForFunction(() => { const c = Cena.cenario(); return c.pronto && c.id === c.quero && !c.trocando; }, null, { timeout: 8000 }).catch(() => {});
    vistos.push(await pg.ev(async (n) => {   // o que está na tela + uma "impressão digital" dos arquivos (tamanho e soma dos bytes de cada um)
      const c = Cena.cenario(), partes = await Promise.all(c.arquivos.map((u) => fetch(u).then((r) => r.ok ? r.arrayBuffer() : null).catch(() => null)));
      const marca = partes.map((b) => { if (!b) return "falta"; const v = new Uint8Array(b); let s = 0; for (let i = 0; i < v.length; i++) s = (s * 31 + v[i]) >>> 0; return v.length + ":" + s; });
      return { fase: n, id: c.id, esperado: FASES[n - 1].cenario, n: c.arquivos.length, falta: marca.filter((m) => m === "falta").length, marca: marca.join("|") };
    }, f));
  }
  const errados = vistos.filter((v) => v.id !== v.esperado || !v.id || v.n !== 11 || v.falta);
  confere("cada uma das " + nF + " fases mostra o seu cenário (11 arquivos cada)", errados.length === 0, JSON.stringify(errados.map((v) => [v.fase, v.id, v.esperado, v.n, v.falta])));
  // a Zona Vermelha (11 a 20) volta aos 10 lugares da campanha, em outra ordem e outro clima: os 10 primeiros têm de ser todos diferentes, e fase vizinha nunca repete
  const dez = vistos.slice(0, 10), ids = new Set(dez.map((v) => v.id)), marcas = new Set(dez.map((v) => v.marca)), pecas = new Set(); let repetidas = 0;
  dez.forEach((v) => v.marca.split("|").forEach((m, i) => { if ([0, 2, 4, 5, 7, 9].indexOf(i) >= 0) { if (pecas.has(m)) repetidas++; pecas.add(m); } }));   // longe, meio, rua e os 3 de perto (as versões acesas podem coincidir)
  confere("os 10 cenários são diferentes uns dos outros, e fases vizinhas nunca repetem o lugar", ids.size === 10 && marcas.size === 10 && repetidas === 0 && vistos.every((v, i) => !i || v.id !== vistos[i - 1].id), ids.size + " ids, " + marcas.size + " conjuntos, " + repetidas + " imagens repetidas; " + vistos.map((v) => v.id).join(","));
  confere("o fundo do cenário está pintado", (await fundoPintado()) > 3, String(await fundoPintado()));
  confere("cenários: sem erro de JavaScript", pg.erros.length === 0, pg.erros.join(" | "));
  await pg.context().close();
  // faltou um arquivo do cenário (rede ruim, arquivo que não subiu): a fase roda com a cidade padrão, sem erro e sem fundo preto
  pg = await abrir({ viewport: { width: 1280, height: 720 } });
  await pg.route(/img\/cena\/porto\/meio\.png/, (r) => r.abort());
  await pg.ev(() => { Progresso.d.vitorias = 9; Progresso.d.fase = FASES.length; Telas.ir("menu"); Telas.ir("jogo", { fase: 4 }); });
  await pg.waitForFunction(() => Cena.cenario().falhou.indexOf("porto") >= 0, null, { timeout: 8000 }).catch(() => {});
  await espera(400);
  const semArq = await pg.ev(() => Cena.cenario());
  confere("faltou arquivo do cenário: a fase usa a cidade padrão", semArq.quero === "porto" && semArq.id === "" && !semArq.pronto && semArq.falhou.indexOf("porto") >= 0, JSON.stringify(semArq));
  confere("faltou arquivo do cenário: fundo pintado e sem erro", (await fundoPintado()) > 3 && pg.erros.length === 0 && (await pg.ev(() => Telas.atual)) === "jogo", (await fundoPintado()) + " " + pg.erros.join(" | "));
  await pg.ev(() => { Telas.ir("menu"); Telas.ir("jogo", { fase: 5 }); });
  await pg.waitForFunction(() => Cena.cenario().id === "parque", null, { timeout: 8000 }).catch(() => {});
  confere("depois da falha, a fase seguinte carrega o cenário dela", (await pg.ev(() => Cena.cenario().id)) === "parque");
  // Humanos x Zumbis: fica com a cidade padrão
  await pg.ev(() => { Telas.ir("menu"); Telas.ir("versus"); }); await espera(250);
  await pg.click('#t-versus [data-acao="vsZumbis"]').catch(() => {}); await espera(900);
  const vsC = await pg.ev(() => ({ vs: !!(Batalha.B && Batalha.B.versus), c: Cena.cenario() }));
  confere("Humanos x Zumbis usa a cidade padrão", vsC.vs && vsC.c.id === "" && vsC.c.quero === "" && pg.erros.length === 0, JSON.stringify(vsC));
  await pg.context().close();

  await br.close(); servidor.close();
  console.log(falhas.length ? "\nFALHOU: " + falhas.length + " (" + falhas.join("; ") + ")" : "\nTUDO CERTO");
  process.exit(falhas.length ? 1 : 0);
})();
