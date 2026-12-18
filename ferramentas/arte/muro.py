# -*- coding: utf-8 -*-
# =========================
# MUROS (estilo definitivo): os 3 muros em 3 estados (inteiro, rachado, quase caindo), o entulho de cada um e as chapas do reforço.
# Cada muro atravessa a rua: 5 FATIAS, da mais perto (embaixo, à esquerda) à mais longe (cada uma +4 px para a direita e -9,3 px para cima).
# A fatia tem 49 px de largura e o tampo a 112 px do chão: é onde pisam as metralhadoras (cena.js: topoXY). Nomes e âncoras iguais aos antigos:
#   muro<1..3>_<0..2> (âncora = o chão no meio da fatia da frente) · entulho<1..3> · d_reforco
# 1 = paliçada de toras com sacos de areia e arame · 2 = concreto com viga de aço · 3 = chapas de aço rebitadas
# Conferir: python3 muro.py saida.png
# =========================
import math, random
import numpy as np
from PIL import Image
from boneco import *
from veiculo import ACO, FERRO, MAD, AVISO, LATAO, LANT, acaba
from quartel import CONC, saco, listras

FW, FH, CH, CX = 52, 124, 120, 26          # fatia: largura, altura, chão e meio
PASSO = (4.0, -9.33); NF = 5
CHAPA = rampa('#2a3248', '#48587a', '#7488ac', '#b6c8e6')
LASCA = rampa('#6a4a26', '#9a743e', '#c89c5c', '#ecc88c')      # madeira nova, onde a tora quebrou
ARAME = rampa('#2e3240', '#5d6478', '#9aa4ba', '#eef2ff')
FULIGEM = (22, 20, 30)

def _cola(base, im):
    base.alpha_composite(im); return base
def _fura(q, m, grupos=None):
    """arranca um pedaço (fica vazado)"""
    if grupos is not None:
        g = np.zeros(q.X.shape, bool)
        for n in grupos: g |= q.do(n)
        m = m & g
    q.a &= ~m
def _racha(q, pts, cor, larg=.5):
    for a, b in zip(pts, pts[1:]): q.pinta(q.mlinha(a, b, larg), cor)

# ---------- 1: paliçada ----------
def fatia1(dano, sem):
    rnd = random.Random(sem); q = Quadro(FW, FH); xs = [6.5, 16.2, 26, 35.8, 45.5]
    alt = [103.0] * 5; incl = [0.0] * 5; quebrada = set()
    if dano >= 1: i = rnd.choice([1, 2, 3]); quebrada.add(i); alt[i] = rnd.uniform(80, 90)
    if dano >= 2:
        j = rnd.choice([k for k in range(5) if k not in quebrada]); quebrada.add(j); alt[j] = rnd.uniform(52, 64)
        k = rnd.choice([k for k in range(5) if k not in quebrada]); incl[k] = rnd.choice([-3.0, 3.0])
    for i, x in enumerate(xs):
        g = 'tora%d' % i; xt = x + incl[i]
        q.capsula((x, CH - 12), (xt, CH - alt[i]), 4.5, 4.3, MAD, g); m = q.do(g)
        for dx, cor in ((-1.6, MAD[1]), (1.4, MAD[0])):                                        # veios
            q.pinta(m & (np.abs(q.X - (x + dx + incl[i] * (CH - 12 - q.Y) / 90.0)) < .5) & (np.mod(q.Y + i * 9 + dx * 5, 21) < 13), cor)
        ky = CH - 28 - (i * 23 + sem * 7) % 60; q.pinta(m & (np.hypot(q.X - x, (q.Y - ky) * .75) < 1.5), MAD[0])   # nó
        if i in quebrada:
            y0 = CH - alt[i]; q.poligono([(xt - 4.5, y0 + 2), (xt - 2.4, y0 - 5.5), (xt - .6, y0 - 1), (xt + 1.8, y0 - 7.5), (xt + 4.5, y0 + 2)], LASCA, g + 'l', tom=1)
            q.pinta(q.do(g + 'l') & (q.X < xt - .8), LASCA[2])
        else:
            y0 = CH - alt[i]; q.poligono([(xt - 4.5, y0 + 1), (xt - .2, y0 - 9), (xt + 4.5, y0 + 1)], MAD, g + 'p', tom=1); p = q.do(g + 'p')
            q.pinta(p & (q.X < xt - .9), MAD[2]); q.pinta(p & (q.X > xt + 1.6), MAD[0])
    for n, y in enumerate((CH - 38, CH - 82)):                                                 # cintas de ferro com parafusos
        u1 = 23.6
        if dano >= 2 and n == 1: u1 = 2.0
        q.caixa((CX, y), 0, -23.6, u1, -1.9, 1.9, FERRO, 'cinta%d' % n); c = q.do('cinta%d' % n)
        for x in xs:
            if x - CX < u1: q.pinta(c & (np.hypot(q.X - x, q.Y - y) < .9), ACO[3])
        if u1 < 20: q.mancha(q.mlinha((CX + u1, y), (CX + u1 + 7, y + 12), .9), FERRO, 0, 'cinta_solta')
    if dano >= 1:                                                                              # marcas de garra e fuligem
        for _ in range(3 * dano):
            x = rnd.uniform(6, 44); y = CH - rnd.uniform(22, 74); _racha(q, [(x, y), (x + 3, y + 5), (x + 2, y + 9)], MAD[0])
        q.escurece((np.hypot(q.X - rnd.uniform(14, 38), (q.Y - (CH - rnd.uniform(40, 70))) * .8) < 6 + 3 * dano), .34)
    # sacos de areia no pé
    for k, x in enumerate((4, 21, 38)): saco(q, (x + 4.5, CH - 14.3), 8.8, 5.0, k)
    for k, x in enumerate((-3, 13.5, 30, 46.5)): saco(q, (x + 4.5, CH - 5.0), 8.8, 5.0, k + 1)
    im = acaba(q)
    # arame farpado em cima das pontas (sem contorno: é fino)
    w = Quadro(FW, FH)
    for i, x in enumerate(xs):
        if i in quebrada or (dano >= 2 and i % 2 == 0): continue
        cx, cy, rx, ry = x + incl[i], CH - alt[i] - 3.5, 5.6, 5.4
        k = np.hypot((w.X - cx) / rx, (w.Y - cy) / ry); m = np.abs(k - 1) < .11
        w.mancha(m & (w.X < cx), [ARAME[1]] * 4, 0, 'arame'); w.mancha(m & (w.X >= cx), [ARAME[2]] * 4, 0, 'arame')
        w.ponto(cx + 1.5, cy - ry + .2, ARAME[3], 'arame'); w.ponto(cx - 3.5, cy + 2.5, ARAME[3], 'arame'); w.ponto(cx + 4.5, cy + 1.5, ARAME[3], 'arame')
    return _cola(im, w.acabar(contorno=None, forca_e=0, forca_d=0, contato=0))

