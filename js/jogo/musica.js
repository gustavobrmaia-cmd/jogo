"use strict";

// =========================
// MÚSICA: feita na hora (Web Audio), sem arquivo de som. Três trilhas: "menu", "batalha" e "chefe".
//   Musica.tocar(nome, nivel) -> escolhe a trilha ("" = silêncio) e quantas camadas tocam:
//                                0 = só fundo e baixo · 1 = + bumbo e prato · 2 = + caixa e arpejo · 3 = + melodia
//   Musica.passo()            -> chamar todo quadro: agenda as notas dos próximos instantes
// Sai pelo canal de música do Som: obedece o volume das opções e cala nos anúncios (o contexto de áudio é suspenso).
// Cada trilha: bpm, acordes (um por compasso: [nota MIDI da raiz, intervalos...]) e padrões de 16 passos por compasso.
// =========================
const Musica = (function() {
  let a = null, saida = null, graves = null, tapete = null, eco = null, nome = "", nivel = 0, prox = 0, passoN = 0, ruidoBuf = null;
  const _ = null, nota = function(n) { return 440 * Math.pow(2, (n - 69) / 12); };
  const T = {
    menu: { bpm: 88, pad: 0.07, vb: 0.7, longo: 3.4, acordes: [[45, 0, 3, 7], [41, 0, 4, 7], [48, 0, 4, 7], [43, 0, 4, 7]],
      baixo: [0, _, _, _, _, _, 0, _, 7, _, _, _, _, _, _, _], bumbo: [0, 10], prato: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], caixa: [],
      arp: [0, _, 1, _, 2, _, 3, _, 2, _, 1, _, 4, _, 2, _] },
    batalha: { bpm: 118, pad: 0.05, vb: 1, longo: 1.8, acordes: [[45, 0, 3, 7], [45, 0, 3, 7], [41, 0, 4, 7], [43, 0, 4, 7]],
      baixo: [0, _, 0, _, 0, _, 12, _, 0, _, 0, _, 0, _, 12, 7], bumbo: [0, 4, 8, 12], prato: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0.6], caixa: [4, 12],
      arp: [0, 2, 3, 2, 1, 2, 3, 2, 0, 2, 3, 2, 4, 2, 5, 2],
      solo: [[0, _, 3, _, 7, _, 5, 3], [0, _, _, -2, 0, _, _, _], [3, _, 0, _, 8, _, 7, 5], [5, _, 2, _, 7, _, 5, 2],
        [12, _, 10, _, 7, _, 10, 12], [7, _, _, 5, 7, _, _, _], [8, _, 7, _, 5, _, 3, 5], [7, _, 5, _, 2, _, _, _]] },
    chefe: { bpm: 138, pad: 0.05, vb: 1, longo: 0.9, acordes: [[45, 0, 3, 7], [46, 0, 4, 7], [45, 0, 3, 7], [40, 0, 4, 7]],
      baixo: [0, 0, 12, 0, 0, 12, 0, 0, 0, 0, 12, 0, 0, 12, 7, 12], bumbo: [0, 3, 6, 8, 11, 14], prato: [1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.5, 1, 0.8], caixa: [4, 12],
      arp: [3, 2, 1, 2, 3, 2, 1, 0, 3, 2, 1, 2, 5, 4, 3, 2],
      solo: [[12, _, 12, 10, 12, _, 7, _], [13, _, 13, 12, 13, _, 8, _], [12, _, 15, _, 12, _, 10, 7], [11, _, _, 7, 11, _, 14, _]] }
  };

  function montar() {
    a = Som.ctx; if (!a || !Som.canalMusica) { a = null; return false; }
    saida = a.createGain(); saida.gain.value = 0.9;
    const comp = a.createDynamicsCompressor(); saida.connect(comp); comp.connect(Som.canalMusica);
    graves = a.createBiquadFilter(); graves.type = "lowpass"; graves.frequency.value = 520; graves.Q.value = 3; graves.connect(saida);
    tapete = a.createBiquadFilter(); tapete.type = "lowpass"; tapete.frequency.value = 1100; tapete.connect(saida);
    eco = a.createDelay(1); const volta = a.createGain(), molhado = a.createGain(); volta.gain.value = 0.32; molhado.gain.value = 0.3;
    eco.connect(volta); volta.connect(eco); eco.connect(molhado); molhado.connect(saida);
    if (T[nome]) eco.delayTime.value = 60 / T[nome].bpm * 0.75;
    return true;
  }
  function ruido() {
    if (ruidoBuf) return ruidoBuf;
    ruidoBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ruidoBuf;
  }
  function voz(tipo, f, t, dur, vol, dest, atk, desafina) {
    const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (desafina) o.detune.setValueAtTime(desafina, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + (atk || 0.008)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  function bumbo(t, vol) {
    const o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22); o.connect(g); g.connect(saida); o.start(t); o.stop(t + 0.25);
  }
  function chiado(t, dur, vol, freq, tipo) {
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = ruido(); f.type = tipo; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(saida); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function tocaPasso(n, t) {
    const F = T[nome], sp = 60 / F.bpm / 4, p = n % 16, compasso = Math.floor(n / 16), ac = F.acordes[compasso % F.acordes.length], raiz = ac[0];
    if (p === 0) for (let i = 1; i < ac.length; i++) { const f = nota(raiz + 12 + ac[i]); voz("sawtooth", f, t, sp * 16.5, F.pad, tapete, 0.35, -7); voz("sawtooth", f, t, sp * 16.5, F.pad, tapete, 0.35, 7); }
    const b = F.baixo[p];
    if (b !== null) { const f = nota(raiz + b); voz("sawtooth", f, t, sp * F.longo, 0.5 * F.vb, graves, 0.006); voz("sine", f, t, sp * F.longo, 0.4 * F.vb, saida, 0.006); }
    if (nivel >= 1) { if (F.bumbo.indexOf(p) >= 0) bumbo(t, 0.9); if (F.prato[p]) chiado(t, 0.035, 0.1 * F.prato[p], 8000, "highpass"); }
    if (nivel >= 2) {
      if (F.caixa.indexOf(p) >= 0) { chiado(t, 0.13, 0.32, 1900, "bandpass"); voz("triangle", 190, t, 0.08, 0.2, saida); }
      const ar = F.arp[p];
      if (ar !== null) { const f = nota(raiz + 24 + ac[1 + ar % 3] + (ar >= 3 ? 12 : 0)); voz("square", f, t, sp * 0.9, 0.1, saida); voz("square", f, t, sp * 0.9, 0.08, eco); }
    }
    if (nivel >= 3 && F.solo && p % 2 === 0) {
      const m = F.solo[compasso % F.solo.length][p / 2];
      if (m !== null) { const f = nota(69 + m); voz("triangle", f, t, sp * 3, 0.24, saida, 0.01); voz("square", f, t, sp * 2.4, 0.05, eco, 0.01, 6); }
    }
  }
  function passo() {
    if (!a && !montar()) return;
    if (!T[nome] || !Som.ligado) { prox = 0; return; }
    const agora = a.currentTime, sp = 60 / T[nome].bpm / 4;
    if (prox < agora - 0.05) prox = agora + 0.06;   // começo, ou a aba ficou parada: recomeça daqui
    try { while (prox < agora + 0.18) { tocaPasso(passoN, prox); prox += sp; passoN++; } } catch (e) { /* música nunca trava o jogo */ }
  }
  function tocar(n, nv) {
    nivel = nv || 0; if (n === nome) return;
    nome = n; passoN = 0; prox = 0;
    if (a && T[n]) eco.delayTime.setValueAtTime(60 / T[n].bpm * 0.75, a.currentTime);
  }
  return { tocar: tocar, passo: passo, get nome() { return nome; }, get nivel() { return nivel; } };
})();
