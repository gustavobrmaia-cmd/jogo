# CLAUDE.md — Base de jogo para o Poki

Dono brasileiro: responder em português, simples e direto. Objetivo: ter um jogo aprovado no Poki (Player Fit Test e
depois Web Fit Test). Prazo que o dono deu: **30/12/2026**.

## Regras de trabalho combinadas com o dono
- Mensagem com "sei lá": NÃO sair fazendo; perguntar ou dar sugestões.
- Commit e push direto no `main` (sem PR). Zip de entrega = conteúdo de `dist/` (cópia em `entregas/` quando pedir).
- Gastar pouco limite: conferir por testes e texto, prints só quando precisar.
- Jogos anteriores ficam inteiros em branches: `robot-clicker-final` (idle/merge, 15 versões),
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
  `apertou()`, `segurando()`, `ponteiro`, `dispositivo`. Desliga durante anúncio. Setas/espaço/roda não rolam a página.
- `js/interface/telas.js`: troca de telas (ir / abrir por cima / voltar), botões `data-acao`, navegação por
  teclado/controle (foco), `Telas.confirmar(texto)`. `config_tela.js`: idioma, volumes, mudo, vibrar, controles.
- `js/jogo/jogo.js`: JOGO DE EXEMPLO (pegar estrelas, fugir de bolas) só para provar a base. Trocar pela ideia nova
  mantendo a interface: carregar(progresso), nova(), passo(dt), desenhar(ctx), reviver(), vivo, pontos,
  podeReviver; avisa "pontos" e "fimDeJogo".
