# -*- coding: utf-8 -*-
# =========================
# MINA, DETALHE DA RUA e PRIMEIRO PLANO (iguais em todas as fases). Gera em img/cena/:
#   mina.png     1280x120  a terra e a galeria velha, com a galeria VAZADA (o jogo desenha mina_f por trás)
#   mina_f.png   640x120   a caverna funda, que anda mais devagar que a mina (dá profundidade)
#   rua_d.png    1280x84   rachaduras, remendos, bueiros, mato e lixo por cima da rua de cada cenário (meio transparente)
#   beira.png    1280x30   entulho, mato e sacos na beirada da rua, na frente dos pés da tropa
# e js/jogo/arte/atlas_mina.js com as luzes da mina [x, y, raio, cor] (cor 0 lampião, 1 cristal azul, 2 cristal roxo, 3 cogumelo, 4 gosma).
# Uso: python3 ferramentas/arte/mina.py [amostra.png]
# =========================
import os, sys, math, random, json
import numpy as np
from PIL import Image
from relevo import ruido, _hash
from boneco import hexa, mist
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."); PASTA = os.path.join(RAIZ, "img", "cena")
SUBH, RUA, PISO = 120, 84, 108
B4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16
def R(*c): return np.array([hexa(x) for x in c], np.uint8)
TERRA = R('#140c24', '#241636', '#35204a', '#4a2f5a', '#62416c', '#7e5a80'); FUNDA = R('#0c0718', '#140d26', '#1d1434', '#281c44', '#352654')
PEDRA = R('#150e22', '#282038', '#423856', '#615678', '#877ca0', '#b4acc8'); MAD = R('#1e0f14', '#43231c', '#6e3d24', '#9a5c30', '#c6864a', '#ecb878')
FERRO = R('#12121e', '#262c40', '#454e68', '#6c7894', '#9fadc4', '#dce6f2'); CANO = R('#0c1a26', '#17353f', '#286066', '#46958c', '#86d0b8', '#d2fae6')
AZUL = R('#0c3a5c', '#1a78a8', '#3cc4e8', '#a4f4ff', '#ffffff'); ROXO = R('#3a1266', '#7430b4', '#b466ee', '#e6baff', '#ffffff'); OURO = R('#5e3408', '#b06a10', '#f0b02c', '#ffe680', '#fffbe0')
COGU = R('#0c4038', '#168a68', '#3ce0a0', '#b4ffdc', '#ffffff'); GOS = R('#0e3a26', '#1f7a44', '#4ed47a', '#b4ffc8', '#ffffff'); MATO = R('#0e2a26', '#1a4a36', '#2f7446', '#58a452', '#9cd668')

class T:
    def __init__(s, w, h, vira=True): s.w, s.h = w, h; s.a = np.zeros((h, w, 4), np.uint8); s.Y, s.X = np.mgrid[:h, :w]; s.vira = vira
    def dx(s, x): d = s.X - x; return (d + s.w / 2) % s.w - s.w / 2 if s.vira else d      # as pontas emendam
    def cor(s, m, c, al=255): s.a[m] = (*[int(v) for v in c[:3]], al)
    def niv(s, m, R_, n): n = np.clip(np.round(n), 0, len(R_) - 1).astype(int); s.a[m, :3] = R_[n][m]; s.a[m, 3] = 255
    def elipse(s, x, y, rx, ry): return (s.dx(x) / rx) ** 2 + ((s.Y - y) / ry) ** 2 <= 1
    def ret(s, x, y, w, h): d = s.dx(x); return (d >= 0) & (d < w) & (s.Y >= y) & (s.Y < y + h)
    def poli(s, x0, pts):
        X = s.dx(x0); m = np.zeros(X.shape, bool); n = len(pts)
        for i in range(n):
            ax, ay = pts[i]; bx, by = pts[(i + 1) % n]
            if ay == by: continue
            c = ((ay <= s.Y + .5) & (s.Y + .5 < by)) | ((by <= s.Y + .5) & (s.Y + .5 < ay)); m ^= c & (X + .5 < ax + (s.Y + .5 - ay) * (bx - ax) / (by - ay))
        return m
    def linha(s, x0, y0, x1, y1, e=.6):
        X = s.dx(x0); dx, dy = x1 - x0, y1 - y0; L = dx * dx + dy * dy or 1e-6; t = np.clip((X * dx + (s.Y - y0) * dy) / L, 0, 1); return np.hypot(X - dx * t, s.Y - y0 - dy * t) <= e
    def img(s): return Image.fromarray(s.a, 'RGBA')
