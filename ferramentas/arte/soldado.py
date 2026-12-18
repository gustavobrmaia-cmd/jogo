# -*- coding: utf-8 -*-
# =========================
# SOLDADO (estilo definitivo): proporção real, ~90 pixels de altura (o tamanho dos bonecos no jogo), olhando para a direita.
# Cabeça um pouco à frente do corpo, rosto detalhado (olho, sobrancelha, nariz, boca que abre, barba por fazer),
# colete com bolsos de munição, lanterna, rádio, granada no cinto; contorno cinza-escuro.
# Poses: mira (respira), tiro (coice), recarga (troca o carregador), granada (arremesso), corre.
# A cápsula que sai da arma, o clarão e o carregador caindo NÃO estão no desenho: são efeitos do jogo,
# que usam os pontos devolvidos em q.pontos (boca do cano, janela de ejeção, mão...).
# =========================
import math
from boneco import *

W, H, CHAO, CX = 150, 124, 116, 56
COXA, CANELA, BRACO, ANTE, TRONCO = 18.0, 17.4, 12.6, 11.6, 23.0
CONTORNO = (36, 36, 44)

BOTA = rampa('#1c1a22', '#33303c', '#514c5c', '#7b7488')
SOLA = rampa('#121016', '#1f1c26', '#2e2a36', '#454050')
LUVA = rampa('#4a3a26', '#7c6642', '#a98f62', '#d8c394')            # luva clara: a mão aparece em cima da arma escura
METAL = rampa('#1a1b24', '#30333f', '#565b6e', '#9aa2b8')
MOVEL = rampa('#3a3122', '#63543a', '#8f7c55', '#c2af84')      # coronha, punho e guarda-mão
LENTE = rampa('#0e2a36', '#1b6a78', '#62e6de', '#e4fffb')
PROT = rampa('#23222c', '#3d3c4a', '#5f5d70', '#8d8aa0')                # joelheira e cotoveleira
GRAN = rampa('#1d2a1c', '#33492e', '#547346', '#86a86c')
CABELO = (46, 34, 30)
PELES = [rampa('#8a4f3c', '#c98560', '#e6ac82', '#f8d2ac'), rampa('#4c2e25', '#7c4f3a', '#a36c4e', '#c89068'), rampa('#9c6248', '#dba177', '#f1c49c', '#ffe3c4')]
CLASSES = {   # chapeu: capacete | boonie | capuz | medico | boina · arma: ver ARMAS · costas: radio | tanques | foguetes | medico | municao
    'fuzil': dict(uni=rampa('#1f3b40', '#346468', '#59958a', '#9dd2ba'), colete=rampa('#54402a', '#8a6b40', '#bd9c62', '#ead6a0'), capa=rampa('#2a4030', '#476a48', '#739c64', '#b0d490'),
                  cor=rampa('#a35a0c', '#f0a21c', '#ffd24a', '#fff3a8'), pele=PELES[0], barba=.22, chapeu='capacete', arma='fuzil', costas='radio', pente=METAL),
    'sniper': dict(uni=rampa('#3d3a24', '#6a6540', '#9a9562', '#cfc98e'), colete=rampa('#2c3524', '#4a583a', '#718456', '#a4b884'), capa=rampa('#3a3a22', '#63633c', '#92905a', '#c6c48a'),
                   cor=rampa('#1c3f78', '#2f6fd0', '#62a6f4', '#b8dcff'), pele=PELES[2], barba=.3, chapeu='boonie', arma='sniper', costas='radio', pente=METAL),
    'chamas': dict(uni=rampa('#7a2e10', '#c2521a', '#ee8a32', '#ffc878'), colete=rampa('#2c2a30', '#48454e', '#6c6874', '#a09aa8'), capa=rampa('#4a2a18', '#7a4a2a', '#a8703e', '#d8a468'),
                   cor=rampa('#8a1c14', '#d83a24', '#ff7a48', '#ffc0a0'), pele=PELES[1], chapeu='capuz', arma='chamas', costas='tanques', manga=True),
    'bazuca': dict(uni=rampa('#1c2c58', '#2f4c92', '#5078c4', '#94b4ec'), colete=rampa('#3a3f4c', '#5c6474', '#8a93a4', '#c0c8d6'), capa=rampa('#1e2f5e', '#33509a', '#567ec8', '#98b8ee'),
                   cor=rampa('#9a4a10', '#e8801c', '#ffb04a', '#ffe0a0'), pele=PELES[0], barba=.12, chapeu='capacete', arma='bazuca', costas='foguetes'),
    'medico': dict(uni=rampa('#5a6a74', '#93a6ae', '#c8d6d8', '#f2f8f6'), colete=rampa('#1f5a50', '#2f8f7c', '#5cc4a8', '#aef0d6'), capa=rampa('#6a747c', '#a6b2b8', '#d8e0e2', '#ffffff'),
                   cor=rampa('#0f6a3a', '#22b45c', '#5fe890', '#c4ffd8'), pele=PELES[2], chapeu='medico', arma='cura', costas='medico', pente=rampa('#0f6a3a', '#22b45c', '#5fe890', '#c4ffd8')),
    'granada': dict(uni=rampa('#23401e', '#3f6c32', '#6a9c4e', '#a8d480'), colete=rampa('#3a2c1c', '#5e4a30', '#8a7048', '#bea074'), capa=rampa('#3c1f5a', '#6a3a9c', '#9a62d0', '#d0a4f4'),
                    cor=rampa('#3c1f5a', '#6a3a9c', '#9a62d0', '#d0a4f4'), pele=PELES[1], barba=.18, chapeu='boina', arma='lgranadas', costas='municao', pente=rampa('#6a4a10', '#b0841e', '#e2b840', '#fff0a0')),
}

# ---------- cabeça ----------
PERFIL = [(-2.3, -8.3), (2.5, -8.1), (5.3, -6.4), (6.4, -3.9), (6.1, -2.5), (6.8, -1.5), (8.9, 1.0), (8.4, 2.1), (6.8, 2.4), (7.2, 3.6), (6.7, 4.4)]
QUEIXO = [(7.0, 5.4), (6.4, 6.3), (6.2, 7.8), (4.1, 9.0), (0.7, 8.7), (-1.8, 6.7)]
NUCA = [(-3.5, 6.0), (-6.0, 3.9), (-7.6, 0.2), (-7.1, -4.1), (-5.1, -7.1)]
def cabeca(q, c, C, incl=0.0, boca=0, pisca=False):
    """c = centro do crânio (em pixel inteiro fica mais firme); incl = cabeça virada para baixo (radianos); boca 0 fechada, 1 meio aberta, 2 gritando"""
    P = C['pele']; K = C['capa']
    def L(x, y): return soma(c, gira((x, y), incl))
    u, v = q.local(c, incl)
    q.capsula(L(-3.0, 6.6), L(-5.4, 13.5), 3.9, 4.3, P, 'pescoco')                          # pescoço (inclinado para a frente)
    q.escurece(q.do('pescoco') & (u > -4.6), .30)                                           # sombra do queixo no pescoço
    ab = [0, .8, 1.7][boca]                                                                  # o queixo desce quando a boca abre
    perfil = PERFIL + [(x, y + ab * (1 if i < 4 else .6 if i == 4 else .3)) for i, (x, y) in enumerate(QUEIXO)] + NUCA
    q.poligono([L(*p) for p in perfil], P, 'rosto', tom=1)
    R = q.do('rosto')
    q.pinta(R & (u > 1.8) & (v < -3.0), P[2])                                                # testa
    q.pinta(R & (np.hypot((u - 2.6) / 2.9, (v - 1.5) / 1.7) <= 1), P[2])                    # maçã do rosto
    q.pinta(R & (u > 5.8) & (v > -1.4) & (v < 1.0) & (u - 5.6 < (v + 1.6) * 1.2 + .3), P[2])  # dorso do nariz
    q.pinta(R & (np.hypot(u - 3.2, v - 1.0) < .8), P[3])                                     # brilho na maçã
    q.pinta(R & (u > 7.4) & (v > 0.2) & (v < 1.2), P[3])                                     # ponta do nariz
    q.pinta(R & (u > 2.6) & (u < 6.6) & (v > -3.0) & (v < -0.4), P[0])                       # cavidade do olho
    q.pinta(R & (u > 6.2) & (v > 1.8) & (v < 2.8), P[0])                                     # embaixo do nariz
    q.pinta(R & (u > 4.4) & (v > 5.6 + ab) & (v < 6.6 + ab), P[0])                           # embaixo do lábio
    q.pinta(R & (v > 7.6 + ab * .8), P[0])                                                   # embaixo do queixo
    q.pinta(R & (u < -0.4) & (v > 3.2), P[0])                                                # atrás da mandíbula
    q.pinta(R & (u < -3.8), P[0])
    if C.get('barba'):                                                                       # barba por fazer
        q.tinge(R & (np.hypot((u - 2.6) / 4.8, (v - 6.2 - ab * .5) / 2.7) <= 1) & (v > 3.2), (52, 50, 62), C['barba'])
    if C.get('curativo'): q.pinta(R & q.mcaixa(L(1.2, 2.6), incl + rad(-25), 0, 3.6, -.9, .9), (238, 226, 206))   # esparadrapo na bochecha
    # olho, sobrancelha, boca
    q.pinta(R & (u > 3.0) & (u < 6.7) & (v > -4.2) & (v < -3.0), CABELO)                     # sobrancelha
    if pisca: q.pinta(R & (u > 3.6) & (u < 5.9) & (v > -2.2) & (v < -1.2), mist(P[0], ESCURO, .45))
    else:
        q.pinta(R & (u > 3.6) & (u < 4.7) & (v > -2.4) & (v < -1.0), (240, 238, 228))        # branco do olho
        q.pinta(R & (u > 4.7) & (u < 5.9) & (v > -2.4) & (v < -1.0), (28, 24, 32))           # íris
    escuro_boca = (62, 24, 30)
    if boca == 0: q.pinta(R & (u > 4.2) & (v > 4.1) & (v < 5.1), mist(P[0], escuro_boca, .6))
    elif boca == 1: q.pinta(R & (u > 4.2) & (v > 4.0) & (v < 5.8), escuro_boca)
    else:
        q.pinta(R & (u > 3.6) & (v > 3.7) & (v < 6.9), escuro_boca)
        q.pinta(R & (u > 4.8) & (v > 3.7) & (v < 4.7), (240, 236, 224))                      # dentes
    # costeleta, orelha e fone com microfone
    q.pinta(R & (u < 0.2) & (v < -0.6), CABELO); q.pinta(R & (u < -5.0), CABELO)
    q.mancha(q.melipse(L(-2.8, 0.8), 3.0, 3.7), METAL, 1, 'fone')
    q.pinta(q.do('fone') & q.melipse(L(-3.2, 0.2), 1.7, 2.2), METAL[2]); q.pinta(q.do('fone') & q.melipse(L(-2.6, 1.2), 1.0, 1.2), C['cor'][1])
    q.mancha(q.mlinha(L(-0.6, 3.6), L(3.4, 7.6 + ab), .55), METAL, 0, 'fone')                # haste do microfone
    q.mancha(q.melipse(L(4.3, 7.9 + ab), 1.2, 1.1), METAL, 2, 'fone')
    chapeu(q, c, C, incl, L, u, v, ab)
    return L

