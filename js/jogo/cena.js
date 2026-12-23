"use strict";

// =========================
// CENA: desenha a corrida. O mundo é pintado num canvas pequeno (1 pixel do mundo = 1 pixel dele) e ampliado por um número INTEIRO,
// então o pixel art fica sempre nítido. Por cima, em alta resolução: brilhos (soma de luz), letreiros e avisos.
// Celular em pé: a rua sobe. Tela deitada (PC): o mesmo desenho girado 90 graus, o carro anda para a direita e dá para ver mais longe.
// Coordenadas: (d, s) do motor -> x = U/2 + d, y = yCarro - (s - c.s), em pixels do mundo na posição "em pé".
// =========================
const Cena = (function() {
  const R = REGRAS, folhas = [], bx = document.createElement("canvas"), g = bx.getContext("2d");
  const v = { W: 0, H: 0, U: 262, V: 560, esc: 3, deitado: false, yCarro: 390, yc: 280 };
  const q = { nivel: 2, media: 16, espera: 3, fixo: false };   // qualidade: 2 tudo, 1 sem brilho extra, 0 mínimo (cai sozinha em aparelho lento)
  let c = null, tremor = 0, clarao = 0, claraoCor = "#fff", t = 0, luzAmb = [255, 255, 255], noite = 0, parado = 0, pulsoCombo = 0, laserCor = CARROS[0].laser, carroId = "vermelho", enfeite = false;
  const part = [], textos = [], marcas = [], rotF = {}, brilhos = {}, luzes = [];
  const AMB = { bairro: [255, 255, 255, 0], centro: [255, 216, 186, 0.25], neon: [126, 116, 214, 1], praia: [255, 250, 236, 0] };

  // ---------- carregar ----------
  function carregar(progresso) {
    let n = 0;
    return Promise.all(ATLAS_ARQ.map(function(a, i) {
      return new Promise(function(ok) { const im = new Image(); im.onload = im.onerror = function() { n++; progresso(n / ATLAS_ARQ.length); ok(); }; im.src = a; folhas[i] = im; });
    })).then(function() { Object.keys(ATLAS).forEach(function(k) { if (/^[ft]_/.test(k)) deitar(k); }); deitar("alvo"); medir(); });
  }
  // fachadas e telhados são desenhados de frente; aqui são deitados para cada lado da rua, com o chão (a porta) sempre virado para a rua:
  // à direita a coluna 0 é o chão; à esquerda o chão é a última coluna
  function deitar(k) {
    const a = ATLAS[k]; if (!a) return; const L = a[3], A = a[4]; rotF[k] = {};
    [-1, 1].forEach(function(l) {
      const cv = document.createElement("canvas"); cv.width = A; cv.height = L; const x = cv.getContext("2d"); x.imageSmoothingEnabled = false;
      if (l > 0) x.setTransform(0, 1, -1, 0, A, 0); else x.setTransform(0, -1, 1, 0, 0, L);
      try { x.drawImage(folhas[a[0]], a[1], a[2], L, A, 0, 0, L, A); } catch (e) { /* imagem não chegou */ }
      rotF[k][l] = cv;
    });
    if (k[0] === "f" && !/_e$/.test(k)) {   // cor média de cada altura: pinta a lateral do prédio que dá para o cruzamento
      const d = rotF[k][1].getContext("2d").getImageData(0, 0, A, L).data, cor = [];
      for (let x = 0; x < A; x++) { let r = 0, gg = 0, b = 0; for (let y = 2; y < L; y += 3) { const i = (y * A + x) * 4; r += d[i]; gg += d[i + 1]; b += d[i + 2]; } const n = Math.floor((L - 2) / 3) || 1; cor.push("rgb(" + Math.round(r / n * 0.62) + "," + Math.round(gg / n * 0.6) + "," + Math.round(b / n * 0.72) + ")"); }
      rotF[k].cor = cor;
    }
  }
  function medir() {
    const cv = Visor.canvas, menor = Math.min(cv.width, cv.height);
    v.esc = menor < 460 ? Math.max(1, Math.round(menor / 131) / 2) : Math.round(menor / 262);   // tela bem pequena: meia escala (1,5), senão a rua ficaria minúscula
    v.W = Math.ceil(cv.width / v.esc); v.H = Math.ceil(cv.height / v.esc); v.deitado = v.W > v.H;
    v.U = v.deitado ? v.H : v.W; v.V = v.deitado ? v.W : v.H; v.yCarro = Math.round(v.V * (v.deitado ? 0.79 : 0.68)); v.yc = Math.round(v.V * 0.5);
    if (bx.width !== v.W || bx.height !== v.H) { bx.width = v.W; bx.height = v.H; }
  }
  Avisos.ao("redimensionou", function() { if (folhas.length) medir(); });
  // posição do mundo -> unidades lógicas da tela (para letreiros e brilhos)
  function naTela(d, s) {
    const x = v.U / 2 + d, y = v.yCarro - (s - (c ? c.s : 0)), k = v.esc / (Visor.dpr * Visor.escala);
    return v.deitado ? { x: (v.W - y) * k, y: x * k } : { x: x * k, y: y * k };
  }

  // ---------- pedaços ----------
  function spr(nome, x, y) { const a = ATLAS[nome]; if (a) g.drawImage(folhas[a[0]], a[1], a[2], a[3], a[4], Math.round(x - a[3] / 2), Math.round(y - a[4] / 2), a[3], a[4]); }
  function sprG(nome, x, y, ang, esc) {   // girado (pessoa andando para trás, carro de lado...)
    const a = ATLAS[nome]; if (!a) return; g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(ang); if (esc) g.scale(esc, esc); g.drawImage(folhas[a[0]], a[1], a[2], a[3], a[4], -Math.floor(a[3] / 2), -Math.floor(a[4] / 2), a[3], a[4]); g.restore();
  }
  function sombra(x, y, w, h, al) { g.fillStyle = "rgba(20,10,40," + (al || 0.28) + ")"; x = Math.round(x); y = Math.round(y); g.fillRect(x - w / 2 + 1, y - h / 2, w - 2, h); g.fillRect(x - w / 2, y - h / 2 + 1, w, h - 2); }
  function brilhoDe(cor) {
    if (!brilhos[cor]) {
      const b = document.createElement("canvas"); b.width = b.height = 64; const x = b.getContext("2d"), gr = x.createRadialGradient(32, 32, 1, 32, 32, 32);
      gr.addColorStop(0, cor); gr.addColorStop(0.25, cor + "99"); gr.addColorStop(0.6, cor + "2a"); gr.addColorStop(1, cor + "00"); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); brilhos[cor] = b;
    }
    return brilhos[cor];
  }
  function brilho(d, s, raio, cor, al) { if (q.nivel > 0) luzes.push([d, s, raio, cor, al === undefined ? 1 : al]); }

  // ---------- prédios de cada quadra (sorteados pela semente dela) ----------
  function sorteio(sem) { let x = sem || 1; return function() { x = (x * 16807 + 11) % 2147483647; return x / 2147483647; }; }
  function predios(qd) {
    if (qd.predios) return qd.predios;
    const id = BAIRROS[qd.bairro].id, r = sorteio(qd.semente || 77), n = PREDIOS[id], l = { "-1": [], "1": [] };
    [-1, 1].forEach(function(lado) {
      let s = qd.s0, ant = -1;
      while (qd.s1 - s > 54) {
        let k = Math.floor(r() * n); if (k === ant) k = (k + 1) % n; const a = ATLAS["f_" + id + k]; ant = k;
        if (s + a[3] > qd.s1) { let ok = false; for (let j = 0; j < n; j++) if (s + ATLAS["f_" + id + j][3] <= qd.s1) { k = j; ok = true; break; } if (!ok) break; }
        const L = ATLAS["f_" + id + k][3]; l[lado].push({ s0: s, L: L, f: "f_" + id + k, t: "t_" + id + k }); s += L;
        if (r() < 0.22 && qd.s1 - s > 90) { const m = 16 + Math.floor(r() * 26); l[lado].push({ s0: s, L: m, f: "f_" + id + "_m", t: "t_" + id + "_m" }); s += m; }
      }
      if (qd.s1 - s > 0) l[lado].push({ s0: s, L: Math.min(96, Math.round(qd.s1 - s)), f: "f_" + id + "_m", t: "t_" + id + "_m" });
    });
    qd.predios = l; return l;
  }
  const INCL = 0.0021;   // quanto o alto do prédio "foge" do centro da tela, por pixel de altura
  function predio(p, lado) {
    const y1 = v.yCarro + c.s - p.s0, y0 = y1 - p.L; if (y1 < -50 || y0 > v.V + 50) return;
    const rf = rotF[p.f], rt = rotF[p.t]; if (!rf || !rt) return;
    const A = rf[1].width, x0 = v.U / 2 + lado * R.parede, larg = v.U / 2 - R.parede, ofs = lado > 0 ? 0 : rf[1].height - p.L, kT = 1 + A * INCL;
    const ya = Math.round(v.yc + (y0 - v.yc) * kT), yz = Math.round(v.yc + (y1 - v.yc) * kT);
    // lateral que aparece (a de baixo se o prédio está acima do centro, e vice-versa)
    const lat = y1 < v.yc ? y1 : y0 > v.yc ? y0 : 0;
    if (lat) for (let j = 0; j < A; j += 2) { const a = Math.round(v.yc + (lat - v.yc) * (1 + j * INCL)), b = Math.round(v.yc + (lat - v.yc) * (1 + (j + 2) * INCL)); if (a !== b) { g.fillStyle = rf.cor[j]; g.fillRect(lado > 0 ? x0 + j : 0, Math.min(a, b), larg - j, Math.abs(a - b)); } }
    // telhado
    const xr = lado > 0 ? x0 + A : x0 - A - 64; g.drawImage(rt[lado], 0, lado > 0 ? 0 : Math.max(0, rt[1].height - p.L), 64, p.L, xr, ya, 64, yz - ya);
    // fachada, coluna por coluna
    tiras(rf[lado], lado, A, x0, y0, y1, ofs, p.L);
  }
  // fachada em perspectiva: colunas seguidas que caem na mesma altura de tela saem numa tira só (metade dos desenhos)
  function tiras(im, lado, A, x0, y0, y1, ofs, L) {
    let j0 = 0, a0 = 0, b0 = 0;
    for (let j = 0; j <= A; j++) {
      const k = 1 + j * INCL, a = Math.round(v.yc + (y0 - v.yc) * k), b = Math.round(v.yc + (y1 - v.yc) * k);
      if (j && (a !== a0 || b !== b0 || j === A)) { const n = j - j0; g.drawImage(im, lado > 0 ? j0 : A - j, ofs, n, L, lado > 0 ? x0 + j0 : x0 - j, a0, n, b0 - a0); j0 = j; }
      if (j === j0) { a0 = a; b0 = b; }
    }
  }
  function acesos(p, lado) {   // só as cores que brilham, por cima do escuro da noite
    const rf = rotF[p.f + "_e"]; if (!rf) return; const y1 = v.yCarro + c.s - p.s0, y0 = y1 - p.L; if (y1 < -30 || y0 > v.V + 30) return;
    const A = rf[1].width, x0 = v.U / 2 + lado * R.parede, ofs = lado > 0 ? 0 : rf[1].height - p.L;
    tiras(rf[lado], lado, A, x0, y0, y1, ofs, p.L);
  }

  // ---------- partículas ----------
  function solta(d, s, vd, vs, vida, cor, tam, op) { if (part.length > (q.nivel === 2 ? 520 : q.nivel ? 300 : 140)) part.shift(); const p = { d: d, s: s, vd: vd, vs: vs, t: 0, vida: vida, cor: cor, tam: tam || 1, z: 0, vz: 0, gr: 0, atrito: 2, spr: "" }; if (op) Object.assign(p, op); part.push(p); return p; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function um(l) { return l[Math.floor(Math.random() * l.length)]; }
  function explode(d, s, n, cores, forca, op) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, f = forca * (0.3 + Math.random()); solta(d, s, Math.cos(a) * f, Math.sin(a) * f, rnd(0.3, 0.8), um(cores), Math.random() < 0.4 ? 2 : 1, Object.assign({ vz: rnd(20, 70), gr: 190 }, op || {})); } }
  function fumaca(d, s, n, f) { for (let i = 0; i < n; i++) solta(d + rnd(-4, 4), s + rnd(-4, 4), rnd(-f, f), rnd(-f, f), rnd(0.5, 1.1), "", 1, { spr: "fumaca", atrito: 1.4 }); }
  function moedas(d, s, n) { for (let i = 0; i < n; i++) solta(d, s, rnd(-70, 70) - Math.sign(d) * 40, rnd(-40, 90) + c.v, rnd(0.6, 1.1), "", 1, { spr: "moeda", vz: rnd(50, 110), gr: 230, atrito: 1 }); }

  // ---------- letreiros ----------
  // op: tam (unidades lógicas), cor, borda, vida, sobe, d/s (presos no mundo), x/y (fração da tela) ou linha (0 a 3: empilhados junto do carro, sem um cobrir o outro)
  function letreiro(texto, op) {
    const e = Object.assign({ texto: String(texto), t: 0, vida: 0.9, tam: 44, cor: "#ffffff", borda: "#1a1230", sobe: 60, gira: 0 }, op);
    if (e.canal) for (let i = textos.length - 1; i >= 0; i--) if (textos[i].canal === e.canal) textos.splice(i, 1);
    if (textos.length > 22) textos.shift(); textos.push(e); return e;
  }
  function desenharTextos(x, dt) {
    x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    for (let i = textos.length - 1; i >= 0; i--) {
      const e = textos[i]; e.t += dt; if (e.t >= e.vida) { textos.splice(i, 1); continue; }
      const k = e.t / e.vida, pop = e.t < 0.09 ? 0.5 + e.t / 0.09 * 0.75 : e.t < 0.2 ? 1.25 - (e.t - 0.09) / 0.11 * 0.25 : 1; let px, py;
      if (e.linha !== undefined) { const p = naTela(0, c.s); px = v.deitado ? p.x + 250 : p.x; py = v.deitado ? p.y + [0, -70, -150, 80][e.linha] - e.sobe * 0.4 * k : p.y - 120 - e.linha * 72 - e.sobe * 0.5 * k; }
      else if (e.d !== undefined) { const p = naTela(e.d, e.s); px = p.x; py = p.y - e.sobe * k; } else { px = Visor.largura * e.x; py = Visor.altura * e.y - e.sobe * k; }
      const usarFonte = function(tam) { x.font = peso() + tam + "px " + fonte(); }; let tam = Math.round(e.tam * pop); usarFonte(tam);
      const max = Visor.largura * 0.92; if (e.larg === undefined) e.larg = x.measureText(e.texto).width / tam; if (e.larg * tam > max) { tam = Math.floor(max / e.larg); usarFonte(tam); }
      const meia = e.larg * tam / 2 + 8; px = limitar(px, meia, Visor.largura - meia);
      x.save(); x.globalAlpha = k > 0.75 ? (1 - k) * 4 : 1; x.translate(px, py); if (e.gira) x.rotate(e.gira * (1 - Math.min(1, e.t * 5)));
      if (e.balao) { x.fillStyle = "#1a1230"; x.fillRect(-meia - 4, -tam * 0.62 - 4, meia * 2 + 8, tam * 1.2 + 8); x.fillStyle = "#ffffff"; x.fillRect(-meia, -tam * 0.62, meia * 2, tam * 1.2); x.fillStyle = e.cor; x.fillText(e.texto, 0, 0); }
      else { x.lineWidth = Math.max(5, tam * 0.2); x.strokeStyle = e.borda; x.strokeText(e.texto, 0, 0); x.fillStyle = e.cor2 || "rgba(0,0,0,.35)"; x.fillText(e.texto, 0, tam * 0.07); x.fillStyle = e.cor; x.fillText(e.texto, 0, 0); }
      x.restore();
    }
  }
  function fonte() { return IDIOMA === "vi" || IDIOMA === "ja" ? 'system-ui, "Noto Sans", "Noto Sans JP", sans-serif' : '"Jersey 15", "Pixelify Sans", system-ui, sans-serif'; }
  function peso() { return IDIOMA === "vi" || IDIOMA === "ja" ? "800 " : ""; }

  // ---------- faixa (avisos grandes que atravessam a tela) e placa (tutorial: SEGURE / SOLTE) ----------
  const faixas2 = []; let placaTx = "", placaCor = "", placaForte = false, placaT = 0;
  function faixa(texto, cor, cima) { if (faixas2.length > 2) faixas2.splice(1, 1); faixas2.push({ texto: texto, cor: cor, cima: cima || "", t: 0 }); }
  function placa(texto, cor, forte) { if (texto !== placaTx) placaT = 0; placaTx = texto || ""; placaCor = cor; placaForte = !!forte; }
  function caber(x, texto, tam, max) { x.font = peso() + tam + "px " + fonte(); const w = x.measureText(texto).width; if (w > max) { tam = Math.floor(tam * max / w); x.font = peso() + tam + "px " + fonte(); } return tam; }
  function desenharAvisos(x, dt) {
    const L = Visor.largura, A = Visor.altura; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round";
    const f = faixas2[0];
    if (f) {
      f.t += dt; const vida = 1.7; if (f.t > vida) faixas2.shift(); else {
        const ent = Math.min(1, f.t / 0.16), sai = Math.max(0, (f.t - vida + 0.22) / 0.22), abre = ent * (1 - sai), y = A * (v.deitado ? 0.27 : 0.235), h = (f.cima ? 118 : 88) * abre, dx = (1 - ent) * -L * 0.6 + sai * L * 0.6;
        x.save(); x.globalAlpha = 0.86; x.fillStyle = "#1a1230"; x.fillRect(0, y - h / 2, L, h); x.globalAlpha = 1; x.fillStyle = f.cor; x.fillRect(0, y - h / 2 - 7, L, 7); x.fillRect(0, y + h / 2, L, 7);
        x.beginPath(); x.rect(0, y - h / 2, L, h); x.clip(); x.globalAlpha = 0.16; for (let i = -1; i < L / 60 + 1; i++) { const q = i * 60 + (f.t * 160) % 60; x.beginPath(); x.moveTo(q, y + h / 2); x.lineTo(q + 26, y + h / 2); x.lineTo(q + 56, y - h / 2); x.lineTo(q + 30, y - h / 2); x.fill(); } x.globalAlpha = 1;
        const c0 = L / 2 + dx; if (f.cima) { caber(x, f.cima, 34, L * 0.9); x.fillStyle = "#ffffff"; x.fillText(f.cima, c0, y - 32); }
        const tam = caber(x, f.texto, f.cima ? 66 : 64, L * 0.92), yy = y + (f.cima ? 16 : 0); x.lineWidth = tam * 0.16; x.strokeStyle = "#1a1230"; x.fillStyle = "rgba(0,0,0,.4)"; x.fillText(f.texto, c0, yy + 5); x.fillStyle = f.cor; x.fillText(f.texto, c0, yy); x.restore();
      }
    }
    if (placaTx) {
      placaT += dt; const y = A * (v.deitado ? 0.86 : 0.875), pop = placaT < 0.1 ? 0.7 + placaT * 4.5 : placaT < 0.2 ? 1.15 - (placaT - 0.1) * 1.5 : 1 + (placaForte ? Math.sin(t * 14) * 0.05 : 0);
      x.save(); x.translate(L / 2, y); x.scale(pop, pop); const tam = caber(x, placaTx, 78, L * 0.6), w = x.measureText(placaTx).width / 2 + 34, h = tam * 0.62; x.globalAlpha = placaForte ? 1 : 0.8;
      x.fillStyle = "#1a1230"; x.fillRect(-w - 7, -h, w * 2 + 14, h * 2); x.fillRect(-w, -h - 7, w * 2, h * 2 + 14); x.fillStyle = placaCor; x.fillRect(-w, -h, w * 2, h * 2); x.fillStyle = "rgba(255,255,255,.35)"; x.fillRect(-w, -h, w * 2, 6); x.fillStyle = "rgba(0,0,0,.25)"; x.fillRect(-w, h - 8, w * 2, 8);
      x.fillStyle = "rgba(0,0,0,.35)"; x.fillText(placaTx, 0, 5); x.fillStyle = "#ffffff"; x.fillText(placaTx, 0, 0); x.restore();
    }
  }

  // ---------- o que cada coisa mostra ----------
  const CORPO = { arvore: ["arvore0", "arvore1"], palmeira: ["palmeira0", "palmeira1"], hidrante: ["hidrante"], lixeira: ["lixeira"], correio: ["correio"], banco: ["banco"], cone: ["cone"], vaso: ["vaso0", "vaso1"], barraca: ["barraca0", "barraca1"], mesa: ["mesa0", "mesa1"] };
  const QUEBRA = { arvore: "arvoreX", palmeira: "palmeiraX", hidrante: "quebra_f", lixeira: "lixeiraX", correio: "quebra_a", banco: "quebra_m", cone: "quebra_f", vaso: "quebra_v", barraca: "quebra_g", mesa: "quebra_m" };
  const CACOS = { arvore: ["#3fae4a", "#7ad13f", "#2f7a3a"], palmeira: ["#3fae4a", "#7ad13f", "#c98a4a"], hidrante: ["#ff4438", "#c8f2ff"], lixeira: ["#ffd23f", "#ff7ab8", "#ffffff", "#3f9a8a"], correio: ["#ffffff", "#ffffff", "#2f78e0"], banco: ["#c9803a", "#8a5a34"], cone: ["#ff7a1f", "#ffffff"], vaso: ["#d8764a", "#ff5a8a", "#3fae4a"], barraca: ["#ff4d5e", "#ffffff", "#ffd23f"], mesa: ["#2aa8d8", "#ffffff", "#8a5a34"], pessoa: ["#453b5a", "#6a5e84", "#ffd23f"], carro: ["#c8f2ff", "#ffd23f", "#8f8ab0"] };
  function arvoreDe(o, b) { return b === "centro" ? ["arvore0", "arvore3"][o.cara % 2] : ["arvore0", "arvore1", "arvore2"][o.cara % 3]; }
  function veiculo(o) { return o.tipo === "onibus" ? "bus" + o.cara % 2 : /^moto/.test(o.tipo) ? "m" + o.cara % 4 : "v" + o.cara % 12; }
  function coisa(o) {
    const m = COISAS[o.tipo], x = v.U / 2 + o.lado * o.d, y = v.yCarro - (o.s - c.s); if (y < -60 || y > v.V + 60) return;
    const id = c.t - o.hit;   // há quanto tempo foi acertada
    if (o.some) g.globalAlpha = Math.max(0, 1 - (c.t - o.some) / 1.2);
    if (m.gente) {
      if (o.hit) { const pulo = id < 0.35 ? Math.sin(id / 0.35 * 3.14) * 9 : 0; sombra(x, y + 3, 11, 7); sprG("torrado" + Math.floor(id * 10) % 2, x, y - pulo, id < 0.35 ? 0 : Math.sin(id * 20) * 0.2, 1 + pulo * 0.03); }
      else { const fr = o.v ? Math.floor(c.t * 7 + o.fase) % 4 : 0, ang = o.v > 0 ? 0 : o.v < 0 ? Math.PI : o.lado > 0 ? -Math.PI / 2 : Math.PI / 2, susto = o.susto && c.t - o.susto < 0.4 ? Math.sin((c.t - o.susto) / 0.4 * 3.14) * 6 : 0; sombra(x + 1, y + 3, 12, 8); sprG("p" + o.cara % 8 + "_" + fr, x, y - susto, ang); if (susto) spr("balao", x - o.lado * 9, y - 16); }
    } else if (m.auto) {
      const nome = veiculo(o), a = ATLAS[nome]; let ang = o.tipo === "carroCruz" ? (o.lado > 0 ? -Math.PI / 2 : Math.PI / 2) : (m.anda ? o.vq < 0 : o.lado < 0) ? Math.PI : 0;
      let dx = 0; if (o.hit && id < 0.5) { ang += Math.sin(id * 40) * 0.09 * (1 - id * 2); dx = Math.round(Math.sin(id * 60) * 1.5); } if (o.hit && m.anda) ang += o.lado * Math.min(0.22, id * 0.5);
      if (o.tipo === "carroCruz") sombra(x + 1, y + 3, a[4] - 2, a[3] - 3); else sombra(x + 2, y + 2, a[3] - 2, a[4] - 3);
      if (ang % Math.PI) sprG(nome, x + dx, y, ang); else if (ang) sprG(nome, x + dx, y, ang); else spr(nome, x + dx, y);
      if (o.hit && Math.floor(id * 6) % 2 === 0 && id < 5) { g.fillStyle = "#ffd23f"; const lx = o.tipo === "carroCruz" ? a[4] / 2 - 2 : a[3] / 2 - 3, ly = o.tipo === "carroCruz" ? a[3] / 2 - 3 : a[4] / 2 - 2; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function(e) { g.fillRect(Math.round(x + e[0] * lx) - 1, Math.round(y + e[1] * ly) - 1, 3, 2); }); brilho(o.lado * o.d, o.s, 26, "#ffb52b", 0.5); }
    } else {
      const lista = CORPO[o.tipo], nome = o.hit ? QUEBRA[o.tipo] : o.tipo === "arvore" ? arvoreDe(o, BAIRROS[c.bairro].id) : lista[o.cara % lista.length], alto = o.tipo === "arvore" || o.tipo === "palmeira";
      if (!o.hit || alto) sombra(x + (alto ? 3 : 1), y + (alto ? 4 : 2), m.l + (alto ? -2 : 0), m.c + (alto ? 2 : 0), alto ? 0.24 : 0.28);
      const giro = (o.tipo === "banco" || o.tipo === "barraca") && o.lado < 0 && !o.hit, treme = o.hit && id < 0.25 ? Math.round(Math.sin(id * 70) * 2) : 0;
      if (giro) sprG(nome, x, y, Math.PI); else spr(nome, x + treme, y);
    }
    g.globalAlpha = 1;
  }

  // ---------- laser ----------
  function raio(lado, a, sL, forte) {
    const x0 = v.U / 2 + lado * 13, xf = a.que === "cruz" ? (lado > 0 ? v.U + 4 : -4) : v.U / 2 + lado * a.d, y = Math.round(v.yCarro - (sL - c.s)), ruim = c.estouro > 0;
    const cor = ruim ? ["#ff7a1f", "#fff0c0"] : laserCor, larg = (ruim ? 4 : 3) + Math.round(Math.sin(t * 50 + lado) * 0.7) + (c.combo > 3 ? 1 : 0) + (c.combo > 6 ? 1 : 0), x = Math.min(x0, xf), w = Math.abs(xf - x0);
    g.globalAlpha = 0.25; g.fillStyle = cor[0]; g.fillRect(x, y - larg - 1, w, larg * 2 + 3); g.globalAlpha = 0.5; g.fillRect(x, y - larg + 1, w, larg * 2 - 1);
    g.globalAlpha = 1; g.fillStyle = cor[0]; g.fillRect(x, y - Math.floor(larg / 2), w, larg); g.fillStyle = cor[1]; g.fillRect(x, y - (larg > 3 ? 1 : 0), w, larg > 3 ? 3 : 1); g.fillStyle = "#ffffff"; g.fillRect(x, y, w, 1);
    for (let i = 0; i < w / 14; i++) { const px = x + ((i * 14 + t * 240 * lado) % w + w) % w; g.fillRect(Math.round(px), y - (i % 2 ? 2 : -2) - (larg > 4 ? 1 : 0), 3, 1); }   // riscos correndo no raio
    if (ruim) for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? "#fff0c0" : "#ff7a1f"; g.fillRect(Math.round(x + Math.random() * w), y + Math.round(rnd(-7, 7)), 3, 1); }
    g.fillStyle = "#ffffff"; g.fillRect(Math.round(x0) - 1, y - 2, 3, 5);
    if (a.que !== "cruz") { const f = 4 + Math.floor(t * 30) % 3; g.fillStyle = cor[1]; g.fillRect(xf - 1, y - f, 3, f * 2 + 1); g.fillRect(xf - f, y - 1, f * 2, 3); g.fillStyle = "#ffffff"; g.fillRect(xf - 2, y - 2, 5, 5); }
    brilho(lado * 17, sL, 24, cor[0], 0.55 * forte); if (a.que !== "cruz") brilho(lado * a.d, sL, 48, cor[0], forte);
    faixas.push([lado, sL, a.que === "cruz" ? 170 : a.d, cor[0], forte]);
  }
  const faixas = [];
  function faisca(lado, a, sL, dt) {
    const n = q.nivel ? 70 : 26; let k = n * dt; k = Math.floor(k) + (Math.random() < k % 1 ? 1 : 0);
    for (; k > 0; k--) {
      if (a.que === "cruz") solta(lado * rnd(40, v.U / 2), sL + rnd(-3, 3), lado * rnd(20, 120), rnd(-30, 30) + c.v * 0.3, rnd(0.25, 0.6), um([laserCor[1], "#ffffff", "#ffe45a", "#7df9ff"]), um([1, 1, 2]));
      else if (a.que === "parede") { solta(lado * (a.d - 1), sL, -lado * rnd(20, 130), rnd(-80, 80), rnd(0.2, 0.55), um(["#ffffff", "#ffe45a", "#ff9d2e", laserCor[1]]), um([1, 1, 2]), { vz: rnd(0, 50), gr: 160 }); if (Math.random() < 0.16) solta(lado * (a.d + 3), sL, -lado * rnd(30, 90), rnd(-50, 50), rnd(0.4, 0.8), um(["#c8f2ff", "#8fd3ee", "#ffffff"]), 2, { vz: rnd(30, 80), gr: 220 }); if (Math.random() < 0.07) fumaca(lado * a.d, sL, 1, 8); }
    }
  }
  function queimar(lado, sL) { const u = marcas[marcas.length - 1]; for (let i = marcas.length - 1; i >= 0 && i > marcas.length - 5; i--) { const m = marcas[i]; if (m.lado === lado && sL - m.s1 < 14 && sL >= m.s1 && m.s1 - m.s0 < 5) { m.s1 = sL; return u; } if (m.lado === lado) { marcas.push({ lado: lado, s0: sL - m.s1 < 14 && sL > m.s1 ? m.s1 : sL - 1, s1: sL, t: c.t }); return u; } } marcas.push({ lado: lado, s0: sL - 1, s1: sL, t: c.t }); return u; }

  // ---------- quadro ----------
  function atualizar(dt) {
    t += dt; tremor = Math.max(0, tremor - dt * 26); clarao = Math.max(0, clarao - dt * 3.2); pulsoCombo = Math.max(0, pulsoCombo - dt * 3);
    const alvo = AMB[BAIRROS[c.bairro].id]; for (let i = 0; i < 3; i++) luzAmb[i] += (alvo[i] - luzAmb[i]) * Math.min(1, dt * 0.9); noite += (alvo[3] - noite) * Math.min(1, dt * 0.9);
    for (let i = part.length - 1; i >= 0; i--) { const p = part[i]; p.t += dt; if (p.t >= p.vida) { part.splice(i, 1); continue; } p.d += p.vd * dt; p.s += p.vs * dt; const f = Math.max(0, 1 - p.atrito * dt); p.vd *= f; p.vs *= f; if (p.gr) { p.vz -= p.gr * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; p.vz *= -0.45; } } }
    while (marcas.length && (c.t - marcas[0].t > 7 || marcas[0].s1 < c.s - 300)) marcas.shift();
    if (c.vivo && c.atirando) {
      const sL = Corrida.posLaser(c, c.lugar); [-1, 1].forEach(function(l) { const a = c.raios[l]; if (a) { faisca(l, a, sL, dt); if (a.que === "parede") queimar(l, sL); } });
      if (c.ativa.duplo) { const s2 = Corrida.posLaser(c, c.lugar === "frente" ? "tras" : "frente"); [-1, 1].forEach(function(l) { const a = Corrida.oQueAcerta(c, l, s2); faisca(l, a, s2, dt * 0.6); if (a.que === "parede") queimar(l, s2); }); }
    }
    c.coisas.forEach(function(o) {   // o que continua saindo do que foi acertado
      if (!o.hit) return; const id = c.t - o.hit, x = o.lado * o.d;
      if (o.tipo === "hidrante" && id < 4) for (let i = 0; i < 2; i++) solta(x + rnd(-2, 2), o.s, rnd(-34, 34), rnd(-34, 34), rnd(0.5, 0.9), um(["#c8f2ff", "#5fb4d8", "#ffffff"]), um([1, 2]), { vz: rnd(70, 120), gr: 210 });
      else if (COISAS[o.tipo].auto && id < 5 && Math.random() < dt * 7) fumaca(x, o.s + (o.v < 0 ? -12 : 12), 1, 8);
      else if ((o.tipo === "arvore" || o.tipo === "palmeira") && id < 3 && Math.random() < dt * 9) solta(x + rnd(-8, 8), o.s + rnd(-8, 8), rnd(-6, 6), rnd(-6, 6), rnd(0.4, 0.9), um(["#ff8a2e", "#ffd23f"]), 1, { vz: 26, gr: 0 });
      else if (o.tipo === "pessoa" && id < 3 && Math.random() < dt * 10) solta(x, o.s, rnd(-6, 6), rnd(-6, 6), 0.6, "", 1, { spr: "fumaca" });
    });
    if (c.combo >= 3 && c.vivo && Math.random() < dt * 10 * c.combo) solta(rnd(-7, 7), c.s - 25, rnd(-10, 10), c.v * 0.45, rnd(0.2, 0.45), c.combo > 5 ? um(["#7df9ff", "#ffffff", "#5a8aff"]) : um(["#ff8a2e", "#ffd23f", "#ff4d2e"]), um([2, 3]));
  }
  function mundo() {
    if (v.deitado) g.setTransform(0, 1, -1, 0, v.W, 0); else g.setTransform(1, 0, 0, 1, 0, 0);
    g.imageSmoothingEnabled = false; const base = v.yCarro + c.s, U2 = v.U / 2; luzes.length = 0; faixas.length = 0;
    if (tremor > 0) g.translate(Math.round(rnd(-1, 1) * Math.min(4, tremor)), Math.round(rnd(-1, 1) * Math.min(4, tremor)));
    // chão
    c.quadras.forEach(function(qd) {
      const id = BAIRROS[qd.bairro].id, r = ATLAS["rua_" + id], z = ATLAS["cruz_" + id], x = Math.round(U2 - r[3] / 2);
      for (let s = qd.s0; s < qd.s1; s += r[4]) { const h = Math.min(r[4], qd.s1 - s), y = Math.round(base - s) - h; if (y < v.V + 4 && y + h > -4) g.drawImage(folhas[r[0]], r[1], r[2] + r[4] - h, r[3], h, x, y, r[3], h); }
      if (qd.cruz) { const y = Math.round(base - qd.s1) - z[4]; if (y < v.V + 4 && y + z[4] > -4) g.drawImage(folhas[z[0]], z[1], z[2], z[3], z[4], x, y, z[3], z[4]); }
    });
    c.coisas.forEach(function(o) { if (o.tipo === "carroCruz") coisa(o); });
    // prédios: de longe do centro para perto
    const lista = []; c.quadras.forEach(function(qd) { const l = predios(qd); [-1, 1].forEach(function(lado) { l[lado].forEach(function(p) { const m = base - p.s0 - p.L / 2; if (m > -110 && m < v.V + 110) lista.push([p, lado, Math.abs(m - v.yc)]); }); }); });
    lista.sort(function(a, b) { return b[2] - a[2]; }); lista.forEach(function(e) { predio(e[0], e[1]); });
    // painéis dourados
    c.alvos.forEach(function(al) { const y = base - al.s; if (y < -30 || y > v.V + 30 || al.pego) return; const rf = rotF.alvo[al.lado], x = U2 + al.lado * R.parede; g.drawImage(rf, al.lado > 0 ? x + 2 : x - 2 - 14, Math.round(y - 15)); if (Math.floor(t * 5) % 2) { g.fillStyle = "#ffffff"; g.fillRect(al.lado > 0 ? x + 2 : x - 4, Math.round(y - 15 + (t * 40) % 28), 2, 3); } brilho(al.lado * (R.parede + 6), al.s, 40, "#ffc83d", 0.45 + Math.sin(t * 8) * 0.2); });
    // parede queimada pelo laser
    marcas.forEach(function(m) { const id = c.t - m.t, x = U2 + m.lado * (R.parede + 4), y = Math.round(base - m.s1), h = Math.max(1, Math.round(base - m.s0) - y); g.globalAlpha = id > 5 ? (7 - id) / 2 : 1; g.fillStyle = id < 0.12 ? "#ffffff" : id < 0.35 ? "#ffe45a" : id < 0.8 ? "#ff8a2e" : id < 1.6 ? "#c8321f" : "#3a1a28"; g.fillRect(Math.round(x) - 1, y, id < 0.8 ? 3 : 2, h); g.globalAlpha = 1; });
    // coisas: chão primeiro, copas de árvore por último
    const alto = []; c.coisas.forEach(function(o) { if (o.tipo === "carroCruz") return; if ((o.tipo === "arvore" || o.tipo === "palmeira") && !o.hit) alto.push(o); else coisa(o); });
    if (!enfeite || c.vivo) jogador();
    alto.forEach(coisa);
    // luz do bairro
    if (luzAmb[0] + luzAmb[1] + luzAmb[2] < 758) { g.globalCompositeOperation = "multiply"; g.fillStyle = "rgb(" + luzAmb.map(Math.round).join(",") + ")"; g.fillRect(-6, -6, v.U + 12, v.V + 12); g.globalCompositeOperation = "source-over"; }
    if (noite > 0.5) lista.forEach(function(e) { acesos(e[0], e[1]); });
    if (c.vivo && c.atirando) lasers(); else if (c.vivo && !enfeite) mira();
    particulas();
    if (c.vivo && !enfeite) bateria();
  }
  function jogador() {
    const x = v.U / 2, y = v.yCarro, tr = c.atirando ? Math.round(Math.sin(t * 60) * 0.6) : 0;
    sombra(x + 2, y + 3, 26, 47, 0.32);
    if (c.ativa.escudo) { g.globalAlpha = 0.35 + Math.sin(t * 12) * 0.12; g.fillStyle = "#6fe8ff"; for (let i = -31; i <= 31; i++) { const w = Math.round(22 * Math.sqrt(1 - (i / 32) * (i / 32))); g.fillRect(x - w, y + i, w * 2, 1); } g.globalAlpha = 1; brilho(0, c.s, 60, "#35d0ff", 0.6); }
    spr("j_" + carroId, x + tr, y);
  }
  function lasers() { const sL = Corrida.posLaser(c, c.lugar); [-1, 1].forEach(function(l) { const a = c.raios[l]; if (a) raio(l, a, sL, 1); }); if (c.ativa.duplo) { const s2 = Corrida.posLaser(c, c.lugar === "frente" ? "tras" : "frente"); [-1, 1].forEach(function(l) { raio(l, Corrida.oQueAcerta(c, l, s2), s2, 0.8); }); } }
  // sem atirar: pontinhos mostram onde o laser vai pegar (verde = ponto, vermelho = perde)
  function mira() {
    const sL = Corrida.posLaser(c, c.lugar), y = Math.round(v.yCarro - (sL - c.s));
    [-1, 1].forEach(function(l) { const a = Corrida.oQueAcerta(c, l, sL), ruim = a.que === "coisa", fim = a.que === "cruz" ? v.U / 2 : a.d; g.fillStyle = ruim ? "#ff3b4e" : "#8dff6a"; g.globalAlpha = 0.75; for (let x = 18; x < fim - 2; x += 6) g.fillRect(Math.round(v.U / 2 + l * x) - 1, y, 2, 1); g.globalAlpha = 1; if (a.que !== "cruz") { const xx = Math.round(v.U / 2 + l * fim); g.fillRect(xx - 1, y - 3, 2, 7); g.fillRect(xx - 3, y, 7, 1); } });
  }
  function particulas() {
    part.forEach(function(p) {
      const x = Math.round(v.U / 2 + p.d), y = Math.round(v.yCarro - (p.s - c.s) - p.z), k = p.t / p.vida; if (x < -10 || x > v.U + 10 || y < -10 || y > v.V + 10) return;
      if (p.spr === "fumaca") { g.globalAlpha = 0.75 * (1 - k); spr("fumaca" + Math.min(2, Math.floor(k * 3.2)), x, y); g.globalAlpha = 1; }
      else if (p.spr === "moeda") spr("moeda" + Math.floor(p.t * 14) % 4, x, y);
      else { g.fillStyle = p.cor; const w = k > 0.7 && p.tam > 1 ? p.tam - 1 : p.tam; g.fillRect(x, y, w, w); }
    });
  }
  // bateria atrás do carro: 10 quadradinhos = os 5 segundos que dá para ficar sem atirar
  function bateria() {
    const x = v.U / 2, y = v.yCarro + 35, k = c.estouro > 0 ? 0 : 1 - c.semTiro / R.semTiroMax, n = Math.ceil(k * 10), per = k < 0.45, pisca = per && Math.floor(t * (k < 0.25 ? 12 : 7)) % 2;
    g.fillStyle = pisca ? "#ff3b4e" : "#1a1230"; g.fillRect(x - 22, y, 44, 8); g.fillStyle = "#1a1230"; g.fillRect(x - 21, y + 1, 42, 6);
    for (let i = 0; i < 10; i++) { g.fillStyle = i < n ? (k > 0.6 ? "#58f08a" : k > 0.35 ? "#ffd23f" : "#ff3b4e") : "#3a2f5a"; g.fillRect(x - 20 + i * 4, y + 2, 3, 4); if (i < n) { g.fillStyle = "rgba(255,255,255,.5)"; g.fillRect(x - 20 + i * 4, y + 2, 3, 1); } }
  }

  function desenhar(x, corrida, dt, op) {
    c = corrida; if (!c || !v.W) return; enfeite = !!(op && op.enfeite);
    medirQualidade(dt); if (dt > 0) atualizar(dt); mundo();
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = v.esc % 1 !== 0; x.drawImage(bx, 0, 0, v.W * v.esc, v.H * v.esc); x.restore();
    const k = v.esc / (Visor.dpr * Visor.escala);
    if (q.nivel > 0) {   // luz por cima, em alta resolução
      x.globalCompositeOperation = "lighter"; x.imageSmoothingEnabled = true;
      if (noite > 0.4) { x.globalAlpha = noite * 0.5; [-20, 20].forEach(function(d) { const p = naTela(d * 0.5, c.s + 62), b = brilhoDe("#ffe9a8"); x.drawImage(b, p.x - 70 * k, p.y - 70 * k, 140 * k, 140 * k); }); c.coisas.forEach(function(o) { if (o.hit || !COISAS[o.tipo].auto) return; const fr = (COISAS[o.tipo].anda ? o.vq > 0 : o.lado > 0) ? 1 : -1, p = naTela(o.lado * o.d, o.s + fr * (o.c / 2 + 8)), b = brilhoDe("#ffe9a8"); x.drawImage(b, p.x - 26 * k, p.y - 26 * k, 52 * k, 52 * k); }); }
      luzes.forEach(function(l) { const p = naTela(l[0], l[1]), r = l[2] * k; x.globalAlpha = Math.min(1, l[4]); x.drawImage(brilhoDe(l[3]), p.x - r, p.y - r, r * 2, r * 2); });
      faixas.forEach(function(f) { const a = naTela(f[0] * 13, f[1]), b = naTela(f[0] * f[2], f[1]), r = 17 * k * (1 + pulsoCombo * 0.6); x.globalAlpha = 0.6 * f[4]; const s = brilhoDe(f[3]); if (v.deitado) x.drawImage(s, 30, 0, 4, 64, 0, 0, 0.001, 0.001); if (v.deitado) x.drawImage(s, 0, 30, 64, 4, a.x - r, Math.min(a.y, b.y), r * 2, Math.abs(b.y - a.y)); else x.drawImage(s, 30, 0, 4, 64, Math.min(a.x, b.x), a.y - r, Math.abs(b.x - a.x), r * 2); });
      x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
    }
    if (!enfeite) alertas(x);
    if (clarao > 0) { x.globalAlpha = Math.min(0.55, clarao * 0.55); x.fillStyle = claraoCor; x.fillRect(0, 0, Visor.largura, Visor.altura); x.globalAlpha = 1; }
    if (!enfeite) { desenharAvisos(x, dt); desenharTextos(x, dt); }
  }
  // bordas vermelhas e contagem quando faltam menos de 2,5 s para o laser estourar
  let borda = null, bordaTam = "";
  function alertas(x) {
    const L = Visor.largura, A = Visor.altura, falta = R.semTiroMax - c.semTiro, k = c.vivo && !c.atirando ? limitar((2.6 - falta) / 2.6, 0, 1) : 0, perda = c.perdidos / R.limitePerdidos, f = Math.max(k, perda > 0.8 ? 0.35 + Math.sin(t * 6) * 0.12 : 0);
    if (f > 0) {
      const tam = Math.round(L) + "x" + Math.round(A); if (bordaTam !== tam) { bordaTam = tam; borda = x.createRadialGradient(L / 2, A / 2, Math.min(L, A) * 0.38, L / 2, A / 2, Math.max(L, A) * 0.62); borda.addColorStop(0, "rgba(255,30,60,0)"); borda.addColorStop(1, "rgba(255,30,60,.75)"); }
      x.globalAlpha = f * (0.75 + Math.sin(t * 18) * 0.25); x.fillStyle = borda; x.fillRect(0, 0, L, A); x.globalAlpha = 1;
    }
    if (k > 0 && !c.estouro) { const n = Math.ceil(falta), fr = falta % 1, p = naTela(0, c.s + 95); x.save(); x.globalAlpha = 0.35 + fr * 0.6; x.translate(p.x, p.y); x.scale(1 + (1 - fr) * 0.5, 1 + (1 - fr) * 0.5); x.font = peso() + "130px " + fonte(); x.textAlign = "center"; x.textBaseline = "middle"; x.lineWidth = 18; x.strokeStyle = "#1a1230"; x.strokeText(n, 0, 0); x.fillStyle = "#ff4d5e"; x.fillText(n, 0, 0); x.restore(); }
  }
  function medirQualidade(dt) {   // aparelho lento: tira brilho e partículas em vez de deixar travando
    if (q.fixo || dt <= 0 || dt > 0.09) return; q.media += (dt * 1000 - q.media) * 0.03; q.espera -= dt;
    if (q.espera < 0 && q.media > 27 && q.nivel > 0) { q.nivel--; q.espera = 4; q.media = 18; }
  }

  // ---------- reações aos avisos do motor ----------
  function acerto(o, imune) {
    const x = o.lado * o.d, m = COISAS[o.tipo], cor = CACOS[m.auto ? "carro" : o.tipo] || ["#ffffff"];
    explode(x, o.s, m.auto ? 26 : 22, cor, 95); fumaca(x, o.s, m.auto ? 5 : 3, 16); explode(x, o.s, 8, ["#ffffff", "#ffe45a"], 140, { gr: 0 }); brilho(x, o.s, 80, "#ffb52b", 1);
    if (!imune) { tremor = Math.max(tremor, m.auto ? 7 : 5); clarao = Math.max(clarao, 0.35); claraoCor = "#ff2a4a"; }
  }
  function limpar() { part.length = textos.length = marcas.length = faixas2.length = 0; placaTx = ""; tremor = clarao = 0; const a = AMB.bairro; luzAmb = [a[0], a[1], a[2]]; noite = 0; }
  return { carregar: carregar, medir: medir, desenhar: desenhar, letreiro: letreiro, acerto: acerto, explode: explode, moedas: moedas, fumaca: fumaca, limpar: limpar, naTela: naTela, faixa: faixa, placa: placa, semAvisos: function() { faixas2.length = textos.length = 0; placaTx = ""; },
    tremer: function(n) { tremor = Math.max(tremor, n); }, piscar: function(cor, n) { claraoCor = cor; clarao = Math.max(clarao, n || 0.6); }, pulso: function() { pulsoCombo = 1; },
    carro: function(id) { carroId = id; laserCor = CARRO[id].laser; }, folha: function(nome) { const a = ATLAS[nome]; return a ? { img: folhas[a[0]], x: a[1], y: a[2], w: a[3], h: a[4] } : null; },
    get laser() { return laserCor; }, get visao() { return v; }, qualidade: q, get textos() { return textos; }, get particulas() { return part; } };
})();
