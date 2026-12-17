# Base de jogo para o Poki

Base em JavaScript puro, pronta para receber qualquer ideia de jogo:

- 15 idiomas, com troca na hora;
- SDK do Poki completo (anúncios, eventos na ordem certa, Game Events);
- PC, celular em pé e deitado, tablet;
- teclado, mouse, toque e controle de videogame;
- telas, salvamento, pausa, som e configurações.

```
npm install            # uma vez (esbuild)
npm test               # confere os 15 idiomas e testa no navegador (precisa do Playwright)
npm run construir      # gera dist/  -> o zip para o Poki é o conteúdo de dist/
```

Detalhes, regras do Poki e lições dos jogos anteriores: `CLAUDE.md`.
