# -*- coding: utf-8 -*-
# =========================
# ZUMBIS (estilo definitivo): os 35 de js/jogo/dados/zumbis.js, montados por esqueleto como o soldado (boneco.py),
# com contorno cinza-escuro e sem luz de borda. Cabeça redonda e grande (mais desenho animado que o soldado),
# olhos acesos, bocarra com dentes tortos, baba de gosma verde, roupa rasgada. Nada de sangue nem osso à mostra.
# São desenhados olhando para a direita e espelhados no fim (no jogo andam para a esquerda); a luz vem do mesmo lado que a dos soldados.
# Três corpos: humano (quase todos; muda de proporção por tipo), cão (4 patas) e rastejante (se arrasta pelos braços).
# Quadros: a0..a5 andando (a0..a3 nos gigantes e chefes), b0, b1 batendo e c0..c4 caindo (leva o tiro, dobra o joelho, cai de costas,
# bate no chão, fica caído com os olhos apagados). Âncora = o chão no meio dos pés.
# Folha de conferência da queda: CAI=1 python3 zumbi.py saida.png id [id...]
# Uso: python3 zumbi.py saida.png id [id...]  -> folha de conferência
# =========================
import math, re, os, hashlib
import boneco
from boneco import *
from relevo import Relevo, Rampa, mat, longe_m as longe

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
CONTORNO = (36, 36, 44)
W0, H0, CX, CHAO = 136, 120, 58, 112
COXA, CANELA, BRACO, ANTE, TRONCO = 16.5, 16.0, 12.5, 12.0, 21.0
GOSMA = mat(rampa('#1f6a2a', '#3fae3c', '#8fe85a', '#dcffa8'), 'liso'); OLHO = rampa('#b07a10', '#ffd23a', '#fff29a', '#ffffff')
OSSO = (236, 232, 208); UNHA = [(120, 112, 96), (196, 188, 158), (236, 230, 204), (255, 252, 236)]; BOCA = (58, 15, 36); LINGUA = (158, 66, 96)
ACO = mat(rampa('#2a2e44', '#565e7c', '#8e98b4', '#d0d8ea'), 'metal'); LATAO = mat(rampa('#5a3a14', '#a8742a', '#dcae4c', '#ffe9a0'), 'metal')
MADEIRA = mat(rampa('#3a2416', '#6a4428', '#99683e', '#c89a66'), 'madeira'); COURO = mat(rampa('#1c1a22', '#33303c', '#514c5c', '#7b7488'), 'liso')
FAIXA = mat([(96, 84, 92), (168, 152, 140), (206, 192, 172), (236, 226, 206)], 'pano')
SOLA = [(22, 18, 26), (62, 52, 50), (96, 82, 74), (130, 114, 100)]
PALHA = mat(rampa('#7a5a1c', '#c09636', '#e6c460', '#fff0a8'), 'madeira')

def tons(h, f=0.0, m='pano'):
    """4 tons (sombra, base, luz, brilho) a partir de uma cor só; f puxa a cor para o verde doente da pele"""
    c = hexa(h) if isinstance(h, str) else h
    if f: c = mist(c, (116, 160, 108), f)
    return mat([mist(c, (24, 20, 44), .56), mist(c, (24, 20, 44), .16), mist(c, (255, 250, 226), .16), mist(c, (255, 250, 226), .46)], m)
def lerp(a, b, s): return (a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s)
def semente(s): return int(hashlib.md5(s.encode()).hexdigest()[:6], 16)

def ler_zumbis():
    t = open(os.path.join(RAIZ, "js", "jogo", "dados", "zumbis.js"), encoding="utf8").read(); L = []
    for m in re.finditer(r"\{ id: \"([a-z_]+)\",([^\n]*)\}", t):
        d = {"id": m.group(1)}
        for k, v in re.findall(r"(\w+): (\"[^\"]*\"|[\d.]+)", m.group(2)): d[k] = (v.strip('"') if v.startswith('"') else float(v))
        for c in ('pele', 'roupa', 'calca'):
            if c in d and len(d[c]) == 4: d[c] = '#' + ''.join(ch * 2 for ch in d[c][1:])
        L.append(d)
    return L

CHEFES = {
    'b_acougueiro': dict(inc=14, passo=6.5, gt=1.6, gb=1.6, gp=1.4, om=1.15, cab=.8, pern=.85, tr=1.1, bracos='solto'),
    'b_rainha': dict(inc=12, passo=4.0, gt=1.25, gb=1.0, gp=1.2, cab=.86, pern=.9, tr=1.15),
    'b_tanque': dict(inc=18, passo=6.5, gt=1.75, gb=2.0, gp=1.55, om=1.3, cab=.7, pern=.85, tr=1.12, bracos='solto'),
    'b_necro': dict(inc=16, passo=4.5, gb=.9, cab=.82, tr=1.2),
    'b_colosso': dict(inc=24, passo=7.0, gt=1.75, gb=2.2, gp=1.5, om=1.35, cab=.66, pern=.82, tr=1.12, bracos='solto'),
}
def preparar(d):
    """junta os números do jogo com as medidas do desenho"""
    Z = dict(d); c = Z['comp']; Z['esc'] = Z['tam'] ** 0.72
    Z['P'] = tons(Z['pele'], .18 if c not in ('cao',) else 0, 'pelo' if c == 'cao' else 'pedra' if Z['id'] == 'z_pedra' else 'pele'); Z['R'] = tons(Z['roupa']); Z['C'] = tons(Z.get('calca', Z['roupa']))
    B = dict(inc=20, passo=7.0, alt=3.0, gt=1.12, gb=1.06, gp=1.0, om=1.0, cab=1.0, pern=1.0, tr=1.0, bracos='frente', n=6)
    if c == 'corredor': B.update(inc=33, passo=13.0, alt=9.0, gt=.9, gb=.9, gp=.92, pern=1.06, bracos='corre')
    elif c == 'bruto': B.update(inc=17, passo=6.5, gt=1.5, gb=1.75, gp=1.35, om=1.25, cab=.9, pern=.88, tr=1.08, bracos='solto')
    elif c == 'gigante': B.update(inc=22, gt=1.6, gb=2.0, gp=1.45, om=1.3, cab=.74, pern=.85, tr=1.12, bracos='solto', n=4)
    elif c == 'chefe': B.update(n=4, **CHEFES[Z['id']])
    elif c == 'explosivo' and Z.get('extra') == 'barriga': B.update(inc=12, gt=1.2, gp=1.1, passo=5.0)
    elif c == 'blindado': B.update(inc=14, gt=1.18, gb=1.2, gp=1.15, passo=6.0)
    elif c == 'escudo': B.update(inc=14)
    elif c == 'cuspidor': B.update(inc=24)
    B['L1'] = COXA * B['pern']; B['L2'] = CANELA * B['pern']; B['TR'] = TRONCO * B['tr']; Z['B'] = B
    Z['s'] = semente(Z['id'])
    return Z

# ---------- cabeça ----------
def zcabeca(q, c, Z, incl=0.0, boca=1, k=1.0, kb=1.0):
    """c = centro do crânio; boca 0 fechada (dentes à mostra), 1 aberta, 2 escancarada; kb aumenta a bocarra (gritador)"""
    P = Z['P']; g = 'cabeca'
    def L(x, y): return soma(c, gira((x * k, y * k), incl))
    u, v = q.local(c, incl); u = u / k; v = v / k
    ab = [0.0, 1.5, 3.2][boca] * kb
    q.elipse(L(2.4, 5.0 + ab * .7), 5.8 * k, 4.5 * k, P, g)                                  # queixo: cai quando a boca abre
    q.elipse(c, 8.5 * k, 8.1 * k, P, g, brilho=True)                                          # crânio redondo
    R = q.do(g); fundo = mist(P[0], ESCURO, .55)
    q.pinta(R & (u < -5.2) & (v > -4), P[0])
    for (x, y, rx, ry) in ((-3.6, -4.6, 2.3, 1.5), (-1.2, 3.4, 1.6, 1.1), (4.6, -6.2, 1.4, .8)): q.pinta(R & q.melipse(L(x, y), rx * k, ry * k), mist(P[0], P[1], .45))   # manchas podres
    q.pinta(R & q.melipse(L(-5.4, 0.9), 1.6 * k, 2.3 * k), P[0]); q.pinta(R & q.melipse(L(-5.5, 0.9), .7 * k, 1.2 * k), P[1])   # orelha
    q.pinta(R & q.melipse(L(2.5, -1.4), 3.5 * k, 3.1 * k), fundo); q.pinta(R & q.melipse(L(7.1, -1.7), 1.7 * k, 2.3 * k), fundo)  # olheiras fundas
    for (x, y, rx, ry) in ((2.7, -1.3, 2.4, 2.1), (7.1, -1.6, 1.0, 1.5)):                    # olhos acesos (o de lá aparece na beirada)
        m = q.melipse(L(x, y), rx * k, ry * k) & R; q.cor[m] = OLHO[1]; q.emis[m] = True
        q.pinta(m & q.melipse(L(x - .5, y - .5), rx * k * .55, ry * k * .5), OLHO[2])
    q.pinta(R & q.melipse(L(3.5, -1.0), .85 * k, .85 * k), (20, 16, 30)); q.pinta(R & q.melipse(L(7.3, -1.3), .6 * k, .7 * k), (20, 16, 30))
    q.pinta(R & q.mlinha(L(-0.6, -5.4), L(5.6, -3.7), .6 * k), P[0])                          # sobrancelha zangada
    q.pinta(R & q.melipse(L(7.0, 1.4), .7 * k, .9 * k), fundo)                                # narina
    mb = q.mpoli([L(0.4 - kb * .4, 3.0), L(7.7, 2.4), L(7.3, 5.3 + ab), L(1.4 - kb * .4, 5.9 + ab)]) & R
    q.pinta(mb, BOCA)
    if boca == 2: q.pinta(mb & q.melipse(L(4.2, 5.2 + ab * .7), 2.0 * k, 1.1 * k), LINGUA)
    for i, d in enumerate((0.9, 2.5, 4.1, 5.7)): q.pinta(mb & q.mcaixa(L(d, 2.8 - d * .09), incl, 0, 1.15 * k, 0, (1.0 if i == 1 else 1.8) * k), OSSO)   # dentes de cima (um quebrado)
    for d in (1.9, 4.9): q.pinta(mb & q.mcaixa(L(d, 4.5 + ab), incl, 0, 1.15 * k, 0, 1.5 * k), OSSO)                                               # dentes de baixo
    q.mancha(q.mlinha(L(5.9, 5.9 + ab), L(5.9, 8.4 + ab + (boca > 0) * 1.6), .55 * k), GOSMA, 2, 'baba')                                          # baba verde
    q.pinta(R & q.mlinha(L(-3.8, 2.8), L(-0.8, 3.6), .5), P[0])                                                                                    # cicatriz costurada
    for d in (-3.0, -1.6): q.pinta(R & q.mlinha(L(d, 2.2), L(d - .2, 4.2), .5), P[0])
    return L, u, v

