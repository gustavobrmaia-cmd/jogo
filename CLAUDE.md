# CLAUDE.md — Zap Lane (e a base de jogos para o Poki)

Dono brasileiro: responder em português, simples e direto. Objetivo: ter um jogo aprovado no Poki (Player Fit Test e
depois Web Fit Test). Prazo que o dono deu: **30/12/2026** (em 23/12, com o jogo ainda por fazer, já não dá para completar o Web Fit
até lá: ele sozinho leva ~7 dias, e a revisão final mais 1 a 2 semanas).

**Estado (24/12/2026):** Zap Lane v5 pronta e testada (`entregas/zap-lane-v5.zip`): dificuldade no meio da v3 (quase impossível) e da v4 (fácil demais), que se ajusta a quem joga; começa com ação. Da v3: bifurcações em que o jogador escolhe para que lado virar, 6 eventos sorteados, bairro da neve e tela um pouco menos cheia (a v2 tinha trazido polícia, ET, febre, obras e apagão). Falta o dono enviar ao Poki pelo computador.

## O jogo (ideia do dono, 23/12)
Rua infinita vista de cima, tudo em pixel art. O carro vai reto sozinho, em cima da linha do meio de uma rua de duas faixas. **Segurar** (espaço, dedo, mouse,
botão A) solta **2 lasers**, um de cada janela, da **frente ou de trás** (o jogador escolhe e troca na hora: setas ou o botão da esquerda).
- Laser em parede = pontos enquanto acerta; em **cruzamento vazio** = 3x mais. Combo sobe 1 a cada 1,5 s limpo, até x8.
- Laser em pessoa, árvore, objeto ou veículo (andando ou parado) = perde pontos (5 a 40 no nível 1, +10% por nível; depois de 120 s as perdas também crescem com o tempo) e zera o combo.
- (v2, pedido do dono: "mais difícil e legal") Cada bifurcação passada sobe 1 nível. Polícia emparelha e tapa um dos lasers: trocar frente/trás resolve. ET no meio do
  povo: acertar é bom. Combo x8 enche a FEBRE: 6 s em que tudo dá ponto. Ondas (sorteadas): rua livre, rush, multidão, obras (cavaletes em ritmo) e apagão (só faróis).