def borda(m):
    d = m.copy(); d[1:] &= m[:-1]; d[:-1] &= m[1:]; d &= np.roll(m, 1, 1) & np.roll(m, -1, 1); return m & ~d
def rui(q, s, cx, cy):   # ruído que emenda nas pontas
    n = max(1, int(round(q.w / float(cx)))); x = q.X * n / float(q.w); y = q.Y / float(cy); ix = np.floor(x); iy = np.floor(y); fx = x - ix; fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    a = _hash(ix % n, iy, s); b = _hash((ix + 1) % n, iy, s); c = _hash(ix % n, iy + 1, s); d = _hash((ix + 1) % n, iy + 1, s); return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy
def onda(q, amp, f, d=0): return amp * np.sin(q.X * 2 * math.pi / q.w * f + d)

def pedra(q, x, y, r, s, P=PEDRA, esc=0):
    m = q.elipse(x, y, r * 1.35, r); m &= (rui(q, s, 3, 3) > .22) | q.elipse(x, y, r * 1.1, r * .8); d = q.dx(x)
    q.niv(m, P, 2.4 - esc + (-d / r * .7 - (q.Y - y) / r * 1.7) + (rui(q, s + 1, 3, 2.5) - .5) * 1.6); q.cor(borda(m) & (q.Y > y), P[0])
def cristal(q, x, y, alt, larg, ang, C):
    """prisma: três faces (sombra, meio, luz) e a ponta clara"""
    ca, sa = math.cos(ang), math.sin(ang); d = q.dx(x); v = d * -sa * -1 * 0 + (d * sa - (q.Y - y) * ca); u = d * ca + (q.Y - y) * sa   # v = ao longo (para cima), u = atravessado
    lw = np.where(v > alt * .72, larg * np.clip((alt - v) / (alt * .28), 0, 1), larg * (.82 + .18 * np.clip(v / alt, 0, 1))); m = (v >= 0) & (v <= alt) & (np.abs(u) <= lw)
    if not m.any(): return
    t = np.where(u < -lw * .35, 3, np.where(u < lw * .3, 2, 1)).astype(float); t = np.where((v > alt * .72) & (u < 0), 3, t); t = np.where(np.abs(u + lw * .35) < .5, 4, t); t = np.where(v < alt * .2, t - 1, t)
    q.niv(m, C, t); q.cor(borda(m) & (u > 0), C[0])
def cacho(q, x, y, tam, C, rnd, baixo=False):
    # um prisma grande no meio e dois a quatro menores encostados nele, dos de fora para o do meio
    for i in sorted(range(-2, 3), key=lambda k: -abs(k)):
        if abs(i) == 2 and rnd.random() < .35: continue
        a = i * .34 + rnd.uniform(-.09, .09); h = tam * (1.12, .74, .46)[abs(i)] * rnd.uniform(.88, 1.12); cristal(q, x + i * tam * .2, y, h, max(2.2, tam * (.23, .19, .15)[abs(i)]), math.pi - a if baixo else a, C)
def tora(q, x, y, w, h, s):
    m = q.ret(x, y, w, h); d = q.dx(x)
    if h > w: n = 3.4 - d / float(w) * 2.6 + (_hash(d % 97, np.floor(q.Y / 9.0), s) - .5) * 1.5
    else: n = 3.6 - (q.Y - y) / float(h) * 2.8 + (_hash(np.floor(d / 9.0), q.Y, s) - .5) * 1.5
    q.niv(m, MAD, n); q.cor(borda(m) & ((d == w - 1) | (q.Y == y + h - 1)), MAD[0])