def cabelo(q, L, u, v, Z, k, t=0.0):
    e = Z['s'] % 3; K = tons('#3a3044' if Z['s'] % 2 else '#5a4a34'); R = q.do('cabeca')
    if Z.get('extra') == 'cabelo':                                                           # banshee: cabelo comprido e claro voando para trás
        K = tons('#d8d8e8')
        for i, (y0, comp, r) in enumerate(((-6.5, 20, 2.6), (-3.0, 24, 2.4), (0.5, 21, 2.0), (-8.0, 14, 2.0))):
            a = L(-5.0, y0); b = L(-5.0 - comp * .55, y0 + comp * .5 + math.sin(t + i) * 2.5); m = (a[0] - comp * .12, (a[1] + b[1]) / 2 - 2)
            q.capsula(a, m, r * k, r * k * .8, K, 'cabelo'); q.capsula(m, b, r * k * .8, .7 * k, K, 'cabelo')
        q.elipse(L(-2.0, -4.4), 8.0 * k, 5.6 * k, K, 'cabelo', corte=(v <= -3.4) | (u <= -5.0))
        return
    if e == 0:                                                                               # quase careca: uns fios
        for (x0, x1) in ((-3.0, -4.6), (0.0, -0.6), (2.6, 3.6)): q.mancha(q.mlinha(L(x0, -7.6), L(x1, -10.4), .5), K, 1, 'cabelo')
    elif e == 1:                                                                             # tufo desgrenhado
        q.elipse(L(-2.2, -4.6), 7.6 * k, 5.2 * k, K, 'cabelo', corte=(v <= -4.4) | ((u <= -5.6) & (v <= 1.0)))
        for (x0, y0, x1, y1) in ((-6.0, -7.0, -9.0, -9.6), (-1.0, -9.0, -1.6, -12.0), (3.0, -8.0, 5.2, -10.2)): q.mancha(q.mlinha(L(x0, y0), L(x1, y1), .7 * k), K, 1, 'cabelo')
    else:                                                                                    # franja caída na testa
        q.elipse(L(-1.6, -4.8), 7.9 * k, 5.0 * k, K, 'cabelo', corte=(v <= -4.6) | ((u <= -5.2) & (v <= 2.4)))
        q.mancha(q.mpoli([L(-1.0, -6.0), L(5.6, -6.6), L(4.6, -3.6), L(2.6, -5.0), L(0.8, -3.2)]), K, 1, 'cabelo')

# ---------- pernas e braços ----------
def zperna(q, quad, pe, ang_pe, Z, lado, sapato=None, rasgo=None):
    B = Z['B']; k = B['gp']; U = Z['C'] if lado == 'p' else longe(Z['C']); P = Z['P'] if lado == 'p' else longe(Z['P']); g = 'perna' + lado
    torn = (pe[0], pe[1] - 3.0 * k)
    joelho, torn = dobra(quad, torn, B['L1'], B['L2'], 'frente')
    ac = math.atan2(joelho[1] - quad[1], joelho[0] - quad[0])
    q.capsula(quad, joelho, 4.7 * k, 3.8 * k, U, g)
    rasgo = (.55 if lado == 'p' else .85) if rasgo is None else rasgo                        # onde a calça acaba, rasgada
    m = lerp(joelho, torn, rasgo)
    q.capsula(joelho, m, 3.6 * k, 3.0 * k, U, g)
    if rasgo < 1:
        q.capsula(m, torn, 2.5 * k, 2.1 * k, P, g)
        if rasgo > .1:
            for i in (-1, 0, 1): q.mancha(q.melipse((m[0] + i * 1.9 * k, m[1] + (1.2 + (i % 2) * 1.4) * k), 1.1 * k, 1.5 * k), U, 0, g)   # barra em tiras (bermuda não tem)
    q.escurece(q.do(g) & q.mlinha(soma(joelho, gira((-3.0 * k, 0.6), ac)), soma(joelho, gira((-0.8, -3.0 * k), ac)), .5), .3)
    q.escurece(q.do(g) & q.mlinha(soma(quad, gira((5.0, -1.8 * k), ac)), soma(quad, gira((8.0, 2.4 * k), ac)), .5), .22)
    if lado == 'p': q.mancha(q.melipse(soma(joelho, (1.2 * k, 0.4)), 1.9 * k, 2.3 * k), P, 1, g); q.pinta(q.do(g) & q.melipse(soma(joelho, (1.2 * k, 0.4)), 1.0 * k, 1.2 * k), P[2])   # joelho furado
    calc = soma(torn, gira((-2.0 * k, 1.3 * k), ang_pe)); ponta = soma(torn, gira((6.6 * k, 1.9 * k), ang_pe))
    if sapato is None: sapato = lado == 'l'                                                  # um pé calçado, o outro descalço
    if sapato:
        q.capsula(calc, ponta, 2.8 * k, 2.3 * k, COURO if lado == 'p' else longe(COURO, .3), g)
        q.capsula(soma(torn, (0, .4 * k)), lerp(torn, joelho, .30), 2.75 * k, 2.95 * k, COURO if lado == 'p' else longe(COURO, .3), g)   # cano da bota
        q.caixa(torn, ang_pe, -4.8 * k, 9.0 * k, 3.0 * k, 4.2 * k, SOLA, g, tom=1 if lado == 'p' else 0)
        if lado == 'p':
            for d in (1.6, 3.4, 5.0): q.pinta(q.do(g) & q.mlinha(soma(torn, gira((d * k, -1.0 * k + (d - 1.6) * .34 * k), ang_pe)), soma(torn, gira(((d + 1.1) * k, .5 * k + (d - 1.6) * .3 * k), ang_pe)), .42), (176, 166, 150))
            q.pinta(q.do(g) & q.melipse(soma(torn, gira((7.2 * k, 1.0 * k), ang_pe)), 1.3 * k, .7 * k), COURO[3])
    else:
        q.capsula(calc, ponta, 2.4 * k, 1.9 * k, P, g)
        q.elipse(soma(torn, gira((-1.9 * k, 1.5 * k), ang_pe)), 2.5 * k, 2.2 * k, P, g)                                    # calcanhar
        for d, r in ((4.9, 1.25), (6.9, 1.35), (8.8, 1.5)):                                  # dedos separados, com unha
            q.elipse(soma(torn, gira((d * k, 2.5 * k), ang_pe)), r * k, 1.35 * k, P, g + 'd'); q.pinta(q.do(g + 'd') & q.melipse(soma(torn, gira(((d + .7) * k, 2.3 * k), ang_pe)), .6 * k, .5 * k), UNHA[1])
        q.pinta(q.do(g) & q.mlinha(soma(torn, gira((1.0 * k, -1.2 * k), ang_pe)), soma(torn, gira((4.6 * k, .6 * k), ang_pe)), .45), P[0])   # tendão
    return joelho, torn

def zbraco(q, ombro, mao, Z, lado, para='baixo', manga=.4, garra=True, cor=None):
    B = Z['B']; k = B['gb']; U = cor or Z['R']; U = U if lado == 'p' else longe(U); P = Z['P'] if lado == 'p' else longe(Z['P']); g = 'braco' + lado
    cot, mao = dobra(ombro, mao, BRACO, ANTE, para)
    q.capsula(ombro, cot, 3.7 * k, 3.1 * k, U if manga > 0 else P, g)
    m = lerp(cot, mao, max(0, manga))
    if manga > 0:
        q.capsula(cot, m, 3.1 * k, 2.8 * k, U, g)
        for i in (-1, 1): q.mancha(q.melipse((m[0] + i * 1.4 * k, m[1] + i * 1.2 * k), 1.2 * k, 1.2 * k), U, 0, g)   # manga em tiras
    q.capsula(m, mao, 2.6 * k, 2.2 * k, P, g)
    if k >= 1.5:
        a1 = math.atan2(cot[1] - ombro[1], cot[0] - ombro[0]); a2 = math.atan2(mao[1] - cot[1], mao[0] - cot[0]); Q1 = U if manga > 0 else P
        am = lerp(cot, mao, .36); q.capsula(lerp(cot, mao, .12), lerp(cot, mao, .56), 3.15 * k, 2.7 * k, U if manga >= .8 else P, g)               # antebraço de estivador
        q.elipse(lerp(ombro, cot, .06), 4.25 * k, 4.05 * k, Q1, g + 'o', brilho=False)                                                             # deltoide: parte própria (ganha linha de contato)
        if manga <= 0:
            for (u0, v0, u1, v1) in ((2.2, 2.6, 5.4, .9), (5.4, .9, 8.4, 1.4)): q.pinta(q.do(g) & q.mlinha(soma(ombro, gira((u0 * k, v0 * k), a1)), soma(ombro, gira((u1 * k, v1 * k), a1)), .6), P[0])   # bíceps
            for (u0, v0, u1, v1) in ((1.4, -1.4, 4.2, -.2), (4.2, -.2, 6.6, -1.0), (4.2, -.2, 6.0, 1.2)): q.pinta(q.do(g) & q.mlinha(soma(cot, gira((u0 * k, v0 * k), a2)), soma(cot, gira((u1 * k, v1 * k), a2)), .5), mist(P[0], P[1], .3))   # veia
        if lado == 'p':
            for i in range(3): c0 = lerp(cot, mao, .66 + i * .10); q.mancha(q.do(g) & q.mcaixa(c0, a2, -.75 * k, .55 * k, -2.75 * k, 2.75 * k), FAIXA, 1 + (i % 2), g + 'f')   # faixa enrolada no pulso
    d = (mao[0] - cot[0], mao[1] - cot[1]); n = math.hypot(*d) or 1; d = (d[0] / n, d[1] / n)
    q.elipse(soma(mao, (d[0] * 1.2 * k, d[1] * 1.2 * k)), 3.0 * k, 2.8 * k, P, g)
    if garra:
        for a in (-0.62, 0.0, 0.62):                                                         # dedos abertos com garra clara na ponta
            fd = gira(d, a); p0 = soma(mao, (fd[0] * 2.6 * k, fd[1] * 2.6 * k)); p1 = soma(mao, (fd[0] * 6.4 * k, fd[1] * 6.4 * k))
            q.capsula(p0, p1, 1.05 * k, .75 * k, P, g, fino=True); q.capsula(p1, soma(p1, gira((2.7 * k, 0), math.atan2(fd[1], fd[0]) + .22)), .72 * k, .22 * k, UNHA, g, fino=True)
    return cot, mao

