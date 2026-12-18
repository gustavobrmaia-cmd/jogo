# -*- coding: utf-8 -*-
# =========================
# APOIOS (estilo definitivo): helicóptero (2 quadros de hélice), bombardeiro, míssil, obus, bomba, foguete, granada
# e a caixa de suprimentos (no paraquedas e no chão). Mesmo acabamento dos soldados e veículos.
# Conferir:  python3 apoio.py saida.png
# =========================
import math
from boneco import *
import soldado as S
import defesas_novas as D
from veiculo import (acaba, tripulante, metralhadora, numero, manchas, rebites, PNEU, ACO, FERRO, OLIVA, OLIVA_E, AZUL, AVISO, LATAO,
                     VIDRO, FAROL, LANT, LONA, MAD, CONTORNO)

CINZA = rampa('#2e3644', '#4c5a6e', '#7a8ca0', '#b4c6d6')
CINZA_E = rampa('#222a36', '#3a4656', '#5c6c80', '#8898aa')
BRANCO = S.BRANCO; OGIVA = S.OGIVA
FOGO = [(255, 120, 40), (255, 170, 60), (255, 220, 110), (255, 250, 200)]

def chama(q, o, ang, comp, larg, g='chama'):
    """labareda do motor (acesa): laranja por fora, amarela por dentro"""
    def P(u, v): return soma(o, gira((u, v), ang))
    q.capsula(P(0, 0), P(-comp, 0), larg, .6, [FOGO[0]] * 4, g, fino=False, emis=True)
    q.capsula(P(0, 0), P(-comp * .62, 0), larg * .62, .5, [FOGO[2]] * 4, g + 'm', fino=False, emis=True)
    q.capsula(P(.5, 0), P(-comp * .3, 0), larg * .32, .4, [FOGO[3]] * 4, g + 'd', fino=False, emis=True)