# ---------- 2: concreto ----------
def fatia2(dano, sem):
    rnd = random.Random(sem); q = Quadro(FW, FH)
    q.poligono([(1.5, CH), (1.5, CH - 15), (5.5, CH - 26), (5.5, CH - 101), (46.5, CH - 101), (46.5, CH - 26), (50.5, CH - 15), (50.5, CH)], CONC, 'conc', tom=1); m = q.do('conc')
    q.pinta(m & (q.X < 8.6) & (q.Y < CH - 26), CONC[2]); q.pinta(m & (q.X > 43.4) & (q.Y < CH - 26), CONC[0])        # luz de um lado, sombra do outro
    q.pinta(m & (q.Y > CH - 15.6) & (q.Y < CH - 14.4), CONC[3]); q.pinta(m & (q.Y > CH - 2.6), CONC[0]); q.pinta(m & (q.Y > CH - 26) & (q.Y < CH - 15.6) & (q.X < 9), CONC[2])
    for y in (CH - 50, CH - 77): q.pinta(m & (np.abs(q.Y - y) < .5), CONC[0]); q.pinta(m & (np.abs(q.Y - y - 1) < .5) & (q.X < 43), CONC[2])   # juntas da forma
    for y in (CH - 38, CH - 89):
        for x in (12, 40): q.pinta(m & (np.hypot(q.X - x, q.Y - y) < 1.2), CONC[0]); q.pinta(m & (np.hypot(q.X - x - .5, q.Y - y - 1.2) < .6), CONC[3])
    for _ in range(16):                                                                        # poros do concreto
        x = rnd.uniform(9, 43); y = CH - rnd.uniform(5, 98); q.pinta(m & (np.hypot(q.X - x, q.Y - y) < .6), CONC[0] if rnd.random() < .6 else CONC[2])
    listras(q, (CX, CH - 63.5), 20.5, 3.6, 'aviso')
    if dano >= 1:                                                                              # rachaduras e um canto arrancado, com o ferro à mostra
        x = rnd.uniform(14, 34); pts = [(x, CH - 100)]
        while pts[-1][1] < CH - 30 - (0 if dano > 1 else 30): pts.append((pts[-1][0] + rnd.uniform(-5, 5), pts[-1][1] + rnd.uniform(6, 11)))
        _racha(q, pts, CONC[0], .6); _racha(q, [(pts[1][0], pts[1][1]), (pts[1][0] + 7, pts[1][1] + 4)], CONC[0])
        yb = CH - rnd.uniform(34, 52); buraco = q.mpoli([(47, yb - 13), (39, yb - 9), (42, yb - 2), (37, yb + 4), (47, yb + 9)])
        for yy in (yb - 6, yb + 1): q.mancha(q.mlinha((36, yy + 2), (46.5, yy), .55), FERRO, 1, 'ferro')
        _fura(q, buraco, ['conc']); q.pinta(q.do('conc') & q.mpoli([(47, yb - 15), (37, yb - 10), (40, yb - 2), (35, yb + 5), (47, yb + 11)]), CONC[0])
    if dano >= 2:
        ya = CH - rnd.uniform(78, 92); buraco = q.mpoli([(5, ya - 9), (13, ya - 6), (10, ya + 1), (15, ya + 7), (5, ya + 11)])
        for yy in (ya - 3, ya + 4): q.mancha(q.mlinha((5.5, yy), (16, yy + 1.5), .55), FERRO, 1, 'ferro2')
        _fura(q, buraco, ['conc']); q.pinta(q.do('conc') & q.mpoli([(5, ya - 11), (15, ya - 7), (12, ya + 1), (17, ya + 8), (5, ya + 13)]), CONC[0])
        q.escurece(q.do('aviso') & (np.mod(q.X * 3 + q.Y * 5 + sem, 7) < 2), .5)
        q.escurece(np.hypot(q.X - rnd.uniform(16, 36), (q.Y - (CH - rnd.uniform(30, 50))) * .8) < 9, .3)
    # viga de aço e tampo (onde a metralhadora pisa)
    q.caixa((CX, CH - 104.5), 0, -23.5, 23.5, -3.6, 3.6, ACO, 'viga'); v = q.do('viga'); q.pinta(v & (q.Y > CH - 102.4), ACO[0])
    for x in (5, 15.5, 26, 36.5, 47): q.pinta(v & (np.hypot(q.X - x, q.Y - (CH - 105)) < .9), ACO[3])
    q.caixa((CX, CH - 110), 0, -20.5, 20.5, -2, 2, FERRO, 'tampo')
    q.caixa((4.5, CH - 113.5), 0, -1.6, 1.6, -2, 2, FERRO, 'lamp_pe'); q.elipse((4.5, CH - 116.5), 1.9, 1.9, LANT, 'lamp', emis=True)
    return acaba(q)

