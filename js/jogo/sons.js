"use strict";

// =========================
// SONS DA BATALHA: todos sintetizados (Web Audio), sem arquivo. Som.tocar("tiro") etc. (js/sistemas/som.js)
// =========================
(function() {
  let ruidoBuf = null;
  function ruido(a) {
    if (ruidoBuf) return ruidoBuf;
    ruidoBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ruidoBuf;
  }
  // chiado filtrado: f0 -> f1 (Hz) em dur segundos
  function chiado(a, saida, t, dur, vol, f0, f1, tipo, atraso) {
    t += atraso || 0;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = ruido(a); s.loop = true; f.type = tipo || "lowpass"; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(saida); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function tom(a, saida, t, tipo, f0, f1, dur, vol, atraso) {
    t += atraso || 0;
    const o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(saida); o.start(t); o.stop(t + dur + 0.02);
  }
  const E = function(nome, fn) { Som.efeito(nome, fn); };
  E("tiro", function(a, s, t) { chiado(a, s, t, 0.07, 0.10, 3200, 500); tom(a, s, t, "square", 260, 70, 0.05, 0.04); });
  E("metralha", function(a, s, t) { chiado(a, s, t, 0.05, 0.08, 2600, 600); tom(a, s, t, "square", 180, 60, 0.04, 0.04); });
  E("tiroForte", function(a, s, t) { chiado(a, s, t, 0.22, 0.16, 5000, 200); tom(a, s, t, "sawtooth", 200, 40, 0.16, 0.08); });
  E("canhao", function(a, s, t) { chiado(a, s, t, 0.5, 0.3, 900, 60); tom(a, s, t, "sine", 120, 30, 0.45, 0.3); });
  E("foguete", function(a, s, t) { chiado(a, s, t, 0.4, 0.12, 400, 2600, "bandpass"); });
  E("lanca", function(a, s, t) { tom(a, s, t, "sine", 180, 420, 0.12, 0.1); chiado(a, s, t, 0.08, 0.05, 1200, 400); });
  E("chama", function(a, s, t) { chiado(a, s, t, 0.2, 0.05, 700, 1600, "bandpass"); });
  E("explosao", function(a, s, t) { chiado(a, s, t, 0.45, 0.28, 1400, 50); tom(a, s, t, "sine", 90, 28, 0.4, 0.25); });
  E("explosaoGrande", function(a, s, t) { chiado(a, s, t, 0.8, 0.36, 1800, 40); tom(a, s, t, "sine", 70, 22, 0.7, 0.34); });
  E("morte", function(a, s, t) { tom(a, s, t, "sawtooth", 180, 60, 0.16, 0.05); chiado(a, s, t, 0.1, 0.05, 900, 200); });
  E("golpe", function(a, s, t) { tom(a, s, t, "sine", 110, 50, 0.09, 0.14); chiado(a, s, t, 0.05, 0.05, 500, 150); });
  E("muroCaiu", function(a, s, t) { chiado(a, s, t, 1.0, 0.34, 1200, 40); tom(a, s, t, "sine", 80, 24, 0.8, 0.3); chiado(a, s, t, 0.5, 0.2, 3000, 300, "highpass", 0.1); });
  E("gosma", function(a, s, t) { tom(a, s, t, "sine", 300, 90, 0.14, 0.08); chiado(a, s, t, 0.1, 0.05, 800, 200); });
  E("cospe", function(a, s, t) { tom(a, s, t, "sine", 240, 520, 0.1, 0.06); });
  E("grito", function(a, s, t) { tom(a, s, t, "sawtooth", 700, 1100, 0.3, 0.06); tom(a, s, t, "sawtooth", 720, 900, 0.3, 0.04, 0.02); });
  E("rugido", function(a, s, t) { tom(a, s, t, "sawtooth", 110, 50, 0.6, 0.16); chiado(a, s, t, 0.6, 0.12, 500, 100); });
  E("baixa", function(a, s, t) { tom(a, s, t, "triangle", 420, 160, 0.22, 0.1); });
  E("recarga", function(a, s, t) { tom(a, s, t, "square", 900, 900, 0.02, 0.04); tom(a, s, t, "square", 600, 600, 0.03, 0.04, 0.09); });
  // rádio: dois bipes e chiado de estática · assobio: obus caindo · culatra: o canhão do tanque fechando · pisa: a horda passando por cima
  E("radio", function(a, s, t) { tom(a, s, t, "square", 1250, 1250, 0.06, 0.05); tom(a, s, t, "square", 1650, 1650, 0.07, 0.05, 0.09); chiado(a, s, t, 0.55, 0.05, 2600, 1800, "bandpass", 0.18); tom(a, s, t, "square", 900, 900, 0.05, 0.04, 0.78); });
  E("assobio", function(a, s, t) { tom(a, s, t, "sine", 2100, 480, 0.75, 0.05); });
  E("culatra", function(a, s, t) { tom(a, s, t, "square", 190, 110, 0.06, 0.09); chiado(a, s, t, 0.05, 0.08, 3200, 900); tom(a, s, t, "square", 420, 300, 0.04, 0.07, 0.16); chiado(a, s, t, 0.07, 0.09, 1800, 500, "lowpass", 0.16); tom(a, s, t, "triangle", 1900, 1500, 0.09, 0.03, 0.3); });
  E("pisa", function(a, s, t) { tom(a, s, t, "sine", 95, 42, 0.11, 0.15); chiado(a, s, t, 0.1, 0.07, 420, 120); });
  E("chiado", function(a, s, t) { chiado(a, s, t, 0.5, 0.06, 6000, 2500, "highpass"); });
  E("reforco", function(a, s, t) { tom(a, s, t, "square", 520, 520, 0.05, 0.07); tom(a, s, t, "square", 780, 780, 0.08, 0.07, 0.06); chiado(a, s, t, 0.06, 0.05, 4000, 2000, "highpass"); });
  E("carta", function(a, s, t) { tom(a, s, t, "triangle", 300, 520, 0.09, 0.12); chiado(a, s, t, 0.06, 0.04, 2000, 600); });
  E("heli", function(a, s, t) { for (let k = 0; k < 8; k++) chiado(a, s, t, 0.07, 0.07, 300, 120, "lowpass", k * 0.09); });
  E("aviao", function(a, s, t) { tom(a, s, t, "sawtooth", 90, 150, 1.2, 0.08); chiado(a, s, t, 1.2, 0.08, 300, 900, "bandpass"); });
  E("apito", function(a, s, t) { tom(a, s, t, "sine", 1500, 500, 0.7, 0.07); });
  // v15: nível (reforço pronto), raio da tempestade, carta virando, caixa tremendo e abrindo, moedas contando, estrela que bate
  E("nivel", function(a, s, t) { [523, 659, 784, 1047, 1319].forEach(function(f, i) { tom(a, s, t, "square", f, f, 0.12, 0.07, i * 0.055); }); tom(a, s, t, "triangle", 262, 523, 0.4, 0.1); });
  E("raio", function(a, s, t) { chiado(a, s, t, 0.09, 0.2, 7000, 1200, "highpass"); chiado(a, s, t, 0.35, 0.16, 1500, 80, "lowpass", 0.04); tom(a, s, t, "sawtooth", 900, 60, 0.12, 0.08); });
  E("vira", function(a, s, t) { chiado(a, s, t, 0.08, 0.08, 1800, 5200, "bandpass"); tom(a, s, t, "triangle", 420, 760, 0.1, 0.1); });
  E("raro", function(a, s, t) { [784, 988, 1175, 1568, 1976].forEach(function(f, i) { tom(a, s, t, "square", f, f, 0.14, 0.06, i * 0.07); }); });
  E("treme", function(a, s, t) { for (let k = 0; k < 4; k++) { chiado(a, s, t, 0.05, 0.1, 900, 300, "lowpass", k * 0.08); tom(a, s, t, "square", 130 + k * 24, 90, 0.05, 0.07, k * 0.08); } });
  E("abre", function(a, s, t) { chiado(a, s, t, 0.4, 0.2, 900, 5000, "bandpass"); [392, 523, 659, 1047].forEach(function(f, i) { tom(a, s, t, "square", f, f, 0.18, 0.07, 0.05 + i * 0.06); }); });
  E("conta", function(a, s, t) { tom(a, s, t, "square", 1500, 1700, 0.03, 0.035); });
  E("bate", function(a, s, t) { tom(a, s, t, "sine", 160, 60, 0.14, 0.2); chiado(a, s, t, 0.08, 0.1, 2400, 500); tom(a, s, t, "square", 1318, 1318, 0.16, 0.06, 0.03); });
  E("vitoria", function(a, s, t) { [523, 659, 784, 1047].forEach(function(f, i) { tom(a, s, t, "square", f, f, 0.16, 0.08, i * 0.12); }); });
  E("derrota", function(a, s, t) { [392, 330, 262, 196].forEach(function(f, i) { tom(a, s, t, "triangle", f, f * 0.97, 0.26, 0.14, i * 0.2); }); });
  E("caixa", function(a, s, t) { [660, 880, 1320].forEach(function(f, i) { tom(a, s, t, "square", f, f, 0.1, 0.07, i * 0.07); }); chiado(a, s, t, 0.3, 0.06, 5000, 1500, "highpass"); });
  E("estrela", function(a, s, t) { tom(a, s, t, "square", 1047, 1568, 0.14, 0.08); });
  E("trovao", function(a, s, t) { chiado(a, s, t, 0.25, 0.2, 3000, 400, "lowpass", 0.2); chiado(a, s, t, 1.6, 0.3, 500, 40, "lowpass", 0.25); tom(a, s, t, "sine", 60, 25, 1.2, 0.25, 0.3); });
  E("pepita", function(a, s, t) { tom(a, s, t, "square", 1568, 2093, 0.05, 0.022); });
  E("combo", function(a, s, t) { [784, 988, 1175, 1568].forEach(function(f, i) { tom(a, s, t, "square", f, f, 0.08, 0.06, i * 0.05); }); });
  E("inicio", function(a, s, t) { tom(a, s, t, "sawtooth", 220, 440, 0.5, 0.08); tom(a, s, t, "sawtooth", 330, 660, 0.5, 0.06, 0.05); });
})();
