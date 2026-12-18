# -*- coding: utf-8 -*-
# =========================
# DEFESAS (estilo definitivo): metralhadora automática que fica em cima do muro e esquenta o cano,
# e o arame farpado deitado ao longo da rua. Mesmo acabamento dos soldados (contorno cinza-escuro).
# =========================
import math
from boneco import *
from soldado import LENTE, GRAN, BOTA, CONTORNO
from soldado import METAL as FERRO
METAL = rampa('#2a2e3e', '#4a5068', '#7a829c', '#bcc4dc')     # aço mais claro que o das armas de mão: a torreta precisa aparecer no alto do muro

LATAO = rampa('#6a4a12', '#b0801e', '#e6b93c', '#fff0a0')
OLIVA = rampa('#252f1e', '#3f5230', '#63804a', '#96b673')
AVISO = rampa('#8a5a08', '#e0a012', '#ffd23c', '#fff2a0')
QUENTE = [(120, 40, 34), (226, 58, 40), (255, 96, 44), (255, 200, 120)]

TW, TH, PIVO = 110, 70, (44, 38)
def torreta_base():
    """suporte preso no alto do muro: chapa com parafusos, coluna e garfo. O pivô da arma fica em PIVO."""
    q = Quadro(TW, TH); px, py = PIVO
    q.caixa((px, py + 21), 0, -19, 19, 0, 4.5, METAL, 'chapa'); q.caixa((px, py + 21), 0, -19, 19, 3.4, 4.5, METAL, 'chapa', tom=0)
    for x in (-16, -8, 8, 16): q.caixa((px + x, py + 22), 0, -.9, .9, 0, 1.6, METAL, 'chapa', tom=3)
    q.caixa((px, py + 21), 0, -21, -17, 2, 9, METAL, 'garra', tom=1); q.caixa((px, py + 21), 0, 17, 21, 2, 9, METAL, 'garra', tom=1)   # garras que abraçam o muro
    q.poligono([(px - 9, py + 21), (px - 4.5, py + 9), (px + 4.5, py + 9), (px + 9, py + 21)], METAL, 'coluna', tom=1)
    q.pinta(q.do('coluna') & (q.X < px - 3), METAL[2]); q.pinta(q.do('coluna') & (q.X > px + 3.5), METAL[0])
    q.caixa((px, py + 9), 0, -7, 7, -2.2, 0.6, AVISO, 'anel', tom=1)                         # anel amarelo e preto
    for x in (-6, -2, 2, 6): q.caixa((px + x, py + 9), 0, -1, 0, -2.2, 0.6, [ESCURO] * 4, 'anel', tom=0)
    q.caixa((px, py), 0, -5.5, -3.2, -4, 7.4, METAL, 'garfo', tom=2); q.caixa((px, py), 0, -5.5, 5.5, 5.2, 7.4, METAL, 'garfo', tom=1)
    return q.acabar(contorno=CONTORNO, forca_e=0, forca_d=0, contato=.5)

def torreta_arma(ang=0.0, calor=0.0, coice=0.0, olho=True):
    """a arma (gira no pivô). ang em graus (negativo = cano para cima); calor 0..1 avermelha a ponta do cano"""
    q = Quadro(TW, TH); a = rad(ang); o = soma(PIVO, gira((-coice, 0), a))
    def P(u, v): return soma(o, gira((u, v), a))
    # caixa de munição pendurada + fita de balas subindo para a arma
    q.caixa(o, a, -16, -5, 3.0, 13.0, OLIVA, 'municao'); q.caixa(o, a, -16, -5, 3.0, 4.4, OLIVA, 'municao', tom=2)
    q.caixa(o, a, -14, -7, 7.0, 9.4, AVISO, 'municao', tom=1)
    for k in range(5): q.mancha(q.melipse(P(-4.4 + k * 1.5, 3.2 - k * .9), .8, 1.1), LATAO, 2 if k % 2 else 1, 'fita')
    # corpo
    q.caixa(o, a, -17, 9, -5.0, 3.0, METAL, 'corpo'); q.caixa(o, a, -17, -13, -5.0, 3.0, METAL, 'corpo', tom=0)
    q.caixa(o, a, -11, 5, -1.2, 0.2, METAL, 'corpo', tom=0)                                  # ranhura
    q.caixa(o, a, -3, 3, -3.2, -1.8, AVISO, 'corpo', tom=1)                                  # plaquinha
    q.elipse(o, 2.6, 2.6, METAL, 'eixo', brilho=True)
    # sensor (o "olho" que mira sozinho) em cima
    q.caixa(o, a, -10, 1, -10.5, -5.0, OLIVA, 'sensor'); q.caixa(o, a, -10, -8.4, -10.5, -5.0, OLIVA, 'sensor', tom=0)
    q.caixa(o, a, 1, 3.4, -9.8, -5.8, METAL, 'sensor', tom=0)
    if olho: q.caixa(o, a, 2.0, 3.6, -9.0, -6.6, [(255, 70, 60)] * 4, 'sensor', tom=3, emis=True)
    q.mancha(q.mlinha(P(-7, -10.5), P(-9, -16), .5), METAL, 0, 'sensor')                     # anteninha
    # camisa do cano (furada) e cano
    q.caixa(o, a, 9, 27, -3.6, 1.6, METAL, 'camisa')
    for u in (11.5, 15.5, 19.5, 23.5): q.caixa(o, a, u, u + 1.8, -1.9, -0.3, METAL, 'camisa', tom=0)
    q.capsula(P(27, -1.0), P(37, -1.0), 1.5, 1.5, FERRO, 'cano', fino=False)
    q.caixa(o, a, 36, 41, -3.2, 1.2, METAL, 'freio'); q.caixa(o, a, 37.6, 38.8, -2.2, 0.2, METAL, 'freio', tom=0)
    if calor > 0.02:                                                                         # ponta do cano em brasa
        u, v = q.local(o, a)
        for g in ('cano', 'freio', 'camisa'):
            m = q.do(g); f = np.clip((u - (30 - 14 * calor)) / 10.0, 0, 1) * calor
            cor = q.cor.astype(np.float32); alvo = np.array(QUENTE[1] if calor < .5 else QUENTE[2], np.float32)
            cor[m] = cor[m] * (1 - f[m, None] * .9) + alvo * (f[m, None] * .9); q.cor = cor.astype(np.uint8)
            if calor > .45: q.emis |= m & (f > .5)
    q.boca = P(42, -1.0)
    return q.acabar(contorno=CONTORNO, forca_e=0, forca_d=0, contato=.5), q.boca