def cogumelo(q, x, y, h, L):
    q.niv(q.linha(x, y, x + h * .12, y - h, .9), COGU, np.full(q.X.shape, 3)); r = h * .52; m = q.elipse(x + h * .12, y - h, r, r * .62) & (q.Y <= y - h + 1); q.niv(m, COGU, 2.4 - (q.Y - (y - h + r * .3)) / r * 2.2 - q.dx(x) / r * .5); q.cor(q.ret(int(x - r * .3), int(y - h - r * .3), 2, 1) & m, COGU[4]); L.append([int(x), int(y - h), int(9 + h), 3])

def mina(W=1280):
    q = T(W, SUBH); rnd = random.Random(12); L = []
    # terra em camadas, com torrões e veios
    teto = 40 + onda(q, 2.6, 6) + onda(q, 1.6, 17, 1) + (rui(q, 5, 9, 9) - .5) * 5
    n = 4.6 - q.Y / 15.0 + (rui(q, 1, 22, 7) - .5) * 2.6 + (rui(q, 2, 6, 3.5) - .5) * 1.7; faixa = np.abs(((q.Y + onda(q, 3, 4) + onda(q, 1.5, 11, 2)) % 13) - 6); n = np.where(faixa < 1, n - 1.1, n); n = np.where((faixa >= 1) & (faixa < 2), n + .7, n)
    terra = q.Y < teto; q.niv(terra, TERRA, n); q.niv(terra & (q.Y > teto - 4), TERRA, n - 1.6); q.cor(terra & (q.Y >= teto - 1), TERRA[0])
    q.cor(q.Y < 1, hexa('#0c0716')); q.niv((q.Y >= 1) & (q.Y < 5), PEDRA, 3.4 - (q.Y - 1) * .8 + (rui(q, 9, 8, 2) - .5) * 1.6); q.cor((q.Y >= 1) & (q.Y < 5) & (q.X % 40 == 0), PEDRA[0]); q.cor(q.Y == 5, hexa('#0c0716'))   # laje da rua
    for _ in range(80): x = rnd.randint(0, W); pedra(q, x, rnd.uniform(18, 36), rnd.uniform(1.6, 4.4), rnd.randint(1, 999), esc=.5)
    # raízes que descem da rua
    for _ in range(16):
        x = rnd.randint(0, W); y = 6.0; a = rnd.uniform(-.5, .5)
        for k in range(rnd.randint(8, 17)): x2 = x + math.sin(a) * 2; y2 = y + 2; q.niv(q.linha(x, y, x2, y2, .9 if k < 6 else .5), MAD, np.full(q.X.shape, 2 if k % 3 else 3)); x, y = x2, y2; a += rnd.uniform(-.45, .45)
    # cano que atravessa, com registros e um vazamento
    q.niv((q.Y >= 8) & (q.Y < 14), CANO, 4.2 - (q.Y - 8) * .85); q.cor((q.Y >= 8) & (q.Y < 14) & (q.X % 80 == 79), CANO[0])
    for x in range(20, W, 160): q.niv(q.ret(x, 6, 6, 10), CANO, 4.4 - (q.Y - 6) * .5 - q.dx(x) * .25); q.cor(q.ret(x + 6, 6, 1, 10), CANO[0])
    for x in (420, 980): q.niv(q.elipse(x, 5, 6, 2.4), R('#4a1020', '#a82a34', '#e8564a', '#ff9a7a'), 2.4 - (q.Y - 5)); q.cor(q.ret(x - 1, 6, 2, 3), CANO[0])
    # veios de minério grandes
    for i, (x, y, tam, C, c) in enumerate(((96, 34, 13, AZUL, 1), (300, 30, 10, OURO, 0), (470, 35, 14, ROXO, 2), (668, 31, 12, AZUL, 1), (850, 36, 13, OURO, 0), (1010, 33, 14, ROXO, 2), (1190, 34, 12, AZUL, 1))):
        for k in range(7): pedra(q, x + rnd.uniform(-14, 14), y - rnd.uniform(2, 9), rnd.uniform(2, 3.6), 40 + i * 9 + k)
        cacho(q, x, y - 9, tam, C, rnd, True); L.append([x, y - 4, 26, c if c else 5])
    # escoras com mão-francesa, corda e lampião
    for i, x in enumerate(range(60, W, 160)):
        for dx in (0, 58): tora(q, x + dx, 42, 7, PISO - 42, i * 7 + dx); q.niv(q.ret(x + dx - 1, PISO - 8, 9, 8), FERRO, 3.4 - q.dx(x + dx - 1) * .35); q.cor(q.ret(x + dx - 1, PISO - 8, 9, 1), FERRO[4])
        tora(q, x - 8, 41, 81, 8, i * 5 + 3)
        for sx, a, b in ((x + 7, 0, 13), (x + 57, 0, -13)): m = q.linha(sx, 64, sx + b, 49, 1.9); q.niv(m, MAD, np.full(q.X.shape, 2.6) + (q.Y % 3 == 0) * .8); q.cor(borda(m) & (np.roll(m, 1, 0)) & ~np.roll(m, -1, 0), MAD[0])
        for px_ in (x + 2, x + 61): q.cor(q.ret(px_, 44, 2, 2), FERRO[5]); q.cor(q.ret(px_ + 1, 45, 1, 1), FERRO[1])
        if i % 2 == 0:
            lx = x + 32; q.cor(q.ret(lx, 49, 1, 6), FERRO[2]); q.niv(q.ret(lx - 3, 55, 7, 2), FERRO, np.full(q.X.shape, 3)); q.cor(q.ret(lx - 3, 57, 7, 7), hexa('#ffd86a')); q.cor(q.ret(lx - 2, 58, 4, 4), hexa('#fff6c8')); q.cor(q.ret(lx - 3, 57, 1, 7), FERRO[1]); q.cor(q.ret(lx + 3, 57, 1, 7), FERRO[1]); q.niv(q.ret(lx - 3, 64, 7, 1), FERRO, np.full(q.X.shape, 2)); L.append([lx, 60, 58, 0])
        else:                                                                                  # teia/corda e placa de aviso pintada
            q.niv(q.ret(x + 22, 50, 20, 11), MAD, 3 + (_hash(q.Y, np.zeros(1), i) - .5)); q.cor(borda(q.ret(x + 22, 50, 20, 11)), MAD[0]); q.cor(q.poli(x + 32, [(0, 51.5), (5, 59.5), (-5, 59.5)]), hexa('#ffca3a')); q.cor(q.ret(x + 32, 54, 1, 3), MAD[0]); q.cor(q.ret(x + 32, 58, 1, 1), MAD[0])
    # chão: terra batida, dormentes, trilho, pedregulho
    ch = q.Y >= PISO; q.niv(ch, TERRA, 3.4 - (q.Y - PISO) * .42 + (rui(q, 21, 7, 3) - .5) * 2.0); q.cor(q.Y == PISO, TERRA[4])
    for x in range(4, W, 16): m = q.ret(x, PISO - 1, 9, 3); q.niv(m, MAD, 3.2 - (q.Y - PISO + 1) + (_hash(q.X, np.zeros(1), x) - .5))
    q.cor(q.Y == PISO - 3, FERRO[4]); q.cor(q.Y == PISO - 2, FERRO[2]); q.cor((q.Y == PISO - 3) & (q.X % 37 < 5), FERRO[5])
    for _ in range(70): pedra(q, rnd.randint(0, W), rnd.uniform(PISO + 2, 118), rnd.uniform(1, 2.6), rnd.randint(1, 999), esc=.4)
    # cristais brotando do chão, cogumelos, gosma que escorre, caixotes, carrinho e broca velha
    for x, tam, C, c in ((26, 17, ROXO, 2), (358, 21, AZUL, 1), (530, 14, COGU, 3), (706, 18, ROXO, 2), (1032, 22, AZUL, 1), (1168, 15, ROXO, 2)): cacho(q, x, PISO + 1, tam, C, rnd); L.append([x, PISO - 9, 34, c])
    for x in (200, 207, 213, 560, 566, 878, 884, 891, 1240, 1246): cogumelo(q, x, PISO + 1, rnd.uniform(6, 12), L)
    for x in (318, 660, 1130):
        for k in range(3): xx = x + k * 5 - 5; h = rnd.uniform(9, 24); q.niv(q.linha(xx, 41, xx, 41 + h, 1.1), GOS, np.full(q.X.shape, 2)); q.cor(q.ret(xx, 41, 1, int(h)), GOS[3]); q.niv(q.elipse(xx, 41 + h, 1.9, 2.4), GOS, np.full(q.X.shape, 2)); q.cor(q.ret(xx - 1, int(41 + h - 1), 1, 1), GOS[4])
        m = q.elipse(x, PISO + 2, 15, 2.6); q.niv(m, GOS, 2.4 - (q.Y - PISO - 1) * .9); q.cor(q.elipse(x - 4, PISO + 1, 5, .8), GOS[3]); L.append([x, PISO, 24, 4])
    for x, w, h in ((440, 16, 14), (457, 12, 10), (446, 11, 9), (940, 15, 13)):
        y0 = PISO - h - (14 if x == 446 else 0); m = q.ret(x, y0, w, h); q.niv(m, MAD, 3.4 - (q.Y - y0) / h * 1.4 + (_hash(np.floor((q.Y - y0) / 4.0), np.zeros(1), x) - .5) * 1.2); q.cor(m & ((q.Y - y0) % 5 == 4), MAD[0]); q.cor(borda(m), MAD[0]); q.niv(q.ret(x, y0, 2, h) | q.ret(x + w - 2, y0, 2, h), MAD, 4 - (q.Y - y0) / h * 1.5)
    x = 610; m = q.poli(x, [(-16, PISO - 21), (16, PISO - 21), (12, PISO - 6), (-12, PISO - 6)]); q.niv(m, FERRO, 3.4 - (q.dx(x) + 16) / 32.0 * 1.6 + (rui(q, 33, 4, 4) > .72) * -1.0); q.cor(borda(m), FERRO[0]); q.niv(q.ret(x - 17, PISO - 22, 35, 3), FERRO, 4.4 - (q.Y - PISO + 22))
    for k in range(9): rx = x - 13 + k * 3.2; pedra(q, rx, PISO - 23 - (k % 3) * 1.5, 3.2, 70 + k, OURO if k % 3 == 0 else PEDRA)
    for dx in (-8, 8): m = q.elipse(x + dx, PISO - 6, 4, 4); q.niv(m, FERRO, 3 - np.hypot(q.dx(x + dx), q.Y - PISO + 6) * .5); q.cor(borda(m), FERRO[0]); q.cor(q.ret(x + dx, PISO - 6, 1, 1), FERRO[5])
    x = 816; m = q.ret(x - 14, PISO - 19, 22, 13); q.niv(m, R('#3a1a0c', '#7a3a10', '#c86a18', '#f09a34', '#ffd07a'), 3.2 - (q.Y - PISO + 19) * .22 + (rui(q, 35, 4, 4) > .7) * -1.0); q.cor(borda(m), FERRO[0]); q.niv(q.ret(x - 11, PISO - 16, 8, 5), CANO, np.full(q.X.shape, 1)); m = q.poli(x, [(8, PISO - 19), (26, PISO - 12), (8, PISO - 6)])
    q.niv(m, FERRO, 2 + ((q.dx(x) + (q.Y * .7)) % 5 < 2) * 2); q.cor(borda(m), FERRO[0]); q.niv(q.ret(x - 16, PISO - 6, 27, 5), FERRO, 2.6 - (q.Y - PISO + 6) * .5 + ((q.dx(x) % 4) < 1) * 1.0)
    return q.img(), L

