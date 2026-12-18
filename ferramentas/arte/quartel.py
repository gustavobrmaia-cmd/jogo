# -*- coding: utf-8 -*-
# =========================
# CONSTRUÇÕES DA BASE (estilo definitivo), cada uma em 4 PINTURAS que o jogador escolhe na tela "Base":
# 0 oliva · 1 areia · 2 aço · 3 carmim. A pintura muda as partes pintadas (paredes, lona, tambor, carcaça); concreto, aço e madeira não mudam.
# Construções: qg (comando, fixo), tenda (enfermaria), caixas (depósito), holofote, torre (de vigia), antena, gerador.
# Cada função devolve (imagem, âncora no chão no meio, luzes). Luzes = [x, y, raio, tipo, força] a partir da âncora:
#   tipo 0 = lâmpada (acende na cor de luz que o jogador escolheu) · 1 = vermelha piscando · 2 = janela azul · 3 = verde piscando · 4 = foco da torre
# Conferir: python3 quartel.py saida.png
# =========================
import math
import numpy as np
from PIL import Image
import boneco
from boneco import *
import veiculo as Vc
from veiculo import ACO, FERRO, MAD, AVISO, LATAO, LANT, FAROL, acaba

CONC = rampa('#2a2740', '#4a4664', '#6e6a8a', '#9c98b4')
SACO = rampa('#4a4030', '#786a4c', '#a8976c', '#d6c79a')
JANELA = [(255, 214, 120)] * 4; TELA = [(120, 226, 250)] * 4; VERDE = [(70, 240, 150)] * 4
BRANCO = rampa('#8a8a9a', '#c4c4d0', '#ececf2', '#ffffff'); LATA = rampa('#6a1c14', '#b03020', '#e05a38', '#ff9a70')
TEMAS = [
    ('oliva', rampa('#22321e', '#3a5530', '#5e8048', '#94b874'), rampa('#18241a', '#2a3e26', '#44603a', '#6c8c58')),
    ('areia', rampa('#5a4526', '#927440', '#c2a264', '#ecd69c'), rampa('#43331c', '#6e5630', '#977c4a', '#c2a874')),
    ('aco', rampa('#1e2c44', '#34507a', '#5a80b0', '#98bce4'), rampa('#162034', '#263c5e', '#42628c', '#7096c0')),
    ('carmim', rampa('#38141e', '#6c2230', '#a23c44', '#d8766c'), rampa('#280e18', '#4e1824', '#7a2c36', '#a85250')),
]

def saco(q, c, rx=7.0, ry=3.6, k=0):
    g = 'saco%d_%d' % (int(c[0]), int(c[1])); q.elipse(c, rx, ry, SACO, g); m = q.do(g)
    q.pinta(m & (np.abs(q.X - (c[0] + rx * (.5 if k % 2 else -.45))) < .5) & (q.Y > c[1] - ry * .5), SACO[0]); q.pinta(m & (q.Y > c[1] + ry * .45), SACO[0])
def chapa(q, c, hw, hh, R, g, borda=True):
    """caixa pintada com luz em cima, sombra embaixo e um filete escuro em volta"""
    q.caixa(c, 0, -hw, hw, -hh, hh, R, g); m = q.mcaixa(c, 0, -hw, hw, -hh, hh)
    if borda: q.pinta(m & ((np.abs(q.X - c[0]) > hw - 1) & (q.Y > c[1] - hh + 1)), R[0], g)
    return m
def listras(q, c, hw, hh, g):
    """faixa de aviso amarela e preta"""
    q.caixa(c, 0, -hw, hw, -hh, hh, AVISO, g, tom=2); m = q.mcaixa(c, 0, -hw, hw, -hh, hh)
    q.pinta(m & (np.mod(q.X + q.Y, 6.0) < 3.0), (30, 26, 40), g)
