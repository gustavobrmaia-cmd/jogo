# AGENTS.md — passagem do projeto (para quem chegar depois)

O dono é brasileiro: **responda sempre em português, simples e direto.** Leia o `CLAUDE.md` inteiro antes de mexer (regras do dono, regras
do Poki, estrutura e lições) e o `PESQUISA_POKI.md` antes de decidir o jogo.

## Onde estamos (23/12/2026)
- O jogo atual é o **Zap Lane** (ideia do dono): carro com dois lasers numa rua infinita em pixel art, vista de cima. Regras completas no `CLAUDE.md`.
- v1 pronta, testada no navegador automático e zipada em `entregas/`. Ainda não foi ao Poki: não há número de jogador.
- Não testado: celular e controle de verdade, e a música por um ouvido humano (só medi volume e pico).

## Jogos anteriores (inteiros nas branches; não mexer)
| Jogo | Branch | Resultado |
|---|---|---|
| Last Wall (defesa de muralha com zumbis), 16 versões | `last-wall-final` | Enviado ao Poki e abandonado pelo dono antes de ter resultado |
| Robot Clicker (idle/merge), 15 versões | `robot-clicker-final` | Web Fit 7:14 na v14 e recusado; v15 recusado |
| Crazy Balls Duel (duelo), 23 versões | `backup-crazy-balls-duel-v23` | PFT até 3m15; Web Fit 3:23, reprovado |
| Jogo do primata | `jogo-do-primata-final` | Não é do dono. Não mexer |

Para reaproveitar algo de um deles (arte por código, música, simulador, gravador de GIF): `git checkout last-wall-final -- caminho/do/arquivo`.

## Comandos
```
npm install                              # uma vez (esbuild). Os testes precisam do Playwright com Chromium
npm test                                 # 15 idiomas + regras do motor + bateria no navegador
npm run arte                             # redesenha img/*.png (precisa de Python com Pillow e numpy)
node ferramentas/sim/corridas.js 30 médio   # simulador (equilíbrio)
npm run construir                        # gera dist/ (o zip para o Poki é o conteúdo de dist/)
node ferramentas/testes/base.js dist     # a bateria em cima do build: é a que vale para a entrega
SO="tablet" node ferramentas/testes/base.js dist   # um aparelho só (rodar vários em paralelo fica rápido)
node ferramentas/pagina.js "Nome"        # página de teste para o dono abrir no celular
```
