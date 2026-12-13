# CLAUDE.md — Robot Button

Jogo idle/clicker para o Poki (dono: brasileiro, fala português; responder em português). JavaScript puro + canvas,
sem framework. O jogo anterior (Crazy Balls Duel, duelo) está na branch `backup-crazy-balls-duel-v23`.

## Estrutura
- `index.html` (ordem dos scripts importa: são globais), `estilo.css` (pixel art: bordas em degraus, fonte Pixelify).
- `js/nucleo/`: `config.js` (constantes), `util.js` (fmt de números grandes, carregarScript, semente), `save.js`
  (`save.p` = partida, some no renascimento; o resto é permanente), `main.js` (começo e laço).
- `js/idiomas/`: `idiomas.js` (t("chave", ...), traduzirDom) e `textos/xx.js` — 15 idiomas, mesmas 117 chaves.
  Os textos foram gerados de `scratchpad/textos/*.py` (conferindo {0}/{1}); ao criar chave nova, pôr nos 15.
- `js/poki/`: `poki.js` (SDK: gameplayStart só depois da 1ª interação, commercialBreak/rewardedBreak com rede de
  segurança, Game Events com fila) e `eventos.js` (playtime/30s..60m, session/*, milestone/*).
- `js/sistemas/audio.js`: sons sintetizados (Web Audio), sem arquivos.
- `js/jogo/dados/`: `economia.js` (fórmulas e UPGRADES), `robos.js` (30 nomes; vida/ataque/PH por nível),
  `monstros.js` (9 hordas x 3 monstros), `arvore.js` (15 nós em 3 galhos; phRenascer).
- `js/jogo/arte/pixel.js`: TODA a arte (robôs por peças escolhidas pelo nível, monstros por forma, botão, ícones),
  com sombreado e contorno automáticos. Exibida com `image-rendering: pixelated`.
- `js/jogo/motor/`: `jogo.js` (regras: toque, time, criar, juntar, esteira, fusão, compêndio, offline, upgrades,
  renascer; avisa a interface por Jogo.ao(evento)), `batalha.js` (simulação das hordas).
- `js/interface/`: `tela.js` (grade, time, botão, arrastar/tocar, dicas do começo), `paineis.js` (abas, janelas,
  faixa de descoberta, offline), `batalha_tela.js`, `arvore_tela.js`, `fx.js` (números e partículas).
- `ferramentas/construir.js`: gera `dist/` (scripts num arquivo minificado; idiomas minificados à parte).

## v2 (pedidos do dono depois da v1)
- Arte: robôs e monstros em 48x48 com sombreado por peça (5 tons, bisel, dithering, contorno interno), engrenagens,
  caixinha de nascimento, texturas da interface (chapas com rebite, faixa de perigo, encaixes) — tudo em pixel.js.
- Fundo da máquina (`interface/fundo.js`, 1/4 da resolução, 30 qps): parede, canos, engrenagens girando, motor com
  pistões e fumaça, luzinhas.
- Robôs na grade respiram (idle em 2 quadros, cada um no seu tempo) e nascem DENTRO de uma caixinha (cai, treme e
  abre; tocar abre na hora).
- Abas escondidas: só a ponta aparece; mouse por cima (ou 1º toque) puxa as abas; 2º toque escolhe.
- Upgrades em TIERS (economia.js): 5 tiers x 3, cada um com 5 níveis; o principal de um tier no nível 3 libera o
  próximo. Simulação: scratchpad/sim/eco2.js.
- Árvore em REDE (arvore.js: 23 nós com x/y e ligações; abre quando qualquer nó ligado foi comprado), desenhada como
  placa de circuito (arvore_tela.js).
- Batalha em tela cheia numa FÁBRICA (`interface/cena_batalha.js`, baixa resolução com escala inteira); os robôs lutam
  sozinhos e o jogador lança 4 habilidades (Míssil, Choque, Conserto, Sobrecarga; batalha.js HABILIDADES), liberadas
  pelas hordas vencidas. Em pé: robôs no chão e monstros na passarela (luta na vertical).
## v3
- Ícones refeitos em 24x24 com o sombreado dos robôs (pixel.js icone). O de "dedo" é um dedo apertando o botão
  vermelho (a 1ª versão parecia um gesto ofensivo: cuidado com mãos).
- Som v2 (audio.js): efeitos com envelope, desafinação, filtros e eco; MÚSICA chiptune gerada na hora (trilha "jogo"
  e "batalha", Som.musica); opção Música separada (save.semMusica).
- Balanceamento (o dono: "parece que nem precisa renascer" e "poucos pontos"): PH de robô 2 + nível/2, de monstro 3,
  de renascer 3·1,6^(maxTier−7); cada renascimento dá renda x1,25 para sempre (BONUS_RENASCER); árvore custa 3x.
- Preço de criar robô: v5.3 sobe 12% por robô criado (era 8,5%). O piso pela renda da v5.2 ficou caro demais e
  saiu ("não precisa inventar a roda"). Simulado (sim/eco4.js): robô 8 na 1ª partida em ~6,4 min (era 5,3).
- Regra do dono: o que vier com "sei lá" na mensagem, perguntar ou sugerir em vez de fazer.

## v3.1
- Animação de curto-circuito ao renascer (js/interface/curto.js, canvas #curto por cima de tudo): o painel fecha,
  a máquina pifa (tremedeira, faíscas, fumaça, raios, alarme, música abafada), carrega e explode; no auge do clarão
  chama Jogo.renascer() + ArvoreTela.abrir(true). 3 variações em rodízio (save.renascimentos % 3): engrenagens,
  botão vermelho, pane elétrica geral. O fundo tem Fundo.pane {vel, fumaca, luzes} e Fundo.pontos().

## v4 (pesquisa: idle segura mais tempo que duelo, mas precisa de objetivo claro, recompensa e quebra de rotina)
- Missões (js/interface/missoes.js): cartão #missao sempre na tela; 19 fixas que ensinam o jogo (até renascer) e
  depois geradas sem fim. save.missao {n, tipo, alvo, base}. Completa -> verde pulando -> tocar pega o prêmio.
- "NOVO ROBÔ!" (revela.js): robô nunca visto (nível 2+) ganha tela cheia com raios; a faixa fica só para monstros.
- Surpresas (surpresas.js): robô dourado voando (moedas, turbo x3 por 20 s ou robô de presente) e monstro invasor
  (toque + o time atiram; derrotar dá moedas e entra no compêndio). Turbo: Jogo.multTurbo (fora do multMoedas).
- Abas sempre visíveis (a que tem bolinha vermelha pisca). Eventos Poki: mission, event golden/invader.

## v5: batalha em multidão (pedido: "estilo How Many Dudes"; a pixel art fica como está)
- Cada robô escolhido vira um bando de robozinhos (4 + nível/4, máx. 120 no total; vida/ataque divididos).
  Sprites pequenos: Pixel.mini (reduz 2x e refaz o contorno). Física simples: correm, pulam batendo, são arremessados.
- Ondas: 4 e 6 monstros; a 3ª tem um MONSTRO GIGANTE (vida x5) que dá pancadas em área e arremessa todo mundo.
- Conserto agora também manda reforços (1/3 dos que caíram). Placar "xN robozinhos / xN monstros" e barra do gigante.
- Ataque dos monstros x0,3 (ATQ) e números do gigante acertados por simulação (scratchpad/sim/bat.js compara com a
  batalha antiga: mesmo nível mínimo para vencer cada horda). Deitado: esquerda x direita; em pé: baixo x cima.

## v5.1: pontos dos robôs a cada partida
- save.p.pegos: níveis que já deram PH/moedas nesta partida. Renasceu -> zera -> chegar de novo em cada nível dá os
  pontos de novo (só faixa; a tela "NOVO ROBÔ!" e o ponto do compêndio só no inédito). Save antigo: pegos = 1..maxTier.

## v6: tiers 6 e 7, gráfico
- Tier 6: Reator Estelar (P, tudo x3), Ímã Dourado (NOVO tipo: robô dourado +25% mais vezes e +50% de prêmio),
  Pistões Hidráulicos (time +60%). Tier 7: Megafábrica (P, nasce +1), Fusão Instável (NOVO tipo: 6%/nível de a junção
  pular 1 nível, mostra "+2!"), Dedo Cósmico (toque x3). Ícones novos: estrela, ima, pistao, atomo. sim/eco5.js: tier 7
  abre depois de ~3 renascimentos.
- Gráfico: luz pontilhada (Bayer) no fundo e na batalha (vinheta, brilho atrás do botão, poças de luz), poeira no ar,
  reflexo passando no botão, vagas com brilho pela raridade do robô (data-r 1..6), números do time somados (0,7 s),
  faíscas nos golpes da multidão, volume nos cartões/botões.

## v7
- Renascer NÃO dá pontos (o dono: "você vai gastar o que conseguiu"); só renda x1,25 para sempre. phRenascer() = 0.
- Árvore: 23 -> 73 nós, mapa 26x20 casas que se arrasta (arvore_tela.js). Nós genéricos por tipo (arv(tipo) soma os
  níveis): renda, time, toque, criar, esteira, batalha, hab, invasor, ouro, missao, turboouro, ph, offline. Nós-chave:
  setimo, grade2, auto_criar, rico2, fab_ini2. ph_bonus virou "Bônus de Descoberta" (+25% PH das descobertas).
- Batalha mais difícil: ATQ 0,6, vida dos monstros x1,7, gigante x9 -> ~2 níveis de robô a mais (sim/bat.js).
  poderHorda x8 calibrado (sim/poder.js): antes mostrava verde e perdia.
- Música: 8 músicas (5 do jogo, 3 de batalha) compostas na hora (audio.js MUSICAS + compor): intro/A/B/A'/fim, 28
  compassos (~1 min), melodia por gerador com semente, contramelodia, pad, baixo, bateria com viradas e prato; troca
  de música sorteando outra. Volume da música 0,9. Para ouvir fora do jogo: verif/gravar.js grava um WAV.
- Sprites: contorno seletivo (tom escuro da cor em cima/esquerda, tinta embaixo/direita: mat() tem 6º tom), luz
  pontilhada no topo das peças, brilho maior; robôs com rebites, ventilação, reflexo, propulsores (13+), emblema
  (21-27); monstros com pintas, barriga clara e dentes. Folha de comparação: verif/sprites.js.

## v8: 42 upgrades (6 por tier) e jogo mais difícil
- Novos: Ritmo (combo de toques, medidor #combo), Mira Laser (crítico x5 sem a árvore), Cofrinho (juros a cada 10 s,
  teto de 30 s de produção), Reciclagem, Bancada (grade rende), Caixa Premiada (+2 níveis), Fúria (a cada 100 toques,
  x3), Médicos, Esteira Dupla, Reforços, Radar, Negociador, Turno da Noite, Gerente, Capacitores, Clonagem (sobra
  cópia ao juntar), Turbo Turbinado, Laboratório, Crítico Supremo, Exército Maior, Produção em Massa (teto +200%).
- Mais difícil: tier 2+ custa 2x e cada nível sobe +0,3 a mais (custoUpgrade); moedas de descoberta pela metade.
  sim/eco6.js: começo igual (robô 8 ~7 min), meio/fim ~30% mais lento.

## v9: mais coisas para fazer, variável e ~2x mais lento (o dono escolheu na pergunta)
- Traços (dados/tracos.js, save.p.tr paralelo a grade/time): Veloz, Forte, Sortudo, Guerreiro, Preguiçoso, Dourado;
  ~30% dos robôs nascem com um (criado, esteira ou junção). Valem no time (Jogo.fatorVaga) e na batalha ({n, f}).
- Equipamentos (motor/equip.js, save.equip permanente): Engrenagem (vel), Chip (valor), Trevo (x10), 5 raridades;
  1 por vaga do time; desmontar dá PH. Caem de hordas, Torre, Ataque e encomendas.
- Encomendas (motor/encomendas.js, save.p.encomendas): até 3, prazo 3-7 min, gastam robôs, pagam moedas/PH/peça.
- Aba nova OFICINA (interface/oficina_tela.js): Encomendas + Equipamentos + legenda dos traços.
- Torre Infinita (batalha.js andarTorre, save.torre): z="torre"; andar +0,9 nível; gigante a cada 5; peça a cada 5.
- Ataque à Fábrica (interface/ataque.js): chefão a cada 6-9 min (depois da 2ª horda), 60 de vida, 40 s; sabotagem
  (Jogo.multSabotagem 0,5) enquanto ele está lá e por 60 s se perder.
- Desafios ao renascer (escolhe na árvore): semesteira, caro, time3, furioso; descobertas +50% PH e +10 no robô 8.
- Dificuldade: razão 2,05 (era 2,3), upgrades tier 2+ custam 4x e +0,6 no crescimento (sim/eco7.js).

## PFT do Robot Button (v9, 2/nov, de dia): PASSOU de primeira — 3m10s, 26% engajados
- 43% saíram no 1º minuto; 17% passaram de 5 min (quem passa do começo fica). Só ~1/3 pegou o prêmio da missão 1
  (não percebiam que tinha que tocar no cartão). Horda Fácil perdia 57%, Média 74%, Difícil 70%.
## v10 (corrige o PFT)
- Missão se pega sozinha 1,1 s depois de completar (tocar ainda pega na hora). Missão 1: 10 toques.
- Hordas 0-2 com vida/ataque x0,3 / x0,3 / x0,2 (sim/novato2.js com times fracos); Torre andares 1-3 x0,5.
  poderHorda x3 (verde ~ dá para ganhar com time misturado).
- 1º minuto: dica do botão em 6 toques; esteira só anda depois do 1º robô criado e o 1º grátis cai em ~4 s
  (forma o 1º par para juntar). Teste: verif/v10.js simula um jogador novo.

## v11: raids, visuais do botão e fábrica que evolui
- RAID (interface/ataque.js no lugar do Ataque à Fábrica): sirene + aviso com contagem de 5 s, depois cena de batalha
  z="raid" com 1-5 gigantes de uma vez (Batalha.prepararRaid: força = poder dos defensores x 0,75-1,1 x RAID_K[n],
  calibrado em sim/raid.js: sem habilidades ~20-70%, usando bem ~100%). Vitória: moedas, 2 PH e 1 peça por chefão.
  Derrota ou fugir: sabotagem 60 s. Mais chefões com hordas vencidas e renascimentos.
- Visuais do botão (dados/skins.js, Pixel.botao(apertado, skin)): 11, por conquistas; Oficina > Botão.
- Cenário (interface/cenario.js): estágio = principais no nível 5 (0-7), paletas e coisas novas; 13 upgrades normais
  viram enfeites, espalhados nas zonas visíveis (fundo.js zonas: entre a grade e o time, em cima do botão e rodapé).
  Cuidado: dentro do fundo.js "t" é o relógio; tradução lá é window.t.
- v11.1 integração: viga (prateleira) em cima do botão e chão no rodapé; enfeites animam pelo nível do upgrade;
  ao comprar, a máquina cai no lugar com poeira e o nome; engrenagens giram com Jogo.velocidadeTime; telas,
  holograma e núcleo viram itens da prateleira; +10 enfeites (som, alvo, lixeira, tesla, clone, pilha, bandeira,
  presentes na esteira, Esteira Turbo, faíscas do Overclock). Sem espaço, aparecem os de nível maior.
  Celular: zona de cima entre a missão e o botão. Teste: verif/cenario.js.

## v12: roleta, árvore mais visual e celular deitado
- ROLETA (interface/roleta.js, save.roleta {gratis, anuncio, giros} em ms): botão no canto de cima à esquerda da
  tela do botão (libera no tutorial 4). 1 giro grátis a cada 10 min (conta offline); anúncio premiado gira 3 rodas
  de uma vez (espera 3 min entre anúncios; sem SDK o botão some). 8 gomos iguais, chance por peso (ROLETA_PREMIOS):
  moedas 4 min de renda, turbo +45 s, robô maxTier-1 (grade cheia: moedas), +2 PH, peça, cofre 15 min, +6 PH,
  jackpot 1 h + peça boa. Roda desenhada em 96 px e ampliada (pixel). Teste: verif/v12.js.
- Árvore: cada nó tem forma e cor pelo tipo (arvore.js visualNo: octógono = núcleo, círculo = nó comum na cor
  do efeito, hexágono = começo de galho, losango = especial), anel dourado no escolhido, quadradinhos de nível e
  nomes grandes dos 5 galhos (GALHOS_MAPA) no fundo do mapa.
- Celular deitado (altura < 540): body.baixo deixa tudo compacto (tela.js layout + bloco body.baixo no CSS);
  colunas do #app com minmax(0, 1fr). Teste: verif/deitado.js (915x412, 844x390, 667x375).

## PFT v12 (7/nov, 11:08): PASSOU — 3m36s, 26% engajados, 60 FPS (melhor de todos os jogos; v10: 3m03/3m04 e ~23-24%)
- Histograma v12 (v10): 0-1m 208 (246), 1-2m 103 (91), 2-3m 57 (43), 3-4m 36 (18), 4-5m 12 (22), 5m+ 84 (79).
- Missões completadas (mission/m-N): 1 431, 2 287 (-33%), 3 264, 4 191 (-28%), 5 181, 6 106 (-41%), 7 78, 8 75,
  9 40 (-47%), 10 19 (-52%). Batalha: só ~10% começam; horda-2 perdia 48%, horda-3 82%. Renascer 3%.
- Aparelho: 51% em pé, 27% deitado, 21% PC. Idiomas: en 34%, es 19%, pt 16%, tr 7,5%.
- Roleta e robô dourado ficam na aba "Interaction Events" do Poki (não na de Progress).

## v13 (corrige o funil do PFT v12)
- Missão 2: criar 2 robôs (era 3).
- GUIA (interface/guia.js): mãozinha (Pixel.icone("mao")) depois de 2,5-3,5 s parado, some ao tocar: arrasta
  grade -> time e par para juntar; toca Criar, aba Upgrades/Batalha (a aba brilha: .aba.chama), card do upgrade
  (rola até ele), card da horda (data-h), Lutar (#btnLutar) e o robô dourado (na hora).
- Robô dourado: na missão dele aparece em ~5 s, voa 12 s (era 8) e se escapar volta em 6 s.
- Hordas 1-4 mais leves: facil [0,3; 0,25; 0,13; 0,05; 0,03] (era [0,3; 0,3; 0,2] e 1 depois) — sim/novato4.js.

## PFT v13: manhã (8/nov 08:32) 3m25s / 29%; NOITE (8/nov 17:00) **5m21s / 35%** — os dois passaram (recorde)
- Histograma manhã -> noite: 0-1m 213->167, 1-2m 84->101, 2-3m 59->57, 3-4m 35->27, 4-5m 21->26, 5m+ 88->120.
- Funil (2 testes somados, 1003 visitas): m-1 870, m-2 648, m-3 611, m-4 488, m-5 429, m-6 285, m-9 183, m-10 128,
  m-15 102, m-16 80, m-17 57, m-18 48, m-19 22; renascer 37. Hordas (tentativas/derrotas): h0 267/20, h1 121/18,
  **h2 117/48 (41%)**, h3 46/14, h4 50/15, **h5 36/25**. Dourado: 576 viram, 240 pegaram. Roleta aberta por 256.
- Poki só grava ações conhecidas: "free"/"ad" da roleta NÃO aparecem (usar "interact" e o nome no 2º campo).

## WEB FIT do Robot Clicker (resultado 11/nov): média **5m12s**, a meta do gênero (idle) é **6m42s**; o resto passou.
- Falta ~1m30 (+29%). O que importa agora é segurar depois dos 5 min (meio do jogo, renascer, metas longas).
- O Web Fit rodou quase todo com a **v10** (PFT 3m03/3m04, ~23% engajados); só no último dia trocou para a v13.
  Conversão 81,6% (mín. ~71,8%), CTR 0,77% (Crazy Balls 0,37%). Para idle, o Web Fit deu bem mais que o PFT (5:12 x ~3:04).

## v14 (meio do jogo + metas longas, depois do Web Fit 5m12s / meta 6m42s)
- Hordas: facil [0,3; 0,25; 0,09; 0,05; 0,03; 0,015] (z0-z5; 6+ = 1, para quem já renasceu) — sim/novato4.js.
- Aviso de renascer: janela 1x por partida (save.p.avisouRenascer) quando libera, só com painel fechado (Paineis.pontos);
  mãozinha na missão "renascer" aponta Upgrades > botão Renascer.
- CONQUISTAS (dados/conquistas.js + interface/conquistas.js): 12 x 5 medalhas, PH [1,2,3,5,8]; Compêndio > Conquistas;
  save.conquistas; faixa "Conquista!" e bolinha no Compêndio. Evento Poki achievement/<id>-<n>.
- Bônus da coleção: multMoedas x (1 + 3%/robô + 2%/monstro descobertos) — bonusColecao(); mostrado no Compêndio.
- Robô LENDA (traço "lenda", chance 0): só da roleta (35% do prêmio robô) e de raid vencida (maxTier-2);
  continua lenda ao juntar (mover/tocarRobo -> juntou(..., lenda)); vaga brilha rosa (.vaga.lenda).
- Roleta medida como event/roleta-gratis|roleta-ad "interact". Teste: verif/v14.js.

## WEB FIT da v14 (resultado 21/nov): conversão 82,9% (mín. ~71,8%), tempo **7:14** (mín. ~6:51), CTR 0,95%,
   118 likes / 14 dislikes — mesmo assim REPROVADO com o e-mail padrão ("well below our minimum benchmarks").
- Os dois números que o e-mail cita passaram. Motivo real desconhecido: perguntar ao Poki (CTR? revisão manual? outra métrica?).

## WEB FIT da v14, 2ª vez (resultado 3/dez): conversão 82,7%, tempo **6:10** — REPROVADO (e-mail sem citar mínimo nem CTR).
- A MESMA v14 fez 7:14 e 6:10: no Web Fit a média de um idle balança ~1 min entre uma semana e outra (poucas
  sessões muito longas pesam). O nível real da v14 fica na linha do mínimo (~6:51), sem folga. Mirar ~8 min.
- O Poki não respondeu por que o 7:14 foi reprovado. O guia deles (resumo de busca, página não lida) fala em 5+ min
  para jogos que dão certo e **10+ min para jogos de gestão/simulação**; ação constante ganha de espera; ciclos de
  ~3 min; ~1 h de conteúdo; dificuldade sem paredões; não sobrecarregar no começo.
- Para decidir a v15: pedir os Game Events do Web Fit da v14 (Progress, Interaction e Other: playtime/<marca>).

## DADOS DO WEB FIT DA v14 (Game Events, 2.248 sessões; 1.875 apertaram o botão; 22% das sessões são de quem voltou)
- Ainda jogando (dos 1.875): 30 s 83%, 1 min 67%, 2 min 51%, 3 min 42%, 5 min 33%, 10 min 20%, 15 min 14%,
  20 min 10%, 30 min 5%, 60 min 1,6%. Sai ~33%/min no 1º minuto, 25% no 2º e 7-9%/min dos 5 aos 20 min.
- Aparelho no Web Fit: PC 57%, celular deitado 25%, em pé 18% (no PFT era o contrário: maioria celular).
- Jogador novo típico: robô 4 em ~1 min, 5 em ~2, 6 em ~3-5, 7 em ~7-9, 8 em ~10-13 min; ~0,75 toque/s.
  28% dos novos nunca criam um robô. Aviso de renascer: 380 viram, 209 renasceram (55%); 2º renascimento: 84.
- Hordas (jogadores que tentaram/venceram): h0 427/395, h1 260/244, h2 245/224, h3 165/145, h4 120/104, h5 107/99,
  **h6 99/42** (paredão), h7 41/36, h8 41/40. Roleta aberta em 735 sessões; anúncio premiado visto em 72.
- Missões feitas: m1 1487, m2 1160, m4 921, m6 659, m9 491, m10 (horda) 347, m16 238, m19 (renascer) 144.

## v15 (ritmo do meio do jogo, depois dos Web Fits da v14: 7:14 e 6:10)
- RITMO: upgrades dos tiers 2-3 custam 2x e crescem +0,3 (eram 4x e +0,6; tier 4+ igual); Fábrica base 1000;
  missões 9-10 novas (abrir o tier 2 e comprar a Fábrica) logo depois do robô 5. Simulador: robô 8 de ~11:30
  para ~6:40 (jogador lento: 14:40 -> 11:15; rápido: 11:15 -> 6:05); renascendo sempre, ~8 em 40 min (eram 4).
  O dono tinha escolhido "bem mais lento" na v9; na v15 escolheu "acelerar o meio" (o crescimento 1,12 do preço
  de criar NÃO mudou).
- Hordas sem paredão: facil [0,3; 0,25; 0,09; 0,05; 0,03; 0,015; 0,022; 0,03; 0,07] -> melhor robô que cada uma
  pede: 3, 5, 6, 7, 9, 11, 14, 17, 21 (antes 20, 23, 26 nas três últimas).
- Missão não trava (missoes.js ADIA/seguinte/adiarSeParada; save.missaoFila/Seq/Cont): horda 75 s, dourado 60 s,
  invasor 90 s, renascer 60 s, upgrade 120 s de jogo parada -> vai para a fila e volta depois de 3 missões (6, 12...).
  Evento Poki skip/m-N.
- Começo guiado (guia.js): mão no botão antes do 1º toque; no tutorial a mão aparece na hora e NÃO some ao clicar.
- Teclado (interface/teclado.js): Espaço aperta, C cria, 1-4 habilidades, Espaço/Enter fecham "NOVO ROBÔ!";
  selinhos <kbd> só com mouse (body.temTeclado). Texto novo: tecla_espaco.
- Roleta no Poki: event/roleta "interact" (Interaction Events) + roleta/gratis|anuncio "complete" (Progress Events).

## FERRAMENTAS (agora DENTRO do repositório; o scratchpad antigo com verif/ e sim/ se perdeu numa limpeza)
- `node ferramentas/sim/eco.js [--toques 0.75 --acao 0.8 --olha 0.35 --min 30 --seeds 6 --renascer --v --set "código"]`:
  jogador típico com as regras de verdade; mostra o minuto de cada nível. Rodar antes de mexer em preço/renda.
- `node ferramentas/sim/batalha.js [--z 5,6 --facil "..."]`: melhor robô que cada horda pede (acha paredões).
- `node ferramentas/testes/fumaca.js [dist] [pasta de prints]`: Playwright em PC, celular e deitado; passa por
  tutorial, teclado, missões, abas, batalha, roleta, conquistas, renascer, árvore e raid. Rodar antes de cada zip.
- Build: `npm install` (uma vez) e `node ferramentas/construir.js`; zip = conteúdo de dist/ (cópia em entregas/).

## PFTs da v14 e da v15 (todos passaram; horário do painel do Poki, Brasília)
- v14: 19/nov 15:27 **4m05s**; 28/nov 21:53 **4m31s**. v15: 3/dez 22:09 **4m05s**.
- Histograma v14 (28/nov) x v15: 1-2m 108/102, 2-3m 52/55, 3-4m 37/35, 4-5m 20/26, 5m+ 111/104 -> praticamente iguais.
- Conclusão: as mudanças da v15 (meio mais rápido, tutorial guiado, missão que não trava) melhoraram o funil de
  missões (tutorial completo 49-53% -> 67%; renascer 3,7% -> 8%) mas NÃO mudaram quanto tempo as pessoas ficam.
  Ainda jogando com 1/3/5 min na v15: 58% / 32% / 21% (v13 manhã 57/29/18, v13 noite 67/35/24).
- Para este jogo o Web Fit deu ~1,5x o PFT (v14: PFT 4:05-4:31 -> Web Fit 6:10-7:14). Os 5m21s da v13 parecem sorte.
- Conta que estima a média pelos marcos playtime/<tempo> (área da curva de quem ainda joga): deu 4,2 min na v15
  (real 4:05) e 6,05 no Web Fit da v14 (real 6:10 e 7:14). Boa para checar resultados.

## DECISÕES DO DONO (13/dez, enquanto espera o 4º Web Fit, da v15, resultado em 15/dez)
- Ele vai mandar o e-mail do resultado e os 3 CSVs (Progress, Interaction, Other). O Poki nunca respondeu a pergunta
  sobre o 7:14 recusado. Não pesquisar o próximo jogo antes do resultado. Gênero do 4º jogo: ele ainda vai pensar.
- "Projeto max" / "painel operação max": esquecer (cancelado).
- SE O WEB FIT DA v15 RECUSAR (só depois do resultado, nunca antes): copiar o main inteiro para a branch
  `robot-clicker-final` (com push e conferência), e só então limpar o main para o próximo jogo do mesmo jeito que foi
  feito com o Crazy Balls (estrutura de pastas + 15 arquivos de idioma). Não publicar o Robot Clicker em outro lugar.

## Economia (scratchpad/sim/eco.js e eco2.js simulam um jogador médio)
- Robô nível n rende 2,3^(n-1) por apertada; criar custa 10·1,085^criados·0,88^linha.
- 1ª partida: nível 6 ~40 s, 8 (libera renascer) ~5 min, 10 ~15 min, 12 ~28 min. Depois de renascer anda bem mais rápido.
- PH: descobrir robô (1 + nível/5), monstro (1, x2 com Caçador), renascer (1,5^(maxTier-7)). Gastos só ao renascer.

## Lições do Poki (do jogo anterior)
- No Web Fit, o ~5:46 do Crazy Balls era a média do GÊNERO dele (duelo), não uma meta fixa: cada gênero tem a sua
  (a do idle/clicker vem no e-mail do Web Fit deste jogo). O PFT aprova com 3 min e ≥25% acima de 3 min.
  A conversão para jogar do jogo anterior foi boa (73%); o problema era segurar depois de 5 min.
- Teste de 500 jogadas varia ±20–25 s por sorte; noite (17–18h de Brasília) costuma dar mais que manhã.
- A média parcial sobe até o "Completed" (não parar o teste no meio: perde o resultado).
- Anúncio premiado: botão nunca verde, com ícone de vídeo; a opção normal verde do lado. Nunca travar progresso.
- Nada de anúncio no começo; commercialBreak só em pausas naturais (voltar da batalha, depois do renascimento).
- Medir 5, 10 e 15 min nos Game Events desde o 1º teste.