# ---------- helicóptero ----------
HL = dict(W=276, H=104, CX=138, CHAO=96)
def helicoptero(fase=0):
    H = HL; q = Quadro(H['W'], H['H']); ch = H['CHAO']; U = S.CLASSES['fuzil']
    # esquis
    q.mancha(q.mlinha((104, ch - 2), (190, ch - 2), 1.3), FERRO, 1, 'esqui'); q.mancha(q.mlinha((190, ch - 2), (197, ch - 6), 1.2), FERRO, 1, 'esqui')
    q.pinta(q.do('esqui') & (q.Y < ch - 2.4), FERRO[2])
    for x in (122, 170): q.mancha(q.mlinha((x, ch - 2), (x + 3, ch - 16), 1.0), FERRO, 1, 'perna%d' % x)
    # cauda: lança, estabilizador, deriva e rotor de cauda
    q.poligono([(100, ch - 48), (24, ch - 55), (20, ch - 51), (24, ch - 47.6), (98, ch - 36)], OLIVA, 'lanca', tom=1); l_ = q.do('lanca')
    q.pinta(l_ & q.mpoli([(100, ch - 48), (24, ch - 55), (24, ch - 53), (100, ch - 45.6)]), OLIVA[2]); q.pinta(l_ & q.mpoli([(24, ch - 49.4), (98, ch - 38.6), (98, ch - 36), (24, ch - 47.6)]), OLIVA[0])
    manchas(q, ['lanca'], OLIVA_E, 2, dens=.5, tam=9)
    q.poligono([(30, ch - 54), (14, ch - 80), (22, ch - 81), (42, ch - 53)], OLIVA, 'deriva', tom=1); q.pinta(q.do('deriva') & q.mpoli([(14, ch - 80), (22, ch - 81), (24.4, ch - 78), (16, ch - 77)]), AVISO[1])
    q.caixa((52, ch - 51), rad(-5), -9, 9, -1.2, 1.2, OLIVA, 'estab', tom=2)
    c = (17, ch - 73)
    if fase == 0: q.mancha(q.mlinha((c[0] - 2, c[1] - 14), (c[0] + 2, c[1] + 14), 1.0), FERRO, 1, 'rcauda')
    else: q.mancha(q.mlinha((c[0] - 11, c[1] + 8), (c[0] + 11, c[1] - 8), 1.0), FERRO, 1, 'rcauda')
    q.elipse(c, 2.4, 2.4, ACO, 'rcubo', brilho=True)
    q.caixa((21, ch - 50.6), 0, -1.4, 1.4, -1.4, 1.4, LANT, 'luzcauda', tom=3, emis=True)
    for x in (62, 66, 70): q.pinta(l_ & q.mpoli([(x, ch - 52.4), (x + 2, ch - 52.2), (x + 2, ch - 41.6), (x, ch - 42)]), AVISO[1])
    # interior da cabine (escuro), piloto e atirador da porta — a fuselagem vem por cima com os buracos
    q.poligono([(108, ch - 60), (196, ch - 60), (206, ch - 30), (108, ch - 22)], [mist(OLIVA[0], ESCURO, .6)] * 4, 'interior', tom=0)
    q.caixa((176, ch - 40), rad(-8), -2.6, 2.6, -11, 8, LONA, 'banco', tom=0)
    S.cabeca(q, (186, ch - 49), S.CLASSES['bazuca'], incl=rad(4))
    q.capsula((134, ch - 37), (136, ch - 24), 7.2, 6.8, U['uni'], 'at_tronco'); q.caixa((135, ch - 28), 0, -7.2, 7.4, -7, 5, U['colete'], 'at_colete')
    for k in range(2): q.caixa((132 + k * 6.4, ch - 28), 0, -2.2, 2.2, -2.4, 2.6, U['colete'], 'at_bolso%d' % k, tom=1)
    S.cabeca(q, (136, ch - 52), U, incl=rad(6))
    fus = [(96, ch - 50), (104, ch - 64), (124, ch - 70), (176, ch - 70), (200, ch - 62), (216, ch - 44), (218, ch - 34), (206, ch - 22), (180, ch - 15), (120, ch - 15), (100, ch - 24), (94, ch - 38)]
    porta = [(118, ch - 64), (156, ch - 64), (156, ch - 24), (118, ch - 24)]; vidro = [(166, ch - 65), (178, ch - 65), (199, ch - 58), (211, ch - 42), (204, ch - 36), (166, ch - 36)]
    m = q.mpoli(fus) & ~q.mpoli(porta) & ~q.mpoli(vidro)
    q.mancha(m, OLIVA, 1, 'fus'); f_ = q.do('fus')
    q.pinta(f_ & (q.Y < ch - 66.6), OLIVA[2]); q.pinta(f_ & (q.Y > ch - 20) , OLIVA[0]); q.pinta(f_ & q.mpoli([(206, ch - 22), (180, ch - 15), (120, ch - 15), (100, ch - 24), (101, ch - 27), (121, ch - 19), (180, ch - 19), (204, ch - 25)]), OLIVA[0])
    manchas(q, ['fus'], OLIVA_E, 6, dens=.5, tam=10)
    q.pinta(f_ & q.mpoli([(116, ch - 66), (158, ch - 66), (158, ch - 22), (116, ch - 22), (116, ch - 66), (118, ch - 64), (118, ch - 24), (156, ch - 24), (156, ch - 64), (118, ch - 64)]), FERRO[0])            # moldura da porta
    # vidro da frente por cima do piloto: só o brilho e a moldura (deixa ver o rosto)
    q.pinta(f_ & q.mpoli([(164, ch - 67), (179, ch - 67), (201, ch - 59.4), (213.4, ch - 42), (205, ch - 34), (164, ch - 34), (164, ch - 67), (166, ch - 65), (166, ch - 36), (204, ch - 36), (211, ch - 42), (199, ch - 58), (178, ch - 65), (166, ch - 65)]), FERRO[0])
    for a, b in (((170, ch - 62), (176, ch - 40)), ((174, ch - 62), (178, ch - 50))): q.mancha(q.mlinha(a, b, .5) & q.mpoli(vidro), VIDRO, 3, 'reflexo')
    q.mancha(q.mlinha((192, ch - 61), (200, ch - 37), .6), FERRO, 0, 'coluna')
    # motor em cima: carenagem, entrada de ar, escape; mastro e cubo do rotor
    q.poligono([(112, ch - 68), (118, ch - 79), (166, ch - 79), (176, ch - 69)], OLIVA, 'motor', tom=1); mo = q.do('motor'); q.pinta(mo & (q.Y < ch - 76.6), OLIVA[2])
    for x in range(150, 168, 4): q.caixa((x, ch - 73.5), 0, 0, 2.2, -2.4, 2.4, [OLIVA_E[0]] * 4, 'motor', tom=0)
    q.capsula((112, ch - 73), (103, ch - 74), 3.0, 3.4, FERRO, 'escape', fino=False); q.pinta(q.melipse((102.4, ch - 74), 1.6, 2.2), ESCURO)
    q.caixa((140, ch - 83), 0, -2.4, 2.4, -5, 4, FERRO, 'mastro', tom=1); q.caixa((140, ch - 89), 0, -6, 6, -1.8, 1.8, ACO, 'cubo', tom=1)
    # pás: quadro 0 a pá inteira; quadro 1 a pá virada (curta) com o rastro pontilhado
    y = ch - 90.4
    if fase == 0: q.mancha(q.mlinha((10, y), (270, y), 1.0), FERRO, 1, 'pa'); q.pinta(q.do('pa') & (q.Y < y), FERRO[2])
    else:
        q.mancha(q.mlinha((84, y), (196, y), 1.0), FERRO, 1, 'pa')
        ras = (np.abs(q.Y - y) < .6) & ((q.X < 84) | (q.X > 196)) & (q.X > 10) & (q.X < 270) & (np.mod(np.floor(q.X), 3) == 0)
        q.mancha(ras, FERRO, 2, 'rastro')
    # asa curta com casulo de foguetes; metralhadora da porta; farol; número
    q.caixa((150, ch - 22), 0, -12, 12, -1.6, 1.6, OLIVA, 'asa', tom=2)
    q.capsula((142, ch - 15.5), (164, ch - 15.5), 4.6, 4.6, CINZA, 'casulo', fino=False); q.elipse((166.4, ch - 15.5), 2.6, 4.2, [ESCURO] * 4, 'casulo_f')
    for dy in (-1.8, 1.8): q.pinta(q.melipse((166.6, ch - 15.5 + dy), 1.0, 1.0), OGIVA[2])
    q.boca = metralhadora(q, (160, ch - 34), rad(14), 26.0)
    q.capsula((140, ch - 37), (150, ch - 35.4), 3.0, 2.6, U['uni'], 'at_braco'); q.elipse((151.4, ch - 35), 2.6, 2.5, S.LUVA, 'at_mao')
    q.elipse((214, ch - 30), 3.0, 3.0, FERRO, 'farol'); q.elipse((215, ch - 29.4), 2.0, 2.0, FAROL, 'farol', emis=True)
    numero(q, '24', (102, ch - 46), 1.5, (228, 228, 206), 'fus')
    rebites(q, [(x, ch - 18) for x in range(124, 180, 9)], OLIVA[3], 'fus')
    return q

