# -*- coding: utf-8 -*-
# Soldados no estilo novo (proporção real, colete, capacete, equipamento). Tudo olhando para a direita.
import math
from boneco import *

W, H, CHAO, CX = 80, 64, 59, 34
COXA, CANELA, BRACO, ANTE, TRONCO = 9.6, 9.4, 6.6, 6.4, 12.5

PELE = rampa('#8a4a3a', '#c97a55', '#eda877', '#ffd9ae')
PELE2 = rampa('#5b3327', '#8f5a3d', '#b9805a', '#e0b08a')
BOTA = rampa('#17121f', '#2a2233', '#463a52', '#6d5f7c')
LUVA = rampa('#1b1622', '#30283a', '#4c4159', '#746686')
METAL = rampa('#1b1c28', '#343850', '#5c6486', '#a4aed4')
LENTE = rampa('#0e2a36', '#1b5a6b', '#58e6e0', '#d8fffb')
CLASSES = {
    'fuzil':    dict(uni=rampa('#1d4557', '#2f7384', '#55a8ab', '#9be0d6'), colete=rampa('#5a4128', '#94703d', '#c9a460', '#f2dda0'), capa=rampa('#2c4630', '#4a7048', '#78a565', '#b6dc92'), cor=rampa('#a35a0c', '#f0a21c', '#ffd24a', '#fff3a8'), pele=PELE),
    'pesado':   dict(uni=rampa('#2a2740', '#454068', '#6a6398', '#a39fd0'), colete=rampa('#2b2f33', '#474e55', '#6f7a84', '#a9b6c0'), capa=rampa('#2b2f33', '#474e55', '#6f7a84', '#a9b6c0'), cor=rampa('#8f2a16', '#e0522a', '#ff8a3c', '#ffd08a'), pele=PELE2),
    'atirador': dict(uni=rampa('#22303a', '#36505c', '#557a86', '#8db5b8'), colete=rampa('#3a3f2a', '#5c6540', '#8a965f', '#c2cc93'), capa=rampa('#3a3f2a', '#5c6540', '#8a965f', '#c2cc93'), cor=rampa('#0f6a78', '#22b8c4', '#6ff0ea', '#dcfffb'), pele=PELE),
}

def perna(q, quad, pe, ang_pe, C, lado, joelheira=True):
    """quadril -> tornozelo com joelho para frente; bota do tornozelo até a ponta; lado 'p' (perto) ou 'l' (longe)"""
    U = C['uni'] if lado == 'p' else longe(C['uni']); B = BOTA if lado == 'p' else longe(BOTA, .3); g = 'perna' + lado
    torn = (pe[0], pe[1] - 2.2)
    joelho, torn = dobra(quad, torn, COXA, CANELA, 'frente')
    q.capsula(quad, joelho, 2.7, 2.15, U, g)
    q.capsula(joelho, torn, 2.1, 1.55, U, g)
    if joelheira: q.elipse((joelho[0] + .5, joelho[1] + .2), 1.9, 2.1, C['colete'] if lado == 'p' else longe(C['colete']), g)
    # cano da bota (sobe na canela) e pé
    k = 0.42; cano = (torn[0] + (joelho[0] - torn[0]) * k, torn[1] + (joelho[1] - torn[1]) * k)
    q.capsula(cano, torn, 1.95, 1.8, B, g)
    ponta = soma(torn, gira((3.6, 0.9), ang_pe)); calc = soma(torn, gira((-1.0, 1.0), ang_pe))
    q.capsula(calc, ponta, 1.75, 1.35, B, g)
    return joelho, torn

def braco(q, ombro, mao, C, lado, para='baixo', manga=0.55):
    U = C['uni'] if lado == 'p' else longe(C['uni']); g = 'braco' + lado
    cot, mao = dobra(ombro, mao, BRACO, ANTE, para)
    Pl = C['pele'] if lado == 'p' else longe(C['pele'])
    q.capsula(ombro, cot, 2.25, 1.9, U, g)
    q.capsula(cot, mao, 1.75, 1.4, Pl, g)                                                       # manga dobrada: antebraço de fora
    q.elipse((cot[0], cot[1]), 1.7, 1.7, C['colete'] if lado == 'p' else longe(C['colete']), g)        # cotoveleira
    q.elipse(mao, 1.6, 1.6, LUVA if lado == 'p' else longe(LUVA, .3), g)
    return cot, mao