# ---------- chapéus ----------
def zchapeu(q, c, L, u, v, Z, k, incl, t):
    h = Z.get('chapeu'); R = q.do('cabeca')
    def calota(K, rx=9.2, ry=6.9, y0=-4.4, corte=-2.8, g='chapeu'): q.elipse(L(-0.6, y0), rx * k, ry * k, K, g, corte=(v <= corte)); return q.do(g)
    def aba(K, u0, u1, v0=-3.7, v1=-2.3, tom=0, g='chapeu'): q.caixa(c, incl, u0 * k, u1 * k, v0 * k, v1 * k, K, g, tom=tom)
    if h == 'palha':
        calota(PALHA, 7.4, 6.6, -5.2, -3.4)
        q.poligono([L(-14.5, -1.6), L(-11.0, -4.1), L(11.0, -4.5), L(15.0, -2.2), L(11.0, -2.3), L(-10.6, -1.9)], PALHA, 'chapeu', tom=1)
        q.pinta(q.do('chapeu') & (v < -3.2) & (v > -4.6), PALHA[2]); aba(tons('#b0432e'), -7.2, 6.4, -6.2, -4.8, 1)
        for x in (-13.0, -8.0, 12.5): q.mancha(q.mlinha(L(x, -1.8), L(x - .6, 0.4), .45), PALHA, 0, 'chapeu')
    elif h in ('capacete', 'lanterna'):
        K = tons('#f2c230' if h == 'capacete' else '#e8b830'); calota(K); aba(K, -10.0, 11.6); q.caixa(c, incl, -1.6 * k, 0.6 * k, -11.4 * k, -4.0 * k, K, 'chapeu', tom=2)
        if h == 'lanterna': q.caixa(c, incl, 6.2 * k, 9.6 * k, -9.6 * k, -6.2 * k, ACO, 'chapeu', tom=1); q.caixa(c, incl, 9.4 * k, 11.0 * k, -9.2 * k, -6.6 * k, [(255, 244, 190)] * 4, 'chapeu', tom=3, emis=True)
    elif h == 'bombeiro':
        K = tons('#d23b3b'); calota(K, 9.2, 7.8, -4.6); q.poligono([L(-15.5, -0.4), L(-9.5, -3.7), L(10.5, -3.9), L(12.6, -2.4), L(-9.0, -2.0)], K, 'chapeu', tom=0)
        q.caixa(c, incl, -7.0 * k, 4.6 * k, -12.8 * k, -11.4 * k, K, 'chapeu', tom=2)
        q.mancha(q.mpoli([L(4.2, -10.6), L(9.2, -8.2), L(8.6, -4.0), L(4.0, -4.4)]), LATAO, 2, 'chapeu')
    elif h == 'quepe':
        K = tons('#26304f'); q.caixa(c, incl, -8.6 * k, 8.4 * k, -9.4 * k, -4.0 * k, K, 'chapeu')
        q.poligono([L(-10.2, -9.4), L(9.8, -10.8), L(9.2, -8.0), L(-9.4, -7.2)], K, 'chapeu', tom=2)
        q.caixa(c, incl, -8.6 * k, 8.4 * k, -5.4 * k, -4.0 * k, COURO, 'chapeu', tom=0)
        q.poligono([L(6.6, -4.5), L(13.2, -3.0), L(12.6, -1.9), L(6.6, -2.8)], COURO, 'chapeu', tom=1)
        q.mancha(q.melipse(L(6.2, -7.0), 1.5 * k, 1.5 * k), LATAO, 3, 'chapeu')
    elif h == 'elmo':
        K = tons('#5f7a3a'); m = calota(K, 9.7, 7.5, -4.2, -2.6); aba(K, -10.5, 9.8); q.pinta(m & q.melipse(L(-3.0, -8.2), 2.2 * k, 1.3 * k), K[0])
        q.mancha(q.mlinha(L(0.6, -2.4), L(2.0, 7.0), .55), COURO, 1, 'tira')
    elif h == 'faixa':
        K = tons('#e0483c'); q.mancha(q.mcaixa(c, incl, -9.0 * k, 9.0 * k, -6.6 * k, -4.2 * k) & q.melipse(c, 9.0 * k, 8.6 * k), K, 1, 'chapeu')
        for dy in (-1.0, 2.0): q.capsula(L(-8.0, -5.4), L(-15.0 - math.sin(t) * 1.5, -6.0 + dy + math.cos(t) * 1.5), 1.2 * k, .7 * k, K, 'chapeu', fino=True)
    elif h == 'bone':
        K = tons('#3f6fbf'); calota(K, 8.9, 6.7, -4.6, -3.4); q.poligono([L(5.4, -4.7), L(13.6, -3.6), L(13.0, -2.4), L(5.4, -3.0)], K, 'chapeu', tom=0)
        q.mancha(q.melipse(L(-0.6, -11.2), 1.1 * k, .8 * k), K, 3, 'chapeu')
    elif h == 'gorro':
        K = tons('#c0392b'); m = calota(K, 8.9, 8.0, -4.4, -3.0); aba(K, -9.2, 8.8, -4.8, -2.8, 2)
        for x in (-5.0, -1.5, 2.0, 5.5): q.pinta(m & q.mlinha(L(x, -4.8), L(x * .7, -11.0), .45), K[0])
        q.elipse(L(-1.0, -13.0), 2.7 * k, 2.7 * k, tons('#f0f0f0'), 'pompom')
    elif h == 'capacete_choque':
        K = tons('#2c3340'); calota(K, 9.9, 8.2, -3.6, -2.2); q.poligono([L(-10.4, -2.4), L(-10.0, 5.0), L(-5.4, 6.4), L(-4.6, -2.4)], K, 'chapeu', tom=0)
        q.tinge(R & (u > -1.0) & (v > -2.4) & (v < 5.6), (170, 220, 255), .30)                                  # viseira transparente
        q.mancha(q.mlinha(L(8.9, -2.4), L(8.3, 5.6), .6), ACO, 2, 'visor'); q.mancha(q.mlinha(L(-1.0, -2.2), L(8.8, -2.4), .6), ACO, 1, 'visor')
    elif h == 'elmo_cavaleiro':                                                                                 # elmo fechado: só os olhos acesos na fresta
        q.elipse(c, 9.7 * k, 9.3 * k, ACO, 'elmo', brilho=True); q.caixa(c, incl, -7.4 * k, 9.0 * k, 1.0 * k, 9.6 * k, ACO, 'elmo')
        E = q.do('elmo'); q.pinta(E & (u < -5.0), ACO[0]); q.pinta(E & q.mcaixa(c, incl, 0.6 * k, 9.4 * k, -2.6 * k, -0.4 * k), (16, 14, 26))
        for x in (3.0, 6.8): m = E & q.melipse(L(x, -1.5), 1.2 * k, .9 * k); q.cor[m] = OLHO[1]; q.emis[m] = True
        for (x, y) in ((4.0, 3.0), (6.4, 3.0), (5.2, 5.2), (7.6, 5.2), (4.0, 7.2)): q.pinta(E & q.melipse(L(x, y), .6 * k, .6 * k), ACO[0])
        q.pinta(E & q.mlinha(L(0.4, -9.2), L(0.4, 9.4), .5), ACO[0]); q.capsula(L(-2.0, -9.4), L(-11.0, -12.0 + math.sin(t) * 1.2), 2.2 * k, 1.0 * k, tons('#b0432e'), 'pluma')
    elif h == 'escafandro':                                                                                     # capacete de mergulho: bola de latão com janela
        q.elipse(c, 10.7 * k, 10.5 * k, LATAO, 'elmo', brilho=True); q.caixa(c, incl, -9.0 * k, 9.4 * k, 8.4 * k, 11.4 * k, LATAO, 'elmo', tom=0)
        q.mancha(q.melipse(L(3.4, -0.4), 5.6 * k, 5.6 * k), LATAO, 0, 'elmo'); q.mancha(q.melipse(L(3.4, -0.4), 4.3 * k, 4.3 * k), [(10, 34, 44), (16, 52, 62), (40, 100, 110), (150, 220, 220)], 1, 'vidro')
        V = q.do('vidro')
        for x in (2.2, 5.4): m = V & q.melipse(L(x, -1.0), 1.2 * k, 1.1 * k); q.cor[m] = OLHO[1]; q.emis[m] = True
        q.pinta(V & q.mlinha(L(0.8, -3.4), L(2.6, -4.2), .5), (150, 220, 220)); q.mancha(q.melipse(L(-6.2, -1.0), 2.1 * k, 2.1 * k), LATAO, 0, 'elmo')
        for a in range(0, 360, 60): q.pinta(q.do('elmo') & q.melipse(L(3.4 + 5.0 * math.cos(rad(a)), -0.4 + 5.0 * math.sin(rad(a))), .6 * k, .6 * k), LATAO[3])
    elif h == 'coroa':
        q.caixa(c, incl, -6.8 * k, 7.2 * k, -9.6 * k, -6.4 * k, LATAO, 'chapeu')
        for x in (-6.8, -2.0, 2.8): q.poligono([L(x, -9.4), L(x + 2.2, -14.2), L(x + 4.4, -9.4)], LATAO, 'chapeu', tom=2)
        for x in (-4.6, 0.2, 5.0): m = q.do('chapeu') & q.melipse(L(x, -8.0), 1.1 * k, 1.1 * k); q.cor[m] = (255, 110, 190); q.emis[m] = True
    elif h == 'capuz':                                                                                          # capuz fundo: o rosto fica na sombra, só os olhos e a boca
        K = Z['R']; q.poe(q.melipse(L(-1.8, -1.2), 10.8 * k, 10.6 * k) & ~q.melipse(L(5.4, 1.6), 6.0 * k, 7.6 * k), np.where(u < -4, 0, np.where(v < -6, 2, 1)).astype(np.int8), K, 'capuz')
        q.capsula(L(-8.0, -7.0), L(-13.5, -2.0), 2.6 * k, .9 * k, K, 'capuz'); q.escurece(R & ~q.emis & (v < 1.0), .42)

