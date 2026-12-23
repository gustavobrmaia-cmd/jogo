"use strict";

// =========================
// SOM (Web Audio): canais música e efeitos com volume, mudo, e silêncio automático quando:
// - toca anúncio (regra do Poki), - a aba fica escondida, - a pessoa desliga nas configurações.
// O áudio só liga depois da 1ª interação (regra dos navegadores). Sem Web Audio, tudo vira silêncio sem erro.
// Uso: Som.tocar("moeda"); Som.efeito("nome", function(a, saida, t) {...}) cria um efeito sintetizado;
//      Som.carregar("musica1", "som/musica1.mp3") e Som.musica("musica1") para arquivos (dentro do zip).
// =========================
const Som = (function() {
  let a = null, mestre = null, canalMusica = null, canalEfeitos = null, mudoAnuncio = false, musicaAtual = null, nomeMusica = "";
  const buffers = {}, efeitos = {}, ultimo = {};

  function ligar() {
    if (a) { if (a.state === "suspended" && !document.hidden && !mudoAnuncio) a.resume().catch(function() {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { a = new AC(); } catch (e) { a = null; return; }
    mestre = a.createGain(); mestre.connect(a.destination);
    canalMusica = a.createGain(); canalMusica.connect(mestre);
    canalEfeitos = a.createGain(); canalEfeitos.connect(mestre);
    aplicar();
    if (nomeMusica) musica(nomeMusica);
  }
  ["pointerdown", "keydown", "touchstart"].forEach(function(ev) { window.addEventListener(ev, ligar, { capture: true, passive: true }); });

  function aplicar() {
    if (!a) return;
    const c = Save.config, calado = c.mudo || mudoAnuncio || document.hidden, t = a.currentTime;
    mestre.gain.setTargetAtTime(calado ? 0 : 1, t, 0.02);
    canalMusica.gain.setTargetAtTime(Math.pow(c.volMusica / 100, 2) * 0.6, t, 0.05);
    canalEfeitos.gain.setTargetAtTime(Math.pow(c.volEfeitos / 100, 2), t, 0.05);
    if (mudoAnuncio || document.hidden) { if (a.state === "running") a.suspend().catch(function() {}); }
    else if (a.state === "suspended") a.resume().catch(function() {});
  }
  Avisos.ao("anuncio", function(sim) { mudoAnuncio = sim; aplicar(); });
  document.addEventListener("visibilitychange", aplicar);

  // ---- efeitos sintetizados (sem arquivo: o zip fica leve) ----
  function tom(tipo, f0, f1, dur, vol, atraso) {
    const t = a.currentTime + (atraso || 0), o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(canalEfeitos); o.start(t); o.stop(t + dur + 0.02);
  }
  efeitos.clique = function() { tom("square", 900, 700, 0.05, 0.08); };
  efeitos.confirmar = function() { tom("square", 660, 660, 0.06, 0.08); tom("square", 990, 990, 0.1, 0.08, 0.06); };
  efeitos.voltar = function() { tom("triangle", 500, 300, 0.09, 0.12); };
  efeitos.erro = function() { tom("sawtooth", 160, 120, 0.12, 0.08); };
  efeitos.moeda = function() { tom("square", 1318, 1318, 0.05, 0.07); tom("square", 1975, 1975, 0.12, 0.07, 0.05); };
  efeitos.dano = function() { tom("sawtooth", 300, 60, 0.25, 0.14); };
  efeitos.fim = function() { [523, 392, 262].forEach(function(f, i) { tom("triangle", f, f * 0.98, 0.22, 0.16, i * 0.15); }); };

  function tocar(nome, vol) {
    if (!a || api.quieto || a.state !== "running" || Save.config.mudo) return;   // quieto = true: para uma cena de enfeite atrás do menu não fazer barulho
    const agora = a.currentTime; if (ultimo[nome] && agora - ultimo[nome] < 0.03) return; ultimo[nome] = agora;
    try {
      if (buffers[nome]) { const s = a.createBufferSource(), g = a.createGain(); s.buffer = buffers[nome]; g.gain.value = vol || 1; s.connect(g); g.connect(canalEfeitos); s.start(); }
      else if (efeitos[nome]) efeitos[nome]();
    } catch (e) { /* som nunca trava o jogo */ }
  }
  function efeito(nome, fn) { efeitos[nome] = function() { fn(a, canalEfeitos, a.currentTime); }; }
  // arquivo de som/música (no zip): fetch + decode. Falhou? Fica sem aquele som.
  function carregar(nome, url) {
    return fetch(url).then(function(r) { return r.arrayBuffer(); }).then(function(b) {
      const ctxDecod = a || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100);
      return new Promise(function(ok, erro) { ctxDecod.decodeAudioData(b, ok, erro); });
    }).then(function(buf) { buffers[nome] = buf; if (nomeMusica === nome) musica(nome); }).catch(function() {});
  }
  function pronto(nome, buf) { buffers[nome] = buf; if (nomeMusica === nome) musica(nome); }   // som já montado pelo próprio jogo (OfflineAudioContext)
  function musica(nome) {
    nomeMusica = nome || "";
    if (musicaAtual) { try { musicaAtual.stop(); } catch (e) { /* nada */ } musicaAtual = null; }
    if (!a || !nome || !buffers[nome]) return;
    const s = a.createBufferSource(); s.buffer = buffers[nome]; s.loop = true; s.playbackRate.value = passo; s.connect(canalMusica); s.start(); musicaAtual = s;
  }
  let passo = 1;   // velocidade da música (a febre acelera)
  function ritmo(k) { passo = k; if (a && musicaAtual) musicaAtual.playbackRate.setTargetAtTime(k, a.currentTime, 0.15); }
  const api = { quieto: false, tocar: tocar, efeito: efeito, carregar: carregar, pronto: pronto, musica: musica, ritmo: ritmo, aplicar: aplicar,
    get ligado() { return !!a && a.state === "running"; }, get ctx() { return a; }, get canalMusica() { return canalMusica; }, get canalEfeitos() { return canalEfeitos; }, get calado() { return mudoAnuncio || Save.config.mudo; } };
  return api;
})();