def arame(larg=150, dano=0.0, semente=3):
    """rolo de arame farpado deitado ao longo da rua, com estacas em X. dano 0..1 amassa e arranca voltas."""
    import random
    rnd = random.Random(semente); Hh = 40; chao = 34
    AR = rampa('#2e3240', '#5d6478', '#9aa4ba', '#eef2ff')
    q = Quadro(larg, Hh)
    def volta(cx, cy, rx, ry, cor, frente):
        k = np.hypot((q.X - cx) / rx, (q.Y - cy) / ry); m = np.abs(k - 1) < (0.42 / min(rx, ry) + .03)
        m &= (q.X >= cx) if frente else (q.X < cx)
        q.mancha(m, [cor] * 4, 0, 'arame')
    alt = 11.5 * (1 - dano * .55); passo = 8.5
    xs = [9 + i * passo for i in range(int((larg - 18) / passo) + 1)]
    xs = [x + rnd.uniform(-.8, .8) for x in xs if rnd.random() > dano * .5]
    for x in xs: volta(x + 3, chao - alt - 3, 5.0, alt * .82, AR[0], False)                  # rolo de trás, escuro
    for x in xs: volta(x + 3, chao - alt - 3, 5.0, alt * .82, mist(AR[0], AR[1], .6), True)
    for x in xs: volta(x, chao - alt - .5, 6.0, alt, AR[1], False)                           # rolo da frente
    for x in xs: volta(x, chao - alt - .5, 6.0, alt, AR[2], True)
    for x in xs:                                                                             # brilho no alto de cada volta e farpas
        q.ponto(x + 1.5, chao - alt * 2 - .2, AR[3], 'arame'); q.ponto(x + 2.5, chao - alt * 2 + .4, AR[3], 'arame')
        y = chao - alt * 2 + rnd.uniform(3, alt * 1.5)
        q.ponto(x + 6, y, AR[3], 'arame'); q.ponto(x + 7, y - 1, AR[3], 'arame')
    im = q.acabar(contorno=None, forca_e=0, forca_d=0, contato=0)
    e = Quadro(larg, Hh)
    for cx in (12, larg / 2, larg - 12):                                                     # estacas em X
        t1 = rnd.uniform(-.2, .2) * dano * 3
        e.mancha(e.mlinha((cx - 6, chao), (cx + 5 + t1 * 8, chao - 22 + dano * 6), .95), FERRO, 2, 'estaca')
        e.mancha(e.mlinha((cx + 6, chao), (cx - 5, chao - 22 + dano * 8), .95), FERRO, 3, 'estaca2')
        e.caixa((cx, chao - 10), 0, -1.6, 1.6, -1.2, 1.2, AVISO, 'fita', tom=1)
    est = e.acabar(contorno=CONTORNO, forca_e=0, forca_d=0, contato=.4)
    fo = Image.new('RGBA', (larg, Hh), (0, 0, 0, 0)); fo.alpha_composite(est); fo.alpha_composite(im)
    return fo

if __name__ == '__main__':
    import sys
    k = 4; fo = Image.new('RGBA', (TW * 3 * k, (TH + 44) * k), (126, 140, 150, 255))
    for i, (ang, cal) in enumerate(((0, 0), (-14, .5), (10, 1))):
        c = Image.new('RGBA', (TW, TH), (0, 0, 0, 0)); c.alpha_composite(torreta_base()); c.alpha_composite(torreta_arma(ang, cal)[0])
        fo.alpha_composite(c.resize((TW * k, TH * k), Image.NEAREST), (i * TW * k, 0))
    fo.alpha_composite(arame(150).resize((150 * k, 40 * k), Image.NEAREST), (0, TH * k)); fo.alpha_composite(arame(150, .6).resize((150 * k, 40 * k), Image.NEAREST), (160 * k, TH * k))
    fo.save(sys.argv[1])
