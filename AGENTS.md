# AGENTS.md — passagem do projeto (para quem chegar depois)

Leia este arquivo inteiro antes de mexer. Ele resume o projeto; os detalhes técnicos de cada sistema estão no `CLAUDE.md`
(mantido e atualizado a cada versão), a pesquisa sobre o Poki em `PESQUISA_POKI.md` e a ideia original do jogo em `IDEIA_JOGO4.md`.

O dono é brasileiro: **responda sempre em português, simples e direto.**

---

## 1. Objetivo

- **O que é**: um jogo de navegador para o **Poki** chamado **Última Muralha (Last Wall)**: defesa de muralha contra hordas de zumbis,
  visto de lado, em pixel art, com cartas de tropas, ordens à tropa (RTS de lado), fábricas que rendem minério, personalização da base
  e um modo **Humanos x Zumbis** (um lado comanda a horda).
- **Onde o dono quer chegar**: ter o jogo **aprovado no Poki**. O caminho do Poki é: enviar o zip → **Player Fit Test (PFT)** →
  **Web Fit Test** → revisão final → lançamento.
- **Prazo que o dono deu**: **30/12/2026**.
- **O que o dono quer do jogo** (palavras dele ao longo do projeto): "o melhor possível", pixel art caprichada, muita jogabilidade,
  estratégia de verdade, menu muito bom, multiplayer Humanos x Zumbis. Ele testa no celular e no PC e manda recados curtos.

## 2. O que já foi feito (em ordem)

Repositório: `gustavobrmaia-cmd/jogo`, branch `main` (tudo vai direto no `main`, sem PR).

### Antes deste jogo (ficaram em branches, não mexer)
| Quando | O quê | Onde está | Resultado |
|---|---|---|---|
| out-nov/2026 | **Crazy Balls Duel** (duelo), 23 versões | branch `backup-crazy-balls-duel-v23` | PFT até 3m15; Web Fit 3:23. Reprovado (duelo tem partida curta). |
| out-dez/2026 | **Robot Clicker / Robot Button** (idle/merge), 15 versões | branch `robot-clicker-final` | Web Fit 7:14 na v14 (acima do mínimo) e mesmo assim recusado; v15 recusado. |
| — | **Jogo do primata** | branch `jogo-do-primata-final` | Não é do dono. Não mexer. |

As lições desses jogos (números de PFT/Web Fit, o que o Poki pede) estão no `CLAUDE.md`, seção "Lições dos 3 jogos".

### Este jogo (tudo no `main`)
| Versão | Data | O que entrou |
|---|---|---|
| base | 17/12 | `main` limpo; base nova: 15 idiomas, SDK do Poki completo, PC/celular/tablet, teclado/mouse/toque/controle, testes, build. Pesquisa do Poki. |
| v1 | 17/12 | Jogo 4: dados (15 cartas, 5 suportes, 35 zumbis, 10 fases), motor da batalha, simulador, primeira arte, telas (mapa, cartas, caixa, resultado). |
| v4 | 18/12 | Menu, balas visíveis, base de verdade com fábrica, morteiro do jogador, clima e luz por fase, música. |
| v5 | 18/12 | **Humanos x Zumbis** (motor + telas: contra o computador dos dois lados e 2 jogadores no mesmo aparelho). Arte nova por esqueleto. |
| v6 | 18/12 | Arte definitiva: 7 tropas, veículos, apoios e os 35 zumbis. Mecânicas de detalhe (metralhadora automática no muro, granadas, arame, rádio). |
| v7–v9 | 18/12 | Pela ordem dos commits: efeitos no estilo definitivo; zumbis morrendo (queda em 5 quadros); **personalização da base** (tela Base). |
| v10 | 18/12 | Muro novo, batalha já começa na ação (1ª visita cai direto na fase 1), Fogo total, barras de ouro para coletar. |
| v11 | 18/12 | **RTS de lado**: ninhos que soltam a horda, ordens à tropa (Atacar/Recuar, arrastar), postos avançados, minimapa. |
| v12 | 18-19/12 | Horda sem fim enquanto houver ninho, trégua com campo limpo, formações personalizadas, efeitos novos, ferramentas de fotos e GIFs. |
| v13 | 19/12 | Defesa das fábricas (sentinela e carga do túnel, só na campanha), ninhos com menos vida, menu depois de cada batalha, música nova, um cenário para cada uma das 10 fases. |
| v14 | 19/12 | Menu novo, trilha das fases com ficha de cada fase, deck de batalha (8 + 3) com coleção e ficha da carta, tipos de ameaça e "forte contra", dica da carta certa na batalha, estratégia (deck certo x errado) e Humanos x Zumbis reequilibrado. Testada e entregue (`entregas/last-wall-v14.zip`). |
| v15 | 21/12 | Reforços de campo (1 de 3 durante a batalha), Zona Vermelha (fases 11 a 20, cada uma com uma regra), Sobrevivência com recorde, tela Modos, missões com moedas, melhorar carta com moedas, barra e entrada do chefe, mão do tutorial, menu com batalha acontecendo atrás, resultado e caixa com cerimônia. Testada e entregue (`entregas/last-wall-v15.zip`). |
| v16 | 21/12 | Visual novo: 35 zumbis redesenhados com volume e textura, mina com cristais e lampiões, rua com reflexo e entulho, sombras com a forma do boneco, céu vivo, redoma do ninho, letreiros em fita, cartas com retrato de perto dos veículos, botões, painel e configurações refeitos, parada de impacto. 773 testes passaram no `dist` final. Entregue (`entregas/last-wall-v16.zip`). |

