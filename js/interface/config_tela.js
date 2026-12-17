"use strict";

// =========================
// CONFIGURAÇÕES: idioma (15), música, efeitos, sem som, vibrar, controles de toque e apagar progresso.
// Tudo fica no Save.config e vale na hora. Abre por cima do menu ou da pausa (Telas.abrir) e volta para ela.
// =========================
(function() {
  const selIdioma = el("cfgIdioma"), musica = el("cfgMusica"), efeitos = el("cfgEfeitos"), mudo = el("cfgMudo"), vib = el("cfgVibrar"), toque = el("cfgToque");
  IDIOMAS.forEach(function(i) { const o = document.createElement("option"); o.value = i.id; o.textContent = i.nome; selIdioma.appendChild(o); });
  function aplicarToque() { document.body.classList.toggle("toqueLigado", !!Save.config.toque); }
  function preencher() {
    const c = Save.config;
    selIdioma.value = IDIOMA; musica.value = c.volMusica; efeitos.value = c.volEfeitos; mudo.checked = c.mudo; vib.checked = c.vibrar; toque.checked = c.toque;
    el("avisoSave").classList.toggle("escondido", Save.persistente);
    toque.closest(".campo").classList.toggle("escondido", !Visor.toque);   // só faz sentido em celular/tablet
    vib.closest(".campo").classList.toggle("escondido", !Visor.toque || !navigator.vibrate);
  }
  selIdioma.addEventListener("change", function() { trocarIdioma(selIdioma.value); });
  musica.addEventListener("input", function() { Save.config.volMusica = +musica.value; Som.aplicar(); Save.salvarLogo(); });
  efeitos.addEventListener("input", function() { Save.config.volEfeitos = +efeitos.value; Som.aplicar(); Som.tocar("moeda"); Save.salvarLogo(); });
  mudo.addEventListener("change", function() { Save.config.mudo = mudo.checked; Som.aplicar(); Save.salvarLogo(); });
  vib.addEventListener("change", function() { Save.config.vibrar = vib.checked; vibrar(30); Save.salvarLogo(); });
  toque.addEventListener("change", function() { Save.config.toque = toque.checked; aplicarToque(); Save.salvarLogo(); });
  Avisos.ao("redimensionou", aplicarToque);

  Telas.registrar("config", {
    entrar: preencher,
    acoes: {
      voltar: function() { Telas.voltar(); },
      apagar: function() {
        Telas.confirmar(t("apagar_confirma")).then(function(sim) { if (sim) { Save.apagarProgresso(); Avisos.avisar("progressoApagado"); } });
      }
    },
    voltar: null
  });
  aplicarToque();
})();