def fuzil(q, o, ang, C, clarao=0):
    """origem = punho (mão do gatilho); u cresce para a boca do cano"""
    g = 'arma'; A = METAL; MAD = rampa('#3a2c22', '#5e4a36', '#8a7050', '#bfa57a')
    q.caixa(o, ang, -8.5, -2.5, -1.6, 1.4, A, g, inclina=-0.12)            # coronha
    q.caixa(o, ang, -9.2, -8.2, -1.2, 2.4, A, g, tom=0)                     # soleira
    q.caixa(o, ang, -2.5, 6.5, -1.7, 1.3, A, g)                             # caixa da culatra
    q.caixa(o, ang, 6.5, 12.0, -1.4, 1.1, MAD, g)                           # guarda-mão
    pb = soma(o, gira((12.0, -0.3), ang)); pc = soma(o, gira((16.5, -0.3), ang))
    q.capsula(pb, pc, 0.62, 0.62, A, g, fino=True)                          # cano
    q.caixa(o, ang, 16.0, 18.0, -1.2, 0.6, A, g, tom=2)                     # quebra-chama
    q.caixa(o, ang, 2.6, 4.8, 1.3, 5.6, A, g, tom=1, inclina=0.0)           # carregador
    q.caixa(o, ang, 2.6, 3.4, 1.3, 5.6, A, g, tom=2)
    q.caixa(o, ang, -1.2, 0.6, 1.3, 3.8, A, g, tom=0)                       # punho
    q.caixa(o, ang, 0.5, 5.0, -3.6, -1.7, A, g)                             # mira
    q.caixa(o, ang, 4.2, 5.0, -3.2, -2.2, LENTE, g, tom=2, emis=True)       # lente acesa
    return soma(o, gira((18.6, -0.3), ang))   # boca do cano

def metralhadora(q, o, ang, C):
    g = 'arma'; A = METAL; CX_ = C['capa']
    q.caixa(o, ang, -8.0, -2.5, -1.4, 1.8, A, g, inclina=-0.1)             # coronha
    q.caixa(o, ang, -2.5, 8.0, -2.0, 1.6, A, g)                            # corpo grande
    q.caixa(o, ang, 8.0, 13.0, -1.2, 1.0, A, g, tom=0)                     # camisa do cano (furada)
    for u in (8.8, 10.4, 12.0): q.caixa(o, ang, u, u + .8, -0.6, 0.4, A, g, tom=2)
    pb = soma(o, gira((13.0, -0.2), ang)); pc = soma(o, gira((19.5, -0.2), ang))
    q.capsula(pb, pc, 0.75, 0.75, A, g, fino=True)
    q.caixa(o, ang, 19.0, 21.0, -1.3, 0.9, A, g, tom=2)
    q.caixa(o, ang, 1.5, 7.0, 1.6, 6.4, CX_, g)                            # caixa de munição
    q.caixa(o, ang, 1.5, 7.0, 1.6, 2.6, CX_, g, tom=2)
    q.caixa(o, ang, 3.4, 5.0, 3.4, 4.8, C['cor'], g, tom=1)                # etiqueta
    q.caixa(o, ang, -1.2, 0.6, 1.6, 4.0, A, g, tom=0)                      # punho
    q.caixa(o, ang, 1.0, 6.0, -3.4, -2.0, A, g, tom=1)                     # alça de transporte
    q.caixa(o, ang, 2.0, 5.0, -2.6, -2.0, [ESCURO] * 4, g, tom=0)
    b0 = soma(o, gira((14.0, 0.6), ang)); q.capsula(b0, soma(o, gira((11.0, 3.6), ang)), .5, .5, A, g, fino=True)   # bipé dobrado
    return soma(o, gira((21.6, -0.2), ang))