### Onde ficam os arquivos
- **Código**: `index.html`, `estilo.css`, `js/` (`nucleo`, `idiomas`, `poki`, `sistemas`, `interface`, `jogo`). Mapa completo no `CLAUDE.md`.
- **Arte**: `img/` (gerada por `ferramentas/arte/*.py`; nunca editar PNG à mão) e `fonte/`.
- **Entregas (zips para o Poki)**: `entregas/last-wall-vN.zip` (v4 a v9 e v11 em diante). O zip é sempre o conteúdo de `dist/`.
- **Ferramentas**: `ferramentas/construir.js` (build), `idiomas.js`, `testes/base.js` + `testes/mecanicas.js` + `testes/v15.js` + `testes/v16.js`, `sim/fases.js` (simulador de
  equilíbrio), `som/medir.js` (mede a música), `gravar/` (fotos e GIFs), `arte/` (desenho em Python).
- **Documentos**: `CLAUDE.md` (técnico, por sistema), `PESQUISA_POKI.md`, `IDEIA_JOGO4.md`, `README.md`, este `AGENTS.md`.

## 3. Estado atual

**Versão atual: v16** (zip `entregas/last-wall-v16.zip`, tudo no `main`).

### Funciona (conferido por testes automáticos em 5 telas: PC, quadro do Poki 836x470, celular em pé, celular deitado, tablet)
- Menu novo (botão Jogar grande com o cenário da próxima fase, quadradinhos das 10 fases da zona, prêmio, barra de baixo com Mapa, Cartas, Base, Missões, Modos) com uma batalha de verdade atrás.
- Reforços de campo, regras das fases 11 a 20, Sobrevivência, missões, melhorar carta, barra do chefe e mão do tutorial (25 testes por aparelho em `ferramentas/testes/v15.js`).
- Trilha das fases (caminho com fases ganhas, atual e trancadas) → ficha da fase (ameaças, zumbis que vêm, o que o ninho solta, quanto do deck responde, prêmio) → Jogar.
- Deck de batalha 8 cartas + 3 suportes, coleção, ficha da carta (forte contra, explicação em %), trocar carta com deck cheio.
- Na batalha: seta verde na carta certa quando aparece o zumbi que ela vence; ninho protegido (casca + cadeado) enquanto ainda há fábrica de pé; aviso de praga transbordando e de tempo extra no Humanos x Zumbis.
- Teclado: o foco começa em Jogar / na fase atual; setas, Enter e Esc funcionam.
- 15 idiomas com 244 chaves, sem faltar nenhuma (`node ferramentas/idiomas.js`).
- SDK do Poki: gameLoadingFinished, gameplayStart/Stop, commercialBreak, rewardedBreak (continuar com vídeo), tudo testado com SDK falso.

