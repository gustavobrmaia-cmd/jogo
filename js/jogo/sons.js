"use strict";

// =========================
// SONS DO ZAP LANE: tudo sintetizado (nenhum arquivo). O zumbido do laser é contínuo e sobe de nota com o combo;
// cada tipo de acerto tem o seu som; a música (synthwave calma, 16 compassos) é montada uma vez, fora da linha principal, e fica em laço.
// =========================
const Sons = (function() {
  let ruido = null, laser = null, musicaPronta = false;
  function barulho(a) { if (!ruido) { ruido = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return ruido; }
  function nota(a, out, tipo, f0, f1, t, dur, vol) {
    const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  function chiado(a, out, tipo, f0, f1, t, dur, vol, q) {
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = barulho(a); s.loop = true; f.type = tipo; f.Q.value = q || 0.8; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];   // pentatônica: qualquer sequência soa bem
  function hz(n) { return 440 * Math.pow(2, n / 12); }
  let degrau = 0;
  Som.efeito("pontinho", function(a, o, t) { nota(a, o, "square", hz(3 + ESCALA[degrau % 11]), hz(3 + ESCALA[degrau % 11]), t, 0.05, 0.022); degrau++; });
  Som.efeito("combo", function(a, o, t) { const n = 3 + ESCALA[Math.min(10, Sons.nivel)]; [0, 7, 12].forEach(function(k, i) { nota(a, o, "square", hz(n + k), hz(n + k), t + i * 0.055, 0.14, 0.06); nota(a, o, "triangle", hz(n + k - 12), hz(n + k - 12), t + i * 0.055, 0.18, 0.1); }); });
  Som.efeito("triz", function(a, o, t) { [0, 4, 7, 12, 16].forEach(function(k, i) { nota(a, o, "triangle", hz(12 + k), hz(12 + k), t + i * 0.035, 0.16, 0.11); }); chiado(a, o, "highpass", 4000, 9000, t, 0.25, 0.05); });
  Som.efeito("cruz", function(a, o, t) { nota(a, o, "sine", 520, 1560, t, 0.28, 0.12); nota(a, o, "square", 1040, 2080, t + 0.05, 0.2, 0.025); });
  Som.efeito("alvo", function(a, o, t) { [12, 16, 19, 24].forEach(function(k, i) { nota(a, o, "square", hz(k), hz(k), t + i * 0.05, 0.12, 0.05); }); [0, 1, 2, 3, 4].forEach(function(i) { nota(a, o, "sine", 2400 + i * 260, 2400 + i * 260, t + 0.1 + i * 0.045, 0.09, 0.05); }); });
  Som.efeito("batida", function(a, o, t) { nota(a, o, "sine", 190, 42, t, 0.28, 0.42); chiado(a, o, "lowpass", 3800, 200, t, 0.3, 0.3); nota(a, o, "sawtooth", 260, 70, t, 0.16, 0.09); });
  Som.efeito("vidro", function(a, o, t) { chiado(a, o, "highpass", 5200, 8000, t, 0.22, 0.14); [0, 1, 2, 3].forEach(function(i) { nota(a, o, "sine", 2600 + Math.random() * 2600, 2200, t + 0.02 + i * 0.03, 0.12, 0.05); }); });
  Som.efeito("alarme", function(a, o, t) { for (let i = 0; i < 6; i++) nota(a, o, "square", i % 2 ? 880 : 660, i % 2 ? 880 : 660, t + 0.12 + i * 0.13, 0.12, 0.028); });
  Som.efeito("grito", function(a, o, t) {   // "aaai!" de desenho animado
    const f = 380 + Math.random() * 260, s = a.createOscillator(), b = a.createBiquadFilter(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain(); s.type = "sawtooth"; s.frequency.setValueAtTime(f, t); s.frequency.linearRampToValueAtTime(f * 1.7, t + 0.09); s.frequency.exponentialRampToValueAtTime(f * 0.75, t + 0.42);
    l.frequency.value = 17; lg.gain.value = 24; l.connect(lg); lg.connect(s.frequency); b.type = "bandpass"; b.Q.value = 2.4; b.frequency.setValueAtTime(900, t); b.frequency.linearRampToValueAtTime(1700, t + 0.1); b.frequency.linearRampToValueAtTime(800, t + 0.4);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.26, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.44); s.connect(b); b.connect(g); g.connect(o); s.start(t); l.start(t); s.stop(t + 0.46); l.stop(t + 0.46);
  });
  Som.efeito("agua", function(a, o, t) { chiado(a, o, "bandpass", 1800, 900, t, 0.9, 0.12, 0.6); });
  Som.efeito("estouro", function(a, o, t) { nota(a, o, "sawtooth", 1400, 90, t, 0.6, 0.12); nota(a, o, "sine", 150, 36, t, 0.5, 0.45); chiado(a, o, "lowpass", 6000, 300, t, 0.7, 0.3); });
  Som.efeito("tique", function(a, o, t) { nota(a, o, "square", 1180, 1180, t, 0.05, 0.06); });
  Som.efeito("solta", function(a, o, t) { nota(a, o, "triangle", 700, 260, t, 0.1, 0.07); });
  Som.efeito("onda", function(a, o, t) { [0, 7, 12].forEach(function(k, i) { nota(a, o, "sawtooth", hz(k - 5), hz(k - 5), t + i * 0.09, 0.2, 0.045); }); });
  Som.efeito("troca", function(a, o, t) { nota(a, o, "square", 420, 840, t, 0.07, 0.05); });
  Som.efeito("poder", function(a, o, t) { nota(a, o, "sawtooth", 220, 1320, t, 0.32, 0.06); nota(a, o, "sine", 440, 1760, t + 0.06, 0.4, 0.1); });
  Som.efeito("buzina", function(a, o, t) { [0, 0.2].forEach(function(d) { [311, 392, 466].forEach(function(f) { nota(a, o, "sawtooth", f, f, t + d, d ? 0.45 : 0.14, 0.075); }); }); });
  Som.efeito("recorde", function(a, o, t) { [0, 4, 7, 12, 7, 12, 16].forEach(function(k, i) { nota(a, o, "square", hz(3 + k), hz(3 + k), t + i * 0.085, 0.2, 0.05); nota(a, o, "triangle", hz(k - 9), hz(k - 9), t + i * 0.085, 0.22, 0.09); }); });
  Som.efeito("compra", function(a, o, t) { [0, 4, 7, 12, 16, 19].forEach(function(k, i) { nota(a, o, "square", hz(3 + k), hz(3 + k), t + i * 0.05, 0.16, 0.05); }); chiado(a, o, "highpass", 7000, 10000, t + 0.2, 0.4, 0.05); });
  Som.efeito("sirene", function(a, o, t) { const s = a.createOscillator(), g = a.createGain(); s.type = "triangle"; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.08); g.gain.setValueAtTime(0.13, t + 1.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9); for (let i = 0; i < 5; i++) { s.frequency.setValueAtTime(620, t + i * 0.38); s.frequency.linearRampToValueAtTime(1180, t + i * 0.38 + 0.19); s.frequency.linearRampToValueAtTime(620, t + i * 0.38 + 0.38); } s.connect(g); g.connect(o); s.start(t); s.stop(t + 1.95); });
  Som.efeito("et", function(a, o, t) { for (let i = 0; i < 6; i++) nota(a, o, "sine", 700 + i * 210, 1300 + i * 240, t + i * 0.045, 0.07, 0.12); [12, 16, 19, 24].forEach(function(k, i) { nota(a, o, "square", hz(k), hz(k), t + 0.16 + i * 0.05, 0.13, 0.045); }); });
  Som.efeito("febre", function(a, o, t) { nota(a, o, "sawtooth", 110, 1760, t, 0.5, 0.09); chiado(a, o, "bandpass", 400, 7000, t, 0.5, 0.2); [0, 4, 7, 12, 16, 19, 24].forEach(function(k, i) { nota(a, o, "square", hz(k), hz(k), t + 0.42 + i * 0.05, 0.24, 0.05); nota(a, o, "triangle", hz(k - 12), hz(k - 12), t + 0.42 + i * 0.05, 0.26, 0.09); }); nota(a, o, "sine", 120, 40, t + 0.42, 0.5, 0.42); });
  Som.efeito("festa", function(a, o, t) { const k = 3 + ESCALA[degrau++ % 11]; nota(a, o, "square", hz(k), hz(k + 12), t, 0.1, 0.05); nota(a, o, "sine", 170, 48, t, 0.18, 0.3); chiado(a, o, "highpass", 3000, 8000, t, 0.14, 0.1); });
  Som.efeito("escolha", function(a, o, t) { [0, 1, 0, 1].forEach(function(k, i) { nota(a, o, "square", k ? 880 : 587, k ? 880 : 587, t + i * 0.1, 0.09, 0.06); }); });
  Som.efeito("curva", function(a, o, t) { nota(a, o, "sawtooth", 760, 520, t, 0.42, 0.05); nota(a, o, "sawtooth", 1130, 800, t + 0.03, 0.36, 0.035); chiado(a, o, "bandpass", 2600, 1500, t, 0.45, 0.16); nota(a, o, "sine", 90, 60, t, 0.3, 0.2); });
  Som.efeito("quack", function(a, o, t) { [0, 0.17, 0.3].forEach(function(d, i) { nota(a, o, "sawtooth", 470 + i * 40, 300, t + d, 0.11, 0.09); nota(a, o, "square", 940 + i * 80, 610, t + d, 0.09, 0.035); }); });
  Som.efeito("trovao", function(a, o, t) { chiado(a, o, "highpass", 5000, 900, t, 0.12, 0.22); chiado(a, o, "lowpass", 900, 60, t + 0.03, 1.1, 0.3); nota(a, o, "sine", 90, 30, t, 0.8, 0.3); });
  Som.efeito("turbo", function(a, o, t) { nota(a, o, "sawtooth", 110, 660, t, 0.7, 0.1); nota(a, o, "square", 220, 1320, t + 0.04, 0.6, 0.04); chiado(a, o, "bandpass", 500, 5200, t, 0.8, 0.2); });
  Som.efeito("abduz", function(a, o, t) { nota(a, o, "sine", 260, 1500, t, 0.45, 0.12); nota(a, o, "triangle", 390, 2200, t + 0.05, 0.4, 0.05); });
  Som.efeito("apaga", function(a, o, t) { nota(a, o, "sawtooth", 330, 40, t, 0.9, 0.1); nota(a, o, "sine", 110, 28, t + 0.1, 0.9, 0.3); chiado(a, o, "lowpass", 2400, 90, t, 0.7, 0.12); });
  Som.efeito("fimZap", function(a, o, t) { nota(a, o, "sawtooth", 500, 40, t, 1.1, 0.12); nota(a, o, "sine", 160, 30, t, 0.9, 0.45); chiado(a, o, "lowpass", 5000, 120, t, 1.1, 0.35); [7, 3, 0, -5].forEach(function(k, i) { nota(a, o, "triangle", hz(k), hz(k), t + 0.35 + i * 0.16, 0.3, 0.13); }); });

  // zumbido do laser: 3 osciladores que ficam ligados e só mudam de volume e nota
  function zumbir(ligado, combo, tipo) {
    const a = Som.ctx; if (!a || a.state !== "running") return;
    if (!laser) {
      if (!ligado) return; const g = a.createGain(), f = a.createBiquadFilter(), saida = a.createGain(); g.gain.value = 0; f.type = "lowpass"; f.Q.value = 5; f.frequency.value = 900; saida.gain.value = 1; f.connect(g); g.connect(saida); saida.connect(Som.canalEfeitos);
      const os = [["sawtooth", 1, 0.5], ["sawtooth", 1.007, 0.5], ["square", 0.5, 0.35]].map(function(x) { const o = a.createOscillator(), v = a.createGain(); o.type = x[0]; v.gain.value = x[2]; o.connect(v); v.connect(f); o.start(); return [o, x[1]]; });
      const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 26; lg.gain.value = 160; l.connect(lg); lg.connect(f.frequency); l.start(); laser = { g: g, f: f, os: os };
    }
    const t = a.currentTime, n = hz(-24 + ESCALA[Math.min(8, (combo || 1) - 1)]) * (tipo === "ruim" ? 0.7 : 1);
    laser.g.gain.setTargetAtTime(ligado && !Som.quieto ? (tipo === "ruim" ? 0.14 : 0.085) : 0, t, ligado ? 0.012 : 0.03);
    laser.f.frequency.setTargetAtTime(tipo === "cruz" ? 2600 : tipo === "ruim" ? 700 : 1100 + (combo || 1) * 140, t, 0.04);
    laser.os.forEach(function(o) { o[0].frequency.setTargetAtTime(n * o[1], t, 0.03); });
  }

  // ---------- música: 108 bpm, 16 compassos (la menor: Am F C G / Am F Dm E), montada em 4 partes num OfflineAudioContext (uma de cada vez: bem mais leve) ----------
  function comporMusica() {
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC || musicaPronta) return; musicaPronta = true;
    const sr = 32000, partes = []; let q = Promise.resolve();
    for (let k = 0; k < 4; k++) q = q.then(function() { return trecho(OAC, sr, k); }).then(function(b) { partes.push(b); });
    q.then(function() {
      const n = partes[0].length, tudo = new OAC(2, n * 4, sr).createBuffer(2, n * 4, sr), fim = Math.round(sr * 0.004);
      partes.forEach(function(p, k) { for (let c = 0; c < 2; c++) { const d = p.getChannelData(c); for (let i = 0; i < fim; i++) d[n - 1 - i] *= i / fim; tudo.getChannelData(c).set(d, k * n); } });
      Som.pronto("fundo", tudo);
    }).catch(function() {});
  }
  function trecho(OAC, sr, parte) {
    const bpm = 108, b = 60 / bpm, dur = 16 * b, o = new OAC(2, Math.round(dur * sr), sr);
    const m = o.createGain(); m.gain.value = 0.9; const lim = o.createDynamicsCompressor(); m.connect(lim); lim.connect(o.destination);
    const duck = o.createGain(); duck.connect(m);                       // tudo menos a bateria "respira" com o bumbo
    const eco = o.createDelay(1), ecoG = o.createGain(), ecoF = o.createBiquadFilter(); eco.delayTime.value = b * 0.75; ecoG.gain.value = 0.34; ecoF.type = "lowpass"; ecoF.frequency.value = 2400; eco.connect(ecoF); ecoF.connect(ecoG); ecoG.connect(eco); ecoG.connect(duck);
    const rb = o.createBuffer(1, sr, sr), rd = rb.getChannelData(0); for (let i = 0; i < sr; i++) rd[i] = Math.random() * 2 - 1;
    function n(out, tipo, midi, t, d, vol, corte, atk) { const s = o.createOscillator(), g = o.createGain(), f = o.createBiquadFilter(); s.type = tipo; s.frequency.value = 440 * Math.pow(2, (midi - 69) / 12); f.type = "lowpass"; f.frequency.setValueAtTime(corte, t); f.frequency.exponentialRampToValueAtTime(Math.max(120, corte * 0.35), t + d); f.Q.value = 2; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (atk || 0.008)); g.gain.setValueAtTime(vol, t + d * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(Math.min(dur, t + d + 0.02)); return s; }
    function r(t, d, vol, tipo, fr) { const s = o.createBufferSource(), f = o.createBiquadFilter(), g = o.createGain(); s.buffer = rb; f.type = tipo; f.frequency.value = fr; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(f); f.connect(g); g.connect(m); s.start(t, (t * 7.3) % 0.5, d + 0.02); }
    const AC = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62], [45, 57, 60, 64], [41, 57, 60, 65], [38, 57, 62, 65], [40, 56, 59, 64]];
    const MEL = [[76, 0, 1.5], [74, 1.5, 0.5], [72, 2, 1], [69, 3, 1], [72, 4, 2], [69, 6, 1], [72, 7, 1], [79, 8, 1.5], [76, 9.5, 0.5], [74, 10, 1], [72, 11, 1], [74, 12, 3], [71, 15, 1], [76, 16, 1.5], [77, 17.5, 0.5], [76, 18, 1], [72, 19, 1], [81, 20, 2], [79, 22, 1], [77, 23, 1], [76, 24, 1], [74, 25, 1], [77, 26, 1], [74, 27, 1], [71, 28, 2], [76, 30, 2]];
    for (let c = parte * 4; c < parte * 4 + 4; c++) {
      const t0 = (c - parte * 4) * 4 * b, a = AC[c % 8], cheio = c >= 4;
      a.slice(1).forEach(function(k) { n(duck, "sawtooth", k, t0, 4 * b * 0.98, 0.028, 900 + (c % 4) * 160, 0.35); n(duck, "sawtooth", k + 0.08, t0, 4 * b * 0.98, 0.024, 800, 0.35); });   // cama
      for (let k = 0; k < 8; k++) n(duck, "sawtooth", a[0] - (k % 2 && c % 2 ? 0 : 12) + 12 * (k === 6 ? 1 : 0), t0 + k * b / 2, b * 0.42, 0.13, 520 + (k % 4 === 0 ? 260 : 0));                    // baixo em colcheias
      for (let k = 0; k < 16; k++) { const v = [a[1], a[2], a[3], a[2] + 12, a[3], a[2], a[1] + 12, a[3]][k % 8] + 12; if (cheio || k % 2 === 0) n(k % 4 === 3 ? eco : duck, "square", v, t0 + k * b / 4, b * 0.2, 0.016, 2400); }   // arpejo
      for (let k = 0; k < 4; k++) {
        const t = t0 + k * b; const s = o.createOscillator(), g = o.createGain(); s.frequency.setValueAtTime(150, t); s.frequency.exponentialRampToValueAtTime(44, t + 0.11); g.gain.setValueAtTime(0.62, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26); s.connect(g); g.connect(m); s.start(t); s.stop(t + 0.28);
        duck.gain.setValueAtTime(0.45, t); duck.gain.linearRampToValueAtTime(1, t + b * 0.55);
        if (k % 2) { r(t, 0.2, 0.2, "bandpass", 1700); r(t, 0.13, 0.1, "highpass", 4000); }
        r(t + b / 2, 0.06, 0.055, "highpass", 8000); if (cheio) { r(t + b / 4, 0.03, 0.022, "highpass", 9000); r(t + b * 0.75, 0.03, 0.022, "highpass", 9000); }
      }
    }
    MEL.forEach(function(x) { const t = (32 + x[1] - parte * 16) * b; if (t < 0 || t >= dur - 0.01) return; n(duck, "triangle", x[0], t, x[2] * b * 0.95, 0.085, 3000, 0.02); n(eco, "square", x[0], t, x[2] * b * 0.6, 0.014, 1800, 0.02); });   // melodia entra na metade
    return o.startRendering();
  }
  return { zumbir: zumbir, compor: comporMusica, nivel: 1, zerarEscala: function() { degrau = 0; } };
})();
