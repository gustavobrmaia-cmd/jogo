// node ferramentas/gravar/cenarios.js <pc|pe> [dist]  -> uma foto de cada fase (só a cena, sem os botões) em ferramentas/gravar/saida/cenarios_<dev>/fNN_<cenario>.png
// Depois: python3 ferramentas/gravar/folha_cenarios.py ferramentas/gravar/saida/cenarios_pc saida.png   (junta as 10 numa folha com legenda)
const http = require("http"), fs = require("fs"), path = require("path");
const RAIZ = path.resolve(__dirname, "..", ".."), DEV = process.argv[2] || "pc", SITE = process.argv[3] === "dist" ? path.join(RAIZ, "dist") : RAIZ;
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".woff2": "font/woff2" };
const srv = http.createServer((req, res) => { const rel = decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, "") || "index.html";
  fs.readFile(path.join(SITE, rel), (e, d) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, { "Content-Type": TIPOS[path.extname(rel)] || "application/octet-stream" }); res.end(d); }); });
const SDK = `window.PokiSDK={init:()=>Promise.resolve(),gameLoadingFinished:()=>{},gameplayStart:()=>{},gameplayStop:()=>{},commercialBreak:()=>Promise.resolve(),rewardedBreak:()=>Promise.resolve(true),measure:()=>{},movePill:()=>{},getURLParam:()=>""};`;
(async () => {
  await new Promise(ok => srv.listen(0, ok));
  const { chromium } = require("playwright"), br = await chromium.launch();
  const vp = DEV === "pe" ? { width: 412, height: 915 } : { width: 1280, height: 720 };
  const ctx = await br.newContext({ viewport: vp, hasTouch: DEV === "pe", isMobile: DEV === "pe", deviceScaleFactor: 1 });
  await ctx.route(/poki\.com/, r => r.fulfill({ status: 200, contentType: "text/javascript", body: SDK }));
  const pg = await ctx.newPage(); let erros = 0; pg.on("pageerror", e => { erros++; console.log("ERRO", e.message); });
  await pg.goto("http://localhost:" + srv.address().port + "/index.html?menu");
  await pg.waitForFunction(() => typeof Telas !== "undefined" && Telas.atual === "menu", null, { timeout: 15000 });
  const dir = path.join(__dirname, "saida", "cenarios_" + DEV); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  await pg.evaluate(() => { trocarIdioma("pt"); Progresso.d.vitorias = 9; Progresso.d.fase = 10; Progresso.garantir(); });
  const n = await pg.evaluate(() => FASES.length), camX = +(process.env.CAM || 0);
  for (let f = 1; f <= n; f++) {
    await pg.evaluate((f) => { Telas.ir("menu"); Telas.ir("jogo", { fase: f }); Cena.qualidade.fixo = true; Cena.qualidade.semBrilho = false; }, f);
    await pg.waitForFunction(() => Cena.cenario().pronto && !Cena.cenario().trocando, null, { timeout: 10000 }).catch(() => console.log("fase", f, "ficou com a cidade padrão"));
    if (camX) await pg.evaluate((x) => { Cena.cam.auto = false; Cena.cam.alvoX = x; Cena.cam.x = x; }, camX);
    await pg.waitForTimeout(900);
    await pg.evaluate(() => { document.querySelectorAll(".tela").forEach((e) => { e.style.visibility = "hidden"; }); });
    const id = await pg.evaluate(() => Cena.cenario().id || "padrao");
    await pg.screenshot({ path: path.join(dir, "f" + String(f).padStart(2, "0") + "_" + id + ".png") }); console.log("fase", f, id);
    await pg.evaluate(() => { document.querySelectorAll(".tela").forEach((e) => { e.style.visibility = ""; }); });
  }
  console.log(DEV, "fotos", n, "erros", erros);
  await br.close(); srv.close();
})();