def trelica(q, a0, a1, b0, b1, passo, R=FERRO, larg=.55, g='trelica'):
    """duas longarinas (a0->a1 e b0->b1) com travessas em zigue-zague"""
    q.mancha(q.mlinha(a0, a1, larg + .15), R, 1, g); q.mancha(q.mlinha(b0, b1, larg + .15), R, 0, g)
    n = max(2, int(abs(a1[1] - a0[1]) / passo))
    for i in range(n):
        s0 = i / float(n); s1 = (i + 1) / float(n)
        pa = (a0[0] + (a1[0] - a0[0]) * s0, a0[1] + (a1[1] - a0[1]) * s0); pb = (b0[0] + (b1[0] - b0[0]) * s1, b0[1] + (b1[1] - b0[1]) * s1)
        pc = (b0[0] + (b1[0] - b0[0]) * s0, b0[1] + (b1[1] - b0[1]) * s0)
        q.mancha(q.mlinha(pa, pb, larg - .1) if i % 2 == 0 else q.mlinha(pc, (a0[0] + (a1[0] - a0[0]) * s1, a0[1] + (a1[1] - a0[1]) * s1), larg - .1), R, 1, g)
        q.mancha(q.mlinha(pa, pc, larg - .15), R, 0, g)

# ---------- comando (QG) ----------
def qg(P, E):
    W, H, cx, ch = 208, 122, 104, 116; q = Quadro(W, H)
    # antena e parabólica no teto (atrás de tudo)
    q.mancha(q.mlinha((136, ch - 90), (136, ch - 114), .6), FERRO, 1, 'mastro')
    for (y, w) in ((ch - 104, 4.5), (ch - 109, 3.0)): q.mancha(q.mlinha((136 - w, y), (136 + w, y), .5), FERRO, 2, 'mastro')
    q.caixa((136, ch - 114.5), 0, -1, 1, -1, 1, LANT, 'pisca', tom=3, emis=True)
    q.mancha(q.mlinha((70, ch - 90), (70, ch - 97), .9), FERRO, 0, 'prato_pe')
    q.elipse((70, ch - 101), 12, 4.6, BRANCO, 'prato'); q.pinta(q.do('prato') & (q.Y > ch - 100.2), BRANCO[0]); q.mancha(q.mlinha((70, ch - 101), (79, ch - 110), .5), FERRO, 2, 'prato_pe'); q.pinta(q.melipse((79.5, ch - 110.5), 1.2, 1.2), ACO[3])
    # sala de comando (pintada) com o janelão aceso
    q.caixa((104, ch - 70), 0, -58, 58, -18, 18, P, 'sala'); S_ = q.do('sala')
    q.pinta(S_ & (q.X < 48.5), P[2]); q.pinta(S_ & (q.X > 159.5), P[0])
    Vc.manchas(q, ['sala'], E, 11, dens=.55, tam=8.0, de=P)
    q.caixa((104, ch - 71), 0, -46, 46, -9, 9, ACO, 'moldura', tom=0)
    q.caixa((104, ch - 71), 0, -44.5, 44.5, -7.5, 7.5, TELA, 'janelao', tom=1, emis=True); J = q.do('janelao')
    q.cor[J & (q.Y < ch - 74.5)] = (176, 244, 255)
    for (x, r) in ((74, 4.2), (96, 4.8), (121, 4.2), (140, 3.8)):                               # gente trabalhando lá dentro (só o vulto)
        vm = J & (q.melipse((x, ch - 65.5), r, r) | q.mcaixa((x, ch - 61), 0, -r * 1.3, r * 1.3, -2.5, 3.5)); q.cor[vm] = (34, 84, 118)
    for x in (75, 89.5, 104, 118.5, 133): q.pinta(q.mcaixa((x, ch - 71), 0, -.6, .6, -7.5, 7.5), ACO[0])
    q.caixa((104, ch - 89.5), 0, -61, 61, -2, 2, ACO, 'teto'); q.pinta(q.do('teto') & (q.Y < ch - 90.4), ACO[3])
    # casamata de concreto
    q.poligono([(8, ch), (22, ch - 52), (186, ch - 52), (200, ch)], CONC, 'muro', tom=1); M = q.do('muro')
    q.pinta(M & (q.Y < ch - 50), CONC[3]); q.pinta(M & (q.X < 22 + (q.Y - (ch - 52)) * (-14 / 52.0) + 5), CONC[2]); q.pinta(M & (q.X > 186 + (q.Y - (ch - 52)) * (14 / 52.0) - 5), CONC[0]); q.pinta(M & (q.Y > ch - 2.5), CONC[0])
    for i, y in enumerate((ch - 39, ch - 26, ch - 13)):                                        # blocos
        q.pinta(M & (np.abs(q.Y - y) < .55), CONC[0])
        for x in range(18 + (i % 2) * 11, 196, 22): q.pinta(M & (np.abs(q.X - x) < .55) & (q.Y > y) & (q.Y < y + 13), CONC[0])
    faixa = M & (q.Y > ch - 49.5) & (q.Y < ch - 41.5); q.cor[faixa] = P[1]; q.cor[faixa & (q.Y < ch - 48.2)] = P[2]; q.cor[faixa & (q.Y > ch - 42.8)] = P[0]   # faixa pintada no alto
    for (x0, x1) in ((30, 64), (144, 178)):                                                    # janelas acesas
        c = ((x0 + x1) / 2.0, ch - 29); hw = (x1 - x0) / 2.0
        q.caixa(c, 0, -hw - 1.5, hw + 1.5, -5, 5, CONC, 'jan_m', tom=0); q.caixa(c, 0, -hw, hw, -3.5, 3.5, JANELA, 'jan', tom=1, emis=True)
        for k in (1, 2): q.pinta(q.mcaixa((x0 + (x1 - x0) * k / 3.0, c[1]), 0, -.6, .6, -3.5, 3.5), CONC[0])
    # portão de aço com faixa de aviso
    q.caixa((104, ch - 17.5), 0, -23, 23, -19, 17.5, CONC, 'batente', tom=0); listras(q, (104, ch - 38.5), 26, 3, 'aviso')
    q.caixa((104, ch - 16.5), 0, -20.5, 20.5, -17, 16.5, ACO, 'portao', tom=1); Pt = q.do('portao')
    q.pinta(Pt & (q.Y < ch - 32), ACO[2]); q.pinta(Pt & (np.abs(q.X - 104) < .7), ACO[0])
    for y in range(int(ch - 29), int(ch), 5): q.pinta(Pt & (np.abs(q.Y - y) < .5), ACO[0])
    for x in (100, 108): q.pinta(q.mcaixa((x, ch - 15), 0, -.8, .8, -2.5, 2.5), LATAO[2])
    for x in (82, 126): q.caixa((x, ch - 37), 0, -1.2, 1.2, -1.2, 1.2, LANT, 'luzp', tom=3, emis=True)
    q.caixa((36, ch - 11), 0, -6, 6, -6, 6, BRANCO, 'placa', tom=2); q.pinta(q.mcaixa((36, ch - 11), 0, -1.5, 1.5, -4.2, 4.2) | q.mcaixa((36, ch - 11), 0, -4.2, 4.2, -1.5, 1.5), (40, 176, 96))   # "+" verde
    # em cima da casamata: ar-condicionado, grade e refletor
    q.caixa((34, ch - 58), 0, -9, 9, -5.5, 5.5, ACO, 'ar'); A_ = q.do('ar')
    for y in (ch - 60.5, ch - 58, ch - 55.5): q.pinta(A_ & (np.abs(q.Y - y) < .5) & (np.abs(q.X - 34) < 6.5), ACO[0])
    for x in range(160, 188, 6): q.mancha(q.mlinha((x, ch - 52), (x, ch - 60), .45), FERRO, 1, 'grade')
    q.mancha(q.mlinha((158, ch - 60), (186, ch - 60), .5), FERRO, 2, 'grade')
    q.mancha(q.mlinha((174, ch - 52), (174, ch - 66), .8), FERRO, 0, 'ref_pe'); q.caixa((176, ch - 69), 0, -5.5, 5, -4.5, 4.5, ACO, 'ref', tom=0); q.caixa((178.5, ch - 69), 0, -2, 2.5, -3, 3, FAROL, 'ref_l', tom=3, emis=True)
    for i, (x, y) in enumerate(((16, ch - 3.4), (30, ch - 3.4), (23, ch - 9.6), (178, ch - 3.4), (192, ch - 3.4), (185, ch - 9.6))): saco(q, (x, y), 7.4, 3.6, i)
    return acaba(q), (cx, ch), [[32, -114, 9, 1, .9], [0, -71, 60, 2, .22], [74, -69, 16, 0, .5]]

