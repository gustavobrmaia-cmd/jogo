# -*- coding: utf-8 -*-
# Zumbis no estilo novo. São montados olhando para a direita e espelhados no fim (no jogo eles andam para a esquerda),
# para a luz de borda ficar do mesmo lado que a dos soldados.
import math
from boneco import *

W, H, CHAO, CX = 80, 64, 59, 36
COXA, CANELA, BRACO, ANTE, TRONCO = 9.0, 9.0, 7.0, 7.2, 12.0
VERDE = rampa('#24552c', '#3f8a3c', '#74c152', '#c2f08a')
OLHO = rampa('#b07a10', '#ffd23a', '#fff29a', '#ffffff')
TIPOS = {
    'comum':    dict(pele=VERDE, camisa=rampa('#57507a', '#8c84b4', '#c0badf', '#eeeaff'), calca=rampa('#1f2440', '#343c66', '#525d92', '#8089bd'), cabelo=rampa('#1a1424', '#2e2440', '#4a3c62', '#6e5e8c'), gravata=rampa('#5a1f6a', '#9a3ab0', '#d070e0', '#f0b0ff')),
    'corredor': dict(pele=rampa('#2a5a4a', '#3f8f6c', '#6fc79a', '#b8f2cc'), camisa=rampa('#8a3a14', '#d2641e', '#f79a3c', '#ffd08a'), calca=rampa('#2a2a34', '#454552', '#6a6a7c', '#9a9ab0'), cabelo=rampa('#1a1424', '#2e2440', '#4a3c62', '#6e5e8c'), gravata=None),
}

def zperna(q, quad, pe, ang_pe, Z, lado):
    U = Z['calca'] if lado == 'p' else longe(Z['calca']); P = Z['pele'] if lado == 'p' else longe(Z['pele']); g = 'perna' + lado
    torn = (pe[0], pe[1] - 1.8)
    joelho, torn = dobra(quad, torn, COXA, CANELA, 'frente')
    q.capsula(quad, joelho, 2.6, 2.0, U, g)
    k = .55; rasgo = (joelho[0] + (torn[0] - joelho[0]) * k, joelho[1] + (torn[1] - joelho[1]) * k)
    q.capsula(joelho, rasgo, 2.0, 1.7, U, g)                       # calça rasgada no meio da canela
    q.capsula(rasgo, torn, 1.35, 1.2, P, g)
    ponta = soma(torn, gira((3.4, 0.9), ang_pe)); calc = soma(torn, gira((-0.8, 0.9), ang_pe))
    q.capsula(calc, ponta, 1.4, 1.1, P, g)

def zbraco(q, ombro, mao, Z, lado, para='baixo'):
    U = Z['camisa'] if lado == 'p' else longe(Z['camisa']); P = Z['pele'] if lado == 'p' else longe(Z['pele']); g = 'braco' + lado
    cot, mao = dobra(ombro, mao, BRACO, ANTE, para)
    q.capsula(ombro, cot, 2.1, 1.8, U, g)
    k = .35; rasgo = (cot[0] + (mao[0] - cot[0]) * k, cot[1] + (mao[1] - cot[1]) * k)
    q.capsula(cot, rasgo, 1.8, 1.6, U, g)
    q.capsula(rasgo, mao, 1.3, 1.15, P, g)
    d = (mao[0] - cot[0], mao[1] - cot[1]); n = math.hypot(*d) or 1; d = (d[0] / n, d[1] / n)
    q.elipse(soma(mao, (d[0] * .8, d[1] * .8)), 1.7, 1.6, P, g)
    for a in (-0.55, 0.0, 0.55):                                    # dedos abertos
        f = gira(d, a); q.capsula(soma(mao, (f[0] * 1.6, f[1] * 1.6)), soma(mao, (f[0] * 3.4, f[1] * 3.4)), .55, .5, P, g, fino=True)

