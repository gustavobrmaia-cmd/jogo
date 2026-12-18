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
#   n_<carta>_<q>     soldado no estilo definitivo (âncora = o chão entre os pés). Quadros:
#                     m0 m1 (mira, respirando) · mp (piscando) · mb1 mb2 (boca falando) · t0..t3 (tiro: coice e volta)
#                     a0..a5 (corrida) · r0..r9 (recarga; só quem recarrega) · g0..g7 (granada; só fuzileiros)
# =========================
import os, json
from PIL import Image
import defesas_novas as D
import soldado as S

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
ANGS = [4, 11, 19, 27, 36, 46, 58]       # graus para baixo (a arma fica no alto do muro e mira nos zumbis lá embaixo)
CALOR = [0.0, 0.4, 0.72, 1.0]
Q = {}; BOCA = []; SOLD = {}
# carta do jogo -> (classe em soldado.py, quais animações além de mira/tiro/corrida: r = recarga, g = granada)
SOLDADOS = {'fuzileiros': ('fuzil', 'rg'), 'atiradores': ('sniper', 'r'), 'lancachamas': ('chamas', ''), 'bazuca': ('bazuca', 'r'), 'medicos': ('medico', ''), 'granadeiros': ('granada', '')}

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

def soldados():
    base = [('m0', 'mira', 0.0, None, False), ('m1', 'mira', 0.25, None, False), ('mp', 'mira', 0.0, None, True), ('mb1', 'mira', 0.0, 1, False), ('mb2', 'mira', 0.0, 2, False)]
    base += [('t%d' % i, 'tiro', i / 4.0 + .01, None, False) for i in range(4)]
    base += [('a%d' % i, 'corre', i / 6.0, None, False) for i in range(6)]
    extra = {'r': [('r%d' % i, 'recarga', (i + .01) / 10.0, None, False) for i in range(10)], 'g': [('g%d' % i, 'granada', (i + .01) / 8.0, None, False) for i in range(8)]}
    for carta, (classe, mais) in SOLDADOS.items():
        for nome, pose, f, boca, pisca in base + sum((extra[k] for k in mais), []):
            q = S.soldado(pose, f, classe, boca=boca, pisca=pisca, acabar=False); pts = q.pontos
            im = q.acabar(contorno=S.CONTORNO, forca_e=0, forca_d=0, contato=.5)
            poe('n_%s_%s' % (carta, nome), im, (S.CX, S.CHAO))
            if nome == 'm0':   # pontos úteis para o jogo, a partir da âncora: boca do cano, janela por onde sai a cápsula, lanterna do ombro, fundo do tubo
                SOLD[carta] = dict((k, [int(round(pts[k][0] - S.CX)), int(round(pts[k][1] - S.CHAO))]) for k in ('boca', 'janela', 'lanterna', 'cabeca', 'tras') if k in pts)

def empacota(L=1024):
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
    js += '  ATLAS.torreta = { ang: %s, boca: %s };\n' % (json.dumps(ANGS), json.dumps(BOCA))
    js += '  // soldados no estilo definitivo: pontos do desenho a partir do chão entre os pés (x para a frente, y para baixo)\n'
    js += '  ATLAS.soldado = %s;\n})();\n' % json.dumps(SOLD, sort_keys=True)
    open(os.path.join(RAIZ, "js", "jogo", "arte", "atlas_novo.js"), "w").write(js)
    print("folha nova: %d quadros, %dx%d" % (len(q), L, H))

if __name__ == '__main__':
    tudo(); soldados(); empacota()