# ---------- pernas e braços ----------
def perna(q, quad, pe, ang_pe, C, lado, coldre=False):
    U = C['uni'] if lado == 'p' else longe(C['uni']); B = BOTA if lado == 'p' else longe(BOTA, .3); g = 'perna' + lado
    K = C['colete'] if lado == 'p' else longe(C['colete'])
    torn = (pe[0], pe[1] - 4.2)
    joelho, torn = dobra(quad, torn, COXA, CANELA, 'frente')
    ac = math.atan2(joelho[1] - quad[1], joelho[0] - quad[0]); an = math.atan2(torn[1] - joelho[1], torn[0] - joelho[0])
    q.capsula(quad, joelho, 5.4, 4.4, U, g)
    q.capsula(joelho, torn, 4.2, 3.1, U, g)
    q.escurece(q.do(g) & q.mlinha(soma(joelho, gira((-3.6, 0.6), ac)), soma(joelho, gira((-1.0, -3.2), ac)), .5), .32)     # dobra atrás do joelho
    q.escurece(q.do(g) & q.mlinha(soma(quad, gira((5.0, -1.6), ac)), soma(quad, gira((8.6, 2.6), ac)), .5), .22)          # prega na coxa
    q.escurece(q.do(g) & q.mlinha(soma(joelho, gira((6.0, -2.6), an)), soma(joelho, gira((9.0, 1.4), an)), .5), .22)      # prega na canela
    if lado == 'p':                                                                          # bolso da coxa
        o = soma(quad, gira((8.6, 0), ac))
        q.caixa(o, ac, -3.6, 3.8, -4.4, 0.6, U, g, tom=1); q.caixa(o, ac, -3.6, -1.6, -4.4, 0.6, U, g, tom=2); q.caixa(o, ac, 3.0, 3.8, -4.4, 0.6, U, g, tom=0)
        q.caixa(o, ac, -1.8, -1.2, -4.4, 0.6, U, g, tom=0)
    q.elipse(soma(joelho, (1.0, 0.2)), 3.7, 4.1, PROT if lado == 'p' else longe(PROT, .3), g)   # joelheira
    q.mancha(q.mlinha(soma(joelho, gira((-0.6, -4.4), ac)), soma(joelho, gira((-0.6, 4.4), ac)), .5) & q.do(g), BOTA, 0, g)
    cano = (torn[0] + (joelho[0] - torn[0]) * .44, torn[1] + (joelho[1] - torn[1]) * .44)
    q.elipse(cano, 4.4, 2.6, U, g)                                                           # calça fofa por cima do cano da bota
    q.capsula((cano[0] + (torn[0] - cano[0]) * .25, cano[1] + (torn[1] - cano[1]) * .25), torn, 3.5, 3.3, B, g)
    calc = soma(torn, gira((-2.2, 1.2), ang_pe)); ponta = soma(torn, gira((7.2, 1.7), ang_pe))
    q.capsula(calc, ponta, 3.0, 2.5, B, g)
    q.caixa(torn, ang_pe, -5.4, 9.8, 3.3, 4.3, SOLA if lado == 'p' else longe(SOLA, .2), g, tom=0)   # sola
    q.caixa(torn, ang_pe, -5.4, -3.0, 2.3, 4.3, SOLA, g, tom=1)                              # salto
    for k in (1.6, 3.6, 5.4): q.pinta(q.do(g) & q.mlinha(soma(torn, gira((k, -1.4 + k * .12), ang_pe)), soma(torn, gira((k + .1, -1.3 + k * .12), ang_pe)), .55), B[3])   # cadarço
    return joelho, torn

def braco(q, ombro, mao, C, lado, para='baixo', luva=True):
    U = C['uni'] if lado == 'p' else longe(C['uni']); g = 'braco' + lado
    P = C['pele'] if lado == 'p' else longe(C['pele']); K = C['colete'] if lado == 'p' else longe(C['colete'])
    cot, mao = dobra(ombro, mao, BRACO, ANTE, para)
    aa = math.atan2(cot[1] - ombro[1], cot[0] - ombro[0]); af = math.atan2(mao[1] - cot[1], mao[0] - cot[0])
    q.capsula(ombro, cot, 4.4, 3.7, U, g)
    q.escurece(q.do(g) & q.mlinha(soma(ombro, gira((5.0, -2.0), aa)), soma(ombro, gira((7.4, 1.6), aa)), .5), .22)
    q.capsula(cot, mao, 3.2, 2.6, U if C.get('manga') else P, g)                                                      # antebraço de fora (manga dobrada)
    q.capsula(soma(cot, gira((-2.4, 0), aa)), soma(cot, gira((-.6, 0), aa)), 4.1, 4.0, U, g) # rolo da manga
    q.clareia(q.do(g) & q.mlinha(soma(cot, gira((-2.6, -3.4), aa)), soma(cot, gira((-2.6, 3.4), aa)), .5), .22)
    q.elipse(cot, 3.3, 3.3, PROT if lado == 'p' else longe(PROT, .3), g)                       # cotoveleira
    L = LUVA if lado == 'p' else longe(LUVA, .3)
    q.elipse(mao, 3.1, 3.0, L, g)
    q.mancha(q.mlinha(soma(mao, gira((-3.0, -2.4), af)), soma(mao, gira((-3.0, 2.4), af)), .55) & q.do(g), BOTA, 1, g)   # fecho do punho da luva
    return cot, mao

