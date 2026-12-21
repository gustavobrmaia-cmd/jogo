# -*- coding: utf-8 -*-
# =========================
# EFEITOS (estilo definitivo): explosões em 3 tamanhos, fumaça, gosma, labareda, poeira, clarão de tiro, impacto e poça.
# Tudo desenhado como "nuvens" de bolas (silhueta de couve-flor), pintadas em faixas de cor (sem degradê): o fogo vai do
# branco ao vermelho conforme esfria e vira fumaça; a fumaça e a gosma têm 4 tons com a luz vindo de cima à esquerda.
# Cada função devolve uma lista de (imagem, âncora). Conferir:  python3 efeitos.py saida.png
# =========================
import math, random
import numpy as np
from PIL import Image
from boneco import rampa, hexa

LUZ = (-0.52, -0.85)
FOGO = [hexa(c) for c in ('#8a2a12', '#d0481a', '#f47a1e', '#ffb02e', '#ffe45c', '#fffbe0')]     # do mais frio ao mais quente
FUMO = rampa('#1f1a28', '#3b3346', '#5c5268', '#80768c')
FUMO_C = rampa('#2c2636', '#4c4458', '#70667e', '#9c92a8')                                        # fumaça clara (cano, escapamento)
GOS = rampa('#124026', '#2f8a4e', '#62d884', '#c0ffd6')
PO = rampa('#2e2444', '#4a3a6a', '#6a5a78', '#9c8caa')

def _grade(W, H):
    yy, xx = np.mgrid[0:H, 0:W]; return xx + .5, yy + .5

def _borda(m):
    d = m.copy(); d[1:] &= m[:-1]; d[:-1] &= m[1:]; d[:, 1:] &= m[:, :-1]; d[:, :-1] &= m[:, 1:]
    return m & ~d

def nuvem(W, H, lobos, R, chao=None, fogo=True, quente=FOGO):
    """lobos = [(cx, cy, raio, calor)]. Silhueta = união das bolas; tom pela bola de cima; calor pinta por cima em faixas."""
    X, Y = _grade(W, H); dens = np.full((H, W), -1.0); calor = np.zeros((H, W)); lv = np.zeros((H, W))
    for cx, cy, r, h in lobos:
        if r < .7: continue
        dx = (X - cx) / r; dy = (Y - cy) / r; f = 1 - (dx * dx + dy * dy)
        m = f > dens; lv[m] = (dx * LUZ[0] + dy * LUZ[1])[m]; dens = np.maximum(dens, f)
        if h > 0: calor = np.maximum(calor, np.clip(f, 0, 1) ** .75 * h)
    m = dens > 0
    if chao is not None: m &= Y <= chao
    tom = np.ones((H, W), np.int8); tom[lv > .22] = 2; tom[lv > .58] = 3; tom[lv < -.30] = 0
    tom[_borda(m)] = 0                                                                        # contorno: o tom mais escuro
    rgb = np.array(R[:4], np.uint8)[tom]
    if fogo:
        for i, l in enumerate((.10, .24, .40, .58, .78, .96)): rgb[calor > l] = quente[i]
    im = np.zeros((H, W, 4), np.uint8); im[..., :3] = rgb; im[..., 3] = m * 255
    return Image.fromarray(im, 'RGBA')

def _corta(im, anc):
    bb = im.getbbox()
    if not bb: return Image.new('RGBA', (1, 1), (0, 0, 0, 0)), (0, 0)
    return im.crop(bb), (int(round(anc[0] - bb[0])), int(round(anc[1] - bb[1])))

def _suave(x): x = min(1.0, max(0.0, x)); return x * x * (3 - 2 * x)