def precisao(q, o, ang, C):
    g = 'arma'; A = METAL; MAD = C['capa']
    q.caixa(o, ang, -9.0, -2.5, -1.2, 1.8, MAD, g, inclina=-0.14)          # coronha
    q.caixa(o, ang, -9.6, -8.8, -0.6, 3.0, A, g, tom=0)
    q.caixa(o, ang, -2.5, 6.0, -1.5, 1.2, MAD, g)
    q.caixa(o, ang, 6.0, 12.0, -1.1, 0.8, MAD, g, tom=1)
    pb = soma(o, gira((12.0, -0.3), ang)); pc = soma(o, gira((23.0, -0.3), ang))
    q.capsula(pb, pc, 0.6, 0.6, A, g, fino=True)
    q.caixa(o, ang, 22.0, 26.0, -1.3, 0.7, A, g, tom=1)                    # silenciador
    q.caixa(o, ang, 22.0, 26.0, -1.3, -0.5, A, g, tom=3)
    q.caixa(o, ang, 1.8, 3.6, 1.2, 3.8, A, g, tom=1)                       # carregador curto
    q.caixa(o, ang, -1.2, 0.4, 1.2, 3.6, MAD, g, tom=0)
    q.caixa(o, ang, -1.0, 8.0, -4.2, -2.2, A, g)                           # luneta comprida
    q.caixa(o, ang, 7.2, 8.6, -4.6, -1.8, A, g, tom=1)
    q.caixa(o, ang, 7.8, 8.6, -4.0, -2.4, LENTE, g, tom=2, emis=True)
    q.caixa(o, ang, 1.0, 2.0, -2.2, -1.5, A, g, tom=0); q.caixa(o, ang, 5.0, 6.0, -2.2, -1.5, A, g, tom=0)
    return soma(o, gira((26.6, -0.3), ang))
ARMAS = {'fuzil': fuzil, 'pesado': metralhadora, 'atirador': precisao}

def cabeca(q, c, C, incl=0.0, classe='fuzil'):
    g = 'cabeca'; K = C['capa']; P = C['pele']
    q.elipse(c, 3.7, 4.0, P, g)                                                                # crânio
    q.elipse((c[0] + 0.5, c[1] + 2.3), 3.0, 2.2, P, g)                                         # queixo
    q.caixa((c[0] + 3.2, c[1] + 0.6), 0, 0, 1.2, 0, 1.6, P, g, tom=1)                          # nariz
    q.caixa((c[0] - 3.2, c[1] - 0.5), 0, 0, 2.4, 0, 4.0, P, g, tom=0)                          # lado de trás do rosto (sombra)
    q.caixa((c[0] + 1.4, c[1] + 0.2), 0, 0, 1.0, 0, 1.4, [ESCURO] * 4, g, tom=0)               # olho
    q.caixa((c[0] + 0.6, c[1] - 0.8), 0, 0, 3.4, 0, 1.0, P, g, tom=0)                          # sombra da aba na testa
    q.caixa((c[0] + 1.0, c[1] + 3.0), 0, 0, 2.0, 0, 0.8, P, g, tom=0)                          # boca
    if classe == 'atirador':                                                                    # capuz de pano e um olho de lente acesa
        q.elipse((c[0] - 0.8, c[1] - 0.6), 5.0, 4.9, K, g, brilho=False, corte=(q.Y <= c[1] + 0.4) | (q.X <= c[0] - 1.6))
        q.capsula((c[0] - 3.4, c[1] + 2.0), (c[0] - 4.6, c[1] + 6.0), 2.2, 1.6, K, g)             # capuz caindo na nuca
        q.caixa((c[0] - 1.0, c[1] - 0.6), 0, 0, 4.6, 0, 1.0, K, g, tom=0)                         # sombra do capuz
        q.caixa((c[0] + 0.6, c[1] + 2.0), 0, 0, 3.4, 0, 2.6, C['cor'], g, tom=0)                  # pano no rosto
        q.caixa((c[0] + 0.6, c[1] + 2.0), 0, 0, 3.4, 0, 1.0, C['cor'], g, tom=1)
        q.caixa((c[0] + 1.6, c[1] + 0.2), 0, 0, 2.0, 0, 1.2, LENTE, g, tom=2, emis=True)
        return
    if classe == 'pesado':                                                                      # capacete fechado com viseira escura
        q.elipse((c[0] - 0.2, c[1] - 0.4), 5.0, 5.0, K, g, brilho=True)
        q.caixa((c[0] - 5.0, c[1] + 3.0), 0, 0, 9.4, 0, 1.6, K, g, tom=0)                         # gola
        q.caixa((c[0] + 0.2, c[1] - 1.6), 0, 0, 4.8, 0, 3.4, METAL, g, tom=0)                     # viseira
        q.caixa((c[0] + 0.2, c[1] - 1.6), 0, 0, 4.8, 0, 1.0, LENTE, g, tom=1)
        q.caixa((c[0] + 2.4, c[1] - 0.6), 0, 0, 1.6, 0, 1.0, C['cor'], g, tom=2, emis=True)       # brilho na viseira
        q.caixa((c[0] + 1.6, c[1] + 2.2), 0, 0, 3.6, 0, 2.0, METAL, g, tom=1)                     # filtro
        q.caixa((c[0] - 5.0, c[1] - 2.8), 0, 0, 3.0, 0, 1.0, C['cor'], g, tom=1)
        return
    # capacete: calota grande + aba curta; fone; óculos erguidos; faixa da cor da classe
    topo = (c[0] - 0.4, c[1] - 1.2)
    q.elipse(topo, 4.9, 4.2, K, g, brilho=True, corte=(q.Y <= c[1] - 0.6))
    q.caixa((c[0], c[1] - 1.6), 0, -5.2, 5.2, 0, 1.0, K, g, tom=0)                             # borda do capacete
    q.caixa((c[0], c[1] - 1.6), 0, 3.6, 5.9, 0, 1.0, K, g, tom=1)                              # abinha
    q.caixa((c[0] - 4.6, c[1] - 3.4), 0, 0, 9.0, 0, 1.0, C['cor'], g, tom=1)                   # faixa colorida
    q.caixa((c[0] - 4.6, c[1] - 3.4), 0, 0, 2.0, 0, 1.0, C['cor'], g, tom=2)
    q.elipse((c[0] - 1.9, c[1] + 0.6), 1.9, 2.1, METAL, g)                                     # fone
    q.ponto(c[0] - 1.9, c[1] + 0.6, C['cor'][2], g, emis=True)
    q.caixa((c[0] + 3.4, c[1] - 3.4), 0, 0, 1.6, 0, 1.0, LENTE, g, tom=3, emis=True)              # lanterna do capacete

