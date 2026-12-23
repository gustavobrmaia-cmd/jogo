# AGENTS.md — passagem do projeto (para quem chegar depois)

O dono é brasileiro: **responda sempre em português, simples e direto.** Leia o `CLAUDE.md` inteiro antes de mexer (regras do dono, regras
do Poki, estrutura e lições) e o `PESQUISA_POKI.md` antes de decidir o jogo.

## Onde estamos (23/12/2026)
- O dono desistiu do **Last Wall** e já tem outra ideia de jogo, que ainda vai contar. **Não começar nem inventar o jogo novo sem ela.**
- O `main` tem só a **base**: 15 idiomas, SDK do Poki completo, PC/celular/tablet, teclado/mouse/toque/controle, telas, som, salvamento,
  build e testes. O jogo de exemplo (`js/jogo/jogo.js`, pegar bolinhas amarelas e fugir das vermelhas) serve só para provar a base.
- Não testado: celular e controle de verdade (só navegador automático).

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
npm test                                 # 15 idiomas + bateria no navegador
npm run construir                        # gera dist/ (o zip para o Poki é o conteúdo de dist/)
node ferramentas/testes/base.js dist     # a bateria em cima do build: é a que vale para a entrega
SO="tablet" node ferramentas/testes/base.js dist   # um aparelho só (rodar vários em paralelo fica rápido)
node ferramentas/pagina.js "Nome"        # página de teste para o dono abrir no celular
```