def _estrela(W, H, o, raios, nucleo, cores=FOGO):
    """clarão: núcleo redondo + raios pontudos; raios = [(ângulo, comprimento, meia largura)]"""
    X, Y = _grade(W, H); c = np.clip(1 - np.hypot(X - o[0], Y - o[1]) / max(nucleo, .01), 0, 1) * 1.25
    for ang, L, w in raios:
        ca, sa = math.cos(ang), math.sin(ang); u = (X - o[0]) * ca + (Y - o[1]) * sa; v = -(X - o[0]) * sa + (Y - o[1]) * ca
        lw = w * np.clip(1 - u / L, 0, 1); f = np.where((u > -w) & (u < L) & (lw > .05), (1 - np.abs(v) / np.maximum(lw, .05)) * (1 - u / L * .55), 0)
        c = np.maximum(c, np.clip(f, 0, 1.2))
    m = c > .12; rgb = np.zeros((H, W, 3), np.uint8)
    for i, l in enumerate((.12, .26, .42, .58, .76, .94)): rgb[c > l] = cores[i]
    im = np.zeros((H, W, 4), np.uint8); im[..., :3] = rgb; im[..., 3] = m * 255
    return Image.fromarray(im, 'RGBA')

# ---------- explosão (âncora = o ponto do chão onde estourou) ----------
def explosao(R=44, n=10, semente=1):
    rnd = random.Random(semente); K = 22 + int(R / 5); lobos = [(-math.pi / 2, .16 * R, .5 * R, 0.0, 1.2, .1)]
    for k in range(K):
        ang = rnd.uniform(-math.pi, 0) if k % 5 else rnd.uniform(-math.pi * 1.08, math.pi * .08)
        dist = rnd.uniform(.3, 1.0) * R
        lobos.append((ang, dist, rnd.uniform(.26, .46) * R * (1.2 - dist / R * .5), rnd.uniform(0, .2), rnd.uniform(.8, 1.1), rnd.uniform(-.3, .3)))
    brasas = [(rnd.uniform(-math.pi * .95, -math.pi * .05), rnd.uniform(1.25, 2.0) * R, rnd.uniform(1.3, 2.3) + R / 40.0) for _ in range(7 + int(R / 9))]
    W, H = int(R * 4.6), int(R * 3.6); ox, oy = W / 2, H - 5; sai = []
    for i in range(n):
        t = i / (n - 1.0); L = []
        for ang, dist, r0, atr, h0, hk in lobos:
            tt = max(0.0, t - atr * .45); e = 1 - (1 - min(1.0, tt * 1.7)) ** 3
            cx = ox + math.cos(ang) * dist * e; cy = oy + math.sin(ang) * dist * e * .82 - R * .62 * t * t - r0 * .35
            r = r0 * (.34 + .66 * min(1.0, tt * 3.4)) * (1 - _suave((t - .5 - atr * .8) / .5) * .9)
            L.append((cx, cy, r, h0 * max(0.0, 1.7 - t * 2.7 - dist / R * .55 + hk)))
        if 0 < t < .9:                                                                        # brasas voando para fora
            for ang, dist, r0 in brasas:
                e = 1 - (1 - t) ** 2; L.append((ox + math.cos(ang) * dist * e, oy + math.sin(ang) * dist * e * .9 + R * 1.1 * t * t - 3, r0 * (1.1 - t), 1.3 - t * .8))
        im = nuvem(W, H, L, FUMO, chao=oy + 2)
        if i == 0:                                                                            # o estalo: clarão em estrela por cima
            rs = [(-math.pi / 2 + (k - 3.5) * .52 + rnd.uniform(-.1, .1), R * rnd.uniform(.95, 1.45), R * .13) for k in range(8)]
            im.alpha_composite(_estrela(W, H, (ox, oy - R * .3), rs, R * .5))
        elif i == 1:
            rs = [(-math.pi / 2 + (k - 2.5) * .7 + rnd.uniform(-.1, .1), R * rnd.uniform(1.2, 1.6), R * .07) for k in range(6)]
            est = _estrela(W, H, (ox, oy - R * .4), rs, R * .2); im2 = Image.new('RGBA', (W, H), (0, 0, 0, 0)); im2.alpha_composite(est); im2.alpha_composite(im); im = im2
        a = np.array(im); a[int(oy + 2):, :, 3] = 0; sai.append(_corta(Image.fromarray(a, 'RGBA'), (ox, oy)))
    return sai