# ---------- bombardeiro ----------
BB = dict(W=296, H=92, CX=140, CHAO=84)
def bombardeiro():
    B = BB; q = Quadro(B['W'], B['H']); ch = B['CHAO']
    chama(q, (22, ch - 40), 0, 16, 4.2, 'jato')
    # deriva e profundor
    q.poligono([(28, ch - 50), (16, ch - 82), (36, ch - 82), (66, ch - 52)], CINZA, 'deriva', tom=1); d_ = q.do('deriva')
    q.pinta(d_ & q.mpoli([(16, ch - 82), (36, ch - 82), (39, ch - 79), (17, ch - 79)]), AVISO[1]); q.pinta(d_ & (q.X < 21 + (ch - 50 - q.Y) * -.375 + 3) & (q.Y > ch - 79), CINZA[0])
    numero(q, '31', (30, ch - 70), 1.5, CINZA[3], 'deriva')
    q.caixa((40, ch - 48), rad(-3), -20, 12, -1.4, 1.4, CINZA, 'profundor', tom=2)
    # cabine: interior escuro e piloto (a fuselagem vem depois, com o vão da cabine recortado)
    vao = [(206, ch - 55), (216, ch - 68), (236, ch - 68), (256, ch - 47), (250, ch - 44.4), (212, ch - 46.6)]
    q.poligono(vao, [mist(CINZA[0], ESCURO, .5)] * 4, 'cabine', tom=0)
    S.cabeca(q, (231, ch - 57), S.CLASSES['bazuca'], incl=rad(3))
    # fuselagem: charuto com nariz pontudo
    fus = [(20, ch - 46), (30, ch - 54), (190, ch - 58), (238, ch - 52), (272, ch - 42), (288, ch - 37), (270, ch - 31), (230, ch - 26), (60, ch - 28), (24, ch - 36)]
    q.mancha(q.mpoli(fus) & ~q.mpoli(vao), CINZA, 1, 'fus'); f_ = q.do('fus')
    q.pinta(f_ & q.mpoli([(30, ch - 54), (190, ch - 58), (238, ch - 52), (272, ch - 42), (270, ch - 40), (237, ch - 49.4), (190, ch - 55.2), (31, ch - 51.4)]), CINZA[2])
    q.pinta(f_ & q.mpoli([(24, ch - 36), (60, ch - 28), (230, ch - 26), (270, ch - 31), (288, ch - 37), (270, ch - 33.6), (230, ch - 29), (60, ch - 31), (25, ch - 38.4)]), CINZA[0])
    manchas(q, ['fus', 'deriva'], CINZA_E, 12, dens=.4, tam=12, de=CINZA)
    q.pinta(f_ & q.mpoli([(262, ch - 45.6), (288, ch - 37), (268, ch - 31.4)]), AVISO[1]); q.pinta(f_ & q.mpoli([(276, ch - 41.4), (288, ch - 37), (277, ch - 33.8)]), FERRO[0])            # nariz
    for x in range(70, 200, 23): q.pinta(f_ & (np.abs(q.X - x) < .5) & (q.Y > ch - 54) & (q.Y < ch - 30), CINZA[0])
    rebites(q, [(x, ch - 43) for x in range(64, 200, 11)], CINZA[3], 'fus')
    # moldura do vidro e reflexo
    q.mancha(q.mpoli([(204, ch - 54), (215, ch - 70), (237, ch - 70), (259, ch - 46), (256, ch - 47), (236, ch - 68), (216, ch - 68), (206, ch - 55)]), FERRO, 1, 'moldura')
    q.mancha(q.mpoli([(206, ch - 55), (212, ch - 46.6), (250, ch - 44.4), (256, ch - 47), (250, ch - 43), (211, ch - 45)]), FERRO, 0, 'moldura2')
    q.mancha(q.mlinha((241, ch - 63), (249, ch - 54), .5), VIDRO, 3, 'reflexo')
    # asa (de lado é uma faixa grossa) com dois motores e as bombas penduradas
    q.poligono([(92, ch - 40), (176, ch - 40), (184, ch - 35), (100, ch - 33)], CINZA_E, 'asa', tom=1); q.pinta(q.do('asa') & (q.Y < ch - 38.4), CINZA[2])
    for i, x in enumerate((112, 152)):
        q.capsula((x - 16, ch - 26), (x + 14, ch - 26), 6.4, 6.0, CINZA, 'motor%d' % i, fino=False)
        q.elipse((x + 17, ch - 26), 3.4, 5.6, [ESCURO] * 4, 'boca%d' % i); q.elipse((x + 17.6, ch - 26), 1.6, 3.2, ACO, 'turbina%d' % i)
        q.caixa((x - 21, ch - 26), 0, -3, 2, -4.2, 4.2, FERRO, 'bocal%d' % i, tom=0); q.caixa((x, ch - 34), 0, -5, 5, -1.6, 2, CINZA_E, 'pilone%d' % i, tom=1)
        q.pinta(q.do('motor%d' % i) & (np.abs(q.X - (x + 6)) < .6), AVISO[1])
    for i, x in enumerate((70, 190, 208)):
        q.capsula((x - 9, ch - 20), (x + 8, ch - 20), 3.6, 2.4, D.OLIVA, 'bomba%d' % i, fino=False); q.pinta(q.do('bomba%d' % i) & (np.abs(q.X - (x + 3)) < 1.0), AVISO[2])
        q.poligono([(x - 13, ch - 24), (x - 8, ch - 21), (x - 8, ch - 19), (x - 13, ch - 16)], FERRO, 'aleta%d' % i, tom=1); q.caixa((x, ch - 25), 0, -1, 1, -2, 1.4, FERRO, 'gancho%d' % i, tom=0)
    q.caixa((286, ch - 37), 0, 0, 7, -.6, .6, FERRO, 'pitot', tom=2)
    q.caixa((24.6, ch - 82.6), 0, -1.4, 1.4, -1.4, 1.4, LANT, 'luz', tom=3, emis=True)
    return q

