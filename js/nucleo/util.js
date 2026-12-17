"use strict";

// Pequenas ferramentas usadas em todo lugar
function limitar(v, min, max) { return v < min ? min : v > max ? max : v; }
function lerp(a, b, k) { return a + (b - a) * k; }
function el(id) { return document.getElementById(id); }
function aleatorio(min, max) { return min + Math.random() * (max - min); }
function vibrar(ms) { if (Save.config.vibrar && navigator.vibrate) { try { navigator.vibrate(ms); } catch (e) { /* nada */ } } }

// Números grandes: 1234 -> "1.23K"; depois M, B, T...
const SUFIXOS = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"];
function fmt(n) {
  if (!isFinite(n)) return "∞";
  if (Math.abs(n) < 1000) return Math.abs(n) < 10 && n % 1 ? n.toFixed(1) : String(Math.floor(n));
  const e = Math.min(SUFIXOS.length - 1, Math.floor(Math.log10(Math.abs(n)) / 3)), v = n / Math.pow(1000, e);
  return (Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUFIXOS[e];
}
function fmtTempo(seg) {
  seg = Math.max(0, Math.round(seg));
  const h = Math.floor(seg / 3600), m = Math.floor(seg % 3600 / 60), s = seg % 60;
  return h ? h + "h " + m + "m" : m ? m + "m " + s + "s" : s + "s";
}

// Carrega um script uma vez só (idiomas: só o escolhido e o inglês)
const scriptsCarregados = {};
function carregarScript(src) {
  if (!scriptsCarregados[src]) {
    scriptsCarregados[src] = new Promise(function(ok, erro) {
      const s = document.createElement("script");
      s.src = src; s.onload = function() { ok(); }; s.onerror = function() { erro(new Error("falhou: " + src)); };
      document.head.appendChild(s);
    });
  }
  return scriptsCarregados[src];
}

// Avisos entre módulos: Avisos.ao("pausou", fn); Avisos.avisar("pausou", dado)
const Avisos = (function() {
  const ouvintes = {};
  return {
    ao: function(ev, fn) { (ouvintes[ev] || (ouvintes[ev] = [])).push(fn); },
    avisar: function(ev, dado) { (ouvintes[ev] || []).slice().forEach(function(fn) { fn(dado); }); }
  };
})();
