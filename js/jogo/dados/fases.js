"use strict";

// =========================
// FASES (mundo 1: Campo, 10 fases). Cada fase = ondas; cada onda = grupos [zumbi, quantos, segundos entre um e outro]
// e "pausa" = segundos antes da onda começar (a 1ª conta a partir do Iniciar). Os grupos de uma onda saem juntos.
// forca: multiplica a vida dos zumbis. muro: multiplica a vida dos 3 muros. moedas: prêmio da vitória (+ estrelas).
// Ajustado com ferramentas/sim/fases.js (cada fase ~3 a 4 min, vencível com o deck da época).
// =========================
const MUNDO = {
  comprimento: 3000,          // tamanho do campo (unidades lógicas)
  muros: [1380, 1010, 640],   // x das camadas 1 (mais longe da base), 2 e 3
  vidaMuro: [1300, 1600, 1900],
  vagaInicio: 240,            // primeira vaga atrás (perto da base); a última fica ~125 atrás do muro (o morteiro fica entre as duas)
  vagaPasso: 92,              // distância entre vagas
  fabricasX: [1290, 1140, 990, 840], // vagas de fábrica no subsolo (a 1ª fica logo atrás do 1º muro: aparece na tela)
  custoFabrica: [0, 450, 700, 1000], // a 1ª já vem pronta
  rendaFabrica: 6,            // recurso por segundo por fábrica
  bonusCamada: 1500,          // quando um muro cai
  bonusFabricaCamada: 200,    // + isto por fábrica viva quando um muro cai
  recursoInicial: 1500,
  // DEFESA DAS FÁBRICAS (contra os cavadores). SENTINELA: arma automática comprada na batalha; fica na boca do túnel, à frente da fábrica
  // mais avançada (dx; cada uma a mais fica "passo" adiante) e atira em quem vem cavando. CARGA DO TÚNEL: o jogador toca no túnel e a
  // carga daquele ponto explode (de graça, com recarga). As duas crescem com a força da fase, como o morteiro.
  guarda: { custo: [250, 400, 550], dano: 9, cadencia: 3.2, alcance: 300, dx: 70, passo: 46 },
  galeria: { recarga: 2.5, dano: 50, raio: 62 },
  entrada: [440, 620, 800],   // os zumbis entram a esta distância do muro da frente (1º muro: logo fora da tela; depois, mais fôlego)
  vista: 340,                 // ninguém atira em zumbi que ainda não chegou a esta distância do muro (tudo acontece na tela)
  vidaZumbi: 0.7,             // HORDAS: mais zumbis, cada um mais fraco (ver o fim deste arquivo)
  premioZumbi: 0.35,          // recurso por zumbi derrubado = premio do zumbi x isto
  morteiro: { recarga: 1.3, dano: 55, raio: 58 },  // o morteiro do comandante: quem atira é o jogador (toque no campo)
  tranco: 16,                 // explosão empurra para trás quem sobrou (dividido pelo tamanho do zumbi)
  combo: { tempo: 2.6, marcos: [10, 25, 50, 100, 150, 200], bonus: 2 },   // sequência de abates: em cada marco ganha (abates x bonus) de minério
  // RTS DE LADO (só na campanha): a horda sai dos NINHOS no fim do campo. O jogador manda a tropa atacar (ou arrasta um esquadrão para
  // onde quiser); cada ninho destruído cancela a parte dele da horda. No caminho há POSTOS: com tropa em cima, rendem minério e estendem
  // a vista do morteiro. Distâncias contadas a partir do 1º muro.
  campo: {
    ninhos: [570, 900, 1230],    // o 1º fica logo depois de onde o morteiro alcança sem tropa na frente; os outros, perto (marcha curta)
    postos: [300, 740, 1070],    // um posto antes de cada ninho
    porFase: [1, 1, 1, 2, 2, 2, 2, 3, 3, 3],   // quantos ninhos em cada fase
    vidaNinho: 5000, comForca: 0, cresce: 0.1,   // vida = vidaNinho x vidaFase[fase] x (1 + comForca x (força da fase - 1)) x (1 + cresce x i)
    vidaFase: [1.2, 1.25, 1.25, 0.8, 1.7, 0.8, 0.65, 0.8, 0.5, 0.6],   // ajuste fino por fase (simulador): nas fases finais a horda já é o desafio, o ninho pede menos
    premio: 600,                 // minério por ninho destruído
    furia: 0.3,                  // quanto o ninho destruído enche o Fogo total
    cuspe: { cada: 2.4, dano: 10, raio: 30, alcance: 340 },   // o ninho se defende cuspindo em quem chega perto
    enxame: 5,                   // zumbis que saem de uma vez quando o ninho perde 1/3 e 2/3 da vida
    posto: { tempo: 2.5, renda: 3, raio: 60 },
    folga: 70,                   // ninguém passa do ninho da frente: a tropa para a esta distância dele
    colado: 150,                 // arma pesada larga o ninho para atirar em zumbi que chegou a menos disto
    // SEM FIM: enquanto existir ninho a horda não acaba. Quando as ondas marcadas da fase terminam, o ninho solta outra a cada "pausa"
    // segundos (as duas últimas da fase, alternadas), "cresce" maior a cada vez; cada ninho destruído tira "alivio" delas.
    // Só se ganha derrubando todos os ninhos: limpar a onda, avançar na trégua, bater no ninho, recuar se apertar.
    semFim: { pausa: 20, inicio: 0.6, cresce: 0.08, alivio: 0.25, premio: 0.4 },   // premio: zumbi das ondas sem fim rende menos minério (não vale ficar "criando" horda)   // (tamanho = inicio x (1 + cresce)^n: começa menor que o pico da fase e cresce sem parar; quem só defende acaba engolido)
    // RITMO: a onda seguinte espera a anterior ser limpa; campo limpo = "tregua" segundos de janela para avançar. Quem não limpa
    // em "aperto" segundos (contados de quando a onda terminou de sair) recebe a próxima por cima.
    tregua: 12, aperto: 36
  },
  // FORMAÇÕES: como a tropa marcha no ATACAR. Cada tropa que anda tem [fileira, faixa]: fileira 0 = vanguarda ... 3 = retaguarda
  // (cada fileira fica "passo" atrás da que vai na frente e nunca passa dela); faixa 0/1 = as duas linhas da rua. Quem está atrás
  // atira no que a tropa da frente enxerga, se a arma alcançar e a frente estiver a menos de "cobre". O jogador edita 3 formações
  // (ficam no progresso); estas são as de fábrica. Tropa que não estiver na lista usa a regra de fileiraPadrao() do motor.
  forma: { fileiras: 4, passo: 38, cobre: 170, padroes: [
    { blindado: [0, 0], tanque: [0, 1], lancachamas: [1, 0], jipe: [1, 1], fuzileiros: [2, 0], granadeiros: [2, 1], bazuca: [2, 1], medicos: [3, 0], atiradores: [3, 0], misseis: [3, 1] },   // 1: escudo (blindados na frente)
    { fuzileiros: [0, 0], lancachamas: [0, 1], granadeiros: [1, 0], bazuca: [1, 1], blindado: [1, 0], jipe: [1, 1], medicos: [2, 0], tanque: [2, 1], atiradores: [3, 0], misseis: [3, 1] },   // 2: infantaria na frente
    { blindado: [0, 0], tanque: [0, 1], jipe: [0, 1], lancachamas: [0, 0], fuzileiros: [1, 0], granadeiros: [1, 1], bazuca: [1, 1], atiradores: [1, 0], misseis: [2, 1], medicos: [2, 0] }    // 3: linha de fogo (todo mundo perto)
  ] },
  primeiraOnda: 1.5,          // a campanha já começa em batalha: o primeiro zumbi entra depois deste tempo
  // FOGO TOTAL: a barra enche com o que o jogador derruba no morteiro (e bem pouco com o que a tropa derruba). Cheia, ele dispara: por
  // "dura" segundos a tropa atira "ritmo" vezes mais rápido e o morteiro recarrega "morteiroRitmo" vezes mais rápido. Só na campanha.
  furia: { morteiro: 0.07, tropa: 0.004, dura: 6, ritmo: 2, morteiroRitmo: 4 },
  // BARRAS PRONTAS: cada fábrica junta uma carga a cada "tempo" segundos e espera o jogador tocar nela para render "valor" de minério. Só na campanha.
  coleta: { tempo: 9, valor: 30 }
};
const FASES = [
  { forca: 1.2, muro: 1, moedas: 120, ondas: [
    { pausa: 6, grupos: [["z_civil", 6, 3.2]] },
    { pausa: 14, grupos: [["z_civil", 8, 2.2], ["z_fazendeiro", 3, 5]] },
    { pausa: 16, grupos: [["z_civil", 10, 1.6], ["z_fazendeiro", 6, 2.8]] },
    { pausa: 16, grupos: [["z_fazendeiro", 10, 1.5], ["z_corredor", 4, 4], ["z_civil", 8, 1.8]] }] },
  { forca: 1.4, muro: 1, moedas: 150, ondas: [
    { pausa: 6, grupos: [["z_civil", 8, 2.5], ["z_corredor", 3, 6]] },
    { pausa: 14, grupos: [["z_fazendeiro", 8, 2], ["z_operario", 4, 4]] },
    { pausa: 15, grupos: [["z_corredor", 8, 1.8], ["z_civil", 10, 1.5], ["z_operario", 5, 3]] },
    { pausa: 18, grupos: [["b_acougueiro", 1, 1], ["z_civil", 12, 1.6], ["z_corredor", 6, 3]] }] },
  { forca: 1.6, muro: 1.05, moedas: 180, ondas: [
    { pausa: 6, grupos: [["z_civil", 8, 2], ["z_cao", 4, 3]] },
    { pausa: 14, grupos: [["z_rastejante", 8, 2], ["z_cuspidor", 3, 5], ["z_fazendeiro", 6, 2.5]] },
    { pausa: 15, grupos: [["z_toupeira", 3, 6], ["z_operario", 8, 2], ["z_cao", 6, 2]] },
    { pausa: 16, grupos: [["z_cuspidor", 5, 3.5], ["z_corredor", 10, 1.6], ["z_rastejante", 10, 1.8], ["z_toupeira", 2, 8]] }] },
  { forca: 1.9, muro: 1.1, moedas: 210, ondas: [
    { pausa: 6, grupos: [["z_operario", 8, 2], ["z_porta", 3, 5]] },
    { pausa: 14, grupos: [["z_bruto", 2, 8], ["z_civil", 12, 1.4], ["z_inchado", 2, 9]] },
    { pausa: 15, grupos: [["z_cuspidor", 6, 3], ["z_porta", 5, 3], ["z_cao", 8, 1.6], ["z_toupeira", 3, 6]] },
    { pausa: 18, grupos: [["b_rainha", 1, 1], ["z_bruto", 3, 7], ["z_corredor", 12, 1.4], ["z_inchado", 3, 6]] }] },
  { forca: 2.2, muro: 1.15, moedas: 240, ondas: [
    { pausa: 6, grupos: [["z_policial", 6, 2.4], ["z_atleta", 4, 3]] },
    { pausa: 14, grupos: [["z_gritador", 2, 8], ["z_gosmento", 8, 2], ["z_corredor", 8, 1.6]] },
    { pausa: 15, grupos: [["z_minerador", 3, 6], ["z_bruto", 3, 6], ["z_policial", 8, 1.8], ["z_cuspidor", 4, 4]] },
    { pausa: 16, grupos: [["z_gritador", 3, 6], ["z_atleta", 10, 1.4], ["z_inchado", 3, 6], ["z_porta", 6, 2.6], ["z_gigante", 1, 1]] }] },
  { forca: 2.3, muro: 1.2, moedas: 270, ondas: [
    { pausa: 6, grupos: [["z_lenhador", 2, 6], ["z_policial", 8, 2], ["z_cao", 6, 2]] },
    { pausa: 14, grupos: [["z_choque", 5, 3], ["z_acido", 4, 4], ["z_barril", 2, 8]] },
    { pausa: 15, grupos: [["z_minerador", 4, 5], ["z_bruto", 4, 5], ["z_atleta", 10, 1.4], ["z_gritador", 2, 8]] },
    { pausa: 18, grupos: [["b_tanque", 1, 1], ["z_choque", 6, 3], ["z_lenhador", 3, 6], ["z_corredor", 14, 1.2], ["z_barril", 3, 6]] }] },
  { forca: 2.7, muro: 1.25, moedas: 300, ondas: [
    { pausa: 6, grupos: [["z_bombeiro", 6, 2.5], ["z_lobo", 4, 3]] },
    { pausa: 14, grupos: [["z_cavaleiro", 4, 4], ["z_banshee", 2, 8], ["z_acido", 5, 3]] },
    { pausa: 15, grupos: [["z_gigante", 1, 1], ["z_lobo", 8, 1.6], ["z_minerador", 4, 5], ["z_bombeiro", 8, 2]] },
    { pausa: 16, grupos: [["z_cavaleiro", 6, 3], ["z_banshee", 3, 6], ["z_inchado", 4, 5], ["z_choque", 6, 2.6], ["z_gigante", 2, 14]] }] },
  { forca: 2.9, muro: 1.3, moedas: 340, ondas: [
    { pausa: 6, grupos: [["z_soldado", 6, 2.4], ["z_carteiro", 6, 2]] },
    { pausa: 14, grupos: [["z_lutador", 3, 6], ["z_mergulhador", 3, 6], ["z_acido", 5, 3]] },
    { pausa: 15, grupos: [["z_minerador", 5, 4], ["z_soldado", 8, 2], ["z_banshee", 3, 6], ["z_barril", 3, 6]] },
    { pausa: 18, grupos: [["b_necro", 1, 1], ["z_lutador", 4, 5], ["z_carteiro", 12, 1.3], ["z_mergulhador", 4, 5], ["z_gigante", 1, 1]] }] },
  { forca: 3.0, muro: 1.35, moedas: 380, ondas: [
    { pausa: 6, grupos: [["z_soldado", 8, 2], ["z_lobo", 8, 1.5]] },
    { pausa: 14, grupos: [["z_pedra", 1, 1], ["z_choque", 8, 2.2], ["z_acido", 6, 3]] },
    { pausa: 15, grupos: [["z_mergulhador", 5, 4], ["z_lenhador", 4, 5], ["z_minerador", 6, 3.5], ["z_gritador", 3, 6]] },
    { pausa: 16, grupos: [["z_pedra", 2, 12], ["z_gigante", 2, 12], ["z_atleta", 16, 1], ["z_barril", 4, 5], ["z_banshee", 4, 5]] }] },
  { forca: 2.75, muro: 1.4, moedas: 450, ondas: [
    { pausa: 6, grupos: [["z_soldado", 10, 1.8], ["z_cavaleiro", 4, 4], ["z_lobo", 8, 1.6]] },
    { pausa: 14, grupos: [["z_lutador", 5, 4], ["z_choque", 8, 2], ["z_acido", 6, 3], ["z_minerador", 5, 4]] },
    { pausa: 15, grupos: [["z_pedra", 2, 10], ["z_mergulhador", 6, 3], ["z_banshee", 4, 5], ["z_barril", 5, 4], ["z_carteiro", 14, 1.2]] },
    { pausa: 20, grupos: [["b_colosso", 1, 1], ["z_gigante", 3, 10], ["z_soldado", 14, 1.4], ["z_inchado", 5, 4], ["z_gritador", 4, 5]] }] }
];
// HORDAS: 1,5x mais zumbis saindo 1,5x mais juntos, e menos espera entre as ondas (a 1ª onda chega em 3 s)
FASES.forEach(function(f) { f.ondas.forEach(function(o, k) {
  o.pausa = k ? Math.round(o.pausa * 0.6) : 3;
  o.grupos.forEach(function(g) { if (!/^b_/.test(g[0]) && g[1] > 1) { g[1] = Math.round(g[1] * 1.5); g[2] = +(g[2] / 1.5).toFixed(2); } });
}); });
// CLIMA de cada fase (o céu, a luz e o tempo mudam: ver CLIMAS em js/jogo/arte/cena.js)
const CLIMA_FASE = ["tarde", "ocaso", "noite", "chuva", "nevoa", "tempestade", "breu", "toxico", "garoa", "sangue"];
FASES.forEach(function(f, i) { f.clima = CLIMA_FASE[i] || "tarde"; });
// CENÁRIO de cada fase: o fundo (cidade de longe, do meio, de perto e a rua). Cada id é uma pasta img/cena/<id>/, desenhada por
// ferramentas/arte/cenarios.py. Só o da fase da vez é baixado; se faltar, vale a cidade padrão (ver "CENÁRIO DA FASE" em js/jogo/arte/cena.js).
// CENARIOS[id].poste = cor (r,g,b) da luz dos postes nesse cenário; sem ela, a luz amarela de sempre.
const CENARIO_FASE = ["suburbio", "centro", "industria", "porto", "parque", "viaduto", "estacao", "usina", "hospital", "colmeia"];
const CENARIOS = { colmeia: { poste: "150,255,170" } };
FASES.forEach(function(f, i) { f.cenario = CENARIO_FASE[i] || ""; });
FASES.forEach(function(f, i) { f.n = i + 1; f.chefe = f.ondas.some(function(o) { return o.grupos.some(function(g) { return /^b_/.test(g[0]); }); }); });
// AMEAÇAS DA FASE (1 a 3, da maior para a menor): o que mais pesa na horda dela (quantos x vida), com o chefe sempre na frente e os
// cavadores lembrados quando vêm em bom número. É o que a ficha da fase mostra para o jogador montar o deck.
function ameacasDaFase(f) {
  if (f.ameacas) return f.ameacas;
  const peso = {}, n = {}; let tot = 0;
  f.ondas.forEach(function(o) { o.grupos.forEach(function(g) { const z = ZUMBI[g[0]]; if (!z) return; const p = g[1] * z.vida; peso[z.ameaca] = (peso[z.ameaca] || 0) + p; n[z.ameaca] = (n[z.ameaca] || 0) + g[1]; tot += p; }); });
  let ids = Object.keys(peso).filter(function(a) { return a !== "chefe" && a !== "cavador"; }).sort(function(a, b) { return peso[b] - peso[a]; });
  ids = ids.filter(function(a, i) { return i === 0 || peso[a] >= tot * 0.14; });
  const r = []; if (peso.chefe) r.push("chefe");
  ids.forEach(function(a) { if (r.length < 3) r.push(a); });
  if ((n.cavador || 0) >= 6) { if (r.length >= 3) r.pop(); r.push("cavador"); }
  f.ameacas = r; return r;
}
function totalZumbis(f) { return f.ondas.reduce(function(s, o) { return s + o.grupos.reduce(function(a, g) { return a + g[1]; }, 0); }, 0); }