def soldado(pose='mira', f=0.0, classe='fuzil', acabar=True, **ak):
    C = CLASSES[classe]; q = Quadro(W, H); t = f * 2 * math.pi
    # ----- valores da pose -----
    if pose in ('mira', 'tiro'):
        resp = math.sin(t) * 0.5 if pose == 'mira' else 0
        coice = [0, 2.2, 1.2, 0.4][int(f * 4) % 4] if pose == 'tiro' else 0
        quad = (CX - coice * .35, CHAO - 18.6 + resp * .4)
        inc = rad(13 - coice * 2.4)
        pes = {'l': ((CX + 8.5, CHAO), 0.0), 'p': ((CX - 7.5, CHAO), rad(6))}
        ang_arma = rad(-1.5 - coice * 1.6); avanco = (6.3 - coice, 1.2 + resp * .5)
        cab_incl = (1.9, 0.5)
    elif pose == 'corre':
        def passo(fi):
            fi = fi % 1.0; larg = 8.5
            if fi < 0.5:
                s = fi / 0.5; x = larg * (1 - 2 * s); sobe = max(0, s - .7) / .3
                return (CX + x, CHAO - sobe * 1.6), rad(sobe * 32)
            s = (fi - 0.5) / 0.5; e = s * s * (3 - 2 * s)
            x = larg * (-1 + 2 * e); alt = math.sin(math.pi * min(1, s * 1.15)) * 6.5 + (1 - s) * 1.6
            return (CX + x, CHAO - alt), rad(58 * (1 - s) ** 1.2 - 16 * math.sin(math.pi * s))
        pes = {'p': passo(f), 'l': passo(f + .5)}
        quad = (CX + 0.5, CHAO - 19.3 + 1.3 * math.cos(2 * t))
        inc = rad(15 + 2 * math.sin(2 * t))
        ang_arma = rad(-27 + 3 * math.sin(2 * t + 1)); avanco = (2.6, 6.2 + 0.8 * math.cos(2 * t + .6))
        cab_incl = (1.6, 0.2); coice = 0
    eixo = (math.sin(inc), -math.cos(inc))                    # para cima ao longo da coluna
    frente = (math.cos(inc), math.sin(inc))
    def T(u, v=0.0): return (quad[0] + eixo[0] * u + frente[0] * v, quad[1] + eixo[1] * u + frente[1] * v)
    ombro = T(TRONCO); om_p = T(TRONCO - 0.6, -0.9); om_l = T(TRONCO - 0.4, 1.6)
    cab = soma(T(TRONCO + 5.2), cab_incl)
    arma_o = soma(om_p, gira(avanco, 0)) if pose != 'corre' else soma(om_p, avanco)
    mao_p = soma(arma_o, gira((-0.3, 2.0), ang_arma)); mao_l = soma(arma_o, gira((8.6, 1.6), ang_arma))
    # ----- desenho, do fundo para a frente -----
    braco(q, om_l, mao_l, C, 'l')
    perna(q, T(0.3, 0.9), pes['l'][0], pes['l'][1], C, 'l')
    # mochila / rádio nas costas
    M = C['capa']
    q.caixa(T(6.2, -4.6), inc, -2.6, 2.4, -4.8, 4.4, M, 'mochila', luz=None, tom=1)
    q.caixa(T(6.2, -4.6), inc, -2.6, -1.4, -4.8, 4.4, M, 'mochila', tom=2)
    q.caixa(T(6.2, -4.6), inc, 1.2, 2.4, -4.8, 4.4, M, 'mochila', tom=0)
    q.caixa(T(6.2, -4.6), inc, -2.6, 2.4, -1.0, 0.0, M, 'mochila', tom=0)                   # fivela
    # tronco: quadril e barriga (farda), colete por cima, cinto e bolsos
    q.capsula(T(0.2), T(7.5), 3.5, 3.9, C['uni'], 'tronco')
    gordo = 0.9 if classe == 'pesado' else 0.0
    q.capsula(T(4.6), T(10.8), 4.7 + gordo, 4.6 + gordo, C['colete'], 'tronco')
    q.capsula(T(11.6, -0.2), T(11.9, 0.4), 3.4, 3.0, C['colete'], 'tronco')                  # ombros do colete
    q.caixa(T(3.4, 0), inc, -4.0, 4.6, -1.0, 0.6, [C['colete'][0]] * 4, 'tronco', tom=0)    # barra do colete
    q.caixa(T(1.2, 0), inc, -3.8, 4.2, -0.6, 0.6, BOTA, 'tronco', tom=1)                    # cinto
    for u0 in (0.6, 3.4):                                                                    # bolsos de carregador
        q.caixa(T(5.2, u0), inc, 0, 2.3, -2.6, 0.4, C['colete'], 'tronco', tom=2)
        q.caixa(T(5.2, u0), inc, 0, 2.3, -0.5, 0.4, C['colete'], 'tronco', tom=0)
    q.caixa(T(0.2, -2.6), inc, 0, 3.0, -1.0, 2.4, C['colete'], 'tronco', tom=1)             # bolsa na coxa
    # pescoço e lenço da cor da classe (com a ponta voando para trás)
    q.capsula(T(TRONCO + .2, .4), T(TRONCO + 2.4, 1.0), 1.9, 1.8, C['pele'], 'cabeca', fino=False)
    q.capsula(T(TRONCO + .3, -.6), T(TRONCO + .9, 2.0), 2.0, 1.9, C['cor'], 'lenco')
    perna(q, T(0.2, -0.3), pes['p'][0], pes['p'][1], C, 'p')
    cabeca(q, cab, C, classe=classe)
    # ponta da faixa voando atrás do capacete (balança com o movimento)
    corre = pose == 'corre'; bal = math.sin(2 * t + 1.2) if corre else math.sin(t)
    l0 = (cab[0] - 5.0, cab[1] - 2.4); l1 = (l0[0] - 3.8, l0[1] + (0.2 + bal * 1.0 if corre else 1.8 + bal * .5) - coice * .4)
    l2 = (l1[0] - 3.6, l1[1] + (0.9 - bal * 1.6 if corre else 2.6 + bal * .8))
    q.capsula(l0, l1, .75, .7, C['cor'], 'faixa', fino=True); q.capsula(l1, l2, .7, .5, longe(C['cor'], .15), 'faixa', fino=True)
    boca = ARMAS[classe](q, arma_o, ang_arma, C)
    braco(q, om_p, mao_p, C, 'p')
    q.elipse(om_p, 2.6, 2.5, C['colete'], 'bracop')                                          # ombreira
    q.elipse(mao_l, 1.5, 1.4, LUVA, 'maol')                                                  # mão de apoio por cima do guarda-mão
    q.boca = boca; q.ang_arma = ang_arma
    return q.acabar(**ak) if acabar else q

if __name__ == '__main__':
    import sys
    fr = [('mira', 0), ('mira', .5), ('tiro', .25), ('corre', 0), ('corre', .125), ('corre', .25), ('corre', .375), ('corre', .5), ('corre', .625), ('corre', .75), ('corre', .875)]
    k = 6; folha = Image.new('RGBA', (len(fr) * 58 * k // 1, 64 * k), (26, 30, 44, 255))
    for i, (p, f) in enumerate(fr):
        im = soldado(p, f).crop((10, 0, 68, 64)).resize((58 * k, 64 * k), Image.NEAREST)
        folha.alpha_composite(im, (i * 58 * k, 0))
    folha.save(sys.argv[1] if len(sys.argv) > 1 else 'amostra.png')