# ---------- arma ----------
def carregador(q, topo, ang, g='arma', comp=9.6):
    """carregador (curvo no fuzil, curto e reto no fuzil de precisão); topo = onde entra na arma; ang = para onde ele aponta (para baixo)"""
    inc = -0.10 if comp > 8 else 0.0
    q.caixa(topo, ang, 0, comp, -2.3, 2.3, METAL, g, tom=1, inclina=inc)
    q.caixa(topo, ang, 0, comp, 1.2, 2.3, METAL, g, tom=2, inclina=inc)
    for u in (2.6, 5.4):
        if u < comp - 1.5: q.caixa(topo, ang, u, u + .9, -2.3, 2.3, METAL, g, tom=0, inclina=inc)
    q.caixa(topo, ang, comp - .8, comp + .2, -2.5, 2.5, METAL, g, tom=0, inclina=inc)

def fuzil(q, o, ang, mag=True):
    """o = alto do punho (mão do gatilho); u cresce para a boca do cano, v para baixo"""
    g = 'arma'; A = METAL; M = MOVEL
    def P(u, v): return soma(o, gira((u, v), ang))
    q.poligono([P(-18, -2.6), P(-6, -3.0), P(-6, 1.6), P(-11, 2.0), P(-18, 4.8)], A, g, tom=1)         # coronha
    uu, vv = q.local(o, ang); Gm = q.do(g)
    q.pinta(Gm & (uu < -6) & (vv < -1.8), A[2]); q.pinta(Gm & (uu < -6) & (vv > 1.0 - (uu + 11) * .4) & (uu < -10.5), A[0])
    q.caixa(o, ang, -19.6, -18, -2.8, 5.0, A, g, tom=0)                                      # soleira
    q.caixa(o, ang, -14.0, -9.0, -0.6, 0.6, A, g, tom=0)                                     # vazado da coronha
    q.caixa(o, ang, -6, 12.5, -3.4, 2.4, A, g)                                               # caixa da culatra
    q.caixa(o, ang, 2.0, 6.6, -1.9, -0.5, A, g, tom=0)                                       # janela de ejeção
    q.caixa(o, ang, -5.4, -3.0, -4.4, -3.4, A, g, tom=2)                                     # alavanca de manejo
    q.caixa(o, ang, -3.0, 23.0, -4.3, -3.4, A, g, tom=1)                                     # trilho
    for u in range(-2, 23, 2): q.caixa(o, ang, u, u + .9, -4.3, -3.8, A, g, tom=0)
    q.caixa(o, ang, 12.5, 23.5, -3.0, 2.0, M, g)                                             # guarda-mão
    for u in (14.4, 17.4, 20.4): q.caixa(o, ang, u, u + 1.7, -1.1, 0.1, M, g, tom=0)
    q.capsula(P(23.5, -0.6), P(30, -0.6), 1.15, 1.15, A, g, fino=True)                       # cano
    q.caixa(o, ang, 26.2, 28.0, -4.8, 0.3, A, g, tom=1); q.caixa(o, ang, 26.2, 28.0, -4.8, -3.8, A, g, tom=2)   # massa de mira
    q.caixa(o, ang, 29.4, 33.2, -2.1, 0.9, A, g); q.caixa(o, ang, 30.6, 31.5, -1.2, 0.1, A, g, tom=0)           # quebra-chama
    if mag: carregador(q, P(8.2, 2.2), ang + rad(81))
    q.poligono([P(-2.8, 2.4), P(1.4, 2.4), P(0.0, 9.0), P(-4.8, 8.4)], M, g, tom=1)          # punho
    q.caixa(o, ang, 1.4, 5.8, 4.6, 5.4, A, g, tom=0); q.caixa(o, ang, 5.0, 5.8, 2.4, 5.4, A, g, tom=0)          # guarda-mato
    q.caixa(o, ang, 9.0, 15.0, -6.6, -4.3, A, g)                                             # mira de ponto baixa, lá na frente (não tampa o rosto)
    q.caixa(o, ang, 14.0, 15.0, -6.2, -4.8, LENTE, g, tom=2); q.caixa(o, ang, 9.0, 9.8, -6.2, -4.8, LENTE, g, tom=0)
    return dict(boca=P(34.0, -0.6), janela=P(4.3, -2.2), poco=P(8.2, 2.4), ang=ang)

# ---------- chapéus ----------
LENTE_F = rampa('#5a2a08', '#c86a14', '#ffb43c', '#fff0b0')            # lente laranja (óculos do lança-chamas)
def chapeu(q, c, C, incl, L, u, v, ab):
    K = C['capa']; tipo = C.get('chapeu', 'capacete')
    if tipo == 'boina':                                                                      # cabelo curto e boina caída para trás
        q.elipse(L(-1.4, -4.4), 8.9, 6.2, [mist(CABELO, ESCURO, .3), CABELO, mist(CABELO, (120, 96, 84), .5), mist(CABELO, (150, 120, 100), .6)], 'cabelo', corte=(v <= -2.9))
        ub, vb = q.local(L(-2.8, -7.2), incl + rad(-9))
        tom = np.ones(q.X.shape, np.int8); tom[vb < -1.5] = 2; tom[vb > 1.8] = 0; tom[ub < -6.4] = 0
        q.poe(np.hypot(ub / 9.8, vb / 4.4) <= 1, tom, K, 'boina')
        q.caixa(c, incl, -7.8, 8.0, -5.0, -3.8, K, 'boina', tom=0)                           # debrum
        q.mancha(q.melipse(L(5.0, -6.8), 1.3, 1.3), METAL, 3, 'boina')                       # botão de metal
        return
    if tipo == 'boonie':                                                                     # chapéu de selva: copa mole, aba caída, ramos de camuflagem
        q.mancha(q.mlinha(L(0.6, -2.2), L(2.0, 8.6 + ab), .5), BOTA, 1, 'tira')
        q.elipse(L(-1.0, -4.6), 8.8, 6.6, K, 'chapeu', corte=(v <= -2.8))
        Kc = q.do('chapeu')
        for (mx, my, rx, ry, tn) in ((-4.6, -7.6, 2.8, 1.6, 0), (2.4, -8.6, 2.4, 1.4, 2), (-0.8, -5.6, 2.0, 1.0, 0)): q.pinta(Kc & q.melipse(L(mx, my), rx, ry), mist(K[tn], K[1], .35))
        q.caixa(c, incl, -9.6, 7.8, -5.6, -4.4, C['cor'], 'faixa', tom=1); q.pinta(q.do('faixa') & (u < -4.5), C['cor'][0])
        q.poligono([L(-13.4, -1.4), L(-11.0, -3.7), L(9.6, -4.1), L(12.8, -2.0), L(9.4, -2.1), L(-10.4, -1.8)], K, 'aba', tom=1)
        q.pinta(q.do('aba') & (v < -3.0), K[2]); q.pinta(q.do('aba') & ((u > 9.6) | (u < -10.8)), K[0])
        for (x0, y0, x1, y1, tn) in ((-5.6, -10.4, -9.4, -12.6, 0), (-9.4, -12.6, -11.6, -11.6, 2), (-3.2, -11.0, -4.6, -13.6, 2)):   # raminho preso na copa
            q.mancha(q.mlinha(L(x0, y0), L(x1, y1), .5), K, tn, 'ramo')
        return
    q.mancha(q.mlinha(L(0.4, -2.4), L(1.6, 8.4 + ab), .55), BOTA, 1, 'tira')                 # jugular
    if tipo == 'capuz':                                                                      # pano que protege a nuca do calor
        q.poligono([L(-10.2, -3.4), L(-10.8, 6.4), L(-6.4, 9.2), L(-3.2, 7.4), L(-3.0, -3.0)], K, 'nuca', tom=1)
        q.pinta(q.do('nuca') & (u < -8.8), K[0]); q.pinta(q.do('nuca') & q.mlinha(L(-6.4, -2.0), L(-6.0, 8.0), .5), K[0])
    q.elipse(L(-1.0, -4.2), 9.7, 7.4, K, 'capacete', corte=(v <= -2.6))
    Kc = q.do('capacete')
    if tipo == 'capacete':
        for (mx, my, rx, ry, tn) in ((-5.2, -7.2, 3.0, 1.8, 0), (1.8, -9.8, 2.8, 1.5, 2), (4.4, -5.8, 2.3, 1.4, 0), (-1.4, -4.9, 2.0, 1.1, 2), (-8.0, -4.2, 1.8, 1.3, 2)):
            q.pinta(Kc & q.melipse(L(mx, my), rx, ry), mist(K[tn], K[1], .35))              # camuflado da capa
    q.caixa(c, incl, -10.4, 8.8, -3.5, -2.2, K, 'capacete', tom=0)                           # borda
    q.caixa(c, incl, 7.4, 10.4, -3.9, -2.6, K, 'capacete', tom=1)                            # abinha da frente
    if tipo == 'medico':                                                                     # capacete branco com o "mais" verde
        q.caixa(c, incl, -10.6, 8.6, -5.4, -4.4, C['cor'], 'faixa', tom=1)
        for (u0, u1, v0, v1) in ((-5.6, -0.4, -9.4, -7.8), (-3.8, -2.2, -11.2, -6.0)): q.caixa(c, incl, u0, u1, v0, v1, C['cor'], 'mais', tom=2)
        return
    q.caixa(c, incl, -10.6, 8.6, -6.2, -4.4, C['cor'], 'faixa', tom=1)                       # faixa da cor da tropa
    q.pinta(q.do('faixa') & (u < -5.2), C['cor'][0]); q.pinta(q.do('faixa') & (u > 0.0) & (u < 4.0) & (v < -5.3), C['cor'][2])
    if tipo == 'capuz':                                                                      # óculos de proteção baixados nos olhos
        q.mancha(q.mlinha(L(-8.6, -2.4), L(2.0, -1.8), .7), BOTA, 1, 'oculos')
        q.mancha(q.melipse(L(4.9, -1.7), 3.6, 2.8), METAL, 0, 'oculos')
        q.mancha(q.melipse(L(5.1, -1.7), 2.6, 1.9), LENTE_F, 1, 'oculos'); q.pinta(q.do('oculos') & q.melipse(L(4.5, -2.2), 1.3, .8), LENTE_F[2])
        q.pinta(q.do('oculos') & (np.hypot(u - 3.8, v + 2.6) < .8), LENTE_F[3])
        return
    q.mancha(q.melipse(L(5.2, -8.6), 3.6, 2.6), METAL, 0, 'oculos')                          # óculos de proteção erguidos
    q.mancha(q.melipse(L(5.4, -8.7), 2.6, 1.7), LENTE, 1, 'oculos'); q.pinta(q.do('oculos') & q.melipse(L(4.8, -9.2), 1.3, .8), LENTE[2])
    q.pinta(q.do('oculos') & (np.hypot(u - 4.0, v + 9.5) < .8), LENTE[3])