### Equilíbrio medido no simulador
- **v15** (20 fases, 2 a 5 partidas por caso): deck certo ganha 100% das 20 fases (0m31 a ~3m30); deck errado ganha quase todas, 1,3 a 2x mais devagar (16 e 20 ~50–60%); quem só defende perde sempre em 8, 15 e 17. Sobrevivência: 21–29 ondas jogando bem (~14 min), 14–19 jogando mal (~9 min).
- Abaixo, a medição da v14 (sem reforços, 10 partidas por caso), para comparar:
- Deck certo: ganha 100% das 10 fases (de 33 s a 6 min; fase 8 até 9 min 35 s).
- Deck errado: ganha fases 1–6 (2 a 3 vezes mais devagar), 50% na 7, 0% nas 8 e 9, 30% na 10. **É isso que obriga a pensar no deck.**
- Jogador "burro" (só defende, não ataca ninho): 100,100,40,20,80,100,90,0,50,0 %. Fases 3 e 4 são as que mais castigam quem não ataca.
- Humanos x Zumbis (40 partidas por caso): humanos nível 2 contra zumbis nível 2 ganham 85%; nível 1 x 1 55%; 0 x 0 50%. Cada partida ~3 min 15 s. Os humanos agora passam da última muralha (antes 0%).

### Não testado
- Celular de verdade (só emulação no Playwright), música no aparelho real, a página Artifact hospedada.
- Humanos x Zumbis online (não existe; só contra o computador e 2 jogadores no mesmo aparelho).

## 4. O que falta (em ordem de prioridade)

1. **O dono testa a v16** (no celular e no PC) e envia `entregas/last-wall-v16.zip` ao Poki (developers.poki.com) para o Player Fit Test. O prazo está muito apertado: o Web Fit sozinho leva ~7 dias, então o envio tem de ser logo.
2. Corrigir o que ele achar no teste (cada pedido dele vem antes de tudo desta lista).
3. Ver no teste real se a mão do tutorial (v15) resolve a maior fraqueza medida: jogador que só defende e não ataca o ninho.
4. Depois do resultado do Player Fit Test: ajustar pelo que o Poki mostrar (tempo de jogo, onde as pessoas desistem).
5. Humanos x Zumbis online (pedido antigo, parado; não fazer sem o dono pedir de novo).
Prazo final do dono: **30/12/2026**.

## 5. Como conduzir

### Rodar, testar e gerar a entrega
```
npm install                                  # uma vez (esbuild). Os testes precisam do Playwright com Chromium.
node ferramentas/idiomas.js                  # confere os 15 idiomas (toda chave nova vai nos 15)
node ferramentas/testes/base.js              # bateria completa no navegador, 5 aparelhos (~12 min)
SO="PC" node ferramentas/testes/base.js      # só um aparelho: "PC", "Poki", "em pé", "deitado", "tablet"
node ferramentas/testes/base.js dist         # a mesma bateria em cima do build (é a que vale para a entrega)
node ferramentas/sim/fases.js --n 40         # simulador da campanha (ver as opções no começo do arquivo e no CLAUDE.md)
node ferramentas/sim/fases.js --versus --n 40    # simulador do Humanos x Zumbis
node ferramentas/construir.js                # gera dist/ (1 JS minificado + css + imagens)
cd dist && zip -r ../entregas/last-wall-vN.zip .   # o zip para o Poki
```
- Para abrir o jogo à mão: sirva a pasta por HTTP (qualquer servidor estático) e abra `index.html`; `?menu` abre no menu como quem já jogou.
- Ordem para fechar uma versão: idiomas → build → bateria completa no `dist` → zip em `entregas/` → commit e push no `main` → avisar o dono
  com o que mudou, o que foi conferido e o que não foi.
- Arte: `python3 ferramentas/arte/atlas.py` e depois `atlas_novo.py`; cenários: `cenarios.py`. `ferramentas/arte/base.py` é o gerador
  ANTIGO: não sobrescrever.

### Regras do dono (valem sempre)
1. **Português, simples e direto.** Dizer com honestidade o que foi testado e o que não foi.
2. **"sei lá" na mensagem = não sair fazendo**: perguntar ou dar sugestões. Sem "sei lá" = fazer.
3. **Commit e push direto no `main`**, sem PR. Zip de entrega = conteúdo de `dist/`, com cópia em `entregas/`.
4. **Gastar pouco limite**: conferir por testes e por texto; prints só quando precisar.
5. **Arte sem IA**: tudo desenhado por código (Python gera os PNG; ícones pequenos em `js/interface/pix.js`). O dono recusou arte gerada.
6. **Cara de Poki**: sem sangue (gosma verde), sem ossos/caveiras à mostra, cruz verde (não vermelha), sem estrelas, bandeiras ou insígnias
   militares. **Sem emoji na interface** (ícones desenhados).
7. **Inspiração só de estilo**: não copiar personagens, arte ou visual de outro jogo. Quando o dono cita outro jogo (ex.: trilha de fases,
   montagem de deck), é o padrão de tela que ele quer, no estilo próprio deste jogo.