- `ferramentas/`: `construir.js` (dist/ com 1 JS minificado), `idiomas.js` (confere os 15), `testes/base.js`.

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
   botões de toque em index.html (#botoesToque). 5. `npm test` (idiomas + teste no navegador) e `npm run construir`.
6. Medidas.marco() nos passos importantes (tutorial, 1ª vitória, fase 2...) desde o 1º PFT.

## Lições dos 3 jogos (o que os dados mostraram)
- **Crazy Balls (duelo):** PFT até 3m15; Web Fit 3:23 (gênero pedia ~5:46). Duelo tem partida curta: teto baixo.
- **Robot Clicker (idle/merge):** PFT 3m03 a 5m21 (a mesma v13 fez 3m25 de manhã e 5m21 às 17h); patamar real
  ~4-4,5 min no PFT. Web Fits: 5:12 (v10), **7:14** (v14, mínimo ~6:51, mesmo assim recusado, o Poki não explicou),
  6:10 (v14 de novo) e v15 recusado. Conversão ~82% (mínimo ~72%), 89% de likes, CTR 0,95%. No idle o Web Fit deu
  ~1,5x o PFT. Várias versões de ajuste melhoraram o funil (tutorial, renascer) mas NÃO o tempo: o gênero/ideia
  define o teto; polimento mexe pouco.
- O mínimo do Web Fit é por gênero (duelo ~5:46, idle ~6:43-6:51) e passar dele não garante (revisão humana).
- Horário pesa ±20 s a ±2 min no PFT; 17-18h (Brasília) costuma dar mais. Não parar teste no meio.
- O Poki diz: jogos que dão certo têm 5+ min (10+ em gestão/simulação); ação constante ganha de espera; ciclos de
  ~3 min; ~1 h de conteúdo; dificuldade sem paredões; poucas telas antes de jogar; tutorial visual.
- Processo para o próximo: protótipo simples em poucos dias, com Game Events desde o começo, 2-3 PFTs; se a curva
  de quem continua (1/3/5/10 min) não for bem melhor que a do Robot Clicker (58/32/21/10%), trocar de ideia cedo.
- Estimar a média pelos marcos playtime/<tempo>: área da curva de "ainda jogando" (bateu com os resultados reais).

## Pesquisa sobre o Poki (dez/2026): `PESQUISA_POKI.md`
- Revisão final pode recusar mesmo com métricas boas: falta de originalidade/capricho ("parece feito por ferramenta
  ou montado às pressas"), conteúdo, ou **portfólio já coberto** (jogo parecido com os que o Poki já tem).
- Arte clara e colorida se destaca; pixel art e cores escuras têm mais dificuldade. Celular em pé é obrigatório
  (o QA testa). Mirar 65%+ de conversão e 5+ min (10+ em gestão/simulação).
- Prazos: PFT ~5 h; Web Fit ~7 dias; revisão final 1-2 semanas; lançamento 2-3 meses depois do acordo.

## Pendências
- A ideia do 4º jogo: o dono ainda vai decidir (a base está pronta para receber qualquer uma).

## JOGO 4: Last Wall (Última Muralha) — defesa contra hordas, de lado, com cartas

- **Arte**: pixel art estilizada "neo-noir" (cabeças redondas, cores vivas), desenhada por código em Python — nada de arte feita por IA.
  `python3 ferramentas/arte/atlas.py` (~4 min; precisa de Pillow e numpy) gera `img/atlas0.png`, `img/cena/*.png` e `js/jogo/arte/atlas.js`.
  Depois dele, rode `python3 ferramentas/arte/atlas_novo.py` (põe os desenhos definitivos e enxuga a folha antiga).
  Regras para o Poki: sem sangue (gosma verde), sem costela à mostra, cruz verde (não vermelha), sem estrelas/bandeiras/insígnias.
- **Motor** (`js/jogo/motor/batalha.js`): combate em 1 dimensão (x). Cada vaga tem 2 faixas de profundidade (0 = longe, 1 = perto) só para
  caber dois esquadrões no mesmo x (o "2.5D"); as duas fileiras ficam desencontradas (`desloc`). Zumbis entram a `MUNDO.entrada` do muro da
  frente e ninguém atira antes de `MUNDO.vista` (tudo acontece na tela). **Hordas**: o fim de `fases.js` multiplica a quantidade por 1,5 e
  `MUNDO.vidaZumbi` enfraquece cada um. **Morteiro do comandante** (`atirarMorteiro`): o jogador toca no campo e a granada cai ali
  (recarga em `MUNDO.morteiro`); Espaço/Enter/botão A atiram no maior grupo.
- **Desenho** (`js/jogo/arte/cena.js`): 1 unidade do mundo = 1 pixel de arte; vista de 310 px de altura (deitado) ou 360 de largura (em pé):
  de perto, com os bonecos grandes. Desenhada num canvas pequeno em múltiplo inteiro e esticada para a tela.
- **A base** (`ferramentas/arte/fortaleza.py`): fábrica de processamento (funil -> esteira -> prensa hidráulica -> barras), o bunker em corte
  (`img/cena/bunker.png`: gerador, dormitório, comando, depósito e 4 galpões de fábrica, do x 150 ao 1380), QG, torres com holofote, tendas,
  caixas, antena e o morteiro. `montarBase(cfg)` em `cena.js` monta a lista `BASE` (onde cada construção fica) com o que o jogador escolheu. Fora do bunker o subsolo é a mina velha (`cenario.chao`).
- **Fluxo** (`js/nucleo/main.js`): menu (a fase atual de fundo, com um esquadrão de guarda) -> Jogar -> batalha -> resultado -> caixa de cartas -> próxima fase.
  Mapa e cartas pelo menu. A 1ª batalha da sessão entra sem anúncio.
- **Interface em pixel** (`estilo.css`): fonte Jersey 15 (latim) e Pixelify Sans (cirílico), as duas OFL e dentro de `fonte/`; vietnamita e japonês usam a
  fonte do sistema. Cantos em degrau (`--canto`). Os dígitos da Pixelify são ruins de ler (5 parece S): por isso o latim é Jersey.
- **Muro com volume**: `volume()` em `ferramentas/arte/atlas.py` repete a face do muro em fileiras até o fundo da rua (cada uma mais apagada). **Balas**: `bala()` em `cena.js` (só visual; o dano é do motor).
- **Clima e luz** (`CLIMAS` em `cena.js`; `CLIMA_FASE` em `fases.js` diz o de cada fase): tarde, ocaso, noite, chuva, névoa, tempestade (raios), breu,
  tóxico, garoa e lua vermelha. Cada clima tem o seu céu (`ferramentas/arte/cenario.py` -> `img/cena/ceu*.png`), tinge a cidade de longe, acende
  janelas e neons (`*_e.png` = só o que brilha, somado por cima) e escurece a rua com um **véu que as luzes furam** (`escurecer`): postes, holofotes
  do muro, tiros e explosões clareiam de verdade. São DUAS telas: `telaF` (céu e cidade) e `tela` (rua, tropa, zumbis: só esta leva o véu).
  Efeito que brilha é desenhado depois do véu (`efeitos(dt, true)`); o resto, antes. Clima novo = uma linha em `CLIMAS`.
- **CENÁRIOS POR FASE** (v13; `CENARIO_FASE` em `fases.js` -> `FASES[n].cenario`; código na seção "CENÁRIO DA FASE" de `cena.js`): cada fase
  tem o seu fundo, numa pasta `img/cena/<id>/` com 11 PNG de paleta: `longe`, `meio`, `perto0..2` (cada um com a versão acesa `_e`) e `rua`
  (640x84, colada por cima do chão padrão: a mina e o bunker não mudam). Fases 1 a 10: suburbio, centro, industria, porto, parque, viaduto,
  estacao, usina, hospital, colmeia. O céu e o clima continuam sendo os da fase; o custo por quadro é o mesmo (mesmas camadas).
  - **Carregamento**: SÓ o cenário da fase da vez é baixado (o da fase do menu vem junto com o carregamento inicial, sem segurar o jogo mais
    que 5 s). Enquanto não chega, ou se UM arquivo falhar, vale a **cidade padrão** (`img/cena/longe|meio|perto*|chao.png`) — nunca fundo
    preto; quando chega com a fase já na tela, entra em meio segundo. Na vitória o da próxima fase já começa a baixar. Na memória ficam no
    máximo dois (o da tela e um de reserva: o anterior ou o próximo). Humanos x Zumbis usa a
    cidade padrão. `Cena.cenario()` diz o que está na tela; `Cena.prepararCenario(id)` baixa um antes da hora (ex.: ao escolher a fase no mapa).
  - **Desenho**: `python3 ferramentas/arte/cenarios.py [ids] [--folha saida.png]` (uns 25 s) regrava as pastas. Cada cenário = 3 funções
    (`longe_<id>`, `meio_<id>`, `perto_<id>`) + um trecho em `rua()`. Regras: mesmas cores de base da cidade padrão (`PL`, `PM`, `PP`: o clima
    tinge por cima); os postes ficam nos lugares de `ATLAS.cena.postes` (`postes_da_rua`: é lá que o jogo acende a luz); só as cores de `LUZES`
    viram luz na versão `_e` (amarelo de aviso e branco NÃO acendem); nada de verde vivo no chão da rua (confunde com o ácido dos zumbis);
    sem sangue, ossos, bandeiras, estrelas ou insígnias; cruz de saúde só verde. Em tela deitada só aparecem os ~106 px de baixo de cada
    camada (o que for mais alto só se vê no celular em pé). Cenário novo = as 3 funções, o id em `TEMAS` e em `CENARIO_FASE`.
  - **Peso**: os 10 somam ~630 KB (35 a 113 KB cada); o 1º carregamento cresce só o da fase da vez. `CENARIOS[id].poste` (em `fases.js`) troca
    a cor da luz dos postes. Fotos: `node ferramentas/gravar/cenarios.js <pc|pe> [dist]` + `python3 ferramentas/gravar/folha_cenarios.py`.
    Testes: bloco "cenários por fase" em `ferramentas/testes/base.js` (cada fase com o seu, todos diferentes, falta de arquivo cai na padrão).
- **Impacto**: explosão arremessa quem morreu (`lanca` no evento `morte`) e empurra quem sobrou (`MUNDO.tranco`), deixa o chão queimado; o minério
  do zumbi voa até o contador; **sequência de abates** (`B.combo`, marcos em `MUNDO.combo`) dá bônus de minério; câmera lenta (`B.lento`) quando
  cai um chefe e o último zumbi; faixa de VITÓRIA/DERROTA com confete.
- **Música** (`js/jogo/musica.js`, refeita na v13): feita na hora, sem arquivo — três peças em ré menor escritas nota a nota ("menu" = cordas,
  baixo e piano elétrico; "batalha" = marcha com staccato de cordas, tímpano, caixa e tema na trompa; "chefe" = a mesma orquestra mais rápida e
  escura). As camadas entram conforme a onda (`trilha()` no `jogo.js`). Timbres suaves e com sala (nada de onda quadrada crua nem eco); sai pelo
  canal de música do `Som`. **Ninguém aqui ouve**: `node ferramentas/som/medir.js [arquivo] [--wav pasta]` renderiza cada peça e dá pico, volume
  médio, estouros e brilho (alvo: médio entre -20 e -17 dB, pico < 0,9, zero estouros, menos da metade da energia abaixo de 200 Hz).
- **Mapa**: virou a trilha das fases na v14 (ver "MENU, TRILHA, FICHA DA FASE..." mais abaixo).
- **Humanos x Zumbis (versus)**: `js/jogo/dados/horda.js` (cartas da horda e números em `VERSUS`), robôs dos dois lados em `js/jogo/motor/ia.js`.
  Contra o computador ou 2 jogadores no mesmo aparelho. Falta o online (rede do Poki).
- **Começo direto e peso do jogador** (v10): quem nunca venceu cai direto na batalha da fase 1 (`?menu` na URL abre o menu); a campanha já
  começa em batalha com um esquadrão de guarda de graça (`Batalha.guarnecer`) e o 1º zumbi em `MUNDO.primeiraOnda` s. **Fogo total**
  (`MUNDO.furia`, botão/tecla G): enche com abates (os do morteiro valem muito mais) e acelera tiro, recarga e morteiro por uns segundos.
  **Barras de ouro** (`MUNDO.coleta`, toque na fábrica ou tecla C). Muros desenhados em `ferramentas/arte/muro.py`.
- **RTS DE LADO** (v11, só na campanha; números em `MUNDO.campo`, motor na seção "RTS DE LADO" de `batalha.js`):
  - A horda sai dos **ninhos** (`B.ninhos`, 1 a 3 por fase em `campo.porFase`, bem depois do 1º muro). Zumbi novo nasce na boca do ninho vivo
    mais à frente (`saidaX`). Ninho derrubado cancela a parte dele do que falta da horda (chefes sempre vêm), paga minério e enche o Fogo
    total; o último ninho acaba com a horda. Ele se defende: cospe em quem chega e solta um enxame a cada terço de vida. Só defender o muro
    continua vencendo a fase (o ninho é o jeito de ganhar mais rápido).
  - **Ordens**: arrastar um esquadrão para a frente do muro = `Batalha.ordenar` (vai para o ponto e fica; `e.ordem = "ponto"`); botão
    ATACAR/RECUAR (tecla T) = `Batalha.mudarPostura` (todo mundo que anda: `"atacar"` marcha até ter alvo, `"casa"` volta para as vagas).
    Quem anda: soldado e veículo (`movel`); metralhadora do muro, arame e mina ficam. No ataque a infantaria anda atrás do blindado
    (`marchar`) e ninguém atravessa zumbi (`barreira`) nem passa do ninho da frente (`limiteAvanco`). Arma pesada (`SITIO`: canhão, foguete,
    granada, salva) bate no ninho sempre que não tem zumbi colado; as outras, só sem zumbi na mira. Cada um enxerga `MUNDO.vista` a partir
    de onde está (`vistaDe`), e o morteiro alcança até onde a tropa ou um posto tomado enxerga (`alcanceMorteiro`).
  - **Postos avançados** (`B.postos`, um antes de cada ninho): tropa em cima por `campo.posto.tempo` s toma; rende minério e estende o
    morteiro; zumbi sozinho nele retoma.
  - **Tela**: `campo()` e `minimapa()` em `cena.js` (o minimapa fica abaixo da barra das ondas; tocar nele leva a câmera: `mapaEm`/`verMapa`);
    a câmera segue a tropa que saiu. Desenhos em `ferramentas/arte/ninho.py` (`ninho_0..2`, `ninho_m`, `posto_0/1`).
    O HUD só recebe toque nos botões (`#hud button`): perto dos contadores o toque vai para o jogo.
  - **Simulador**: `node ferramentas/sim/fases.js --ataca` (robô que sai quando o campo esvazia e volta se apanha), `--ataca sempre`,
    `--detalhe`, `--rastro`, `--mundo campo.vidaNinho=7000,...` (troca números só na rodada). Meta: defendendo vence tudo; atacando derruba
    ninho na maioria das fases; atacar sem pensar custa tropa nas fases finais. Humanos x Zumbis não tem nada disso.
- **HORDA SEM FIM e TRÉGUA** (v12; números em `MUNDO.campo.semFim`, `tregua`, `aperto`, `vidaFase`): enquanto houver ninho vivo a horda
  não acaba. Quando a fila fica sem zumbi comum, `ondaSemFim()` cola outra onda (cópia das duas últimas da fase, sem chefe; começa em
  `inicio` do tamanho e cresce `cresce` a cada uma; `alivio` a menos por ninho derrubado; zumbi dela tem `z.extra` e paga `premio` do minério).
  Vitória continua sendo "fila vazia e campo vazio", o que só acontece depois do último ninho: **só defender nunca vence**. Ritmo: onda
  saiu inteira e ainda tem zumbi vivo -> a seguinte fica segurada (até `aperto` s); campo limpo -> evento `campoLimpo` e a seguinte vem em
  exatos `tregua` s (`B.limpo`, `B.proxima`; a contagem aparece junto do minimapa). A barra de cima mostra ninhos derrubados (`x/y`).
  Vida do ninho = `vidaNinho x vidaFase[fase]` (x `1 + cresce` a cada ninho): é o botão de dificuldade de cada fase no simulador.
  Simulador: o robô ataca quando o campo limpa (`--defende` só segura o muro e nunca vence; `--sai`, `--saiz`, `--voltaz` afinam o robô).
- **FORMAÇÕES** (v12; `MUNDO.forma`, `Progresso.d.formas` + `d.forma`): cada carta que anda tem `[fileira, faixa]` (fileira 0 = vanguarda
  ... 3 = retaguarda). 3 formações salvas, editadas na tela `forma` (abre pelas Cartas e pela Pausa; toca na peça e depois na casa);
  na batalha o botão `#btnForma` / tecla Y passa para a próxima. No motor: `definirFormacao(mapa, n)`, `fileiraDe(e)`, e `marchar()` não
  deixa ninguém passar da fileira da frente (fica `forma.passo` atrás do líder dela; médico nunca puxa a fila). Quem vem atrás enxerga
  pelo olho de quem está na frente (`B.olho`, `vistaDe`, até `forma.cobre`). Versus não tem formação.
- **Efeitos** (v12, tudo em `cena.js`): `brilho()` é o halo de luz (a cena encolhida, multiplicada por ela mesma e somada por cima em dois
  tamanhos); aparelho lento desliga primeiro o brilho (`QL.semBrilho`) e só depois perde nitidez. `explodir()` monta a explosão em
  camadas (clarão `flash`, bola de fogo, onda de choque `anel`, brasas com rastro, estilhaços com fumaça, chão ardendo `arde`); `gat` é um
  gatilho com atraso (efeito com `t` negativo ainda não começou). Toda luz forte perto da rua também acende o asfalto (`desenharLuzes`).
  De noite, zumbi e tropa abrem o véu do escuro em volta (`foco`) e o zumbi tem uma poça de luz verde. Clarões ao longe no fundo (`longe`).
  Na vitória a câmera fica onde o último ninho caiu e estouram fogos. Para gravar com o brilho ligado num navegador de teste (que é
  lento): `Cena.qualidade.fixo = true; Cena.qualidade.semBrilho = false`.
- **DEFESA DAS FÁBRICAS** (v13; `MUNDO.guarda` e `MUNDO.galeria`): contra os cavadores há duas coisas. **Sentinela** (`Batalha.comprarGuarda()`, SÓ NA CAMPANHA: no Humanos x Zumbis não há sentinela nem carga (`portaGaleria()` devolve null e some tudo: botão, luzes, toque). Motivo medido no simulador (`--versus`): com a defesa os humanos venciam 98% no difícil x difícil (antes 63%), porque a toupeira é a arma da horda contra as fábricas; sem ela voltou a 68% / 30% / 10% (nv2×nv2 / nv1×nv1 / nv1×nv2).
  botão `#btnGuarda`, tecla Z; 250/400/550, até 3): arma automática na boca do túnel, à frente da fábrica viva mais avançada
  (`portaGaleria()`; se a fábrica cai, recuam para a seguinte); atira só em quem está cavando e não pode ser destruída. **Carga do túnel**
  (`Batalha.detonar(x)`, toque no túnel = `Cena.galeriaEm`, tecla X ou botão 2 do controle sem lugar = no cavador mais perto): explosão só no
  túnel, de graça, recarga própria (`B.galeria.cd`; as luzes âmbar do teto apagam enquanto recarrega); o abate conta como do jogador. As duas
  crescem com a força da fase, como o morteiro. No celular em pé os botões Formação/Atacar/Fogo total ficam numa fileira DENTRO do painel
  (antes cobriam o túnel). Dicas `guia_cavador` e `guia_sentinela`. Os robôs (simulador e computador) usam as duas; `--semtunel` desliga.
- **ATRÁS DA LINHA** (v13): zumbi que vai parar atrás do muro da frente (saiu do túnel, foi arremessado pelo colosso ou jogado por explosão)
  vira `costas`: caça os soldados que estiverem atrás do muro e, sem ninguém, bate no muro da frente pelas costas. Antes ele andava para
  sempre rumo à base e a batalha nunca acabava (o simulador achou: fase 10 do robô fraco travava em 15 min).
- **NINHOS E RITMO** (v13): `vidaNinho` caiu de 9000 para 5000 (o jogador achou os ninhos demorados). No simulador o robô fraco passou de
  25/33/17% para 100/100/69% nas fases 5/7/9; o robô normal fecha as fases em 0m43 a 3m00.
- **MENU NO CAMINHO** (v13): a 1ª visita ainda cai direto na batalha, mas depois de cada batalha a caixa volta para o MENU (`seguir`), nunca
  direto para a fase seguinte; o Jogar de lá já mostra a próxima fase. Avisos de novidade (`.btn.aviso`, bolinha que pisca): no botão Cartas
  quando a caixa trouxe carta/cópia (`novidade.deck` no `main.js`) e no botão Base quando as moedas dão para comprar algo.
- **PAINEL EM PÉ** (v13): em pé os botões de comando (formação, Atacar/Recuar, Fogo total) ficam numa fileira DENTRO do painel (nada por cima do túnel) e a unidade do painel é `--u: min(1vmin, .55vh)`: no tablet em pé (820x1180) o painel passava da metade da tela e escondia o túnel; o teste exige campo >= 55% da tela e o cavador sem nada por cima em todos os aparelhos.
- **MENU, TRILHA, FICHA DA FASE, CARTAS e FICHA DA CARTA** (v14, `telas_jogo.js` + `main.js` + bloco "v14" no fim do `estilo.css`):
  - **Ícones em pixel sem arquivo**: `js/interface/pix.js` (`Pix.icone(nome)` desenha uma grade 11x11 de letras num canvas; `Pix.ameaca(id)`
    é o selo colorido de cada tipo de ameaça). Para um ícone novo: mais uma grade em `pix.js` (as 11 linhas têm de ter 11 letras).
  - **Menu**: barra de cima (moedas, estrelas, engrenagem), logo letra por letra (`#menuLogo`, refeito só quando o texto muda), botão Jogar
    com o lugar da fase da vez (`#menuCena`), nome e ameaças, a trilha em miniatura (`#menuPips`), o prêmio garantido e a barra de baixo
    (`#menuDoca`: Mapa, Cartas, Base, Missões, Modos). A cena do menu sobe para não ficar atrás da barra (`hp` no `desenhar` do `jogo.js`).
  - **Trilha** (`#t-mapa`): 20 trechos (`.trecho`, fundo = céu do clima + cidade do cenário), cada um com o botão `.no` (feita / atual /
    trancada; a trancada é `disabled`). A linha é um SVG (`linhaTrilha`) refeito ao redimensionar; deitado rola de lado, em pé rola de baixo
    para cima. Tocar numa fase aberta abre a FICHA (`Telas.abrir("ficha", { fase })`), não a batalha; o Jogar do menu continua direto.
  - **Ficha da fase** (`#t-ficha`): ameaças (`ameacasDaFase(f)`; moldura vermelha = o deck não tem resposta), quem vem (até 7 retratos),
    o deck do jogador (tique verde na carta forte contra alguma ameaça da fase) e o prêmio. Botões: Voltar, Cartas, Jogar.
  - **Cartas** (`#t-deck`): deck de batalha em cima (`Progresso.DECK_MAX` = 8 lugares + `SUP_MAX` = 3, vagos pontilhados), coleção embaixo
    (o que não está no deck; trancadas por último), custo médio e a cobertura das 8 ameaças. Tocar em qualquer carta abre a FICHA DA CARTA
    (`#t-carta`: nível, cópias, números, "forte contra", Usar / Tirar). Deck cheio + Usar = modo de troca (`trocaDeck` no `main.js`):
    volta para as cartas e o toque numa carta do deck troca (`Progresso.trocarDeck/trocarSuporte`).
  - **Resposta certa na batalha**: a carta/suporte forte contra o que está em campo agora ganha a classe `.boa` (seta verde); o enxame
    comum não conta. Fica no HUD do `jogo.js` (3 vezes por segundo), só lê `z.d.ameaca` e `CARTA[id].forte`.
  - As caixas são telas separadas (não janelas por cima) porque o foco de teclado/controle anda por todos os botões da tela ativa.
  - `.caixa` tem `max-width: 90u`: caixa mais larga precisa do próprio `max-width` (a ficha e as cartas têm). No tablet em pé a tela de
    cartas usa `--u: min(1vmin, .52vh)` para caber sem rolar. O teste exige as duas caixas sem rolagem nos 5 aparelhos.
- **Fotos e GIFs** (`ferramentas/gravar/`, saída em `ferramentas/gravar/saida/`, fora do git): `node ferramentas/gravar/fotos.js <pc|pe> [dist]`
  tira foto de todas as telas; `node ferramentas/gravar/gif.js <defesa|ataque|fogo|ninho> <pc|pe> <seg> <fps> [dist]` (variável `FASE`)
  grava quadros com o relógio da página na mão (`page.clock`, instalado ANTES de abrir a página: cada quadro vale 1/fps de jogo, então o
  GIF sai no ritmo real); `python3 ferramentas/gravar/gif.py <pasta> <saida.gif> <largura> <fps>` monta o GIF e uma folha de quadros.
- **Mecânicas de detalhe** (pedido do dono; testes em `ferramentas/testes/mecanicas.js`):
  - **Metralhadora** = defesa automática **no alto do muro** (`lugar: "topo"`, 2 por muro, sem soldado): não recarrega, o cano esquenta
    (`calor/esfria/superaquece`), a ponta fica em brasa e ela para até esfriar. Zumbi não alcança; cai junto com o muro. Um toque na carta já monta.
  - **Soldados** têm pente e recarregam; **fuzileiros jogam granada** (`arma.granada`). Granada, mina e canhão **arremessam** os zumbis vivos (`empurra`).
  - **Arame** deitado ao longo da rua (2 rolos): freia, arranha e vai se gastando. **Artilharia**: aviso do rádio e depois os obuses caem um a um.
  - **Tanque**: depois do tiro o cano fumega (`m.fumaca`), o estojo sai e a culatra fecha (`recargaTanque`) antes do próximo.
  - **Muro caiu**: os soldados de trás dele FICAM (`e.cercado`) e a horda passa por cima (`atropelar`: nuvem de poeira, sem mostrar direito);
    veículos recuam. Arrastar o esquadrão para trás do muro novo salva.
- **Arte definitiva**: `ferramentas/arte/boneco.py` (formas em pixel + sombreado em 4 tons), `soldado.py` (as 6 tropas a pé: colete, bolsos,
  boca que mexe, recarga, granada), `zumbi.py` (os 35 zumbis: lê `js/jogo/dados/zumbis.js`), `veiculo.py` (jipe, tanque, lança-mísseis,
  blindado, torreta do chão e mina), `apoio.py` (helicóptero, bombardeiro, projéteis, caixa), `efeitos.py` (explosões, fumaça, gosma, chamas), `quartel.py` (construções da base em 4 pinturas), `defesas_novas.py` (metralhadora do muro, arame). Contorno cinza-escuro, sem luz de borda.
  `python3 ferramentas/arte/atlas_novo.py` (~40 s) gera `img/atlas1.png` (tropas, veículos, defesas), `img/atlas2.png` (zumbis), `img/atlas3.png` (efeitos) e
  `js/jogo/arte/atlas_novo.js`, que SOMA quadros ao ATLAS (os de mesmo nome substituem os antigos) sem refazer a folha antiga.
  - Soldados: quadros `n_<carta>_...`, pontos em `ATLAS.soldado`, desenho em `soldadoNovo` (`cena.js`). Carta nova: classe em `soldado.py` + `SOLDADOS`.
  - Zumbis: `<id>_a0..` (andar), `<id>_b0/b1` (bater) e `<id>_c0..c4` (cair de costas quando morre: pose `cai` em `zumbi.py`; a cena mostra
    no efeito `corpo`, que dura `QUEDA` s caindo e depois fica no chão e some); `ATLAS.zumbi[id]` = [altura, x e y dos olhos]. Folha de conferência
    (`CAI=1` na frente mostra a queda):
    `K=2 COLS=3 python3 ferramentas/arte/zumbi.py saida.png z_civil ...`.
  - Veículos em camadas: `nv_<id>_r0..r3` (rodas/lagartas girando), `_c` (corpo), `_a` (arma, recua no tiro); `ATLAS.veiculo[id]` tem a boca
    do cano, o coice e o tamanho; desenho em `veiculoNovo`/`torretaChao` (`cena.js`). Se mudar a boca do tanque ou do lança-mísseis no desenho,
    acertar `boca` em `js/jogo/dados/cartas.js` (de onde o projétil sai; altura no mundo = pixels / 0,45). Conferir: `python3 ferramentas/arte/veiculo.py saida.png`.
  - Apoios (`apoio.py`): helicóptero (2 quadros de hélice), bombardeiro, míssil, foguete, obus, bomba, granada e caixa de suprimentos,
    com os mesmos nomes de antes; `ATLAS.apoio.heli.boca` = metralhadora da porta. Conferir: `python3 ferramentas/arte/apoio.py saida.png`.
  - Efeitos (`efeitos.py`): séries de quadros numeradas a partir de 0 — `exps_`/`exp_`/`expg_` (explosão pequena, média, grande; âncora no chão),
    `fum_`/`fump_`/`fume_` (fumaça clara, pequena, escura), `gos_`/`gosg_` (gosma), `cha_`/`chag_` (labareda), `po_` (poeira), `boca_`/`bocag_`
    (clarão do cano; âncora na ponta), `imp_` (impacto), `cura_0`, `poca`. Na cena: `anim(pre, x, y, dur, opções)` solta uma série (conta os
    quadros sozinha, pode andar, atrasar e ficar por cima do escuro), `explodir(x, chão, tam)` escolhe o desenho pelo tamanho (o evento
    `explosao` usa o raio: < 62 pequena, < 95 média, senão grande — nunca estica o desenho) e `fogoBoca` desenha o clarão pelo coice da arma.
    Série nova: desenhar em `efeitos.py`, pôr em `tudo()` e chamar `anim`. Conferir: `python3 ferramentas/arte/efeitos.py saida.png`.
  - Construções da base (`quartel.py`): `nb_<id>_<pintura>` (qg, tenda, caixas, holofote, torre, antena, gerador × 4 pinturas; âncora = o chão
    no meio) e as luzes de cada uma em `ATLAS.base` ([x, y, raio, tipo, força]). Conferir: `python3 ferramentas/arte/quartel.py saida.png`.
    Cuidado: `ferramentas/arte/base.py` é OUTRO arquivo (o gerador antigo, que `atlas.py` ainda importa) — não sobrescrever.
  - Ainda no desenho antigo (folha `img/atlas0.png`): muro, fábrica, morteiro e o cenário.
  - `atlas_novo.py` termina enxugando a folha antiga (`enxuga()`): tira os quadros que as folhas novas substituíram e reempacota
    (645 KB -> 98 KB). `atlas.py` traz os antigos de volta; por isso rode SEMPRE `atlas_novo.py` depois dele.
- **Personalização da base** (tela "Base" no menu; dados em `js/jogo/dados/base.js`, salvo em `Progresso.d.base`): o comando é fixo e o jogador
  escolhe a construção de 4 lugares (repetidos atrás de cada um dos 3 muros), a pintura e a cor das luzes. No máximo `BASE_MAX_IGUAIS` iguais.
  Cada construção dá um bônus pequeno SÓ na campanha (`bonusDaBase` -> 6º parâmetro de `Batalha.iniciar` -> `B.bonus`): enfermaria cura os
  soldados aos poucos, depósito +100 de minério, holofote morteiro 10% mais rápido, torre muros +5%, antena apoios 8% mais rápidos, gerador
  fábricas +8%. Antena, gerador, 3 pinturas e 3 luzes custam moedas; o que não foi comprado pede dois toques (o 1º mostra o preço e experimenta
  na vitrine, o 2º compra). Humanos x Zumbis mostra a base do jogador, mas sem bônus. Construção nova: desenhar em `quartel.py` (entra em
  `OBRAS` lá), pôr em `OBRAS` de `dados/base.js` com o bônus, tratar o bônus em `batalha.js` e criar os textos `b_<id>` e `e_<id>`.
- **Balanceamento**: `node ferramentas/sim/fases.js [--burro] [--nivel 2] [--base nada|id,id,id,id]` joga as 20 fases com um robô (`--sobrev` joga a Sobrevivência). Rode depois de mexer em dados ou no motor.
  `--versus` mede robô x robô no Humanos x Zumbis (meta: mesmo nível divide as vitórias); `--versus --cartas` mede cada carta da horda.
- **Zip**: `npm test && node ferramentas/construir.js && node ferramentas/testes/base.js dist`, depois zipar o conteúdo de `dist/` em `entregas/`.
- **Toque e arrasto**: `Entrada.ponteiro.px/py` guardam o ponto onde o dedo ENCOSTOU; `x/y` já podem ter andado quando o quadro do `apertou` roda. Para pegar coisa na tela (esquadrão, minimapa) use `px/py`.
- **Testes que avançam o motor na mão** (`passo(seg)` em `mecanicas.js`): o relógio `B.tBatalha` para quando a batalha acaba; o laço precisa sair se `B.estado !== "batalha"`, senão trava a suíte. Medir câmera só depois de ela chegar (`cam.x` perto de `cam.alvoX`), nunca com espera fixa.

## v14 — estratégia e Humanos x Zumbis
- **Tipos de ameaça**: `AMEACAS` (enxame, rapido, blindado, cuspidor, bruto, explosivo, cavador, chefe); cada zumbi tem `ameaca`
  (`AMEACA_COMP` em `zumbis.js`) e cada carta/suporte tem `forte` (tabela `FORTE` em `cartas.js`).
- **Forte contra** (`MUNDO.contra` em `fases.js`): tudo que uma carta ou suporte causa vale `forte` (1,6) no zumbi da ameaça dela e
  `fraco` (0,3) nos outros; a tropa apanha `guarda` (0,6) de quem ela enfrenta bem e `exposto` (1,3) dos outros. Morteiro, sentinela e
  carga do túnel são do comandante: dano normal. No motor: `dano(z, v, explosao, forte)` e `machucar(alvo, v, ameaca)`.
- **Cada fase tem a sua cara**: `f.ameacas` escrito à mão (o que a ficha da fase mostra); `ninhadaDaFase(f)` = o zumbi que o ninho solta
  a cada 1/4 de vida perdida (`MUNDO.campo.enxame`). **Ninho protegido**: com zumbi vivo em cima da terra ele leva só `campo.cobre.casca`
  (0,45) do dano (`n.coberto`; a tela desenha casca e cadeado). Com 0,1 a fase 8 não acabava (o chefe dela levanta zumbi sem parar).
- `MUNDO.danoZumbi` (1,3) multiplica o golpe de todos os zumbis no fim de `fases.js`; o morteiro caiu de 55 para 38. Antes disso o
  morteiro fazia 30-50% do dano e o deck não decidia nada.
- **Humanos x Zumbis** (`VERSUS` em `horda.js`): praga acima de `auto.teto` sai sozinha em zumbis (`Batalha.hordaAuto`); o modo tem
  `contra`, `golpe` (desfaz o danoZumbi) e `morteiro` próprios, porque a horda mistura todas as ameaças e com o forte/fraco da campanha os
  humanos nunca venciam. `tempoMuro` = segundos a mais no relógio por muro caído (hoje 0: com 5 s ou mais os humanos quase nunca vencem).
- **Simulador**: `--tabela` (deck certo x errado x robô burro), `--deck certo|errado|padrao`, `--decks` (mostra os decks), `--fontes`
  (de onde vem o dano). Medição da v14 (n=10): deck certo vence 100% em todas (0m33 a 6m); deck errado vence 100% de 1 a 6 mas 2 a 3x
  mais devagar, 50% na 7, 0% na 8 e 9, 30% na 10; robô burro 100% nas fases 1-2, 40% na 3, 20% na 4. Versus (n=40, níveis iguais):
  humanos 85% (nv2), 55% (nv1), 50% (nv0); muros caídos 2 a 2,5; ~3m15.
- O robô burro perde nas fases 3-4 porque não ataca os ninhos (diminuir a força da fase não muda isso): é o tutorial que tem de ensinar
  a mandar a tropa atacar.

## v15 — reforços, Zona Vermelha, Sobrevivência, missões
- **Reforços de campo** (`js/jogo/dados/reforcos.js`): zumbi derrubado enche a barra dourada do alto (`B.xp/xpAlvo`); cheia, `B.pendentes` sobe
  e, 0,5 s depois e com o dedo solto, a tela `reforco` abre com 3 cartas (`Batalha.opcoesReforco/escolherReforco`). A batalha congela, mas
  CONTINUA sendo gameplay: sem `gameplayStop` e sem anúncio (só esconder a aba manda o stop; aí a volta é `Poki.voltarAoJogo`). Os primeiros
  0,45 s ignoram toque (quem atira sem parar não escolhe sem querer). Teclas 1, 2, 3 escolhem. O 1º da vida do jogador é sempre dano /
  morteiro / tropa. Reforço novo: linha em `REFORCOS`, efeito em `escolherReforco`, ícone `r_<id>` em `pix.js`, texto `r_<id>` nos 15.
  `CONFIG.reforcos = false` desliga (os testes antigos usam isso). Custo de carta na batalha é `Batalha.custoCarta(id)`, nunca `CARTA[id].custo`.
- **Zona Vermelha** (fases 11 a 20, `ZONA2` em `fases.js`): cada uma tem `f.regra` (números em `REGRAS`; texto `regra_<id>`; ícone em
  `ICO_REGRA` no `telas_jogo.js`). Reusa os 10 cenários em outra ordem e clima. A regra aparece no mapa, na ficha e nos 7 s iniciais da batalha.
- **Sobrevivência** (`SOBREV` + `ondaSobrev(k)`; `Jogo.iniciarSobrev`; `B.sobrev`): sem ninho, ondas sem fim, chefe a cada 5; abre ao vencer a
  fase 2. Paga por onda (`Progresso.fimSobrev(ondas, jaPagas)`), guarda o recorde e NÃO mexe em fase, estrelas, vitórias nem caixas.
- **Modos** (`#t-modos`): entrou no lugar do botão Versus do menu; dá na Sobrevivência e no Humanos x Zumbis.
- **Missões** (`dados/missoes.js` + `Progresso.verMissao/contarMissoes/receberMissao`): 3 ativas, alvo sobe a cada vez (5 degraus). O resumo da
  batalha sai de `resumo()` no `jogo.js` (chaves = `MISSOES[].conta`). Missão nova: linha em `MISSOES`, texto `m_<id>`, ícone.
- **Melhorar carta com moedas**: `Progresso.custoMelhorar/melhorar` (45 moedas por cópia que falta).
- **Chefe**: barra de vida em HTML (`#chefeHud`) e entrada com retrato e nome no canvas (`entradaChefe` em `cena.js`; `Cena.entrando`).
- **Mão do tutorial** (`apontar` no `jogo.js`, `#mao`): segue a dica da vez; zumbi fora da tela = aponta a borda. A dica de ATACAR volta até a
  pessoa ter atacado em 3 batalhas (`s.ataques`).
- **Menu vivo** (`vitrine` e `passoVitrine` no `jogo.js`): batalha de verdade atrás do menu, com `Cena.quieta` (sem som, sem letreiro) e sem
  mexer no progresso.
- **Testes**: `ferramentas/testes/v15.js`. `PARTE=base|v15|especiais` roda só um pedaço (rodar em paralelo, no máximo 3-4 navegadores: com mais que
  isso o tablet fica lento e os testes de toque dele falham sem ser defeito).
- **Medição** (simulador, 20 fases): deck certo vence 100% em todas (0m31 a ~3m30); deck errado 100% em quase todas, 1,3 a 2x mais devagar (16 e
  20 ~50-60%, 8 entre 0 e 100%); robô burro perde sempre em 8, 15 e 17. Sobrevivência: robô esperto 21-29 ondas (~14 min), burro 14-19 (~9 min).

## v16 — visual novo (zumbis, mina, rua, luz e interface)
- **Zumbis** (`ferramentas/arte/zumbi.py` + `relevo.py`): `Relevo` = volume em 7 tons, textura por material (pele, pano, pelo, metal, madeira, pedra) e
  sombra de uma parte na de trás (`oclusao`). `atlas_novo.py` desenha os zumbis em 4 processos e grava o `atlas2.png` com paleta de 255 cores.
- **Mina e rua** (`ferramentas/arte/mina.py`): gera `img/cena/mina.png` (galeria, com vãos vazados), `mina_f.png` (caverna de trás, anda a 0,55 da
  câmera), `rua_d.png` (detalhe do asfalto), `beira.png` (entulho na frente dos pés) e `atlas_mina.js` (luzes `[x, y, raio, cor]`). Se a imagem não
  chegar, o `cena.js` usa o chão antigo.
- **`cena.js`**: `espelho` (reflexo dos neons no asfalto, sai do canvas do brilho; forte na chuva), `sombraDe` (sombra com a forma do boneco, das folhas
  1 e 2, feita uma vez em `fazSombras`), `luzesMina`, `ceuVivo` (holofotes, avião, traçantes), três véus de ar entre as filas, redoma do ninho coberto,
  letreiro em fita (`Cena.faixaR` = onde ele está), balões que não se sobrepõem. Tudo que pesa é desligado por `QL.semBrilho`.
- **Parada de impacto**: `Cena.trava` (0,05 a 0,12 s) em explosão grande, muro e ninho caindo; quem obedece é o `Jogo.passo`; no máximo 2 por segundo.
- **Interface**: no fim do `estilo.css`. `.btn.principal` = ação principal (laranja); vídeo continua roxo com ícone. `--gloss` = brilho dos botões.
  `Jogo.iconeCarta(id, inteiro)` e `iconeSuporte(id, inteiro)`: sem `inteiro` o veículo vem de perto (recortes em `PERTO`).
- **Testes**: `ferramentas/testes/v16.js`, roda junto com `PARTE=v15`.
