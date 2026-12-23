"use strict";

// =========================
// TELAS DO JOGO: menu, garagem (carros), habilidades e fim. As ações das telas ficam aqui; o fluxo com o Poki fica no main.js.
// =========================
const TelasJogo = (function() {
  const MAX_USA = 2;
  function moedas() { document.querySelectorAll(".saldo b").forEach(function(b) { b.textContent = milhar(Save.dados.moedas); }); }
  function proximoCarro() { return CARROS.filter(function(c) { return Save.dados.carros.indexOf(c.id) < 0; })[0] || null; }
  function novidades(tela) {   // bolinha "!" no botão de quem já pode comprar alguma coisa
    const d = Save.dados, p = proximoCarro(), g = !!p && d.moedas >= p.preco, h = HABILIDADES.some(function(x) { const n = d.habs[x.id] || 0; return n < 3 && d.moedas >= x.preco[n]; });
    el(tela).querySelectorAll('[data-acao="garagem"]').forEach(function(b) { b.classList.toggle("novo", g); }); el(tela).querySelectorAll('[data-acao="habs"]').forEach(function(b) { b.classList.toggle("novo", h); });
  }
  function desenhoCarro(cv, id, dx, dy) { const f = Cena.folha("j_" + id), g = cv.getContext("2d"); g.imageSmoothingEnabled = false; if (f) g.drawImage(f.img, f.x, f.y, f.w, f.h, dx || 0, dy || 0, f.w, f.h); return f; }

  // ---------- menu ----------
  function menu() { moedas(); novidades("t-menu"); el("menuRecorde").textContent = milhar(Save.dados.recorde); el("menuRec").classList.toggle("escondido", !Save.dados.recorde); Jogo.refazerEnfeite(); }

  // ---------- garagem ----------
  const gar = { sel: "vermelho", t: 0, part: [] };
  function montarGaragem() {
    const g = el("garGrade"); g.textContent = "";
    CARROS.forEach(function(c) {
      const b = document.createElement("button"); b.className = "mini"; b.dataset.acao = "escolher"; b.dataset.id = c.id; b.setAttribute("aria-label", c.id);
      const cv = document.createElement("canvas"), f = Cena.folha("j_" + c.id); cv.width = f ? f.w : 30; cv.height = f ? f.h : 52; desenhoCarro(cv, c.id); b.appendChild(cv);
      const i = document.createElement("i"); i.className = "ic selo"; b.appendChild(i); g.appendChild(b);
    });
  }
  function garagem() {
    if (!el("garGrade").children.length) montarGaragem(); gar.sel = Save.dados.carro; pintarGaragem();
  }
  function pintarGaragem() {
    const d = Save.dados, c = CARRO[gar.sel], tem = d.carros.indexOf(c.id) >= 0, usa = d.carro === c.id, b = el("garBotao"), falta = !tem && d.moedas < c.preco; moedas();
    el("garNome").textContent = t("carro_" + c.id);
    b.classList.toggle("desligado", usa || falta); b.classList.toggle("compra", !tem);
    el("garBotaoTexto").textContent = usa ? t("em_uso") : tem ? t("usar") : milhar(c.preco); el("garMoeda").classList.toggle("escondido", tem);
    Array.prototype.forEach.call(el("garGrade").children, function(m) { const id = m.dataset.id, tenho = d.carros.indexOf(id) >= 0; m.classList.toggle("sel", id === c.id); m.classList.toggle("preso", !tenho); m.classList.toggle("da", !tenho && d.moedas >= CARRO[id].preco); const s = m.querySelector(".selo"); s.classList.toggle("escondido", tenho && d.carro !== id); Icones.por(s, tenho ? "i_certo" : "i_cadeado"); });
  }
  function botaoGaragem() {
    const d = Save.dados, c = CARRO[gar.sel];
    if (d.carros.indexOf(c.id) >= 0) { if (d.carro !== c.id) { d.carro = c.id; Som.tocar("confirmar"); } }
    else if (d.moedas >= c.preco) { d.moedas -= c.preco; d.carros.push(c.id); d.carro = c.id; Som.tocar("compra"); festa(); Medidas.marco("comprou-carro"); Medidas.marco("carro-" + c.id); }
    else { Som.tocar("erro"); treme(el("garBotao")); }
    Save.salvar(); pintarGaragem();
  }
  function treme(e) { e.classList.remove("treme"); void e.offsetWidth; e.classList.add("treme"); }
  function festa() { for (let i = 0; i < 90; i++) { const a = Math.random() * 6.28, f = 20 + Math.random() * 90; gar.part.push({ x: 70, y: 42, vx: Math.cos(a) * f, vy: Math.sin(a) * f - 30, t: 0, v: 0.6 + Math.random() * 0.9, c: ["#ff3b6b", "#ffd23f", "#58f08a", "#46d8ff", "#b14dff", "#ffffff"][i % 6] }); } }
  // vitrine: o carro escolhido soltando o laser dele nas duas paredes
  function vitrine(dt) {
    const cv = el("garVitrine"), g = cv.getContext("2d"), L = cv.width, A = cv.height, m = L / 2, las = CARRO[gar.sel].laser; gar.t += dt; const y0 = Math.floor(gar.t * 60) % 24;
    g.fillStyle = "#4a4672"; g.fillRect(0, 0, L, A); g.fillStyle = "#6a5a9a"; g.fillRect(0, 0, 22, A); g.fillRect(L - 22, 0, 22, A); g.fillStyle = "#54457f"; for (let y = y0 - 24; y < A; y += 12) { g.fillRect(0, y, 22, 1); g.fillRect(L - 22, y, 22, 1); }
    g.fillStyle = "#a884e8"; g.fillRect(20, 0, 2, A); g.fillRect(L - 22, 0, 2, A); g.fillStyle = "#c8583f"; g.fillRect(0, 0, 8, A); g.fillRect(L - 8, 0, 8, A); g.fillStyle = "#a03a2c"; for (let y = y0 - 24; y < A; y += 6) { g.fillRect(0, y, 8, 1); g.fillRect(L - 8, y, 8, 1); }
    g.fillStyle = "#5ff0ff"; for (let y = y0 - 24; y < A; y += 24) g.fillRect(m - 2, y, 4, 14);
    const f = Cena.folha("j_" + gar.sel), cy = Math.round(A / 2), ly = cy - 13 + 0, tr = Math.round(Math.sin(gar.t * 60) * 0.6); if (!f) return;
    g.fillStyle = "rgba(20,10,40,.35)"; g.fillRect(m - 11, cy - 21, 26, 47); const atira = gar.t % 2.6 < 1.9;
    if (atira) [-1, 1].forEach(function(l) { const x = l < 0 ? 8 : m + 12, w = m - 20; g.globalAlpha = 0.35; g.fillStyle = las[0]; g.fillRect(x, ly - 4, w, 9); g.globalAlpha = 1; g.fillRect(x, ly - 1, w, 4); g.fillStyle = las[1]; g.fillRect(x, ly, w, 2); g.fillStyle = "#ffffff"; g.fillRect(x, ly, w, 1); g.fillRect(l < 0 ? 6 : L - 9, ly - 3, 3, 8); if (gar.part.length < 160) for (let i = 0; i < 2; i++) gar.part.push({ x: l < 0 ? 9 : L - 9, y: ly, vx: -l * (20 + Math.random() * 60), vy: (Math.random() - 0.5) * 90, t: 0, v: 0.2 + Math.random() * 0.3, c: [las[1], "#ffe45a", "#ffffff"][i] }); });
    g.drawImage(f.img, f.x, f.y, f.w, f.h, Math.round(m - f.w / 2) + (atira ? tr : 0), Math.round(cy - f.h / 2), f.w, f.h);
    gar.part = gar.part.filter(function(p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 60 * dt; if (p.t > p.v) return false; g.fillStyle = p.c; g.fillRect(Math.round(p.x), Math.round(p.y), p.v > 0.6 ? 2 : 1, p.v > 0.6 ? 2 : 1); return true; });
  }

  // ---------- habilidades ----------
  function montarHabs() {
    const l = el("habLista"); l.textContent = "";
    HABILIDADES.forEach(function(h) {
      const d = document.createElement("div"); d.className = "hab"; d.dataset.id = h.id;
      d.innerHTML = '<div class="habIc"><i class="ic"></i><div class="nivel"><i></i><i></i><i></i></div></div><div class="habTx"><b></b><span></span></div><div class="habBt"><button class="btn peq levar" data-acao="levar"><span></span></button><button class="btn peq compra" data-acao="melhorar"><i class="ic" data-ic="moeda0"></i><span></span></button></div>';
      d.querySelectorAll("button").forEach(function(b) { b.dataset.id = h.id; }); Icones.por(d.querySelector(".habIc .ic"), "i_" + h.id); l.appendChild(d);
    });
    Icones.todos(l);
  }
  function habs() { if (!el("habLista").children.length) montarHabs(); pintarHabs(); }
  function pintarHabs() {
    const d = Save.dados; moedas();
    Array.prototype.forEach.call(el("habLista").children, function(li) {
      const id = li.dataset.id, h = HAB[id], n = d.habs[id] || 0, k = Math.max(0, n - 1), usa = d.usa.indexOf(id) >= 0, bl = li.querySelector(".levar"), bm = li.querySelector(".compra");
      li.querySelector(".habTx b").textContent = t("hab_" + id); li.querySelector(".habTx span").textContent = t("hab_" + id + "_d", String(h.val ? h.val[k] : h.dur[k]).replace(".", IDIOMA === "en" || IDIOMA === "ja" ? "." : ",")) + " " + t("recarga", h.recarga[k]);
      li.querySelectorAll(".nivel i").forEach(function(p, i) { p.className = i < n ? "tem" : ""; }); li.classList.toggle("usa", usa);
      bl.classList.toggle("escondido", !n); bl.classList.toggle("ligado", usa); bl.querySelector("span").textContent = t(usa ? "tirar" : "levar");
      bm.classList.toggle("escondido", n >= 3); if (n < 3) { bm.querySelector("span").textContent = milhar(h.preco[n]); bm.classList.toggle("desligado", d.moedas < h.preco[n]); }
    });
    el("habUsando").textContent = t("levando", d.usa.length, MAX_USA);
  }
  function melhorar(b) {
    const d = Save.dados, id = b.dataset.id, n = d.habs[id] || 0, p = HAB[id].preco[n]; if (n >= 3) return;
    if (d.moedas < p) { Som.tocar("erro"); treme(b); return; }
    d.moedas -= p; d.habs[id] = n + 1; if (!n && d.usa.length < MAX_USA) d.usa.push(id); Som.tocar("compra"); Save.salvar(); Medidas.marco("comprou-habilidade"); pintarHabs(); const li = b.closest(".hab"); li.classList.remove("brilha"); void li.offsetWidth; li.classList.add("brilha");
    if (b.classList.contains("escondido")) li.querySelector(".levar").focus({ preventScroll: true });
  }
  function levar(b) { const d = Save.dados, id = b.dataset.id, i = d.usa.indexOf(id); if (i >= 0) d.usa.splice(i, 1); else { if (d.usa.length >= MAX_USA) d.usa.shift(); d.usa.push(id); } Som.tocar("confirmar"); Save.salvar(); pintarHabs(); }

  // ---------- fim: os pontos viram moedas contando na tela ----------
  const cont = { de: 0, ate: 0, t: 0, pts: 0, som: 0 };
  function fim(d) {
    if (!d) { cont.de = cont.ate = Save.dados.moedas; cont.t = 1; novidades("t-fim"); alvoFim(); passoFim(0.1); return; }   // voltou da garagem
    cont.pts = d.pontos || 0; cont.de = Save.dados.moedas - (d.moedas || 0); cont.ate = Save.dados.moedas; cont.t = 0; cont.som = 0;
    el("fimRecorde").textContent = milhar(Save.dados.recorde); el("fimNovo").classList.toggle("escondido", !d.recorde); el("fimGanhou").textContent = "+" + milhar(d.moedas || 0); novidades("t-fim"); alvoFim(); passoFim(0);
    if (d.recorde) Som.tocar("recorde");
  }
  function dobrou(n) { cont.de = Save.dados.moedas - n; cont.ate = Save.dados.moedas; cont.t = 0; el("fimGanhou").textContent = "+" + milhar(cont.pts * 2); Som.tocar("compra"); novidades("t-fim"); }
  function alvoFim() { const p = proximoCarro(), a = el("fimAlvo"); a.classList.toggle("escondido", !p); if (p) { const cv = el("fimCarro"), f = Cena.folha("j_" + p.id); if (f) { cv.width = f.w; cv.height = f.h; desenhoCarro(cv, p.id); } a.dataset.preco = p.preco; } }
  function passoFim(dt) {
    if (cont.t > 1.3) return; cont.t += dt; const k = Math.min(1, cont.t / 1.1), e = 1 - Math.pow(1 - k, 3), m = Math.round(lerp(cont.de, cont.ate, e)); el("fimPontos").textContent = milhar(cont.pts); el("fimMoedas").textContent = milhar(m);
    const preco = +el("fimAlvo").dataset.preco || 0; if (preco) { el("fimBarra").style.width = Math.min(100, m / preco * 100) + "%"; el("fimAlvoTexto").textContent = milhar(Math.min(m, preco)) + "/" + milhar(preco); }
    cont.som += dt; if (k < 1 && cont.ate > cont.de && cont.som > 0.07) { cont.som = 0; Som.tocar("pontinho"); }
  }

  Telas.registrar("garagem", { entrar: function(d) { if (d.voltou) pintarGaragem(); else garagem(); }, acoes: { voltar: function() { Telas.voltar(); }, comprar: botaoGaragem, escolher: function(b) { gar.sel = b.dataset.id; pintarGaragem(); } } });
  Telas.registrar("habs", { entrar: habs, acoes: { voltar: function() { Telas.voltar(); }, melhorar: melhorar, levar: levar } });
  Avisos.ao("idioma", function() { if (el("garGrade").children.length) pintarGaragem(); if (el("habLista").children.length) pintarHabs(); });
  function passo(dt) { if (Telas.atual === "garagem") vitrine(dt); else if (Telas.atual === "fim") passoFim(dt); }
  return { menu: menu, fim: fim, dobrou: dobrou, passo: passo, moedas: moedas };
})();
