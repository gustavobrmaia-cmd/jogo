# CLAUDE.md — Base de jogo para o Poki

Dono brasileiro: responder em português, simples e direto. Objetivo: ter um jogo aprovado no Poki (Player Fit Test e
depois Web Fit Test). Prazo que o dono deu: **30/12/2026** (em 23/12, com o jogo ainda por fazer, já não dá para completar o Web Fit
até lá: ele sozinho leva ~7 dias, e a revisão final mais 1 a 2 semanas).

**Estado (23/12/2026):** o `main` tem só esta base, testada. A ideia do próximo jogo é do dono e ele vai contar; não inventar outra.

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
  controles de toque), pausa, fim, config, confirmar, girar.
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
- `js/sistemas/entrada.js`: teclado + mouse + toque (joystick e botões A/B na tela) + controle (Gamepad API) viram
  as mesmas ações (cima, baixo, esquerda, direita, confirmar, voltar, pausa, acao1, acao2). `Entrada.eixo()`,
  `apertou()` (guardado até o passo de lógica: não se perde em tela de 120 Hz nem em celular lento), `segurando()`, `ponteiro`, `dispositivo`. Desliga durante anúncio. Setas/espaço/roda não rolam a página.
- `js/interface/telas.js`: troca de telas (ir / abrir por cima / voltar), botões `data-acao`, navegação por
  teclado/controle (foco), `Telas.confirmar(texto)`. `config_tela.js`: idioma, volumes, mudo, vibrar, controles.
- `js/jogo/jogo.js`: JOGO DE EXEMPLO (pegar estrelas, fugir de bolas) só para provar a base. Trocar pela ideia nova
  mantendo a interface: carregar(progresso), nova(), passo(dt), desenhar(ctx), reviver(), vivo, pontos,
  podeReviver; avisa "pontos" e "fimDeJogo".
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
- Para lançar: miniatura estática + animada (1080x1080, 4-6 s, 50 fps, .mp4, sem som, sem cursor).

## Como começar um jogo novo nesta base
1. `js/nucleo/config.js`: nome, orientação, irDiretoParaJogo. 2. Trocar `js/jogo/jogo.js` (mesma interface).
3. Textos novos nos 15 idiomas (`npm run idiomas`). 4. Teclas/botões: TECLAS e BOTOES_CONTROLE em entrada.js;
   botões de toque em index.html (#botoesToque). 5. `npm test` (idiomas + teste no navegador), `npm run construir`, a bateria de novo no `dist` e o zip:
   `cd dist && zip -r ../entregas/nome-v1.zip .` (o `index.html` tem que ficar na raiz do zip). O envio ao Poki só funciona pelo computador.
6. Medidas.marco() nos passos importantes (tutorial, 1ª vitória, fase 2...) desde o 1º PFT.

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
1. O dono contar a ideia do próximo jogo. Antes de programar: conferir com `PESQUISA_POKI.md` (gênero, virada própria, celular em pé).
2. Protótipo simples em cima desta base, com `Medidas.marco()` desde o começo, e o 1º PFT o quanto antes.
