# Pesquisa: o que faz um jogo passar no Poki (dezembro de 2026)

Fontes lidas direto (texto): guia oficial do Poki para desenvolvedores (requisitos, como funcionam os testes,
como ler resultados, engajamento, acesso fácil), documentação do SDK, blog do Poki ("How to build a great browser
game", "What it takes to build web games in 2026", "State of Web Gaming 2026") e a página inicial do poki.com/en.

## 1. Como o Poki decide
1. **Playtest**: 10 vídeos de jogadores reais por pedido, quantos quiser. Precisa ver 10 vídeos para liberar o PFT.
2. **Player Fit Test** (~5 h, até 2 por dia): 500 jogadores; passa com média acima de 3 min e 25%+ acima de 3 min.
3. **Web Fit Test** (~7 dias): o jogo aparece nas páginas de categoria; mede CTR (clique na capa), tempo e
   conversão para jogar, **comparados com a média da categoria**, com ~10 mil jogadores.
4. **Revisão final** (1 a 2 semanas): a equipe avalia o resultado e o jogo em si. Se aprovar, do acordo ao lançamento
   global são ~2 a 3 meses.

**Números que o Poki diz para mirar:** conversão 65%+ (a média do Poki é ~70%) e tempo médio 5+ min (a média do Poki é
6+; **10+ para jogos de gestão e simulação**). "Trate esses números como piso, não como linha de chegada."

## 2. O que reprova
**Nas métricas** (tabela do guia "Interpreting your test results"):

| Sinal | Causa provável |
|---|---|
| Saem no 1º minuto, gráfico puxado para a esquerda | carregamento ou começo (onboarding) |
| Começo bom, queda no meio do gráfico | falta conteúdo ou um "gancho" |
| Tempo bom, CTR baixo | capa |
| CTR bom, conversão baixa | tamanho do arquivo e carregamento |
| Entram e saem rápido | capa promete demais ou paredão de dificuldade cedo |

**Na revisão final, mesmo com métricas boas**, o guia lista três motivos:
- **Originalidade e capricho**: "procuramos jogos originais, com criatividade humana, polimento e autoria. Usar IA e
  ferramentas para acelerar é ok; jogos que parecem muito feitos por ferramenta ou montados às pressas não são."
- **Conteúdo**: nada que possa chocar; o Poki erra para o lado seguro.
- **"O portfólio já está coberto"**: um jogo bom pode ser recusado por se parecer demais com o que já existe nas
  categorias dele.

**Na parte técnica** (requisitos): eventos do SDK errados, não funcionar em celular em pé, pedidos externos, regras
dos anúncios, arquivo grande. A base nova já cobre isso e testa sozinha.

## 3. O que os mais jogados têm em comum
Na página inicial (populares da semana e listas) aparecem principalmente:
- **Habilidade com fases curtas**: Drive Mad, Stickman Hook, Level Devil, Slice Master, OvO, Plonky, Blumgi.
- **Gestão com ação o tempo todo**: Monkey Mart, My Perfect Hotel, My Little Cafe Tycoon, Idle Mining Empire.
- **Multiplayer / .io / obby** (estilo Roblox): MineFun.io, Tag, Hide and Paint, Rainbow Obby, kingsclash.io.
- **Vestir e salão**: Vortella's Dress Up, Beauty Salon, Diva Hair Salon, SnapStyle Dress Up.
- **Esporte e carro "REAL"/3D**, **puzzle de blocos** (Blocky Blast Puzzle) e **clássicos** (xadrez, paciência).
- **Tendências** integradas ao jogo (ex.: Steal a Brainrot).

O que o Poki aponta como comum aos bons:
- **Começo instantâneo**: sem menu nem tela de título; a ação no centro da tela. Os primeiros segundos decidem: "os
  jogadores da web se comportam mais como quem vê TikTok do que como quem usa a Steam".
- **Ação contínua**: em todos os gêneros, jogos onde se age o tempo todo ganham dos que têm espera.
- **Ciclos de ~3 min** e **~1 h de conteúdo**, com meta curta (passar a fase) e meta longa (personagem novo).
- **Comemorar**: confete, som feliz, elogio a cada marco.
- **Dificuldade subindo aos poucos**, sem paredões; começo onde não dá para perder.
- **Tutorial visual**, sem texto (muita gente não lê inglês e nem sabe o que é "space").
- **Arte colorida e clara, 2D ou 3D**, coesa. "Pixel art, paletas apagadas ou cores escuras têm mais dificuldade
  para se destacar."
- **Celular em pé primeiro**: "todo jogo enviado precisa funcionar em pé, e a equipe testa isso". Pedir para girar o
  aparelho derruba a conversão. Jogo em pé também ganha um anúncio extra (Gamebar Display).
- **Diferença clara para os outros do gênero**: uma "virada" criativa em uma mecânica conhecida.
- **Leve**: cada MB a mais perde alguns % de jogadores; Stickman Hook foi de 40 MB (50% de conversão) para 6 MB (72%).

Público (relatório 2026): a maioria joga várias vezes por dia, 11 a 20 min por sessão, 2 ou 3 jogos por sessão;
80% jogam em casa relaxando; 54% jogam junto com amigos ou família.

## 4. O que isso sugere sobre os nossos jogos (hipóteses, o Poki nunca explicou)
- **Robot Clicker**: bateu o mínimo uma vez (7:14) e foi recusado mesmo assim. Encaixa em pelo menos dois motivos da
  revisão final: **portfólio coberto** (o Poki já tem vários idle/merge/clicker: Idle Mining Empire, Cafe Merge,
  Jelly Fruit Merge...) e **arte em pixel com fundo escuro**, que o próprio Poki diz que se destaca menos.
- Como é gestão/idle, a régua pode ter sido a de **10+ min** do guia, e não os 6:51 do e-mail.
- **Crazy Balls**: duelo tem partida curta; ficou longe do tempo do gênero.

## 5. Recomendações para o próximo jogo
1. **Escolher primeiro uma ideia com virada própria** num gênero que o Poki gosta (habilidade com fases curtas,
   gestão com ação contínua, multiplayer casual, vestir/salão) e que não seja cópia do que já está no topo.
2. **Arte clara e colorida**, coesa e caprichada; nada de pixel art escura. É o ponto mais difícil para nós: arte
   gerada por código pode passar a impressão de "feito por ferramenta". Vale pensar em arte feita/encomendada
   por uma pessoa ou num estilo simples e muito bem acabado.
3. **Celular em pé desde o primeiro dia** (a base já suporta em pé, deitado e PC).
4. **Os primeiros 10 segundos espetaculares**, ação no centro, sem texto.
5. **Usar os playtests** (vídeos) antes de cada PFT: eles mostram por que a pessoa sai.
6. **Medir desde o 1º teste** (a base já manda playtime/30s..60m e sessão).

## 6. Prazos do Poki
PFT ~5 h (até 2 por dia), Web Fit ~7 dias, revisão final 1 a 2 semanas. Para uma data qualquer, conte para trás: o jogo precisa entrar
no Web Fit pelo menos 7 dias antes para ter o resultado, e uns 21 dias antes para ter a resposta final.

## 7. Categorias do poki.com (vistas em 23/12/2026, para escolher o gênero no formulário)
O gênero principal importa: o Web Fit compara o jogo com a média da categoria. Algumas: action, adventure, arcade, battle-royale, brain,
bubble-shooter, car, cards, clicker, co-op, cooking, dress-up, driving, escape, farm, fighting, first-person-shooter, idle, io, match-3,
merge, multiplayer, music, number, obby, parkour, platform, puzzle, racing, running, scary, shooting, simulation, skill, snake, sniper, soccer,
sports, strategy, survival, tanks, tower-defense, two-player, tycoon, typing, war, zombie.