# ---------- fumaça (âncora = o meio da nuvem quando nasce) ----------
def fumaca(R=13, n=6, semente=3, cores=FUMO_C):
    rnd = random.Random(semente); lobos = [(rnd.uniform(0, 6.28), rnd.uniform(.2, .75) * R, rnd.uniform(.5, .8) * R, rnd.uniform(0, .3)) for _ in range(6)] + [(0, 0, .8 * R, 0)]
    W, H = int(R * 4.2), int(R * 5); ox, oy = W / 2, H - R * 1.6; sai = []
    for i in range(n):
        t = i / (n - 1.0); L = []
        for ang, dist, r0, atr in lobos:
            e = .45 + .75 * _suave(t * 1.3); r = r0 * (.55 + .5 * _suave(t * 2)) * (1 - _suave((t - .45 - atr) / .55) * .92)
            L.append((ox + math.cos(ang) * dist * e * 1.25, oy + math.sin(ang) * dist * e - R * 1.5 * t, r, 0))
        sai.append(_corta(nuvem(W, H, L, cores, fogo=False), (ox, oy)))
    return sai

# ---------- gosma estourando (âncora = o meio) ----------
def gosma(R=15, n=6, semente=5):
    rnd = random.Random(semente); gotas = [(rnd.uniform(0, 6.28), rnd.uniform(.9, 2.1) * R, rnd.uniform(.14, .26) * R) for _ in range(11)]
    W, H = int(R * 6), int(R * 6); ox, oy = W / 2, H / 2; sai = []
    for i in range(n):
        t = i / (n - 1.0); L = [(ox, oy, R * (.55 + .5 * _suave(t * 4)) * (1 - _suave((t - .2) / .6)), 0)]
        for k, (ang, dist, r0) in enumerate(gotas):
            e = 1 - (1 - min(1.0, t * 1.5)) ** 2; x = ox + math.cos(ang) * dist * e; y = oy + math.sin(ang) * dist * e * .8 + R * 1.5 * t * t
            L.append((x, y, r0 * (1.25 - t * .95), 0))
            if t < .45:                                                                       # o fio que liga a gota ao meio, no começo
                for s in (.35, .62, .85): L.append((ox + (x - ox) * s, oy + (y - oy) * s, r0 * (.9 - t * 1.6) * (1.1 - s * .4), 0))
        im = nuvem(W, H, L, GOS, fogo=False)
        if i == 0: im.alpha_composite(_estrela(W, H, (ox, oy), [(k * 1.05 + .3, R * 1.5, R * .2) for k in range(6)], R * .55, cores=[GOS[0], GOS[1], GOS[2], GOS[2], GOS[3], (240, 255, 244)]))
        sai.append(_corta(im, (ox, oy)))
    return sai

# ---------- labareda (lança-chamas, zumbi pegando fogo; âncora = o meio) ----------
def labareda(R=7, n=6, semente=7):
    rnd = random.Random(semente); lobos = [(0, 0, 1.0, 0)] + [(rnd.uniform(-.9, .9), rnd.uniform(-1.6, -.4), rnd.uniform(.45, .7), rnd.uniform(0, .25)) for _ in range(4)]
    W, H = int(R * 5), int(R * 7); ox, oy = W / 2, H - R * 2; sai = []
    for i in range(n):
        t = i / (n - 1.0); L = []
        for dx, dy, r0, atr in lobos:
            r = R * r0 * (.7 + .5 * _suave(t * 2.5)) * (1 - _suave((t - .55 - atr) / .45) * .9)
            L.append((ox + dx * R * (.6 + t * .7), oy + dy * R * (.7 + t * 1.1) - R * .9 * t, r, max(0.0, 1.25 - t * 1.5 + dy * .12)))
        sai.append(_corta(nuvem(W, H, L, FUMO), (ox, oy)))
    return sai

# ---------- poeira rente ao chão (âncora = o chão no meio) ----------
def poeira(R=8, n=5, semente=9):
    rnd = random.Random(semente); lobos = [(rnd.uniform(-1.5, 1.5), rnd.uniform(.5, .95), rnd.uniform(0, .25)) for _ in range(5)]
    W, H = int(R * 7), int(R * 4); ox, oy = W / 2, H - 2; sai = []
    for i in range(n):
        t = i / (n - 1.0); L = []
        for dx, r0, atr in lobos:
            r = R * r0 * (.6 + .6 * _suave(t * 2)) * (1 - _suave((t - .4 - atr) / .6) * .93)
            L.append((ox + dx * R * (.5 + t * .9), oy - r * .7 - R * .9 * t, r, 0))
        sai.append(_corta(nuvem(W, H, L, PO, chao=oy, fogo=False), (ox, oy)))
    return sai

