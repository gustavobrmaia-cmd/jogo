"use strict";
// =========================
// TESTE DA BASE (Playwright, navegador de verdade). Confere as regras do Poki e os aparelhos, sem prints:
//   node ferramentas/testes/base.js           (código-fonte)
//   node ferramentas/testes/base.js dist      (o build de dist/, depois de node ferramentas/construir.js)
//   SO="em pé" node ferramentas/testes/base.js dist   (só um aparelho: "PC", "Poki", "em pé", "deitado", "tablet" ou "especiais";
//                                                      dá para rodar vários ao mesmo tempo, um por processo)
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
    await pg.goto(url);
    try { await pg.waitForFunction(() => typeof Telas !== "undefined" && Telas.atual && Telas.atual !== "carregando", null, { timeout: 8000 }); }
    catch (e) { console.log("  não carregou: " + erros.join(" | ")); throw e; }
    pg.ev = (f, a) => pg.evaluate(f, a); pg.erros = erros;
    pg.log = () => pg.evaluate(() => window.__poki.log.filter((n) => !/^measure/.test(n)));
    return pg;
  }
  const semRepetir = (log) => { const g = log.filter((n) => n === "gameplayStart" || n === "gameplayStop"); return g.every((n, i) => i === 0 || n !== g[i - 1]); };
  // nenhum evento de gameplay (nem measure) entre adStart e adEnd
  const nadaNoAnuncio = (log) => { let dentro = false; for (const n of log) { if (n === "adStart") dentro = true; else if (n === "adEnd") dentro = false; else if (dentro) return false; } return true; };
  const xJogador = (pg) => pg.ev(() => Jogo._estado.x);

  const APARELHOS = [
    ["PC 16:9", { viewport: { width: 1280, height: 720 } }, "pc"],
    ["quadro do Poki 836x470", { viewport: { width: 836, height: 470 } }, "pc"],
    ["celular em pé", { viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, "toque"],
    ["celular deitado", { viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, "toque"],
    ["tablet", { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, "toque"]
  ];
  const SO = process.env.SO || "";
  if (SO && SO !== "especiais" && !APARELHOS.some((a) => a[0].includes(SO))) { console.log("aparelho desconhecido: " + SO); process.exit(1); }
  for (const [nome, opt, tipo] of APARELHOS) {
    if (SO && !nome.includes(SO)) continue;
    console.log("== " + nome);
    const pg = await abrir(opt);
    // ---- tela e página ----
    const tela = await pg.ev(() => { const r = Visor.canvas.getBoundingClientRect(); return { cobre: Math.abs(r.width - innerWidth) < 2 && Math.abs(r.height - innerHeight) < 2, rola: document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1, ladoMenor: Math.round(Math.min(Visor.largura, Visor.altura)), toque: Visor.toque, tablet: Visor.tablet }; });
    confere("canvas cobre a tela inteira e a página não rola", tela.cobre && !tela.rola, JSON.stringify(tela));
    confere("unidades lógicas (lado menor = 720)", tela.ladoMenor === 720, tela.ladoMenor);
    confere(tipo === "toque" ? "aparelho de toque detectado" + (nome === "tablet" ? " (tablet)" : "") : "PC sem controles de toque", tipo === "toque" ? tela.toque && (nome !== "tablet" || tela.tablet) : !tela.toque);
    const joyVisivel = await pg.ev(() => getComputedStyle(el("toque")).display !== "none");
    confere(tipo === "toque" ? "joystick e botões na tela" : "sem joystick no PC", joyVisivel === (tipo === "toque"));
    // ---- SDK: ordem no começo ----
    await espera(800);
    let log = await pg.log();
    confere("init -> gameLoadingFinished e nada de gameplayStart antes do 1º toque", log[0] === "init" && log[1] === "gameLoadingFinished" && !log.includes("gameplayStart"), log.join(","));
    confere("dica de começar aparece", (await pg.ev(() => el("dicaInicio").textContent)).length > 0);
    if (tipo === "toque") await pg.touchscreen.tap(opt.viewport.width / 2, opt.viewport.height / 3); else await pg.mouse.click(opt.viewport.width / 2, opt.viewport.height / 3);
    await espera(250);
    log = await pg.log();
    confere("1º toque/clique -> gameplayStart", log[log.length - 1] === "gameplayStart", log.join(","));
    // ---- mexer ----
    let x0 = await xJogador(pg);
    if (tipo === "toque") {
      const j = await (await pg.$("#joy")).boundingBox(), cx = j.x + j.width / 2, cy = j.y + j.height / 2;
      const s = await pg.context().newCDPSession(pg);
      await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: cx, y: cy, id: 7 }] });
      for (let k = 1; k <= 5; k++) { await s.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: cx + k * j.width * 0.1, y: cy, id: 7 }] }); await espera(40); }
      await espera(350); await s.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      confere("joystick de toque mexe o jogador", (await xJogador(pg)) > x0 + 20, [x0, await xJogador(pg)].map(Math.round).join(" -> "));
    } else {
      await pg.keyboard.down("ArrowRight"); await espera(400); await pg.keyboard.up("ArrowRight");
      confere("setas do teclado mexem o jogador", (await xJogador(pg)) > x0 + 20, [x0, await xJogador(pg)].map(Math.round).join(" -> "));
      const prevenido = await pg.ev(() => { const r = {}; ["ArrowDown", " "].forEach((k) => { const e = new KeyboardEvent("keydown", { key: k, code: k === " " ? "Space" : k, bubbles: true, cancelable: true }); window.dispatchEvent(e); r[k] = e.defaultPrevented; window.dispatchEvent(new KeyboardEvent("keyup", { key: k, code: k === " " ? "Space" : k, bubbles: true })); }); const w = new WheelEvent("wheel", { deltaY: 100, cancelable: true }); window.dispatchEvent(w); r.roda = w.defaultPrevented; return r; });
      confere("setas, espaço e roda do mouse não rolam a página de fora", prevenido.ArrowDown && prevenido[" "] && prevenido.roda, JSON.stringify(prevenido));
    }
    // nenhum toque se perde: tecla solta antes do quadro seguinte (celular lento) e quadro sem passo de lógica (tela de 120 Hz)
    const toques = await pg.ev(() => {
      const tecla = (tipo) => window.dispatchEvent(new KeyboardEvent(tipo, { code: "KeyJ", key: "j", bubbles: true })), r = {};
      Entrada.atualizar(); Entrada.consumir();
      tecla("keydown"); tecla("keyup"); Entrada.atualizar(); r.curto = Entrada.apertou("acao1");
      Entrada.atualizar(); r.espera = Entrada.apertou("acao1");
      Entrada.consumir(); Entrada.atualizar(); r.umaVez = !Entrada.apertou("acao1");
      tecla("keydown"); Entrada.atualizar(); Entrada.consumir(); Entrada.atualizar(); r.segurar = !Entrada.apertou("acao1") && Entrada.segurando("acao1"); tecla("keyup"); Entrada.atualizar(); Entrada.consumir();
      return r; });
    confere("toque curto conta, espera o passo de lógica e vale uma vez só", toques.curto && toques.espera && toques.umaVez && toques.segurar, JSON.stringify(toques));
    // controle de videogame (em todos os aparelhos: o Poki tem gente jogando com controle no PC e na TV)
    x0 = await xJogador(pg);
    await pg.ev(() => { window.__pad.axes[0] = 1; }); await espera(400); await pg.ev(() => { window.__pad.axes[0] = 0; }); await espera(80);
    confere("analógico do controle mexe o jogador", (await xJogador(pg)) > x0 + 20, [x0, await xJogador(pg)].map(Math.round).join(" -> "));
    // ---- pausa (Start do controle) e volta (com intervalo comercial) ----
    await pg.ev(() => { window.__pad.buttons[9].pressed = true; }); await espera(120); await pg.ev(() => { window.__pad.buttons[9].pressed = false; }); await espera(120);
    log = await pg.log();
    confere("Start do controle pausa -> gameplayStop", (await pg.ev(() => Telas.atual)) === "pausa" && log[log.length - 1] === "gameplayStop", log.slice(-3).join(","));
    // navegação na pausa: para baixo foca "configurações", confirmar abre, voltar retorna
    await pg.ev(() => { window.__pad.buttons[13].pressed = true; }); await espera(80); await pg.ev(() => { window.__pad.buttons[13].pressed = false; }); await espera(60);
    await pg.ev(() => { window.__pad.buttons[0].pressed = true; }); await espera(80); await pg.ev(() => { window.__pad.buttons[0].pressed = false; }); await espera(120);
    confere("controle navega nos menus (abriu configurações)", (await pg.ev(() => Telas.atual)) === "config");
    await pg.ev(() => { window.__pad.buttons[1].pressed = true; }); await espera(80); await pg.ev(() => { window.__pad.buttons[1].pressed = false; }); await espera(120);
    confere("B volta para a pausa", (await pg.ev(() => Telas.atual)) === "pausa");
    await pg.ev(() => Telas.acao("continuar")); await espera(150);
    // durante o anúncio: tudo parado e mudo, entrada desligada
    const noAnuncio = await pg.ev(() => ({ aberto: Poki.anuncioAberto, bloqueado: Entrada.bloqueado, calado: Som.calado }));
    const xa = await xJogador(pg); if (tipo === "pc") { await pg.keyboard.down("ArrowLeft"); await espera(100); }
    const xb = await xJogador(pg); if (tipo === "pc") await pg.keyboard.up("ArrowLeft");
    confere("no anúncio: entrada desligada, som calado, jogo parado", noAnuncio.aberto && noAnuncio.bloqueado && noAnuncio.calado && Math.abs(xb - xa) < 1, JSON.stringify(noAnuncio) + " " + Math.round(xa) + "->" + Math.round(xb));
    await espera(900);
    log = await pg.log();
    const fimLog = log.slice(log.lastIndexOf("gameplayStop"));
    confere("continuar: gameplayStop -> commercialBreak -> gameplayStart", fimLog.join(",") === "gameplayStop,commercialBreak,adStart,adEnd,gameplayStart", fimLog.join(","));
    // ---- fim de jogo, continuar com vídeo, jogar de novo ----
    const morrer = () => pg.ev(() => { const j = Jogo._estado; j.invencivel = 0; j.inimigos.push({ x: j.x, y: j.y, vx: 0, vy: 0, r: 30 }); });
    await morrer(); await espera(200);
    confere("bateu -> tela de fim e gameplayStop", (await pg.ev(() => Telas.atual)) === "fim" && (await pg.log()).slice(-1)[0] === "gameplayStop");
    const botao = await pg.ev(() => { const p = el("t-fim").querySelector(".premiado"), n = el("t-fim").querySelector('[data-acao="denovo"]'); const a = p.getBoundingClientRect(), b = n.getBoundingClientRect();
      return { visivel: !p.classList.contains("escondido"), cor: getComputedStyle(p).backgroundColor, video: !!p.querySelector(".ico-video"), normalMaior: b.width >= a.width - 1 && b.height >= a.height - 1, normalAntes: b.top < a.top - 1 || (Math.abs(b.top - a.top) < 2 && b.left <= a.left) }; });
    const verde = (c) => { const m = c.match(/\d+/g).map(Number); return m[1] > m[0] + 30 && m[1] > m[2] + 30; };
    confere("botão premiado: visível, com ícone de vídeo, não verde; normal do mesmo tamanho, ao lado/acima", botao.visivel && botao.video && !verde(botao.cor) && botao.normalMaior && botao.normalAntes, JSON.stringify(botao));
    await pg.ev(() => Telas.acao("reviver", el("t-fim").querySelector(".premiado"))); await espera(1000);
    log = await pg.log();
    const rev = log.slice(log.lastIndexOf("rewardedBreak") - 1);
    confere("reviver: gameplayStop -> rewardedBreak -> gameplayStart (sem intervalo comercial)", rev.join(",") === "gameplayStop,rewardedBreak,adStart,adEnd,gameplayStart" && (await pg.ev(() => Telas.atual)) === "jogo", rev.join(","));
    await morrer(); await pg.ev(() => { Jogo._estado.invencivel = 0; }); await espera(50); await morrer(); await espera(200);
    confere("só dá para reviver uma vez por partida", (await pg.ev(() => Telas.atual)) === "fim" && await pg.ev(() => el("t-fim").querySelector(".premiado").classList.contains("escondido")));
    await pg.ev(() => Telas.acao("denovo")); await espera(1000);
    log = await pg.log();
    confere("jogar de novo: commercialBreak -> gameplayStart", log.slice(-4).join(",") === "commercialBreak,adStart,adEnd,gameplayStart", log.slice(-4).join(","));
    log = await pg.ev(() => window.__poki.log);
    confere("gameplayStart/Stop nunca repetem seguidos", semRepetir(log));
    confere("nenhum evento durante anúncio (nem Game Events)", nadaNoAnuncio(log));
    confere("Game Events de sessão mandados", log.some((n) => /^measure:session\/(first-visit|returning)/.test(n)) && log.some((n) => /^measure:session\/lang-/.test(n)));
    // ---- todo botão faz alguma coisa (o Last Wall foi para o Poki com um botão "Online" sem função) ----
    const soltas = await pg.ev(() => Telas.pontasSoltas());
    confere("nenhum botão sem função e nenhuma tela sem registro", !soltas.length, soltas.join(", "));
    // ---- idiomas: nenhum texto faltando, estourando o botão ou com a caixa fora da tela, em TODAS as telas do index.html ----
    {
      const todas = await pg.ev(() => [...document.querySelectorAll(".tela")].map((s) => s.id.slice(2)));
      await pg.ev(() => { Poki.jogando(false); Telas.ir("pausa"); Telas.abrir("config"); });
      const ruins = [];
      for (const id of ["pt", "en", "es", "fr", "de", "it", "nl", "pl", "tr", "ru", "ro", "id", "vi", "uk", "ja"]) {
        await pg.ev((i) => trocarIdioma(i), id); await espera(40);
        for (const t of todas) {
          const r = await pg.ev((tt) => { document.querySelectorAll(".tela").forEach((s) => s.classList.toggle("ativa", s.id === "t-" + tt));
            const faltando = [...document.querySelectorAll("#t-" + tt + " [data-t]")].filter((e) => e.textContent === e.dataset.t || !e.textContent).map((e) => e.dataset.t);
            const estoura = [...document.querySelectorAll("#t-" + tt + " .btn, #t-" + tt + " .campo")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent.trim().slice(0, 20));
            const fora = [...document.querySelectorAll("#t-" + tt + " .caixa, #t-" + tt + " .btn")].filter((e) => { if (!e.offsetParent) return false; const q = e.getBoundingClientRect(); return q.left < -1 || q.right > innerWidth + 1 || (e.classList.contains("caixa") && (q.top < -1 || q.bottom > innerHeight + 1)); }).map((e) => "fora:" + (e.id || e.textContent.trim().slice(0, 16)));
            return faltando.concat(estoura, fora); }, t);
          if (r.length) ruins.push(id + "/" + t + ": " + r.join("|"));
        }
      }
      await pg.ev(() => { document.querySelectorAll(".tela").forEach((s) => s.classList.toggle("ativa", s.id === "t-" + Telas.atual)); trocarIdioma("en"); });
      confere("15 idiomas sem texto faltando, cortado ou fora da tela (" + todas.length + " telas)", !ruins.length, ruins.slice(0, 4).join(" ; "));
    }
    confere("sem erro de JavaScript", pg.erros.length === 0, pg.erros.join(" | "));
    await pg.context().close();
  }

  if (!SO || SO === "especiais") await especiais();
  await br.close(); servidor.close();
  console.log(falhas.length ? "\nFALHOU: " + falhas.length + " (" + falhas.join("; ") + ")" : "\nTUDO CERTO");
  process.exit(falhas.length ? 1 : 0);

  async function especiais() {
  console.log("== situações especiais");
  // salvar e recarregar
  let pg = await abrir({ viewport: { width: 1280, height: 720 } });
  await pg.ev(() => { Save.config.volMusica = 35; Save.dados.recorde = 12; Save.salvar(); });
  await pg.reload(); await pg.waitForFunction(() => typeof Telas !== "undefined" && Telas.atual !== "carregando");
  confere("configuração e recorde ficam salvos ao recarregar", await pg.ev(() => Save.config.volMusica === 35 && Save.dados.recorde === 12 && Save.visitas === 2));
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
  await pg.ev(() => { const j = Jogo._estado; j.inimigos.push({ x: j.x, y: j.y, vx: 0, vy: 0, r: 30 }); }); await espera(200);
  confere("com bloqueador: jogo roda, fim sem botão premiado", (await pg.ev(() => Telas.atual === "fim" && el("t-fim").querySelector(".premiado").classList.contains("escondido"))) && pg.erros.length === 0);
  await pg.context().close();
  // vídeo premiado não assistido até o fim: sem prêmio
  pg = await abrir({ viewport: { width: 1280, height: 720 } }, { poki: { premio: false } });
  await pg.mouse.click(640, 300); await espera(200);
  await pg.ev(() => { const j = Jogo._estado; j.inimigos.push({ x: j.x, y: j.y, vx: 0, vy: 0, r: 30 }); }); await espera(200);
  await pg.ev(() => Telas.acao("reviver", el("t-fim").querySelector(".premiado"))); await espera(1000);
  confere("anúncio premiado sem sucesso: não revive", await pg.ev(() => Telas.atual === "fim" && !Jogo.vivo));
  await pg.context().close();
  // jogo que exige deitado: celular em pé vê "gire o aparelho"
  trocaConfig = [/orientacao:\s*"ambas"/, 'orientacao: "deitado"'];
  pg = await abrir({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
  confere("orientação obrigatória: pede para girar", await pg.ev(() => Telas.atual === "girar"));
  await pg.setViewportSize({ width: 915, height: 412 }); await espera(400);
  confere("girou: volta para o jogo", await pg.ev(() => Telas.atual !== "girar"));
  trocaConfig = null; await pg.context().close();
  // apagar o progresso: pergunta antes, zera e volta para o menu
  pg = await abrir({ viewport: { width: 1280, height: 720 } });
  await pg.mouse.click(640, 300); await espera(200);
  await pg.ev(() => { Save.dados.recorde = 9; Save.salvar(); Poki.jogando(false); Telas.ir("pausa"); Telas.abrir("config"); Telas.acao("apagar"); }); await espera(80);
  const perguntou = await pg.ev(() => Telas.atual === "confirmar" && el("confirmarTexto").textContent.length > 5);
  await pg.ev(() => Telas.acao("nao")); await espera(80); const manteve = await pg.ev(() => Telas.atual === "config" && Save.dados.recorde === 9);
  await pg.ev(() => Telas.acao("apagar")); await espera(80); await pg.ev(() => Telas.acao("sim")); await espera(80);
  confere("apagar progresso: pergunta, 'cancelar' mantém, 'confirmar' zera e volta ao menu", perguntou && manteve && await pg.ev(() => Telas.atual === "menu" && Save.dados.recorde === 0) && !pg.erros.length, pg.erros.join("|"));
  await pg.context().close();
  }
})();
