"use strict";

// =========================
// PIX: ícones pequenos em pixel art, desenhados aqui mesmo (nada de emoji nem de imagem de fora). Cada ícone é uma grade de 11x11
// letras; cada letra é uma cor da paleta dele e "." é vazio. Pix.icone("cadeado") devolve um <canvas class="pix">;
// Pix.ameaca("blindado") devolve o selo colorido de uma AMEAÇA (zumbis.js) com o ícone dentro.
// =========================
const Pix = (function() {
  const D = {
    enxame: { c: { a: "#10300f", b: "#9df07a" }, m: ["...........", "....aaa....", "...abbba...", "...abbba...", "....aaa....", ".aaa...aaa.", "abbba.abbba", "abbba.abbba", ".aaa...aaa.", "...........", "..........."] },
    rapido: { c: { a: "#ffffff" }, m: ["...........", ".aa...aa...", "..aa...aa..", "...aa...aa.", "....aa...aa", "....aa...aa", "...aa...aa.", "..aa...aa..", ".aa...aa...", "...........", "..........."] },
    blindado: { c: { a: "#1a2238", b: "#c0cadc", c: "#ffffff" }, m: ["...........", ".aaaaaaaaa.", ".abbbcbbba.", ".abbbcbbba.", ".abbbcbbba.", ".accccccca.", ".abbbcbbba.", "..abbcbba..", "...abcba...", "....aaa....", "..........."] },
    cuspidor: { c: { a: "#2a4208", b: "#d8f060", c: "#fbffd0" }, m: ["...........", ".....a.....", "....aba....", "....aba....", "...abbba...", "..abbbbba..", "..abcbbba..", "..abcbbba..", "...abbba...", "....aaa....", "..........."] },
    bruto: { c: { a: "#4a1e0a", b: "#ffc890" }, m: ["...........", "..aaaaaaa..", ".abbabbaba.", ".abbabbaba.", ".abbabbaba.", ".abbbbbbba.", ".abbbbbbba.", "..abbbbba..", "..abbbbba..", "...aaaaa...", "..........."] },
    explosivo: { c: { a: "#1c1426", b: "#6a6480", c: "#ffe45a" }, m: [".......c.c.", "......c.c..", ".....aa....", "....aaaa...", "..aaaaaaa..", ".aabaaaaaa.", ".abaaaaaaa.", ".aaaaaaaaa.", ".aaaaaaaaa.", "..aaaaaaa..", "...aaaaa..."] },
    cavador: { c: { a: "#f0dcae", b: "#e4ecf8", c: "#3a2a18" }, m: ["...........", "........aa.", ".......aa..", "......aa...", ".....aa....", "....aa.....", "..bbaa.....", ".bbbb......", ".bbbb......", "..bb.......", "..........."] },
    chefe: { c: { a: "#ffd23f", b: "#ff5a4a", c: "#6fd8ff", d: "#b8780a" }, m: ["...........", "...........", ".a...a...a.", ".aa.aaa.aa.", ".aaaaaaaaa.", ".aaaaaaaaa.", ".abaacaaba.", ".aaaaaaaaa.", ".ddddddddd.", "...........", "..........."] },
    cadeado: { c: { a: "#d8d8e8", b: "#ffcc33", c: "#3a2a12" }, m: ["...........", "...aaaaa...", "..aa...aa..", "..aa...aa..", ".bbbbbbbbb.", ".bbbbcbbbb.", ".bbbbcbbbb.", ".bbbbbbbbb.", ".bbbbbbbbb.", "...........", "..........."] },
    mapa: { c: { a: "#7a1a12", b: "#ff5a4a", c: "#ffffff", d: "#ffd23f" }, m: ["...aaaaa...", "..abbbbba..", "..abbcbba..", "..abbbbba..", "...abbba...", "....aba....", ".....a.....", "...........", "d.d.....d.d", "...d.d.d...", "..........."] },
    base: { c: { a: "#7a9a4a", b: "#9aa6c8", c: "#ffe45a", d: "#3a2a18" }, m: ["...........", ".....a.....", "....aaa....", "...aaaaa...", "..aaaaaaa..", ".aaaaaaaaa.", ".bbbbbbbbb.", ".bcbbdbbcb.", ".bcbbdbbcb.", ".bbbbdbbbb.", "..........."] },
    certo: { c: { a: "#0e3a16", b: "#7ef08a" }, m: ["...........", "...........", ".........bb", "........bb.", ".......bb..", "bb....bb...", ".bb..bb....", "..bbbb.....", "...bb......", "...........", "..........."] }
  };
  function icone(nome) {
    const d = D[nome], cv = document.createElement("canvas"); cv.className = "pix"; cv.width = 11; cv.height = 11;
    if (!d) return cv;
    const g = cv.getContext("2d");
    d.m.forEach(function(lin, y) { for (let x = 0; x < lin.length; x++) { const k = lin[x]; if (k !== ".") { g.fillStyle = d.c[k]; g.fillRect(x, y, 1, 1); } } });
    return cv;
  }
  // selo de ameaça: <i class="am am-blindado"> com o desenho dentro; "apagada" = o deck não responde a ela
  function ameaca(id, apagada) { const e = document.createElement("i"); e.className = "am am-" + id + (apagada ? " apagada" : ""); e.dataset.am = id; e.appendChild(icone(id)); return e; }
  return { icone: icone, ameaca: ameaca, tem: function(n) { return !!D[n]; } };
})();