# ---------- 3: aço ----------
def fatia3(dano, sem):
    rnd = random.Random(sem); q = Quadro(FW, FH)
    q.caixa((CX, CH - 54), 0, -20, 20, -53, 53, longe(ACO), 'dentro', tom=0)                   # por dentro (aparece onde falta chapa)
    q.mancha(q.mlinha((8, CH - 100), (44, CH - 10), .8), longe(FERRO), 2, 'cruz'); q.mancha(q.mlinha((44, CH - 100), (8, CH - 10), .8), longe(FERRO), 1, 'cruz')
    falta = set(); torta = None
    if dano >= 1: torta = rnd.choice([1, 2])
    if dano >= 2: falta.add(rnd.choice([k for k in (1, 2, 3) if k != torta]))
    for k in range(4):
        cy = CH - 20.5 - k * 25.2; g = 'chapa%d' % k
        if k in falta: continue
        ang = rad(rnd.choice([-9, 8])) if k == torta and dano >= 2 else 0.0
        q.caixa((CX + (2 if ang else 0), cy + (3 if ang else 0)), ang, -20.6, 20.6, -11.8, 11.8, CHAPA, g); m = q.do(g)
        q.pinta(m & (np.abs(q.Y - (cy + 11.2)) < .7) & (ang == 0), CHAPA[0])
        for sx in (-17, 17):
            for sy in (-8.5, 8.5):
                p = soma((CX, cy), gira((sx, sy), ang)); q.pinta(m & (np.hypot(q.X - p[0], q.Y - p[1]) < 1.0), CHAPA[3]); q.pinta(m & (np.hypot(q.X - p[0] - .6, q.Y - p[1] - .9) < .6), CHAPA[0])
        if k == torta:                                                                         # amassado e queimado
            ex, ey = CX + rnd.uniform(-9, 9), cy + rnd.uniform(-4, 4); q.escurece(m & (np.hypot(q.X - ex, (q.Y - ey) * 1.2) < 7.5), .42); q.clareia(m & (np.abs(np.hypot(q.X - ex, (q.Y - ey) * 1.2) - 7.5) < .6) & (q.Y < ey), .3)
            _racha(q, [(ex - 6, ey - 2), (ex - 1, ey + 1), (ex + 2, ey - 3), (ex + 7, ey + 2)], CHAPA[0])
    q.mancha(q.mlinha((9, CH - 74), (43, CH - 34), 1.0), ACO, 1, 'trava'); t = q.do('trava'); q.pinta(t & (q.mlinha((9, CH - 74.8), (43, CH - 34.8), .45)), ACO[3])   # trava em diagonal
    listras(q, (CX, CH - 4.4), 20.6, 3.4, 'aviso')
    for n, x in enumerate((4.5, 47.5)):                                                        # pilares em viga, com ponta de latão
        g = 'pilar%d' % n; q.caixa((x, CH - 56.5), 0, -3.2, 3.2, -56.5, 56.5, ACO, g, luz='lado'); m = q.do(g)
        q.pinta(m & (q.X < x - 1.9), ACO[3] if n == 0 else ACO[2]); q.pinta(m & (q.X > x + 1.9), ACO[0])
        for y in range(int(CH - 104), int(CH - 4), 14): q.pinta(m & (np.hypot(q.X - x, q.Y - y) < .9), ACO[0])
        q.poligono([(x - 3.2, CH - 113), (x, CH - 119), (x + 3.2, CH - 113)], LATAO, 'ponta%d' % n, tom=2)
    q.caixa((CX, CH - 110), 0, -20.5, 20.5, -2.2, 2.2, ACO, 'tampo'); q.pinta(q.do('tampo') & (q.Y > CH - 109), ACO[0])
    if dano >= 1: q.escurece(np.hypot(q.X - rnd.uniform(14, 38), (q.Y - (CH - rnd.uniform(20, 90))) * .7) < 7 + 3 * dano, .3)
    return acaba(q)