- (v3, pedido do dono: "bem mais dinâmico com eventos aleatórios no meio do caminho", "em certos momentos escolher pra que direção virar", "um pouco menos
  poluído só um pouco") A cada ~17 s vem uma BIFURCAÇÃO: cruzamento grande com 2 cartões (em pé: esquerda/direita; deitado: em cima/embaixo). Cada lado leva a outro
  bairro com um prêmio até a próxima: pontos x2, ouro, ETs, calma ou perdão (-120 perdidos, só se já perdeu 70; com 200 ou mais perdidos um dos lados é sempre ele, até o nível 6). Sem escolher, segue reto. Eventos, um de cada vez:
  ladrão (segurar o laser nele), patinhos (não atirar), disco voador, tempestade de raios, turbo (pontos x2) e caminhão de mudança (presente sim, caixa não).
- (v4, pedido do dono: "deixar mais fácil porque tá muito difícil quase impossível", "já começar com uma ação") Multas menores e PERDÃO: soltou até 0,12 s depois de o laser encostar, não perde nada
  (ficar apertando sem parar não ganha perdão). Abertura (`abrir` no motor): na 1ª vez o ladrão já está ao lado do carro e emenda no turbo; depois sorteia ladrão, febre ou
  turbo, sem repetir. Nada tira ponto na abertura. Preços da loja subiram porque cada corrida rende umas 5x mais. 
- (v5, o dono sobre a v4: "agora tá muito fácil e demora bastante pra ficar difícil", "balancear direito") A dificuldade anda num relógio próprio (`c.td`, função `ritmo`):
  até 1,6x mais rápido para quem passa 10 s sem perder nada, mais devagar logo depois de errar e perto dos 500. Medir com `ferramentas/sim/curva.js` (% do tempo com algo na
  mira: v3 13% já no começo, v4 só 4% até os 2 min, v5 4% -> 10% -> 14% -> 20%) e `ferramentas/sim/corridas.js` (novato: v3 73 s, v4 320 s, v5 ~180 s).
- Menos poluição: no máximo 2 letreiros junto do carro, "+N" a cada 0,45 s, "COMBO" só em x4/x6/x8, faixa da onda só na 1ª vez da corrida. Não voltar a encher.
- No máximo **5 s sem atirar**: depois o laser **estoura sozinho** e custa 25. É daí que vem o dilema.
- **500 pontos perdidos no total = fim** (por isso apertar sem parar não adianta: dura ~35 s no simulador).
- No fim, pontos viram moedas (1 para 1): 12 carros (só visual, cada um com a cor do seu laser) e 5 poderes com 3 níveis (leva 2).
- Decisões que tomei e o dono pode mudar: o estouro automático, trocar frente/trás durante a corrida, no PC o carro andar para a direita, o nome "Zap Lane",
  continuar uma vez com vídeo (volta com metade dos 500) e dobrar moedas com vídeo.

## Regras de trabalho combinadas com o dono
- Mensagem com "sei lá": NÃO sair fazendo; perguntar ou dar sugestões.
- Commit e push direto no `main` (sem PR). Zip de entrega = conteúdo de `dist/` (cópia em `entregas/` quando pedir).
- Gastar pouco limite: conferir por testes e texto, prints só quando precisar.
- Dizer sempre o que foi testado e o que não foi. Dados pessoais do dono (e-mail etc.) nunca em arquivos nem em serviços de fora.
- Arte: desenhada por código; o dono recusou arte gerada por IA. Sem emoji na interface (ícones desenhados).
- Cara de Poki: sem sangue, ossos ou caveiras, cruz verde (não vermelha), sem símbolos militares ou bandeiras de verdade.
- Outros jogos servem só de inspiração de estilo ou de padrão de tela; não copiar arte nem personagens.
- Trocou de jogo? Sempre nesta ordem: salvar o jogo inteiro numa branch `nome-final`, conferir a branch com um clone, limpar o
  `main` com um commit normal (sem reescrever o histórico) e só então pôr a base.
- Jogos anteriores ficam inteiros em branches: `last-wall-final` (defesa de muralha com zumbis, 16 versões, zips em `entregas/`),
  `robot-clicker-final` (idle/merge, 15 versões),
  `backup-crazy-balls-duel-v23` (duelo), `jogo-do-primata-final` (não é do dono; não mexer).

## Estrutura (JavaScript puro, scripts globais; a ORDEM no index.html importa)
- `index.html`: canvas `#cv` + telas em HTML (`<section class="tela" id="t-...">`): carregando, menu, jogo (HUD e
  botões de frente/trás e poderes), pausa, fim, garagem, habs (poderes), config, confirmar, girar.
- `estilo.css`: tudo medido em `--u` (1% do lado menor da tela). Botão `.premiado` = anúncio (roxo, ícone de vídeo).
- `js/nucleo/`: `config.js` (o que muda por jogo: nome, orientação, lado lógico, ir direto para o jogo), `util.js`
  (limitar, fmt, Avisos = eventos entre módulos), `save.js` (Save.config / Save.dados, à prova de aba anônima),
  `main.js` (fluxo das telas + eventos do Poki + laço com passo fixo de 1/60 s).
- `js/idiomas/`: `idiomas.js` (t("chave", ...), data-t no HTML, trocarIdioma) + `textos/xx.js` (15 idiomas: pt en es
  fr de it nl pl tr ru ro id vi uk ja). Chave nova vai nos 15; `node ferramentas/idiomas.js` confere.
- `js/poki/poki.js`: SDK (regras abaixo). `js/poki/medidas.js`: Game Events de diagnóstico (playtime/30s..60m,
  sessão, aparelho, orientação, idioma; Medidas.marco("nome") para os passos do jogo).
- `js/sistemas/visor.js`: canvas cobrindo a tela; unidades lógicas (lado menor = 720; PC 16:9 = 1280x720);
  `Visor.seguro` = retângulo 16:9 do meio; `Visor.toque/tablet/empe`; orientação obrigatória -> tela "gire".
- `js/sistemas/som.js`: Web Audio, canais música/efeitos, mudo; cala sozinho no anúncio e com a aba escondida.
  Efeitos sintetizados (sem arquivo); `Som.carregar(nome, "som/x.mp3")` para arquivos.
- `js/sistemas/entrada.js`: teclado + mouse + toque (a tela inteira atira + botões na tela) + controle (Gamepad API) viram
  as mesmas ações (cima, baixo, esquerda, direita, confirmar, voltar, pausa, acao1 = atirar, acao2 = frente/trás, hab1, hab2, virarE/virarD = cartões da bifurcação). `Entrada.eixo()`,
  `apertou()` (guardado até o passo de lógica: não se perde em tela de 120 Hz nem em celular lento), `segurando()`, `ponteiro`, `dispositivo`. Desliga durante anúncio. Setas/espaço/roda não rolam a página.
- `js/interface/telas.js`: troca de telas (ir / abrir por cima / voltar), botões `data-acao`, navegação por
  teclado/controle (foco), `Telas.confirmar(texto)`. `config_tela.js`: idioma, volumes, mudo, vibrar.
- `js/jogo/`: `dados.js` (TODOS os números: regras, o que existe na rua, bairros, preços), `motor.js` (regras puras, roda no Node; `piloto` = jogador
  automático do menu e do simulador), `cena.js` (desenho: canvas pequeno ampliado por número inteiro, prédios em perspectiva, partículas, letreiros;
  tela deitada = o mesmo desenho girado 90 graus), `sons.js` (tudo sintetizado, zumbido do laser e música), `jogo.js` (junta tudo: reações a cada evento do
  motor, tutorial, placar, ícones), `telas_jogo.js` (menu, garagem, poderes, fim), `arte/atlas.js` (gerado).
- Bifurcação no motor: `gerarQuadra` (quadra com `fork`), `escolher`, `bifurcar`; eventos: tabela `EV` (cada um com `ini` e `passo`). A curva na cena: 2 "fotos"
  quadradas do mundo (`foto(0)` rua velha, `foto(1)` rua nova) giram em volta do carro (`girando`); encaixa porque o miolo `cruzG_*` é quadrado e igual dos 4 lados.
- `ferramentas/arte/`: os desenhos em Python (`pincel, carros, coisas, cidade, icones`); `npm run arte` gera `img/*.png` e `atlas.js`. Nunca editar o PNG à mão.
- `ferramentas/sim/corridas.js [partidas] [tipo]`: simulador de 7 tipos de jogador, para equilibrar. `ferramentas/testes/regras.js`: cada regra do dono, no motor.
- `ferramentas/`: `construir.js` (dist/ com 1 JS minificado), `idiomas.js` (confere os 15), `testes/base.js` (5 aparelhos + situações
  especiais; `SO="em pé"` roda um só, dá para rodar em paralelo), `pagina.js` (monta a página de teste hospedada para o dono abrir no celular).
- O teste olha sozinho toda tela nova do `index.html`: texto nos 15 idiomas, texto cortado, caixa fora da tela e **botão sem função**
  (`Telas.pontasSoltas()`). Tela nova = `<section class="tela" id="t-x">` + `Telas.registrar("x", {...})`.
- `?menu` no endereço abre no menu.

## Regras do Poki que a base já garante (docs: sdk.poki.com/html5, /new-requirements, /sdk-documentation)
- Ordem: init -> gameLoadingFinished -> gameplayStart SÓ no 1º toque/tecla (nunca no carregamento).
- gameplayStop em pausa, menu, fim, anúncio, aba escondida; start/stop nunca repetidos seguidos.
- commercialBreak SÓ na volta para a gameplay (sair da pausa, jogar de novo, próxima fase): `Poki.voltarAoJogo()`.
  Nunca ao ir para menu/seleção de fase. Sem anúncio na 1ª partida da sessão. Sem timer de anúncio nosso.
- rewardedBreak só por escolha; prêmio só se assistiu; com bloqueador o botão some, sem mensagem nossa.
  Botão premiado: ícone de vídeo, nunca verde, o botão normal junto, do mesmo tamanho ou maior, ao lado/acima.
  Um vídeo por prêmio; nunca exigir vídeo para progredir.
- Durante anúncio: som mudo, entrada desligada, nenhum evento (Game Events esperam numa fila).
- Página de fora não rola (setas, espaço, roda). Aba anônima: joga sem salvar e avisa. Sem pedidos externos
  (tudo dentro do zip; o único script de fora é o SDK). Links externos só com `Poki.abrirLink` (openExternalLink).
- PC: quadro 16:9 (640x360, 836x470, 1031x580). Celular: cobrir a tela toda em pé e/ou deitado (o Poki já põe em
  tela cheia; fullscreen extra é decisão deles caso a caso). Tablet usa controles de celular. Esc pausa.
- Tamanho: ideal até ~5 MB no 1º download e ~8 MB no total; poucos arquivos (o build junta tudo). Base: ~50 KB.
- Antes do PFT: miniatura estática (quadrada, mín. 628x628, até a borda, sem texto, carro padrão, longe do #83FFE7) e 10 vídeos de playtest assistidos. Jogo novo passa antes
  por uma checagem de conteúdo. Passo a passo e textos do formulário: `entregas/ENVIO_POKI.txt`. Guia atual: developers.poki.com/guide/ (adding-your-game, game-thumbnail).
- Para lançar: miniatura estática + animada (1080x1080, 4-6 s, 50 fps, .mp4, sem som, sem cursor).

## Cuidados aprendidos no Zap Lane
- Nunca ler pixels de imagem no jogo (`getImageData`, `toDataURL`): num quadro isolado de outro site o navegador proíbe e o jogo trava no
  carregamento. O que precisar de cor sai pronto de `desenha.py` (`LATERAIS`). O teste "quadro isolado" vigia isso.
- Desenho no canvas: o que pesa é a quantidade de `fillRect`/`drawImage` por quadro (faísca ponto a ponto e anel de pontinhos custaram metade da velocidade;
  risco em poucos pedaços e anel com `arc` resolveram). Para achar o vilão, ligar e desligar cada efeito na MESMA cena parada: rodadas diferentes variam 2x.
- Música sintetizada: montar em partes (4 trechos levam ~4 s num processador comum; inteira levava ~9 s).

## Fazer uma versão nova
1. Mexer; números só em `dados.js` (depois rodar o simulador). 2. Texto novo nos 15 idiomas (`npm run idiomas`). 3. `npm test`, `npm run construir`, a bateria
   de novo no `dist` (um aparelho por processo, em paralelo) e o zip: `cd dist && zip -r ../entregas/zap-lane-vN.zip .` (`index.html` na raiz do zip).
4. O envio ao Poki só funciona pelo computador. Para começar outro jogo: a base limpa é o commit `a0f29f4`.

## Lições dos jogos anteriores (o que os dados mostraram)
- **Crazy Balls (duelo):** PFT até 3m15; Web Fit 3:23 (gênero pedia ~5:46). Duelo tem partida curta: teto baixo.
- **Robot Clicker (idle/merge):** PFT 3m03 a 5m21 (a mesma v13 fez 3m25 de manhã e 5m21 às 17h); patamar real
  ~4-4,5 min no PFT. Web Fits: 5:12 (v10), **7:14** (v14, mínimo ~6:51, mesmo assim recusado, o Poki não explicou),
  6:10 (v14 de novo) e v15 recusado. Conversão ~82% (mínimo ~72%), 89% de likes, CTR 0,95%. No idle o Web Fit deu
  ~1,5x o PFT. Várias versões de ajuste melhoraram o funil (tutorial, renascer) mas NÃO o tempo: o gênero/ideia
  define o teto; polimento mexe pouco.
- **Last Wall (defesa de muralha/RTS de lado com cartas):** 16 versões em 5 dias (17 a 21/12). O dono enviou a v16 e desistiu em 23/12, sem nenhum
  resultado de teste: **não há número de jogador**. Lições de trabalho: (1) mandar um protótipo ao PFT cedo, antes de polir 16 vezes; (2) quem
  chega precisa ver o menu depois da 1ª partida (o dono reclamou que nunca o via); (3) "só defender" sem objetivo claro cansa: o jogador
  precisa saber o que atacar; (4) a v16 foi com um botão "Online" que não fazia nada: agora o teste pega isso.
- O mínimo do Web Fit é por gênero (duelo ~5:46, idle ~6:43-6:51) e passar dele não garante (revisão humana).
- Horário pesa ±20 s a ±2 min no PFT; 17-18h (Brasília) costuma dar mais. Não parar teste no meio.
- O Poki diz: jogos que dão certo têm 5+ min (10+ em gestão/simulação); ação constante ganha de espera; ciclos de
  ~3 min; ~1 h de conteúdo; dificuldade sem paredões; poucas telas antes de jogar; tutorial visual.
- Processo para o próximo: protótipo simples em poucos dias, com Game Events desde o começo, 2-3 PFTs; se a curva
  de quem continua (1/3/5/10 min) não for bem melhor que a do Robot Clicker (58/32/21/10%), trocar de ideia cedo.
- Estimar a média pelos marcos playtime/<tempo>: área da curva de "ainda jogando" (bateu com os resultados reais).

## Pendências
1. Em 24/12/2026 a v3 já está no Poki, na checagem de conteúdo. Plano do dono: aprovada, ele sobe a v5 e faz o playtest e o PFT com ela (capa e textos entram antes do PFT). Ele jogou a v5 e aprovou a dificuldade ("Ficou no ponto"): não mexer no equilíbrio sem ele pedir ou sem dados do PFT.
2. Enviar ao Poki pelo computador e fazer o 1º PFT cedo, antes de polir mais. Olhar `playtime/*`, `milestone/tutorial-ok`, `por-um-triz`, `combo-max`, `bairro-*`, `virou`, `rota-*`, `evento-*`,
   `comprou-carro` e `comprou-habilidade`.
3. Miniatura animada (1080x1080) só para o lançamento. A estática já existe (`entregas/capa-zap-lane.png`, feita por `ferramentas/arte/capa.py`): o Poki a EXIGE antes do 1º PFT.