# ---------- projéteis (míssil e foguete apontam para a direita; obus e bomba apontam para baixo) ----------
def missil():
    q = Quadro(98, 34); cy = 17
    chama(q, (22, cy), 0, 20, 5.0)
    q.capsula((24, cy), (72, cy), 5.6, 5.6, BRANCO, 'corpo', fino=False)
    q.capsula((72, cy), (93, cy), 5.6, 1.2, OGIVA, 'ogiva', fino=False)
    for x in (36, 60): q.pinta(q.do('corpo') & (np.abs(q.X - x) < 1.2), OGIVA[1])
    q.pinta(q.do('corpo') & (np.abs(q.X - 48) < 2.6) & (np.abs(q.Y - cy) < 2.0), (40, 220, 130)); q.emis |= q.do('corpo') & (np.abs(q.X - 48) < 1.4) & (np.abs(q.Y - cy) < 1.0)
    q.caixa((21, cy), 0, -2, 3, -4.6, 4.6, FERRO, 'bocal', tom=0)
    for s in (-1, 1):
        q.poligono([(20, cy + s * 4.4), (15, cy + s * 14), (26, cy + s * 14), (36, cy + s * 5)], OGIVA, 'aleta%d' % s, tom=1 if s < 0 else 0)
        q.poligono([(62, cy + s * 5), (60, cy + s * 9.6), (66, cy + s * 9.6), (72, cy + s * 5)], FERRO, 'canard%d' % s, tom=1)
    return acaba(q), (48, cy)

