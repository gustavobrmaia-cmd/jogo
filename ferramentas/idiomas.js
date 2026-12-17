"use strict";
// =========================
// CONFERE OS 15 IDIOMAS: mesmas chaves que o inglês e os mesmos {0} {1}. Mostra o que falta ou sobra.
//   node ferramentas/idiomas.js        (sai com código 1 se tiver problema)
// Texto novo: coloque a chave em TODOS os arquivos de js/idiomas/textos/ e rode isto.
// =========================
const fs = require("fs"), path = require("path"), vm = require("vm");
const PASTA = path.join(__dirname, "..", "js", "idiomas", "textos"), ctx = { TEXTOS: {} };
vm.createContext(ctx);
const arquivos = fs.readdirSync(PASTA).filter((f) => f.endsWith(".js"));
arquivos.forEach((f) => vm.runInContext(fs.readFileSync(path.join(PASTA, f), "utf8"), ctx, { filename: f }));
const en = ctx.TEXTOS.en, chaves = Object.keys(en), marca = (s) => (String(s).match(/\{\d\}/g) || []).sort().join("");
let problemas = 0;
const idiomasJs = fs.readFileSync(path.join(__dirname, "..", "js", "idiomas", "idiomas.js"), "utf8");
const lista = [...idiomasJs.matchAll(/\{ id: "([a-z]{2})"/g)].map((m) => m[1]);
lista.forEach((id) => { if (!ctx.TEXTOS[id]) { console.log("FALTA o arquivo do idioma " + id); problemas++; } });
Object.keys(ctx.TEXTOS).forEach((id) => {
  const d = ctx.TEXTOS[id];
  chaves.forEach((k) => {
    if (d[k] === undefined) { console.log(id + ": falta " + k); problemas++; }
    else if (marca(d[k]) !== marca(en[k])) { console.log(id + ": {0}/{1} diferente em " + k); problemas++; }
  });
  Object.keys(d).forEach((k) => { if (en[k] === undefined) { console.log(id + ": sobra " + k + " (não existe no inglês)"); problemas++; } });
});
console.log(Object.keys(ctx.TEXTOS).length + " idiomas, " + chaves.length + " chaves: " + (problemas ? problemas + " problema(s)" : "tudo certo"));
process.exit(problemas ? 1 : 0);
