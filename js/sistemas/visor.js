"use strict";

// =========================
// VISOR: o canvas cobre a tela inteira em qualquer aparelho, sem faixas pretas.
// - Unidades lógicas: o lado MENOR da tela mede CONFIG.ladoMenor (720); o maior cresce. No PC do Poki (16:9) a
//   tela lógica é 1280x720; no celular em pé (19,5:9) 720x1560; no tablet 4:3 960x720. O jogo desenha em
//   Visor.largura x Visor.altura e mantém o importante dentro de Visor.seguro (o retângulo 16:9 / 9:16 do meio).
// - O Poki: no PC o jogo fica num quadro 16:9 (640x360, 836x470, 1031x580...); no celular o Poki já deixa em tela
//   cheia sozinho (não pedimos fullscreen); tablet usa os controles de celular (Visor.toque).
// - Classes no <body>: toque, tablet, empe/deitado (o CSS e a interface usam).
// =========================
const Visor = (function() {
  const cv = el("cv"), ctx = cv.getContext("2d");
  const v = { largura: CONFIG.ladoMenor, altura: CONFIG.ladoMenor, escala: 1, dpr: 1, empe: false, toque: false, tablet: false,
    seguro: { x: 0, y: 0, w: CONFIG.ladoMenor, h: CONFIG.ladoMenor }, girar: false };
  let pendente = false;

  function detectar() {
    const mm = function(q) { return window.matchMedia && window.matchMedia(q).matches; };
    const pontos = navigator.maxTouchPoints || 0, ipad = /Macintosh/.test(navigator.userAgent) && pontos > 1;
    v.toque = mm("(pointer: coarse)") || ipad || (pontos > 0 && !mm("(pointer: fine)"));
    v.tablet = v.toque && Math.min(screen.width, screen.height) >= 600;
  }
  function medir() {
    pendente = false;
    const vv = window.visualViewport, w = Math.max(1, Math.round(vv ? vv.width : innerWidth)), h = Math.max(1, Math.round(vv ? vv.height : innerHeight));
    v.dpr = Math.min(window.devicePixelRatio || 1, CONFIG.pixelRatioMax);
    v.escala = Math.min(w, h) / CONFIG.ladoMenor;   // pixels de CSS por unidade lógica
    v.largura = w / v.escala; v.altura = h / v.escala; v.empe = h > w;
    cv.width = Math.round(w * v.dpr); cv.height = Math.round(h * v.dpr);
    const L = CONFIG.ladoMenor, longo = L * 16 / 9;
    v.seguro = v.empe ? { x: 0, y: (v.altura - Math.min(v.altura, longo)) / 2, w: v.largura, h: Math.min(v.altura, longo) }
                      : { x: (v.largura - Math.min(v.largura, longo)) / 2, y: 0, w: Math.min(v.largura, longo), h: v.altura };
    detectar();
    const b = document.body.classList;
    b.toggle("toque", v.toque); b.toggle("tablet", v.tablet); b.toggle("empe", v.empe); b.toggle("deitado", !v.empe);
    const girar = v.toque && (CONFIG.orientacao === "deitado" && v.empe || CONFIG.orientacao === "empe" && !v.empe);
    if (girar !== v.girar) { v.girar = girar; Avisos.avisar("girar", girar); }
    Avisos.avisar("redimensionou", v);
  }
  function agendar() { if (!pendente) { pendente = true; requestAnimationFrame(medir); } }
  window.addEventListener("resize", agendar);
  window.addEventListener("orientationchange", function() { setTimeout(agendar, 120); });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", agendar);

  // prepara o canvas para desenhar em unidades lógicas
  function comecar() { ctx.setTransform(v.dpr * v.escala, 0, 0, v.dpr * v.escala, 0, 0); return ctx; }
  // posição na tela (clientX/Y) -> unidades lógicas
  function paraLogico(cx, cy) { const r = cv.getBoundingClientRect(); return { x: (cx - r.left) / v.escala, y: (cy - r.top) / v.escala }; }

  v.medir = medir; v.comecar = comecar; v.paraLogico = paraLogico; v.ctx = ctx; v.canvas = cv;
  medir();
  return v;
})();