def fundo(W=640):
    """a caverna lá no fundo: paredão escuro, colunas de pedra, cristais distantes e um lago que brilha"""
    q = T(W, SUBH); rnd = random.Random(3); n = 1.4 + (rui(q, 1, 40, 18) - .5) * 2.4 + (rui(q, 2, 11, 7) - .5) * 1.3 + (q.Y - 60) / 60.0; q.niv(np.ones(q.X.shape, bool), FUNDA, n)
    for x in (70, 210, 330, 470, 585):   # luz azulada saindo do fundo
        d = np.clip(1 - np.hypot(q.dx(x) / 58.0, (q.Y - 82) / 34.0), 0, 1); lim = B4[q.Y % 4, q.X % 4]; c = hexa('#2a4a8a') if x % 4 else hexa('#4a2a86')
        for k, l in enumerate((.12, .34, .58)): m = d > l + lim * .16; q.a[m, :3] = (q.a[m, :3] * .72 + np.array(c) * .28).astype(np.uint8)
    for x, w in ((30, 17), (150, 11), (268, 20), (400, 13), (520, 18), (622, 9)):   # colunas (estalactite + estalagmite)
        lw = w * (.42 + .58 * (np.abs(q.Y - 74) / 40.0) ** 1.6); m = np.abs(q.dx(x)) <= lw + (rui(q, x, 5, 5) - .5) * 4; q.niv(m, FUNDA, 2.3 - q.dx(x) / w * 1.3 + (rui(q, x + 1, 5, 9) - .5) * 1.5); q.cor(borda(m), FUNDA[0])
    for x in range(8, W, 21): h = rnd.uniform(6, 20); q.niv(q.poli(x, [(-4, 40), (4, 40), (0, 40 + h)]), FUNDA, np.full(q.X.shape, 1.0)); h = rnd.uniform(4, 13); q.niv(q.poli(x + 9, [(-4, PISO), (0, PISO - h), (4, PISO)]), FUNDA, np.full(q.X.shape, 1.2))
    es = lambda C: (C * np.array([.62, .62, .72])).astype(np.uint8)
    for x, y, tam, C in ((100, PISO - 2, 15, AZUL), (236, PISO - 2, 11, ROXO), (356, PISO - 2, 17, AZUL), (492, PISO - 2, 12, ROXO), (600, PISO - 2, 13, AZUL)): cacho(q, x, y, tam, es(C), rnd)
    for _ in range(50): x, y = rnd.randint(0, W - 1), rnd.randint(46, 98); q.cor(q.ret(x, y, 1, 1), rnd.choice((AZUL[2], ROXO[2], COGU[2])))
    return q.img()