FATIA = {1: fatia1, 2: fatia2, 3: fatia3}
def _longe(im, f):
    a = np.array(im).astype(np.float32); a[..., :3] = a[..., :3] * (1 - f) + np.array([24, 20, 48], np.float32) * f
    return Image.fromarray(a.astype(np.uint8), 'RGBA')
def muro(tipo, dano):
    dx, dy = PASSO; W = FW + int(dx * (NF - 1)) + 2; H = FH + int(-dy * (NF - 1)) + 2; fo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for i in range(NF - 1, -1, -1):
        im = FATIA[tipo](dano, tipo * 100 + dano * 10 + i)
        fo.alpha_composite(_longe(im, .085 * i) if i else im, (int(round(dx * i)), H - FH + int(round(dy * i))))
    return fo, (CX - 1, H - (FH - CH))

# ---------- entulho (o que sobra quando o muro cai) ----------
EW, EH, ECH = 76, 66, 63
def _pedaco(q, c, r, R, g, rnd, lados=6):
    pts = []
    for k in range(lados):
        a = 2 * math.pi * k / lados + rnd.uniform(-.3, .3); rr = r * rnd.uniform(.7, 1.1); pts.append((c[0] + math.cos(a) * rr * 1.25, c[1] + math.sin(a) * rr * .8))
    q.poligono(pts, R, g, tom=1); m = q.do(g); q.pinta(m & (q.Y < c[1] - r * .28), R[2]); q.pinta(m & (q.Y > c[1] + r * .38), R[0])