def zumbi(pose='anda', f=0.0, tipo='comum', acabar=True, **ak):
    Z = TIPOS[tipo]; q = Quadro(W, H); t = f * 2 * math.pi
    veloz = tipo == 'corredor'
    def passo(fi):
        fi = fi % 1.0; larg = 7.5 if veloz else 4.6
        if fi < 0.5:
            s = fi / 0.5; return (CX + larg * (1 - 2 * s), CHAO), rad(max(0, s - .75) * 80)
        s = (fi - 0.5) / 0.5; e = s * s * (3 - 2 * s)
        return (CX + larg * (-1 + 2 * e), CHAO - math.sin(math.pi * s) * (5.0 if veloz else 2.2)), rad((40 if veloz else 22) * (1 - s))
    bate = 0.0
    if pose == 'bate':
        k = int(f * 4) % 4; bate = [-1.0, 0.4, 1.0, 0.5][k]
        pes = {'p': ((CX - 4.5, CHAO), rad(8)), 'l': ((CX + 6.0, CHAO), 0)}
        quad = (CX + 1.5 + bate * 2.0, CHAO - 17.4 - (bate < 0) * 1.0); inc = rad(16 + bate * 13)
    else:
        pes = {'p': passo(f), 'l': passo(f + .5)}
        quad = (CX, CHAO - (17.0 if veloz else 18.0) + (1.1 if veloz else .7) * math.cos(2 * t))
        inc = rad((27 if veloz else 17) + 4 * math.sin(t))
    eixo = (math.sin(inc), -math.cos(inc)); frente = (math.cos(inc), math.sin(inc))
    def T(u, v=0.0): return (quad[0] + eixo[0] * u + frente[0] * v, quad[1] + eixo[1] * u + frente[1] * v)
    om_p = T(TRONCO - 0.8, -0.6); om_l = T(TRONCO - 0.6, 1.8)
    bal = math.sin(t + .8)
    if pose == 'bate':
        mao_p = soma(om_p, gira((11.5, 0), rad(-115 + (bate + 1) * 78))); mao_l = soma(om_l, (9.0, 3.0 + bate * 2))
    else:
        mao_p = soma(om_p, (11.2, 3.2 + bal * 1.6)); mao_l = soma(om_l, (10.2, 0.2 - bal * 1.4))
    cab = soma(T(TRONCO + 3.6), (3.2, -0.4 + math.sin(t + 2) * .6))
    # ----- do fundo para a frente -----
    zbraco(q, om_l, mao_l, Z, 'l')
    zperna(q, T(0.4, 0.8), pes['l'][0], pes['l'][1], Z, 'l')
    C = Z['camisa']
    q.capsula(T(0.6), T(TRONCO - 2.5), 3.5, 4.3, C, 'tronco')
    q.elipse(T(TRONCO - 2.2, -1.6), 4.2, 3.9, C, 'tronco')                                   # corcunda
    for i, u in enumerate((-3.2, -1.4, 0.4, 2.2)):                                           # barra da camisa rasgada
        q.caixa(T(-0.4, u), inc, 0, 1.3, -1.0 - (i % 2) * 1.6, 1.2, C, 'tronco', tom=0 if i % 2 else 1)
    q.elipse(T(5.2, 1.6), 1.9, 2.3, Z['pele'], 'tronco')                                     # mancha de gosma
    q.ponto(*T(3.0, 2.4), Z['pele'][2], 'tronco')
    if Z['gravata']:
        g0 = T(TRONCO - 1.2, 3.4); q.capsula(g0, (g0[0] + .6 + bal * .8, g0[1] + 6.0), 1.0, .6, Z['gravata'], 'gravata', fino=True)
    q.capsula(T(-0.2, -3.0), T(-0.2, 3.2), 1.3, 1.3, Z['calca'], 'tronco')                   # cintura
    zperna(q, T(0.2, -0.4), pes['p'][0], pes['p'][1], Z, 'p')
    # pescoço esticado para a frente e cabeça caída
    q.capsula(T(TRONCO - .4, 1.4), (cab[0] - 1.5, cab[1] + 1.8), 1.7, 1.6, Z['pele'], 'cabeca')
    P = Z['pele']; g = 'cabeca'
    q.elipse(cab, 3.9, 4.0, P, g, brilho=True)
    q.elipse((cab[0] + 1.3, cab[1] + 2.9), 2.6, 2.3, P, g)                                   # queixo caído
    q.caixa((cab[0] + 0.6, cab[1] + 2.4), 0, 0, 3.0, 0, 2.2, [ESCURO] * 4, g, tom=0)         # boca aberta
    q.ponto(cab[0] + 1.6, cab[1] + 2.5, (232, 240, 214), g); q.ponto(cab[0] + 3.0, cab[1] + 4.0, (232, 240, 214), g)   # dentes
    q.caixa((cab[0] + 0.8, cab[1] - 1.4), 0, 0, 3.2, 0, 2.2, [mist(P[0], ESCURO, .55)] * 4, g, tom=0)   # olheira funda
    q.caixa((cab[0] + 1.8, cab[1] - 1.0), 0, 0, 2.0, 0, 1.2, OLHO, g, tom=1, emis=True)      # olho aceso
    K = Z['cabelo']
    q.elipse((cab[0] - 1.2, cab[1] - 1.8), 3.9, 3.2, K, g, corte=(q.Y <= cab[1] - 1.2) | (q.X <= cab[0] - 2.2))
    q.capsula((cab[0] - 3.6, cab[1] - 0.5), (cab[0] - 5.0, cab[1] + 2.6 + bal * .5), 1.0, .5, K, g, fino=True)      # mecha atrás
    q.capsula((cab[0] + 1.0, cab[1] - 4.2), (cab[0] + 3.4, cab[1] - 2.2), .8, .5, K, g, fino=True)                  # mecha na testa
    zbraco(q, om_p, mao_p, Z, 'p', 'cima' if pose == 'bate' and bate < 0.5 else 'baixo')
    q.espelha()
    return q.acabar(**ak) if acabar else q