# ---------- o que eles carregam ----------
def ferramenta(q, tipo, mao, ang, k=1.0, chao=None):
    """cabo passando pela mão; ang = para onde aponta a ponta de trabalho"""
    def P(u, v=0.0): return soma(mao, gira((u * k, v * k), ang))
    if tipo == 'cutelo':
        q.capsula(P(-3.5), P(4.0), 1.4 * k, 1.4 * k, MADEIRA, 'ferr')
        q.poligono([P(4.0, -1.8), P(16.0, -2.6), P(16.6, 5.4), P(5.0, 6.0)], ACO, 'ferr', tom=1)
        F = q.do('ferr'); q.pinta(F & q.mlinha(P(5.0, 5.4), P(16.4, 4.8), .7 * k), ACO[3]); q.pinta(F & q.melipse(P(14.2, -0.6), .9 * k, .9 * k), ACO[0])
        q.mancha(q.melipse(P(10.5, 2.0), 2.2 * k, 1.4 * k), GOSMA, 1, 'ferr2'); return
    comp = {'machado': 22.0, 'pa': 25.0, 'picareta': 24.0, 'cajado': 34.0}[tipo]; tras = 8.0
    if tipo == 'cajado' and chao is not None: tras = max(6.0, (chao - mao[1]) / max(.2, -math.sin(ang)) / k)   # o pé do cajado encosta no chão
    q.capsula(P(-tras), P(comp), 1.3 * k, 1.2 * k, MADEIRA, 'ferr')
    if tipo == 'machado':
        q.poligono([P(comp - 6.5, -1.0), P(comp - 5.5, -9.0), P(comp + 3.0, -7.4), P(comp + 1.6, -1.0)], ACO, 'lamina', tom=1); q.pinta(q.do('lamina') & q.mlinha(P(comp - 5.5, -9.0), P(comp + 3.0, -7.4), .8 * k), ACO[3])
    elif tipo == 'pa':
        q.poligono([P(comp, -3.8), P(comp + 8.0, -3.2), P(comp + 11.0, 0.0), P(comp + 8.0, 3.2), P(comp, 3.8)], ACO, 'lamina', tom=1); uu, vv = q.local(mao, ang); q.pinta(q.do('lamina') & (vv < -0.4 * k), ACO[2])
    elif tipo == 'picareta':
        q.poligono([P(comp - 2.0, -11.0), P(comp + 1.0, -3.0), P(comp + 1.0, 3.0), P(comp - 2.0, 11.0), P(comp - 4.2, 3.0), P(comp - 4.2, -3.0)], ACO, 'lamina', tom=1); q.pinta(q.do('lamina') & q.mlinha(P(comp + .6, -3.0), P(comp + .6, 3.0), .6 * k), ACO[3])
    elif tipo == 'cajado':
        for a in (-0.5, 0.5): q.capsula(P(comp), soma(P(comp + 3.0), gira((0, 4.2 * k * (1 if a > 0 else -1)), ang)), 1.0 * k, .8 * k, MADEIRA, 'ferr', fino=True)
        q.elipse(P(comp + 4.4), 3.8 * k, 3.8 * k, GOSMA[1:] + [GOSMA[3]], 'orbe', brilho=True, emis=True)

def escudo(q, tipo, cen, incl, k=1.0):
    def P(u, v): return soma(cen, gira((u * k, v * k), incl))
    uu, vv = q.local(cen, incl)
    if tipo == 'porta':                                                                       # porta de madeira arrancada, vista meio de lado
        q.poligono([P(-4.6, -24.0), P(4.6, -25.0), P(5.2, 21.0), P(-4.0, 22.0)], MADEIRA, 'escudo', tom=1); E = q.do('escudo')
        q.pinta(E & (uu > 2.4 * k), MADEIRA[2]); q.pinta(E & (uu < -3.0 * k), MADEIRA[0])
        for y in (-14.0, -2.0, 10.0): q.pinta(E & q.mlinha(P(-4.4, y), P(5.0, y - .6), .5), MADEIRA[0])
        for y in (-19.0, 15.0): q.mancha(q.mcaixa(P(-4.6, y), incl, 0, 3.4 * k, 0, 2.2 * k), ACO, 1, 'ferragem')
        q.mancha(q.melipse(P(2.6, 1.0), 1.5 * k, 1.5 * k), LATAO, 3, 'ferragem')
    else:                                                                                     # escudo de choque com janelinha
        K = tons('#2c3e50'); q.poligono([P(-3.6, -20.0), P(3.6, -21.0), P(5.2, 0.0), P(3.6, 19.0), P(-3.6, 18.0)], K, 'escudo', tom=1); E = q.do('escudo')
        q.pinta(E & (uu > 1.8 * k), K[2]); q.pinta(E & (uu < -2.4 * k), K[0])
        q.mancha(q.mcaixa(P(-2.2, -15.0), incl, 0, 5.6 * k, 0, 6.4 * k), tons('#9fd8f0'), 1, 'janela'); q.pinta(q.do('janela') & q.mlinha(P(-1.4, -10.0), P(2.6, -14.4), .5), (236, 250, 255))
        for y in (-18.0, 16.0): q.pinta(E & q.melipse(P(0.0, y), .8 * k, .8 * k), ACO[3])

