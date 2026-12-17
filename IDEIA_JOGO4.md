# Ideia do 4º jogo (do dono, 17/12/2026)

RTS com câmera de lado, mostrando o terreno e o subsolo, contra hordas de zumbis.

- **Cartas:** soldados, veículos e defesas. Gasta recursos para escolher uma carta e aparecem os esquadrões dela.
  Eles ficam parados até apertar **Iniciar**.
- **Recursos:** começa com 1500. Cada fase tem **3 camadas de defesa**. Quando os zumbis derrubam uma camada, ganha
  mais 1500 + os pontos das **fábricas no subsolo**. Vence se eliminar a horda inteira antes de os zumbis derrubarem
  as 3 camadas.
- **Caixas** entre as partidas dão cartas para o deck: 1 por fase vencida, mais 1 girando com anúncio (premiado),
  e dá para comprar com as moedas do jogo.
- **Animações:** recarregar; recuo do tiro do tanque com zumbi voando; balão de fala em cima de soldado às vezes;
  metralhadora esquentando com o cano ficando vermelho; soldados reagindo ao ambiente.
- **Primeira versão:** 15 cartas (o deck leva 10) e 5 suportes (artilharia, mísseis, helicópteros, bombardeio...;
  3 por deck), com tempos de espera diferentes; o suporte de recursos só 1 vez por camada. 35 zumbis com chefes.
  1 mundo com 10 fases.
- **Depois, se o jogo pegar:** mundos de neve, deserto, cidade e celeiro; mais cartas e zumbis.

## Decisões do dono (17/12)
- Tela: **empilhada e rolando**: superfície em cima, subsolo (fábricas) embaixo, a fase comprida para o lado e a câmera
  rola. Funciona em pé, deitado e PC.
- Arte: **vetorial por código**, cartoon colorido e limpo (contorno grosso, cores vivas). Nada de sangue: zumbi
  "fofo-assustador", gosma verde e fumaça (o Poki quer conteúdo seguro).
- Tamanho: **tudo da 1ª versão** (15 cartas, 5 suportes, 35 zumbis com chefes, 10 fases).
- Recursos: **fábricas rendem aos poucos** durante a batalha + 1500 (e bônus das fábricas) quando cai uma camada.

## Design detalhado (Claude, para seguir na programação)
**Campo:** fase de ~3000 unidades de comprimento. Base à esquerda (bunker e bandeira), zumbis entram pela direita.
3 muros (camadas): camada 1 mais longe da base, a 3 mais perto. Zumbi para no 1º obstáculo e bate nele; soldado atrás
do muro atira por cima. Caiu um muro: +1500 + bônus por fábrica, e quem estava na frente do próximo muro recua para
trás dele (anda). Caiu o 3º: derrota. Vitória: matar a horda inteira. Estrelas: 3 com nenhum muro caído, 2 com 1, 1 com 2.
**Subsolo:** até 4 vagas de fábrica (a 1ª já vem pronta); construir mais custa recurso; cada uma rende por segundo.
Zumbis escavadores andam pelo subsolo e atacam fábricas ou saem atrás do muro.
**Cartas (15):** soldados: fuzileiros, metralhadora (esquenta: cano vermelho, para para esfriar), atiradores de
elite, lança-chamas, bazuca, médicos, granadeiros; veículos: jipe com metralhadora, tanque (recuo, zumbi voando),
lança-mísseis, blindado; defesas: arame farpado (deixa lento), torreta automática, campo minado, reforço do muro.
Jogar carta = gastar recurso; o esquadrão aparece na vaga livre mais à frente (dá para arrastar para outra vaga).
Antes de **Iniciar** dá para montar tudo com calma; durante a batalha também dá para jogar cartas.
**Suportes (5, 3 no deck, com recarga):** artilharia, míssil, helicóptero, bombardeio e suprimentos (+recurso, 1 vez
por camada). Mira: toca no campo, ou automático no grupo maior (teclado/controle).
**Zumbis (35):** 30 comuns em ~10 tipos de comportamento (andador, corredor, brutamonte, rastejante, cuspidor que
acerta atrás do muro, explosivo que quebra muro, escudo, escavador, gritador que acelera os outros, cão, blindado,
gigante) com visuais diferentes, + 5 chefes (fases 2, 4, 6, 8 e 10 têm chefe; a 10 é o maior).
**Meta:** moedas por fase e por estrela; caixas (1 por vitória, +1 girando com anúncio, compra com moedas) dão cartas
novas ou cópias que sobem o nível da carta; tela de deck (10 cartas + 3 suportes); mapa com as 10 fases.
**Animações:** recarregar; recuo do tanque e zumbis voando girando; balões de fala de vez em quando (15 idiomas);
cano da metralhadora esquentando; soldados se abaixam com explosão perto, comemoram onda vencida, olham o helicóptero.
**Começo (regra do Poki):** abre direto na fase 1 com tutorial visual (mãozinha na carta e no Iniciar). Fase 1 fácil.
**Controles:** toque/mouse (tocar carta, arrastar esquadrão, arrastar o campo para rolar); teclado (1-0 cartas,
Q W E suportes, Espaço iniciar, setas/A D rolar, Esc pausa); controle (direcional escolhe carta, A joga, X Y B
suportes, gatilhos rolam, Start pausa).
**Medir desde o 1º PFT:** fase/start/complete/fail, camada caída, cartas jogadas, caixa aberta, anúncio da caixa.