8. Não colocar dados pessoais do dono (e-mail etc.) em arquivos nem em serviços de fora.

### Decisões já tomadas e por quê
- **Formato**: continuar a defesa de muralha (escolha do dono), virando "RTS de lado" porque o dono queria um RTS e 2D de lado era o viável.
- **Refazer direito, sem pressa de versão** (escolha do dono), mesmo com o prazo de 30/12.
- **Multiplayer**: mesmo aparelho e contra o computador (prontos). Online pela rede do Poki (`@poki/netlib`) ficou para depois.
- **Metralhadoras do muro automáticas, sem soldado** (pedido do dono).
- **1ª visita cai direto na batalha** (o Poki pede poucas telas antes de jogar); depois de cada batalha passa-se pelo menu (o dono
  reclamou que nunca via o menu).
- **Horda sem fim enquanto houver ninho**: só defender não ganha; é preciso limpar e avançar (pedido do dono).
- **Defesa do túnel só na campanha**: no Humanos x Zumbis ela deixava os humanos com ~98% de vitória.
- **Deck de 8 cartas + 3 suportes** (antes 10): com menos lugares a escolha do deck passa a importar. Decisão do agente na v14.
- **8 tipos de ameaça** (enxame, rápido, blindado, cuspidor, bruto, explosivo, cavador, chefe) e cada carta com "forte contra":
  é o que dá estratégia. Decisão do agente na v14.
- **Na trilha, tocar numa fase abre a ficha dela** (ameaças, quem vem, deck, prêmio) em vez de ir direto à batalha; o Jogar do menu
  continua direto. Decisão do agente na v14.
- **Números da estratégia (v14, em `js/jogo/dados/fases.js` e `horda.js`)**: carta forte contra o zumbi dá 1,6x de dano, fraca 0,3x;
  zumbis batem 1,3x mais; morteiro mais fraco (era 30–50% de todo o dano e decidia sozinho); ninho com fábrica de pé leva só 45% do dano
  (casca). No Humanos x Zumbis: partida de 200 s, sem tempo extra por muro (`tempoMuro: 0`), a praga sobe sozinha até 600 e a horda sai
  sozinha quando transborda. Tudo medido no simulador (ver seção 3 e o fim do `CLAUDE.md`). Decisão do agente na v14.
- **v15 (o dono pediu "melhore tudo")**: escolher reforço continua sendo gameplay (sem anúncio nem stop); a Sobrevivência não mexe na campanha; o
  Humanos x Zumbis não tem reforços; o Versus saiu da barra do menu e foi para a tela Modos. Decisões do agente.
- **Caixas de diálogo são telas separadas**, não janelas por cima: o foco de teclado/controle anda pelos botões da tela ativa.
- **Regras do SDK do Poki** (ordem dos eventos, quando pode anúncio, botão premiado): no `CLAUDE.md`, seção "Regras do Poki que a base já
  garante". A bateria de testes confere essas regras com um SDK de mentira; não afrouxar esses testes.

### Como o trabalho foi conduzido (o que deu certo)
- Mudança de equilíbrio sempre medida no simulador antes e depois (tabela de % de vitória e tempo).
- Mudança de tela sempre conferida nos 5 tamanhos: PC 16:9 (1280x720), quadro do Poki (836x470), celular em pé (412x915), celular deitado
  e tablet em pé (820x1180). O tablet em pé é onde mais coisa estoura.
- Texto novo sempre nos 15 idiomas; o teste acusa texto faltando, cortado ou fora da tela.

## 6. Serviços usados (só os nomes; nenhuma senha ou chave fica no repositório)

- **GitHub**: repositório `gustavobrmaia-cmd/jogo` (conta do dono).
- **Poki for Developers** (conta do dono): é ele quem envia o zip e recebe os resultados de PFT e Web Fit.
- **SDK do Poki**: o único script de fora que o jogo carrega; o resto vai tudo dentro do zip.
- **Claude Code** (sessões na nuvem) e uma **página de teste hospedada como Artifact do Claude**, para o dono abrir o jogo no celular.
  A página é refeita a cada versão a partir do `dist/`; o link fica com o dono.
- **Node.js + esbuild** (build), **Playwright + Chromium** (testes), **Python 3 + Pillow + numpy** (arte), **ffmpeg** (amostras de música e GIFs).
- **Fontes** dentro do repositório (`fonte/`): Jersey 15 e Pixelify Sans.
- **ElevenLabs** (conector ligado na conta do dono): foi experimentado para gerar arte e o dono recusou. **Nada dele está no jogo.**
