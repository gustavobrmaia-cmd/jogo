"use strict";

// =========================
// MOTOR DA CORRIDA: só regras, sem desenho nem som (roda também no Node, no simulador).
//   const c = Corrida.nova({ habilidades: { lento: 1 }, avisar: function(evento, dado) {} });
//   Corrida.passo(c, dt, segurando)   Corrida.trocarLugar(c)   Corrida.usar(c, "lento")   Corrida.reviver(c)
// Regras do dono: o carro anda sozinho no meio da rua; segurar solta 2 lasers (um de cada lado, da janela da frente ou de trás);
// parede e cruzamento vazio dão pontos enquanto o laser acerta; pessoa, árvore, objeto e veículo tiram; no máximo 5 s sem atirar
// (aí ele estoura sozinho); 500 pontos perdidos no total = fim.
// Também: a cada bairro sobe o NÍVEL (perdas maiores); ET entre as pessoas (acertar dá ponto); POLÍCIA que cola do lado e tapa o laser da
// frente ou o de trás (é trocar!); FEBRE quando o combo fica no máximo (uns segundos em que tudo que o laser acerta dá ponto).
// BIFURCAÇÃO: de tempos em tempos um cruzamento grande; Corrida.escolher(c, -1 ou 1) e o carro vira no meio dele (a rua nova é criada na hora, com o
// bairro e o prêmio escolhidos); sem escolha segue reto. EVENTOS sorteados entre uma e outra: ladrão, patinhos, disco voador, tempestade, turbo, mudança.
// Avisos (avisar): fork, escolheu, vaiVirar, virou, evento, fimEvento, pegou, salvos, abduz, larga, raio, presente, tiro, solta, cruz, acerto, triz, combo, estouro, alvo, et, bairro, onda, policia, febre, festa, habilidade, imune, lugar, acabou
// =========================
const Corrida = (function() {
  const D = typeof module !== "undefined" ? require("./dados.js") : { REGRAS: REGRAS, COISAS: COISAS, BAIRROS: BAIRROS, ROTAS: ROTAS, EVENTOS: EVENTOS, HAB: HAB };
  const R = D.REGRAS, C = D.COISAS, LADOS = [-1, 1];
  const VISTA = 760;   // até onde a rua já está pronta à frente do carro

  function nova(op) {
    op = op || {};
    const c = { t: 0, td: 0, limpoDe: 0, s: 0, v: R.velMin, dif: 0, vivo: true, pontos: 0, perdidos: 0, combo: 1, comboT: 0, semTiro: 0, estouro: 0,
      atirando: false, raioT: 0, raioPts: 0, raioSujo: false, minimo: 0, lugar: op.lugar || "frente", bairro: 0, facil: !!op.facil,
      febre: 0, emFebre: 0, graca: 0, febres: 0, ets: 0, nivel: 1, proxPolicia: R.policiaDe,
      coisas: [], quadras: [], alvos: [], geradoAte: 0, nBloco: 0, proxTransito: 3,
      fork: null, forks: 0, viradas: 0, forkS: R.forkDe, curva: null, rota: "", rotaGer: "", bairroGer: 0, visita: { 0: 0.5 }, filaOnda: [], semOnda: 0, ultOnda: "",
      abertura: op.abertura || "", abriu: false, pend: [], evento: null, eventos: 0, proxEvento: R.eventoDe, saco: [], turbo: 0,
      hab: {}, ativa: {}, acertos: 0, trizes: 0, maiorCombo: 1, limpoT: 0, tipos: {}, saiu: { "-1": 9, "1": 9 }, raios: { "-1": null, "1": null },
      avisar: op.avisar || function() {}, sorte: op.sorte || Math.random, revivido: false };
    Object.keys(op.habilidades || {}).forEach(function(id) { c.hab[id] = { nivel: op.habilidades[id], recarga: 0 }; });
    c.quadras.push({ s0: -400, s1: 0, cruz: 0, bairro: 0 }); c.geradoAte = 0;
    gerar(c); if (c.abertura === "ladrao") c.alvo0 = por(c, "ladrao", 1, 62, { v: c.v, vq: c.v, vida: 0.9, perto1: true });   // já aparece ao lado do carro, antes do 1º toque
    return c;
  }
  function entre(c, a, b) { return a + (b - a) * c.sorte(); }
  function mistura(a, b, k) { return a + (b - a) * k; }
  function curva(t, tempo) { return 1 - Math.exp(-t / tempo); }
  // a que velocidade o relógio da dificuldade anda agora: quem vai bem esquenta mais rápido, quem está quase perdendo ganha um respiro
  function ritmo(c) {
    const bom = mistura(R.ritmoErro, R.ritmoBom, Math.min(1, (c.t - c.limpoDe) / R.ritmoSubir)), k = Math.max(0, Math.min(1, (c.perdidos / R.limitePerdidos - 0.5) / 0.35));
    return mistura(bom, R.ritmoFim, k) * (c.facil ? R.ritmoNovo : 1);
  }
  function velEm(t) { return mistura(R.velMin, R.velMax, curva(t, R.velTempo)) + Math.max(0, t - 150) * 0.2; }   // nunca para de acelerar

  // ---------- a rua que vem pela frente ----------
  function por(c, tipo, lado, s, extra) {
    const m = C[tipo], o = { tipo: tipo, lado: lado, s: s, c: m.c, l: m.l, d: m.d, v: 0, hit: 0, cara: Math.floor(c.sorte() * 1000), fase: c.sorte() * 6 };
    if (extra) Object.assign(o, extra);
    c.coisas.push(o); return o;
  }
  function sortear(c, pesos) {
    let soma = 0; for (const k in pesos) soma += pesos[k];
    let x = c.sorte() * soma; for (const k in pesos) { x -= pesos[k]; if (x <= 0) return k; } return Object.keys(pesos)[0];
  }
  // um grupo de coisas de um lado, de s0 a s1
  function grupo(c, lado, s0, s1, pesos, folga) {
    let s = s0 + entre(c, 0, 8), carro = -999;
    while (s < s1) {
      const tipo = sortear(c, pesos), m = C[tipo];
      if (m.auto && s - carro < 4) { s += 6; continue; }
      const o = por(c, tipo, lado, s + m.c / 2);
      if (m.gente && c.sorte() < 0.55) o.v = (c.sorte() < 0.5 ? -1 : 1) * entre(c, 8, 17);
      if (m.auto) carro = s + m.c;
      s += m.c + entre(c, 3, folga);
    }
  }
  function gerarQuadra(c) {
    const s0 = c.geradoAte, bairro = c.bairroGer, B = D.BAIRROS[bairro], n = c.nBloco++, rota = c.rotaGer, ehFork = !c.fork && n >= 2 && s0 >= c.forkS;
    // dificuldade e velocidade previstas para quando o carro chegar lá
    const tCh = c.t + Math.max(0, s0 - c.s) / c.v, tD = c.td + (tCh - c.t) * ritmo(c), dif = curva(tD, R.difTempo), v = velEm(tD);
    const aperto = Math.max(0, Math.min(3, (tD - R.apertoDe) / R.apertoTempo));   // depois de um tempo os trechos limpos encolhem: aí vem o dilema de verdade
    // ondas: de vez em quando uma quadra lotada ("rush") e, logo depois, uma quadra livre (hora de segurar e subir o combo)
    let onda = ehFork ? "" : sortearOnda(c, n);
    let comp = Math.round(entre(c, 300, 470) + (v - R.velMin) * 1.2), s = s0;
    if (onda === "livre") comp = Math.round(v * 3.4);
    if (ehFork) comp = Math.round(v * 4.3);
    const fim = s0 + comp, cruzTam = ehFork ? R.cruzG : R.cruz;
    if (n === 0 && c.abertura) {   // começa na ação: nada para errar nos primeiros segundos, e muita coisa para acertar
      comp = Math.round(v * (c.abertura === "ladrao" ? 7.6 : 6.4)); s = s0 + comp;
      if (c.abertura === "febre") LADOS.forEach(function(l) { grupo(c, l, 60, v * R.abreFebre - 30, { carro: 5, pessoa: 4, hidrante: 2, correio: 2, arvore: 2, lixeira: 2 }, 22); });
      for (let k = 0; k < 6; k++) c.alvos.push({ s: v * (c.abertura === "febre" ? 4.9 : 2.2) + k * v * (c.abertura === "febre" ? 0.2 : 0.85), lado: k % 2 ? 1 : -1, c: 26, pego: false });
    } else if (n === 0) {   // começo: rua limpa e depois um obstáculo de cada lado, para aprender a segurar e a soltar
      s = 300; por(c, "arvore", -1, s); por(c, "arvore", 1, s + 6); por(c, "pessoa", -1, s + 22); s += 120;
    }
    if (onda === "obras") {   // barreiras dos dois lados num ritmo certo: solta... segura... solta...
      s += v * 0.7; const cheio = v * mistura(0.32, 0.46, dif), vazio = v * mistura(0.85, 0.58, dif);
      while (s + cheio < fim - 30) { LADOS.forEach(function(l) { for (let x = s; x < s + cheio - 8; x += 27) por(c, x + 27 < s + cheio - 8 || c.sorte() < 0.6 ? "barreira" : "cone", l, x + 13); }); s += cheio + vazio; }
    } else if (onda !== "livre") {
      const cheio = (onda === "rush" ? 1.7 : onda === "multidao" ? 1.35 : 1) * (ehFork ? 0.55 : rota === "calma" ? 0.55 : rota === "dobro" ? 1.3 : 1);   // antes de escolher o caminho a rua é mais tranquila
      const pesos = onda === "multidao" ? { pessoa: 6, barraca: 1, cone: 1 } : B.coisas;
      while (s < (ehFork ? fim - v : fim)) {
        s += v * mistura(1.5, 0.64, dif) * entre(c, 0.8, 1.3) / Math.sqrt(cheio) / (1 + aperto * 0.45);                  // trecho limpo
        const g = v * mistura(0.4, 1.15, dif) * entre(c, 0.6, 1.4) * cheio * (1 + aperto * 0.9), e = Math.min(fim - 12, s + g);   // trecho com coisas
        if (s >= fim - 20) break;
        const dois = c.sorte() < mistura(0.4, 0.82, dif), lado = c.sorte() < 0.5 ? -1 : 1, folga = mistura(26, 12, dif);
        grupo(c, lado, s, e, pesos, folga); if (dois) grupo(c, -lado, s, e, pesos, folga);
        s = e;
      }
    }
    // ET: no meio da rua cheia, às vezes colado em quem não pode ser acertado
    for (let k = rota === "ets" ? 4 : n >= 2 && c.sorte() < (onda === "multidao" ? 1 : 0.5) ? 1 : 0; k > 0; k--) { const l = c.sorte() < 0.5 ? -1 : 1, se = entre(c, s0 + 60, fim - 50); if (!c.coisas.some(function(o) { return o.lado === l && Math.abs(o.s - se) < (o.c + C.et.c) / 2 + 2; })) por(c, "et", l, se, { v: (c.sorte() < 0.5 ? -1 : 1) * entre(c, 6, 14) }); }
    // painéis dourados na parede
    const qAlvos = rota === "ouro" ? 5 : onda === "livre" ? 3 : c.sorte() < 0.55 ? 1 : 0;
    for (let k = 0; k < qAlvos; k++) c.alvos.push({ s: entre(c, s0 + 40, fim - 40), lado: c.sorte() < 0.5 ? -1 : 1, c: 26, pego: false });
    // o cruzamento: vazio dá muito ponto; com carro esperando, tira
    if (n === 0) c.alvos.sort(function(a, b) { return a.s - b.s; });
    const cruz = { s0: s0, s1: fim, cruz: cruzTam, bairro: bairro, onda: onda, n: n, semente: Math.floor(c.sorte() * 1e6), aviso: false };
    if (n > 0 && onda !== "livre" && !ehFork) LADOS.forEach(function(l) {
      if (c.sorte() < mistura(0.15, 0.5, dif)) por(c, "carroCruz", l, fim + R.cruz * (l < 0 ? 0.3 : 0.7), { espera: true });
    });
    c.quadras.push(cruz); c.geradoAte = fim + cruzTam;
    if (ehFork) {   // reto = outro bairro, sem prêmio; os dois lados = outros bairros, cada um com um prêmio
      const nB = D.BAIRROS.length, novo = function(a, b) { return (c.visita[a] || 0) - (c.visita[b] || 0); }, l = embaralhar(c, D.BAIRROS.map(function(b, i) { return i; }).filter(function(i) { return i !== bairro; })).sort(novo), reto = l[2], outros = embaralhar(c, l.slice(0, 2));   // os 2 bairros vistos há mais tempo ficam nos lados
      const pr = embaralhar(c, D.ROTAS.filter(function(r) { return r === "cura" ? c.perdidos >= 70 && (c.perdidos < R.curaSempre || c.nivel > R.curaNivel) : r === "calma" ? c.forks > 0 && rota !== "calma" : true; }));
      if (c.perdidos >= R.curaSempre && c.nivel <= R.curaNivel) { pr.unshift("cura"); if (c.sorte() < 0.5) { const x = pr[0]; pr[0] = pr[1]; pr[1] = x; } }   // quem está quase perdendo sempre tem o perdão num dos lados
      cruz.fork = { op: [{ bairro: outros[0], bonus: pr[0] }, { bairro: outros[1], bonus: pr[1] }], escolha: 0, visto: false };
      c.fork = cruz; c.bairroGer = reto; c.rotaGer = ""; c.forkS = c.geradoAte + v * R.forkSeg;
    }
  }
  function embaralhar(c, l) { for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(c.sorte() * (i + 1)), x = l[i]; l[i] = l[k]; l[k] = x; } return l; }
  // ondas sorteadas: nunca duas seguidas nem a mesma de novo; depois do rush sempre vem uma quadra livre (hora de segurar e subir o combo)
  function sortearOnda(c, n) {
    if (c.filaOnda.length) return c.filaOnda.shift(); if (n < 3) return "";
    if (++c.semOnda < 2 || c.sorte() < 0.35) return "";
    const l = ["rush", "obras", "multidao"].concat(n > 9 ? ["apagao"] : []).filter(function(o) { return o !== c.ultOnda; }), o = l[Math.floor(c.sorte() * l.length)];
    c.semOnda = 0; c.ultOnda = o; if (o === "rush") c.filaOnda.push("livre"); return o;
  }
  function gerar(c) { while (c.geradoAte < c.s + VISTA + 300) gerarQuadra(c); }

  // trânsito que anda: na direita vai no mesmo sentido (mais devagar), na esquerda vem de frente; motos às vezes ultrapassam por trás
  function transito(c, dt) {
    c.proxTransito -= dt; if (c.proxTransito > 0 || c.t < 11 || c.curva || c.turbo > 0 || (c.evento && c.evento.tipo === "patos")) return;
    const rush = quadraEm(c, c.s + 300).onda, q = rush === "rush" ? 0.55 : rush === "livre" ? 2.5 : 1;
    c.proxTransito = mistura(5.6, 2.3, c.dif) * entre(c, 0.7, 1.35) * q;
    if (rush === "livre" || c.ativa.buzina) return;
    const lado = c.sorte() < 0.5 ? -1 : 1, x = c.sorte(); if (c.coisas.some(function(o) { return DONO[o.tipo] && !o.hit && o.lado === lado; })) return;
    let tipo = x < 0.62 ? "carroVai" : x < 0.9 ? "motoVai" : "onibus", v = lado > 0 ? c.v * entre(c, 0.45, 0.62) : -entre(c, 40, 70), s = c.s + VISTA - 60;
    if (tipo === "motoVai" && lado > 0 && c.sorte() < 0.5) { s = c.s - 330; v = c.v * 1.32; }   // moto que ultrapassa
    const meio = C[tipo].c / 2 + 30;
    if (c.coisas.some(function(o) { return o.lado === lado && C[o.tipo].anda && Math.abs(o.s - s) < meio + o.c / 2; })) return;
    por(c, tipo, lado, s, { v: v, vq: v });
  }
  const DONO = { policia: true, ladrao: true, caminhao: true };   // enquanto estão na faixa, o trânsito comum não entra nela
  function faixaLivre(c, lado) { return !c.coisas.some(function(o) { return C[o.tipo].anda && o.lado === lado && !o.hit && !o.some && o.s > c.s - 340 && o.s < c.s + 520; }); }

  // ---------- bifurcação ----------
  function escolher(c, dir) { const q = c.fork; if (!q || !q.fork.visto || c.curva || !c.vivo) return false; q.fork.escolha = q.fork.escolha === dir ? 0 : dir; c.avisar("escolheu", q.fork.escolha); return true; }
  function bifurcar(c) {
    const q = c.fork; if (!q) return;
    if (!q.fork.visto && q.s1 - c.s < c.v * R.forkAviso) { q.fork.visto = true; c.avisar("fork", q.fork); }
    const dir = q.fork.escolha, meio = q.s1 + q.cruz / 2, r = R.curvaRaio; if (c.s < (dir ? meio - r : meio)) return;
    c.fork = null; c.forks++; c.nivel++;
    if (!dir) { c.rota = ""; c.bairro = c.bairroGer; c.avisar("seguiu"); }
    else {
      const op = q.fork.op[dir < 0 ? 0 : 1]; c.s = meio - r; c.viradas++; c.avisar("vaiVirar", dir);
      // some a rua antiga; atrás fica a rua que cruzava e na frente nasce a rua nova
      c.quadras = [{ s0: q.s1 - 640, s1: q.s1, cruz: q.cruz, bairro: q.bairro, onda: "", n: q.n, semente: Math.floor(c.sorte() * 1e6), aviso: true, fork: q.fork }];
      c.coisas = []; c.alvos = []; c.filaOnda = []; c.geradoAte = q.s1 + q.cruz; c.bairro = c.bairroGer = op.bairro; c.rota = c.rotaGer = op.bonus; c.forkS = c.geradoAte + c.v * R.forkSeg;
      if (op.bonus === "cura") c.perdidos = Math.max(0, c.perdidos - R.rotaCura);
      c.proxTransito = Math.max(c.proxTransito, 1.5); c.s = meio + r; gerar(c); const dur = limitar3(Math.PI / 2 * r / vel(c), 0.5, 0.8); c.curva = { dir: dir, t: dur, dur: dur }; c.saiu["-1"] = c.saiu["1"] = 9; c.avisar("virou", { dir: dir, op: op });
    }
    c.visita[c.bairro] = c.forks; c.avisar("bairro", c.bairro);
  }

  // ---------- eventos sorteados (um de cada vez, longe da bifurcação) ----------
  // a abertura: a partida começa no meio da ação
  function abrir(c) {
    c.abriu = true; if (c.abertura === "febre") { c.emFebre = R.abreFebre; c.combo = c.maiorCombo = R.comboMax; c.comboT = R.comboMax * R.comboSeg; c.avisar("febre", true); return; }
    const e = c.evento = { tipo: c.abertura, t: 7, idade: 0, prox: 0.9, abre: true }; c.eventos++;
    if (e.tipo === "ladrao") e.coisa = c.alvo0; else e.t = c.turbo = R.turboDura;
    c.avisar("evento", e);
  }
  function eventos(c, dt) {
    if (c.abertura && !c.abriu) abrir(c);
    const e = c.evento;
    if (e) { e.t -= dt; e.idade += dt; EV[e.tipo].passo(c, e, dt); if (e.t <= 0) { c.evento = null; if (e.abre && e.tipo === "ladrao") { c.evento = { tipo: "turbo", t: R.turboDura, idade: 0, prox: 0.9 }; c.turbo = R.turboDura; c.eventos++; c.avisar("evento", c.evento); return; }   // pegou (ou fugiu): emenda no turbo
      c.proxEvento = mistura(R.eventoCada[0], R.eventoCada[1], c.dif) * entre(c, 0.7, 1.3); c.avisar("fimEvento", e.tipo); } return; }
    c.proxEvento -= dt; if (c.proxEvento > 0) return; c.proxEvento = 0.6;
    const onda = quadraEm(c, c.s + 220).onda;
    if (c.curva || c.emFebre > 0 || c.ativa.buzina || onda === "obras" || onda === "livre" || (c.fork && c.fork.s1 - c.s < c.v * 7.5) || c.coisas.some(function(o) { return o.tipo === "policia" && !o.hit; })) return;
    if (!c.saco.length) c.saco = embaralhar(c, D.EVENTOS.slice());   // cada um aparece uma vez antes de repetir
    for (let i = 0; i < c.saco.length; i++) {
      const tipo = c.saco[i], n = { tipo: tipo, t: 7, idade: 0, prox: 0.9 }; if (EV[tipo].ini(c, n) === false) continue;
      c.saco.splice(i, 1); c.evento = n; c.eventos++; c.avisar("evento", n); return;
    }
  }
  function alvoDoEvento(c, a, b, tudo) {   // um obstáculo ainda inteiro à frente, entre a e b
    const l = c.coisas.filter(function(o) { return !o.hit && !o.some && !C[o.tipo].bom && o.tipo !== "carroCruz" && (tudo || !C[o.tipo].anda) && o.s > c.s + a && o.s < c.s + b; }); return l.length ? l[Math.floor(c.sorte() * l.length)] : null;
  }
  function livreEm(c, lado, s, raio) { return !c.coisas.some(function(o) { return o.lado === lado && !o.some && Math.abs(o.s - s) < (o.c / 2 + raio); }); }
  const EV = {
    // carro do ladrão: emparelha, vai e volta na linha do laser; segurar o laser nele até estourar
    ladrao: { ini: function(c, e) {
      const l = c.sorte() < 0.5 ? -1 : 1, lado = faixaLivre(c, l) ? l : faixaLivre(c, -l) ? -l : 0; if (!lado) return false;
      e.t = 7.6; e.coisa = por(c, "ladrao", lado, c.s - 300, { v: c.v * 1.5, vq: c.v, vida: R.ladraoVida });
    }, passo: function(c, e) { if (e.coisa.hit) e.t = Math.min(e.t, 0.5); } },
    // a pata e os patinhos esperam na calçada e atravessam na frente do carro
    patos: { ini: function(c, e) {
      const s = c.s + Math.max(480, c.v * 2.9), q = quadraEm(c, s); if (s > c.geradoAte - 80 || s < q.s0 + 60 || (q.cruz && s > q.s1 - 60) || q.onda === "obras") return false;
      const lado = c.sorte() < 0.5 ? -1 : 1; e.s = s; e.t = 14; e.bando = [];
      c.coisas = c.coisas.filter(function(o) { return C[o.tipo].anda || Math.abs(o.s - s) > o.c / 2 + 26; });
      for (let i = 0; i < 5; i++) e.bando.push(por(c, i ? "pato" : "pata", lado, s + (i ? ((i % 2) * 2 - 1) * 5 : 0), { espera: i * 0.2, para: -lado, x: lado * 76 }));
    }, passo: function(c, e, dt) {
      if (!e.andou && e.s - c.s < vel(c) * 2.7) { e.andou = true; c.avisar("quack"); }
      if (e.andou) e.bando.forEach(function(o) { if (o.hit) return; o.espera -= dt; if (o.espera > 0 || o.chegou) return; o.anda = true; o.x += o.para * 74 * dt; o.lado = o.x < 0 ? -1 : 1; o.d = Math.abs(o.x); if (o.lado === o.para && o.d >= 74) o.chegou = true; });
      if (c.s > e.s + 34) { if (!e.bando.some(function(o) { return o.hit; })) { const p = pts(c, R.ptsPatos); somar(c, p); encher(c, R.febreEt); c.avisar("salvos", { pts: p, coisa: e.bando[0] }); } e.t = 0; }
    } },
    // disco voador: leva embora o que está no caminho e deixa ETs
    ovni: { ini: function(c, e) { e.t = 7; e.larga = 1.2; }, passo: function(c, e, dt) {
      e.prox -= dt; e.larga -= dt;
      if (e.prox <= 0) { e.prox = 0.85; const o = alvoDoEvento(c, 90, 360); if (o) { o.some = c.t; o.sobe = true; e.alvo = o; c.avisar("abduz", { coisa: o }); } }
      if (e.larga <= 0) { e.larga = 0.5; const l = c.sorte() < 0.5 ? -1 : 1, s = c.s + entre(c, 250, 400); if (!noCruzamento(c, s) && livreEm(c, l, s, 14)) { e.larga = 1.5; e.alvo = por(c, "et", l, s, { v: entre(c, -10, 10) }); c.avisar("larga", { coisa: e.alvo }); } }
    } },
    // tempestade: raios destroem o que está à frente
    raio: { ini: function(c, e) { e.t = 7.5; }, passo: function(c, e, dt) {
      e.prox -= dt; if (e.prox > 0) return; e.prox = entre(c, 0.6, 1.15); const o = alvoDoEvento(c, 70, 390, true); if (o) { o.some = c.t; o.torrou = true; o.v = 0; } c.avisar("raio", { coisa: o, d: o ? o.lado * o.d : entre(c, -60, 60), s: o ? o.s : c.s + entre(c, 150, 380) });
    } },
    // turbo: tudo sai da frente, corre muito e vale o dobro
    turbo: { ini: function(c, e) { if (c.fork && c.fork.s1 - c.s < c.v * 9) return false; e.t = c.turbo = R.turboDura; }, passo: function(c) {
      c.coisas.forEach(function(o) { if (o.hit || o.some || C[o.tipo].bom || o.s < c.s - 40 || o.s > c.s + 640) return; o.some = c.t; o.foge = 0.9; });
    } },
    // caminhão de mudança: vai na frente deixando cair caixas (não acertar) e presentes (acertar)
    caminhao: { ini: function(c, e) { if (!faixaLivre(c, 1)) return false; e.t = 8.5; e.prox = 1.6; e.coisa = por(c, "caminhao", 1, c.s + 620, { v: c.v * 0.5, vq: c.v }); }, passo: function(c, e, dt) {
      const o = e.coisa; e.prox -= dt; if (e.prox > 0 || o.hit || o.some || o.s - c.s > 420) return; e.prox = entre(c, 0.5, 0.85); por(c, c.sorte() < 0.5 ? "presente" : "caixa", 1, o.s - 44, { d: 30 + entre(c, -5, 5), nasceu: c.t });
    } }
  };
  function guiarEvento(c, o, dt) {
    const v = vel(c), e = c.evento, meu = e && e.coisa === o && e.t > 1; let ofs = 270;
    if (o.perto1) ofs = R.laserFrente + 3 + Math.sin((c.t - o.fase) * 3) * 13; else if (o.tipo === "ladrao") ofs = 42 + Math.sin((c.t - o.fase) * 1.9) * 44;
    if (meu) o.v = v + limitar3((c.s + ofs - o.s) * (o.tipo === "ladrao" ? 3 : 1.4), -v * 0.7, 190); else o.v += (v * 2 - o.v) * Math.min(1, dt * 2.5);
  }
  function vezes(c) { return (c.rota === "dobro" ? 2 : 1) * (c.turbo > 0 ? 2 : 1); }
  function pts(c, base) { return base * c.combo * vezes(c); }

  // polícia: vem de trás, emparelha tapando um dos lasers por uns segundos e vai embora. Nos níveis altos ela troca de posição
  function policia(c, dt) {
    if (c.t < R.policiaDe || c.evento || c.curva || (c.fork && c.fork.s1 - c.s < c.v * 4)) return; c.proxPolicia -= dt; if (c.proxPolicia > 0) return;
    const q = quadraEm(c, c.s + 200).onda; if (q === "livre" || q === "obras" || c.emFebre > 0 || c.ativa.buzina) { c.proxPolicia = 1; return; }
    const lado = c.sorte() < 0.5 ? -1 : 1;
    if (c.coisas.some(function(o) { return C[o.tipo].anda && o.lado === lado && !o.hit && o.s > c.s - 340 && o.s < c.s + 420; })) { c.proxPolicia = 0.4; return; }   // só com a faixa livre
    c.proxPolicia = mistura(R.policiaCada[0], R.policiaCada[1], c.dif) * entre(c, 0.8, 1.25);
    por(c, "policia", lado, c.s - 320, { v: c.v * 1.5, vq: c.v, ofs: (c.lugar === "frente") === (c.sorte() < 0.8) ? 21 : -23, fica: mistura(2.6, 4.2, c.dif) * entre(c, 0.85, 1.15), troca: c.nivel >= 4 && c.sorte() < 0.6 });
    c.avisar("policia", { lado: lado });
  }
  function guiar(c, o, dt) {   // a polícia dirigindo
    const v = vel(c);
    if (o.fica > 0) {
      const f = c.s + o.ofs - o.s; o.v = v + limitar3(f * 3.2, -v * 0.6, 170);
      if (Math.abs(f) < 6) { o.perto = true; o.fica -= dt; if (o.troca && o.fica < 1.7) { o.troca = false; o.ofs = o.ofs > 0 ? -23 : 21; } }
    } else o.v += (v * 1.75 - o.v) * Math.min(1, dt * 2.5);
  }
  function limitar3(x, a, b) { return x < a ? a : x > b ? b : x; }
  function quadraEm(c, s) { for (let i = c.quadras.length - 1; i >= 0; i--) if (s >= c.quadras[i].s0) return c.quadras[i]; return c.quadras[0]; }
  function noCruzamento(c, s) { const q = quadraEm(c, s); return q.cruz && s >= q.s1 ? q : null; }

  // ---------- o que o laser acerta de um lado, numa posição s ----------
  function oQueAcerta(c, lado, s) {
    let perto = null, dist = 1e9;
    for (let i = 0; i < c.coisas.length; i++) {
      const o = c.coisas[i];
      if (o.lado !== lado || o.some || (o.hit && c.emFebre > 0) || Math.abs(o.s - s) > o.c / 2 + (C[o.tipo].bom ? 3 : -2)) continue;   // o que é bom é um pouco maior, o que é ruim um pouco menor
      const d = o.d - o.l / 2; if (d < dist && d > 8) { dist = d; perto = o; }
    }
    if (perto) return { que: C[perto.tipo].bom ? "bom" : "coisa", coisa: perto, d: dist };
    if (noCruzamento(c, s)) return { que: "cruz", d: 200 };
    return { que: "parede", d: R.parede };
  }
  function posLaser(c, lugar) { return c.s + (lugar === "frente" ? R.laserFrente : R.laserTras); }
  function somar(c, n) { c.pontos += n; c.raioPts += n; }
  function acertar(c, o) {
    o.hit = c.t || 0.001; const perde = Math.round(C[o.tipo].perde * multa(c) / 5) * 5;
    if (c.emFebre > 0) { const p = pts(c, R.ptsFebre); somar(c, p); if (C[o.tipo].gente) o.v = -46; c.avisar("festa", { coisa: o, pts: p }); return; }
    if (C[o.tipo].gente) o.v = -46;   // sai correndo para trás, torrado e bravo
    c.raioSujo = true; c.comboT = 0;
    if (c.combo > 1) { c.combo = 1; c.avisar("combo", 0); }
    c.febre *= 0.5;
    if (c.ativa.escudo || c.graca > 0) { c.avisar("imune", { coisa: o }); return; }
    c.acertos++; c.tipos[o.tipo] = (c.tipos[o.tipo] || 0) + 1;
    perder(c, perde); c.avisar("acerto", { coisa: o, perde: perde });
  }
  function multa(c) { return Math.min(R.nivelPerdaMax, 1 + (c.nivel - 1) * R.nivelPerda + Math.max(0, c.t - R.perdaDe) / R.perdaTempo); }
  function encher(c, n) {   // a barra da febre
    if (c.emFebre > 0) return; c.febre = Math.min(1, c.febre + n);
    if (c.febre >= 1) { c.febre = 0; c.emFebre = R.febreDura; c.febres++; c.combo = R.comboMax; c.comboT = R.comboMax * R.comboSeg; c.maiorCombo = R.comboMax; c.estouro = 0; c.avisar("febre", true); }
  }
  function perder(c, n) { c.limpoDe = c.t; c.perdidos = Math.min(R.limitePerdidos, c.perdidos + n); }
  // quanto tempo falta para alguma coisa ainda inteira entrar na linha do laser (dos dois lados)
  function tempoAteCoisa(c, s, cego) {
    let m = 9;
    for (let i = 0; i < c.coisas.length; i++) {
      const o = c.coisas[i], vr = vel(c) - o.v; if (o.hit || o.some || C[o.tipo].bom || (cego && naoViu(c, o, cego))) continue;
      const f = o.s - o.c / 2 + 2 - s, a = s - o.s - o.c / 2 + 2; if (vr > 5 && f > 0) m = Math.min(m, f / vr); else if (vr < -5 && a > 0) m = Math.min(m, a / -vr);   // vem pela frente ou, mais rápido, por trás
    }
    return m;
  }
  function naoViu(c, o, p) { if (o.cego === undefined) o.cego = c.sorte() < p; return o.cego; }   // o piloto do simulador se distrai
  function vel(c) { return c.v * (c.ativa.lento ? 0.5 : 1) * (c.turbo > 0 ? 1 + R.turboVel * Math.min(1, c.turbo * 2.5, (R.turboDura - c.turbo) * 4 + 0.1) : 1); }

  function passo(c, dt, segurando) {
    if (!c.vivo) return;
    c.t += dt; c.td += dt * ritmo(c); c.dif = curva(c.td, R.difTempo); c.v = Math.min(370, velEm(c.td));
    if (c.facil && c.t < 25) c.v *= mistura(0.86, 1, c.t / 25);
    if (c.graca > 0) c.graca -= dt;
    if (c.emFebre > 0) { c.semTiro = 0; c.emFebre -= dt; if (c.emFebre <= 0) { c.emFebre = 0; c.graca = R.febreGraca; c.combo = 4; c.comboT = 3 * R.comboSeg; c.avisar("febre", false); } }
    if (c.turbo > 0) c.turbo = Math.max(0, c.turbo - dt);
    const v = vel(c);
    if (c.curva) { c.semTiro = Math.max(0, c.semTiro - dt * 3); c.curva.t -= dt; if (c.curva.t <= 0) { c.curva = null; c.avisar("fimCurva"); } return; }   // na curva o mundo espera: só o carro anda (num arco, desenhado pela cena)
    c.s += v * dt;
    Object.keys(c.ativa).forEach(function(id) { c.ativa[id] -= dt; if (c.ativa[id] <= 0) { delete c.ativa[id]; c.avisar("habilidade", { id: id, fim: true }); } });
    for (const id in c.hab) if (c.hab[id].recarga > 0) c.hab[id].recarga = Math.max(0, c.hab[id].recarga - dt);
    // coisas que andam
    const freio = c.ativa.lento ? 0.5 : 1;
    for (let i = c.coisas.length - 1; i >= 0; i--) {
      const o = c.coisas[i], m = C[o.tipo];
      if (o.s < c.s - 420 || o.s > c.s + 1300 || (o.some && c.t - o.some > 1.5)) { c.coisas.splice(i, 1); continue; }
      if (o.hit && m.anda) o.v += (0 - o.v) * Math.min(1, dt * 3);       // veículo acertado encosta
      else if (o.tipo === "policia" && !o.some) guiar(c, o, dt);
      else if ((o.tipo === "ladrao" || o.tipo === "caminhao") && !o.some) guiarEvento(c, o, dt);
      else if (m.anda) {   // não atravessa quem vai na frente
        let alvo = o.vq;
        for (let k = 0; k < c.coisas.length; k++) { const p = c.coisas[k]; if (p !== o && p.lado === o.lado && C[p.tipo].anda) { const f = (p.s - o.s) * (o.v < 0 ? -1 : 1) - (p.c + o.c) / 2; if (f > -10 && f < 22) alvo = Math.abs(p.v) < Math.abs(alvo) ? p.v : alvo; } }
        o.v += (alvo - o.v) * Math.min(1, dt * 5);
      }
      if (o.v) o.s += o.v * dt * (DONO[o.tipo] ? 1 : freio);
      if ((m.gente || o.tipo === "et") && !o.hit && o.v && noCruzamento(c, o.s + Math.sign(o.v) * 14)) o.v = -o.v;   // pedestre dá meia-volta na esquina
      if (o.foge) o.d += dt * 40 * o.foge;
    }
    while (c.quadras.length > 2 && c.quadras[1].s0 < c.s - 420) c.quadras.shift();
    while (c.alvos.length && c.alvos[0].s < c.s - 420) c.alvos.shift();
    gerar(c); bifurcar(c); eventos(c, dt); transito(c, dt); policia(c, dt);
    const qf = quadraEm(c, c.s + 260); if (qf.onda && !qf.aviso) { qf.aviso = true; c.avisar("onda", qf.onda); }

    // ---- laser ----
    const era = c.atirando, sL = posLaser(c, c.lugar);
    if (c.minimo > 0) c.minimo -= dt;
    if (c.estouro > 0) c.estouro -= dt;
    const quer = segurando || c.minimo > 0 || c.estouro > 0;
    if (quer && !era) {
      c.atirando = true; c.minimo = R.tiroMinimo; c.raioT = 0; c.raioPts = 0; c.raioSujo = c.estouro > 0; c.avisar("tiro");
      if (!c.estouro && Math.min(c.saiu["-1"], c.saiu["1"]) < R.triz && !tapa(c, sL)) triz(c);
    } else if (!quer && era) {
      c.atirando = false;
      if (!c.raioSujo && c.raioT > 0.45 && tempoAteCoisa(c, sL) < R.triz) triz(c);
      c.avisar("solta", { pts: c.raioPts, t: c.raioT, limpo: !c.raioSujo });
    }
    // o laser encostou em algo que tira ponto: se soltar logo, está perdoado
    for (let i = c.pend.length - 1; i >= 0; i--) {
      const o = c.pend[i], solto = !segurando && !(c.estouro > 0) && c.raioT > 0.4; if (!solto && c.t - o.pend < R.perdao) continue;
      c.pend.splice(i, 1); o.pend = 0; if (solto) { c.avisar("perdoou", { coisa: o }); triz(c); } else if (!o.hit && !o.some) acertar(c, o);
    }
    LADOS.forEach(function(l) { const a = oQueAcerta(c, l, sL); if (a.que === "coisa" && !a.coisa.hit) c.saiu[l] = 0; else c.saiu[l] += dt; });
    if (c.atirando) {
      c.semTiro = 0; c.raioT += dt; c.minimo = Math.max(c.minimo, 0);
      const lugares = c.ativa.duplo ? ["frente", "tras"] : [c.lugar]; let limpo = true, ganhou = 0;
      lugares.forEach(function(lg) {
        const s = posLaser(c, lg);
        LADOS.forEach(function(l) {
          const a = oQueAcerta(c, l, s); if (lg === c.lugar) c.raios[l] = a; else c.raios[l + "b"] = a;
          if (a.que === "coisa") { if (!(c.emFebre > 0)) limpo = false; if (!a.coisa.hit && !a.coisa.pend) { if (c.emFebre > 0 || c.ativa.escudo || c.graca > 0) acertar(c, a.coisa); else { a.coisa.pend = c.t; c.pend.push(a.coisa); } } }
          else if (a.que === "bom" && a.coisa.vida > 0) {   // ladrão: precisa de laser em cima por um tempo
            const o = a.coisa; o.vida -= dt; o.quente = c.t; somar(c, pts(c, R.ptsLadrao) * dt);
            if (o.vida <= 0) { const p = pts(c, R.ptsLadraoFim); o.hit = o.some = c.t; somar(c, p); encher(c, 0.25); c.avisar("pegou", { coisa: o, pts: p }); }
          }
          else if (a.que === "bom" && a.coisa.tipo === "presente") { const o = a.coisa, p = pts(c, R.ptsPresente); o.hit = o.some = c.t; somar(c, p); encher(c, R.febreAlvo); c.avisar("presente", { coisa: o, pts: p }); }
          else if (a.que === "bom") { const o = a.coisa, p = pts(c, R.ptsEt); o.hit = o.some = c.t; o.foge = 0.4; c.ets++; somar(c, p); c.avisar("et", { coisa: o, pts: p }); encher(c, R.febreEt); }
          else if (!(c.estouro > 0)) {
            ganhou += pts(c, a.que === "cruz" ? R.ptsCruz : R.ptsParede) * dt;
            if (a.que === "cruz") { const qc = noCruzamento(c, s); if (!qc["b" + l]) { qc["b" + l] = true; c.avisar("cruz", { lado: l }); } }
            else for (let k = 0; k < c.alvos.length; k++) { const al = c.alvos[k]; if (!al.pego && al.lado === l && Math.abs(al.s - s) < al.c / 2) { al.pego = true; encher(c, R.febreAlvo); const pa = pts(c, R.ptsAlvo); somar(c, pa); c.avisar("alvo", { alvo: al, pts: pa }); } }
          }
        });
      });
      if (ganhou) somar(c, ganhou);
      if (limpo && !(c.estouro > 0)) {
        c.limpoT += dt; c.comboT += dt; if (c.combo >= R.comboMax) encher(c, dt / R.febreSeg); const n = Math.min(R.comboMax, 1 + Math.floor(c.comboT / R.comboSeg));
        if (n > c.combo) { c.combo = n; c.maiorCombo = Math.max(c.maiorCombo, n); c.avisar("combo", n); }
      }
    } else {
      c.raios["-1"] = c.raios["1"] = null; if (!c.curva) c.semTiro += dt;
      if (c.semTiro >= R.semTiroMax) { c.semTiro = 0; c.estouro = R.estouroTempo; const p = Math.round(R.estouroPerde * multa(c) / 5) * 5; if (!c.ativa.escudo) perder(c, p); c.comboT = 0; c.combo = 1; c.febre *= 0.5; c.avisar("estouro", p); }
    }
    if (c.perdidos >= R.limitePerdidos) { c.vivo = false; c.atirando = false; c.avisar("acabou"); }
  }
  function tapa(c, s, cego) { return LADOS.some(function(l) { const a = oQueAcerta(c, l, s); return a.que === "coisa" && !a.coisa.hit && !(cego && naoViu(c, a.coisa, cego)); }); }
  function triz(c) { if (c.t - (c.ultTriz || -9) < R.trizEspera) return; c.ultTriz = c.t; const p = pts(c, R.ptsTriz); c.trizes++; c.pontos += p; c.avisar("triz", p); }
  function trocarLugar(c, para) { const n = para || (c.lugar === "frente" ? "tras" : "frente"); if (n === c.lugar) return false; c.lugar = n; c.avisar("lugar", n); return true; }

  function usar(c, id) {
    const h = c.hab[id], d = D.HAB[id]; if (!h || !d || h.recarga > 0 || !c.vivo) return false;
    const k = h.nivel - 1; h.recarga = d.recarga[k];
    if (d.dur[k]) c.ativa[id] = d.dur[k];
    if (id === "reparo") c.perdidos = Math.max(0, c.perdidos - d.val[k]);
    if (id === "buzina") c.coisas.forEach(function(o) {   if (C[o.tipo].bom) return;   // gente corre para dentro, veículos somem na frente
      if (o.hit || o.some || o.s < c.s - 60 || o.s > c.s + 620) return;
      if (C[o.tipo].gente) { o.some = c.t || 0.001; o.foge = 0.9; } else if (C[o.tipo].anda) { o.some = c.t || 0.001; o.vq = o.v = c.v * 2.4; }
    });
    c.avisar("habilidade", { id: id, nivel: h.nivel }); return true;
  }
  function reviver(c) { c.vivo = true; c.revivido = true; c.perdidos = Math.floor(R.limitePerdidos / 2); c.semTiro = 0; c.estouro = 0; c.atirando = false; c.ativa.escudo = 3; c.emFebre = 0; c.graca = 0; }

  // ---------- piloto automático (menu e simulador): erro = atraso/tremor da mão em segundos, atencao = quanto enxerga à frente ----------
  function piloto(c, p) {
    const sL = posLaser(c, c.lugar), fk = c.fork && c.fork.fork;
    if (fk && fk.visto && !fk.pensou) { fk.pensou = true; const x = c.sorte(); if (x < 0.85) escolher(c, x < 0.42 ? -1 : 1); }   // o piloto escolhe qualquer lado
    if (p.muda === undefined || c.t >= p.muda) {
      if (c.emFebre > 0) { p.quer = true; return true; }
      // alguém emparelhado tapando este laser e o outro está livre: trocar (com o atraso da mão)
      const tapado = c.coisas.some(function(o) { return o.perto && !o.hit && Math.abs(o.s - sL) < o.c / 2 + 3; });
      if (tapado && !p.semTroca) { p.trocaEm = p.trocaEm || c.t + 0.25 + (p.atraso || 0) * 4; if (c.t >= p.trocaEm) { p.trocaEm = 0; trocarLugar(c); return !!p.quer; } } else p.trocaEm = 0;
      const limpoAgora = !tapa(c, sL, p.cego), falta = tempoAteCoisa(c, sL, p.cego), aperto = c.semTiro > (p.medo || 3.9);
      const quer = (limpoAgora && falta > (p.folga || 0.3)) || aperto;
      if (quer !== p.quer) { if (!p.prox) p.prox = c.t + Math.max(0, (p.atraso || 0) + (c.sorte() * 2 - 1) * (p.erro || 0)); if (c.t >= p.prox) { p.quer = quer; p.prox = 0; } }
      else p.prox = 0;
    }
    return !!p.quer;
  }
  return { nova: nova, passo: passo, usar: usar, reviver: reviver, trocarLugar: trocarLugar, escolher: escolher, vezes: vezes, piloto: piloto, oQueAcerta: oQueAcerta, posLaser: posLaser,
    quadraEm: quadraEm, noCruzamento: noCruzamento, tempoAteCoisa: tempoAteCoisa, vel: vel, multa: multa, VISTA: VISTA };
})();
if (typeof module !== "undefined") module.exports = Corrida;
