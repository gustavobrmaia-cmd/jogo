# -*- coding: utf-8 -*-
# Folha de amostra do estilo novo: soldados e zumbis numa cena escura, com os efeitos (rastro de tiro, clarão, garra, alerta).
import math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import tropa_nova as S, zumbi_novo as Z
from boneco import hexa, mist

LW, LH, PISO, K = 330, 136, 114, 5

def fundo():
    im = Image.new('RGBA', (LW, LH), hexa('#10151f') + (255,)); d = ImageDraw.Draw(im)
    # placas da parede
    for x in range(-10, LW, 46):
        for y in range(8, PISO, 36):
            d.rectangle([x, y, x + 44, y + 34], fill=hexa('#151c29'))
            d.line([x, y, x + 44, y], fill=hexa('#202c3c')); d.line([x, y, x, y + 34], fill=hexa('#1b2533'))
            d.line([x, y + 34, x + 44, y + 34], fill=hexa('#0b0f17')); d.line([x + 44, y, x + 44, y + 34], fill=hexa('#0b0f17'))
            for px, py in ((x + 3, y + 3), (x + 41, y + 3), (x + 3, y + 31), (x + 41, y + 31)): d.point((px, py), fill=hexa('#2a3a4c'))
    # canos (o tom azul-esverdeado do fundo)
    def cano(pts, w=5, c1='#16383c', c2='#215a5a', c3='#0d2227'):
        for a, b in zip(pts, pts[1:]):
            d.line([a, b], fill=hexa(c1), width=w)
        for a, b in zip(pts, pts[1:]):
            if a[1] == b[1]: d.line([(a[0], a[1] - w // 2), (b[0], b[1] - w // 2)], fill=hexa(c2)); d.line([(a[0], a[1] + w // 2), (b[0], b[1] + w // 2)], fill=hexa(c3))
            else: d.line([(a[0] - w // 2, a[1]), (b[0] - w // 2, b[1])], fill=hexa(c2)); d.line([(a[0] + w // 2, a[1]), (b[0] + w // 2, b[1])], fill=hexa(c3))
    cano([(0, 22), (120, 22), (120, 60), (190, 60), (190, 22), (LW, 22)], 7)
    cano([(0, 34), (96, 34), (96, 84), (60, 84)], 5)
    cano([(214, 40), (214, 92), (300, 92), (300, 40), (214, 40)], 5)
    cano([(240, 56), (240, 76), (276, 76), (276, 56), (240, 56)], 3, '#132c33', '#1d4a4c', '#0b1b20')
    for x, y in ((120, 22), (190, 22), (96, 34), (214, 40), (300, 40), (214, 92), (300, 92)):
        d.rectangle([x - 4, y - 4, x + 4, y + 4], fill=hexa('#1b4548')); d.rectangle([x - 4, y - 4, x + 4, y - 4], fill=hexa('#2c7570'))
    # painel com luzinhas
    d.rectangle([146, 74, 170, 96], fill=hexa('#0d1119')); d.rectangle([146, 74, 170, 74], fill=hexa('#27364a'))
    d.rectangle([150, 87, 166, 91], fill=hexa('#123a40'))
    # faixa de aviso e teto
    d.rectangle([0, 0, LW, 7], fill=hexa('#0a0d14')); d.rectangle([0, 7, LW, 8], fill=hexa('#26344a'))
    for x in range(0, LW, 12): d.polygon([(x, 100), (x + 6, 100), (x + 2, 104), (x - 4, 104)], fill=hexa('#3a3410'))
    # piso
    d.rectangle([0, PISO, LW, LH], fill=hexa('#1d1930')); d.rectangle([0, PISO, LW, PISO + 1], fill=hexa('#7468a8')); d.rectangle([0, PISO + 2, LW, PISO + 4], fill=hexa('#3b335c'))
    for x in range(0, LW, 22): d.line([x, PISO + 2, x, LH], fill=hexa('#120f20')); d.point((x + 1, PISO + 1), fill=hexa('#a79be0'))
    return im

def rastro(d, g, x0, x1, y, forte=1.0):
    """risco de bala: ponta branca, corpo amarelo, cauda sumindo"""
    n = int(x1 - x0)
    for i in range(n):
        k = i / max(1, n - 1); a = int(255 * (k ** 1.6) * forte)
        cor = (255, 250, 210) if k > .86 else (255, 214, 64) if k > .4 else (255, 150, 40)
        d.point((x0 + i, y), fill=cor + (a,)); g.point((x0 + i, y), fill=cor + (int(a * .9),))

def clarao(im, g, x, y):
    d = ImageDraw.Draw(im); dg = ImageDraw.Draw(g)
    for dd, pts, cor in ((d, [(x, y - 1), (x + 9, y), (x, y + 1)], (255, 240, 170)), (d, [(x, y - 4), (x + 3, y), (x, y + 4), (x - 1, y)], (255, 200, 60)), (d, [(x, y - 2), (x + 5, y), (x, y + 2)], (255, 255, 235))):
        dd.polygon(pts, fill=cor + (255,))
    dg.ellipse([x - 5, y - 6, x + 9, y + 6], fill=(255, 200, 80, 255))

def garra(im, g, cx, cy, r=15, lado=-1):
    """meia-lua da unhada (cheia: laranja por fora, amarelo, miolo quase branco); lado=-1 abre para a esquerda"""
    d = ImageDraw.Draw(im); dg = ImageDraw.Draw(g)
    def lua(rr, recuo, cor, dest):
        a = np.linspace(math.radians(-62), math.radians(62), 24)
        fora = [(cx + lado * rr * math.cos(t), cy + rr * math.sin(t)) for t in a]
        dentro = [(cx + lado * (rr * math.cos(t) - recuo * (math.cos(t) ** 2) * 1.0 - 0), cy + rr * math.sin(t)) for t in a[::-1]]
        dest.polygon(fora + dentro, fill=cor)
    lua(r, 6.5, (236, 104, 36, 255), d); lua(r - 1, 4.6, (255, 176, 56, 255), d); lua(r - 2, 2.6, (255, 240, 170, 255), d)
    lua(r - 1, 3.0, (255, 150, 50, 150), dg)

def alerta(d, x, y):
    for i in range(3):
        d.rectangle([x + i * 3, y, x + i * 3 + 1, y + 4], fill=(255, 60, 70, 255)); d.rectangle([x + i * 3, y + 6, x + i * 3 + 1, y + 7], fill=(255, 60, 70, 255))

def poe(cena, g, im, x, cx):
    """cola o boneco com os pés no piso; os pixels acesos vão também para a camada de brilho"""
    cena.alpha_composite(im, (x - cx, PISO - S.CHAO - 1))

def cena():
    c = fundo(); g = Image.new('RGBA', (LW, LH), (0, 0, 0, 0)); d = ImageDraw.Draw(c); dg = ImageDraw.Draw(g)
    def sombra(x, w=10): d.rectangle([x - w, PISO + 2, x + w, PISO + 3], fill=hexa('#161226') + (255,)); d.rectangle([x - w + 3, PISO + 4, x + w - 3, PISO + 4], fill=hexa('#161226') + (255,))
    itens = []
    # soldados (esquerda)
    for x, classe, pose, f in ((30, 'pesado', 'tiro', .25), (76, 'fuzil', 'tiro', .25), (116, 'atirador', 'tiro', .5)):
        q = S.soldado(pose, f, classe, acabar=False); boca = q.boca; im = q.acabar(); sombra(x)
        itens.append((im, x, S.CX, boca, pose, q.emis))
    for im, x, cx, boca, pose, em in itens:
        poe(c, g, im, x, cx); bx = int(x - cx + boca[0]); by = int(PISO - S.CHAO - 1 + boca[1])
        if pose == 'tiro': clarao(c, g, bx + 1, by)
    b0 = itens[0]; b1 = itens[1]; b2 = itens[2]
    y0 = int(PISO - S.CHAO - 1 + b0[3][1]); y1 = int(PISO - S.CHAO - 1 + b1[3][1]); y2 = int(PISO - S.CHAO - 1 + b2[3][1])
    # zumbis (direita)
    zs = [(192, 'comum', 'bate', .5), (230, 'corredor', 'anda', .125), (266, 'comum', 'anda', .375), (304, 'comum', 'anda', 0.0)]
    d = ImageDraw.Draw(c)
    rastro(d, dg, 66, 104, y0); rastro(d, dg, 204, 258, y0 - 2, .9)                 # balas passam por trás dos zumbis da frente
    rastro(d, dg, 112, 138, y1 + 2); rastro(d, dg, 240, 296, y1 + 3, .85)
    for x, tipo, pose, f in zs:
        sombra(x, 9); c.alpha_composite(Z.zumbi(pose, f, tipo), (x - (Z.W - Z.CX), PISO - Z.CHAO - 1))
    d = ImageDraw.Draw(c)
    rastro(d, dg, 162, 180, y2 + 1, .95)
    for hx, hy in ((260, y0 - 2), (298, y1 + 3)):                                   # faísca do acerto
        d.line([hx - 3, hy - 3, hx + 3, hy + 3], fill=(255, 244, 170, 255)); d.line([hx - 3, hy + 3, hx + 3, hy - 3], fill=(255, 214, 64, 255)); d.point((hx, hy), fill=(255, 255, 255, 255))
        dg.ellipse([hx - 2, hy - 2, hx + 2, hy + 2], fill=(255, 210, 90, 255))
    garra(c, g, 170, PISO - 27, 14)
    alerta(d, 226, PISO - 52); alerta(d, 188, PISO - 54)
    # amplia sem borrar e soma o brilho borrado por cima
    big = c.resize((LW * K, LH * K), Image.NEAREST).convert('RGB')
    gl = g.resize((LW * K, LH * K), Image.NEAREST)
    gb = Image.new('RGB', gl.size, (0, 0, 0)); gb.paste(gl, (0, 0), gl); gb = gb.filter(ImageFilter.GaussianBlur(K * 2.6))
    out = np.clip(np.asarray(big, np.float32) + np.asarray(gb, np.float32) * 1.25, 0, 255).astype(np.uint8)
    return Image.fromarray(out, 'RGB')

def animacao(arq, k=6):
    quadros = []
    for i in range(8):
        f = i / 8.0; W2, H2 = 300, 78; c = Image.new('RGBA', (W2, H2), hexa('#10151f') + (255,)); d = ImageDraw.Draw(c); g = Image.new('RGBA', (W2, H2), (0, 0, 0, 0)); dg = ImageDraw.Draw(g)
        piso = 66; d.rectangle([0, piso, W2, H2], fill=hexa('#1d1930')); d.rectangle([0, piso, W2, piso + 1], fill=hexa('#7468a8')); d.rectangle([0, piso + 2, W2, piso + 4], fill=hexa('#3b335c'))
        for x in range(-22, W2 + 22, 22): d.line([x - int(f * 22) % 22 + 11, piso + 2, x - int(f * 22) % 22 + 11, H2], fill=hexa('#120f20'))
        def poe(im, x, cx, chao): c.alpha_composite(im, (x - cx, piso - chao - 1))
        poe(S.soldado('corre', f, 'fuzil'), 34, S.CX, S.CHAO)
        q = S.soldado('tiro', (i % 4) / 4.0, 'fuzil', acabar=False); boca = q.boca; poe(q.acabar(), 96, S.CX, S.CHAO)
        bx = int(96 - S.CX + boca[0]); by = int(piso - S.CHAO - 1 + boca[1])
        if i % 4 == 1: clarao(c, g, bx + 1, by)
        if i % 4 in (1, 2): rastro(d, dg, bx + 8 + (i % 4 - 1) * 34, bx + 40 + (i % 4 - 1) * 34, by)
        poe(S.soldado('mira', f, 'pesado'), 150, S.CX, S.CHAO)
        c.alpha_composite(Z.zumbi('anda', f, 'comum'), (208 - (Z.W - Z.CX), piso - Z.CHAO - 1))
        c.alpha_composite(Z.zumbi('bate', (i % 4) / 4.0, 'comum'), (240 - (Z.W - Z.CX), piso - Z.CHAO - 1))
        if i % 4 == 2: garra(c, g, 226, piso - 22, 13)
        c.alpha_composite(Z.zumbi('anda', f, 'corredor'), (280 - (Z.W - Z.CX), piso - Z.CHAO - 1))
        big = c.resize((W2 * k, H2 * k), Image.NEAREST).convert('RGB'); gl = g.resize((W2 * k, H2 * k), Image.NEAREST)
        gb = Image.new('RGB', gl.size, (0, 0, 0)); gb.paste(gl, (0, 0), gl); gb = gb.filter(ImageFilter.GaussianBlur(k * 2.4))
        quadros.append(Image.fromarray(np.clip(np.asarray(big, np.float32) + np.asarray(gb, np.float32) * 1.2, 0, 255).astype(np.uint8), 'RGB'))
    quadros[0].save(arq, save_all=True, append_images=quadros[1:], duration=95, loop=0, optimize=False)
    return quadros

if __name__ == '__main__':
    cena().save(sys.argv[1] if len(sys.argv) > 1 else 'amostra_nova.png')
    if len(sys.argv) > 2:
        q = animacao(sys.argv[2]); folha = Image.new('RGB', (q[0].width, q[0].height * 4)); [folha.paste(q[i * 2], (0, i * q[0].height)) for i in range(4)]; folha.resize((folha.width // 2, folha.height // 2), Image.NEAREST).save(sys.argv[2].replace('.gif', '_quadros.png'))