# ---------- humano (quase todos) ----------
LONGA = ('z_bombeiro', 'z_policial', 'z_soldado', 'z_choque', 'z_cavaleiro', 'z_mergulhador', 'b_necro', 'b_rainha', 'b_tanque', 'z_banshee', 'z_operario')
NUA = ('z_bruto', 'z_lutador', 'z_gigante', 'z_pedra', 'b_colosso', 'z_corredor', 'z_atleta', 'b_acougueiro', 'z_lenhador')
CALCADO = ('z_bombeiro', 'z_policial', 'z_soldado', 'z_operario', 'z_choque', 'z_cavaleiro', 'z_mergulhador', 'b_tanque', 'z_carteiro', 'z_minerador', 'z_lenhador')
DESCALCO = ('z_bruto', 'z_gigante', 'z_pedra', 'b_colosso', 'z_lutador')
CURTA = ('z_atleta', 'z_corredor', 'z_lutador', 'b_colosso', 'z_gigante', 'z_bruto')
SAIA = ('b_rainha', 'z_banshee', 'b_necro')
FERR = {'machado': 'machado', 'pa': 'pa', 'picareta': 'picareta', 'avental': 'cutelo'}
def humano(Z, pose='anda', f=0.0):
    B = Z['B']; esc = Z['esc']; q = Relevo(int(round(W0 * esc)), int(round(H0 * esc)), esc); t = f * 2 * math.pi
    P, R, C = Z['P'], Z['R'], Z['C']; gt = B['gt']; ex = Z.get('extra'); c = Z['comp']; TR = B['TR']; zid = Z['id']; om = B['om']
    alt = (B['L1'] + B['L2']) * .93 + 3.0 * B['gp']
    def passo(fi):
        fi %= 1.0; lg = B['passo']
        if fi < 0.5: s = fi / 0.5; return (CX + lg * (1 - 2 * s), CHAO), rad(max(0, s - .75) * 70)
        s = (fi - .5) / .5; e = s * s * (3 - 2 * s); return (CX + lg * (-1 + 2 * e), CHAO - math.sin(math.pi * s) * B['alt']), rad(28 * (1 - s))
    cai = pose == 'cai'; sx = 0.0
    if cai: t = 0.0
    def kf(v): x = min(.9999, max(0.0, f)) * 4; i = int(x); return v[i] + (v[i + 1] - v[i]) * (x - i)   # 5 chaves ao longo da queda
    bate = None; boca = 2 if c == 'gritador' else 1; bal = math.sin(t + .8)
    if cai:                                                                                   # leva o tiro, dobra o joelho, cai de costas e fica no chão
        boca = 2; sx = kf([0, 0, 3.0, 9.0, 11.0])
        pes = {'p': ((CX - 6.0 + sx, CHAO - kf([0, 0, 1.5, 4.0, 1.5])), rad(kf([6, 0, -20, -50, -62]))), 'l': ((CX + 8.5 + sx, CHAO - kf([0, 0, 3.0, 7.0, 2.5])), rad(kf([0, -5, -25, -55, -70])))}
        quad = (CX - 1.0 + kf([1.0, -2.5, -6.0, -8.5, -9.0]), CHAO - max(alt * kf([1.0, .9, .6, .22, .1]), 6.4 * gt + 2.0)); inc = kf([B['inc'] - 26, -34, -64, -86, -90])
    elif pose == 'bate':
        bate = int(f * 2) % 2; boca = 2 if bate else 1
        pes = {'p': ((CX - 6.0, CHAO), rad(6)), 'l': ((CX + 8.5, CHAO), 0.0)}
        quad = (CX + (3.0 if bate else -1.5), CHAO - alt + (1.0 if bate else -.5)); inc = B['inc'] + (13 if bate else -9)
    else:
        pes = {'p': passo(f), 'l': passo(f + .5)}
        quad = (CX - 1.0, CHAO - alt + (1.8 if c == 'corredor' else 1.0) * math.cos(2 * t)); inc = B['inc'] + 3.5 * math.sin(t)
    inc = rad(inc); eixo = (math.sin(inc), -math.cos(inc)); frente = (math.cos(inc), math.sin(inc)); tr = inc - math.pi / 2
    def T(u, v=0.0): return (quad[0] + eixo[0] * u + frente[0] * v, quad[1] + eixo[1] * u + frente[1] * v)
    om_p = T(TR - 1.5, -0.8 * gt * om); om_l = T(TR - 1.0, 1.6 * gt)
    k = B['cab']; cab = soma(T(TR + 6.8 * k + 1.0), (4.6 * k, 0.8 + math.sin(t + 2) * .7)); cab_i = rad(8 + 5 * math.sin(t + 1) + (10 if bate == 1 else -6 if bate == 0 else 0))
    if cai:                                                                                   # a cabeça gira junto com o tronco e não afunda no chão
        dg = inc - rad(B['inc']); cab = soma(T(TR + 6.8 * k + 1.0), gira((4.6 * k, 0.8), dg * .9)); cab = (cab[0], min(cab[1], CHAO - 7.4 * k)); cab_i = rad(8) + dg * .85 - rad(kf([14, 6, 0, 0, 0]))
    br = B['bracos']; alc = BRACO + ANTE - 1.0; pp = pl = 'baixo'; fer = FERR.get(ex); esc_t = ex if ex in ('porta', 'escudo') else None
    if pose == 'bate':
        if br == 'solto': mao_p = soma(om_p, gira((alc, 0), rad(-100 if bate == 0 else 38))); mao_l = soma(om_l, gira((alc, 0), rad(-80 if bate == 0 else 28))); pp = pl = 'cima' if bate == 0 else 'baixo'
        else: mao_p = soma(om_p, gira((alc, 0), rad(-112 if bate == 0 else 24))); mao_l = soma(om_l, (14.0, -4.0 if bate == 0 else 2.0)); pp = 'cima' if bate == 0 else 'baixo'
        fa = rad(-140 if bate == 0 else 28)
    elif br == 'solto': mao_p = soma(om_p, (6.0 + 3.5 * math.sin(t), 21.0 - 1.5 * math.cos(t))); mao_l = soma(om_l, (10.0 - 3.5 * math.sin(t), 19.5)); fa = rad(-48 + 5 * math.sin(t))
    elif br == 'corre': mao_p = soma(om_p, (4.0 + 12.0 * math.sin(t), 13.0 - 6.0 * abs(math.sin(t)))); mao_l = soma(om_l, (17.0, -3.0 + bal * 2)); fa = rad(-60)
    else: mao_p = soma(om_p, (17.0, 7.0 + bal * 2.6)); mao_l = soma(om_l, (17.0, 1.0 - bal * 2.4)); fa = rad(-74 + 5 * bal)
    if esc_t: mao_p = soma(om_p, (13.5, 6.0) if bate is None else ((9.0, 5.0) if bate == 0 else (19.0, 4.0))); pp = 'baixo'
    if ex == 'cajado': mao_l = soma(om_l, (13.0, 2.0 if bate != 0 else -6.0))
    if cai:                                                                                   # os braços sobem com o susto e caem: um para trás da cabeça, o outro ao lado do corpo
        a1 = rad(kf([-70, -110, -150, -185, -200])); a2 = rad(kf([-50, -85, -100, -30, 22]))
        if esc_t or fer: a1, a2 = a2, a1                                                      # quem carrega escudo ou ferramenta cai com ela por cima do corpo
        mao_p = soma(om_p, gira((alc, 0), a1)); mao_l = soma(om_l, gira((alc * .92, 0), a2)); pp = pl = 'cima'; fa = a1 - rad(25)
        mao_p = (mao_p[0], min(mao_p[1], CHAO - 2.5)); mao_l = (mao_l[0], min(mao_l[1], CHAO - 2.5))
    manga = 1.0 if zid in LONGA else (-1.0 if zid in NUA else .4)
    sap = True if zid in CALCADO else (False if zid in DESCALCO else None); curta = 0.0 if zid in CURTA else None
    # ----- do fundo para a frente -----
    if ex == 'cajado': ferramenta(q, 'cajado', mao_l, rad(kf([-86, -70, -45, -15, -4]) if cai else -86), 1.0, chao=CHAO)
    zbraco(q, om_l, mao_l, Z, 'l', pl, manga)
    zperna(q, T(0.6, 1.6 * gt), pes['l'][0], pes['l'][1], Z, 'l', sap, curta if curta is None else 0.02)
    if zid in SAIA: zperna(q, T(0.4, -0.8 * gt), pes['p'][0], pes['p'][1], Z, 'p', sap, curta)
    if ex == 'barril':                                                                        # barril de pólvora amarrado nas costas, pavio aceso
        Kb = tons('#6a6e78'); q.capsula(T(3.0, -11.5 * gt), T(TR - 1.0, -11.5 * gt), 6.6, 6.6, Kb, 'barril')
        for u0 in (4.0, TR - 4.0): q.escurece(q.do('barril') & q.mcaixa(quad, tr, u0, u0 + 1.4, -30, 0), .5)
        q.pinta(q.do('barril') & q.mcaixa(quad, tr, TR * .42, TR * .62, -30, 0), (240, 190, 60))
        q.mancha(q.mlinha(T(TR + 5.0, -11.5 * gt), T(TR + 9.0, -13.0 * gt), .5), COURO, 2, 'pavio')
        fp = T(TR + 9.6 + (int(f * 6) % 2), -13.4 * gt); q.elipse(fp, 1.8, 1.8, [(255, 150, 40), (255, 210, 80), (255, 244, 170), (255, 255, 255)], 'faisca', emis=True)
    if zid in SAIA:                                                                           # vestido/manto até o chão
        q.poligono([T(3.0, -5.4 * gt), T(3.0, 6.0 * gt), (CX + 15.0 + bal + sx, CHAO - 1.0), (CX + 6.0 + sx * .6, CHAO - 2.4), (CX - 3.0, CHAO - .6), (CX - 12.0 - bal, CHAO - 2.0)], R, 'saia', tom=1)
        S = q.do('saia'); q.pinta(S & (q.X < CX - 6.0), R[0]); q.pinta(S & q.mlinha(T(2.0, 3.0), (CX + 9.0, CHAO - 2.0), .8), R[2]); q.pinta(S & q.mlinha(T(2.0, -1.0), (CX - 1.0, CHAO - 2.0), .6), R[0])
    nu = zid in ('z_lutador', 'b_colosso', 'z_pedra') or c in ('bruto', 'gigante') and zid != 'z_lenhador'
    cor_t = P if nu else R
    q.capsula(T(1.0), T(TR * .45), 5.6 * gt, 6.2 * gt, cor_t, 'tronco'); q.capsula(T(TR * .45), T(TR - 3.0), 6.2 * gt, 6.4 * gt * om, cor_t, 'tronco')
    q.elipse(T(TR - 3.6, -2.0 * gt), 6.6 * gt * om, 5.6 * gt, cor_t, 'tronco')               # corcunda
    Tm = q.do('tronco')
    if nu and zid not in ('b_colosso', 'z_pedra', 'z_lutador'):                               # resto de camisa rasgada no peito
        q.capsula(T(2.0, 1.0), T(TR * .62, 1.6), 5.0 * gt, 5.2 * gt, R, 'camisa')
        for i, u0 in enumerate((TR * .5, TR * .58, TR * .68)): q.mancha(q.melipse(T(u0 + 3.0, (-3.0 + i * 3.4) * gt), 2.2 * gt, 2.6 * gt), R, 0 if i % 2 else 1, 'camisa')
    if nu:
        Pt = q.do('tronco') | q.do('camisa')
        q.elipse(T(TR * .70, 2.9 * gt), 4.4 * gt, 3.7 * gt, P, 'peito')                                                                         # peitoral
        for i in range(3): u0 = TR * (.50 - i * .12); q.pinta(q.do('tronco') & q.mlinha(T(u0, 5.8 * gt), T(u0 + 1.6, 1.8 * gt), .6), P[0]); q.pinta(q.do('tronco') & q.mlinha(T(u0 + 1.4, 5.4 * gt), T(u0 + 2.8, 2.4 * gt), .5), P[2])
        for i in range(5): c0 = T(TR * (.18 + i * .17), (-5.1 - 2.0 * math.sin(i * .9)) * gt * (1 + .08 * (om - 1))); q.capsula(c0, soma(c0, gira((2.6 * gt, 0), inc + math.pi - .55)), 1.5 * gt, .35 * gt, P, 'tronco')          # espinhos da coluna, na silhueta
        a0 = T(TR * .30, -4.2 * gt); a1 = T(TR * .66, -1.4 * gt); q.pinta(Pt & q.mlinha(a0, a1, .55), P[0])                                       # costura grossa nas costas
        for i in range(5): m0 = lerp(a0, a1, (i + .5) / 5.0); q.pinta(Pt & q.mlinha(soma(m0, (-1.3, 1.5)), soma(m0, (1.3, -1.5)), .5), (38, 30, 44))
    if zid == 'z_gigante':                                                                    # bolhas de gosma acesas nas costas do gigante
        for i, (u0, v0, r) in enumerate(((TR * .95, -6.4, 2.3), (TR * .74, -8.2, 3.0), (TR * .50, -7.8, 2.2))): r2 = r + .3 * math.sin(2 * t + i * 2); q.elipse(T(u0, v0 * gt), r2 * 1.25, r2 * 1.25, P, 'bolha'); m = q.melipse(T(u0, v0 * gt), r2 * .8, r2 * .8); q.poe(m, np.full(q.X.shape, 1, np.int8), GOSMA[1:] + [GOSMA[3]], 'bolha', emis=True); q.pinta(q.melipse(T(u0 + .6, v0 * gt), r2 * .3, r2 * .3) & m, GOSMA[3])
    if zid == 'z_lutador':
        for v0 in (-2.4, 3.4): q.mancha(q.mlinha(T(2.0, v0 * gt), T(TR - 1.0, v0 * gt * .6), 1.1 * gt), R, 1, 'alca')
    if zid == 'z_pedra':                                                                      # pele de pedra: rachaduras e musgo
        for (a, b) in ((T(3.0, -3.0), T(10.0, 2.0)), (T(10.0, 2.0), T(14.0, -2.0)), (T(15.0, 4.0), T(20.0, 1.0))): q.pinta(Tm & q.mlinha(a, b, .6), P[0])
        for (u0, v0) in ((18.0, -4.0), (8.0, 4.5)): q.mancha(q.melipse(T(u0, v0 * gt), 3.2, 2.2), GOSMA, 0, 'musgo')
    if not nu and zid not in SAIA:
        for i, v0 in enumerate((-4.6, -2.0, 0.6, 3.2)): q.caixa(T(-0.4, v0 * gt), inc, 0, 2.5 * gt, -0.6 - (i % 2) * 2.0, 1.6, R, 'tronco', tom=0 if i % 2 else 1)   # barra da camisa em tiras
        if zid in ('z_civil', 'z_carteiro', 'z_cuspidor', 'z_acido', 'z_gritador', 'z_porta', 'z_barril', 'z_toupeira', 'z_minerador', 'z_soldado', 'z_policial', 'z_lenhador', 'z_inchado'):
            q.pinta(Tm & q.mlinha(T(1.0, 5.0 * gt), T(TR - 2.0, 4.4 * gt), .5), R[0])                                                             # abertura da camisa
            for i in range(3): q.pinta(Tm & q.melipse(T(4.0 + i * 5.0, 4.0 * gt), .75, .75), R[3])                                                # botões
            q.mancha(q.mpoli([T(TR - 4.6, 1.0 * gt), T(TR - 5.6, 4.6 * gt), T(TR - 1.0, 5.4 * gt), T(TR + 1.4, 2.0 * gt)]), R, 2, 'gola')
            q.mancha(q.mcaixa(T(TR * .56, -.4 * gt), tr, -2.4, 2.4, -2.1, 2.1), R, 1, 'bolso'); q.pinta(q.do('bolso') & q.mcaixa(T(TR * .56, -.4 * gt), tr, 1.0, 2.4, -2.1, 2.1), R[2])
        if zid in ('z_civil', 'z_fazendeiro', 'z_porta', 'z_toupeira', 'z_lenhador'):
            rp = T(TR * .30, -2.6 * gt); q.mancha(q.mcaixa(rp, tr + .2, -2.3, 2.3, -2.0, 2.0), mat([mist(c_, (214, 190, 120), .35) for c_ in R], 'pano'), 1, 'remendo')
            for (a_, b_) in ((-2.9, -2.0), (0.0, -2.6), (2.7, 1.8), (.4, 2.6)): q.pinta(q.a & q.melipse(soma(rp, (a_, b_)), .6, .6), (232, 214, 170))
        if zid in ('z_fazendeiro', 'z_lenhador'):                                             # camisa xadrez
            uu_, vv_ = q.local(quad, tr); q.tinge(Tm & ((np.floor(uu_ * esc) % 6) < 1.5), (30, 20, 50), .32); q.tinge(Tm & ((np.floor(vv_ * esc) % 6) < 1.5), (30, 20, 50), .32)
        if ex != 'barriga': q.mancha(q.melipse(T(7.0, 3.8 * gt), 2.3, 3.0), P, 1, 'rasgo'); q.pinta(q.do('rasgo') & q.melipse(T(7.2, 3.6 * gt), 1.1, 1.5), P[2])        # rasgo mostrando a pele
    q.mancha(q.melipse(T(TR * .62, 3.4 * gt), 2.0, 1.5) | q.mlinha(T(TR * .62, 3.4 * gt), T(TR * .44, 3.8 * gt), .6), GOSMA, 1, 'gosma')                                 # baba escorrida
    if zid not in SAIA: q.capsula(T(-0.4, -4.2 * gt), T(-0.4, 4.4 * gt), 2.2, 2.2, C, 'cintura')
    # detalhes de cada um
    if zid in ('z_bombeiro', 'z_operario'):
        for u0 in (TR * .28, TR * .6): q.pinta(Tm & q.mcaixa(quad, tr, u0, u0 + 1.9, -40, 40), (244, 220, 90))                                                           # faixas refletivas
    if zid == 'z_fazendeiro': q.caixa(quad, tr, 1.5, TR * .7, -0.6 * gt, 6.3 * gt, C, 'macacao', tom=1); q.mancha(q.mlinha(T(TR * .7, 2.0 * gt), T(TR - .5, -.5), 1.0), C, 1, 'macacao'); q.mancha(q.melipse(T(TR * .66, 4.4 * gt), 1.0, 1.0), LATAO, 3, 'macacao')
    if zid == 'z_policial': q.mancha(q.melipse(T(TR * .68, 4.6 * gt), 1.5, 1.5), LATAO, 3, 'dist'); q.caixa(quad, tr, 0.4, 2.6, -5.8 * gt, 6.2 * gt, COURO, 'cinto', tom=1)
    if zid in ('z_soldado', 'b_tanque'):
        Kv = tons('#4a4636'); q.capsula(T(TR * .34, .4), T(TR * .8, .4), 6.9 * gt, 6.8 * gt, Kv, 'colete')
        for v0 in (0.6, 4.2): q.caixa(quad, tr, TR * .3, TR * .56, v0 * gt, (v0 + 3.0) * gt, Kv, 'colete', tom=2)
    if zid == 'b_tanque':                                                                     # chapas de aço soldadas no peito
        q.poligono([T(TR * .9, 0.0), T(TR * .86, 7.6 * gt), T(TR * .36, 8.0 * gt), T(TR * .4, 1.0 * gt)], ACO, 'chapa', tom=1)
        for (u0, v0) in ((TR * .84, 1.6), (TR * .84, 6.4), (TR * .42, 2.4), (TR * .42, 6.8)): q.pinta(q.do('chapa') & q.melipse(T(u0, v0 * gt), .8, .8), ACO[3])
    if zid == 'z_cavaleiro': q.clareia(Tm & q.mcaixa(quad, tr, TR * .5, TR * .62, -40, 40), .3); q.escurece(Tm & q.mcaixa(quad, tr, TR * .26, TR * .31, -40, 40), .4)
    if zid == 'z_mergulhador':
        for v0 in (-3.0, 0.6, 4.2): q.caixa(quad, tr, 0.0, 3.6, v0 * gt, (v0 + 2.6) * gt, LATAO, 'lastro', tom=1)
        q.mancha(q.melipse(T(TR * .7, 4.6 * gt), 2.2, 2.2), LATAO, 2, 'lastro')
    if ex == 'numero': q.caixa(quad, tr, TR * .36, TR * .72, -1.6 * gt, 3.8 * gt, tons('#f4f4f4'), 'num', tom=2); q.caixa(quad, tr, TR * .42, TR * .66, 0.6 * gt, 1.7 * gt, [(40, 40, 60)] * 4, 'num', tom=0)
    if ex == 'cinto': q.caixa(quad, tr, 0.4, 4.6, -5.8 * gt, 6.3 * gt, LATAO, 'cinto', tom=1); q.elipse(T(2.5, 4.8 * gt), 2.7, 3.3, LATAO, 'cinto', brilho=True)
    if ex == 'bolsa':
        q.mancha(q.mlinha(T(TR - 1.0, -2.0), T(2.0, 5.0 * gt), .9), MADEIRA, 1, 'alca'); bo = T(0.5, 3.0 * gt)
        q.caixa(bo, 0, -5.0, 5.0, -1.0, 7.6, MADEIRA, 'bolsa'); q.caixa(bo, 0, -5.0, 5.0, -1.0, 2.2, MADEIRA, 'bolsa', tom=2); q.caixa(bo, 0, -1.0, 3.6, -3.4, -1.0, tons('#f4f4f4'), 'carta', tom=2)
    if ex == 'barril':
        for v0 in (-3.0, 3.0): q.mancha(q.mlinha(T(TR - 1.0, v0 * gt * .4), T(4.0, -v0 * gt), .8), COURO, 1, 'alca')
    if ex == 'avental':                                                                       # avental branco manchado de gosma
        Av = tons('#ecece6'); q.poligono([T(TR * .8, 1.6 * gt), T(TR * .8, 6.6 * gt), T(-9.0, 7.8 * gt), T(-9.0, 0.6 * gt)], Av, 'avental', tom=1)
        q.pinta(q.do('avental') & q.mlinha(T(TR * .8, 6.4 * gt), T(-9.0, 7.6 * gt), .8), Av[2])
        for (u0, v0, r) in ((TR * .5, 4.0, 2.6), (2.0, 5.6, 2.0), (-5.0, 3.0, 1.6)): q.mancha(q.melipse(T(u0, v0 * gt), r, r * .8), GOSMA, 1, 'mancha')
    if ex == 'barriga':                                                                       # barrigão inchado com bolhas que brilham
        q.elipse(T(6.4, 4.6 * gt), 8.6 * gt, 8.2 * gt, P, 'barriga', brilho=True)
        for i, (u0, v0, r) in enumerate(((9.0, 8.0, 2.0), (4.0, 9.4, 1.6), (10.0, 3.0, 1.4))):
            r2 = r + .5 * math.sin(t * 2 + i); m = q.do('barriga') & q.melipse(T(u0, v0 * gt), r2, r2); q.cor[m] = GOSMA[2]; q.emis[m] = True
        q.pinta(q.do('barriga') & q.melipse(T(3.4, 11.6 * gt), .8, .8), P[0])
    if ex == 'corrente' or zid == 'b_colosso':
        for i in range(9): a = lerp(T(TR - 1.0, -4.0 * gt), T(3.0, 6.0 * gt), i / 8.0); q.mancha(q.melipse(a, 1.7, 1.3) & ~q.melipse(a, .7, .4), ACO, 1 + (i % 2), 'corrente')
    if zid not in SAIA: zperna(q, T(0.4, -0.8 * gt), pes['p'][0], pes['p'][1], Z, 'p', sap, curta)
    # pescoço, cabeça, cabelo, chapéu
    q.capsula(T(TR - .5, 1.4), (cab[0] - 2.4 * k, cab[1] + 3.4 * k), 3.0 * k * gt ** .5, 2.8 * k, P, 'pescoco')
    L, u, v = zcabeca(q, cab, Z, cab_i, boca, k, 1.75 if ex == 'boca' else 1.0)
    if Z.get('chapeu'): zchapeu(q, cab, L, u, v, Z, k, cab_i, t)
    else: cabelo(q, L, u, v, Z, k, t)
    if fer: ferramenta(q, fer, mao_p, fa, max(1.0, B['gb'] * .72))
    zbraco(q, om_p, mao_p, Z, 'p', pp, manga)
    if ex == 'papo':                                                                          # papo cheio de cuspe, inchando e murchando embaixo do queixo
        rp = 5.6 + 1.0 * math.sin(2 * t); pc = L(6.4, 10.6)
        q.elipse(pc, rp * k, (rp - .8) * k, tons('#d6e86a'), 'papo', brilho=True, corte=~q.do('cabeca'))
        q.pinta(q.do('papo') & (q.mlinha(soma(pc, (-2.4, -2.0)), soma(pc, (0.6, 3.4)), .5) | q.mlinha(soma(pc, (1.8, -3.0)), soma(pc, (3.0, 1.0)), .5)), (128, 176, 60))
    if zid in ('b_tanque', 'z_cavaleiro'): q.elipse(soma(om_p, (-.6, -1.0)), 5.4 * B['gb'] * .8, 4.6 * B['gb'] * .8, ACO, 'ombreira', brilho=True)          # ombreira de aço
    if zid == 'b_colosso':                                                                    # algema com pedaço de corrente solto
        cot = lerp(om_p, mao_p, .78); q.elipse(cot, 4.6 * B['gb'] * .62, 4.2 * B['gb'] * .62, ACO, 'algema')
        for i in range(5): a = (cot[0] - 1.0 + math.sin(t + i * .5) * i * .5, cot[1] + 4.0 + i * 2.6); q.mancha(q.melipse(a, 1.3, 1.6) & ~q.melipse(a, .5, .7), ACO, 1 + (i % 2), 'corrente2')
    if esc_t:
        ce = soma(mao_p, (4.0, -2.0)); ei = rad(4 if bate != 1 else 12)
        if cai: ce = (mao_p[0] + 2.0, min(mao_p[1] - 2.0, CHAO - 6.0)); ei = rad(kf([4, -8, -30, -62, -78]))
        escudo(q, esc_t, ce, ei, 1.0)
        for dy in (-2.6, 0.0, 2.6): q.mancha(q.melipse((ce[0] - 4.6, ce[1] + 2.0 + dy), 1.2, 1.0), P, 2, 'dedos')
    return q, (CX, CHAO), esc

