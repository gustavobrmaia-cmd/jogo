"use strict";
// =========================
// PÁGINA DE TESTE: node ferramentas/pagina.js "Nome do jogo" [saida.html]   (depois de construir.js)
// Tira do dist/index.html o que a página hospedada (Artifact do Claude) já põe sozinha (doctype, html, head, body) e o SDK do
// Poki, que lá não existe: sem SDK o jogo funciona igual, só sem anúncios. Publique junto os arquivos de dist/ no mesmo caminho.
// =========================
const fs = require("fs"), path = require("path");
const nome = process.argv[2] || "Jogo", saida = process.argv[3] || path.join(__dirname, "..", "dist-pagina.html");
let h = fs.readFileSync(path.join(__dirname, "..", "dist", "index.html"), "utf8");
h = h.replace(/<!DOCTYPE[^>]*>|<\/?html[^>]*>|<\/?head>|<\/?body[^>]*>|<meta[^>]*>|<title>[\s\S]*?<\/title>/gi, "").replace(/<script src="https:\/\/game-cdn\.poki\.com[^>]*><\/script>/, "");
h = "<title>" + nome.replace(/[<>&]/g, "") + "</title>\n<style>:root { color-scheme: dark; }</style>\n" + h.replace(/^\s*\n/gm, "").trim() + "\n";
fs.writeFileSync(saida, h);
console.log(saida + " (" + h.length + " letras)");
