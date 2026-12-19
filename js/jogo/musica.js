"use strict";

// =========================
// MÚSICA: feita na hora (Web Audio), sem arquivo de som. Três peças em ré menor, escritas nota a nota (nada sorteado):
//   "menu"    = vigília: cordas longas, baixo e um piano elétrico calmo
//   "batalha" = marcha: cordas graves em staccato, tímpano, caixa de marcha ao longe e o tema na trompa
//   "chefe"   = a mesma orquestra mais rápida e mais escura (segundo grau abaixado), com metais curtos
//   Musica.tocar(nome, nivel) -> escolhe a peça ("" = silêncio) e quantas camadas tocam:
//                                0 = cordas e baixo · 1 = + tímpano e staccato leve · 2 = + caixa e staccato cheio · 3 = + tema
//                                (no menu: 1 = piano só nos tempos fortes · 2 = a melodia inteira)
//   Musica.passo()            -> chamar todo quadro: agenda as notas dos próximos instantes
// Sai pelo canal de música do Som: obedece o volume das opções e cala nos anúncios (o contexto de áudio é suspenso).
// Timbres suaves de propósito (onda triangular e dente de serra bem filtrado, com sala): nada de onda quadrada crua nem de eco.
// Cada peça: bpm e compassos { c: notas das cordas (MIDI), b: baixo, m: melodia [[passo, nota, duração em passos], ...] }; 16 passos por compasso.
// Medição sem ouvido (pico, volume médio, brilho): ferramentas/som/medir.js.
// =========================
const Musica = (function() {
  let a = null, saida = null, sala = null, nome = "", nivel = 0, prox = 0, passoN = 0, ruidoBuf = null;
  const _ = null, nota = function(n) { return 440 * Math.pow(2, (n - 69) / 12); };
  // acordes (cordas, do grave para o agudo) e o baixo de cada um
  // (as cordas ficam na região média: o grave é só do baixo, e alto-falante de celular não toca nada abaixo de ~250 Hz)
  const Dm = { c: [57, 62, 65, 69], b: 38 }, Bb = { c: [58, 62, 65, 70], b: 46 }, F = { c: [57, 60, 65, 69], b: 41 }, C = { c: [55, 60, 64, 67], b: 48 },
    Gm = { c: [55, 58, 62, 67], b: 43 }, As = { c: [57, 62, 64, 69], b: 45 }, A = { c: [57, 61, 64, 69], b: 45 }, Eb = { c: [58, 63, 67, 70], b: 39 };
  function comp(ac, m) { return { c: ac.c, b: ac.b, m: m }; }
  const T = {
    menu: { bpm: 76, cordas: 0.05, baixo: 0.1,
      compassos: [
        comp(Dm, [[0, 69, 4], [4, 74, 4], [8, 77, 4], [12, 76, 4]]),
        comp(Bb, [[0, 74, 8], [8, 70, 4], [12, 72, 4]]),
        comp(F, [[0, 72, 4], [4, 69, 4], [8, 72, 4], [12, 77, 4]]),
        comp(C, [[0, 76, 8], [8, 74, 4], [12, 72, 4]]),
        comp(Dm, [[0, 74, 4], [4, 69, 4], [8, 74, 4], [12, 77, 4]]),
        comp(Bb, [[0, 77, 8], [8, 74, 4], [12, 70, 4]]),
        comp(Gm, [[0, 70, 4], [4, 74, 4], [8, 67, 4], [12, 70, 4]]),
        comp(As, [[0, 69, 8], [8, 74, 4], [12, 76, 4]])
      ] },
    batalha: { bpm: 108, cordas: 0.04, baixo: 0.1,
      stac: [0, _, 0, 0, 0, _, 7, _, 0, _, 0, 0, 0, _, 7, _], timp: [0, 8], caixa: [_, _, _, _, 1, _, _, 0.4, _, _, 0.4, _, 1, _, _, 0.4],
      compassos: [
        comp(Dm, [[0, 62, 7], [8, 69, 7]]),
        comp(Dm, [[0, 67, 4], [4, 65, 4], [8, 62, 8]]),
        comp(Bb, [[0, 65, 7], [8, 70, 7]]),
        comp(C, [[0, 69, 4], [4, 67, 4], [8, 64, 8]]),
        comp(Dm, [[0, 62, 7], [8, 69, 7]]),
        comp(F, [[0, 72, 4], [4, 69, 4], [8, 65, 8]]),
        comp(Gm, [[0, 67, 7], [8, 70, 4], [12, 69, 4]]),
        comp(A, [[0, 69, 11], [12, 64, 4]])
      ] },
    chefe: { bpm: 132, cordas: 0.04, baixo: 0.1,
      stac: [0, 0, _, 0, 0, _, 0, _, 0, 0, _, 0, 0, _, 7, 0], timp: [0, 6, 12], caixa: [_, _, _, _, 1, _, _, _, _, _, 0.4, _, 1, _, _, 0.4],
      compassos: [
        comp(Dm, [[0, 62, 2], [3, 62, 2], [6, 65, 2], [8, 69, 7]]),
        comp(Dm, [[0, 62, 2], [3, 62, 2], [6, 65, 2], [8, 74, 7]]),
        comp(Eb, [[0, 70, 4], [4, 67, 4], [8, 63, 8]]),
        comp(Dm, [[0, 62, 13]]),
        comp(Bb, [[0, 65, 4], [4, 70, 4], [8, 74, 8]]),
        comp(Gm, [[0, 74, 4], [4, 70, 4], [8, 67, 8]]),
        comp(A, [[0, 69, 4], [4, 73, 4], [8, 76, 8]]),
        comp(A, [[0, 76, 5], [6, 73, 2], [8, 69, 8]])
      ] }
  };

  function montar() {
    a = Som.ctx; if (!a || !Som.canalMusica) { a = null; return false; }
    // saída: um filtro que tira o chiado de cima e um compressor de segurança
    saida = a.createGain(); saida.gain.value = 1;
    const teto = a.createBiquadFilter(); teto.type = "lowpass"; teto.frequency.value = 9000; teto.Q.value = 0.5;
    const cp = a.createDynamicsCompressor(); cp.threshold.value = -16; cp.ratio.value = 3; cp.attack.value = 0.01; cp.release.value = 0.25;
    saida.connect(teto); teto.connect(cp); cp.connect(Som.canalMusica);
    // sala: reverberação curta e escura (ruído que some em 1,6 s), para os timbres não soarem secos
    const n = Math.floor(a.sampleRate * 1.6), ir = a.createBuffer(2, n, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let ant = 0; for (let i = 0; i < n; i++) { ant = ant * 0.72 + (Math.random() * 2 - 1) * 0.28; d[i] = ant * Math.pow(1 - i / n, 2.4); } }
    const cv = a.createConvolver(), volta = a.createGain(); cv.buffer = ir; volta.gain.value = 0.9;
    sala = a.createGain(); sala.gain.value = 1; sala.connect(cv); cv.connect(volta); volta.connect(saida);
    return true;
  }
  function ruido() {
    if (ruidoBuf) return ruidoBuf;
    ruidoBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = ruidoBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ruidoBuf;
  }
  // envelope: sobe em "atk", fica, e solta em "rel" no fim de "dur"; "molha" = quanto vai para a sala
  function env(t, dur, vol, atk, rel, molha) {
    const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol, Math.max(t + atk, t + dur - rel)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    g.connect(saida); if (molha) { const s = a.createGain(); s.gain.value = molha; g.connect(s); s.connect(sala); }
    return g;
  }
  function osc(tipo, f, t, fim, dest, desafina) { const o = a.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (desafina) o.detune.setValueAtTime(desafina, t); o.connect(dest); o.start(t); o.stop(fim + 0.05); return o; }
  function filtro(tipo, f, q, dest) { const b = a.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q || 0.7; b.connect(dest); return b; }
  // cordas: dois dentes de serra por nota, um pouco desafinados, atrás de um filtro que abre devagar
  function cordas(notas, t, dur, vol) {
    const g = env(t, dur, vol, 0.4, 0.5, 0.5), f = filtro("lowpass", 1000, 0.6, g);
    f.frequency.setValueAtTime(1000, t); f.frequency.linearRampToValueAtTime(1900, t + dur * 0.5); f.frequency.linearRampToValueAtTime(1100, t + dur);
    notas.forEach(function(n) { osc("sawtooth", nota(n), t, t + dur, f, -6); osc("sawtooth", nota(n), t, t + dur, f, 6); });
  }
  function baixo(n, t, dur, vol) {
    const g = env(t, dur, vol, 0.02, 0.12, 0), f = filtro("lowpass", 600, 0.7, g);
    osc("triangle", nota(n), t, t + dur, f); osc("triangle", nota(n + 12), t, t + dur, f);   // a oitava de cima deixa o baixo audível em alto-falante pequeno
  }
  // piano elétrico: ataque rápido e cauda longa
  function piano(n, t, dur, vol) {
    const g = a.createGain(), f = filtro("lowpass", 3400, 0.5, g), s = a.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(saida); s.gain.value = 0.6; g.connect(s); s.connect(sala);
    osc("triangle", nota(n), t, t + dur, f); osc("sine", nota(n), t, t + dur, f);
    const h = a.createGain(); h.gain.setValueAtTime(0.22, t); h.gain.exponentialRampToValueAtTime(0.001, t + 0.5); h.connect(f); osc("sine", nota(n + 12), t, t + 0.55, h);   // o brilho do ataque
  }
  // trompa: dente de serra com o filtro abrindo no ataque e um seno uma oitava abaixo para dar corpo
  function trompa(n, t, dur, vol) {
    const g = env(t, dur, vol, 0.07, 0.14, 0.45), f = filtro("lowpass", 380, 1.1, g);
    f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(1900, t + 0.09); f.frequency.linearRampToValueAtTime(1300, t + Math.min(dur, 0.5));
    osc("sawtooth", nota(n), t, t + dur, f, 3); osc("sawtooth", nota(n), t, t + dur, f, -4);
    const c = a.createGain(); c.gain.value = 0.3; c.connect(g); osc("sine", nota(n - 12), t, t + dur, c);
  }
  // staccato das cordas graves (o motor da marcha)
  function stac(n, t, vol) {
    const g = a.createGain(), f = filtro("lowpass", 1400, 0.8, g), s = a.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    g.connect(saida); s.gain.value = 0.3; g.connect(s); s.connect(sala);
    osc("sawtooth", nota(n), t, t + 0.18, f, 5); osc("sawtooth", nota(n), t, t + 0.18, f, -5);
  }
  function timpano(n, t, vol) {
    const g = a.createGain(), s = a.createGain(), o = a.createOscillator(), f0 = nota(n);
    o.type = "sine"; o.frequency.setValueAtTime(f0 * 1.6, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.06);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(g); g.connect(saida); s.gain.value = 0.5; g.connect(s); s.connect(sala); o.start(t); o.stop(t + 0.75);
    chiado(t, 0.05, vol * 0.5, 260, "lowpass", 0);   // a baqueta batendo na pele
  }
  function chiado(t, dur, vol, freq, tipo, molha) {
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = ruido(); f.type = tipo; f.frequency.value = freq; f.Q.value = 0.8;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(saida);
    if (molha) { const m = a.createGain(); m.gain.value = molha; g.connect(m); m.connect(sala); }
    s.start(t, (t * 7.31) % 0.5); s.stop(t + dur + 0.02);
  }
  function caixa(t, vol) { chiado(t, 0.11, vol, 1900, "bandpass", 0.5); const g = env(t, 0.06, vol * 0.5, 0.002, 0.05, 0); osc("triangle", 185, t, t + 0.06, g); }

  function tocaPasso(n, t) {
    const P = T[nome], sp = 60 / P.bpm / 4, p = n % 16, nc = Math.floor(n / 16), cmp = P.compassos[nc % P.compassos.length], volta = Math.floor(nc / P.compassos.length) % 2;
    if (p === 0) { cordas(cmp.c, t, sp * 16 + 0.3, P.cordas); baixo(cmp.b, t, sp * (nome === "menu" ? 15 : 7.5), P.baixo); }
    if (p === 8 && nome !== "menu") baixo(cmp.b, t, sp * 7.5, P.baixo * 0.85);
    if (nome === "menu") {   // piano: no nível 1 só as notas dos tempos fortes (a música fica ao fundo das outras telas)
      cmp.m.forEach(function(x) { if (x[0] === p && (nivel >= 2 || p % 8 === 0)) piano(x[1], t, Math.max(1.4, sp * x[2] * 1.6), nivel >= 2 ? 0.15 : 0.1); });
      return;
    }
    if (nivel >= 1) {
      if (P.timp.indexOf(p) >= 0) timpano(cmp.b + (cmp.b > 44 ? -12 : 0) + 12, t, p === 0 ? 0.16 : 0.11);
      const s = P.stac[p]; if (s !== null && (nivel >= 2 || p % 4 === 0)) stac(cmp.b + 12 + s, t, (p % 8 === 0 ? 0.16 : p % 4 === 0 ? 0.13 : 0.1) * (nivel >= 2 ? 1 : 0.8));
    }
    if (nivel >= 2) {
      const c = P.caixa[p]; if (c) caixa(t, 0.13 * c);
      if (nc % 4 === 3 && p >= 12) caixa(t, 0.05 + (p - 12) * 0.02);   // rufo no fim de cada frase
    }
    if (nivel >= 3) cmp.m.forEach(function(x) {
      if (x[0] !== p) return;
      trompa(x[1], t, sp * x[2] * 0.96, 0.12);
      if (volta) { const g = env(t, sp * x[2] * 0.96, 0.05, 0.05, 0.12, 0.6); osc("triangle", nota(x[1] + 12), t, t + sp * x[2], g); }   // na repetição os violinos dobram o tema uma oitava acima
    });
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
  }
  return { tocar: tocar, passo: passo, get nome() { return nome; }, get nivel() { return nivel; } };
})();
