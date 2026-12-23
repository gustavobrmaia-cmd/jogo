"use strict";
// =========================
// PÁGINA DE TESTE: node ferramentas/pagina.js "Nome do jogo" [saida.html]   (depois de construir.js)
// O dist/index.html sem o SDK do Poki, que na página hospedada (Artifact do Claude) não existe: sem SDK o jogo funciona igual, só sem
// anúncios. Publique junto os arquivos de dist/ no mesmo caminho.
// =========================
const fs = require("fs"), path = require("path");
const nome = process.argv[2] || "Jogo", saida = process.argv[3] || path.join(__dirname, "..", "dist-pagina.html");
const SOBRE = "Test build of a top-down pixel art endless driving game. The car drives itself down a two-lane street; hold the screen or space to fire two side lasers at walls and empty crossings, and let go for people, trees and traffic. Points become coins for cars and powers. Colourful retro arcade look.";
let h = fs.readFileSync(path.join(__dirname, "..", "dist", "index.html"), "utf8");
h = h.replace(/<script src="https:\/\/game-cdn\.poki\.com[^>]*><\/script>/, "").replace(/<title>[\s\S]*?<\/title>/i, () => "<title>" + nome.replace(/[<>&]/g, "") + '</title>\n<meta name="claude:search" content="' + SOBRE + '">');
if (!/^<!doctype html>/i.test(h) || /poki\.com\/scripts/.test(h)) throw new Error("dist/index.html diferente do esperado");
fs.writeFileSync(saida, h);
console.log(saida + " (" + h.length + " letras)");