# ---------- cão (4 patas) ----------
def cao(Z, pose='anda', f=0.0):
    esc = Z['esc'] * 1.1; Wc, Hc, cx, chao = 128, 74, 58, 66
    q = Relevo(int(round(Wc * esc)), int(round(Hc * esc)), esc); t = f * 2 * math.pi
    P = Z['P']; D = tons(Z['roupa'], 0, 'pelo'); lobo = Z['id'] == 'z_lobo'; Pv = tons('#8fcf6a', .18); fundo = mist(P[0], ESCURO, .55)
    cai = pose == 'cai'
    if cai: t = 0.0
    def kf(v): x = min(.9999, max(0.0, f)) * 4; i = int(x); return v[i] + (v[i + 1] - v[i]) * (x - i)   # 5 chaves ao longo da queda
    bate = int(f * 2) % 2 if pose == 'bate' else None
    bob = math.sin(2 * t) * 1.4 if bate is None and not cai else 0.0; av = 5.0 if bate == 1 else -2.5 if bate == 0 else (kf([-4.0, -3.0, -1.0, 0, 0]) if cai else 0.0)
    sp = kf([0, .25, .65, 1.0, 1.0]) if cai else 0.0                                          # caindo: o corpo desce até deitar e as patas escorregam para fora
    anca = (cx - 13.0 + av * .4, chao - 23.5 + bob * .6 + (kf([-1.0, 5.0, 11.0, 15.5, 16.0]) if cai else 0.0))
    peito = (cx + 11.0 + av, chao - 24.5 - bob * .6 + (2.5 if bate == 1 else 0.0) + (kf([-3.0, 3.0, 10.0, 15.5, 16.5]) if cai else 0.0))
    def pata(fi, x0):
        if bate is not None or cai: return (x0, chao), 0.0
        fi %= 1.0; lg = 10.0
        if fi < 0.5: s = fi / 0.5; return (x0 + lg * (1 - 2 * s), chao), 0.0
        s = (fi - .5) / .5; e = s * s * (3 - 2 * s); return (x0 + lg * (-1 + 2 * e), chao - math.sin(math.pi * s) * 7.5), rad(34 * (1 - s))
    def perna(raiz, fi, x0, g, R1, tras):
        pe, ang = pata(fi, x0 + (-8.0 if tras else 9.0) * sp); j, pe2 = dobra(raiz, (pe[0], pe[1] - 2.0), 12.0, 12.6, 'tras' if tras else 'frente')
        q.capsula(raiz, j, 3.8 if tras else 3.1, 2.3, R1, g); q.capsula(j, pe2, 2.1, 1.6, R1, g)
        q.capsula(soma(pe2, gira((-1.0, 1.2), ang)), soma(pe2, gira((4.4, 1.5), ang)), 1.8, 1.4, R1, g)
    perna((anca[0] + 1.0, anca[1] + 1.0), f + .55, anca[0] - 2.0, 'pata1', longe(P), True)
    perna((peito[0] + 1.0, peito[1] + 2.0), f + .05, peito[0] + 2.0, 'pata2', longe(P), False)
    q.capsula((anca[0] - 5.0, anca[1] - 2.0), (anca[0] - 16.0, min(anca[1] - 8.0 + math.sin(t) * 3.0 + (kf([0, 4.0, 9.0, 12.0, 13.0]) if cai else 0.0), chao - 2.0)), 3.0 if lobo else 2.0, 1.7 if lobo else .9, D if lobo else P, 'rabo')
    hc = (peito[0] + 12.5 + av * .5, peito[1] - 9.0 + (5.5 if bate == 1 else 0.0) + bob * .5)
    if cai: hc = (hc[0], min(hc[1] + kf([-2.0, 1.0, 5.0, 8.5, 9.5]), chao - 6.2))        # a cabeça desce até encostar no chão
    q.poligono([(hc[0] - 1.6, hc[1] - 3.6), (hc[0] - 1.0, hc[1] - 11.6), (hc[0] + 3.0, hc[1] - 4.2)], longe(P), 'orelha2', tom=1)
    q.capsula(anca, peito, 6.4, 7.7, P, 'corpo'); Cm = q.do('corpo')
    uu, vv = q.local(anca, math.atan2(peito[1] - anca[1], peito[0] - anca[0]))
    q.pinta(Cm & (vv < -3.0), D[1]); q.pinta(Cm & (vv < -5.4), D[2]); q.pinta(Cm & (vv > 4.6), P[0])
    for (s, dy, rx, ry) in ((.42, 1.0, 3.6, 2.5), (.82, 2.4, 2.2, 1.8)): pm = soma(lerp(anca, peito, s), (0, dy)); q.mancha(q.melipse(pm, rx, ry), Pv, 1, 'falha'); q.pinta(q.do('falha') & q.melipse(soma(pm, (.4, -.4)), rx * .5, ry * .5), Pv[2])
    if lobo:
        for i, s in enumerate((.05, .22, .39, .55, .70, .84, .98)): pm = lerp(anca, peito, s); al = 2.6 + 3.4 * s; q.poligono([(pm[0] - 3.4, pm[1] - 5.2 - s), (pm[0] - 6.2 - (i % 2) * 1.2, pm[1] - 5.8 - al - s * 1.6), (pm[0] + 2.6, pm[1] - 5.8 - s)], D, 'pelo', tom=2 if i % 2 else 1)   # juba eriçada das ancas até a nuca
        for i in range(5): pm = lerp(anca, peito, .1 + i * .2); q.poligono([(pm[0] - 2.4, pm[1] + 5.0), (pm[0] - 2.2 - (i % 2), pm[1] + 9.4 - (i % 2) * 1.4), (pm[0] + 2.2, pm[1] + 5.6)], P, 'corpo', tom=0)   # pelo da barriga
    na = (peito[0] + 2.0, peito[1] - 2.0); nb = (hc[0] - 3.0, hc[1] + 2.0)
    q.capsula(na, nb, 5.6, 4.5, P, 'pescoco')
    if lobo:
        for i in range(5): pm = lerp(na, nb, i * .24); q.poligono([(pm[0] - 1.0, pm[1] - 3.6), (pm[0] - 6.4, pm[1] - 6.6 - (i % 2) * 1.6), (pm[0] - 2.6, pm[1] + 1.4)], D, 'juba', tom=2 if i % 2 else 1); q.poligono([(pm[0] - 1.6, pm[1] + 2.8), (pm[0] - 1.0, pm[1] + 8.0 + (i % 2) * 1.6), (pm[0] + 2.4, pm[1] + 3.4)], P, 'juba', tom=1 if i % 2 else 0)
    if not lobo:
        mc = lerp(na, nb, .5); d = (nb[0] - na[0], nb[1] - na[1]); n = math.hypot(*d) or 1; pn = (-d[1] / n * 5.0, d[0] / n * 5.0)
        q.capsula((mc[0] - pn[0], mc[1] - pn[1]), (mc[0] + pn[0], mc[1] + pn[1]), 1.5, 1.5, tons('#d23b3b'), 'coleira'); q.mancha(q.melipse((mc[0] + pn[0] + .5, mc[1] + pn[1] + 1.6), 1.3, 1.3), LATAO, 3, 'coleira')
    perna((anca[0] - 1.0, anca[1] + 1.5), f + .5, anca[0] - 5.0, 'pata3', P, True)
    perna((peito[0] - 1.0, peito[1] + 2.5), f, peito[0] - 1.0, 'pata4', P, False)
    ab = (kf([5.0, 4.0, 3.0, 2.0, 2.0]) if cai else 1.2) if bate is None else (5.0 if bate == 0 else 0.4)
    q.mancha(q.mpoli([(hc[0] + 2.6, hc[1] + 2.6), (hc[0] + 12.6, hc[1] + 3.2), (hc[0] + 11.4, hc[1] + 4.4 + ab), (hc[0] + 3.0, hc[1] + 4.6 + ab * .5)]), [BOCA] * 4, 0, 'boca')
    q.capsula((hc[0] + 2.4, hc[1] + 4.2 + ab * .4), (hc[0] + 11.0, hc[1] + 4.8 + ab), 2.0, 1.4, longe(P, .12), 'queixo')
    q.elipse(hc, 6.3, 5.5, P, 'cabeca', brilho=True); q.capsula((hc[0] + 3.5, hc[1] + 0.4), (hc[0] + 12.2, hc[1] + 1.4), 3.4, 2.5, P, 'cabeca'); H = q.do('cabeca')
    q.mancha(q.melipse((hc[0] + 13.8, hc[1] + 0.2), 1.7, 1.5), COURO, 0, 'focinho')
    q.poligono([(hc[0] - 4.6, hc[1] - 2.8), (hc[0] - 6.8, hc[1] - 11.4), (hc[0] - 0.4, hc[1] - 4.6)], P, 'orelha', tom=1); q.pinta(q.do('orelha') & q.melipse((hc[0] - 5.0, hc[1] - 7.0), 1.0, 2.0), P[0])
    q.pinta(H & q.melipse((hc[0] + 2.4, hc[1] - 1.5), 2.6, 2.1), fundo)
    m = H & q.melipse((hc[0] + 2.7, hc[1] - 1.4), 1.7, 1.3); q.cor[m] = OLHO[1]; q.emis[m] = True; q.pinta(H & q.melipse((hc[0] + 3.2, hc[1] - 1.3), .6, .6), (20, 16, 30))
    q.pinta(H & q.mlinha((hc[0] - .4, hc[1] - 4.0), (hc[0] + 5.0, hc[1] - 2.8), .55), P[0])
    for dx in (7.6, 10.6): q.mancha(q.mpoli([(hc[0] + dx, hc[1] + 3.2), (hc[0] + dx + 1.6, hc[1] + 3.2), (hc[0] + dx + .8, hc[1] + 5.6)]), [OSSO] * 4, 0, 'presa')
    q.mancha(q.mpoli([(hc[0] + 8.8, hc[1] + 4.6 + ab), (hc[0] + 10.2, hc[1] + 4.6 + ab), (hc[0] + 9.5, hc[1] + 2.6 + ab)]), [OSSO] * 4, 0, 'presa')
    q.mancha(q.mlinha((hc[0] + 6.0, hc[1] + 6.4 + ab), (hc[0] + 6.0, hc[1] + 9.4 + ab), .5), GOSMA, 2, 'baba')
    return q, (cx, chao), esc