# ---------- torre de vigia ----------
def torre(P, E):
    W, H, cx, ch = 72, 114, 36, 110; q = Quadro(W, H)
    for (a, b) in (((22, ch), (25, ch - 58)), ((50, ch), (47, ch - 58))): q.capsula(a, b, 1.8, 1.8, longe(MAD), 'perna_l')            # pernas de lá
    for (y0, y1) in ((ch - 4, ch - 28), (ch - 30, ch - 56)):                                    # travas em X
        q.mancha(q.mlinha((13, y0), (58, y1), .7), MAD, 0, 'trava'); q.mancha(q.mlinha((59, y0), (14, y1), .7), MAD, 1, 'trava')
    for x in (33.5, 38.5): q.mancha(q.mlinha((x, ch), (x, ch - 58), .5), FERRO, 1, 'escada')
    for y in range(int(ch - 4), int(ch - 58), -5): q.mancha(q.mlinha((33.5, y), (38.5, y), .45), FERRO, 2, 'escada')
    for (a, b) in (((11, ch), (16, ch - 60)), ((61, ch), (56, ch - 60))): q.capsula(a, b, 2.4, 2.2, MAD, 'perna')
    for y in (ch - 29,): q.caixa((36, y), 0, -22, 22, -1.3, 1.3, MAD, 'viga', tom=1)
    # o vigia e o refletor ficam dentro da cabine (desenhados antes da parede)
    Vc.tripulante(q, (30, ch - 88), 'fuzil', incl=0.0, ombro=True)
    q.mancha(q.mlinha((54, ch - 76), (54, ch - 82), .8), FERRO, 0, 'ref_pe'); q.caixa((54, ch - 86), 0, -6, 5.5, -5, 5, ACO, 'ref', tom=0)
    q.pinta(q.do('ref') & (q.Y < ch - 89.6), ACO[2]); q.caixa((57.5, ch - 86), 0, -2, 2.5, -3.6, 3.6, FAROL, 'ref_l', tom=3, emis=True)
    for x in (10.5, 61.5): q.mancha(q.mlinha((x, ch - 76), (x, ch - 99), .9), MAD, 0, 'poste')
    # piso e parede pintada
    q.caixa((36, ch - 60.5), 0, -29, 29, -2.5, 2.5, MAD, 'piso'); q.caixa((36, ch - 70), 0, -27, 27, -8, 7.5, P, 'parede'); Pd = q.do('parede')
    for x in range(12, 62, 7): q.pinta(Pd & (np.abs(q.X - x) < .5), P[0])
    Vc.manchas(q, ['parede'], E, 23, dens=.8, tam=5.0, de=P)
    q.caixa((36, ch - 78.5), 0, -28.5, 28.5, -1.4, 1.4, MAD, 'corrimao'); listras(q, (36, ch - 68.5), 7, 2.6, 'aviso')
    # telhado de chapa
    q.poligono([(3, ch - 97), (36, ch - 108), (69, ch - 97), (66, ch - 93.5), (6, ch - 93.5)], E, 'telhado', tom=1); T_ = q.do('telhado')
    q.pinta(T_ & (q.X < 36) & (q.Y < ch - 96.5), E[2]); q.pinta(T_ & (q.Y > ch - 95.2), E[0])
    for x in range(8, 68, 6): q.pinta(T_ & (np.abs(q.X - x) < .5) & (q.Y > ch - 104), E[0])
    return acaba(q), (cx, ch), [[24, -86, 14, 4, .8]]