# ---------- as outras armas ----------
TUBO = rampa('#2a3a1e', '#4a6634', '#76994e', '#aecf80')
OGIVA = rampa('#7a1c10', '#c8381c', '#f0683a', '#ffb088')
BRONZE = rampa('#6a4a10', '#b0841e', '#e2b840', '#fff0a0')
BRANCO = rampa('#6a747c', '#a6b2b8', '#d8e0e2', '#ffffff')
VERDE = rampa('#0f6a3a', '#22b45c', '#5fe890', '#c4ffd8')
TANQUE = rampa('#6a1410', '#b02a1c', '#e2553a', '#ffa07a')
QUEIMADO = rampa('#3a2a22', '#6a4a36', '#9a7050', '#c8a078')
def punho(q, o, ang, P, g='arma', M=MOVEL):
    q.poligono([P(-2.8, 2.4), P(1.4, 2.4), P(0.0, 9.0), P(-4.8, 8.4)], M, g, tom=1)
    q.caixa(o, ang, 1.4, 5.8, 4.6, 5.4, METAL, g, tom=0); q.caixa(o, ang, 5.0, 5.8, 2.4, 5.4, METAL, g, tom=0)

def sniper(q, o, ang, mag=True):
    """fuzil de precisão: cano comprido com freio de boca, luneta lá na frente, bipé dobrado, ferrolho"""
    g = 'arma'; A = METAL; M = rampa('#2c3524', '#4a583a', '#718456', '#a4b884')
    def P(u, v): return soma(o, gira((u, v), ang))
    q.poligono([P(-20, -2.4), P(-6, -3.0), P(-6, 1.8), P(-12, 2.4), P(-20, 5.4)], M, g, tom=1)
    uu, vv = q.local(o, ang); Gm = q.do(g)
    q.pinta(Gm & (uu < -6) & (vv < -1.6), M[2]); q.pinta(Gm & (uu < -11) & (vv > 2.6), M[0])
    q.caixa(o, ang, -21.6, -20, -2.6, 5.6, A, g, tom=0)
    q.caixa(o, ang, -16.0, -8.0, -4.4, -2.8, M, g, tom=2); q.caixa(o, ang, -16.0, -8.0, -3.2, -2.8, M, g, tom=0)   # apoio do rosto
    q.caixa(o, ang, -6, 13.0, -3.2, 2.2, A, g)
    q.caixa(o, ang, 2.6, 7.0, -1.8, -0.4, A, g, tom=0)
    q.caixa(o, ang, 0.2, 2.4, -0.6, 0.6, A, g, tom=3); q.caixa(o, ang, -0.8, 0.6, 0.4, 2.4, A, g, tom=3)           # alavanca do ferrolho
    q.caixa(o, ang, 13.0, 29.0, -2.8, 1.8, M, g)
    for u in (15.0, 18.4, 21.8, 25.2): q.caixa(o, ang, u, u + 1.9, -1.0, 0.2, M, g, tom=0)
    q.caixa(o, ang, 17.0, 28.0, 1.8, 2.7, A, g, tom=0); q.caixa(o, ang, 27.0, 28.4, 1.8, 3.8, A, g, tom=1)         # bipé dobrado
    q.capsula(P(29.0, -0.7), P(46.0, -0.7), 1.25, 1.15, A, g, fino=True)
    q.caixa(o, ang, 45.0, 51.0, -2.4, 1.0, A, g)
    for u in (46.2, 48.4): q.caixa(o, ang, u, u + .9, -1.4, 0.0, A, g, tom=0)
    for u in (11.0, 22.0): q.caixa(o, ang, u, u + 2.0, -5.8, -3.2, A, g, tom=0)                                    # anéis da luneta
    q.capsula(P(9.5, -7.4), P(26.0, -7.4), 1.9, 1.9, A, g)
    q.capsula(P(23.4, -7.4), P(27.0, -7.4), 2.8, 2.8, A, g); q.capsula(P(8.0, -7.4), P(10.0, -7.4), 2.4, 2.4, A, g)
    q.caixa(o, ang, 27.6, 28.8, -9.6, -5.2, LENTE, g, tom=2); q.caixa(o, ang, 27.6, 28.8, -9.6, -8.4, LENTE, g, tom=3)
    q.caixa(o, ang, 15.6, 18.4, -10.8, -9.0, A, g, tom=2)
    if mag: carregador(q, P(8.2, 2.2), ang + rad(86), comp=6.4)
    punho(q, o, ang, P, g, M)
    return dict(boca=P(52.0, -0.7), janela=P(4.8, -2.0), poco=P(8.2, 2.4), ang=ang)

def lchamas(q, o, ang, mag=True):
    """lança-chamas: tubo com camisa furada, bocal em cone, chama-piloto acesa, botijão do ignitor; a mangueira sai de trás"""
    g = 'arma'; A = METAL
    def P(u, v): return soma(o, gira((u, v), ang))
    q.caixa(o, ang, -9.0, 6.0, -3.4, 2.2, A, g)
    q.caixa(o, ang, -11.0, -9.0, -2.0, 1.4, A, g, tom=0)
    q.elipse(P(-3.0, -5.4), 3.5, 2.6, TANQUE, g, brilho=True)
    q.capsula(P(6.0, -0.6), P(29.0, -0.6), 2.2, 2.2, A, g)
    q.caixa(o, ang, 11.0, 25.0, -3.8, 2.6, QUEIMADO, g)
    for u in (12.6, 15.8, 19.0, 22.2): q.caixa(o, ang, u, u + 1.6, -1.8, 0.6, A, g, tom=0)
    q.capsula(P(29.0, -0.6), P(33.0, -0.6), 2.6, 3.6, A, g)
    q.caixa(o, ang, 33.0, 34.4, -4.4, 3.2, A, g, tom=0)
    q.caixa(o, ang, 27.0, 35.0, 3.2, 4.3, A, g, tom=2)
    q.caixa(o, ang, 35.0, 37.2, 2.4, 4.8, [(110, 214, 255)] * 4, g, tom=3, emis=True)       # chama-piloto
    q.caixa(o, ang, 36.0, 37.6, 3.0, 4.2, [(255, 240, 170)] * 4, g, tom=3, emis=True)
    punho(q, o, ang, P, g)
    q.poligono([P(14.0, 2.6), P(18.0, 2.6), P(17.4, 9.4), P(13.6, 9.0)], MOVEL, g, tom=1)   # punho da frente
    return dict(boca=P(36.0, -0.6), janela=P(4.0, -2.0), poco=P(8.0, 2.4), ang=ang, engate=P(-10.6, -0.3))