def rua_d(W=1280):
    """só o que muda: sombra (preto transparente) e luz (claro transparente); serve em qualquer cor de rua"""
    q = T(W, RUA); rnd = random.Random(8)
    def som(m, al): q.a[m] = (12, 6, 30, al)
    def luz(m, al): q.a[m] = (226, 206, 255, al)
    n = rui(q, 3, 46, 9); som((q.Y > 11) & (n > .66), 26); luz((q.Y > 11) & (n < .26), 13); som(q.Y >= RUA - 9, 40); som(q.Y >= RUA - 4, 74); luz(q.Y == RUA - 10, 34)   # manchas de óleo e desgaste; a beirada escurece
    g = rui(q, 6, 2.2, 1.6); som((q.Y > 11) & (g > .86), 60); luz((q.Y > 11) & (g < .10), 40)                                                                                   # grão do asfalto
    for _ in range(9):   # remendos de asfalto novo
        x, y, w, h = rnd.randint(0, W), rnd.randint(16, 62), rnd.randint(26, 60), rnd.randint(6, 12); m = q.poli(x, [(0, y), (w, y), (w - h * .5, y + h), (-h * .5, y + h)]); som(m & (g < .8), 52); luz(q.linha(x, y, x + w, y, .5), 44); som(q.linha(x - h * .5, y + h, x + w - h * .5, y + h, .5), 120)
    for _ in range(26):  # rachaduras ramificadas
        x, y = rnd.randint(0, W), rnd.randint(14, 76); a = rnd.choice((0, math.pi)) + rnd.uniform(-.3, .3)
        for k in range(rnd.randint(5, 15)):
            x2 = x + math.cos(a) * 4; y2 = min(82, max(12, y + math.sin(a) * 1.8)); luz(q.linha(x, y + 1, x2, y2 + 1, .5), 46); som(q.linha(x, y, x2, y2, .55), 170)
            if rnd.random() < .22: b = a + rnd.choice((-.9, .9)); som(q.linha(x2, y2, x2 + math.cos(b) * 7, y2 + math.sin(b) * 3.4, .5), 140)
            x, y = x2, y2; a += rnd.uniform(-.55, .55)
    for x, y in ((210, 60), (560, 24), (900, 52), (1180, 28)):   # bueiros
        m = q.elipse(x, y, 13, 3.8); som(m, 190); mm = q.elipse(x, y, 11.4, 2.9); q.a[mm] = (74, 70, 104, 255); q.a[mm & ((q.X + q.Y) % 4 < 2)] = (52, 48, 80, 255); q.a[q.elipse(x, y - .8, 11.4, 2.9) & mm & ~q.elipse(x, y + .6, 11.4, 2.9)] = (142, 138, 176, 255)
    for x0, y in ((330, 38), (980, 66)):   # marcas de freada
        for dy in (0, 7): m = q.linha(x0, y + dy, x0 + 120, y + dy - 3, 1.1); som(m & (_hash(np.floor(q.X / 3.0), np.zeros(1), dy) > .25), 88)
    for _ in range(16):  # crateras de tiro com terra em volta
        x, y, r = rnd.randint(0, W), rnd.randint(18, 74), rnd.uniform(2.4, 5); som(q.elipse(x, y, r, r * .34), 150); luz(q.elipse(x, y + r * .3, r, r * .34) & ~q.elipse(x, y, r, r * .34), 60)
    for _ in range(30):  # mato nas frestas
        x, y = rnd.randint(0, W), rnd.randint(15, 80)
        for k in range(rnd.randint(3, 6)): q.niv(q.linha(x + k * 1.5, y, x + k * 1.5 + rnd.uniform(-2.4, 2.4), y - rnd.uniform(2, 5.5), .45), MATO, np.full(q.X.shape, rnd.randint(1, 3)))
    for _ in range(34):  # lixo: papel, lata, tijolo, caco
        x, y = rnd.randint(0, W), rnd.randint(15, 80); k = rnd.randint(0, 3); som(q.ret(x - 1, y + 2, 7, 1), 120)
        if k == 0: q.cor(q.ret(x, y, 5, 2), (206, 200, 220)); q.cor(q.ret(x + 1, y, 3, 1), (150, 142, 178))
        elif k == 1: q.niv(q.ret(x, y - 1, 4, 3), FERRO, 4.4 - (q.Y - y + 1) * 1.3); q.cor(q.ret(x + 1, y - 1, 1, 3), (214, 74, 74))
        elif k == 2: q.niv(q.ret(x, y - 1, 6, 3), R('#3a141c', '#74303a', '#a8504a', '#d8846a'), 3 - (q.Y - y + 1))
        else: q.cor(q.ret(x, y, 2, 1), (180, 240, 255)); q.cor(q.ret(x + 3, y + 1, 1, 1), (120, 190, 220))
    return q.img()