# ---------- rastejante (se arrasta pelos braços) ----------
def rasteja(Z, pose='anda', f=0.0):
    esc = Z['esc']; Wc, Hc, cx, chao = 156, 72, 74, 64
    q = Relevo(int(round(Wc * esc)), int(round(Hc * esc)), esc); t = f * 2 * math.pi
    P, R, C = Z['P'], Z['R'], Z['C']; gosm = Z.get('extra') == 'gosma'
    cai = pose == 'cai'
    if cai: t = 0.0
    def kf(v): x = min(.9999, max(0.0, f)) * 4; i = int(x); return v[i] + (v[i + 1] - v[i]) * (x - i)   # 5 chaves ao longo da queda
    bate = int(f * 2) % 2 if pose == 'bate' else None
    puxa = math.cos(t) if bate is None else 0.0; bob = math.sin(t) * 1.2 if bate is None else 0.0
    quad = (cx - 14.0 - puxa * 1.5, chao - 6.5); omb = (cx + 9.0 - puxa * 2.0, chao - 14.0 - bob - (4.0 if bate == 0 else 0.0) + (kf([-5.0, -2.0, 2.0, 5.5, 6.5]) if cai else 0.0))   # caindo: ergue no susto e desaba
    if gosm:                                                                                  # rastro de gosma no chão
        q.elipse((cx - 30.0, chao - 1.2), 30.0, 2.2, GOSMA, 'rastro'); q.pinta(q.do('rastro') & (q.Y < chao - 1.6), GOSMA[2])
    for lado, dy in (('l', -1.6), ('p', 0.6)):                                                # pernas arrastadas
        U = C if lado == 'p' else longe(C); Pl = P if lado == 'p' else longe(P); g = 'perna' + lado
        j = (quad[0] - 15.0, chao - 4.6 + dy + math.sin(t + (lado == 'p') * 1.5) * .8); pe = (j[0] - 14.0, chao - 3.0 + dy * .4); m = lerp(j, pe, .45)
        q.capsula((quad[0], quad[1] + dy), j, 4.3, 3.4, U, g); q.capsula(j, m, 3.2, 2.7, U, g); q.capsula(m, pe, 2.3, 2.0, Pl, g); q.capsula(pe, (pe[0] - 5.6, pe[1] - 1.2), 2.2, 1.6, Pl, g)
        for i in (-1, 1): q.mancha(q.melipse((m[0] - 1.2, m[1] + i * 1.6), 1.3, 1.1), U, 0, g)
    mao_l = (omb[0] + 14.0 - puxa * 8.0, chao - 3.0 - max(0.0, math.sin(t)) * 5.0) if bate is None else (omb[0] + 15.0, chao - 3.0)
    zbraco(q, (omb[0] + 1.0, omb[1] + 1.0), mao_l, Z, 'l', 'cima', .4)
    mt = lerp(quad, omb, .5); q.capsula(quad, mt, 5.4, 6.0, R, 'tronco'); q.capsula(mt, omb, 6.0, 6.6, R, 'tronco')
    for i in range(3): q.mancha(q.melipse((quad[0] - 4.6 - (i % 2) * 1.4, quad[1] - 3.0 + i * 3.0), 1.6, 1.3), R, 0 if i % 2 else 1, 'tronco')
    q.mancha(q.melipse(soma(mt, (1.0, -1.0)), 3.0, 2.2), P, 1, 'rasgo'); q.pinta(q.do('rasgo') & q.melipse(soma(mt, (1.2, -1.4)), 1.4, 1.0), P[2])
    q.capsula((quad[0] - 1.0, quad[1] - 4.6), (quad[0] - 1.0, quad[1] + 4.0), 2.2, 2.2, C, 'cintura')
    if gosm:
        for i, (s, dy, r) in enumerate(((.25, -5.4, 2.4), (.6, -6.2, 3.0), (.9, -6.4, 2.0))):
            pm = soma(lerp(quad, omb, s), (0, dy)); r2 = r + .4 * math.sin(2 * t + i); m = q.melipse(pm, r2, r2 * .8); q.poe(m, np.full(q.X.shape, 2, np.int8), GOSMA, 'bolha', emis=True)
            q.mancha(q.mlinha(pm, (pm[0] - .5, pm[1] + 5.0 + i), .6), GOSMA, 1, 'pingo')
    cab = (omb[0] + 10.5, omb[1] - 7.6 + bob * .5 + (3.0 if bate == 1 else 0.0))
    if cai: cab = (cab[0], min(cab[1] + kf([-1.0, 0, 2.0, 3.5, 4.0]), chao - 7.4))
    q.capsula((omb[0] + 2.0, omb[1] - 1.0), (cab[0] - 2.4, cab[1] + 3.4), 3.0, 2.8, P, 'pescoco')
    L, u, v = zcabeca(q, cab, Z, rad(-6 + 5 * math.sin(t) + (12 if bate == 1 else 0) + (kf([-16, -6, 8, 18, 22]) if cai else 0)), 2 if bate == 1 or (cai and f < .5) else 1, 1.0)
    cabelo(q, L, u, v, Z, 1.0, t)
    if gosm: q.mancha(q.melipse(L(-2.0, -7.4), 4.0, 2.0) | q.mlinha(L(-4.0, -7.0), L(-5.0, -1.0), .7) | q.mlinha(L(1.0, -7.4), L(1.4, -4.0), .6), GOSMA, 2, 'gosma')
    if cai: mao_p = (omb[0] + kf([8.0, 13.0, 18.0, 21.0, 22.0]), min(omb[1] + kf([-17.0, -11.0, -1.0, 6.0, 7.0]), chao - 2.5))
    elif bate is None: mao_p = (omb[0] + 14.0 + puxa * 8.0, chao - 3.0 - max(0.0, -math.sin(t)) * 5.0)
    else: mao_p = soma(omb, (8.0, -17.0) if bate == 0 else (20.0, 5.0))
    zbraco(q, (omb[0] - 1.0, omb[1] - .5), mao_p, Z, 'p', 'cima', .4)
    return q, (cx, chao), esc

