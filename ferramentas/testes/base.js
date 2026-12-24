"use strict";
// =========================
// TESTE DO JOGO (Playwright, navegador de verdade; as regras da corrida têm um teste próprio em testes/regras.js). Confere as regras do Poki e os aparelhos, sem prints:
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
  const andou = (pg) => pg.ev(() => Jogo._estado.c.s);
  const corrida = (pg, f) => pg.ev((x) => new Function("c", "return " + x)(Jogo._estado.c), f);
  // rua limpa: tira tudo da frente (para o teste não perder pontos sem querer)
  const limpar = (pg) => pg.ev(() => { const c = Jogo._estado.c; c.coisas.length = 0; c.proxTransito = 999; c.geradoAte = c.s + 9000; c.quadras[c.quadras.length - 1].s1 = c.geradoAte; c.quadras[c.quadras.length - 1].cruz = 0; });
  // chega aos 500 perdidos pela regra de verdade e espera a batida terminar (1,25 s) até a tela de fim
  const morrer = async (pg, pts) => { await pg.ev((p) => { const c = Jogo._estado.c; if (p) c.pontos = p; c.ativa = {}; c.perdidos = REGRAS.limitePerdidos; }, pts || 0); try { await pg.waitForFunction(() => Telas.atual === "fim", null, { timeout: 5000 }); } catch (e) { /* o teste seguinte acusa */ } await espera(60); };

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
    const botoes = await pg.ev(() => { const v = (id) => { const e = el(id), r = e.getBoundingClientRect(); return !!e.offsetParent && r.left >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.width >= 40; }; return { lugar: v("btnLugar"), pausa: v("btnPausa"), hab: el("hab1").classList.contains("escondido") }; });
    confere("botões de frente/trás e pausa na tela, com tamanho de dedo; sem poder comprado não aparece botão de poder", botoes.lugar && botoes.pausa && botoes.hab, JSON.stringify(botoes));
    // ---- SDK: ordem no começo ----
    await espera(800);
    let log = await pg.log();
    confere("init -> gameLoadingFinished e nada de gameplayStart antes do 1º toque", log[0] === "init" && log[1] === "gameLoadingFinished" && !log.includes("gameplayStart"), log.join(","));
    confere("dica de começar aparece", (await pg.ev(() => el("dicaInicio").textContent)).length > 0);
    if (tipo === "toque") await pg.touchscreen.tap(opt.viewport.width / 2, opt.viewport.height / 3); else await pg.mouse.click(opt.viewport.width / 2, opt.viewport.height / 3);
    await espera(250);
    log = await pg.log();
    confere("1º toque/clique -> gameplayStart", log[log.length - 1] === "gameplayStart", log.join(","));
    // ---- jogar: o carro anda sozinho; segurar solta o laser, soltar apaga ----
    await limpar(pg); let x0 = await andou(pg); await espera(300);
    confere("o carro anda sozinho", (await andou(pg)) > x0 + 10, [x0, await andou(pg)].map(Math.round).join(" -> "));
    const p0 = await corrida(pg, "c.pontos");
    if (tipo === "toque") {
      const s = await pg.context().newCDPSession(pg), cx = opt.viewport.width / 2, cy = opt.viewport.height / 2;
      await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: cx, y: cy, id: 7 }] }); await espera(500);
      const lig = await corrida(pg, "c.atirando"), b = await (await pg.$("#btnLugar")).boundingBox();
      await s.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: cx, y: cy, id: 7 }, { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 8 }] }); await espera(120);
      const troca = await corrida(pg, "c.lugar + ' ' + c.atirando");
      await s.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await espera(400);
      confere("segurar o dedo solta os lasers, com pontos; soltar apaga", lig && !(await corrida(pg, "c.atirando")) && (await corrida(pg, "c.pontos")) > p0 + 4, lig + " " + p0 + " -> " + await corrida(pg, "c.pontos"));
      confere("outro dedo no botão troca para trás sem parar o laser", troca === "tras true", troca);
    } else {
      await pg.keyboard.down("Space"); await espera(500); const lig = await corrida(pg, "c.atirando"); await pg.keyboard.press("ArrowDown", { delay: 60 }); const troca = await corrida(pg, "c.lugar + ' ' + c.atirando"); await pg.keyboard.up("Space"); await espera(400);
      confere("segurar ESPAÇO solta os lasers, com pontos; soltar apaga", lig && !(await corrida(pg, "c.atirando")) && (await corrida(pg, "c.pontos")) > p0 + 4, lig + " " + p0 + " -> " + await corrida(pg, "c.pontos"));
      confere("seta para baixo troca para trás sem parar o laser", troca === "tras true", troca);
      await pg.mouse.move(opt.viewport.width / 2, opt.viewport.height / 2); await pg.mouse.down(); await espera(150); const m1 = await corrida(pg, "c.atirando"); await pg.mouse.up(); await espera(400);
      confere("segurar o mouse também atira", m1 && !(await corrida(pg, "c.atirando")));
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
    await pg.ev(() => { window.__pad.buttons[0].pressed = true; }); await espera(200); const pad = await corrida(pg, "c.atirando"); await pg.ev(() => { window.__pad.buttons[0].pressed = false; }); await espera(80);
    confere("botão A do controle atira", pad);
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
    const xa = await andou(pg); if (tipo === "pc") await pg.keyboard.down("Space"); await espera(100);
    const xb = await andou(pg), at = await corrida(pg, "c.atirando"); if (tipo === "pc") await pg.keyboard.up("Space");
    confere("no anúncio: entrada desligada, som calado, jogo parado", noAnuncio.aberto && noAnuncio.bloqueado && noAnuncio.calado && Math.abs(xb - xa) < 1 && !at, JSON.stringify(noAnuncio) + " " + Math.round(xa) + "->" + Math.round(xb));
    await espera(900);
    log = await pg.log();
    const fimLog = log.slice(log.lastIndexOf("gameplayStop"));
    confere("continuar: gameplayStop -> commercialBreak -> gameplayStart", fimLog.join(",") === "gameplayStop,commercialBreak,adStart,adEnd,gameplayStart", fimLog.join(","));
    // ---- fim de jogo, continuar com vídeo, jogar de novo ----
    await morrer(pg, 640);
    confere("500 perdidos -> tela de fim e gameplayStop", (await pg.ev(() => Telas.atual)) === "fim" && (await pg.log()).slice(-1)[0] === "gameplayStop");
    confere("os pontos viraram moedas (640) e recorde, salvos", await pg.ev(() => { const g = JSON.parse(localStorage.getItem("jogo-zap-lane")).dados; return Save.dados.moedas === 640 && g.moedas === 640 && g.recorde === 640 && g.partidas === 1; }), JSON.stringify(await pg.ev(() => Save.dados)));
    const premiado = (acao) => pg.ev((ac) => { const p = el("t-fim").querySelector('[data-acao="' + ac + '"]'), n = el("t-fim").querySelector('[data-acao="denovo"]'), a = p.getBoundingClientRect(), b = n.getBoundingClientRect();
      return { visivel: !p.classList.contains("escondido"), cor: getComputedStyle(p).backgroundColor, video: !!p.querySelector('[data-ic="i_video"]'), normalMaior: b.width >= a.width - 1 && b.height >= a.height - 1, normalAntes: b.top < a.top - 1 || (Math.abs(b.top - a.top) < 2 && b.left <= a.left), quantos: el("t-fim").querySelectorAll(".premiado:not(.escondido)").length }; }, acao);
    const botao = await premiado("reviver");
    const verde = (c) => { const m = c.match(/\d+/g).map(Number); return m[1] > m[0] + 30 && m[1] > m[2] + 30; };
    confere("botão premiado: visível, com ícone de vídeo, não verde; normal do mesmo tamanho, ao lado/acima", botao.visivel && botao.video && !verde(botao.cor) && botao.normalMaior && botao.normalAntes && botao.quantos === 1, JSON.stringify(botao));
    await pg.ev(() => Telas.acao("reviver", el("t-fim").querySelector('[data-acao="reviver"]'))); await espera(1000);
    log = await pg.log();
    const rev = log.slice(log.lastIndexOf("rewardedBreak") - 1);
    confere("reviver: gameplayStop -> rewardedBreak -> gameplayStart (sem intervalo comercial)", rev.join(",") === "gameplayStop,rewardedBreak,adStart,adEnd,gameplayStart" && (await pg.ev(() => Telas.atual)) === "jogo", rev.join(","));
    confere("reviveu com metade dos 500 e 3 s de imunidade, mantendo os pontos", await pg.ev(() => { const c = Jogo._estado.c; return c.vivo && c.perdidos >= 250 && c.perdidos < 300 && c.ativa.escudo > 1 && c.pontos >= 640; }));
    await morrer(pg, 1000);
    const dob = await premiado("dobrar");
    confere("só revive uma vez; agora o vídeo dobra as moedas (e só paga a diferença: 1000 no total)", (await pg.ev(() => Telas.atual === "fim" && el("t-fim").querySelector('[data-acao="reviver"]').classList.contains("escondido") && Save.dados.moedas === 1000)) && dob.visivel && dob.video && !verde(dob.cor) && dob.normalMaior && dob.normalAntes, JSON.stringify(dob) + " " + await pg.ev(() => Save.dados.moedas));
    await pg.ev(() => Telas.acao("dobrar", el("t-fim").querySelector('[data-acao="dobrar"]'))); await espera(1000);
    confere("dobrou: 2000 moedas, e o botão some", await pg.ev(() => Save.dados.moedas === 2000 && !el("t-fim").querySelector(".premiado:not(.escondido)")), await pg.ev(() => Save.dados.moedas));
    // ---- garagem e poderes: comprar, usar, levar para a corrida (com cliques de verdade) ----
    await pg.ev(() => { Save.dados.moedas = 34000; }); await espera(1500);
    const toca = async (q) => { const e = await pg.$(q); if (tipo === "toque") await e.tap(); else await e.click(); await espera(90); };
    await toca('#t-fim [data-acao="garagem"]'); await toca('#garGrade [data-id="taxi"]'); await toca("#garBotao");
    const comprou = await pg.ev(() => Save.dados.carro === "taxi" && Save.dados.moedas === 26000 && Save.dados.carros.length === 2);
    await toca('#garGrade [data-id="ouro"]'); await toca("#garBotao"); const semDinheiro = await pg.ev(() => Save.dados.carro === "taxi" && Save.dados.moedas === 26000);
    await toca('#garGrade [data-id="vermelho"]'); await toca("#garBotao"); const usou = await pg.ev(() => Save.dados.carro === "vermelho" && Save.dados.moedas === 26000);
    confere("garagem: compra, não vende sem moedas, troca de carro", comprou && semDinheiro && usou, [comprou, semDinheiro, usou].join());
    await toca('#t-garagem [data-acao="voltar"]'); const voltou = await pg.ev(() => Telas.atual); await toca('#t-fim [data-acao="habs"]'); await toca('.hab[data-id="lento"] .compra'); await toca('.hab[data-id="escudo"] .compra');
    const habs = await pg.ev(() => [Telas.atual, Save.dados.habs.lento, Save.dados.habs.escudo, Save.dados.usa.join("+"), Save.dados.moedas].join());
    confere("poderes: compra e já leva os dois", voltou === "fim" && habs === "habs,1,1,lento+escudo,0", voltou + " " + habs);
    await toca('.hab[data-id="lento"] .levar'); const tirou = await pg.ev(() => Save.dados.usa.join("+")); await toca('.hab[data-id="lento"] .levar');
    confere("poderes: tira e põe", tirou === "escudo" && (await pg.ev(() => Save.dados.usa.join("+"))) === "escudo+lento", tirou); await toca('#t-habs [data-acao="voltar"]');
    await pg.ev(() => Telas.acao("denovo")); await espera(1000);
    log = await pg.log();
    confere("jogar de novo: commercialBreak -> gameplayStart", log.slice(-4).join(",") === "commercialBreak,adStart,adEnd,gameplayStart", log.slice(-4).join(","));
    // ---- usar o poder na corrida: tecla 2 no PC, dedo no botão no celular ----
    await limpar(pg); if (tipo === "toque") await toca("#hab2"); else { await pg.keyboard.press("Digit2", { delay: 60 }); await espera(60); }
    confere("poder na corrida: câmera lenta liga e a recarga começa", await pg.ev(() => { const c = Jogo._estado.c; return c.ativa.lento > 3 && c.hab.lento.recarga > 20 && !el("hab2").classList.contains("pronta") && el("hab1").classList.contains("pronta"); }), JSON.stringify(await corrida(pg, "[c.ativa, c.hab]")));
    // ---- bifurcação: escolher com o cartão (dedo ou clique) e com as teclas, virar de verdade; e cada evento desenhado ----
    const irFork = () => pg.ev(() => { Jogo.nova(); const c = Jogo._estado.c; let i = 0; while (!(c.fork && c.fork.fork.visto) && i++ < 9000) { c.semTiro = 0; Corrida.passo(c, 1 / 60, false); c.perdidos = 0; } c.coisas.length = 0; window._jp = window._jp || Jogo.passo; return c.fork.fork.escolha; });
    await irFork(); await espera(400);   // os cartões entram com uma animação curta
    const cart = await pg.ev(() => { const r = (id) => el(id).getBoundingClientRect(), a = r("cartaE"), b = r("cartaD"), sob = (p, q) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1, outros = ["btnLugar", "hab1", "hab2", "btnPausa", "hudPerda", "hudMeio"].map(r).filter((q) => q.width);
      return { ve: !el("fork").classList.contains("escondido"), lado: innerWidth > innerHeight ? a.bottom < b.top : a.right < b.left, dentro: [a, b].every((q) => q.left >= 0 && q.top >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && Math.min(q.width, q.height) >= 40), livre: ![a, b].some((q) => outros.some((o) => sob(q, o))) }; });
    confere("bifurcação: 2 cartões (esquerda/direita em pé, em cima/embaixo deitado), grandes, dentro da tela e sem cobrir nada", cart.ve && cart.lado && cart.dentro && cart.livre, JSON.stringify(cart));
    await toca("#cartaD"); const esc1 = await pg.ev(() => { const c = Jogo._estado.c; return [c.fork && c.fork.fork.escolha, el("cartaD").classList.contains("sim"), c.raioT > 0.4].join(); });
    await pg.keyboard.press(await pg.ev(() => innerWidth > innerHeight ? "ArrowUp" : "ArrowLeft"), { delay: 50 }); await espera(70); const esc2 = await pg.ev(() => Jogo._estado.c.fork.fork.escolha);
    confere("bifurcação: o cartão e as setas do teclado escolhem o lado (e o cartão não solta o laser)", esc1 === "1,true,false" && esc2 === -1, esc1 + " " + esc2);
    const virou = await pg.ev(async () => { const c = Jogo._estado.c, op = c.fork.fork.op[0]; let i = 0, q = 0; while (!c.viradas && i++ < 600) { c.semTiro = 0; Jogo.passo(1 / 60); } while (c.curva && q < 80) { Jogo.passo(1 / 60); Jogo.desenhar(Visor.comecar(), 1 / 60, true); q++; } return [c.viradas, c.bairro === op.bairro, q > 15 && q < 60, el("fork").classList.contains("escondido")].join(); });
    confere("bifurcação: o carro vira, entra no bairro escolhido e os cartões somem", virou === "1,true,true,true", virou);
    const evs = await pg.ev(async () => { const r = []; for (const e of EVENTOS) { Jogo.nova(); const c = Jogo._estado.c; c.abertura = ""; c.coisas.length = 0; c.t = 20; let i = 0; while (!c.evento && i++ < 900) { c.saco = [e]; c.proxEvento = 0; c.semTiro = 0; c.perdidos = 0; Jogo.passo(1 / 60); } const ok = c.evento && c.evento.tipo === e; i = 0; while (c.evento && i++ < 200) { for (let k = 0; k < 5; k++) { c.semTiro = 0; c.perdidos = 0; Jogo.passo(1 / 60); } Jogo.desenhar(Visor.comecar(), 1 / 12, true); if (i % 20 === 0) await new Promise((r) => setTimeout(r, 0)); } if (!ok) r.push(e); } return r.join(); });
    const abre = await pg.ev(() => { const r = [], era = Save.dados.aprendeu; for (let k = 0; k < 9; k++) { Save.dados.aprendeu = k > 0; Jogo.nova(); const c = Jogo._estado.c, a = c.abertura; if (k === 0 && (a !== "ladrao" || !c.coisas.some((o) => o.tipo === "ladrao"))) r.push("1a:" + a); for (let i = 0; i < 200; i++) { c.semTiro = 0; Jogo.passo(1 / 60); if (i % 25 === 0) Jogo.desenhar(Visor.comecar(), 1 / 60, true); if (i === 5 && !(c.evento || c.emFebre > 0)) r.push("parada:" + a); } if (c.perdidos) r.push("perdeu:" + a); if (window._ab === a) r.push("repetiu:" + a); window._ab = a; } Save.dados.aprendeu = era; return r.join(); });
    confere("a corrida abre com ação (na 1ª vez, o ladrão), sem repetir a abertura e sem tirar ponto", abre === "", abre);
    confere("os 6 eventos começam e são desenhados do começo ao fim sem erro", evs === "" && !pg.erros.length, evs + " " + pg.erros.slice(0, 2).join("|"));
    const cab = await pg.ev(() => { const r = []; for (const l of ["pt", "en", "es", "fr", "de", "it", "nl", "pl", "tr", "ru", "ro", "id", "vi", "uk", "ja"]) { trocarIdioma(l); el("fork").classList.remove("escondido"); ["ouro", "dobro", "ets", "calma", "cura"].forEach((b) => { const s = el("cartaE").querySelector("span"); s.textContent = Jogo.rotulo(b); if (s.scrollWidth > s.clientWidth + 1) r.push(l + ":" + b); }); const t = el("forkTitulo"); t.classList.remove("escondido"); if (t.getBoundingClientRect().left < 0) r.push(l + ":titulo"); } trocarIdioma("en"); return r.join(" "); });
    confere("bifurcação: nome do prêmio cabe no cartão nos 15 idiomas", cab === "", cab);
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
      await pg.ev(() => { Poki.jogando(false); Telas.ir("pausa"); Telas.abrir("garagem"); Telas.abrir("habs"); Telas.abrir("config"); el("t-fim").querySelectorAll(".premiado").forEach((b, i) => b.classList.toggle("escondido", i > 0)); el("fimNovo").classList.remove("escondido"); Avisos.avisar("dispositivo", "x"); });
      const ruins = [];
      for (const id of ["pt", "en", "es", "fr", "de", "it", "nl", "pl", "tr", "ru", "ro", "id", "vi", "uk", "ja"]) {
        await pg.ev((i) => trocarIdioma(i), id); await espera(40);
        for (const t of todas) {
          const r = await pg.ev((tt) => { document.querySelectorAll(".tela").forEach((s) => s.classList.toggle("ativa", s.id === "t-" + tt));
            const faltando = [...document.querySelectorAll("#t-" + tt + " [data-t]")].filter((e) => e.textContent === e.dataset.t || !e.textContent).map((e) => e.dataset.t);
            const estoura = [...document.querySelectorAll("#t-" + tt + " .btn, #t-" + tt + " .campo, #t-" + tt + " .hab, #t-" + tt + " .topo, #t-" + tt + " .saldo, #t-" + tt + " #garNome")].filter((e) => e.offsetParent && e.scrollWidth > e.clientWidth + 2).map((e) => e.textContent.trim().slice(0, 20));
            const fora = [...document.querySelectorAll("#t-" + tt + " .caixa, #t-" + tt + " .btn")].filter((e) => { if (!e.offsetParent) return false; const q = e.getBoundingClientRect(); return q.left < -1 || q.right > innerWidth + 1 || (e.classList.contains("caixa") && (q.top < -1 || q.bottom > innerHeight + 1)); }).map((e) => "fora:" + (e.id || e.textContent.trim().slice(0, 16)));
            const rola = [...document.querySelectorAll("#t-" + tt + " .caixa, #t-" + tt + " .rola")].filter((e) => e.offsetParent && e.scrollHeight > e.clientHeight + 3).map((e) => "rola:" + (e.id || e.className));
            return faltando.concat(estoura, fora, rola); }, t);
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
  // quem já jogou cai no menu, com a rua viva atrás (o piloto automático joga sozinho e não mexe no progresso)
  pg = await abrir({ viewport: { width: 1280, height: 720 } }, { init: 'if (!localStorage.getItem("jogo-zap-lane")) localStorage.setItem("jogo-zap-lane", JSON.stringify({ versao: 1, config: {}, dados: { recorde: 50, partidas: 2, moedas: 77, aprendeu: true } }));' });
  await espera(1500);
  confere("quem volta vê o menu, com corrida de enfeite atrás e o progresso intacto", await pg.ev(() => Telas.atual === "menu" && Jogo._estado.demo.s > 100 && Save.dados.moedas === 77 && Save.dados.recorde === 50 && !window.__poki.log.includes("gameplayStart")) && !pg.erros.length, pg.erros.join("|"));
  await pg.keyboard.press("Enter", { delay: 50 }); await espera(300);
  confere("Enter no menu começa direto (sem anúncio na 1ª partida, sem esperar outro toque)", await pg.ev(() => Telas.atual === "jogo" && window.__poki.log.includes("gameplayStart") && !window.__poki.log.includes("commercialBreak") && Jogo._estado.c.s > 5));
  await pg.context().close();
  // uma corrida inteira de verdade, com um jogador mediano, passando por pelo menos 4 dos 5 bairros, sem erro
  pg = await abrir({ viewport: { width: 836, height: 470 } });
  await pg.mouse.click(400, 200); await espera(200);
  const longa = await pg.ev(async () => {
    const vistos = {}, c = Jogo._estado.c, p = { atraso: 0.1, erro: 0.13, folga: 0.28, medo: 4.2, cego: 0.2 }, era = Entrada.segurando; Entrada.segurando = (a) => a === "acao1" ? Corrida.piloto(c, p) : era(a); let q = 0;
    while (c.t < 125 && Telas.atual === "jogo") { for (let i = 0; i < 30; i++) { Jogo.passo(1 / 60); if (c.perdidos > 420) c.perdidos = 200; } vistos[c.bairro] = 1; if (q++ % 3 === 0) { Jogo.desenhar(Visor.comecar(), 0.05, true); await new Promise((r) => setTimeout(r, 0)); } }
    Entrada.segurando = era; return { t: Math.round(c.t), bairros: Object.keys(vistos).length, pontos: Math.round(c.pontos), coisas: c.coisas.length, quadras: c.quadras.length, part: Cena.particulas.length }; });
  confere("2 minutos de corrida por 4 bairros ou mais sem erro e sem acumular coisas", longa.t >= 124 && longa.bairros >= 4 && longa.pontos > 1000 && longa.coisas < 220 && longa.quadras < 12 && longa.part <= 520 && !pg.erros.length, JSON.stringify(longa) + " " + pg.erros.slice(0, 2).join("|"));
  await pg.context().close();
  // dentro de um quadro isolado (iframe sandbox sem a mesma origem): nada de ler pixels nem depender de localStorage ou fonte
  const cxq = await br.newContext({ viewport: { width: 836, height: 470 } }), pgq = await cxq.newPage(), errosq = []; pgq.on("pageerror", (e) => errosq.push(e.message)); await pgq.route(/poki\.com/, (r) => r.abort());
  await pgq.route("**/quadro", (r) => r.fulfill({ contentType: "text/html", body: '<body style="margin:0"><iframe sandbox="allow-scripts" src="/" style="border:0;width:836px;height:470px"></iframe>' }));
  await pgq.goto("http://localhost:" + servidor.address().port + "/quadro"); await espera(2500); await pgq.mouse.click(400, 230); await espera(600);
  const isolado = await pgq.frames()[1].evaluate(() => [Telas.atual, Jogo._estado.c ? Math.round(Jogo._estado.c.s) : -1]).catch((e) => [e.message]);
  confere("dentro de um quadro isolado de outro site o jogo abre e a partida anda", isolado[0] === "jogo" && isolado[1] > 20 && !errosq.length, JSON.stringify(isolado) + " " + errosq.slice(0, 2).join("|"));
  await cxq.close();
  // aba anônima (localStorage bloqueado): joga normal e avisa que não salva
  pg = await abrir({ viewport: { width: 1280, height: 720 } }, { init: 'Object.defineProperty(window, "localStorage", { get: function() { throw new Error("bloqueado"); } });' });
  await pg.mouse.click(640, 300); await espera(200);
  await pg.ev(() => { Poki.jogando(false); Telas.ir("pausa"); Telas.abrir("config"); });
  confere("sem localStorage: o jogo roda e avisa que não salva", (await pg.ev(() => !Save.persistente && !el("avisoSave").classList.contains("escondido"))) && pg.erros.length === 0, pg.erros.join("|"));
  await pg.context().close();
  // bloqueador de anúncio: joga normal, sem botão premiado, sem mensagem nossa
  pg = await abrir({ viewport: { width: 1280, height: 720 } }, { poki: { adblock: true } });
  await pg.mouse.click(640, 300); await espera(200);
  await morrer(pg, 900);
  confere("com bloqueador: jogo roda, fim sem botão premiado", (await pg.ev(() => Telas.atual === "fim" && !el("t-fim").querySelector(".premiado:not(.escondido)"))) && pg.erros.length === 0);
  await pg.context().close();
  // vídeo premiado não assistido até o fim: sem prêmio
  pg = await abrir({ viewport: { width: 1280, height: 720 } }, { poki: { premio: false } });
  await pg.mouse.click(640, 300); await espera(200);
  await morrer(pg, 900);
  await pg.ev(() => Telas.acao("reviver", el("t-fim").querySelector('[data-acao="reviver"]'))); await espera(1000);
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