def beira(W=1280, H=30):
    """primeiro plano: na frente dos pés, escuro e recortado (a luz vem de trás)"""
    q = T(W, H); rnd = random.Random(31); P = (PEDRA * np.array([.62, .60, .74])).astype(np.uint8); M = (MATO * np.array([.62, .7, .8])).astype(np.uint8); D = (MAD * np.array([.62, .6, .74])).astype(np.uint8); F = (FERRO * .7).astype(np.uint8)
    x = 10
    while x < W - 30:
        k = rnd.random(); base = H - 4
        if k < .34:      # monte de entulho com vergalhão
            w = rnd.randint(26, 54)
            for i in range(w // 4): px = x + rnd.uniform(0, w); a = 1 - abs(px - x - w / 2.0) / (w / 2.0); pedra(q, px, base - a * rnd.uniform(1, 9), rnd.uniform(2.4, 5), rnd.randint(1, 999), P)
            for i in range(2): px = x + rnd.uniform(w * .3, w * .7); m = q.linha(px, base - 4, px + rnd.uniform(-7, 7), base - rnd.uniform(13, 22), .7); q.niv(m, F, np.full(q.X.shape, 3))
        elif k < .74:    # touceira de mato
            w = rnd.randint(14, 34)
            for i in range(w): px = x + rnd.uniform(0, w); h = rnd.uniform(4, 14) * (1 - abs(px - x - w / 2.0) / w); q.niv(q.linha(px, base + 1, px + rnd.uniform(-5, 5), base - h, .55), M, np.full(q.X.shape, rnd.choice((0, 1, 1, 2, 3))))
        elif k < .88:    # sacos de areia
            w = 34; S = (R('#1e1824', '#443a40', '#74665a', '#a29278', '#cabc98') * np.array([.66, .64, .78])).astype(np.uint8)
            for (dx, dy) in ((0, 0), (13, 0), (26, 0), (6, -6), (20, -6)): m = q.elipse(x + 7 + dx, base - 3 + dy, 7.4, 3.8); q.niv(m, S, 3 - (q.Y - base + 3 - dy) * .55 + (rui(q, 60 + dx, 3, 3) - .5) * 1.2); q.cor(borda(m), S[0])
        else:            # tábuas quebradas
            w = 30
            for i in range(3): m = q.linha(x + rnd.uniform(0, 8), base - rnd.uniform(0, 3), x + rnd.uniform(18, 32), base - rnd.uniform(3, 14), 1.5); q.niv(m, D, 3 + (_hash(q.X, q.Y, i) - .5)); q.cor(borda(m) & np.roll(m, 1, 0) & ~np.roll(m, -1, 0), D[0])
        x += w + rnd.randint(16, 90)
    for _ in range(90): pedra(q, rnd.randint(0, W), H - rnd.uniform(2, 5), rnd.uniform(.9, 2.2), rnd.randint(1, 999), P)
    return q.img()

def grava(im, nome, cores=0):
    p = os.path.join(PASTA, nome + '.png'); im.save(p, optimize=True); return os.path.getsize(p) // 1024
if __name__ == '__main__':
    m, L = mina(); f = fundo(); d = rua_d(); b = beira(); print([(n, grava(i, n)) for i, n in ((m, 'mina'), (f, 'mina_f'), (d, 'rua_d'), (b, 'beira'))], 'KB', len(L), 'luzes')
    open(os.path.join(RAIZ, 'js', 'jogo', 'arte', 'atlas_mina.js'), 'w', encoding='utf8').write('"use strict";\n// GERADO por ferramentas/arte/mina.py — não editar à mão. Luzes da mina: [x, y, raio, cor] (0 lampião, 1 azul, 2 roxo, 3 cogumelo, 4 gosma, 5 ouro)\nATLAS.mina = { larg: %d, luzes: %s };\n' % (m.width, json.dumps(L, separators=(',', ':'))))
    if len(sys.argv) > 1:
        rua = Image.open(os.path.join(PASTA, 'suburbio', 'rua.png')).convert('RGBA'); v = Image.new('RGBA', (760, 408), (0, 0, 0, 255))
        for k, x0 in enumerate((0, 640)):
            y = k * 204
            for i in range(3): v.alpha_composite(rua, (i * 640, y)) if i * 640 < 760 else None
            v.alpha_composite(d.crop((x0, 0, min(1280, x0 + 760), 84)), (0, y)); v.alpha_composite(f.crop((0, 0, 640, 120)), (0, y + 84)); v.alpha_composite(f.crop((0, 0, 120, 120)), (640, y + 84)); v.alpha_composite(m.crop((x0, 0, min(1280, x0 + 760), 120)), (0, y + 84)); v.alpha_composite(b.crop((x0, 0, min(1280, x0 + 760), 30)), (0, y + 62))
        v.convert('RGB').resize((1520, 816), 0).save(sys.argv[1])
