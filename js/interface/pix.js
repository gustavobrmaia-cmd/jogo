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
    certo: { c: { a: "#0e3a16", b: "#7ef08a" }, m: ["...........", "...........", ".........bb", "........bb.", ".......bb..", "bb....bb...", ".bb..bb....", "..bbbb.....", "...bb......", "...........", "..........."] },
    // v15: reforços (r_), regras da Zona Vermelha (x_), missões, modos e a mão do tutorial
    r_dano: { c: { a: "#1a2238", b: "#ffd23f", c: "#c8641a", d: "#fff6c8" }, m: [".....a.....", "....aba....", "...abdba...", "...abdba...", "...abbba...", "...acbca...", "...acbca...", "...acbca...", "...acbca...", "..aaaaaaa..", "..........."] },
    r_cadencia: { c: { a: "#ffffff", b: "#8fd0ff" }, m: [".....a.....", "....aaa....", "...aa.aa...", "..aa...aa..", ".aa..b..aa.", "....bbb....", "...bb.bb...", "..bb...bb..", ".bb.....bb.", "...........", "..........."] },
    r_vida: { c: { a: "#4a0e22", b: "#ff5f7e", c: "#ffc4d0" }, m: ["...........", "..aaa.aaa..", ".abbbabbba.", "abcbbbbbbba", "abcbbbbbbba", "abbbbbbbbba", ".abbbbbbba.", "..abbbbba..", "...abbba...", "....aba....", ".....a....."] },
    r_critico: { c: { a: "#ffffff", b: "#ff5a4a" }, m: [".....a.....", "...aaaaa...", "..a..a..a..", ".a...a...a.", ".a..bbb..a.", "aaaabbbaaaa", ".a..bbb..a.", ".a...a...a.", "..a..a..a..", "...aaaaa...", ".....a....."] },
    r_morteiro: { c: { a: "#1c1426", b: "#7a8a4a", c: "#b8c878", d: "#ffb52b" }, m: [".....a.....", "....aba....", "...abcba...", "..abbcbba..", "..abbcbba..", "..addddda..", "..abbcbba..", "..abbcbba..", "...abcba...", "..aabbbaa..", "..a.aaa.a.."] },
    r_recarga: { c: { a: "#ffffff", b: "#ffd23f" }, m: ["...aaaa..a.", "..aa..aa.a.", ".aa....aaa.", ".a....aaaa.", ".a...b.....", ".a...bbb...", ".a.......a.", ".aa.....aa.", "..aa...aa..", "...aaaaa...", "..........."] },
    r_gelo: { c: { a: "#e8fbff", b: "#7fd8ff" }, m: [".....a.....", "..a..a..a..", "...a.a.a...", ".a..bab..a.", "..a.bab.a..", "aaaaaaaaaaa", "..a.bab.a..", ".a..bab..a.", "...a.a.a...", "..a..a..a..", ".....a....."] },
    r_raio: { c: { a: "#ff5a1f", b: "#ffb52b", c: "#fff6c8" }, m: ["a....a....a", ".a...a...a.", "..a.bbb.a..", "...bbcbb...", "..bbcccbb..", "aabcccccbaa", "..bbcccbb..", "...bbcbb...", "..a.bbb.a..", ".a...a...a.", "a....a....a"] },
    r_muro: { c: { a: "#1a2238", b: "#b8c4dc", c: "#8390b0" }, m: ["...........", "aaaaaaaaaaa", "abbbabbbabb", "acccaccccac", "aaaaaaaaaaa", "abababbbabb", "acacacccacc", "aaaaaaaaaaa", "abbbabbbabb", "acccacccacc", "aaaaaaaaaaa"] },
    r_espinhos: { c: { a: "#1a2238", b: "#e4ecf8", c: "#8390b0" }, m: ["...........", "..a...a...a", ".aba.aba.ab", ".aba.aba.ab", ".aba.aba.ab", "abcbabcbabc", "abcbabcbabc", "aaaaaaaaaaa", "acccccccccc", "acccccccccc", "aaaaaaaaaaa"] },
    r_renda: { c: { a: "#5a3208", b: "#ffb52b", c: "#ffe066", d: "#fff6c8" }, m: ["...........", "....aaaaaa.", "...accccca.", "..acddccba.", "..accccbba.", "..aaaaaaaa.", ".aaaaaaaaaa", "accccacccca", "addcbaddcba", "abbbbabbbba", "aaaaaaaaaaa"] },
    r_desconto: { c: { a: "#5a3208", b: "#ffd23f", c: "#fff6c8", d: "#2c8846" }, m: ["..aaaaa....", ".abbbbba...", "abcbbbbba..", "abcbdbbba..", "abbbdbbba..", "abdddddba..", "abbdddbba..", ".abbdbba.dd", "..aaaaa.ddd", "........dd.", "..........."] },
    r_apoio: { c: { a: "#1c1426", b: "#ff5a4a", c: "#ffffff", d: "#c89a5a" }, m: ["...aaaaa...", ".aabbcbbaa.", "abbbcccbbba", "abbcccccbba", "aaaaaaaaaaa", ".a..a.a..a.", "..a.a.a.a..", "...aaaaa...", "...addda...", "...addda...", "...aaaaa..."] },
    r_cura: { c: { a: "#0e3a16", b: "#5de08a", c: "#c8ffd8" }, m: ["...........", "....aaa....", "....aba....", "....aba....", ".aaaabaaaa.", ".abbbcbbba.", ".aaaabaaaa.", "....aba....", "....aba....", "....aaa....", "..........."] },
    r_chuva: { c: { a: "#1c1426", b: "#b8c878", c: "#ffb52b" }, m: [".a.........", "aba...a....", "aba..aba...", "aca..aba.a.", "aba..acaaba", ".a...abaaba", "c.c...a.aca", ".c...c.caba", "......c..a.", "........c.c", ".........c."] },
    r_cadeia: { c: { a: "#2a7a3a", b: "#8dffb4", c: "#ffffff" }, m: ["..a...a....", ".aba.aba...", "..abbba....", ".abbcbba..a", "..abbba..ab", ".aba.aba..a", "..a...a.ab.", ".....a..abb", "....aba.ab.", "...abcba..a", "....aba...."] },
    r_tempestade: { c: { a: "#ffe45a", b: "#ffffff", c: "#b8780a" }, m: ["......aaa..", ".....aba...", "....aba....", "...aba.....", "..abbaaa...", "..aaabbac..", "....abac...", "...abac....", "...aac.....", "..aac......", "..ac......."] },
    x_muros: { c: { a: "#1a2238", b: "#b8c4dc", c: "#8390b0", d: "#ff5a4a" }, m: [".....d.....", "aaaa.d.aaaa", "abb.dd..abb", "acc..d.accc", "aaaa.dd.aaa", "abab..d.abb", "acac.dd..cc", "aaaa.d..aaa", "abb.dd.abbb", "acc.d..accc", "aaa.dd.aaaa"] },
    x_morteiro: { c: { a: "#ffffff", b: "#ff5a4a" }, m: ["...aaaaa...", "..a.....a..", ".a...b...a.", "a....b....a", "a....b....a", "a....bbbb.a", "a.........a", "a.........a", ".a.......a.", "..a.....a..", "...aaaaa..."] },
    x_levanta: { c: { a: "#10300f", b: "#9df07a", c: "#6a4a2a" }, m: [".a..a..a...", "abaabaaba..", "abaabaaba..", "abaabaabaa.", "abbbbbbaaba", "abbbbbbabba", ".abbbbbbba.", "..abbbbba..", "..abbbba...", "cccccccccc.", ".cccccccc.."] },
    trofeu: { c: { a: "#5a3208", b: "#ffd23f", c: "#fff6c8" }, m: [".aaaaaaaaa.", ".abcbbbbba.", "aabcbbbbbaa", "a.bcbbbbb.a", "aabcbbbbbaa", "..abcbbba..", "...abbba...", "....aba....", "....aba....", "..aabbbaa..", "..aaaaaaa.."] },
    missao: { c: { a: "#3a2412", b: "#f4ead0", c: "#b8a888", d: "#2c8846", e: "#c0cadc" }, m: ["....eee....", ".aaaeeeaaa.", ".abbeeebba.", ".abbbbbbba.", ".abdbcccba.", ".abdbbbbba.", ".abbbcccba.", ".abdbbbbba.", ".abdbcccba.", ".abbbbbbba.", ".aaaaaaaaa."] },
    modos: { c: { a: "#1a2238", b: "#e4ecf8", c: "#c89a3a" }, m: ["bb.......bb", "bbb.....bbb", ".bbb...bbb.", "..bbb.bbb..", "...bbbbb...", "....bbb....", "...bbbbb...", "c.bbb.bbb.c", ".ccb...bcc.", ".cc.....cc.", "c..c...c..c"] },
    sobrev: { c: { a: "#1a2238", b: "#ff7a3c", c: "#ffe066", d: "#fff6c8" }, m: [".....a.....", "....aba....", "..a.abba...", ".abaabba.a.", ".abbabbbaba", "abbbbbbbbba", "abbcbbcbbba", "abccbccccba", "abcdccddcba", ".abcdddcba.", "..aaaaaaa.."] },
    mao: { c: { a: "#150e2a", b: "#ffffff", c: "#c8c6e0" }, m: ["...aa......", "..abba.....", "..abba.....", "..abba.....", "..abbaaaa..", ".aabbabbaaa", "abaabbbbabb", "abbabbbbbbb", ".abbbbbbbbc", "..abbbbbbc.", "...abbbbcc."] }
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