def foguete_solto(q, cen, ang, g='fog', fora=0.0):
    def P(u, v=0.0): return soma(cen, gira((u, v), ang))
    q.capsula(P(-6.0), P(2.0 + fora), 1.5, 1.5, TUBO, g)
    q.caixa(cen, ang, -6.6, -4.6, -2.8, 2.8, METAL, g, tom=1)                                 # aletas
    q.capsula(P(2.4 + fora), P(8.0 + fora), 2.7, 0.9, OGIVA, g)
    q.caixa(cen, ang, 1.6 + fora, 2.8 + fora, -2.8, 2.8, OGIVA, g, tom=0)

def bazuca(q, o, ang, mag=True):
    """lança-foguetes de ombro: tubo comprido com cone atrás, proteção de calor, mira, dois punhos; a ogiva aparece na boca quando está carregado"""
    g = 'arma'; A = METAL
    def P(u, v): return soma(o, gira((u, v), ang))
    if mag: foguete_solto(q, P(21.4 + (5.0 if mag == 'meio' else 0.0), -7.0), ang, g, fora=0.0)
    q.capsula(P(-24.0, -7.0), P(22.0, -7.0), 3.0, 3.0, TUBO, g)
    q.capsula(P(-28.0, -7.0), P(-23.5, -7.0), 4.3, 3.1, TUBO, g)
    q.caixa(o, ang, -29.0, -27.6, -11.6, -2.4, A, g, tom=0)
    q.caixa(o, ang, 21.0, 23.4, -10.8, -3.2, A, g, tom=1); q.caixa(o, ang, 21.0, 23.4, -10.8, -9.6, A, g, tom=2)
    q.caixa(o, ang, -7.0, 8.0, -10.5, -3.5, MOVEL, g)                                         # proteção de calor
    for u in (-7.0, 7.0): q.caixa(o, ang, u, u + 1.0, -10.7, -3.3, A, g, tom=0)
    for u in (-3.6, -0.2, 3.2): q.caixa(o, ang, u, u + 1.2, -8.2, -6.6, MOVEL, g, tom=0)
    q.caixa(o, ang, 10.0, 15.0, -13.8, -10.4, A, g); q.caixa(o, ang, 14.2, 15.0, -13.2, -11.2, LENTE, g, tom=2)    # mira
    q.caixa(o, ang, -16.0, -14.6, -10.6, -3.4, A, g, tom=0)
    q.poligono([P(-2.6, -4.0), P(1.4, -4.0), P(0.2, 4.6), P(-4.4, 4.0)], MOVEL, g, tom=1)    # punho do gatilho
    q.poligono([P(8.8, -4.0), P(12.2, -4.0), P(11.6, 3.4), P(8.4, 3.2)], MOVEL, g, tom=1)    # punho da frente
    q.caixa(o, ang, 1.4, 5.0, -1.0, -0.2, A, g, tom=0)
    return dict(boca=P(30.0, -7.0), tras=P(-30.0, -7.0), janela=P(0.0, -7.0), poco=P(22.0, -7.0), ang=ang)

def pcura(q, o, ang, mag=True):
    """pistola de cura: corpo branco com o "mais" verde, ampola de remédio brilhando em cima, bico fino"""
    g = 'arma'; A = METAL
    def P(u, v): return soma(o, gira((u, v), ang))
    q.caixa(o, ang, -8.0, 11.0, -3.2, 2.2, BRANCO, g)
    q.caixa(o, ang, -9.6, -8.0, -1.8, 1.2, A, g, tom=0)
    q.capsula(P(-2.6, -5.8), P(7.0, -5.8), 2.7, 2.7, VERDE, g, emis=True)                    # ampola
    for u in (-5.6, 8.0): q.caixa(o, ang, u, u + 1.6, -8.6, -3.0, A, g, tom=1)
    q.caixa(o, ang, 2.0, 7.0, -1.2, -0.1, VERDE, g, tom=1); q.caixa(o, ang, 3.9, 5.1, -2.6, 1.3, VERDE, g, tom=1)   # o "mais"
    q.capsula(P(11.0, -0.6), P(19.0, -0.6), 1.7, 1.2, A, g)
    q.caixa(o, ang, 19.0, 21.0, -1.7, 0.5, A, g, tom=3)
    punho(q, o, ang, P, g, BRANCO)
    q.poligono([P(7.4, 2.2), P(10.4, 2.2), P(9.8, 7.2), P(7.0, 7.0)], BRANCO, g, tom=0)
    return dict(boca=P(21.5, -0.6), janela=P(4.0, -2.0), poco=P(8.0, 2.4), ang=ang, engate=P(-9.4, -0.3))

def lgranadas(q, o, ang, mag=True):
    """lança-granadas de tambor: coronha curta, tambor grande com as câmaras, cano curto e grosso"""
    g = 'arma'; A = METAL
    def P(u, v): return soma(o, gira((u, v), ang))
    q.poligono([P(-17, -2.4), P(-6, -3.0), P(-6, 1.6), P(-10, 2.0), P(-17, 4.4)], A, g, tom=1)
    q.caixa(o, ang, -18.4, -17, -2.6, 4.6, A, g, tom=0); q.caixa(o, ang, -13.0, -8.6, -0.6, 0.6, A, g, tom=0)
    q.caixa(o, ang, -6, 6.0, -3.4, 2.2, A, g)
    q.caixa(o, ang, -3.0, 16.0, -4.4, -3.4, A, g, tom=1)
    q.caixa(o, ang, 3.0, 8.0, -7.6, -4.4, A, g); q.caixa(o, ang, 7.2, 8.0, -7.0, -5.0, LENTE, g, tom=2)
    q.caixa(o, ang, 14.0, 25.0, -3.8, 0.8, A, g)                                              # cano
    q.caixa(o, ang, 25.0, 27.0, -4.5, 1.5, A, g, tom=0)
    q.elipse(P(9.6, 0.4), 5.8, 5.6, A, g, brilho=True)                                        # tambor
    for (du, dv) in ((-2.6, -1.6), (1.4, -2.8), (2.8, 1.2), (-1.2, 2.6)): q.mancha(q.melipse(P(9.6 + du, 0.4 + dv), 1.3, 1.3), A, 0, g)
    q.mancha(q.melipse(P(9.6, 0.4), 1.0, 1.0), BRONZE, 2, g)
    punho(q, o, ang, P, g)
    q.poligono([P(17.4, 0.8), P(20.8, 0.8), P(20.2, 7.6), P(17.0, 7.2)], MOVEL, g, tom=1)
    return dict(boca=P(27.5, -1.5), janela=P(9.6, -4.0), poco=P(9.6, 6.0), ang=ang)

def mangueira(q, a, b, queda, R, r=1.15):
    c = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + queda); ant = a
    for i in range(1, 9):
        s = i / 8.0; p = ((1 - s) ** 2 * a[0] + 2 * (1 - s) * s * c[0] + s * s * b[0], (1 - s) ** 2 * a[1] + 2 * (1 - s) * s * c[1] + s * s * b[1])
        q.capsula(ant, p, r, r, R, 'mangueira', fino=True); ant = p