# ---------- clarão na boca da arma, apontando para a direita (âncora = a ponta do cano) ----------
def clarao(L=18, n=3, grande=False):
    W, H = int(L * 2.6), int(L * 2.2); ox, oy = L * .5, H / 2; sai = []
    for i in range(n):
        k = [1.0, .66, .36, .2][i]; w = L * (.34 if grande else .26)
        rs = [(0, L * 1.5 * k, w * k), (.95, L * .7 * k, w * .7 * k), (-.95, L * .7 * k, w * .7 * k), (2.1, L * .38 * k, w * .6 * k), (-2.1, L * .38 * k, w * .6 * k)]
        if grande: rs += [(.45, L * 1.05 * k, w * .6 * k), (-.45, L * 1.05 * k, w * .6 * k)]
        im = _estrela(W, H, (ox, oy), rs, L * .42 * k)
        if i == n - 1:                                                                        # no fim sobra um fiapo de fumaça
            fu = nuvem(W, H, [(ox + L * .5, oy - L * .15, L * .3, 0), (ox + L * .85, oy - L * .32, L * .22, 0)], FUMO_C, fogo=False); fu.alpha_composite(im); im = fu
        sai.append(_corta(im, (ox, oy)))
    return sai

# ---------- impacto da bala no zumbi (âncora = o meio) ----------
def impacto(R=7, n=4):
    W, H = R * 6, R * 6; ox, oy = W / 2, H / 2; sai = []; cores = [GOS[0], GOS[1], GOS[2], GOS[2], GOS[3], (244, 255, 246)]
    for i in range(n):
        t = i / (n - 1.0); im = _estrela(W, H, (ox, oy), [(k * 1.26 + .5, R * (1.2 + t * 1.3), R * .32 * (1 - t * .7)) for k in range(5)], R * .75 * (1 - t), cores=cores)
        if i >= 2:
            gt = nuvem(W, H, [(ox + math.cos(k * 1.26 + .5) * R * (1.3 + t), oy + math.sin(k * 1.26 + .5) * R * (1.3 + t) + R * t, R * .3 * (1.4 - t), 0) for k in range(5)], GOS, fogo=False)
            if i == 3: im = gt
            else: im.alpha_composite(gt)
        sai.append(_corta(im, (ox, oy)))
    return sai