# ---------- enfermaria (tenda) ----------
def tenda(P, E):
    W, H, cx, ch = 102, 54, 51, 49; q = Quadro(W, H)
    for (a, b) in (((30, ch - 38), (2, ch - 1)), ((74, ch - 38), (100, ch - 1))): q.mancha(q.mlinha(a, b, .45), SACO, 2, 'corda')
    for x in (2.5, 99.5): q.mancha(q.mlinha((x, ch - 4), (x, ch), .8), MAD, 1, 'estaca')
    q.poligono([(7, ch), (31, ch - 40), (73, ch - 40), (96, ch)], P, 'lona', tom=1); L_ = q.do('lona')
    q.pinta(L_ & q.mpoli([(7, ch), (31, ch - 40), (38, ch - 40), (21, ch)]), P[2]); q.pinta(L_ & q.mpoli([(73, ch - 40), (96, ch), (83, ch), (66, ch - 40)]), P[0])
    q.pinta(L_ & (q.Y < ch - 38), P[3]); q.pinta(L_ & (q.Y > ch - 2), P[0])
    for (a, b) in (((38, ch - 40), (21, ch)), ((66, ch - 40), (83, ch))): q.pinta(L_ & q.mlinha(a, b, .5), P[0])
    Vc.manchas(q, ['lona'], E, 31, dens=.75, tam=6.0, de=P)
    q.poligono([(42, ch), (52, ch - 27), (62, ch)], JANELA, 'porta', tom=1, emis=True); q.cor[q.do('porta') & (q.Y > ch - 9)] = (255, 236, 170)   # luz quente lá dentro
    q.poligono([(42, ch), (52, ch - 27), (46.5, ch - 9)], P, 'aba', tom=2); q.poligono([(62, ch), (52, ch - 27), (57.5, ch - 9)], P, 'aba2', tom=0)
    q.mancha(q.mlinha((52, ch - 40), (52, ch - 46), .6), FERRO, 2, 'pau')
    q.elipse((76, ch - 19), 6.2, 6.2, BRANCO, 'placa'); q.pinta(q.mcaixa((76, ch - 19), 0, -1.4, 1.4, -4.2, 4.2) | q.mcaixa((76, ch - 19), 0, -4.2, 4.2, -1.4, 1.4), (40, 176, 96))
    return acaba(q), (cx, ch), [[1, -10, 22, 0, .3]]

