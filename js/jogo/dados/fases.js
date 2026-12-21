"use strict";

// =========================
// FASES (20: a Cidade, 1 a 10, e a ZONA VERMELHA, 11 a 20, em que cada fase muda uma regra: f.regra, ver REGRAS em reforcos.js). Cada fase = ondas; cada onda = grupos [zumbi, quantos, segundos entre um e outro]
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
  // FORTE CONTRA (v14): cada carta e cada suporte tem as ameaças contra as quais é forte (FORTE em cartas.js; a ameaça de cada zumbi em
  // zumbis.js). Tudo que a carta causa (tiro, explosão, chama, mina, arame) vale "forte" vezes em zumbi dessas ameaças e "fraco" vezes
  // nos outros; e a tropa apanha "guarda" vezes de zumbi contra o qual é forte e "exposto" vezes dos outros. O ninho é da ameaça que
  // manda na fase (leva forte/fraco igual). Morteiro, sentinela e carga do túnel são do comandante: dano normal sempre.
  contra: { forte: 1.6, fraco: 0.3, guarda: 0.6, exposto: 1.3 },
  danoZumbi: 1.3,             // v14: zumbis batem 30% mais forte (aplicado no fim deste arquivo): com deck errado a horda chega ao muro
  // DEFESA DAS FÁBRICAS (contra os cavadores). SENTINELA: arma automática comprada na batalha; fica na boca do túnel, à frente da fábrica
  // mais avançada (dx; cada uma a mais fica "passo" adiante) e atira em quem vem cavando. CARGA DO TÚNEL: o jogador toca no túnel e a
  // carga daquele ponto explode (de graça, com recarga). As duas crescem com a força da fase, como o morteiro.
  guarda: { custo: [250, 400, 550], dano: 9, cadencia: 3.2, alcance: 300, dx: 70, passo: 46 },
  galeria: { recarga: 2.5, dano: 50, raio: 62 },
  entrada: [440, 620, 800],   // os zumbis entram a esta distância do muro da frente (1º muro: logo fora da tela; depois, mais fôlego)
  vista: 340,                 // ninguém atira em zumbi que ainda não chegou a esta distância do muro (tudo acontece na tela)
  vidaZumbi: 0.7,             // HORDAS: mais zumbis, cada um mais fraco (ver o fim deste arquivo)
  premioZumbi: 0.35,          // recurso por zumbi derrubado = premio do zumbi x isto
  morteiro: { recarga: 1.3, dano: 38, raio: 58, comForca: 0.45 },  // o morteiro do comandante: quem atira é o jogador (toque no campo)
  tranco: 16,                 // explosão empurra para trás quem sobrou (dividido pelo tamanho do zumbi)
  combo: { tempo: 2.6, marcos: [10, 25, 50, 100, 150, 200], bonus: 2 },   // sequência de abates: em cada marco ganha (abates x bonus) de minério
  // RTS DE LADO (só na campanha): a horda sai dos NINHOS no fim do campo. O jogador manda a tropa atacar (ou arrasta um esquadrão para
  // onde quiser); cada ninho destruído cancela a parte dele da horda. No caminho há POSTOS: com tropa em cima, rendem minério e estendem
  // a vista do morteiro. Distâncias contadas a partir do 1º muro.
  campo: {
    ninhos: [570, 900, 1230],    // o 1º fica logo depois de onde o morteiro alcança sem tropa na frente; os outros, perto (marcha curta)
    postos: [300, 740, 1070],    // um posto antes de cada ninho
    porFase: [1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 2, 3, 2, 2, 3, 3, 2, 3, 3, 3],   // quantos ninhos em cada fase
    vidaNinho: 5000, comForca: 0, cresce: 0.1,   // vida = vidaNinho x vidaFase[fase] x (1 + comForca x (força da fase - 1)) x (1 + cresce x i)
    vidaFase: [1.2, 1.25, 1.25, 0.8, 1.7, 0.8, 0.65, 0.8, 0.5, 0.6, 1, 0.8, 1, 1, 0.8, 0.8, 1, 0.8, 0.8, 0.9],   // ajuste fino por fase (simulador): nas fases finais a horda já é o desafio, o ninho pede menos
    premio: 600,                 // minério por ninho destruído
    furia: 0.3,                  // quanto o ninho destruído enche o Fogo total
    cuspe: { cada: 2.4, dano: 10, raio: 30, alcance: 340 },   // o ninho se defende cuspindo em quem chega perto
    // A NINHADA: cada vez que o ninho perde 1/"partes" da vida ele solta de uma vez um grupo do zumbi que manda na fase (ninhadaDaFase):
    // quantos = "vida" x fase[n] / vida do zumbi (entre min e max). É a tropa certa (FORTE contra a 1ª ameaça) que derruba esse grupo depressa.
    enxame: { partes: 4, vida: 800, min: 2, max: 9, fase: [0.5, 0.6, 0.7, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1] },
    // A HORDA PROTEGE O NINHO: enquanto houver zumbi vivo em cima da terra (cavador não conta), o ninho fecha a casca e leva só "casca" do dano.
    // Campo limpo = ninho aberto. Por isso a ordem é: limpar a onda (com a tropa FORTE contra ela), bater no ninho, limpar a ninhada, bater de novo.
    cobre: { casca: 0.45 },   // 0,1 travava a fase 8 (o chefe dela levanta zumbi sem parar e o ninho nunca abria)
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
// v14 — CADA FASE TEM UMA CARA: "ameacas" = 1 a 3 tipos de zumbi que mandam nela, do que mais pesa para o que menos pesa (é o que a ficha
// da fase mostra e o que o deck tem que responder: ver FORTE em cartas.js). A horda da fase é quase toda dessas ameaças, desde a 1ª onda;
// o resto é só tempero. Quem leva tropa forte contra a 1ª ameaça limpa as ondas depressa e abre o ninho; quem não leva, é engolido.
// "ninhada" (opcional) = o zumbi que sai do ninho quando ele apanha (sem ela, o mais numeroso da 1ª ameaça que não seja chefe).
const FASES = [
  { forca: 1.2, muro: 1, moedas: 120, ameacas: ["enxame"], ondas: [
    { pausa: 6, grupos: [["z_civil", 6, 3.2]] },
    { pausa: 14, grupos: [["z_civil", 8, 2.2], ["z_fazendeiro", 3, 5]] },
    { pausa: 16, grupos: [["z_civil", 10, 1.6], ["z_fazendeiro", 6, 2.8]] },
    { pausa: 16, grupos: [["z_fazendeiro", 10, 1.5], ["z_corredor", 4, 4], ["z_civil", 8, 1.8]] }] },
  { forca: 1.4, muro: 1, moedas: 150, ameacas: ["rapido", "chefe"], ondas: [
    { pausa: 6, grupos: [["z_corredor", 8, 2.2], ["z_civil", 4, 4]] },
    { pausa: 14, grupos: [["z_cao", 8, 1.8], ["z_corredor", 6, 2.5]] },
    { pausa: 15, grupos: [["z_corredor", 10, 1.5], ["z_cao", 8, 1.8], ["z_fazendeiro", 5, 3]] },
    { pausa: 18, grupos: [["b_acougueiro", 1, 1], ["z_corredor", 10, 1.6], ["z_cao", 8, 2]] }] },
  { forca: 1.45, muro: 1.05, moedas: 180, ameacas: ["cuspidor", "enxame"], ondas: [
    { pausa: 6, grupos: [["z_rastejante", 8, 2], ["z_cuspidor", 3, 4]] },
    { pausa: 14, grupos: [["z_cuspidor", 5, 3], ["z_fazendeiro", 8, 2], ["z_toupeira", 2, 8]] },
    { pausa: 15, grupos: [["z_cuspidor", 6, 2.8], ["z_operario", 8, 2], ["z_rastejante", 6, 2]] },
    { pausa: 16, grupos: [["z_cuspidor", 8, 2.4], ["z_rastejante", 10, 1.8], ["z_operario", 6, 2.5], ["z_toupeira", 3, 7]] }] },
  { forca: 1.7, muro: 1.1, moedas: 210, ameacas: ["bruto", "chefe"], ondas: [
    { pausa: 6, grupos: [["z_bruto", 3, 5], ["z_operario", 6, 2.5]] },
    { pausa: 14, grupos: [["z_bruto", 5, 4], ["z_civil", 8, 2]] },
    { pausa: 15, grupos: [["z_lenhador", 4, 4.5], ["z_bruto", 4, 5], ["z_toupeira", 3, 6]] },
    { pausa: 18, grupos: [["b_rainha", 1, 1], ["z_bruto", 6, 4], ["z_lenhador", 3, 6], ["z_civil", 8, 2]] }] },
  { forca: 2.2, muro: 1.15, moedas: 240, ameacas: ["enxame", "explosivo"], ondas: [
    { pausa: 6, grupos: [["z_policial", 10, 1.8], ["z_gosmento", 6, 2.5]] },
    { pausa: 14, grupos: [["z_gritador", 2, 8], ["z_gosmento", 10, 1.6], ["z_inchado", 3, 6], ["z_policial", 6, 2.4]] },
    { pausa: 15, grupos: [["z_inchado", 5, 4], ["z_policial", 12, 1.5], ["z_gritador", 3, 6], ["z_minerador", 3, 6]] },
    { pausa: 16, grupos: [["z_gritador", 3, 6], ["z_gosmento", 12, 1.4], ["z_policial", 10, 1.6], ["z_inchado", 6, 3.5], ["z_gigante", 1, 1]] }] },
  { forca: 2.3, muro: 1.2, moedas: 270, ameacas: ["blindado", "chefe"], ondas: [
    { pausa: 6, grupos: [["z_porta", 8, 2.2], ["z_policial", 4, 4]] },
    { pausa: 14, grupos: [["z_choque", 6, 2.8], ["z_porta", 6, 2.6], ["z_barril", 2, 8]] },
    { pausa: 15, grupos: [["z_choque", 8, 2.2], ["z_porta", 8, 2.2], ["z_minerador", 4, 5]] },
    { pausa: 18, grupos: [["b_tanque", 1, 1], ["z_choque", 10, 2], ["z_porta", 8, 2.4], ["z_barril", 3, 6]] }] },
  { forca: 2.7, muro: 1.25, moedas: 300, ameacas: ["rapido", "enxame"], ondas: [
    { pausa: 6, grupos: [["z_lobo", 8, 1.6], ["z_bombeiro", 6, 2.5]] },
    { pausa: 14, grupos: [["z_atleta", 12, 1.3], ["z_lobo", 8, 1.6], ["z_banshee", 2, 8]] },
    { pausa: 15, grupos: [["z_lobo", 12, 1.2], ["z_bombeiro", 10, 1.8], ["z_atleta", 8, 1.6], ["z_minerador", 3, 6]] },
    { pausa: 16, grupos: [["z_atleta", 16, 1], ["z_lobo", 12, 1.2], ["z_banshee", 3, 6], ["z_bombeiro", 10, 1.8], ["z_gigante", 1, 1]] }] },
  { forca: 2.9, muro: 1.3, moedas: 340, ameacas: ["blindado", "cuspidor", "chefe"], ondas: [
    { pausa: 6, grupos: [["z_cavaleiro", 5, 3], ["z_acido", 4, 3.5]] },
    { pausa: 14, grupos: [["z_mergulhador", 4, 4], ["z_acido", 6, 2.8], ["z_cavaleiro", 4, 4]] },
    { pausa: 15, grupos: [["z_cavaleiro", 8, 2.6], ["z_acido", 8, 2.4], ["z_minerador", 4, 5], ["z_mergulhador", 3, 5]] },
    { pausa: 18, grupos: [["b_necro", 1, 1], ["z_mergulhador", 6, 3.2], ["z_cavaleiro", 8, 2.6], ["z_acido", 8, 2.6]] }] },
  { forca: 3.0, muro: 1.35, moedas: 380, ameacas: ["bruto", "explosivo", "cavador"], ondas: [
    { pausa: 6, grupos: [["z_lutador", 4, 4], ["z_barril", 3, 5]] },
    { pausa: 14, grupos: [["z_lenhador", 5, 3.6], ["z_pedra", 1, 1], ["z_minerador", 5, 4], ["z_barril", 4, 4.5]] },
    { pausa: 15, grupos: [["z_lutador", 6, 3.2], ["z_gigante", 2, 10], ["z_minerador", 6, 3.5], ["z_barril", 5, 4]] },
    { pausa: 16, grupos: [["z_pedra", 2, 12], ["z_gigante", 2, 12], ["z_lutador", 6, 3.5], ["z_lenhador", 5, 4], ["z_barril", 6, 3.5], ["z_minerador", 5, 4]] }] },
  { forca: 2.75, muro: 1.4, moedas: 450, ameacas: ["chefe", "bruto", "enxame"], ondas: [
    { pausa: 6, grupos: [["z_soldado", 12, 1.6], ["z_lutador", 3, 5]] },
    { pausa: 14, grupos: [["z_gigante", 2, 9], ["z_soldado", 12, 1.6], ["z_lenhador", 4, 4], ["z_gritador", 3, 6]] },
    { pausa: 15, grupos: [["z_pedra", 2, 10], ["z_lutador", 6, 3.5], ["z_soldado", 14, 1.4], ["z_banshee", 3, 6], ["z_minerador", 5, 4]] },
    { pausa: 20, grupos: [["b_colosso", 1, 1], ["z_gigante", 3, 10], ["z_soldado", 16, 1.3], ["z_lutador", 5, 4], ["z_banshee", 3, 6]] }] },
  // ---------- ZONA VERMELHA (11 a 20): os mesmos lugares em outro tempo, cada fase com uma regra especial ----------
  { regra: "veloz", forca: 2.7, muro: 1.45, moedas: 480, ameacas: ["rapido", "enxame"], ondas: [
    { pausa: 6, grupos: [["z_corredor", 10, 1.8], ["z_cao", 8, 2]] },
    { pausa: 14, grupos: [["z_atleta", 12, 1.4], ["z_lobo", 6, 2.4], ["z_soldado", 6, 2.6]] },
    { pausa: 15, grupos: [["z_lobo", 12, 1.4], ["z_carteiro", 12, 1.5], ["z_banshee", 2, 7]] },
    { pausa: 16, grupos: [["z_atleta", 16, 1.1], ["z_lobo", 12, 1.3], ["z_soldado", 10, 1.8], ["z_carteiro", 10, 1.6]] }] },
  { regra: "dobro", forca: 1.5, muro: 1.5, moedas: 510, ameacas: ["enxame", "chefe"], ondas: [
    { pausa: 6, grupos: [["z_civil", 20, 0.9], ["z_fazendeiro", 12, 1.4]] },
    { pausa: 14, grupos: [["z_operario", 20, 0.9], ["z_rastejante", 16, 1.1]] },
    { pausa: 15, grupos: [["z_policial", 20, 0.9], ["z_bombeiro", 14, 1.2], ["z_gritador", 3, 6]] },
    { pausa: 18, grupos: [["b_rainha", 1, 1], ["z_civil", 26, 0.7], ["z_operario", 18, 1], ["z_gosmento", 14, 1.3]] }] },
  { regra: "explode", forca: 2.8, muro: 1.55, moedas: 540, ameacas: ["explosivo", "enxame"], ondas: [
    { pausa: 6, grupos: [["z_inchado", 6, 3], ["z_gosmento", 8, 2.2]] },
    { pausa: 14, grupos: [["z_barril", 6, 3], ["z_policial", 12, 1.6]] },
    { pausa: 15, grupos: [["z_inchado", 9, 2.4], ["z_soldado", 12, 1.6], ["z_gritador", 2, 8]] },
    { pausa: 16, grupos: [["z_barril", 10, 2.2], ["z_inchado", 8, 2.6], ["z_gosmento", 16, 1.2]] }] },
  { regra: "muros", forca: 2.8, muro: 0.8, moedas: 580, ameacas: ["bruto", "chefe"], ondas: [
    { pausa: 8, grupos: [["z_bruto", 5, 3.6], ["z_operario", 8, 2]] },
    { pausa: 14, grupos: [["z_lenhador", 6, 3.4], ["z_lutador", 4, 4]] },
    { pausa: 15, grupos: [["z_gigante", 2, 9], ["z_bruto", 7, 3], ["z_policial", 10, 1.8]] },
    { pausa: 18, grupos: [["b_acougueiro", 2, 12], ["z_lutador", 7, 3], ["z_lenhador", 5, 3.8]] }] },
  { regra: "regenera", forca: 2.9, muro: 1.6, moedas: 620, ameacas: ["cuspidor", "enxame", "chefe"], ondas: [
    { pausa: 6, grupos: [["z_cuspidor", 8, 2.4], ["z_gosmento", 8, 2.2]] },
    { pausa: 14, grupos: [["z_acido", 8, 2.4], ["z_rastejante", 14, 1.4]] },
    { pausa: 15, grupos: [["z_acido", 10, 2.1], ["z_soldado", 12, 1.6], ["z_cuspidor", 6, 3]] },
    { pausa: 18, grupos: [["b_rainha", 1, 1], ["z_acido", 12, 1.9], ["z_gosmento", 14, 1.4]] }] },
  { regra: "chefes", forca: 2.4, muro: 1.65, moedas: 700, ameacas: ["chefe", "bruto"], ondas: [
    { pausa: 6, grupos: [["b_acougueiro", 1, 1], ["z_bruto", 4, 4]] },
    { pausa: 16, grupos: [["b_rainha", 1, 1], ["z_lenhador", 5, 3.6]] },
    { pausa: 18, grupos: [["b_tanque", 1, 1], ["z_lutador", 5, 3.8]] },
    { pausa: 20, grupos: [["b_necro", 1, 1], ["z_gigante", 2, 10], ["z_bruto", 6, 3.4]] }] },
  { regra: "cavadores", forca: 2.9, muro: 1.7, moedas: 720, ameacas: ["cavador", "explosivo", "rapido"], ninhada: "z_lobo", ondas: [
    { pausa: 6, grupos: [["z_toupeira", 6, 3.2], ["z_corredor", 8, 2.2]] },
    { pausa: 14, grupos: [["z_minerador", 6, 3], ["z_barril", 5, 3.6], ["z_cao", 8, 2]] },
    { pausa: 15, grupos: [["z_minerador", 8, 2.6], ["z_toupeira", 6, 3], ["z_atleta", 12, 1.6]] },
    { pausa: 16, grupos: [["z_minerador", 10, 2.4], ["z_barril", 8, 2.8], ["z_lobo", 12, 1.5]] }] },
  { regra: "morteiro", forca: 3.1, muro: 1.75, moedas: 760, ameacas: ["blindado", "bruto", "chefe"], ondas: [
    { pausa: 6, grupos: [["z_choque", 8, 2.4], ["z_porta", 8, 2.2]] },
    { pausa: 14, grupos: [["z_cavaleiro", 8, 2.6], ["z_bruto", 5, 4]] },
    { pausa: 15, grupos: [["z_mergulhador", 7, 3], ["z_choque", 10, 2], ["z_gigante", 1, 1]] },
    { pausa: 18, grupos: [["b_tanque", 1, 1], ["z_cavaleiro", 10, 2.2], ["z_mergulhador", 6, 3], ["z_lutador", 5, 4]] }] },
  { regra: "levanta", forca: 2.7, muro: 1.8, moedas: 820, ameacas: ["enxame", "blindado", "chefe"], ondas: [
    { pausa: 6, grupos: [["z_soldado", 14, 1.5], ["z_policial", 8, 2.2]] },
    { pausa: 14, grupos: [["z_soldado", 14, 1.4], ["z_cavaleiro", 6, 3], ["z_banshee", 2, 7]] },
    { pausa: 15, grupos: [["z_bombeiro", 18, 1.2], ["z_choque", 8, 2.4], ["z_gosmento", 10, 1.8]] },
    { pausa: 18, grupos: [["b_necro", 1, 1], ["z_soldado", 20, 1.1], ["z_cavaleiro", 8, 2.6], ["z_banshee", 3, 6]] }] },
  { regra: "final", forca: 3.0, muro: 1.9, moedas: 1200, ameacas: ["chefe", "bruto", "blindado"], ondas: [
    { pausa: 6, grupos: [["z_lutador", 6, 3], ["z_choque", 8, 2.2]] },
    { pausa: 14, grupos: [["z_pedra", 2, 9], ["z_cavaleiro", 8, 2.4], ["z_atleta", 10, 1.8]] },
    { pausa: 16, grupos: [["b_tanque", 1, 1], ["z_gigante", 3, 8], ["z_mergulhador", 6, 3], ["z_soldado", 14, 1.5]] },
    { pausa: 22, grupos: [["b_colosso", 1, 1], ["b_necro", 1, 1], ["z_pedra", 2, 10], ["z_lutador", 8, 3], ["z_banshee", 3, 6]] }] }
];
// HORDAS: 1,5x mais zumbis saindo 1,5x mais juntos, e menos espera entre as ondas (a 1ª onda chega em 3 s)
FASES.forEach(function(f) { f.ondas.forEach(function(o, k) {
  o.pausa = k ? Math.round(o.pausa * 0.6) : 3;
  o.grupos.forEach(function(g) { if (!/^b_/.test(g[0]) && g[1] > 1) { g[1] = Math.round(g[1] * 1.5); g[2] = +(g[2] / 1.5).toFixed(2); } });
}); });
// CLIMA de cada fase (o céu, a luz e o tempo mudam: ver CLIMAS em js/jogo/arte/cena.js)
const CLIMA_FASE = ["tarde", "ocaso", "noite", "chuva", "nevoa", "tempestade", "breu", "toxico", "garoa", "sangue",
  "sangue", "breu", "noite", "tempestade", "toxico", "sangue", "breu", "nevoa", "noite", "tempestade"];
FASES.forEach(function(f, i) { f.clima = CLIMA_FASE[i] || "tarde"; });
// CENÁRIO de cada fase: o fundo (cidade de longe, do meio, de perto e a rua). Cada id é uma pasta img/cena/<id>/, desenhada por
// ferramentas/arte/cenarios.py. Só o da fase da vez é baixado; se faltar, vale a cidade padrão (ver "CENÁRIO DA FASE" em js/jogo/arte/cena.js).
// CENARIOS[id].poste = cor (r,g,b) da luz dos postes nesse cenário; sem ela, a luz amarela de sempre.
const CENARIO_FASE = ["suburbio", "centro", "industria", "porto", "parque", "viaduto", "estacao", "usina", "hospital", "colmeia",
  "porto", "suburbio", "usina", "centro", "parque", "estacao", "industria", "viaduto", "hospital", "colmeia"];
const CENARIOS = { colmeia: { poste: "150,255,170" } };
FASES.forEach(function(f, i) { f.cenario = CENARIO_FASE[i] || ""; });
const ZONA2 = 10;   // daqui para a frente é a Zona Vermelha (fases com regra especial)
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
// NINHADA DA FASE: o zumbi que sai do ninho quando ele apanha (MUNDO.campo.enxame) = f.ninhada, ou o mais numeroso da 1ª ameaça da fase que não seja chefe.
function ninhadaDaFase(f) {
  if (f.ninhada) return f.ninhada;
  const am = ameacasDaFase(f).filter(function(a) { return a !== "chefe"; })[0], n = {}; let id = "";
  f.ondas.forEach(function(o) { o.grupos.forEach(function(g) { const z = ZUMBI[g[0]]; if (!z || /^b_/.test(g[0]) || (am && z.ameaca !== am)) return; n[g[0]] = (n[g[0]] || 0) + g[1]; if (!id || n[g[0]] > n[id]) id = g[0]; }); });
  f.ninhada = id || "z_civil"; return f.ninhada;
}
function totalZumbis(f) { return f.ondas.reduce(function(s, o) { return s + o.grupos.reduce(function(a, g) { return a + g[1]; }, 0); }, 0); }
// v14: força dos golpes dos zumbis (MUNDO.danoZumbi), uma vez só
ZUMBIS.forEach(function(z) { z.dano = Math.round(z.dano * MUNDO.danoZumbi * 10) / 10; });
