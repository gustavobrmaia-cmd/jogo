// node gif.js <cenario> <pc|pe> <segundos> <fps> [dist]  -> quadros em ferramentas/gravar/saida/g_<cenario>_<dev>/NNN.png
// cenários: defesa (onda batendo no muro), ataque (tropa em formação no ninho), fogo (Fogo total + apoios), ninho (ninho caindo)
const http = require("http"), fs = require("fs"), path = require("path");
const RAIZ = path.resolve(__dirname, "..", ".."), CEN = process.argv[2] || "defesa", DEV = process.argv[3] || "pc", SEG = +(process.argv[4] || 5), FPS = +(process.argv[5] || 10);
const SITE = process.argv[6] === "dist" ? path.join(RAIZ, "dist") : RAIZ;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2", ".mp3": "audio/mpeg", ".ogg": "audio/ogg" };
const srv = http.createServer((req, res) => { const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "index.html";
  fs.readFile(path.join(SITE, rel), (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { "Content-Type": TIPOS[path.extname(rel)] || "application/octet-stream" }); res.end(d); }); });
const SDK = `window.PokiSDK={init:()=>Promise.resolve(),gameLoadingFinished:()=>{},gameplayStart:()=>{},gameplayStop:()=>{},commercialBreak:()=>Promise.resolve(),rewardedBreak:()=>Promise.resolve(true),measure:()=>{},movePill:()=>{},getURLParam:()=>""};`;
(async () => {
  await new Promise(ok => srv.listen(0, ok));
  const { chromium } = require("playwright"), br = await chromium.launch();
  const vp = DEV === "pe" ? { width: 412, height: 915 } : { width: 1280, height: 720 };
  const ctx = await br.newContext({ viewport: vp, hasTouch: DEV === "pe", isMobile: DEV === "pe" });
  await ctx.route(/poki\.com/, r => r.fulfill({ status: 200, contentType: "text/javascript", body: SDK }));
  const pg = await ctx.newPage(); let erros = 0; pg.on("pageerror", e => { erros++; console.log("ERRO", e.message, String(e.stack).split("\n")[1]); });
  await pg.clock.install();   // relógio da página sob controle desde o começo (na gravação ele anda na mão)
  await pg.goto("http://localhost:" + srv.address().port + "/index.html?menu");
  await pg.waitForFunction(() => typeof Telas !== "undefined" && Telas.atual === "menu", null, { timeout: 15000 });
  const FASE = +(process.env.FASE || 6);
  await pg.evaluate((fase) => { trocarIdioma("pt"); CARTAS.forEach(c => { Progresso.d.cartas[c.id] = { n: 3, c: 0 }; }); Progresso.d.vitorias = 9; Progresso.d.fase = 10; Progresso.d.deck = ["fuzileiros", "atiradores", "metralhadora", "tanque", "bazuca", "granadeiros", "lancachamas", "misseis", "medicos", "blindado"]; Progresso.d.supDeck = ["artilharia", "bombardeio", "helicoptero"];
    Telas.ir("jogo", { fase: fase }); }, FASE);
  await pg.waitForTimeout(1200);
  await pg.evaluate((cen) => { const B = Batalha.B; B.recursos = 99999;
    ["metralhadora", "metralhadora", "tanque", "fuzileiros", "atiradores", "bazuca", "granadeiros", "lancachamas", "blindado", "misseis", "medicos", "fuzileiros"].forEach(id => { Batalha.jogarCarta(id); });
    B.recursos = 2400; B.suportes.forEach(s => { s.cd = 0; }); Cena.qualidade.fixo = true; Cena.qualidade.semBrilho = !!window.__semBrilho;
    window.__cen = cen; }, CEN);
  // prepara o momento
  if (CEN === "defesa") await pg.waitForTimeout(9000);
  if (CEN === "fogo") { await pg.waitForTimeout(8000); await pg.evaluate(() => { const B = Batalha.B; B.furia.v = 1; }); }
  if (CEN === "ataque" || CEN === "ninho") { await pg.evaluate(() => { Batalha.mudarPostura("atacar"); }); await pg.waitForTimeout(CEN === "ninho" ? 15000 : 9000); if (CEN === "ninho") await pg.evaluate(() => { const n = Batalha.ninhoFrente(); if (n) n.vida = Math.min(n.vida, 1700); }); }
  const dir = path.join(__dirname, "saida", "g_" + CEN + "_" + DEV); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const r = await pg.evaluate(() => { const c = Visor.canvas.getBoundingClientRect(); return { w: innerWidth, h: innerHeight }; });
  const n = Math.round(SEG * FPS), t0 = Date.now();
  // relógio da página na mão: cada quadro do GIF vale exatamente 1/FPS segundos de jogo (o GIF sai no ritmo real, sem acelerar)
  await pg.clock.pauseAt(new Date(Date.now() + 300)); const tb0 = await pg.evaluate(() => Batalha.B.tBatalha);
  for (let i = 0; i < n; i++) {
    await pg.clock.runFor(Math.round(1000 / FPS));
    if (CEN === "fogo" && i === 3) await pg.evaluate(() => { document.getElementById("btnFuria").click(); });
    if (CEN === "fogo" && i === Math.round(n * 0.45)) await pg.keyboard.press("KeyQ").catch(() => {});
    if (CEN === "fogo" && i === Math.round(n * 0.7)) await pg.keyboard.press("KeyE").catch(() => {});
    if ((CEN === "defesa" || CEN === "fogo") && i % Math.max(2, Math.round(FPS * 0.9)) === 1) await pg.evaluate(() => { Batalha.atirarMorteiro(); });
    await pg.screenshot({ path: path.join(dir, String(i).padStart(3, "0") + ".png") });
  }
  console.log("tempo de jogo gravado:", ((await pg.evaluate(() => Batalha.B.tBatalha)) - tb0).toFixed(2), "s para", (n / FPS).toFixed(2), "s de GIF");
  console.log(CEN, DEV, "quadros", n, "em", ((Date.now() - t0) / 1000).toFixed(1) + "s", "erros", erros, await pg.evaluate(() => { const B = Batalha.B; return "estado " + B.estado + " z " + B.zumbis.length + " onda " + B.onda + " ninhos " + B.ninhos.map(n => Math.round(n.vida)).join("/"); }));
  await br.close(); srv.close();
})();
