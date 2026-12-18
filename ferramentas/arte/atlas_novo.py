# -*- coding: utf-8 -*-
# =========================
# FOLHA NOVA (estilo definitivo). Junta os desenhos novos numa folha à parte (img/atlas1.png) e escreve
# js/jogo/arte/atlas_novo.js, que acrescenta os quadros ao ATLAS do jogo. Rápido (segundos): não refaz a folha antiga.
# Uso: python3 ferramentas/arte/atlas_novo.py
# Quadros:
#   t_base            suporte da metralhadora automática (âncora = meio da chapa que pisa no muro)
#   t_arma_<a>_<c>    a arma em 7 inclinações (a) e 4 calores (c: 0 fria .. 3 ponta do cano em brasa); âncora = o pivô
#   t_ico             suporte + arma juntos (desenho da carta)
#   arame_0..2        arame farpado deitado ao longo da rua (inteiro, amassado, quase no fim); âncora = meio do pé
# =========================
import os, json
from PIL import Image
import defesas_novas as D

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
ANGS = [4, 11, 19, 27, 36, 46, 58]       # graus para baixo (a arma fica no alto do muro e mira nos zumbis lá embaixo)
CALOR = [0.0, 0.4, 0.72, 1.0]
Q = {}; BOCA = []

def poe(nome, im, anc):
    bb = im.getbbox(); Q[nome] = (im.crop(bb), (int(round(anc[0] - bb[0])), int(round(anc[1] - bb[1]))))

def tudo():
    px, py = D.PIVO
    base = D.torreta_base(); poe('t_base', base, (px, py + 25.5))
    for i, a in enumerate(ANGS):
        for j, c in enumerate(CALOR):
            im, boca = D.torreta_arma(a, c)
            poe('t_arma_%d_%d' % (i, j), im, (px, py))
            if j == 0: BOCA.append([round(boca[0] - px, 1), round(boca[1] - py, 1)])
    ico = Image.new('RGBA', base.size, (0, 0, 0, 0)); ico.alpha_composite(base); ico.alpha_composite(D.torreta_arma(8, 0)[0]); poe('t_ico', ico, (px, py + 25.5))
    for i, d in enumerate((0.0, 0.35, 0.7)):
        im = D.arame(150, d, 3); poe('arame_%d' % i, im, (75, 34))

def empacota(L=512):
    nomes = sorted(Q, key=lambda n: -Q[n][0].height); x = y = alt = 0; pos = {}
    for n in nomes:
        im = Q[n][0]
        if x + im.width + 1 > L: x = 0; y += alt + 1; alt = 0
        pos[n] = (x, y); x += im.width + 1; alt = max(alt, im.height)
    H = y + alt; fo = Image.new('RGBA', (L, H), (0, 0, 0, 0)); q = {}
    for n in nomes:
        im, anc = Q[n]; fo.alpha_composite(im, pos[n]); q[n] = [0, pos[n][0], pos[n][1], im.width, im.height, anc[0], anc[1]]
    fo.save(os.path.join(RAIZ, "img", "atlas1.png"), optimize=True)
    js = '"use strict";\n// GERADO por ferramentas/arte/atlas_novo.py — não editar à mão. Acrescenta a folha nova (estilo definitivo) ao ATLAS.\n'
    js += '(function() {\n  const n = ATLAS.folhas.length, q = %s;\n' % json.dumps(q, separators=(',', ':'), sort_keys=True)
    js += '  ATLAS.folhas.push("img/atlas1.png");\n  Object.keys(q).forEach(function(k) { q[k][0] = n; ATLAS.q[k] = q[k]; });\n'
    js += '  // metralhadora do muro: inclinações desenhadas (graus para baixo) e onde fica a boca do cano em cada uma (a partir do pivô)\n'
    js += '  ATLAS.torreta = { ang: %s, boca: %s };\n})();\n' % (json.dumps(ANGS), json.dumps(BOCA))
    open(os.path.join(RAIZ, "js", "jogo", "arte", "atlas_novo.js"), "w").write(js)
    print("folha nova: %d quadros, %dx%d" % (len(q), L, H))

if __name__ == '__main__':
    tudo(); empacota()