# ---------- depósito (caixotes e tambor) ----------
def caixote(q, c, hw, hh, g):
    q.caixa(c, 0, -hw, hw, -hh, hh, MAD, g, tom=1); m = q.do(g)
    q.pinta(m & (q.Y < c[1] - hh + 1.2), MAD[3]); q.pinta(m & ((np.abs(q.X - c[0]) > hw - 1.6) | (np.abs(q.Y - c[1]) > hh - 1.6)), MAD[2]); q.pinta(m & (q.Y > c[1] + hh - 1.1), MAD[0]); q.pinta(m & (q.X > c[0] + hw - 1.1), MAD[0])
    q.pinta(m & q.mlinha((c[0] - hw + 2, c[1] + hh - 2), (c[0] + hw - 2, c[1] - hh + 2), .6) & (np.abs(q.X - c[0]) < hw - 1.6) & (np.abs(q.Y - c[1]) < hh - 1.6), MAD[0])
def caixas(P, E):
    W, H, cx, ch = 78, 46, 38, 41; q = Quadro(W, H)
    caixote(q, (14, ch - 9.5), 10.5, 9.5, 'cx1'); caixote(q, (36, ch - 9.5), 10.5, 9.5, 'cx2'); caixote(q, (25, ch - 28.5), 10.5, 9.5, 'cx3')
    q.poligono([(13, ch - 38), (37, ch - 38), (40, ch - 30), (36, ch - 27), (33, ch - 31), (16, ch - 31), (12.5, ch - 28), (10, ch - 31)], P, 'lona', tom=1)   # lona pintada jogada por cima
    Lo = q.do('lona'); q.pinta(Lo & (q.Y < ch - 36.4), P[2]); q.pinta(Lo & (q.Y > ch - 32.2), P[0]); Vc.manchas(q, ['lona'], E, 41, dens=1.2, tam=4.0, de=P)
    Vc.cilindro(q, (60, ch - 12.5), 7, 12.5, P, 'tambor', tampa=ACO); q.caixa((60, ch - 13), 0, -4, 4, -2.4, 2.4, AVISO, 'tambor_r', tom=2)
    q.caixa((50, ch - 4.5), 0, -7, 7, -4.5, 4.5, E, 'municao'); q.pinta(q.do('municao') & (q.Y < ch - 7.8), E[3]); q.caixa((50, ch - 4.5), 0, -3, 3, -1.4, 1.4, AVISO, 'mun_r', tom=2)
    q.mancha(q.mlinha((46, ch - 9.6), (54, ch - 9.6), .5), FERRO, 2, 'alca')
    return acaba(q), (cx, ch), []

