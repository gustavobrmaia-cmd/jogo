"use strict";
// =========================
// SIMULADOR DAS FASES: um "jogador robô" joga cada fase com as regras de verdade (js/jogo/motor/batalha.js).
//   node ferramentas/sim/fases.js [--fases 1,2,3] [--n 10] [--nivel 1] [--burro] [--deck padrao|certo|errado] [--tabela] [--decks] [--base nada|tenda,caixas,holofote,torre]
// Mostra: % de vitórias, tempo médio, muros perdidos e recurso que sobrou. Meta: robô "esperto" vence quase
// sempre perdendo 0-1 muro; robô "burro" (joga devagar e sem suporte) ainda vence as primeiras fases.
// O deck de cada fase: ver deckDaFase (8 cartas + 3 suportes). --tabela mede a estratégia: deck certo x deck errado x robô burro.
// =========================
const fs = require("fs"), vm = require("vm"), path = require("path");
const RAIZ = path.join(__dirname, "..", "..");
function arg(n, p) { const i = process.argv.indexOf("--" + n); return i < 0 ? p : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith("--") ? true : process.argv[i + 1]; }
const ctx = { console: console, Math: Math };
const FONTES = process.argv.indexOf("--fontes") >= 0;
vm.createContext(ctx);
["jogo/dados/cartas.js", "jogo/dados/zumbis.js", "jogo/dados/fases.js", "jogo/dados/reforcos.js", "jogo/dados/horda.js", "jogo/dados/base.js", "jogo/motor/batalha.js", "jogo/motor/ia.js"].forEach(function(a) {
  let src = fs.readFileSync(path.join(RAIZ, "js", a), "utf8").replace(/^const (\w+) =/gm, "var $1 =");
  // --fontes: mede de onde vem o dano nos zumbis e nos ninhos (morteiro, carta/suporte forte, carta/suporte fraco, resto)
  if (FONTES && /batalha\.js$/.test(a)) src = src.replace("z.vida -= v * k; z.pisca = 0.08;", "{ const q = z.ninho ? 'ninho' : autor === 'morteiro' ? 'morteiro' : !forte ? 'resto' : forte.indexOf(d.ameaca) >= 0 ? 'forte' : 'fraco'; B.fontes = B.fontes || {}; B.fontes[q] = (B.fontes[q] || 0) + Math.min(z.vida, v * k); } z.vida -= v * k; z.pisca = 0.08;");
  vm.runInContext(src, ctx, { filename: a });
});
// experiências sem mexer no jogo: --forca 1.5 (vida dos zumbis) e --danoz 1.3 (dano dos zumbis)
if (arg("forca", false)) ctx.FASES.forEach(function(f) { f.forca *= +arg("forca"); });
if (arg("danoz", false)) ctx.ZUMBIS.forEach(function(z) { z.dano *= +arg("danoz"); });
// --qtd 1.5 : mais (ou menos) zumbis em cada grupo das ondas, saindo no mesmo tempo (os chefes não mudam)
if (arg("qtd", false)) ctx.FASES.forEach(function(f) { f.ondas.forEach(function(o) { o.grupos.forEach(function(g) { if (/^b_/.test(g[0])) return; const q = Math.max(1, Math.round(g[1] * +arg("qtd"))); g[2] = +(g[2] * g[1] / q).toFixed(2); g[1] = q; }); }); });
// --mundo campo.vidaNinho=5000,campo.cuspe.dano=10 : troca números do MUNDO só nesta rodada
if (arg("mundo", false)) String(arg("mundo")).split(",").forEach(function(par) { const kv = par.split("="), cam = kv[0].split("."); let o = ctx.MUNDO; for (let i = 0; i < cam.length - 1; i++) o = o[cam[i]]; o[cam[cam.length - 1]] = +kv[1]; });
// --s cresce=0.15,maisPontos=6 : troca números da SOBREV só nesta rodada
if (arg("s", false)) String(arg("s")).split(",").forEach(function(par) { const kv = par.split("="); ctx.SOBREV[kv[0]] = +kv[1]; });
// construções da base (dão bônus na campanha): sem --base vale a base com que todo mundo começa; --base nada = sem bônus; ou a lista dos 4 lugares
const LUGARES = arg("base", false) === "nada" ? [] : arg("base", false) ? String(arg("base")).split(",") : ctx.BASE_PADRAO.lugares, BONUS = ctx.bonusDaBase(LUGARES);
const ATACA = arg("defende", false) ? false : arg("ataca", true);   // regra nova: só se ganha derrubando os ninhos, então o robô normal ataca (--defende = só segura o muro, para medir quanto aguenta)
// DECK de cada fase (8 cartas + 3 suportes, como no jogo). --deck padrao | certo | errado
//   padrao: um deck "para tudo" com o que a pessoa costuma ter até ali (o de sempre do simulador, agora com 8 cartas);
//   certo:  só com as cartas GARANTIDAS até a fase (as iniciais + o prêmio certo das fases anteriores), priorizando as fortes contra as ameaças dela;
//   errado: com tudo que a pessoa pode ter até ali (as garantidas + as que só saem em caixa sorteada), fugindo das fortes contra as ameaças.
const DECK_PADRAO = [
  [["fuzileiros", "metralhadora", "atiradores", "arame", "torreta", "reforco"], ["artilharia", "suprimentos"]],
  [["fuzileiros", "metralhadora", "atiradores", "arame", "torreta", "reforco", "tanque"], ["artilharia", "suprimentos"]],
  [["fuzileiros", "metralhadora", "atiradores", "arame", "torreta", "reforco", "tanque", "bazuca"], ["artilharia", "suprimentos"]],
  [["fuzileiros", "metralhadora", "atiradores", "arame", "reforco", "tanque", "bazuca", "minas"], ["artilharia", "suprimentos", "missil"]],
  [["fuzileiros", "metralhadora", "atiradores", "arame", "reforco", "tanque", "bazuca", "granadeiros"], ["artilharia", "suprimentos", "missil"]],
  [["metralhadora", "atiradores", "arame", "reforco", "tanque", "bazuca", "granadeiros", "medicos"], ["artilharia", "helicoptero", "missil"]],
  [["metralhadora", "atiradores", "reforco", "tanque", "bazuca", "granadeiros", "lancachamas", "medicos"], ["artilharia", "helicoptero", "missil"]],
  [["metralhadora", "atiradores", "reforco", "tanque", "bazuca", "granadeiros", "lancachamas", "jipe"], ["bombardeio", "helicoptero", "missil"]],
  [["metralhadora", "atiradores", "reforco", "tanque", "bazuca", "granadeiros", "lancachamas", "misseis"], ["bombardeio", "helicoptero", "missil"]],
  [["metralhadora", "atiradores", "reforco", "tanque", "bazuca", "granadeiros", "misseis", "blindado"], ["bombardeio", "helicoptero", "missil"]]
];
const DECK_MAX = 8, SUP_MAX = 3;
// o que a pessoa tem com certeza ao chegar na fase n: as iniciais + o prêmio garantido de cada fase anterior
function garantidas(n) {
  const c = ctx.CARTAS_INICIAIS.slice(), sp = ctx.SUPORTES_INICIAIS.slice();
  for (let k = 1; k < n; k++) { const p = ctx.PREMIO_FASE[k]; if (!p) continue; if (/^s:/.test(p)) sp.push(p.slice(2)); else c.push(p); }
  return [c, sp];
}
function soSorteio() { const g = {}; Object.keys(ctx.PREMIO_FASE).forEach(function(k) { g[ctx.PREMIO_FASE[k]] = 1; }); return ctx.CARTAS.map(function(c) { return c.id; }).filter(function(id) { return ctx.CARTAS_INICIAIS.indexOf(id) < 0 && !g[id]; }); }
// pontos de uma carta contra as ameaças da fase (a 1ª ameaça vale 3, a 2ª 2, a 3ª 1)
function pontos(forte, am) { let p = 0; am.forEach(function(a, i) { if (forte.indexOf(a) >= 0) p += 3 - i; }); return p; }
function deckDaFase(n, modo) {
  if (modo !== "certo" && modo !== "errado") return DECK_PADRAO[Math.min(n, DECK_PADRAO.length) - 1];
  const am = ctx.ameacasDaFase(ctx.FASES[n - 1]), g = garantidas(n), sinal = modo === "certo" ? -1 : 1;
  const cartas = modo === "certo" ? g[0] : g[0].concat(soSorteio());
  const ordem = function(lista, dado) { return lista.slice().sort(function(a, b) { return sinal * (pontos(dado[a].forte, am) - pontos(dado[b].forte, am)) || VALOR.indexOf(a) - VALOR.indexOf(b); }); };
  return [ordem(cartas, ctx.CARTA).slice(0, DECK_MAX), ordem(g[1], ctx.SUPORTE).slice(0, SUP_MAX)];
}
const VALOR = ["tanque", "misseis", "metralhadora", "lancachamas", "bazuca", "granadeiros", "jipe", "atiradores", "blindado", "fuzileiros", "torreta", "medicos", "arame", "minas", "reforco"];
// REFORÇOS: o robô esperto pega o melhor da lista abaixo; o burro pega qualquer um. --semreforco = ninguém pega (para medir o peso deles)
const ORDEM_REF = ["dano", "cadencia", "tempestade", "tropa", "cadeia", "vida", "chuva", "critico", "renda", "desconto", "morteiro", "recarga", "raio", "apoio", "muro", "cura", "gelo", "espinhos"];
function pegaReforcos(Bt, burro) {
  if (arg("semreforco", false)) return;
  while (Bt.B.pendentes) { const o = Bt.opcoesReforco(false); if (!o || !o.length) return; Bt.escolherReforco(burro ? o[Math.floor(Math.random() * o.length)] : o.slice().sort(function(a, b) { return ORDEM_REF.indexOf(a) - ORDEM_REF.indexOf(b); })[0]); }
}
function jogar(nFase, burro, nivel, modo, sobrev) {
  const dk = deckDaFase(sobrev ? 10 : nFase, modo), niveis = {}; dk[0].forEach(function(c) { niveis[c] = nivel; });
  const Bt = ctx.Batalha; Bt.iniciar(nFase, dk[0], dk[1], niveis, false, BONUS, sobrev);
  const B = Bt.B, CARTA = ctx.CARTA;
  const SAI = +arg("sai", 3), SAI_Z = +arg("saiz", 8), VOLTA_Z = +arg("voltaz", 18);
  const temNaFrente = function(id) { return B.esquadroes.some(function(e) { return e.id === id; }); };
  function tentaCarta() {
    // arame e minas primeiro (baratos) se não tiver; depois o mais valioso que dá para pagar
    for (const id of ["arame", "minas"]) if (dk[0].includes(id) && !temNaFrente(id) && B.recursos >= Bt.custoCarta(id) && typeof Bt.jogarCarta(id) === "object") return true;
    const m = Bt.muroFrente();
    if (dk[0].includes("reforco") && m.vida < m.max * 0.45 && B.recursos >= 300 && B.estado === "batalha") { Bt.jogarCarta("reforco"); return true; }
    if (ATACA) {   // quem vai atacar monta exército de campo: 2 metralhadoras no muro, 1 médico, e o resto em tropa que anda (as pesadas primeiro)
      const tem = function(id) { return B.esquadroes.filter(function(e) { return e.id === id; }).length; };
      const lista = ["tanque", "misseis", "granadeiros", "bazuca", "metralhadora", "blindado", "jipe", "atiradores", "lancachamas", "fuzileiros", "medicos"].filter(function(id) { return dk[0].includes(id) && !(id === "metralhadora" && tem(id) >= 2) && !(id === "medicos" && tem(id) >= 1); });
      if (!burro) {   // o esperto olha o que está vindo: escolhe a carta FORTE contra a ameaça que mais pesa no campo (sem zumbi à vista, contra as ameaças
        // da fase), não repete demais a mesma e JUNTA minério para ela em vez de gastar na mais barata. Só no aperto compra o que der.
        const peso = {}; let tot = 0, nz = 0;
        B.zumbis.forEach(function(z) { if (z.vivo && !z.sub) { peso[z.d.ameaca] = (peso[z.d.ameaca] || 0) + z.vida; tot += z.vida; nz++; } });
        if (!tot) ctx.ameacasDaFase(B.fase).forEach(function(a, i) { peso[a] = 3 - i; tot += 3 - i; });
        const nota = function(id) { let n = 0; CARTA[id].forte.forEach(function(a) { n += (peso[a] || 0) / tot; }); return n - 0.12 * tem(id); };
        lista.sort(function(a, b) { return nota(b) - nota(a) || VALOR.indexOf(a) - VALOR.indexOf(b); });
        if (!lista.length) return false;
        const melhor = nota(lista[0]), boas = lista.filter(function(id) { return nota(id) >= melhor - 0.1; }).sort(function(a, b) { return VALOR.indexOf(a) - VALOR.indexOf(b); });
        for (const id of boas) if (B.recursos >= Bt.custoCarta(id) && typeof Bt.jogarCarta(id) === "object") return true;
        const m2 = Bt.muroFrente(), aperto = nz >= VOLTA_Z || m2.vida < m2.max * 0.5 || B.esquadroes.filter(Bt.movel).length < 2;
        if (!aperto) return false;   // espera juntar para a carta certa
      } else lista.sort(function() { return Math.random() - 0.5; });   // o burro joga qualquer uma
      for (const id of lista) if (B.recursos >= Bt.custoCarta(id) && typeof Bt.jogarCarta(id) === "object") return true;
      return false;
    }
    for (const id of VALOR) { if (!dk[0].includes(id) || id === "arame" || id === "minas") continue; if (B.recursos >= Bt.custoCarta(id) && typeof Bt.jogarCarta(id) === "object") return true; }
    return false;
  }
  // a campanha abre direto em batalha, com a guarnição de graça; o robô ainda monta o que dá antes do primeiro zumbi chegar
  Bt.guarnecer();
  if (!burro && Bt.custoFabrica() !== null && B.recursos >= Bt.custoFabrica() + 600) Bt.construirFabrica();
  let g = 0; while (tentaCarta() && g++ < 20) {}
  Bt.comecar();
  let t = 0, prox = 0, tm = 0, tg = 0, idas = 0, baixas = 0, tAtq = 0, fabCaiu = 0;
  const SEM_TUNEL = !!arg("semtunel", false);   // --semtunel: joga como antes da defesa das fábricas (nem carga, nem sentinela)
  const dt = 1 / 30;
  while (B.estado === "batalha" && t < (sobrev ? 3600 : 900)) {
    Bt.passo(dt); if (B.pendentes) pegaReforcos(Bt, burro); for (let i = 0; i < B.eventos.length; i++) { if (B.eventos[i].t === "baixa") baixas++; else if (B.eventos[i].t === "fabricaCaiu") fabCaiu++; } B.eventos.length = 0; t += dt; prox -= dt; tm -= dt; if (B.postura === "atacar") tAtq += dt;
    if (arg("rastro", false) && Math.floor(t / 10) !== Math.floor((t - dt) / 10)) console.log("  t" + Math.round(t) + " " + B.postura.slice(0, 3) + " rec " + Math.round(B.recursos) + " | " + B.esquadroes.filter(Bt.movel).map(function(e) { return e.id.slice(0, 4) + "@" + Math.round(e.x) + "(" + e.membros.filter(function(m) { return m.vivo; }).length + ")"; }).join(" ") + " | z " + B.zumbis.filter(function(z) { return z.vivo; }).length + " frente " + Math.round(Math.min.apply(null, B.zumbis.filter(function(z) { return z.vivo && !z.sub; }).map(function(z) { return z.x; }).concat([9999]))) + " | ninhos " + B.ninhos.map(function(n) { return Math.round(n.x) + ":" + Math.round(n.vida / n.max * 100); }).join(" ") + " muro " + Math.round(Bt.muroFrente().x));
    if (tm <= 0 && B.zumbis.length) { Bt.atirarMorteiro(); tm = burro ? 4 : 1.6; }
    tg -= dt; if (tg <= 0 && !SEM_TUNEL && B.zumbis.some(function(z) { return z.vivo && z.sub; })) { Bt.detonar(); tg = burro ? 7 : 2.8; }   // carga do túnel: o esperto usa quase sempre que recarrega   // o esperto atira quase sempre; o burro, de vez em quando
    if (prox <= 0) {
      prox = burro ? 4 : 1;
      if (!burro && Bt.custoFabrica() !== null && B.fabricas.filter(function(f) { return f.viva; }).length < 3 && B.tBatalha < 70 && B.recursos >= Bt.custoFabrica() + 200) Bt.construirFabrica();
      else tentaCarta();
      if (!burro && !SEM_TUNEL && Bt.custoGuarda() !== null && B.recursos >= Bt.custoGuarda() + 150 && B.zumbis.some(function(z) { return z.vivo && z.sub; })) Bt.comprarGuarda();   // sentinela quando aparece cavador
      if (!burro) B.suportes.forEach(function(s, i) { if (Bt.suportePronto(s)) Bt.usarSuporte(i); });
      if (ATACA && !sobrev) {   // RTS: "sempre" = manda atacar desde o começo; sem valor = ataca com 3+ esquadrões de pé e recua com 1
        const mv = B.esquadroes.filter(Bt.movel).length, nz = B.zumbis.filter(function(z) { return z.vivo && !z.sub; }).length;
        if (ATACA === "sempre") { if (B.postura !== "atacar" && mv >= 1) Bt.mudarPostura("atacar"); }
        else if (burro) { if (B.postura !== "atacar") { if (mv >= 2 && nz <= 3) { Bt.mudarPostura("atacar"); idas++; } } else if (mv <= 1) Bt.mudarPostura("defender"); }   // o burro sai com pouca tropa e só volta quando quase acabou
        else if (B.postura !== "atacar") { if (mv >= SAI && (B.limpo || nz <= SAI_Z)) { Bt.mudarPostura("atacar"); idas++; } }   // sai quando o campo limpa (ou está quase vazio)
        else if (mv <= 1 || nz >= VOLTA_Z) Bt.mudarPostura("defender");                                   // e volta se a tropa acabou ou a horda engrossou
      }
      if (!burro && !arg("semfuria", false)) { Bt.coletarProntas(); if (Bt.furiaPronta() && B.zumbis.length >= 6) Bt.usarFuria(); }   // o esperto recolhe as barras e solta o Fogo total
    }
  }
  if (FONTES) { const f = B.fontes || {}, tot = (f.morteiro || 0) + (f.forte || 0) + (f.fraco || 0) + (f.resto || 0) || 1; console.log("   dano nos zumbis: morteiro " + Math.round((f.morteiro || 0) / tot * 100) + "% · carta forte " + Math.round((f.forte || 0) / tot * 100) + "% · carta fraca " + Math.round((f.fraco || 0) / tot * 100) + "% · resto " + Math.round((f.resto || 0) / tot * 100) + "% · total " + Math.round(tot) + " · no ninho " + Math.round(f.ninho || 0) + " · tiros do morteiro " + B.morteiro.tiros); }
  return { venceu: B.estado === "vitoria", t: t, muros: B.camada + (B.estado === "derrota" ? 1 : 0), sobra: B.recursos, total: B.total, mortos: B.mortos, furias: B.furia.usos, coletas: B.coletas || 0, ninhos: B.ninhosMortos, nNinhos: B.ninhos.length, idas: idas, baixas: baixas, fabCaiu: fabCaiu, guardas: B.guardas.length, vidaN: B.ninhos.map(function(n) { return Math.round(n.vida / n.max * 100); }).join("/"), tAtq: tAtq, postos: B.postos.filter(function(p) { return p.dono; }).length, extra: B.extra, ref: B.nReforcos, ondaS: B.sobrev ? B.sobrev.vencidas : 0 };
}
// ---------- modo Humanos x Zumbis: robô humano contra robô da horda ----------
//   node ferramentas/sim/fases.js --versus [--n 40] [--h 2] [--z 2]   (h, z = nível do robô de cada lado: 0, 1, 2)
function versus(nh, nz, so) {   // so = id de uma carta: a horda só manda essa (para medir a força de cada uma)
  const V = ctx.VERSUS, Bt = ctx.Batalha, IA = ctx.IA, niveis = {}; V.deck.forEach(function(c) { niveis[c] = V.nivel; });
  Bt.iniciar(0, V.deck, V.suportes, niveis, true);
  const B = Bt.B, h = IA.novo(nh), z = IA.novo(nz), dt = 1 / 30;
  IA.prepararHumano(h); Bt.comecar();
  let t = 0;
  while (B.estado === "batalha" && t < 900) { Bt.passo(dt); B.eventos.length = 0; t += dt; IA.humano(h, dt); if (so) Bt.jogarHorda(so); else if (nz >= 0) IA.horda(z, dt); }
  return { humanos: B.estado === "vitoria", t: t, muros: B.camada + (B.estado === "derrota" ? 1 : 0), enviados: B.versus.enviados, jogadas: B.versus.jogadas, sobraPraga: B.versus.praga, sobra: B.recursos };
}
if (arg("versus", false)) {
  ["renda", "rendaCresce", "forca", "forcaCresce", "tempo", "pragaInicial", "bonusMuro", "bonusCamada", "premio"].forEach(function(k) { if (arg("v" + k, false) !== false) ctx.VERSUS[k] = +arg("v" + k); });   // experiências: --vrenda 20 --vforca 2
  // --v tempoMuro=30,auto.teto=500 : troca qualquer número do VERSUS só nesta rodada
  if (arg("v", false)) String(arg("v")).split(",").forEach(function(par) { const kv = par.split("="), cam = kv[0].split("."); let o = ctx.VERSUS; for (let i = 0; i < cam.length - 1; i++) o = o[cam[i]]; o[cam[cam.length - 1]] = +kv[1]; });
  if (arg("cartas", false)) {   // --cartas: cada carta sozinha contra o robô humano normal (e "nada": ninguém manda zumbi)
    const N = +arg("n", 12);
    ["nada"].concat(ctx.HORDA.map(function(c) { return c.id; })).forEach(function(id) {
      let v = 0, m = 0, env = 0, t = 0;
      for (let i = 0; i < N; i++) { const r = id === "nada" ? versus(+arg("h", 1), -1) : versus(+arg("h", 1), 1, id); if (r.humanos) v++; m += r.muros; env += r.enviados; t += r.t; }
      console.log(id.padEnd(14) + " humanos vencem " + String(Math.round(v / N * 100)).padStart(3) + "% · muros caídos " + (m / N).toFixed(1) + " · enviados " + Math.round(env / N) + " · " + Math.round(t / N) + "s");
    });
    process.exit(0);
  }
  const N = +arg("n", 30), pares = arg("h", false) !== false || arg("z", false) !== false ? [[+arg("h", 2), +arg("z", 2)]] : [[2, 2], [1, 1], [0, 0], [1, 2], [2, 1], [0, 1], [1, 0]];
  pares.forEach(function(p) {
    let v = 0, t = 0, m = 0, env = 0, pr = 0, sb = 0;
    for (let i = 0; i < N; i++) { const r = versus(p[0], p[1]); if (r.humanos) v++; t += r.t; m += r.muros; env += r.enviados; pr += r.sobraPraga; sb += r.sobra; }
    console.log("humano nv" + p[0] + " x horda nv" + p[1] + ": humanos vencem " + Math.round(v / N * 100) + "% · " + Math.floor(t / N / 60) + "m" + String(Math.round(t / N % 60)).padStart(2, "0") + "s · muros caídos " + (m / N).toFixed(1) + " · zumbis enviados " + Math.round(env / N) + " · sobra praga " + Math.round(pr / N) + " · sobra minério " + Math.round(sb / N));
  });
  process.exit(0);
}
const fases = String(arg("fases", "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20")).split(",").map(Number), N = +arg("n", 8), nivel = +arg("nivel", 1), burro = !!arg("burro", false), MODO = arg("deck", "padrao");
if (arg("decks", false)) { fases.forEach(function(nf) { ["certo", "errado"].forEach(function(m) { const d = deckDaFase(nf, m); console.log("fase " + nf + " " + m.padEnd(6) + " [" + ctx.ameacasDaFase(ctx.FASES[nf - 1]).join(", ") + "] " + d[0].join(", ") + " | " + d[1].join(", ")); }); }); process.exit(0); }
// nível médio das cartas: 1 até a fase 4, depois 2 (cópias das caixas)
function rodar(nf, bu, modo) {
  const r = { v: 0, t: 0, tmax: 0, muros: 0, sobra: 0, tot: 0, fu: 0, co: 0, ni: 0, nn: 0, ba: 0, rf: 0, fc: 0, gu: 0, fora: 0 };
  for (let i = 0; i < N; i++) { const x = jogar(nf, bu, nf <= 4 ? nivel : nf <= 10 ? nivel + 1 : nivel + 2, modo); if (x.venceu) r.v++; r.t += x.t; r.tmax = Math.max(r.tmax, x.t); if (x.t >= 899) r.fora++; r.muros += x.muros; r.sobra += x.sobra; r.tot = x.total; r.fu += x.furias; r.co += x.coletas; r.ni += x.ninhos; r.nn = x.nNinhos; r.ba += x.baixas; r.rf += x.ref; r.fc += x.fabCaiu; r.gu += x.guardas; if (arg("detalhe", false)) console.log("   idas " + x.idas + " · atacando " + Math.round(x.tAtq) + "s de " + Math.round(x.t) + "s · vida dos ninhos % " + x.vidaN + " · baixas " + x.baixas + " · muros " + x.muros + " · ondas sem fim " + x.extra + " · zumbis " + x.total + (x.venceu ? "" : " · PERDEU")); }
  return r;
}
if (arg("sobrev", false)) {   // --sobrev: até que onda cada robô chega na Sobrevivência (deck padrão da fase 10)
  [[false, 1], [false, 3], [true, 1], [true, 3]].forEach(function(p) { const l = []; let t = 0, rf = 0; for (let i = 0; i < N; i++) { const x = jogar(0, p[0], p[1], "padrao", { clima: "ocaso" }); l.push(x.ondaS); t += x.t; rf += x.ref; } l.sort(function(a, b) { return a - b; });
    console.log((p[0] ? "burro  " : "esperto") + " cartas nv" + p[1] + ": ondas vencidas " + l.join(" ") + " · tempo médio " + Math.round(t / N) + "s · reforços " + (rf / N).toFixed(1)); });
  process.exit(0);
}
const mmss = function(t) { return Math.floor(t / 60) + "m" + String(Math.round(t % 60)).padStart(2, "0"); };
if (arg("tabela", false)) {   // --tabela: as 3 medidas da estratégia lado a lado (esperto com deck certo, esperto com deck errado, burro com deck padrão)
  console.log("fase  ameaças                        | certo           | errado          | burro (padrão)");
  fases.forEach(function(nf) {
    const cel = function(r) { return (String(Math.round(r.v / N * 100)).padStart(3) + "% " + mmss(r.t / N) + " máx " + mmss(r.tmax) + (r.fora ? " !" + r.fora : "")).padEnd(16); };
    console.log(String(nf).padStart(3) + "   " + ctx.ameacasDaFase(ctx.FASES[nf - 1]).join(", ").padEnd(30) + " | " + cel(rodar(nf, false, "certo")) + "| " + cel(rodar(nf, false, "errado")) + "| " + cel(rodar(nf, true, "padrao")));
  });
  process.exit(0);
}
fases.forEach(function(nf) {
  const r = rodar(nf, burro, MODO);
  console.log("fase " + nf + ": vence " + Math.round(r.v / N * 100) + "% · " + mmss(r.t / N) + "s (máx " + mmss(r.tmax) + (r.fora ? ", " + r.fora + " sem fim" : "") + ") · muros caídos " + (r.muros / N).toFixed(1) + " · sobra " + Math.round(r.sobra / N) + " · zumbis " + r.tot + " · fogo total " + (r.fu / N).toFixed(1) + " · coletas " + Math.round(r.co / N) + " · ninhos " + (r.ni / N).toFixed(1) + "/" + r.nn + " · baixas " + Math.round(r.ba / N) + " · reforços " + (r.rf / N).toFixed(1) + " · fábricas perdidas " + (r.fc / N).toFixed(1) + " · sentinelas " + (r.gu / N).toFixed(1));
});
if (arg("debug", false)) { const B = ctx.Batalha.B; console.log("restam", B.zumbis.map(function(z) { return z.id + "@" + Math.round(z.x) + (z.sub ? "s" : "") + " hp" + Math.round(z.vida) + (z.batendo ? " batendo" : ""); }).join(", "), "| fila", B.fila.length, "| fabricas", B.fabricas.map(function(f) { return f.viva ? Math.round(f.vida) : "-"; }).join(","), "| esq", B.esquadroes.map(function(e) { return e.id + "@" + Math.round(e.x); }).join(" ")); }