# ---------- o que vai nas costas ----------
def costas(q, quad, tr, T, C, tipo, bal):
    M = C['capa']
    if tipo == 'tanques':                                                                    # dois cilindros de combustível com cintas, válvula e manômetro
        q.caixa(quad, tr, 6.4, 22.6, -8.0, -5.8, BOTA, 'mochila', tom=1)
        q.capsula(T(9.0, -14.2), T(23.0, -14.2), 3.3, 3.3, longe(TANQUE, .12), 'tanque1')
        q.capsula(T(7.6, -9.8), T(24.4, -9.8), 3.7, 3.7, TANQUE, 'tanque2')
        for u0 in (10.4, 20.4): q.escurece((q.do('tanque1') | q.do('tanque2')) & q.mcaixa(quad, tr, u0, u0 + 1.2, -19, -5), .5)
        q.pinta(q.do('tanque2') & q.mcaixa(quad, tr, 14.0, 17.6, -19, -5), (240, 190, 60)); q.escurece(q.do('tanque2') & q.mcaixa(quad, tr, 14.0, 17.6, -8.0, -5), .3)   # faixa de aviso
        q.caixa(quad, tr, 28.0, 30.0, -11.2, -8.4, METAL, 'valvula', tom=2); q.caixa(quad, tr, 26.6, 28.0, -10.4, -9.2, METAL, 'valvula', tom=0)
        q.mancha(q.melipse(T(27.0, -14.0), 1.7, 1.7), METAL, 3, 'valvula'); q.pinta(q.do('valvula') & q.melipse(T(27.0, -14.0), .8, .8), (220, 60, 40))
        return
    if tipo == 'foguetes':                                                                   # suporte com três foguetes de reserva, pontas para cima
        for i, v0 in enumerate((-12.6, -10.0, -7.4)):
            topo = 27.0 + (i % 2) * 1.4
            q.capsula(T(17.0, v0), T(topo, v0), 1.4, 1.4, TUBO, 'fog%d' % i)
            q.capsula(T(topo + .4, v0), T(topo + 4.6, v0), 2.1, 0.7, OGIVA, 'fog%d' % i)
        q.caixa(quad, tr, 8.0, 21.0, -14.2, -5.8, M, 'mochila', tom=1)
        q.caixa(quad, tr, 19.0, 21.0, -14.2, -5.8, M, 'mochila', tom=2); q.caixa(quad, tr, 8.0, 9.2, -14.2, -5.8, M, 'mochila', tom=0)
        q.caixa(quad, tr, 8.0, 21.0, -14.2, -13.2, M, 'mochila', tom=2)
        q.caixa(quad, tr, 13.4, 14.4, -14.2, -5.8, BOTA, 'mochila', tom=1)
        q.elipse(T(3.4, -7.4), 3.1, 3.9, M, 'cantil'); q.caixa(quad, tr, 6.4, 7.8, -8.2, -6.6, METAL, 'cantil', tom=2)
        return
    if tipo == 'medico':                                                                     # mochila branca de socorro com o "mais" verde e cobertor enrolado em cima
        q.capsula(T(23.4, -13.0), T(23.4, -7.2), 1.9, 1.9, C['colete'], 'rolo')
        q.caixa(quad, tr, 8.0, 21.8, -14.4, -5.8, BRANCO, 'mochila', tom=1)
        q.caixa(quad, tr, 19.8, 21.8, -14.4, -5.8, BRANCO, 'mochila', tom=2); q.caixa(quad, tr, 8.0, 9.2, -14.4, -5.8, BRANCO, 'mochila', tom=0)
        q.caixa(quad, tr, 8.0, 21.8, -14.4, -13.4, BRANCO, 'mochila', tom=3)
        q.caixa(quad, tr, 12.4, 17.6, -10.9, -9.3, C['cor'], 'mochila', tom=1); q.caixa(quad, tr, 14.2, 15.8, -12.7, -7.5, C['cor'], 'mochila', tom=1)
        q.elipse(T(3.6, -7.2), 3.0, 3.4, BRANCO, 'cantil'); q.caixa(quad, tr, 2.8, 4.4, -8.4, -6.0, C['cor'], 'cantil', tom=1)
        return
    if tipo == 'municao':                                                                    # mochila com as granadas de reserva presas do lado
        q.caixa(quad, tr, 8.6, 21.0, -13.2, -5.8, M, 'mochila', tom=1)
        q.caixa(quad, tr, 19.0, 21.0, -13.2, -5.8, M, 'mochila', tom=2); q.caixa(quad, tr, 8.6, 9.8, -13.2, -5.8, M, 'mochila', tom=0)
        q.caixa(quad, tr, 8.6, 21.0, -13.2, -12.2, M, 'mochila', tom=2)
        q.caixa(quad, tr, 12.6, 13.6, -13.2, -5.8, BOTA, 'mochila', tom=1)
        for v0 in (-11.8, -9.2, -6.6): q.capsula(T(15.2, v0), T(18.4, v0), 1.25, 1.1, BRONZE, 'municao'); q.pinta(q.do('municao') & q.melipse(T(18.6, v0), 1.2, .9), (236, 240, 246))
        q.elipse(T(3.4, -7.4), 3.1, 3.9, M, 'cantil'); q.caixa(quad, tr, 6.4, 7.8, -8.2, -6.6, METAL, 'cantil', tom=2)
        return
    q.mancha(q.mlinha(T(21.0, -10.5), T(30.0, -11.5 - bal * .4), .5) | q.mlinha(T(30.0, -11.5 - bal * .4), T(38.0, -12.0 - bal), .5), METAL, 0, 'antena')   # rádio com antena
    q.caixa(quad, tr, 9.0, 21.6, -12.4, -6.0, M, 'mochila', tom=1)
    q.caixa(quad, tr, 19.4, 21.6, -12.4, -6.0, M, 'mochila', tom=2); q.caixa(quad, tr, 9.0, 10.2, -12.4, -6.0, M, 'mochila', tom=0)
    q.caixa(quad, tr, 9.0, 21.6, -12.4, -11.4, M, 'mochila', tom=2)
    q.caixa(quad, tr, 10.6, 15.6, -14.2, -12.0, M, 'mochila', tom=1); q.caixa(quad, tr, 14.4, 15.6, -14.2, -12.0, M, 'mochila', tom=2); q.caixa(quad, tr, 10.6, 11.4, -14.2, -12.0, M, 'mochila', tom=0)
    q.caixa(quad, tr, 16.6, 17.4, -12.4, -6.0, BOTA, 'mochila', tom=1)
    q.elipse(T(3.4, -7.4), 3.1, 3.9, M, 'cantil'); q.caixa(quad, tr, 6.4, 7.8, -8.2, -6.6, METAL, 'cantil', tom=2)

# ---------- o soldado ----------
# O braço de cá (perto de quem olha) é o de apoio: segura a arma por baixo, troca o carregador e arremessa a granada.
# O braço de lá segura o punho/gatilho. Assim o colete e os bolsos ficam à mostra e a recarga aparece bem.
RECARGA = [  # ang da arma, deslocamento da arma, mão de cá, carregador ('arma', 'mao' ou None), cabeça para baixo, boca
    (-12, (11.0, 5.6), None, 'arma', 8, 2),
    (-21, (10.0, 6.6), 'poco', 'arma', 14, 1),
    (-24, (9.6, 7.0), 'puxa', 'mao', 17, 0),
    (-24, (9.6, 7.0), 'bolso', None, 20, 0),
    (-24, (9.6, 7.0), 'bolso2', 'mao', 19, 0),
    (-23, (9.6, 7.0), 'sobe', 'mao', 17, 0),
    (-22, (9.8, 6.8), 'poco', 'arma', 15, 0),
    (-17, (10.2, 6.2), 'trava', 'arma', 13, 0),
    (-9, (11.0, 5.6), 'trava2', 'arma', 10, 1),
    (-4, (11.4, 5.4), None, 'arma', 7, 0)]
RECARGA_BAZUCA = [  # o tubo sobe um pouco, a mão de cá pega um foguete nas costas, enfia pela boca do tubo e volta a mirar
    (-3, (9.0, 4.0), None, None, 6, 1),
    (-12, (7.0, 5.4), None, None, 4, 0),
    (-20, (6.0, 6.5), 'costas', None, 0, 0),
    (-20, (6.0, 6.5), 'costas2', 'fog', -2, 0),
    (-20, (6.0, 6.5), 'traz', 'fog', 2, 0),
    (-20, (6.0, 6.5), 'bocal', 'fog', 4, 0),
    (-20, (6.0, 6.5), 'bocal2', 'meio', 4, 0),
    (-20, (6.0, 6.5), 'bocal3', 'arma', 4, 1),
    (-12, (7.5, 5.0), None, 'arma', 5, 0),
    (-5, (9.0, 4.0), None, 'arma', 6, 0)]
GRANADA = [  # tronco, mão de cá (a partir do ombro), granada na mão, ang da arma, boca, cabeça
    (13, (6.0, 16.0), False, 14, 0, 6),
    (8, (-8.0, -3.0), True, 20, 0, 2),
    (3, (-12.5, -10.0), True, 24, 2, -4),
    (11, (-1.0, -17.0), True, 24, 2, 0),
    (21, (14.0, -11.0), False, 22, 2, 8),
    (25, (17.0, 3.0), False, 20, 1, 12),
    (19, (14.0, 9.0), False, 12, 0, 9),
    (16, None, False, 4, 0, 7)]