def foguete():
    q = Quadro(42, 14); cy = 7
    chama(q, (11, cy), 0, 10, 2.6)
    q.capsula((12, cy), (29, cy), 2.6, 2.6, S.TUBO, 'corpo', fino=False); q.capsula((29, cy), (38, cy), 2.6, .8, OGIVA, 'ogiva', fino=False)
    q.pinta(q.do('corpo') & (np.abs(q.X - 22) < .8), AVISO[2])
    for s in (-1, 1): q.poligono([(11, cy + s * 2), (8, cy + s * 6), (14, cy + s * 6), (18, cy + s * 2.4)], FERRO, 'aleta%d' % s, tom=1)
    return acaba(q), (21, cy)

def obus():
    q = Quadro(15, 38); cx = 7.5
    q.capsula((cx, 9), (cx, 24), 3.6, 3.6, LATAO, 'corpo', fino=False); q.capsula((cx, 24), (cx, 34), 3.6, .9, FERRO, 'ponta', fino=False)
    q.caixa((cx, 6), 0, -3.6, 3.6, -1.6, 2, LATAO, 'culote', tom=0); q.pinta(q.do('corpo') & (np.abs(q.Y - 21.4) < .9), (200, 90, 50))
    return acaba(q), (7, 20)

def bomba():
    q = Quadro(22, 42); cx = 11
    for s in (-1, 1): q.poligono([(cx + s * 2, 12), (cx + s * 8.6, 3), (cx + s * 8.6, 9), (cx + s * 3.6, 16)], FERRO, 'aleta%d' % s, tom=1 if s < 0 else 0)
    q.caixa((cx, 5), 0, -1.2, 1.2, -3, 6, FERRO, 'aletam', tom=2)
    q.capsula((cx, 14), (cx, 28), 5.6, 6.0, D.OLIVA, 'corpo', fino=False); q.capsula((cx, 28), (cx, 38), 6.0, 1.6, D.OLIVA, 'nariz', fino=False)
    q.pinta((q.do('corpo') | q.do('nariz')) & (np.abs(q.Y - 26) < 1.4), AVISO[2]); q.caixa((cx, 38.6), 0, -1.4, 1.4, -1, 1.6, FERRO, 'espoleta', tom=1)
    return acaba(q), (11, 22)

def granada():
    q = Quadro(13, 16)
    q.elipse((6.5, 10), 4.2, 4.8, S.GRAN, 'corpo', brilho=True)
    for y in (8.4, 11.6): q.pinta(q.do('corpo') & (np.abs(q.Y - y) < .5), S.GRAN[0])
    q.pinta(q.do('corpo') & (np.abs(q.X - 6.5) < .5), S.GRAN[0])
    q.caixa((6.5, 4.4), 0, -1.8, 1.8, -1.6, 1.2, FERRO, 'cabeca', tom=1); q.mancha(q.mlinha((8, 3.6), (10.6, 8.4), .6), ACO, 2, 'alavanca')
    q.mancha(q.mlinha((4, 3), (2.6, 4.6), .5), LATAO, 2, 'argola')
    return acaba(q), (6, 9)