# ---------- saída ----------
def desenhar(Z, pose, f):
    """devolve (imagem já espelhada e com contorno, âncora no chão, olhos a partir da âncora)"""
    boneco.LUZ = (0.52, -0.85)   # montado olhando para a direita com a luz do outro lado: depois de espelhar, ela bate do mesmo lado que nos soldados
    try:
        c = Z['comp']; q, (cx, chao), esc = (cao if c == 'cao' else rasteja if c == 'rastejante' else humano)(Z, pose, f)
        if pose == 'cai':
            m = q.a & (q.Y > chao + 1.0); q.a[m] = False; q.emis[m] = False                   # nada afunda no chão
            if f >= .45:                                                                      # os olhos apagam
                for cor in OLHO: ol = q.emis & (q.cor == np.array(cor, np.uint8)).all(-1); q.cor[ol] = mist(OLHO[0], (24, 20, 44), .4 if f < .7 else .68); q.emis[ol] = False
    finally: boneco.LUZ = (-0.52, -0.85)
    q.oclusao(); q.espelha(); anc = (q.W - cx * esc, chao * esc)
    ys, xs = np.nonzero(q.emis & (q.cor == np.array(OLHO[1], np.uint8)).all(-1))             # onde ficaram os olhos (o jogo acende uma luz ali no escuro)
    olho = (float(xs.mean()) - anc[0], float(ys.mean()) - anc[1]) if len(xs) else (0.0, -anc[1] * .8)
    return q.acabar(contorno=CONTORNO, forca_e=0, forca_d=0, contato=.5), anc, olho
def quadros(Z):
    n = Z['B']['n'] if Z['comp'] not in ('cao', 'rastejante') else 6
    return [('a%d' % i, 'anda', i / float(n)) for i in range(n)] + [('b0', 'bate', 0.0), ('b1', 'bate', 0.5)] + [('c%d' % i, 'cai', i / 4.0) for i in range(5)]
def todos(): return [preparar(d) for d in ler_zumbis()]

if __name__ == '__main__':
    import sys
    ids = sys.argv[2:]; Zs = [z for z in todos() if not ids or z['id'] in ids]; k = int(os.environ.get('K', 2)); linhas = []
    for Z in Zs:
        fr = [desenhar(Z, p, f)[:2] for (_, p, f) in ((('c', 'cai', i / 4.0) for i in range(5)) if os.environ.get('CAI') else (('a', 'anda', 0.0), ('a', 'anda', 1 / 3.0), ('b', 'bate', 0.0), ('b', 'bate', 0.5)))]
        linhas.append([(im.crop(im.getbbox()), a) for im, a in fr])
    cols = int(os.environ.get('COLS', 2)); cel = [(sum(im.width for im, _ in fr) + 8, max(im.height for im, _ in fr)) for fr in linhas]
    lw = max(c[0] for c in cel); nl = (len(linhas) + cols - 1) // cols; alts = [max(c[1] for c in cel[i * cols:(i + 1) * cols]) for i in range(nl)]
    fo = Image.new('RGBA', (lw * cols, sum(alts)), (126, 140, 150, 255))
    for i, fr in enumerate(linhas):
        x = (i % cols) * lw; y = sum(alts[:i // cols])
        for im, _ in fr: fo.alpha_composite(im, (x, y + alts[i // cols] - im.height)); x += im.width + 2
    fo.resize((fo.width * k, fo.height * k), Image.NEAREST).save(sys.argv[1]); print(sys.argv[1], fo.width * k, fo.height * k)