def entulho(tipo):
    rnd = random.Random(40 + tipo); q = Quadro(EW, EH)
    if tipo == 1:
        for n, (a, b) in enumerate((((13, ECH - 8), (27, ECH - 44)), ((62, ECH - 6), (50, ECH - 38)), ((38, ECH - 20), (41, ECH - 46)))):   # toras quebradas
            g = 'tora%d' % n; q.capsula(a, b, 4.4, 4.2, MAD, g); d = (b[0] - a[0], b[1] - a[1]); L = math.hypot(*d); u = (d[0] / L, d[1] / L); v = (-u[1], u[0])
            q.poligono([soma(b, (v[0] * 4.4, v[1] * 4.4)), soma(b, (u[0] * 6 + v[0] * 2, u[1] * 6 + v[1] * 2)), soma(b, (u[0] * 1.5, u[1] * 1.5)), soma(b, (u[0] * 8 - v[0] * 2, u[1] * 8 - v[1] * 2)), soma(b, (-v[0] * 4.4, -v[1] * 4.4))], LASCA, g + 'l', tom=1)
        for k, (x, y, rx) in enumerate(((27, 28, 9), (45, 29, 9), (18, 19, 9.5), (36, 20, 9.5), (54, 20, 9.5), (9, 9.5, 9), (27, 10, 9.5), (45, 10, 9.5), (63, 9.5, 9), (-2, 4, 7), (72, 4, 7))):
            saco(q, (x, ECH - y + 4.5), rx, 5.2, k)
        return acaba(q), (27, ECH - 2)
    if tipo == 2:
        for n, (x, y) in enumerate(((20, 8), (52, 9))): q.mancha(q.mlinha((x, ECH - y), (x + (9 if n else -7), ECH - y - 34), .6), FERRO, 1, 'ferro%d' % n)
        blocos = [(38, 34, 13), (22, 26, 11), (54, 25, 12), (12, 13, 11), (33, 14, 12.5), (55, 12, 11.5), (68, 6, 7), (4, 5, 6), (45, 4, 7)]
        for n, (x, y, r) in enumerate(blocos): _pedaco(q, (x, ECH - y), r, CONC, 'p%d' % n, rnd, 6 if n % 2 else 5)
        listras(q, (36, ECH - 22), 7, 2.6, 'aviso')
        return acaba(q), (27, ECH - 2)
    q.capsula((10, ECH - 4), (20, ECH - 50), 3, 3, ACO, 'viga0'); q.poligono([(17, ECH - 52), (20.5, ECH - 58), (24, ECH - 51)], LATAO, 'ponta', tom=2)
    q.capsula((66, ECH - 3), (58, ECH - 30), 3, 3, ACO, 'viga1')
    for n, (x, y, ang, hw) in enumerate(((40, 30, -24, 19), (26, 17, 14, 18), (50, 13, -8, 19), (36, 5, 3, 24))):
        g = 'chapa%d' % n; q.caixa((x, ECH - y), rad(ang), -hw, hw, -6.5, 6.5, CHAPA, g); m = q.do(g)
        for sx in (-hw + 3, hw - 3):
            p = soma((x, ECH - y), gira((sx, -3.5), rad(ang))); q.pinta(m & (np.hypot(q.X - p[0], q.Y - p[1]) < 1.0), CHAPA[3])
        if n == 1: q.escurece(m & (np.hypot(q.X - x - 4, q.Y - (ECH - y)) < 6), .4)
    listras(q, (56, ECH - 3.4), 9, 2.4, 'aviso')
    return acaba(q), (27, ECH - 2)

# ---------- reforço: chapas soldadas na cara do muro da frente ----------
def reforco():
    W, H, ch = 46, 112, 110; q = Quadro(W, H)
    for k in range(3):
        cy = ch - 19 - k * 36; g = 'ch%d' % k; q.caixa((23, cy), 0, -21, 21, -17, 17, CHAPA, g); m = q.do(g)
        q.pinta(m & q.mlinha((6, cy - 11), (40, cy + 11), .5), CHAPA[3]); q.pinta(m & q.mlinha((6, cy - 10), (40, cy + 12), .5), CHAPA[0])   # cordão de solda
        for sx in (-17.5, 17.5):
            for sy in (-13.5, 13.5): q.pinta(m & (np.hypot(q.X - 23 - sx, q.Y - cy - sy) < 1.2), CHAPA[3]); q.pinta(m & (np.hypot(q.X - 23 - sx - .7, q.Y - cy - sy - 1) < .7), CHAPA[0])
    return acaba(q), (22, ch)

def tudo():
    Q = {}
    for tp in (1, 2, 3):
        for d in (0, 1, 2): Q['muro%d_%d' % (tp, d)] = muro(tp, d)
        Q['entulho%d' % tp] = entulho(tp)
    Q['d_reforco'] = reforco()
    return Q

if __name__ == '__main__':
    import sys, os
    K = int(os.environ.get('K', 3)); Q = tudo(); nomes = ['muro%d_%d' % (t, d) for t in (1, 2, 3) for d in (0, 1, 2)] + ['entulho1', 'entulho2', 'entulho3', 'd_reforco']
    ims = [Q[n][0] for n in nomes]; H = max(i.height for i in ims) + 10; W = sum(i.width + 8 for i in ims) + 8
    fo = Image.new('RGBA', (W, H), (90, 80, 120, 255)); x = 8
    for im in ims: fo.alpha_composite(im, (x, H - 5 - im.height)); x += im.width + 8
    fo.resize((W * K, H * K), Image.NEAREST).save(sys.argv[1]); print(sys.argv[1], W * K, H * K)
