// node fotos.js <pc|pe> [dist]  -> fotos de todas as telas em ferramentas/gravar/saida/fotos_<dev>/NN_nome.png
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
  const ctx = await br.newContext({ viewport: vp, hasTouch: DEV === "pe", isMobile: DEV === "pe", deviceScaleFactor: DEV === "pe" ? 2 : 1 });
  await ctx.route(/poki\.com/, r => r.fulfill({ status: 200, contentType: "text/javascript", body: SDK }));
  const pg = await ctx.newPage(); let erros = 0; pg.on("pageerror", e => { erros++; console.log("ERRO", e.message); });
  await pg.goto("http://localhost:" + srv.address().port + "/index.html?menu");
  await pg.waitForFunction(() => typeof Telas !== "undefined" && Telas.atual === "menu", null, { timeout: 15000 });
  const dir = path.join(__dirname, "saida", "fotos_" + DEV); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let k = 0; const foto = async (nome) => { k++; await pg.screenshot({ path: path.join(dir, String(k).padStart(2, "0") + "_" + nome + ".png") }); console.log("foto", nome, await pg.evaluate(() => Telas.atual)); };
  const t = (ms) => pg.waitForTimeout(ms);
  await pg.evaluate(() => { trocarIdioma("pt"); CARTAS.forEach(c => { Progresso.d.cartas[c.id] = { n: 3, c: 0 }; }); Progresso.d.vitorias = 9; Progresso.d.fase = 7; Progresso.d.moedas = 2500;
    Progresso.d.deck = ["fuzileiros", "atiradores", "metralhadora", "tanque", "bazuca", "granadeiros", "lancachamas", "misseis", "medicos", "blindado"]; Progresso.garantir(); Telas.ir("menu"); });
  await t(1500); await foto("menu");
  await pg.evaluate(() => Telas.acao("mapa")); await t(500); await foto("mapa");
  await pg.evaluate(() => Telas.abrir("ficha", { fase: 7 })); await t(500); await foto("ficha_fase");
  await pg.evaluate(() => { Telas.ir("menu"); Telas.acao("deck"); }); await t(500); await foto("cartas");
  await pg.click('#t-deck [data-acao="formacoes"]'); await t(400); await pg.click('.formaPeca[data-id="atiradores"]').catch(() => {}); await t(250); await foto("formacoes");
  await pg.evaluate(() => { Telas.ir("menu"); Telas.ir("base"); }); await t(900); await foto("base");
  await pg.evaluate(() => { Telas.ir("menu"); Telas.ir("versus"); }); await t(500); await foto("versus_escolha");
  const batalha = async (fase) => { await pg.evaluate((f) => { Telas.ir("menu"); Telas.ir("jogo", { fase: f }); }, fase); await t(1200);
    await pg.evaluate(() => { const B = Batalha.B; B.recursos = 99999; ["metralhadora", "metralhadora", "tanque", "fuzileiros", "atiradores", "bazuca", "granadeiros", "lancachamas", "blindado", "misseis", "medicos", "fuzileiros"].forEach(id => { Batalha.jogarCarta(id); });
      B.recursos = 2400; B.suportes.forEach(s => { s.cd = 0; }); Cena.qualidade.fixo = true; Cena.qualidade.semBrilho = false; }); };
  // defesa de noite (fase 6): a onda batendo no muro, morteiro caindo
  await batalha(6); await t(9000); await pg.evaluate(() => Batalha.atirarMorteiro()); await t(1500); await foto("batalha_defesa");
  await pg.evaluate(() => { Batalha.B.furia.v = 1; }); await t(200); await pg.click("#btnFuria").catch(() => {}); await t(900); await foto("batalha_fogo_total");
  await pg.keyboard.press("Escape").catch(() => {}); await pg.evaluate(() => { if (Telas.atual !== "pausa") Telas.acao("pausar"); }); await t(400); await foto("pausa");
  // trégua (fase 3): campo limpo, contagem para a próxima onda
  await batalha(3); await pg.evaluate(() => { const B = Batalha.B; for (let i = 0; i < 4000 && !B.limpo && B.estado === "batalha"; i++) { B.zumbis.forEach(z => { if (z.vivo && !z.sub) z.vida = 0; }); B.zumbis.length = 0; Batalha.passo(1 / 30); } }); await t(900); await foto("batalha_tregua");
  // ataque de dia (fase 1): a tropa em formação no ninho
  await batalha(1); await pg.evaluate(() => Batalha.mudarPostura("atacar")); await t(9500); await foto("batalha_ataque");
  await pg.evaluate(() => { const n = Batalha.ninhoFrente(); if (n) n.vida = Math.min(n.vida, 300); }); 
  await pg.waitForFunction(() => Batalha.B.ninhosMortos >= 1 || Batalha.B.estado !== "batalha", null, { timeout: 20000 }).catch(() => {}); await t(450); await foto("ninho_caindo");
  await pg.waitForFunction(() => Telas.atual === "resultado", null, { timeout: 20000 }).catch(() => {}); await t(700); await foto("vitoria");
  // ataque de noite com chuva (fase 8)
  await batalha(8); await pg.evaluate(() => Batalha.mudarPostura("atacar")); await t(11000); await foto("batalha_ataque_noite");
  // Humanos x Zumbis (jogando de zumbi)
  await pg.evaluate(() => { Telas.ir("menu"); Telas.ir("versus"); }); await t(400); await pg.click('#t-versus [data-acao="vsZumbis"]').catch(() => {}); await t(1500);
  await pg.evaluate(() => { const B = Batalha.B; if (B.estado === "preparando") Batalha.comecar(); }); await t(300);
  for (let i = 0; i < 6; i++) { await pg.evaluate((j) => { const B = Batalha.B; if (B.versus) { B.versus.praga = 999; const c = B.versus.cartas[j % B.versus.cartas.length]; if (c) { c.cd = 0; Batalha.jogarHorda(c.id); } } }, i); await t(700); }
  await t(3000); await foto("versus_zumbis");
  console.log(DEV, "fotos", k, "erros", erros);
  await br.close(); srv.close();
})();