# cada arma: quem desenha, onde fica (a partir do ombro), inclinação, onde a mão de cá apoia, força do coice, como é levada na corrida
ARMAS = {
    'fuzil': dict(f=fuzil, d=(11.5, 5.2), ang=-1.5, apoio=(13.5, 3.0), coice=1.0),
    'sniper': dict(f=sniper, d=(10.0, 6.4), ang=-1.0, apoio=(17.0, 2.8), coice=1.5, cab=9.0, corre=(-31, (1.0, 10.5)), pente=6.4),
    'chamas': dict(f=lchamas, d=(7.0, 12.4), ang=3.0, apoio=(15.6, 7.0), jato=(1, 1, 2, 1), corre=(-10, (5.0, 11.5)), mangueira=(BOTA, 9.0)),
    'bazuca': dict(f=bazuca, d=(9.0, 4.0), ang=-3.0, apoio=(10.2, 1.0), coice=1.3, atras=True, unico=True, recarga=RECARGA_BAZUCA, corre=(-9, (8.0, 4.6))),
    'cura': dict(f=pcura, d=(11.0, 6.6), ang=-1.0, apoio=(8.6, 5.0), jato=(0, 0, 0, 0), corre=(-22, (4.0, 10.0)), mangueira=(VERDE, 6.0)),
    'lgranadas': dict(f=lgranadas, d=(11.0, 6.2), ang=-9.0, apoio=(18.8, 5.6), coice=1.3),
}

def soldado(pose='mira', f=0.0, classe='fuzil', boca=None, pisca=False, acabar=True):
    C = CLASSES[classe]; AR = ARMAS[C.get('arma', 'fuzil')]; q = Quadro(W, H); t = f * 2 * math.pi
    coice = 0.0; cab_d = (6.0, 0.6); cab_i = AR.get('cab', 6.0); bc = 0
    mag = 'arma'; ap = None; arremesso = None; gran = None
    pes = {'l': ((CX + 15.0, CHAO), 0.0), 'p': ((CX - 13.5, CHAO), rad(5))}
    quad = (CX, CHAO - 33.4); inc = 15.0; ang_arma = AR['ang']; arma_d = AR['d']
    if pose == 'mira':
        resp = math.sin(t); quad = (CX, CHAO - 33.4 + resp * .5); arma_d = (arma_d[0], arma_d[1] + resp * .3)
    elif pose == 'tiro':
        i = int(f * 4) % 4
        if AR.get('jato'): coice = [0.8, -0.3, 0.6, -0.2][i]; bc = AR['jato'][i]             # jato contínuo: o corpo só treme
        else: coice = [3.2, 1.8, -0.6, 0.0][i] * AR.get('coice', 1.0); bc = [2, 1, 1, 0][i]
        if AR.get('unico') and i > 0: mag = None                                             # o foguete já saiu
        quad = (CX - coice * .35, CHAO - 33.4); inc = 15 - coice * 1.3; ang_arma -= coice * 1.3; arma_d = (arma_d[0] - coice, arma_d[1] - coice * .2)
        cab_d = (6.0 - coice * .35, 0.6 + coice * .15); cab_i -= coice * 1.8
    elif pose == 'recarga':
        seq = AR.get('recarga', RECARGA); ang_arma, arma_d, ap, mag, cab_i, bc = seq[int(f * len(seq)) % len(seq)]
        cab_d = (6.2, 1.6); inc = 16
    elif pose == 'granada':
        inc, arremesso, gran, ang_arma, bc, cab_i = GRANADA[int(f * len(GRANADA)) % len(GRANADA)]
        quad = (CX + (inc - 15) * .12, CHAO - 33.4); arma_d = (8.0, 10.0) if arremesso is not None else (11.5, 5.2)
    elif pose == 'corre':
        def passo(fi):
            fi = fi % 1.0; larg = 16.0
            if fi < 0.5:
                s = fi / 0.5; x = larg * (1 - 2 * s); sobe = max(0, s - .7) / .3
                return (CX + x, CHAO - sobe * 3.0), rad(sobe * 32)
            s = (fi - 0.5) / 0.5; e = s * s * (3 - 2 * s)
            x = larg * (-1 + 2 * e); alt = math.sin(math.pi * min(1, s * 1.15)) * 12.0 + (1 - s) * 3.0
            return (CX + x, CHAO - alt), rad(58 * (1 - s) ** 1.2 - 16 * math.sin(math.pi * s))
        pes = {'p': passo(f), 'l': passo(f + .5)}
        quad = (CX + 1.0, CHAO - 34.6 + 2.4 * math.cos(2 * t)); inc = 17 + 2.5 * math.sin(2 * t)
        ca, cd = AR.get('corre', (-27, (3.0, 10.5)))
        ang_arma = ca + 3 * math.sin(2 * t + 1); arma_d = (cd[0], cd[1] + 1.5 * math.cos(2 * t + .6)); cab_d = (5.4, 0.6); cab_i = 4
    if boca is not None: bc = boca
    inc = rad(inc); ang_arma = rad(ang_arma)
    eixo = (math.sin(inc), -math.cos(inc)); frente = (math.cos(inc), math.sin(inc)); tr = inc - math.pi / 2
    def T(u, v=0.0): return (quad[0] + eixo[0] * u + frente[0] * v, quad[1] + eixo[1] * u + frente[1] * v)
    om_p = T(TRONCO - 1.6, 0.8); om_l = T(TRONCO - 1.2, 1.6)
    cab = soma(T(TRONCO + 9.6), cab_d); cab = (round(cab[0]), round(cab[1]))
    bolso = T(15.0, 7.6)                                                                     # boca do bolso de carregador
    arma_o = soma(T(TRONCO - 1.6, -1.8), arma_d)
    def A(u, v): return soma(arma_o, gira((u, v), ang_arma))
    mao_l = A(-1.0, 4.8)                                                                     # mão de lá: sempre no punho
    mao_p = A(*AR['apoio']); mag_mao = None; fog = None; am = ang_arma + rad(81); para_p = 'baixo'
    if ap == 'poco': mao_p = A(8.8, 9.0)
    elif ap == 'puxa': mao_p = A(10.0, 15.0); mag_mao = (soma(mao_p, gira((-0.4, -7.0), ang_arma)), am)
    elif ap == 'bolso': mao_p = soma(bolso, (1.0, 1.0))
    elif ap == 'bolso2': mao_p = soma(bolso, (2.5, -3.0)); mag_mao = (soma(mao_p, (-1.6, -6.5)), rad(86))
    elif ap == 'sobe': mao_p = A(10.0, 13.0); mag_mao = (soma(mao_p, gira((-0.4, -7.0), ang_arma)), am)
    elif ap == 'trava': mao_p = A(2.0, -1.0)
    elif ap == 'trava2': mao_p = A(6.0, 2.0)
    elif ap == 'costas': mao_p = soma(om_p, (-7.5, 0.5)); para_p = 'cima'
    elif ap == 'costas2': mao_p = soma(om_p, (-9.0, -5.0)); para_p = 'cima'; fog = (soma(mao_p, (0.6, -3.6)), rad(-90))
    elif ap == 'traz': mao_p = soma(om_p, (9.0, -16.0)); fog = (soma(mao_p, (3.0, -1.0)), rad(-40))
    elif ap == 'bocal': mao_p = A(24.5, -6.4); fog = (A(30.5, -7.0), ang_arma)
    elif ap == 'bocal2': mao_p = A(24.5, -5.6)
    elif ap == 'bocal3': mao_p = A(22.0, -3.6)
    if arremesso is not None:
        mao_p = soma(om_p, arremesso)
        if arremesso[1] < 0 and arremesso[0] < 6: para_p = 'tras'
    U = C['uni']; Kc = C['colete']; M = C['capa']
    carregada = {'arma': True, 'meio': 'meio'}.get(mag, False); pts = None
    def arma():
        p = AR['f'](q, arma_o, ang_arma, mag=carregada)
        q.elipse(mao_l, 3.0, 2.9, longe(LUVA, .15), 'maol')                                  # mão de lá no punho da arma
        return p
    # ----- desenho, do fundo para a frente -----
    braco(q, om_l, mao_l, C, 'l', 'baixo')
    perna(q, T(0.6, 1.6), pes['l'][0], pes['l'][1], C, 'l')
    if AR.get('atras'): pts = arma()                                                         # arma no ombro de lá: passa por trás da cabeça
    bal = math.sin(2 * t + 1.0) * (2.5 if pose == 'corre' else .8) - coice * .8
    costas(q, quad, tr, T, C, C.get('costas', 'radio'), bal)
    # tronco: farda
    q.capsula(T(1.0), T(7.0), 6.4, 6.7, U, 'tronco'); q.capsula(T(7.0), T(15.0), 6.7, 7.0, U, 'tronco'); q.capsula(T(15.0), T(21.0), 7.0, 6.6, U, 'tronco')
    q.escurece(q.do('tronco') & q.mlinha(T(5.4, -3.0), T(7.0, 3.0), .5), .25)                # prega na barriga
    # colete de placas: corpo, alça do ombro, barra, fitas costuradas
    q.capsula(T(9.8, 0.3), T(19.4, 0.5), 7.6, 7.3, Kc, 'colete')
    q.capsula(T(20.4, -1.8), T(23.0, 1.4), 4.8, 4.3, Kc, 'colete')
    q.caixa(quad, tr, 7.8, 9.2, -7.0, 7.6, Kc, 'colete', tom=0)
    for u0 in (11.6, 14.6, 17.6): q.escurece(q.do('colete') & q.mcaixa(quad, tr, u0, u0 + .95, -9, 9.5), .24)
    q.clareia(q.do('colete') & q.mcaixa(quad, tr, 18.6, 23.5, -3.4, -2.5), .2)               # beirada da alça
    # cinto com fivela
    q.caixa(quad, tr, 3.4, 5.6, -6.9, 7.2, BOTA, 'cinto', tom=1); q.caixa(quad, tr, 3.4, 4.2, -6.9, 7.2, BOTA, 'cinto', tom=0)
    q.caixa(quad, tr, 3.6, 5.4, 5.2, 7.0, METAL, 'cinto', tom=3)
    # bolsos da frente (dois), com o que a tropa carrega aparecendo em cima: carregadores, granadas de 40, ampolas
    Pt = C.get('pente')
    for v0 in (1.2, 5.4):
        if Pt: q.caixa(quad, tr, 14.6, 17.0, v0 + .7, v0 + 3.3, Pt, 'bolsos', tom=1); q.caixa(quad, tr, 16.2, 17.0, v0 + .7, v0 + 3.3, Pt, 'bolsos', tom=3)
        q.caixa(quad, tr, 7.4, 14.8, v0, v0 + 4.0, Kc, 'bolsos', tom=1); q.caixa(quad, tr, 12.8, 14.8, v0, v0 + 4.0, Kc, 'bolsos', tom=2)
        q.caixa(quad, tr, 7.4, 8.4, v0, v0 + 4.0, Kc, 'bolsos', tom=0); q.caixa(quad, tr, 7.4, 14.8, v0 + 3.3, v0 + 4.0, Kc, 'bolsos', tom=0)
        q.caixa(quad, tr, 10.8, 11.6, v0, v0 + 4.0, BOTA, 'bolsos', tom=1)                   # elástico
    # bolso lateral com aba e botão; rádio de mão no alto das costas
    q.caixa(quad, tr, 7.2, 13.0, -6.0, 0.2, Kc, 'bolso2', tom=1); q.caixa(quad, tr, 11.0, 13.0, -6.4, 0.6, Kc, 'bolso2', tom=2)
    q.caixa(quad, tr, 7.2, 8.1, -6.0, 0.2, Kc, 'bolso2', tom=0); q.caixa(quad, tr, 10.5, 11.1, -6.4, 0.6, Kc, 'bolso2', tom=0)
    q.caixa(quad, tr, 11.5, 12.5, -3.4, -2.4, METAL, 'bolso2', tom=3)
    q.caixa(quad, tr, 14.6, 20.6, -6.6, -3.2, METAL, 'radio', tom=1); q.caixa(quad, tr, 19.4, 20.6, -6.6, -3.2, METAL, 'radio', tom=2)
    q.caixa(quad, tr, 17.4, 18.4, -5.8, -4.0, C['cor'], 'radio', tom=2, emis=True)           # luz do rádio
    # granada no cinto
    if gran is not True:
        q.elipse(T(2.6, -2.4), 2.4, 2.7, GRAN, 'granada'); q.caixa(quad, tr, 4.6, 5.6, -3.4, -1.4, METAL, 'granada', tom=2)
    # lenço no pescoço, perna de cá, cabeça
    q.capsula(T(TRONCO - .2, -1.6), T(TRONCO + 1.6, 3.6), 3.7, 3.4, C['cor'], 'lenco')
    q.escurece(q.do('lenco') & q.mlinha(T(TRONCO - 1.2, 0.2), T(TRONCO + 2.4, 1.6), .5), .25)
    perna(q, T(0.4, -0.6), pes['p'][0], pes['p'][1], C, 'p')
    cabeca(q, cab, C, incl=rad(cab_i), boca=bc, pisca=pisca)
    q.capsula(T(TRONCO + .6, -1.0), T(TRONCO + 2.2, 4.2), 3.3, 3.0, C['cor'], 'lenco2')      # volta do lenço por cima do pescoço
    q.pinta(q.do('lenco2') & q.mlinha(T(TRONCO + 2.6, 0.0), T(TRONCO + 3.4, 3.6), .6), C['cor'][2])
    # lanterna presa na alça do ombro (acesa)
    lo = T(TRONCO + 2.6, -3.6); la = rad(-6) + (inc - rad(15)) * .6
    q.caixa(lo, la, 0, 6.6, -1.4, 1.4, METAL, 'lanterna', tom=1); q.caixa(lo, la, 0, 6.6, -1.4, -.5, METAL, 'lanterna', tom=3)
    q.caixa(lo, la, 2.2, 3.0, -1.7, 1.7, C['cor'], 'lanterna', tom=1)
    q.caixa(lo, la, 6.4, 8.6, -2.0, 2.0, METAL, 'lanterna', tom=1); q.caixa(lo, la, 6.4, 8.6, -2.0, -1.1, METAL, 'lanterna', tom=3)
    q.caixa(lo, la, 8.6, 9.6, -1.6, 1.6, [(255, 244, 190)] * 4, 'lanterna', tom=3, emis=True)
    if AR.get('mangueira'):                                                                  # mangueira da arma até o que vai nas costas
        Rm, queda = AR['mangueira']; eng = soma(arma_o, gira((-10.6, -0.3), ang_arma))
        mangueira(q, eng, T(9.4, -7.6), queda, Rm)
    if pts is None: pts = arma()
    if mag_mao: carregador(q, mag_mao[0], mag_mao[1], 'mag', comp=AR.get('pente', 9.6))
    if fog: foguete_solto(q, fog[0], fog[1])
    cot_p, mao_p = braco(q, om_p, mao_p, C, 'p', para_p)
    q.elipse(soma(om_p, (-.4, -.6)), 4.7, 4.1, Kc, 'ombreira')                               # ombreira do colete por cima da manga
    q.escurece(q.do('ombreira') & q.mlinha(soma(om_p, (-4.4, 1.4)), soma(om_p, (4.0, 2.0)), .5), .28)
    q.caixa(soma(om_p, (-1.2, -1.6)), 0, 0, 2.4, 0, 1.2, C['cor'], 'ombreira', tom=1)
    if gran is True: q.elipse(soma(mao_p, (0.6, -2.6)), 2.5, 2.8, GRAN, 'granada'); q.mancha(q.melipse(soma(mao_p, (0.8, -5.4)), 1.0, .8), METAL, 3, 'granada')
    pts.update(mao=mao_p, mao_l=mao_l, cabeca=cab, lanterna=soma(lo, gira((10.0, 0), la)), lanterna_ang=la, bolso=bolso)
    q.pontos = pts
    return q.acabar(contorno=CONTORNO, forca_e=0, forca_d=0, contato=.5) if acabar else q