# ---------- holofote ----------
def holofote(P, E):
    W, H, cx, ch = 34, 94, 17, 90; q = Quadro(W, H)
    trelica(q, (14, ch - 6), (14.6, ch - 70), (20, ch - 6), (19.4, ch - 70), 9.0)
    q.caixa((17, ch - 3.5), 0, -8.5, 8.5, -3.5, 3.5, CONC, 'pe'); q.pinta(q.do('pe') & (q.Y < ch - 5.6), CONC[3])
    q.caixa((17, ch - 23), 0, -4.2, 4.2, -3.5, 3.5, P, 'caixa'); q.caixa((16, ch - 23.6), 0, -1, 1, -1, 1, VERDE, 'led', tom=3, emis=True)
    q.caixa((17, ch - 72.5), 0, -13, 13, -1.8, 1.8, ACO, 'barra')
    for x in (9, 25):
        q.caixa((x, ch - 80), 0, -7, 7, -6, 6, ACO, 'foco%d' % x, tom=0); q.caixa((x, ch - 80), 0, -5.2, 5.2, -4.2, 4.2, FAROL, 'luz%d' % x, tom=3, emis=True)
        q.pinta(q.mcaixa((x, ch - 80), 0, -.5, .5, -4.2, 4.2), (236, 196, 110)); q.caixa((x, ch - 86.8), 0, -7.6, 7.6, -1.1, 1.1, P, 'aba%d' % x, tom=1)
    return acaba(q), (cx, ch), [[0, -80, 30, 0, .6], [0, 26, 70, 0, .16]]

# ---------- antena de rádio ----------
def antena(P, E):
    W, H, cx, ch = 38, 118, 19, 114; q = Quadro(W, H)
    trelica(q, (9, ch), (17.6, ch - 100), (29, ch), (20.4, ch - 100), 10.0)
    for s in (.3, .62): y = ch - 100 * s; hw = 10 * (1 - s) + 1.6; q.mancha(q.mlinha((19 - hw, y), (19 + hw, y), .55), FERRO, 2, 'anel')
    q.mancha(q.mlinha((19, ch - 100), (19, ch - 112), .6), FERRO, 2, 'ponta'); q.caixa((19, ch - 108), 0, -1.1, 1.1, -1.1, 1.1, LANT, 'pisca', tom=3, emis=True)
    for (y, w) in ((ch - 90, 5.0), (ch - 96, 3.4)): q.mancha(q.mlinha((19 - w, y), (19 + w, y), .5), FERRO, 2, 'ponta')
    q.mancha(q.mlinha((19, ch - 66), (25, ch - 66), .8), FERRO, 0, 'prato_pe'); q.elipse((27, ch - 66), 6.2, 6.6, BRANCO, 'prato', brilho=True); q.pinta(q.melipse((27.5, ch - 66), 1.3, 1.3), ACO[0])
    q.caixa((10, ch - 8), 0, -7, 7, -8, 8, P, 'armario'); Ar = q.do('armario')
    for y in (ch - 12, ch - 9.5, ch - 7): q.pinta(Ar & (np.abs(q.Y - y) < .5) & (np.abs(q.X - 10) < 4.5), P[0])
    q.caixa((7.5, ch - 3.4), 0, -1, 1, -1, 1, VERDE, 'led', tom=3, emis=True)
    q.mancha(q.mlinha((16, ch - 3), (22, ch - 12), .5), PRETO_FIO, 0, 'fio')
    return acaba(q), (cx, ch), [[0, -108, 9, 1, .9]]
PRETO_FIO = [(26, 24, 36)] * 4

