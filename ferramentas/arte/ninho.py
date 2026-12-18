# -*- coding: utf-8 -*-
# =========================
# NINHO DOS ZUMBIS e POSTO AVANÇADO (estilo definitivo) — as peças do "RTS de lado".
#   ninho_0 / ninho_1 / ninho_2 = inteiro, ferido, quase caindo · ninho_m = o que sobra (monte murcho com poça de gosma)
#   posto_0 = posto abandonado (lanterna apagada) · posto_1 = posto tomado (lanterna verde acesa, rádio ligado)
# O ninho é um monte de casulo roxo com a boca virada para a base (esquerda), bolhas de gosma verde e duas chaminés. Sem osso nem sangue.
# Âncora = o chão no meio. Conferir: python3 ninho.py saida.png
# =========================
import math, random
import numpy as np
from PIL import Image
from boneco import *
from veiculo import FERRO, MAD, LATAO, acaba
from quartel import saco

NW, NH, NCH = 184, 160, 154
CASCA = rampa('#33203c', '#573763', '#84568f', '#bb8cc6')
FUNDO = rampa('#2a1b36', '#473056', '#6c477b', '#9b74ab')     # o que fica atrás: um tom abaixo
TERRA = rampa('#241c2c', '#3d3046', '#5d4c66', '#857490')
GOSMA = rampa('#15512f', '#2f9e4e', '#7fe86c', '#e2ffcf')
BOCA = (14, 9, 22)
PRETO = [BOCA] * 4
PUST = [(72, 62, 7.5), (102, 74, 8.5), (122, 44, 7), (92, 30, 6), (138, 72, 6), (62, 92, 5), (150, 30, 6), (108, 100, 5), (22, 50, 4.5)]

def _veia(q, m, pts, cor):
    for a, b in zip(pts, pts[1:]): q.pinta(m & q.mlinha(a, b, .55), cor)