if __name__ == '__main__':
    # python3 soldado.py saida.png [classe] [pose n]  -> folha de conferência (4x)
    import sys
    cl = sys.argv[2] if len(sys.argv) > 2 else 'fuzil'
    fr = [('mira', 0, {}), ('mira', .5, dict(boca=2)), ('tiro', 0, {}), ('tiro', .25, {}), ('corre', .0, {}), ('corre', .25, {})]
    if ARMAS[CLASSES[cl]['arma']].get('recarga') or CLASSES[cl]['arma'] in ('fuzil', 'sniper'): fr += [('recarga', i / 10.0 + .01, {}) for i in (2, 3, 4, 5, 6, 7)]
    if len(sys.argv) > 4: fr = [(sys.argv[3], i / int(sys.argv[4]), {}) for i in range(int(sys.argv[4]))]
    k = 4; lw = 124; folha = Image.new('RGBA', (len(fr) * lw * k, H * k), (126, 140, 150, 255))
    for i, (p, f, o) in enumerate(fr):
        im = soldado(p, f, cl, **o).crop((10, 0, 10 + lw, H)).resize((lw * k, H * k), Image.NEAREST)
        folha.alpha_composite(im, (i * lw * k, 0))
    folha.save(sys.argv[1] if len(sys.argv) > 1 else 'amostra.png')