# ---------- poça de gosma no chão e o "+" da cura ----------
def poca():
    W, H = 52, 14; X, Y = _grade(W, H); m = np.zeros((H, W), bool)
    for cx, cy, rx, ry in ((24, 7, 20, 5.2), (38, 8, 11, 3.6), (10, 8.4, 8, 3.0), (47, 6, 3, 1.6)): m |= ((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 <= 1
    rgb = np.zeros((H, W, 3), np.uint8); rgb[m] = GOS[1]; rgb[_borda(m)] = GOS[0]
    rgb[m & (((X - 20) / 9.0) ** 2 + ((Y - 5.2) / 1.3) ** 2 <= 1)] = GOS[2]; rgb[m & (((X - 16) / 3.0) ** 2 + ((Y - 4.8) / .7) ** 2 <= 1)] = GOS[3]
    rgb[m & (((X - 37) / 4.0) ** 2 + ((Y - 7) / .8) ** 2 <= 1)] = GOS[2]
    im = np.zeros((H, W, 4), np.uint8); im[..., :3] = rgb; im[..., 3] = m * 255
    return _corta(Image.fromarray(im, 'RGBA'), (26, 7))

def poca_v(semente):
    """mais poças: forma irregular, respingos em volta, duas luzes"""
    rnd = random.Random(semente); W, H = 62, 18; X, Y = _grade(W, H); m = np.zeros((H, W), bool)
    for k in range(5): m |= ((X - 31 - rnd.uniform(-15, 15)) / rnd.uniform(7, 14)) ** 2 + ((Y - 9 - rnd.uniform(-2, 2)) / rnd.uniform(2.4, 4.6)) ** 2 <= 1
    for k in range(9): a = rnd.uniform(0, 6.28); r = rnd.uniform(.4, 1.5); m |= ((X - 31 - math.cos(a) * rnd.uniform(22, 29)) / (r * 1.5)) ** 2 + ((Y - 9 - math.sin(a) * rnd.uniform(5, 7.6)) / r) ** 2 <= 1
    rgb = np.zeros((H, W, 3), np.uint8); rgb[m] = GOS[1]; e = m & ~np.roll(m, 1, 0); rgb[_borda(m)] = GOS[0]; c = np.roll(e, 1, 0) & m & ~_borda(m); rgb[c] = GOS[2]
    for k in range(3): x, y = 31 + rnd.uniform(-12, 12), 9 + rnd.uniform(-2, 1); mm = m & ~_borda(m) & (((X - x) / rnd.uniform(2, 6)) ** 2 + ((Y - y) / .8) ** 2 <= 1); rgb[mm] = GOS[2 + (k % 2)]
    im = np.zeros((H, W, 4), np.uint8); im[..., :3] = rgb; im[..., 3] = m * 255
    return _corta(Image.fromarray(im, 'RGBA'), (31, 9))

def mais():
    im = Image.new('RGBA', (9, 9), (0, 0, 0, 0)); p = im.load()
    for y in range(9):
        for x in range(9):
            d = (2 < x < 6) or (2 < y < 6)
            if d: p[x, y] = (15, 106, 58, 255) if (x in (0, 8) or y in (0, 8) or ((x in (3, 5)) and (y < 3 or y > 5)) or ((y in (3, 5)) and (x < 3 or x > 5))) else (95, 232, 144, 255)
    for q in ((4, 1), (4, 2), (4, 3), (4, 4), (1, 4), (2, 4), (3, 4)): p[q] = (196, 255, 216, 255)
    return im, (4, 4)

def tudo():
    """nome do quadro -> (imagem, âncora)"""
    Q = {}
    def serie(pre, l):
        for i, (im, a) in enumerate(l): Q['%s%d' % (pre, i)] = (im, a)
    serie('exps_', explosao(38, 9, 4)); serie('exp_', explosao(54, 10, 1)); serie('expg_', explosao(78, 11, 2))
    serie('fum_', fumaca(13, 6, 3)); serie('fump_', fumaca(7, 5, 8)); serie('fume_', fumaca(15, 6, 6, FUMO))
    serie('gos_', gosma(13, 6, 5)); serie('gosg_', gosma(24, 7, 11))
    serie('cha_', labareda(6, 6, 7)); serie('chag_', labareda(10, 6, 12))
    serie('po_', poeira(8, 5, 9)); serie('boca_', clarao(13, 3)); serie('bocag_', clarao(34, 4, True)); serie('imp_', impacto(6, 4))
    Q['poca'] = poca(); Q.update(('poca_%d' % k, poca_v(20 + k)) for k in (1, 2, 3)); Q['cura_0'] = mais()
    return Q

if __name__ == '__main__':
    import sys, os
    K = int(os.environ.get('K', 2)); Q = tudo(); grupos = {}
    for n in Q:
        g = n.rstrip('0123456789'); grupos.setdefault(g, []).append(n)
    linhas = []
    for g, ns in grupos.items():
        ns.sort(key=lambda n: int(n[len(g):] or 0)); cima = max(Q[n][1][1] for n in ns); baixo = max(Q[n][0].height - Q[n][1][1] for n in ns)
        esq = max(Q[n][1][0] for n in ns); dire = max(Q[n][0].width - Q[n][1][0] for n in ns); cw = esq + dire + 4
        lin = Image.new('RGBA', (cw * len(ns), cima + baixo + 4), (44, 34, 66, 255))
        for i, n in enumerate(ns): lin.alpha_composite(Q[n][0], (i * cw + 2 + esq - Q[n][1][0], 2 + cima - Q[n][1][1]))
        linhas.append(lin)
    # empilha em 2 colunas para caber
    W = max(l.width for l in linhas); H = sum(l.height for l in linhas); fo = Image.new('RGBA', (W, H), (44, 34, 66, 255)); y = 0
    for l in linhas: fo.alpha_composite(l, (0, y)); y += l.height
    fo.resize((W * K, H * K), Image.NEAREST).save(sys.argv[1]); print(sys.argv[1], W * K, H * K, len(Q), 'quadros')