def ninho(dano):
    rnd = random.Random(11); q = Quadro(NW, NH); chao = q.Y <= NCH
    for i, (x, rx, ry) in enumerate(((18, 20, 7), (166, 20, 7), (92, 78, 9))): q.elipse((x, NCH - 3), rx, ry, TERRA, 'terra%d' % i, corte=chao)
    # lóbulos de trás
    q.elipse((134, NCH - 44), 42, 48, FUNDO, 'lobo_t', corte=chao)
    q.elipse((98, NCH - 88), 36, 31, FUNDO, 'topo', corte=chao)
    # chaminés de carne soltando gás
    for i, (x, y, ang) in enumerate(((80, NCH - 108, -13), (116, NCH - 104, 15))):
        if dano >= 2 and i == 1:                                                    # a da direita já caiu: fica o toco
            p1 = soma((x, y), gira((0, -8), rad(ang))); q.capsula((x, y), p1, 8, 7.4, CASCA, 'cham%d' % i); q.elipse(p1, 6.4, 3.2, PRETO, 'chamb%d' % i); continue
        p1 = soma((x, y), gira((0, -22), rad(ang))); q.capsula((x, y), p1, 8, 6.4, CASCA, 'cham%d' % i); m = q.do('cham%d' % i)
        for k in (7, 14): c = soma((x, y), gira((0, -k), rad(ang))); q.pinta(m & (np.abs((q.X - c[0]) * math.sin(rad(ang)) - (q.Y - c[1]) * math.cos(rad(ang))) < .6), CASCA[0])   # anéis
        q.elipse(p1, 5.4, 3.0, PRETO, 'chamb%d' % i); q.elipse((p1[0], p1[1] + .7), 3.6, 1.6, GOSMA, 'chamg%d' % i, emis=True)
    # corpo e lóbulo da frente
    q.elipse((86, NCH - 46), 60, 51, CASCA, 'corpo', corte=chao); corpo = q.do('corpo')
    q.elipse((40, NCH - 28), 33, 33, CASCA, 'lobo_e', corte=chao); lobo = q.do('lobo_e')
    for pts in (((96, NCH - 96), (104, NCH - 70), (98, NCH - 48), (110, NCH - 24), (104, NCH - 4)), ((128, NCH - 84), (120, NCH - 60), (132, NCH - 36), (126, NCH - 8)),
                ((70, NCH - 92), (64, NCH - 72), (74, NCH - 52))):
        _veia(q, corpo, pts, CASCA[0]); _veia(q, corpo, [(x + 1.2, y) for x, y in pts], CASCA[2])
    for k in range(46):                                                             # poros
        x, y = rnd.uniform(34, 150), rnd.uniform(8, 96); p = (np.hypot(q.X - x, q.Y - (NCH - y)) < .8) & (corpo | lobo)
        q.pinta(p, CASCA[0] if k % 3 else CASCA[3])
    # boca virada para a base
    q.elipse((44, NCH - 22), 26, 25, FUNDO, 'beico', corte=chao)
    q.elipse((42, NCH - 19), 19, 19.5, PRETO, 'boca', corte=chao); boca = q.do('boca')
    q.pinta(boca & (np.hypot((q.X - 44) / 15.0, (q.Y - (NCH - 4)) / 8.0) < 1), GOSMA[0])           # brilho lá dentro
    q.pinta(boca & (np.hypot((q.X - 44) / 9.0, (q.Y - (NCH - 2)) / 4.0) < 1), GOSMA[1])
    for n, (a, b) in enumerate((((30, NCH - 36), (33, NCH - 6)), ((52, NCH - 37), (49, NCH - 12)), ((41, NCH - 39), (41, NCH - 24)))):            # fios de gosma
        q.mancha(q.mlinha(a, b, .8) & boca, GOSMA, 2, 'fio%d' % n, emis=True); q.elipse((b[0], b[1]), 1.7, 2.2, GOSMA, 'gota%d' % n, emis=True, corte=boca)
    for k in range(7):                                                              # beiço franzido
        a = math.pi * (1.02 + k * .16); c = (44 + math.cos(a) * 23, NCH - 22 + math.sin(a) * 22); q.pinta(q.do('beico') & (np.hypot(q.X - c[0], q.Y - c[1]) < 1.6), FUNDO[3])
    # bolhas de gosma (as estouradas viram buraco escuro escorrendo)
    for i, (x, y, r) in enumerate(PUST):
        c = (x, NCH - y); estourou = (dano >= 1 and i % 2 == 0) or (dano >= 2 and i % 3 != 1)
        q.elipse(c, r + 1.6, r + 1.4, FUNDO, 'pa%d' % i, corte=chao)
        if estourou:
            q.elipse(c, r * .72, r * .66, PRETO, 'pb%d' % i)
            q.mancha(q.mlinha((c[0] - 1, c[1] + r * .5), (c[0] - 1.5, c[1] + r * 2.4), .9) & q.a, GOSMA, 1, 'pe%d' % i)
        else:
            q.elipse(c, r, r, GOSMA, 'pu%d' % i, brilho=True, emis=True); m = q.do('pu%d' % i); q.pinta(m & (np.hypot(q.X - c[0] - r * .3, q.Y - c[1] - r * .35) < r * .42), GOSMA[1])
    # estrago: fuligem, rachaduras e pedaços arrancados
    if dano >= 1:
        for (x, y, r) in ((112, 60, 15), (66, 40, 11)): q.escurece(q.a & (np.hypot(q.X - x, (q.Y - (NCH - y)) * 1.15) < r), .42)
        _veia(q, corpo, ((84, NCH - 82), (90, NCH - 66), (82, NCH - 54), (90, NCH - 40)), BOCA)
    if dano >= 2:
        for (x, y, r) in ((140, 54, 17), (90, 78, 13), (30, 44, 9)): q.escurece(q.a & (np.hypot(q.X - x, (q.Y - (NCH - y)) * 1.15) < r), .5)
        _veia(q, corpo, ((120, NCH - 90), (112, NCH - 70), (122, NCH - 52), (114, NCH - 34), (120, NCH - 16)), BOCA)
        _veia(q, corpo, ((60, NCH - 70), (68, NCH - 58), (62, NCH - 44)), BOCA)
        for (x, y, rx, ry) in ((150, 84, 15, 13),):                                 # mordida no contorno
            m = np.hypot((q.X - x) / rx, (q.Y - (NCH - y)) / ry) < 1; q.a &= ~m
        q.elipse((132, NCH - 70), 9, 8, PRETO, 'rombo')
        q.pinta(q.do('rombo') & (q.Y > NCH - 68), GOSMA[0])
    return acaba(q), (NW // 2, NCH - 1)

def murcho():
    rnd = random.Random(5); q = Quadro(NW, NH); chao = q.Y <= NCH
    q.elipse((92, NCH - 2), 84, 9, TERRA, 'terra', corte=chao)
    q.elipse((92, NCH - 4), 62, 6.5, GOSMA[:2] + GOSMA[:2], 'poca', corte=chao); p = q.do('poca'); q.pinta(p & (np.hypot((q.X - 80) / 18.0, (q.Y - (NCH - 6)) / 2.0) < 1), GOSMA[2])
    for i, (x, y, rx, ry) in enumerate(((120, 14, 34, 16), (64, 12, 30, 14), (94, 18, 26, 18))):
        q.elipse((x, NCH - y), rx, ry, FUNDO, 'resto%d' % i, corte=chao); q.escurece(q.do('resto%d' % i), .28)
    for i, pts in enumerate((((40, 0), (34, -30), (46, -22), (52, -40), (58, -14), (64, 0)), ((118, 0), (124, -34), (132, -18), (142, -30), (146, 0)), ((84, 0), (88, -26), (98, -12), (104, 0)))):   # abas rasgadas
        q.poligono([(x, NCH + y - 6) for x, y in pts], CASCA, 'aba%d' % i, tom=1, corte=chao); m = q.do('aba%d' % i); q.pinta(m & (q.X < np.mean([x for x, _ in pts]) - 2), CASCA[2]); q.escurece(m & (q.Y > NCH - 14), .3)
    for i, (x, y, r) in enumerate(((22, 5, 7), (160, 6, 8), (74, 4, 5), (138, 3, 5))):
        pts = [(x + math.cos(2 * math.pi * k / 6 + .3) * r * 1.2 * rnd.uniform(.8, 1.1), NCH - y + math.sin(2 * math.pi * k / 6 + .3) * r * .8) for k in range(6)]
        q.poligono(pts, TERRA, 'pedra%d' % i, tom=1, corte=chao); m = q.do('pedra%d' % i); q.pinta(m & (q.Y < NCH - y - r * .2), TERRA[2])
    return acaba(q), (NW // 2, NCH - 1)

# ---------- posto avançado ----------
PW, PH, PCH = 110, 108, 104
APAG = rampa('#232634', '#3a3e50', '#565c72', '#7c849c')
def posto(dono):
    q = Quadro(PW, PH)
    q.capsula((66, PCH - 8), (66, PCH - 88), 1.9, 1.7, FERRO, 'mastro')
    q.caixa((66, PCH - 84), 0, -1, 12, -1.2, 1.2, FERRO, 'braco'); q.pinta(q.mlinha((66, PCH - 70), (76, PCH - 83), .5), FERRO[1], 'mao')
    q.caixa((78, PCH - 80.5), 0, -4.2, 4.2, -1.4, 1.4, FERRO, 'tampa')
    q.elipse((78, PCH - 74), 4.6, 5.2, GOSMA if dono else APAG, 'lanterna', brilho=bool(dono), emis=bool(dono))
    # caixote e rádio de campanha
    q.caixa((30, PCH - 22), 0, -15, 15, -11, 11, MAD, 'caixote'); m = q.do('caixote')
    for dx in (-10, 0, 10): q.pinta(m & (np.abs(q.X - 30 - dx) < .6), MAD[0])
    q.pinta(m & (np.abs(q.Y - (PCH - 22)) < 1.0), MAD[0]); q.pinta(m & (np.abs(q.Y - (PCH - 23.4)) < .5), MAD[3])
    q.caixa((32, PCH - 40), 0, -9, 9, -6.5, 6.5, FERRO, 'radio'); r = q.do('radio')
    for k in range(3): q.pinta(r & (np.abs(q.Y - (PCH - 43 + k * 3)) < .5) & (q.X < 33), FERRO[0])
    q.pinta(r & (np.hypot(q.X - 37, q.Y - (PCH - 40)) < 1.7), GOSMA[2] if dono else APAG[1])
    q.mancha(q.mlinha((39, PCH - 46), (46, PCH - 70), .5), FERRO, 2, 'antena')
    if dono: q.ponto(46, PCH - 71, GOSMA[3], 'antp', emis=True)
    # sacos de areia na frente (lado dos zumbis)
    for k, (x, y, rx) in enumerate(((52, 17, 10), (72, 17, 10), (90, 16, 9), (62, 8, 10.5), (82, 8, 10.5), (44, 7, 9), (100, 6, 8))):
        saco(q, (x - 6, PCH - y + 4.5), rx, 5.2, k)
    if not dono:                                                                    # abandonado: poeira e um saco rasgado
        q.escurece(q.a, .22); q.pinta(q.a & (np.hypot((q.X - 70) / 5.0, (q.Y - (PCH - 12)) / 3.0) < 1), (26, 22, 34))
    return acaba(q), (PW // 2, PCH - 2)

def tudo():
    Q = {}
    for d in (0, 1, 2): Q['ninho_%d' % d] = ninho(d)
    Q['ninho_m'] = murcho(); Q['posto_0'] = posto(0); Q['posto_1'] = posto(1)
    return Q

if __name__ == '__main__':
    import sys, os
    K = int(os.environ.get('K', 3)); Q = tudo(); nomes = ['ninho_0', 'ninho_1', 'ninho_2', 'ninho_m', 'posto_0', 'posto_1']
    ims = [Q[n][0] for n in nomes]; H = max(i.height for i in ims) + 10; W = sum(i.width + 8 for i in ims) + 8
    fo = Image.new('RGBA', (W, H), (70, 62, 96, 255)); x = 8
    for im in ims: fo.alpha_composite(im, (x, H - 5 - im.height)); x += im.width + 8
    fo.resize((W * K, H * K), Image.NEAREST).save(sys.argv[1]); print(sys.argv[1], W * K, H * K)