# ---------- gerador ----------
def gerador(P, E):
    W, H, cx, ch = 64, 44, 30, 39; q = Quadro(W, H)
    q.mancha(q.mlinha((2, ch - .8), (10, ch - .8), .5), PRETO_FIO, 0, 'fio')
    q.capsula((14, ch - 26), (14, ch - 35), 1.7, 1.7, ACO, 'escape'); q.caixa((14, ch - 36.4), 0, -2.8, 2.8, -1, 1, ACO, 'escape_t', tom=0)
    q.caixa((26, ch - 1.6), 0, -22, 22, -1.6, 1.6, FERRO, 'base', tom=0)
    q.caixa((25, ch - 14.5), 0, -19.5, 19.5, -11.5, 11.5, P, 'corpo'); C_ = q.do('corpo')
    q.pinta(C_ & (q.X < 7.2), P[2]); q.pinta(C_ & (q.X > 43.2), P[0])
    for y in (ch - 21, ch - 18, ch - 15, ch - 12, ch - 9): q.pinta(C_ & (np.abs(q.Y - y) < .55) & (q.X > 9) & (q.X < 24), P[0])
    q.caixa((25, ch - 5.6), 0, -19.5, 19.5, -1.3, 1.3, E, 'friso', tom=0); listras(q, (17, ch - 5.6), 7, 1.3, 'aviso')
    q.caixa((35, ch - 16), 0, -7, 7, -7, 7, ACO, 'painel', tom=0); q.elipse((32.5, ch - 18.5), 2.4, 2.4, BRANCO, 'relogio'); q.pinta(q.mlinha((32.5, ch - 18.5), (33.8, ch - 19.8), .4), (200, 40, 40))
    q.caixa((38.6, ch - 19.4), 0, -1.1, 1.1, -1.1, 1.1, VERDE, 'led', tom=3, emis=True); q.caixa((38.6, ch - 15.4), 0, -1.1, 1.1, -1.1, 1.1, JANELA, 'led2', tom=3, emis=True)
    for x in (31, 34.5, 38): q.pinta(q.mcaixa((x, ch - 11.6), 0, -1, 1, -.9, .9), ACO[2])
    q.mancha(q.mlinha((10, ch - 27.4), (40, ch - 27.4), .6), FERRO, 2, 'alca'); 
    for x in (10, 40): q.mancha(q.mlinha((x, ch - 26), (x, ch - 27.4), .6), FERRO, 1, 'alca')
    q.caixa((54, ch - 8), 0, -5, 5, -8, 8, LATA, 'galao'); q.pinta(q.do('galao') & q.mlinha((50.5, ch - 13), (57.5, ch - 3.5), .5), LATA[0]); q.caixa((52.5, ch - 17), 0, -1.6, 1.6, -1, 1, ACO, 'tampa', tom=2)
    q.mancha(q.mlinha((54.5, ch - 16.6), (58, ch - 16.6), .6), LATA, 0, 'galao_a')
    return acaba(q), (cx, ch), [[5, -19, 6, 3, .8]]

OBRAS = [('qg', qg), ('tenda', tenda), ('caixas', caixas), ('holofote', holofote), ('torre', torre), ('antena', antena), ('gerador', gerador)]
def tudo():
    """nome do quadro -> (imagem, âncora); e as luzes de cada construção (iguais em todas as pinturas)"""
    Q = {}; LZ = {}
    for ti, (_, P, E) in enumerate(TEMAS):
        for oid, f in OBRAS:
            im, anc, lz = f(P, E); Q['nb_%s_%d' % (oid, ti)] = (im, anc); LZ[oid] = lz
    return Q, LZ

if __name__ == '__main__':
    import sys, os
    K = int(os.environ.get('K', 2)); Q, _ = tudo(); linhas = []
    for ti in range(len(TEMAS)):
        ims = [Q['nb_%s_%d' % (oid, ti)][0] for oid, _ in OBRAS]; ims = [im.crop(im.getbbox()) for im in ims]
        h = max(im.height for im in ims) + 8; w = sum(im.width + 10 for im in ims) + 10; lin = Image.new('RGBA', (w, h), (70, 60, 100, 255)); x = 10
        for im in ims: lin.alpha_composite(im, (x, h - 4 - im.height)); x += im.width + 10
        linhas.append(lin)
    fo = Image.new('RGBA', (max(l.width for l in linhas), sum(l.height for l in linhas)), (70, 60, 100, 255)); y = 0
    for l in linhas: fo.alpha_composite(l, (0, y)); y += l.height
    fo.resize((fo.width * K, fo.height * K), Image.NEAREST).save(sys.argv[1]); print(sys.argv[1], fo.width * K, fo.height * K)