# ---------- caixa de suprimentos ----------
def caixote(q, cx, ch, g='cx'):
    q.caixa((cx, ch - 15), 0, -18, 18, -15, 15, MAD, g); m = q.do(g)
    q.pinta(m & (q.Y < ch - 27.6), MAD[2]); q.pinta(m & (q.Y > ch - 3), MAD[0]); q.pinta(m & (q.X > cx + 15.6), MAD[0])
    for y in (ch - 21, ch - 12): q.pinta(m & (np.abs(q.Y - y) < .5), MAD[0])
    for x in (-18, 13.6): q.caixa((cx + x, ch - 15), 0, 0, 4.4, -15, 15, MAD, g + 'r%d' % int(x), tom=2); q.pinta(q.do(g + 'r%d' % int(x)) & (q.X > cx + x + 3.2), MAD[1])
    rebites(q, [(cx + x, ch - y) for x in (-15.8, 15.8) for y in (4, 26)], ACO[3])
    q.caixa((cx, ch - 15), 0, -8, 8, -8, 8, S.BRANCO, g + 'placa', tom=2); q.pinta(q.do(g + 'placa') & (q.Y > ch - 8.4), S.BRANCO[1])
    q.caixa((cx, ch - 15), 0, -5.4, 5.4, -1.8, 1.8, S.VERDE, g + 'mais', tom=2); q.caixa((cx, ch - 15), 0, -1.8, 1.8, -5.4, 5.4, S.VERDE, g + 'mais', tom=2)
    q.caixa((cx, ch - 15), 0, -19, 19, -11, -9, LONA, g + 'cinta', tom=1) if False else None

def caixa():
    q = Quadro(44, 38); caixote(q, 22, 36); return acaba(q), (22, 36)

def caixa_p():
    q = Quadro(86, 100); cx, ch = 43, 98
    PQ = rampa('#b0481c', '#ee7a2a', '#ffb050', '#ffe2a8')
    for dx in (-30, -15, 0, 15, 30): q.mancha(q.mlinha((cx + dx, ch - 62), (cx + dx * .45, ch - 31), .5), LONA, 3 if dx <= 0 else 1, 'corda%d' % dx)
    d = np.hypot((q.X - cx) / 38.0, (q.Y - (ch - 60)) / 34.0); vel = (d <= 1) & (q.Y < ch - 58)
    q.mancha(vel, PQ, 1, 'velame'); v_ = q.do('velame')
    for k in range(6):                                                                        # gomos: laranja e branco alternados
        x0 = cx - 38 + k * 12.7; gomo = v_ & (q.X >= x0) & (q.X < x0 + 12.7)
        if k % 2: q.pinta(gomo, S.BRANCO[2]); q.pinta(gomo & (d > .86), S.BRANCO[3]); q.pinta(gomo & (q.Y > ch - 62.6), S.BRANCO[1])
        else: q.pinta(gomo & (d > .86), PQ[2]); q.pinta(gomo & (q.Y > ch - 62.6), PQ[0])
        q.pinta(v_ & (np.abs(q.X - x0) < .5), ESCURO)
    for k in range(6): q.mancha(q.melipse((cx - 31.6 + k * 12.7, ch - 58.6), 6.3, 2.6) & (q.Y > ch - 59), [ESCURO] * 4, 0, 'recorte') if False else None
    caixote(q, cx, ch)
    return acaba(q), (cx, ch)

if __name__ == '__main__':
    import sys
    from PIL import Image
    K = int(__import__('os').environ.get('K', 2))
    ims = [acaba(helicoptero(0)), acaba(helicoptero(1)), acaba(bombardeiro()), missil()[0], foguete()[0], obus()[0], bomba()[0], granada()[0], caixa_p()[0], caixa()[0]]
    sol = S.soldado('mira', 0, 'fuzil'); ims.insert(0, sol.crop(sol.getbbox()))
    linhas = [ims[:3], ims[3:4] + ims[4:]]; W = max(sum(i.width + 6 for i in l) for l in linhas); Hh = [max(i.height for i in l) + 6 for l in linhas]
    fo = Image.new('RGBA', (W, sum(Hh)), (126, 140, 150, 255)); y = 0
    for l, h in zip(linhas, Hh):
        x = 3
        for i in l: fo.alpha_composite(i, (x, y + h - 3 - i.height)); x += i.width + 6
        y += h
    fo.resize((fo.width * K, fo.height * K), Image.NEAREST).save(sys.argv[1]); print(sys.argv[1], fo.width * K, fo.height * K)
