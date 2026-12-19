"use strict";
// Mede a música SEM OUVIR: renderiza cada peça fora do tempo real (OfflineAudioContext no Chromium) e dá números.
//   node ferramentas/som/medir.js [caminho/musica.js] [--wav pasta]
// pico (1 = estoura) · médio em dB · estouros (amostras coladas no teto) · brilho = centro do espectro em Hz e parte da energia acima de 3 kHz
// (som áspero/cansativo = muita energia em cima) · balanço = diferença em dB entre o segundo mais forte e o mais fraco.
// Com --wav grava cada peça em WAV na pasta (para alguém ouvir). Os números não dizem se a música é BONITA: só se está limpa e no volume certo.
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const args = process.argv.slice(2), iw = args.indexOf("--wav"), pasta = iw >= 0 ? args[iw + 1] : null;
const arq = args[0] && !args[0].startsWith("--") ? args[0] : path.join(__dirname, "../../js/jogo/musica.js");
const PECAS = [["menu", 1, 14], ["menu", 2, 27], ["batalha", 0, 10], ["batalha", 1, 10], ["batalha", 2, 10], ["batalha", 3, 37], ["chefe", 3, 31]];
(async function() {
  const fonte = fs.readFileSync(arq, "utf8"), nav = await chromium.launch(), pg = await nav.newPage(), erros = [];
  pg.on("pageerror", function(e) { erros.push(String(e)); }); pg.on("console", function(m) { if (m.type() === "error") erros.push(m.text()); });
  console.log(path.relative(process.cwd(), arq));
  for (const [nome, nivel, seg] of PECAS) {
    const r = await pg.evaluate(async function(o) {
      const SR = 44100, off = new OfflineAudioContext(2, SR * o.seg, SR); let falso = 0, falhas = 0;
      const ctx = new Proxy(off, { get: function(alvo, k) { if (k === "currentTime") return falso; const v = alvo[k]; return typeof v === "function" ? v.bind(alvo) : v; } });
      const Som = { ctx: ctx, canalMusica: off.destination, ligado: true };
      const Musica = new Function("Som", o.fonte.replace('"use strict";', "") + "; return Musica;")(Som);
      const cg = off.createGain.bind(off); let nos = 0; off.createGain = function() { nos++; return cg(); };
      Musica.tocar(o.nome, o.nivel);
      for (falso = 0; falso < o.seg; falso += 0.05) { try { Musica.passo(); } catch (e) { falhas++; } }
      const buf = await off.startRendering(), L = buf.getChannelData(0), R = buf.getChannelData(1), n = L.length;
      let pico = 0, soma = 0, teto = 0; const porSeg = [];
      for (let s = 0; s < o.seg; s++) { let q = 0; for (let i = s * SR; i < (s + 1) * SR; i++) { const v = (L[i] + R[i]) / 2, av = Math.abs(v); if (av > pico) pico = av; if (Math.abs(L[i]) > 0.985 || Math.abs(R[i]) > 0.985) teto++; q += v * v; } soma += q; porSeg.push(Math.sqrt(q / SR)); }
      // espectro médio (janelas de 8192 com Hann)
      const N = 8192, re = new Float32Array(N), im = new Float32Array(N), pot = new Float64Array(N / 2); let jan = 0;
      function fft() { for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let x = re[i]; re[i] = re[j]; re[j] = x; x = im[i]; im[i] = im[j]; im[j] = x; } }
        for (let len = 2; len <= N; len <<= 1) { const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang); for (let i = 0; i < N; i += len) { let cr = 1, ci = 0; for (let k = 0; k < len / 2; k++) { const a = i + k, b = a + len / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr; re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
      for (let ini = SR; ini + N < n; ini += N) { for (let i = 0; i < N; i++) { re[i] = (L[ini + i] + R[ini + i]) / 2 * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / N)); im[i] = 0; } fft(); for (let k = 1; k < N / 2; k++) pot[k] += re[k] * re[k] + im[k] * im[k]; jan++; }
      let tot = 0, cen = 0, alto = 0, grave = 0; for (let k = 1; k < N / 2; k++) { const f = k * SR / N; tot += pot[k]; cen += pot[k] * f; if (f > 3000) alto += pot[k]; if (f < 200) grave += pot[k]; }
      const ativos = porSeg.slice(2).filter(function(v) { return v > 0; });
      let wav = null;
      if (o.wav) { const d = new Int16Array(n * 2); for (let i = 0; i < n; i++) { d[2 * i] = Math.max(-1, Math.min(1, L[i] * o.ganho)) * 32767; d[2 * i + 1] = Math.max(-1, Math.min(1, R[i] * o.ganho)) * 32767; } const u = new Uint8Array(d.buffer); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); wav = btoa(s); }
      return { pico: pico, rms: Math.sqrt(soma / (o.seg * SR)), teto: teto, centro: cen / tot, alto: alto / tot, grave: grave / tot, min: Math.min.apply(null, ativos), max: Math.max.apply(null, ativos), nos: nos, falhas: falhas, wav: wav };
    }, { fonte: fonte, nome: nome, nivel: nivel, seg: seg, wav: !!pasta, ganho: 1 });
    const db = function(v) { return (20 * Math.log10(Math.max(1e-9, v))).toFixed(1); };
    console.log("  " + (nome + " nível " + nivel).padEnd(16) + " pico " + r.pico.toFixed(2) + " · médio " + db(r.rms) + " dB · estouros " + r.teto + " · centro " + Math.round(r.centro) + " Hz · acima de 3 kHz " + (r.alto * 100).toFixed(1) + "% · abaixo de 200 Hz " + (r.grave * 100).toFixed(0) + "% · balanço " + (db(r.max) - db(r.min)).toFixed(1) + " dB · nós/s " + Math.round(r.nos / seg) + (r.falhas ? " · FALHAS " + r.falhas : ""));
    if (pasta && r.wav) {
      fs.mkdirSync(pasta, { recursive: true }); const pcm = Buffer.from(r.wav, "base64"), h = Buffer.alloc(44);
      h.write("RIFF", 0); h.writeUInt32LE(36 + pcm.length, 4); h.write("WAVEfmt ", 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(44100 * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write("data", 36); h.writeUInt32LE(pcm.length, 40);
      fs.writeFileSync(path.join(pasta, nome + "_" + nivel + ".wav"), Buffer.concat([h, pcm]));
    }
  }
  console.log(erros.length ? "ERROS: " + erros.join(" | ") : "sem erros de página");
  await nav.close();
})();
