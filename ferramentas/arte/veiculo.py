# -*- coding: utf-8 -*-
# =========================
# VEÍCULOS (estilo definitivo): jipe, tanque, lança-mísseis e blindado; mais a torreta do chão e a mina.
# Cada veículo sai em camadas, para o jogo animar sem redesenhar: rodas/lagartas (4 fases de giro), corpo e arma
# (a arma recua sozinha no tiro). Mesmo acabamento dos soldados: contorno cinza-escuro, 4 tons, luz de cima à esquerda.
# Conferir:  python3 veiculo.py saida.png [id ...]
# =========================
import math, random
from boneco import *
import soldado as S
import defesas_novas as D

CONTORNO = S.CONTORNO
PNEU = rampa('#141318', '#25242c', '#3a3944', '#5a5866')
ACO = rampa('#2a2e3e', '#4a5068', '#7a829c', '#bcc4dc')
FERRO = S.METAL
OLIVA = rampa('#22321e', '#3a5530', '#5e8048', '#94b874')
OLIVA_E = rampa('#18241a', '#2a3e26', '#44603a', '#6c8c58')      # mancha de camuflagem
AREIA = rampa('#5a4526', '#927440', '#c2a264', '#ecd69c')
AREIA_E = rampa('#43331c', '#6e5630', '#977c4a', '#c2a874')
AZUL = rampa('#1e2c44', '#34507a', '#5a80b0', '#98bce4')
AVISO = D.AVISO; LATAO = D.LATAO
VIDRO = rampa('#123040', '#1f6a80', '#58c8d8', '#d8fbff')
FAROL = [(255, 236, 150)] * 4
LANT = [(255, 86, 60)] * 4
LONA = rampa('#3a3424', '#5e553a', '#877b56', '#b8ab80')
MAD = rampa('#3a2816', '#62462a', '#8e6a40', '#c09a66')
TERRA = rampa('#2c2430', '#463a44', '#62525a', '#857276')

def acaba(q): return q.acabar(contorno=CONTORNO, forca_e=0, forca_d=0, contato=.5)

def roda(q, c, r, giro, g='roda', aro=ACO, furos=5):
    """pneu com sulcos e calota com parafusos; giro em radianos"""
    q.elipse(c, r, r, PNEU, g)
    d = np.hypot(q.X - c[0], q.Y - c[1]); a = np.arctan2(q.Y - c[1], q.X - c[0])
    n = max(8, int(r * 1.5)); sul = (np.mod((a - giro) * n / (2 * math.pi), 1.0) < .34) & (d > r - 2.1) & (d <= r)
    q.pinta(sul & q.do(g), PNEU[0]); q.pinta(q.do(g) & (d > r * .66) & (d <= r - 2.1) & (q.Y < c[1] - r * .1) & (q.X < c[0]), PNEU[2])
    q.elipse(c, r * .56, r * .56, aro, g + 'aro')
    q.pinta(q.do(g + 'aro') & (d > r * .56 - 1.1), aro[0])
    for k in range(furos):
        p = soma(c, gira((r * .33, 0), giro + k * 2 * math.pi / furos)); q.pinta(q.melipse(p, .95, .95) & q.do(g + 'aro'), FERRO[0])
    q.elipse(c, max(1.4, r * .15), max(1.4, r * .15), aro, g + 'cubo', brilho=True)

def cilindro(q, c, rx, ry, R, g, tampa=None):
    """tambor em pé visto de lado: corpo com aros"""
    q.caixa(c, 0, -rx, rx, -ry, ry, R, g, tom=1)
    m = q.do(g); q.pinta(m & (q.X < c[0] - rx * .45), R[2]); q.pinta(m & (q.X > c[0] + rx * .5), R[0])
    for v in (-ry * .45, ry * .45): q.pinta(m & (np.abs(q.Y - (c[1] + v)) < .55), R[0])
    if tampa: q.caixa(c, 0, -rx * .4, rx * .4, -ry - 1.2, -ry, tampa, g, tom=1)

def manchas(q, grupos, R, semente, dens=.5, tam=7.0, x0=None, x1=None, de=None):
    """camuflagem: manchas mais escuras por cima do que já está pintado"""
    rnd = random.Random(semente); m = np.zeros(q.X.shape, bool)
    xa = x0 if x0 is not None else 0; xb = x1 if x1 is not None else q.W
    for _ in range(int((xb - xa) / tam * dens * 2.2)):
        c = (rnd.uniform(xa, xb), rnd.uniform(0, q.H)); rx = rnd.uniform(tam * .7, tam * 1.6); ry = rnd.uniform(tam * .35, tam * .7)
        m |= q.melipse(c, rx, ry) | q.melipse((c[0] + rx * .7, c[1] + ry * .5), rx * .6, ry * .7)
    alvo = np.zeros(q.X.shape, bool)
    for g in grupos: alvo |= q.do(g)
    m &= alvo & ~q.emis
    de = de or OLIVA
    for i in range(4): q.cor[m & (q.cor == np.array(de[i], np.uint8)).all(-1)] = R[i]
    return m

def numero(q, txt, o, cel, cor, g=None):
    """algarismos pintados (3x5)"""
    for k, ch in enumerate(txt):
        for j, l in enumerate(DIG[ch]):
            for i, c in enumerate(l):
                if c == '#': q.pinta(q.mcaixa((o[0] + (k * 4 + i) * cel, o[1] + j * cel), 0, 0, cel, 0, cel), cor, g)
DIG = {'0': ['###', '# #', '# #', '# #', '###'], '1': [' # ', '## ', ' # ', ' # ', '###'], '2': ['###', '  #', '###', '#  ', '###'], '3': ['###', '  #', ' ##', '  #', '###'],
       '4': ['# #', '# #', '###', '  #', '  #'], '7': ['###', '  #', '  #', ' # ', ' # '], '9': ['###', '# #', '###', '  #', '###']}

def rebites(q, pts, cor, g=None):
    for p in pts: q.pinta(q.melipse(p, .7, .7), cor, g)

def tripulante(q, c, classe='fuzil', incl=0.0, ombro=True, boca=0):
    """cabeça de soldado (a mesma dos soldados a pé) com os ombros aparecendo"""
    C = S.CLASSES[classe]
    if ombro:
        q.capsula((c[0] - 7.5, c[1] + 17), (c[0] + 3.5, c[1] + 17), 6.5, 6.0, C['uni'], 'trip_tronco')
        q.caixa((c[0] - 2, c[1] + 15), 0, -7, 6, 0, 9, C['colete'], 'trip_colete')
    S.cabeca(q, (round(c[0]), round(c[1])), C, incl=incl, boca=boca)

# =====================================================================================
# TANQUE
# =====================================================================================
TQ = dict(W=336, H=126, CX=141, CHAO=118, pivo=(140, 66), alt=96)
def tanque_rodas(fase):
    T = TQ; q = Quadro(T['W'], T['H']); ch = T['CHAO']
    cam = [(30, ch - 31), (244, ch - 31), (262, ch - 22), (246, ch - 3), (40, ch - 3), (18, ch - 20)]
    q.poligono(cam, [mist(PNEU[0], ESCURO, .4)] * 4, 'vao', tom=0)                          # o vão escuro por dentro da lagarta
    for i in range(len(cam)):                                                               # a esteira
        q.mancha(q.mlinha(cam[i], cam[(i + 1) % len(cam)], 2.6), PNEU, 1, 'esteira')
    # sapatas: riscos claros andando ao longo da esteira
    per = [math.hypot(cam[(i + 1) % 6][0] - cam[i][0], cam[(i + 1) % 6][1] - cam[i][1]) for i in range(6)]; tot = sum(per); passo = 5.0; s = (fase / 4.0) * passo
    while s < tot:
        t = s; i = 0
        while t > per[i]: t -= per[i]; i += 1
        a, b = cam[i], cam[(i + 1) % 6]; k = t / per[i]; p = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
        q.pinta(q.melipse(p, 1.15, 1.15) & q.do('esteira'), PNEU[3]); q.pinta(q.melipse((p[0] + 1.6, p[1] + .6), .9, .9) & q.do('esteira'), PNEU[0]); s += passo
    giro = fase / 4.0 * (2 * math.pi / 5)
    for k in range(6): roda(q, (50 + k * 37.6, ch - 13.5), 10.2, giro + k * .4, 'rod%d' % k, aro=OLIVA)
    roda(q, (30, ch - 19.5), 8.2, giro, 'tracao', aro=ACO, furos=6)                         # roda de tração (atrás) com dentes
    d = np.hypot(q.X - 30, q.Y - (ch - 19.5)); a = np.arctan2(q.Y - (ch - 19.5), q.X - 30)
    q.pinta((np.mod((a - giro) * 9 / (2 * math.pi), 1.0) < .5) & (d > 6.6) & (d <= 8.2) & q.do('tracao'), ACO[2])
    roda(q, (250, ch - 20.5), 7.4, giro, 'guia', aro=OLIVA)
    for x in (88, 140, 196): q.elipse((x, ch - 28.5), 3.0, 3.0, ACO, 'rolete%d' % x, brilho=True)
    return q

def tanque_corpo():
    T = TQ; q = Quadro(T['W'], T['H']); ch = T['CHAO']; top = ch - 52
    casco = [(12, ch - 34), (17, top + 3), (30, top), (214, top), (282, ch - 39), (286, ch - 31), (268, ch - 26), (16, ch - 26)]
    q.poligono(casco, OLIVA, 'casco', tom=1)
    m = q.do('casco'); q.pinta(m & (q.Y < top + 2.2) & (q.X > 22) & (q.X < 216), OLIVA[2]); q.pinta(m & (q.Y > ch - 29), OLIVA[0])
    q.pinta(m & q.mpoli([(214, top), (282, ch - 39), (280, ch - 36), (214, top + 3.2)]), OLIVA[2])          # quina de cima da frente
    # saias laterais em placas (tampam o alto da lagarta)
    for k in range(6):
        x0 = 24 + k * 37.5; q.caixa((x0, ch - 34), 0, 0, 36.3, 0, 9.5 if k < 5 else 7.0, OLIVA, 'saia%d' % k, tom=1)
        s_ = q.do('saia%d' % k); q.pinta(s_ & (q.Y < ch - 32.9), OLIVA[2]); q.pinta(s_ & (q.Y > ch - 26.0), OLIVA[0])
        rebites(q, [(x0 + 3, ch - 31), (x0 + 33, ch - 31)], OLIVA[3], 'saia%d' % k)
    q.poligono([(249, ch - 34), (268, ch - 34), (285, ch - 31), (270, ch - 26), (249, ch - 26)], OLIVA, 'paralama', tom=1)
    q.pinta(q.do('paralama') & (q.Y < ch - 32.9), OLIVA[2])
    manchas(q, ['casco', 'paralama'] + ['saia%d' % k for k in range(6)], OLIVA_E, 7, dens=.42, tam=11)
    # grade do motor e escapamento (atrás)
    for x in range(26, 62, 5): q.caixa((x, top + 4.5), 0, 0, 3.0, 0, 6.5, [OLIVA_E[0]] * 4, 'grade', tom=0)
    q.caixa((14, ch - 39), 0, -7, 3, -3.2, 3.2, FERRO, 'escape'); q.pinta(q.do('escape') & (q.X < 9.5), FERRO[0]); q.escurece(q.do('casco') & q.melipse((16, ch - 44), 9, 6), .32)
    # dois tambores de combustível deitados atrás
    for i, x in enumerate((22, 40)):
        q.caixa((x, top - 5.0), 0, -8, 8, -4.4, 4.4, FERRO, 'tambor%d' % i, tom=1); t_ = q.do('tambor%d' % i)
        q.pinta(t_ & (q.Y < top - 7.4), FERRO[2]); q.pinta(t_ & (q.Y > top - 2.4), FERRO[0])
        for dx in (-4.4, 4.4): q.pinta(t_ & (np.abs(q.X - (x + dx)) < .55), FERRO[0])
    q.caixa((31, top - 0.6), 0, -19, 19, -.9, .9, FERRO, 'cinta', tom=0)
    # caixa de ferramentas, pá e cabo de reboque no lado
    q.caixa((84, top + 6.5), 0, -13, 13, -3.6, 3.6, OLIVA, 'caixa'); q.caixa((84, top + 6.5), 0, -1.2, 1.2, -1.2, 1.4, LATAO, 'caixa', tom=2)
    q.mancha(q.mlinha((112, top + 8.5), (150, top + 8.5), .9), MAD, 1, 'pa'); q.poligono([(150, top + 5.4), (159, top + 5.9), (161, top + 8.6), (159, top + 11.2), (150, top + 11.6)], ACO, 'pa', tom=1)
    q.pinta(q.do('pa') & (q.X > 150) & (q.Y < top + 7.4), ACO[2])
    xs = np.arange(168, 214, .5)
    for x in xs: q.pinta(q.melipse((x, top + 7.5 + 2.4 * math.sin((x - 168) / 46.0 * math.pi)), .8, .8) & q.do('casco'), FERRO[2 if int(x) % 3 else 0])
    # sapatas de reserva na frente inclinada + faróis + gancho
    for k in range(4):
        p = (226 + k * 9.6, top + 5.6 + k * 3.6); q.caixa(p, rad(20.5), -3.9, 3.9, -2.1, 2.1, PNEU, 'reserva%d' % k, tom=1); q.pinta(q.melipse(p, 1.0, 1.0), PNEU[3], 'reserva%d' % k)
    q.caixa((270, ch - 43.5), 0, -3.4, 3.4, -3.0, 2.4, FERRO, 'farol'); q.caixa((272.6, ch - 43.8), 0, -1.4, 1.6, -2.0, 1.6, FAROL, 'farol', tom=3, emis=True)
    q.caixa((283, ch - 29.5), 0, -2.4, 3.6, -1.6, 1.8, FERRO, 'gancho', tom=1)
    # número pintado e faixa de aviso
    q.caixa((30, top + 13.0), 0, -4, 4, -1.6, 1.6, AVISO, 'saia0', tom=1)
    # anel da torre
    q.caixa((T['pivo'][0], top), 0, -38, 40, -2.2, 0.4, [OLIVA_E[0], OLIVA_E[1], OLIVA[1], OLIVA[2]], 'anel', tom=1)
    return q

def tanque_arma(boca=0):
    """torre + canhão (gira/recua como uma peça só). Devolve o quadro e a ponta do cano."""
    T = TQ; q = Quadro(T['W'], T['H']); px, py = T['pivo']; py -= 2
    def P(x, y): return (px + x, py + y)
    # canhão (atrás da torre no desenho): cano, extrator de fumaça e freio de boca
    cy = -12.5
    q.capsula(P(60, cy), P(176, cy), 3.3, 2.9, OLIVA, 'cano', fino=False)
    q.caixa(P(0, cy), 0, 112, 132, -4.6, 4.6, OLIVA, 'extrator'); q.pinta(q.do('extrator') & ((np.abs(q.X - (px + 113)) < .6) | (np.abs(q.X - (px + 131)) < .6)), OLIVA[0])
    q.caixa(P(0, cy), 0, 172, 186, -4.4, 4.4, FERRO, 'freio'); q.caixa(P(0, cy), 0, 175, 178, -2.4, 2.4, [ESCURO] * 4, 'freio', tom=0); q.caixa(P(0, cy), 0, 180.5, 183.5, -2.4, 2.4, [ESCURO] * 4, 'freio', tom=0)
    for u in (78, 96): q.pinta(q.do('cano') & (np.abs(q.X - (px + u)) < .6), OLIVA[0])
    # torre: cofre atrás, corpo anguloso, mantelete na frente
    corpo = [P(-46, 0), P(-50, -9), P(-40, -24), P(34, -26), P(62, -19), P(70, -9), P(66, 0)]
    q.poligono(corpo, OLIVA, 'torre', tom=1); m = q.do('torre')
    q.pinta(m & q.mpoli([P(-41, -24), P(34, -26), P(62, -19), P(60.5, -16.4), P(33.5, -23.2), P(-39.5, -21.2)]), OLIVA[2]); q.pinta(m & (q.Y > py - 2.6), OLIVA[0])
    q.pinta(m & q.mpoli([P(-46, 0), P(-50, -9), P(-40, -24), P(-37, -24), P(-46.6, -9), P(-43, 0)]), OLIVA[0])
    manchas(q, ['torre'], OLIVA_E, 11, dens=.5, tam=10)
    q.poligono([P(56, -21), P(72, -19), P(76, -6), P(60, -4)], OLIVA, 'mantelete', tom=1); q.pinta(q.do('mantelete') & (q.Y < py - 17.5), OLIVA[2]); q.pinta(q.do('mantelete') & (q.Y > py - 7), OLIVA[0])
    rebites(q, [P(61, -17), P(71, -15.6), P(72.5, -8.4), P(62.5, -7)], OLIVA[3], 'mantelete')
    q.capsula(P(74, cy), P(88, cy), 5.0, 4.0, OLIVA_E, 'luva', fino=False)                    # lona na base do cano
    # blindagem extra em placas no lado da torre + lança-fumaça
    for k in range(3):
        o = P(-30 + k * 21, -12); q.caixa(o, rad(-2), -9.6, 9.6, -6.2, 6.2, OLIVA, 'placa%d' % k, tom=1); pm = q.do('placa%d' % k)
        q.pinta(pm & (q.Y < o[1] - 4.4), OLIVA[2]); q.pinta(pm & (q.Y > o[1] + 4.6), OLIVA[0]); rebites(q, [(o[0] - 7.4, o[1] - 3.6), (o[0] + 7.4, o[1] - 3.9), (o[0] - 7.4, o[1] + 4), (o[0] + 7.4, o[1] + 3.7)], OLIVA[3], 'placa%d' % k)
    manchas(q, ['placa0', 'placa1', 'placa2'], OLIVA_E, 5, dens=.4, tam=8)
    numero(q, '07', P(-35.5, -15.4), 1.5, (228, 228, 206), 'placa0')
    for k in range(3): q.capsula(P(38 + k * 5.2, -10.5 + k * 1.2), P(46 + k * 5.2, -15.5 + k * 1.2), 1.9, 1.9, FERRO, 'fumigeno%d' % k, fino=False)
    # cesto atrás com lona enrolada e galão
    q.caixa(P(-58, -8), 0, -6, 9, -8, 6, FERRO, 'cesto', tom=0)
    for v in (-8, -1, 5): q.caixa(P(-58, v), 0, -6.5, 9, 0, 1.2, FERRO, 'cesto', tom=2)
    q.capsula(P(-62, -13.5), P(-50, -13.5), 3.6, 3.6, LONA, 'lona', fino=False); q.pinta(q.do('lona') & (np.abs(q.X - (px - 56)) < .6), LONA[0])
    q.caixa(P(-57, -3), 0, -3.6, 3.6, -4.2, 4.6, S.TANQUE, 'galao'); q.caixa(P(-57, -8.4), 0, -1.4, 1.4, -1.2, 0, FERRO, 'galao', tom=1)
    # antena
    q.mancha(q.mlinha(P(-44, -24), P(-49, -62), .5), FERRO, 2, 'antena'); q.mancha(q.melipse(P(-44.4, -25), 1.6, 1.6), FERRO, 1, 'antena')
    # comandante na escotilha: tampa aberta atrás dele, cabeça e ombros para fora, metralhadora no anel
    q.caixa(P(-21, -31), rad(-74), -1.4, 12, -1.6, 1.6, OLIVA, 'tampa', tom=1); q.pinta(q.do('tampa') & (q.X < px - 19.2), OLIVA[0])
    tripulante(q, P(-4, -42), 'fuzil', incl=rad(3))
    q.caixa(P(-3, -26.5), 0, -15, 14, -3.4, 1.0, OLIVA, 'cupula', tom=1); q.pinta(q.do('cupula') & (q.Y < py - 28.6), OLIVA[2])
    for u in (-10, -3, 4): q.caixa(P(u, -27.6), 0, 0, 4.0, -1.0, .8, VIDRO, 'cupula', tom=2)
    o = P(16, -34)                                                                            # metralhadora do comandante
    q.mancha(q.mlinha(P(13, -27), o, .9), FERRO, 1, 'mgpe')
    q.caixa(o, rad(-3), -9, 7, -2.6, 2.0, FERRO, 'mg'); q.capsula(soma(o, gira((7, -.6), rad(-3))), soma(o, gira((24, -.6), rad(-3))), 1.2, 1.2, FERRO, 'mg', fino=False)
    q.caixa(o, rad(-3), 22, 25.5, -2.0, .8, ACO, 'mg', tom=1); q.caixa(o, rad(-3), -5, 2, 2.0, 7.0, D.OLIVA, 'mgcx'); q.caixa(o, rad(-3), -3.6, .6, 3.6, 5.2, AVISO, 'mgcx', tom=1)
    q.capsula(P(2, -27.5), soma(o, (-7, 1.5)), 2.6, 2.3, S.CLASSES['fuzil']['uni'], 'trip_braco'); q.elipse(soma(o, (-8.4, 1.4)), 2.5, 2.4, S.LUVA, 'trip_mao')
    q.boca = P(187, cy)
    return q

def junta(camadas, W, H):
    from PIL import Image
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    for c in camadas: im.alpha_composite(c)
    return im

VEIC = {}
def tanque():
    T = TQ; a = tanque_arma(); boca = a.boca
    return dict(T, rodas=[acaba(tanque_rodas(f)) for f in range(4)], corpo=acaba(tanque_corpo()), arma=acaba(a), boca=boca, coice=7, tranco=1)
VEIC['tanque'] = tanque

# =====================================================================================
# JIPE (metralhadora no arco, motorista e atirador)
# =====================================================================================
JP = dict(W=186, H=114, CX=88, CHAO=104, pivo=(82, 32), alt=92)
def jipe_rodas(fase):
    J = JP; q = Quadro(J['W'], J['H']); ch = J['CHAO']; g = fase / 4.0 * (2 * math.pi / 5)
    roda(q, (46, ch - 13.5), 13.5, g, 'r0', aro=OLIVA); roda(q, (138, ch - 13.5), 13.5, g + .5, 'r1', aro=OLIVA)
    return q

def jipe_corpo():
    J = JP; q = Quadro(J['W'], J['H']); ch = J['CHAO']; U = S.CLASSES['fuzil']
    r1, r2 = (46, ch - 13.5), (138, ch - 13.5)
    # estepe em pé atrás + chassi
    q.capsula((15, ch - 54), (15, ch - 34), 4.6, 4.6, PNEU, 'estepe', fino=False); q.pinta(q.do('estepe') & (np.mod(q.Y, 3.0) < 1.0) & (q.X < 13), PNEU[0])
    q.caixa((0, ch - 19), 0, 26, 160, -2.4, 2.4, FERRO, 'chassi', tom=0)
    # banco e atirador (em pé na caçamba, de joelhos dobrados) — ficam por trás da lataria
    q.caixa((79, ch - 52), rad(-8), -3.2, 3.2, -11, 8, LONA, 'banco', tom=1); q.pinta(q.do('banco') & (q.X < 78), LONA[0])
    q.capsula((51, ch - 62), (53, ch - 42), 7.4, 7.0, U['uni'], 'at_tronco')
    q.caixa((52, ch - 50), rad(-4), -7.4, 7.6, -9, 6, U['colete'], 'at_colete'); q.pinta(q.do('at_colete') & (q.X > 56.6), U['colete'][0])
    for k in range(2): q.caixa((49 + k * 6.4, ch - 49), 0, -2.2, 2.2, -2.6, 2.8, U['colete'], 'at_bolso%d' % k, tom=1); q.pinta(q.do('at_bolso%d' % k) & (q.Y < ch - 50.6), U['colete'][3])
    S.cabeca(q, (53, ch - 80), U, incl=rad(4))
    # arco de proteção (tubo) onde a metralhadora fica presa
    px, py = J['pivo']
    q.mancha(q.mlinha((70, ch - 46), (px - 2, py + 6), 1.5), FERRO, 1, 'arco'); q.mancha(q.mlinha((104, ch - 46), (px + 2, py + 6), 1.5), FERRO, 1, 'arco')
    q.pinta(q.do('arco') & q.mlinha((70, ch - 46), (px - 2, py + 6), .6), FERRO[2]); q.caixa((px, py + 5), 0, -4, 4, -1.6, 2.0, ACO, 'arco', tom=1)
    # motorista (aparece do ombro para cima) e volante
    q.capsula((86, ch - 49), (95, ch - 47), 6.4, 5.6, U['uni'], 'mo_tronco'); q.caixa((90, ch - 48), 0, -6, 5, -3, 6, U['colete'], 'mo_colete')
    S.cabeca(q, (92, ch - 64), U, incl=rad(2))
    q.mancha(q.mlinha((109, ch - 55), (112, ch - 45), 1.0), FERRO, 0, 'volante'); q.mancha(q.mlinha((106.4, ch - 58), (111.6, ch - 50), 1.1), FERRO, 1, 'volante')
    q.capsula((96, ch - 47), (107.4, ch - 54.6), 2.7, 2.4, U['uni'], 'mo_braco'); q.elipse((108, ch - 55.2), 2.5, 2.4, S.LUVA, 'mo_mao')
    # lataria: caçamba, porta rebaixada, capô, com os arcos das rodas recortados
    lat = [(20, ch - 47), (74, ch - 47), (78, ch - 39), (102, ch - 39), (107, ch - 47), (116, ch - 48), (160, ch - 44), (164, ch - 41), (164, ch - 23), (20, ch - 23)]
    m = q.mpoli(lat) & ~q.melipse(r1, 16.6, 16.6) & ~q.melipse(r2, 16.6, 16.6)
    q.mancha(m, OLIVA, 1, 'lataria'); L_ = q.do('lataria')
    q.pinta(L_ & q.mpoli([(20, ch - 47), (74, ch - 47), (75, ch - 45), (20, ch - 45)]), OLIVA[2]); q.pinta(L_ & q.mpoli([(107, ch - 47), (116, ch - 48), (160, ch - 44), (164, ch - 41), (163, ch - 39.4), (159, ch - 42), (116, ch - 46), (108, ch - 45)]), OLIVA[2])
    q.pinta(L_ & (q.Y > ch - 26), OLIVA[0]); q.pinta(L_ & (np.abs(q.Y - (ch - 37.2)) < .6) & (q.X > 78) & (q.X < 103), OLIVA[2])
    q.pinta(L_ & (((np.abs(q.X - 76.6) < .55) | (np.abs(q.X - 104.4) < .55)) & (q.Y > ch - 39)), OLIVA[0])                        # frestas da porta
    manchas(q, ['lataria'], OLIVA_E, 3, dens=.5, tam=9)
    for c in (r1, r2):                                                                       # para-lamas por cima das rodas
        d = np.hypot(q.X - c[0], q.Y - c[1]); pl = (d <= 18.6) & (d > 16.0) & (q.Y < c[1] - 1.5)
        q.mancha(pl, OLIVA, 1, 'paralama%d' % c[0]); q.pinta(q.do('paralama%d' % c[0]) & (d > 17.5) & (q.Y < c[1] - 8), OLIVA[2])
    # capô: frestas e trinco; grade e farol; para-choque com guincho
    for x in (126, 131, 136, 141): q.caixa((x, ch - 37), 0, 0, 2.6, 0, 1.2, [OLIVA_E[0]] * 4, 'lataria', tom=0)
    q.caixa((121, ch - 45.5), 0, -1.4, 1.4, -.9, 1.3, FERRO, 'trinco', tom=1)
    q.caixa((164, ch - 33), 0, -1.6, 1.6, -7, 8, FERRO, 'grade', tom=0)
    for y in (ch - 38, ch - 35, ch - 32, ch - 29): q.caixa((164, y), 0, -1.6, 2.0, -.5, .5, ACO, 'grade', tom=1)
    q.elipse((161.5, ch - 38), 3.1, 3.1, FERRO, 'farol'); q.elipse((162.6, ch - 38), 2.1, 2.1, FAROL, 'farol', emis=True)
    q.caixa((166, ch - 20.5), 0, -8, 6, -2.6, 2.6, FERRO, 'parachoque'); q.pinta(q.do('parachoque') & (q.Y < ch - 21.6), FERRO[2])
    q.caixa((169, ch - 25), 0, -3, 3, -2.4, 2.0, ACO, 'guincho', tom=1); q.mancha(q.mlinha((171, ch - 23), (173.4, ch - 18), .8), FERRO, 2, 'guincho')
    # para-brisa inclinado para trás, com retrovisor
    q.poligono([(109.5, ch - 47), (113.5, ch - 47), (107.5, ch - 71), (103.5, ch - 71)], VIDRO, 'vidro', tom=1); v_ = q.do('vidro')
    q.pinta(v_ & q.mlinha((110, ch - 50), (105.4, ch - 68), .55), VIDRO[3]); q.pinta(v_ & (q.Y < ch - 69.4), OLIVA[0]); q.pinta(v_ & (q.Y > ch - 48.6), OLIVA[0])
    q.mancha(q.mlinha((112, ch - 58), (117, ch - 60), .6), FERRO, 1, 'retro'); q.caixa((118.5, ch - 60.5), 0, -1.5, 1.5, -2.4, 2.4, FERRO, 'retro', tom=1)
    # galão, pá, lanterna traseira, número e antena
    q.caixa((31, ch - 37.5), 0, -4.2, 4.2, -5.4, 6, S.TANQUE, 'galao'); q.caixa((30, ch - 44.2), 0, -1.6, 1.6, -1.4, 0, FERRO, 'galao', tom=1); q.pinta(q.do('galao') & q.mlinha((28, ch - 40), (34, ch - 34), .5), S.TANQUE[0])
    q.mancha(q.mlinha((80, ch - 29), (98, ch - 29), .9), MAD, 1, 'pa'); q.poligono([(98, ch - 32), (105, ch - 31.4), (106.6, ch - 29), (105, ch - 26.6), (98, ch - 26)], ACO, 'pa', tom=1)
    q.caixa((20.6, ch - 41), 0, -1.2, 1.2, -2, 2, LANT, 'lanterna', tom=3, emis=True)
    numero(q, '12', (114, ch - 36.5), 1.5, (228, 228, 206), 'lataria')
    q.mancha(q.mlinha((23, ch - 47), (17, ch - 100), .5), FERRO, 2, 'antena'); q.mancha(q.melipse((23, ch - 48), 1.6, 1.6), FERRO, 1, 'antena')
    # braços do atirador segurando a arma (por cima de tudo)
    q.capsula((56, ch - 63), (67, ch - 69), 3.1, 2.7, U['uni'], 'at_braco'); q.elipse((68.6, ch - 70), 2.7, 2.6, S.LUVA, 'at_mao')
    q.tinge(L_ & (q.Y > ch - 27.5) & (np.mod(q.X * 7.3 + q.Y * 3.1, 5.0) < 2.2), TERRA[2], .45)                                   # lama embaixo
    return q

def metralhadora(q, o, a, comp=30.0, caixa=True):
    """metralhadora pesada no pino: corpo, camisa furada, cano, punhos atrás e caixa de fita"""
    def P(u, v): return soma(o, gira((u, v), a))
    if caixa:
        q.caixa(o, a, -4, 6, 2.4, 9.4, D.OLIVA, 'mcx'); q.caixa(o, a, -4, 6, 2.4, 3.6, D.OLIVA, 'mcx', tom=2); q.caixa(o, a, -2.4, 4.4, 5.2, 7.0, AVISO, 'mcx', tom=1)
        for k in range(3): q.mancha(q.melipse(P(6.6 + k * 1.3, 2.6 - k * .9), .8, 1.0), LATAO, 2 if k % 2 else 1, 'mfita')
    q.caixa(o, a, -9, 9, -3.4, 2.0, FERRO, 'mcorpo'); q.caixa(o, a, -9, -6.6, -3.4, 2.0, FERRO, 'mcorpo', tom=0); q.caixa(o, a, -4, 6, -1.0, 0.0, FERRO, 'mcorpo', tom=0)
    q.mancha(q.mlinha(P(-9, -2.4), P(-13, -3.6), .9), FERRO, 1, 'mpunho'); q.mancha(q.mlinha(P(-9, 1.0), P(-13, 2.4), .9), FERRO, 1, 'mpunho'); q.mancha(q.mlinha(P(-13, -3.8), P(-13, 2.6), .9), MAD, 1, 'mpunho')
    q.caixa(o, a, 9, comp - 8, -2.6, 0.9, ACO, 'mcamisa')
    u = 11.0
    while u < comp - 10: q.caixa(o, a, u, u + 1.6, -1.6, -0.2, ACO, 'mcamisa', tom=0); u += 3.6
    q.capsula(P(comp - 8, -.9), P(comp, -.9), 1.3, 1.3, FERRO, 'mcano', fino=False); q.caixa(o, a, comp - 1, comp + 3, -2.6, .8, ACO, 'mboca'); q.caixa(o, a, comp + .4, comp + 1.6, -1.8, 0, ACO, 'mboca', tom=0)
    q.caixa(o, a, -1, 2, -5.6, -3.4, FERRO, 'mmira', tom=1)
    q.elipse(o, 2.2, 2.2, ACO, 'mpino', brilho=True)
    return P(comp + 4, -.9)

def jipe_arma():
    J = JP; q = Quadro(J['W'], J['H']); q.boca = metralhadora(q, J['pivo'], rad(-2), 32.0); return q

def jipe():
    a = jipe_arma()
    return dict(JP, rodas=[acaba(jipe_rodas(f)) for f in range(4)], corpo=acaba(jipe_corpo()), arma=acaba(a), boca=a.boca, coice=2, tranco=0)
VEIC['jipe'] = jipe

# =====================================================================================
# LANÇA-MÍSSEIS (caminhão com a caixa de foguetes na carroceria)
# =====================================================================================
MS = dict(W=226, H=132, CX=104, CHAO=122, pivo=(38, 84), ang=-23.0, alt=100)
def misseis_rodas(fase):
    M = MS; q = Quadro(M['W'], M['H']); ch = M['CHAO']; g = fase / 4.0 * (2 * math.pi / 5)
    for k, x in enumerate((36, 64, 172)): roda(q, (x, ch - 12.5), 12.5, g + k * .6, 'r%d' % k, aro=AZUL)
    return q

def misseis_corpo():
    M = MS; q = Quadro(M['W'], M['H']); ch = M['CHAO']; U = S.CLASSES['bazuca']
    # longarina, tanque de combustível, para-lama de borracha e sapata de apoio
    q.caixa((0, ch - 24.5), 0, 12, 198, -2.6, 2.6, FERRO, 'longarina'); q.pinta(q.do('longarina') & (q.Y < ch - 26), FERRO[2])
    q.capsula((98, ch - 16), (134, ch - 16), 6.2, 6.2, ACO, 'tanque', fino=False)
    for x in (104, 128): q.pinta(q.do('tanque') & (np.abs(q.X - x) < .6), ACO[0])
    q.caixa((116, ch - 22.6), 0, -1.6, 1.6, -1.2, 0, FERRO, 'tanque', tom=2)
    q.caixa((18, ch - 13), 0, -1.2, 1.2, -9, 9, PNEU, 'lameira', tom=1); q.caixa((84, ch - 14), 0, -1.2, 1.2, -8, 8, PNEU, 'lameira2', tom=1)
    q.caixa((12, ch - 14), 0, -2.2, 2.2, -8, 10, ACO, 'sapata', tom=1); q.caixa((12, ch - 2.2), 0, -6, 6, -1.6, 2.2, FERRO, 'sapata', tom=1); q.pinta(q.do('sapata') & (q.X < 10.6) & (q.Y < ch - 4), ACO[2])
    # carroceria (plataforma) com faixa de aviso e escadinha
    q.caixa((0, ch - 30.5), 0, 8, 134, -3.6, 3.6, AZUL, 'plataforma'); pm = q.do('plataforma'); q.pinta(pm & (q.Y < ch - 32.9), AZUL[2]); q.pinta(pm & (q.Y > ch - 28.2), AZUL[0])
    for k in range(9):
        x = 12 + k * 14; q.pinta(pm & q.mpoli([(x, ch - 28.4), (x + 4, ch - 32.6), (x + 8, ch - 32.6), (x + 4, ch - 28.4)]), AVISO[1])
    rebites(q, [(x, ch - 33.2) for x in range(14, 132, 12)], AZUL[3], 'plataforma')
    # cilindro hidráulico que levanta a caixa + painel de controle
    q.capsula((92, ch - 34), (101, ch - 52), 3.2, 3.2, FERRO, 'cilindro', fino=False); q.capsula((101, ch - 52), (107, ch - 64), 1.7, 1.7, ACO, 'haste', fino=False)
    q.caixa((124, ch - 44), 0, -7, 7, -10, 10, ACO, 'painel'); q.pinta(q.do('painel') & (q.X > 129), ACO[0])
    q.caixa((123, ch - 48.5), 0, -4.4, 3.4, -3, 2.2, [(40, 220, 130)] * 4, 'painel', tom=3, emis=True); q.pinta(q.mcaixa((123, ch - 48.5), 0, -3.4, 0, -1.4, -.6), (16, 80, 60))
    for k in range(3): q.caixa((119.6 + k * 3.6, ch - 40.5), 0, 0, 2, 0, 2, [LANT[0], AVISO[2], (90, 200, 255)][k:k + 1] * 4, 'painel', tom=1)
    q.mancha(q.mlinha((129, ch - 54), (132, ch - 76), .5), FERRO, 2, 'antena')
    # escapamento em pé atrás da cabine
    q.caixa((139, ch - 60), 0, -2.3, 2.3, -30, 26, FERRO, 'escape', tom=1); q.pinta(q.do('escape') & (q.X < 138), FERRO[2])
    for y in range(int(ch - 84), int(ch - 62), 3): q.pinta(q.do('escape') & (np.abs(q.Y - y) < .5), FERRO[0])
    q.poligono([(136.4, ch - 90), (143, ch - 93), (143, ch - 90)], FERRO, 'escape', tom=0)
    # cabine: primeiro o interior e o motorista, depois a lataria com o buraco da janela
    jan = [(150, ch - 76), (178, ch - 76), (186, ch - 57), (150, ch - 57)]
    q.poligono(jan, [mist(AZUL[0], ESCURO, .55)] * 4, 'interior', tom=0)
    q.caixa((157, ch - 66), 0, -2.6, 2.6, -9, 9, LONA, 'encosto', tom=0)
    S.cabeca(q, (167, ch - 66), U, incl=rad(2))
    q.mancha(q.mlinha((180, ch - 62), (183, ch - 56), 1.0), FERRO, 1, 'volante')
    r3 = (172, ch - 12.5)
    cab = [(143, ch - 82), (180, ch - 82), (192, ch - 58), (202, ch - 55), (204, ch - 28), (143, ch - 28)]
    m = q.mpoli(cab) & ~q.mpoli(jan) & ~q.melipse(r3, 15.6, 15.6)
    q.mancha(m, AZUL, 1, 'cabine'); c_ = q.do('cabine')
    q.pinta(c_ & (q.Y < ch - 79.6), AZUL[2]); q.pinta(c_ & q.mpoli([(180, ch - 82), (192, ch - 58), (202, ch - 55), (201.6, ch - 52.8), (190.6, ch - 55.8), (178.4, ch - 80)]), AZUL[2])
    q.pinta(c_ & (q.Y > ch - 31), AZUL[0]); q.pinta(c_ & (q.X < 145), AZUL[0])
    q.pinta(c_ & q.mpoli([(148, ch - 78), (179, ch - 78), (188, ch - 55), (148, ch - 55), (148, ch - 78), (150, ch - 76), (150, ch - 57), (186, ch - 57), (178, ch - 76), (150, ch - 76)]), FERRO[0])    # moldura da janela
    q.poligono([(181, ch - 79.4), (184.6, ch - 79.4), (194.4, ch - 59), (190.8, ch - 59)], VIDRO, 'parabrisa', tom=1); q.pinta(q.do('parabrisa') & q.mlinha((184, ch - 76), (191, ch - 62), .5), VIDRO[3])
    q.pinta(c_ & (((np.abs(q.X - 147.6) < .5) | (np.abs(q.X - 189.6) < .5)) & (q.Y > ch - 55) & (q.Y < ch - 31)), AZUL[0])       # porta
    q.caixa((152, ch - 49), 0, -2.2, 2.2, -.9, .9, ACO, 'macaneta', tom=2)
    numero(q, '39', (156, ch - 46), 1.5, (228, 232, 240), 'cabine')
    d = np.hypot(q.X - r3[0], q.Y - r3[1]); q.mancha((d <= 17.6) & (d > 15.2) & (q.Y < r3[1] - 1.5), AZUL, 2, 'paralama')
    q.mancha(q.mlinha((190, ch - 62), (197, ch - 66), .6), FERRO, 1, 'retro'); q.caixa((198.6, ch - 67), 0, -1.6, 1.6, -3.4, 3.4, FERRO, 'retro', tom=1)
    q.caixa((203, ch - 41), 0, -1.8, 1.8, -7, 7, FERRO, 'grade', tom=0)
    for y in (ch - 46, ch - 43, ch - 40, ch - 37): q.caixa((203, y), 0, -1.8, 2.2, -.5, .5, ACO, 'grade', tom=1)
    q.caixa((203.4, ch - 33), 0, -2.2, 2.2, -2.2, 2.2, FAROL, 'farol', tom=3, emis=True)
    q.caixa((205, ch - 25), 0, -7, 6, -3, 3, FERRO, 'parachoque'); pc = q.do('parachoque'); q.pinta(pc & (q.Y < ch - 26.6), FERRO[2])
    for k in range(4): q.pinta(pc & q.mpoli([(198 + k * 4, ch - 22), (200 + k * 4, ch - 28), (202 + k * 4, ch - 28), (200 + k * 4, ch - 22)]), AVISO[2])
    q.caixa((163, ch - 84.5), 0, -4, 4, -2.2, 2.6, FERRO, 'sirene', tom=1); q.caixa((163, ch - 86.6), 0, -2.6, 2.6, -2.2, 0, [(255, 170, 40)] * 4, 'sirene', tom=3, emis=True)
    q.caixa((150, ch - 25.5), 0, -5, 5, -1, 1.6, ACO, 'degrau', tom=1)
    q.tinge((c_ | pm) & (q.Y > ch - 31) & (np.mod(q.X * 5.3 + q.Y * 2.9, 5.0) < 2.0), TERRA[2], .4)
    return q

def misseis_arma():
    """a caixa de foguetes (gira na dobradiça de trás). Devolve o quadro e por onde saem os foguetes."""
    M = MS; q = Quadro(M['W'], M['H']); o = M['pivo']; a = rad(M['ang'])
    def P(u, v): return soma(o, gira((u, v), a))
    u, v = q.local(o, a)
    for i, vv in enumerate((-23.5, -10.5)):                                                  # as ogivas vermelhas saindo na frente
        q.capsula(P(92, vv), P(101, vv), 4.2, 1.3, S.OGIVA, 'ogiva%d' % i, fino=False)
    q.caixa(o, a, -12, 94, -31, -3, AZUL, 'caixa'); c_ = q.do('caixa')
    q.pinta(c_ & (v < -28.6), AZUL[2]); q.pinta(c_ & (v > -5.2), AZUL[0]); q.pinta(c_ & (np.abs(v + 17) < .7), AZUL[0])           # divisão entre as duas fileiras
    for uu in (-12, 10, 32, 54, 76, 91.6):                                                   # cintas de aço
        q.caixa(o, a, uu, uu + 2.4, -32, -2, ACO, 'cinta%d' % int(uu), tom=1); q.pinta(q.do('cinta%d' % int(uu)) & (v < -29.6), ACO[3])
    for uu in (14, 36, 58): 
        q.caixa(o, a, uu + 2, uu + 15, -26.5, -21.5, AVISO, 'caixa', tom=1)
        for k in range(3): q.pinta(q.mpoli([P(uu + 3 + k * 4.4, -21.5), P(uu + 5.2 + k * 4.4, -26.5), P(uu + 7.2 + k * 4.4, -26.5), P(uu + 5 + k * 4.4, -21.5)]) & c_, ESCURO)
        numero(q, '4', P(uu + 6, -13.4), 1.3, AZUL[3], 'caixa')
    rebites(q, [P(uu, vv) for uu in range(-6, 92, 22) for vv in (-28.4, -6)], AZUL[3], 'caixa')
    q.caixa(o, a, -16, -12, -29, -5, FERRO, 'fundo', tom=0)                                    # bocal de escape dos foguetes (atrás)
    for vv in (-23.5, -10.5): q.caixa(o, a, -17.4, -15.4, vv - 3.2, vv + 3.2, FERRO, 'fundo', tom=1)
    q.elipse(o, 3.4, 3.4, ACO, 'dobradica', brilho=True); q.caixa(o, a, 4, 14, -3, 1.6, FERRO, 'berco', tom=1); q.caixa(o, a, 60, 72, -3, 1.6, FERRO, 'berco2', tom=1)
    q.boca = P(100, -17); q.tras = P(-18, -17)
    return q

def misseis():
    a = misseis_arma()
    return dict(MS, rodas=[acaba(misseis_rodas(f)) for f in range(4)], corpo=acaba(misseis_corpo()), arma=acaba(a), boca=a.boca, tras=a.tras, coice=3, tranco=1)
VEIC['misseis'] = misseis

# =====================================================================================
# BLINDADO (8 rodas, lâmina na frente para segurar a horda, canhãozinho automático)
# =====================================================================================
BL = dict(W=236, H=122, CX=100, CHAO=112, pivo=(100, 42), alt=92)
def blindado_rodas(fase):
    B = BL; q = Quadro(B['W'], B['H']); ch = B['CHAO']; g = fase / 4.0 * (2 * math.pi / 5)
    for k, x in enumerate((34, 68, 124, 158)): roda(q, (x, ch - 12.5), 12.5, g + k * .5, 'r%d' % k, aro=AREIA)
    return q

def blindado_corpo():
    B = BL; q = Quadro(B['W'], B['H']); ch = B['CHAO']
    # braços e lâmina da frente (atrás do casco no desenho: os braços saem de baixo dele)
    q.mancha(q.mlinha((176, ch - 30), (203, ch - 20), 1.8), FERRO, 1, 'bracos'); q.mancha(q.mlinha((178, ch - 44), (203, ch - 44), 1.6), FERRO, 1, 'bracos')
    casco = [(8, ch - 62), (12, ch - 69), (146, ch - 70), (186, ch - 48), (194, ch - 41), (184, ch - 22), (14, ch - 22), (8, ch - 32)]
    q.poligono(casco, AREIA, 'casco', tom=1); c_ = q.do('casco')
    q.pinta(c_ & (q.Y < ch - 67.4) & (q.X < 148), AREIA[2])
    q.pinta(c_ & q.mpoli([(146, ch - 70), (186, ch - 48), (194, ch - 41), (192.6, ch - 39.6), (184.6, ch - 45.6), (145, ch - 67.4)]), AREIA[2])
    q.pinta(c_ & (q.Y > ch - 45.4) & (q.Y < ch - 44.2) & (q.X < 186), AREIA[3])               # quina do meio do casco
    q.pinta(c_ & (q.Y >= ch - 44.2), mist(AREIA[1], AREIA[0], .45)); q.pinta(c_ & (q.Y > ch - 25), AREIA[0]); q.pinta(c_ & (q.X < 11.4), AREIA[0])
    manchas(q, ['casco'], AREIA_E, 9, dens=.34, tam=12, de=AREIA)
    # porta lateral atrás, com visor e maçaneta; seteiras e visores ao longo do casco
    q.pinta(c_ & (((np.abs(q.X - 20) < .55) | (np.abs(q.X - 46) < .55)) & (q.Y > ch - 64) & (q.Y < ch - 27)) , AREIA_E[0]); q.pinta(c_ & (np.abs(q.Y - (ch - 64)) < .55) & (q.X > 20) & (q.X < 46), AREIA_E[0])
    q.caixa((33, ch - 57), 0, -4.4, 4.4, -1.8, 1.8, VIDRO, 'visor0', tom=2); q.caixa((41.6, ch - 40), 0, -1.2, 1.2, -2.4, 2.4, FERRO, 'macaneta', tom=1)
    for k, x in enumerate((62, 88, 114)):
        q.caixa((x, ch - 58), 0, -5, 5, -2.0, 2.0, FERRO, 'visor%d' % (k + 1), tom=0); q.caixa((x, ch - 58), 0, -3.8, 3.8, -1.0, 1.0, VIDRO, 'visor%d' % (k + 1), tom=2)
        q.elipse((x, ch - 50), 2.2, 2.2, FERRO, 'seteira%d' % k); q.pinta(q.melipse((x, ch - 50), 1.0, 1.0), ESCURO)
    rebites(q, [(x, ch - 47.6) for x in range(52, 180, 9)] + [(x, ch - 66) for x in range(18, 144, 12)], AREIA[3], 'casco')
    # visor do motorista na frente inclinada + farol com grade
    q.poligono([(152, ch - 63), (164, ch - 56.4), (162, ch - 53), (150, ch - 59.6)], VIDRO, 'parabrisa', tom=1); q.pinta(q.do('parabrisa') & q.mlinha((153, ch - 61), (161, ch - 56.6), .5), VIDRO[3])
    q.caixa((180, ch - 44.6), rad(42), -3.2, 3.2, -3.4, 1.0, FERRO, 'farol', tom=1); q.elipse((181.6, ch - 45.6), 1.9, 1.9, FAROL, 'farol', emis=True)
    # tralha: lona enrolada e caixas no teto, galões atrás, pá e picareta, cabo de aço, escapamento
    q.capsula((20, ch - 73.6), (44, ch - 73.6), 3.8, 3.8, LONA, 'lona', fino=False)
    for x in (27, 37): q.pinta(q.do('lona') & (np.abs(q.X - x) < .6), LONA[0])
    q.caixa((58, ch - 74), 0, -8, 8, -4, 4, D.OLIVA, 'caixote'); q.caixa((58, ch - 74), 0, -1.2, 1.2, -1.4, 1.4, LATAO, 'caixote', tom=2)
    for i, x in enumerate((1.5, 9.5)):
        q.caixa((x + 3.6, ch - 48), 0, -3.4, 3.4, -5.6, 6, [S.TANQUE, D.OLIVA][i], 'galao%d' % i); q.caixa((x + 3.2, ch - 54.6), 0, -1.4, 1.4, -1.2, 0, FERRO, 'galao%d' % i, tom=1)
    q.mancha(q.mlinha((56, ch - 36), (84, ch - 36), .9), MAD, 1, 'pa'); q.poligono([(84, ch - 39.4), (92, ch - 38.8), (93.6, ch - 36), (92, ch - 33.2), (84, ch - 32.6)], ACO, 'pa', tom=1)
    q.mancha(q.mlinha((100, ch - 34), (128, ch - 34), .9), MAD, 1, 'picareta'); q.mancha(q.mlinha((127, ch - 39), (131, ch - 29), 1.1), FERRO, 2, 'picareta')
    q.caixa((148, ch - 31), 0, -16, 14, -2.6, 2.6, FERRO, 'escape', tom=1); q.pinta(q.do('escape') & (q.Y < ch - 32), FERRO[2])
    for x in range(134, 162, 4): q.pinta(q.do('escape') & (np.abs(q.X - x) < .5), FERRO[0])
    numero(q, '21', (126, ch - 62.5), 1.5, (64, 50, 30), 'casco')
    q.mancha(q.mlinha((14, ch - 69), (9, ch - 116), .5), FERRO, 2, 'antena'); q.mancha(q.mlinha((136, ch - 70), (140, ch - 104), .5), FERRO, 2, 'antena2')
    # lâmina: chapa grossa com faixas de aviso e dentes embaixo
    lam = [(204, ch - 62), (211, ch - 62), (216, ch - 12), (220, ch - 3), (208, ch - 3), (203, ch - 12)]
    q.poligono(lam, ACO, 'lamina', tom=1); l_ = q.do('lamina')
    for k in range(7): q.pinta(l_ & q.mpoli([(200, ch - 56 + k * 9), (222, ch - 64 + k * 9), (222, ch - 59.6 + k * 9), (200, ch - 51.6 + k * 9)]) & (q.Y < ch - 13), AVISO[1] if k % 2 == 0 else ESCURO)
    q.pinta(l_ & (q.X < 205.6) & (q.Y < ch - 12), ACO[3]); q.pinta(l_ & (q.Y > ch - 12), FERRO[1]); q.pinta(l_ & (q.Y > ch - 5), FERRO[0])
    rebites(q, [(207.6, ch - 59.6), (210.4, ch - 15.4), (207, ch - 37)], ACO[3], 'lamina')
    q.tinge(c_ & (q.Y > ch - 28) & (np.mod(q.X * 5.3 + q.Y * 2.9, 5.0) < 2.0), TERRA[1], .4)
    return q

def blindado_arma():
    B = BL; q = Quadro(B['W'], B['H']); px, py = B['pivo']
    def P(x, y): return (px + x, py + y)
    cy = -9.0
    q.capsula(P(20, cy), P(62, cy), 2.0, 1.8, FERRO, 'cano', fino=False)
    q.caixa(P(0, cy), 0, 22, 40, -3.2, 3.2, ACO, 'camisa')
    for u in (25, 29, 33, 37): q.caixa(P(u, cy), 0, 0, 1.8, -1.8, -.2, ACO, 'camisa', tom=0)
    q.caixa(P(0, cy), 0, 60, 67, -3.0, 3.0, FERRO, 'freio'); q.caixa(P(0, cy), 0, 62, 64, -1.6, 1.6, [ESCURO] * 4, 'freio', tom=0)
    torre = [P(-24, 0), P(-20, -15), P(12, -17), P(24, -11), P(28, 0)]
    q.poligono(torre, AREIA, 'torre', tom=1); t_ = q.do('torre')
    q.pinta(t_ & q.mpoli([P(-20, -15), P(12, -17), P(24, -11), P(22.6, -9.4), P(11.6, -14.6), P(-19, -12.6)]), AREIA[2]); q.pinta(t_ & (q.Y > py - 2.4), AREIA[0]); q.pinta(t_ & (q.X < px - 21), AREIA[0])
    manchas(q, ['torre'], AREIA_E, 4, dens=.5, tam=8, de=AREIA)
    rebites(q, [P(-17, -3.6), P(-6, -3.6), P(5, -3.6), P(16, -3.6)], AREIA[3], 'torre')
    q.caixa(P(-8, -19.5), 0, -7, 7, -4, 2.6, FERRO, 'mira'); q.caixa(P(-1.6, -19.8), 0, -1.4, 1.6, -2.6, 1.4, VIDRO, 'mira', tom=2, emis=True)      # mira eletrônica
    q.caixa(P(10, -1.5), 0, -4.4, 4.4, -8.6, -2.6, D.OLIVA, 'municao'); q.caixa(P(10, -6), 0, -3, 3, -1, .8, AVISO, 'municao', tom=1)
    for k in range(3): q.capsula(P(-23 - k * 1.4, -4 - k * 4), P(-30 - k * 1.4, -8 - k * 4), 1.8, 1.8, FERRO, 'fumigeno%d' % k, fino=False)
    q.caixa(P(0, 0), 0, -26, 30, -1.2, 1.4, [AREIA_E[0], AREIA_E[1], AREIA[1], AREIA[2]], 'anel', tom=1)
    q.boca = P(69, cy)
    return q

def blindado():
    a = blindado_arma()
    return dict(BL, rodas=[acaba(blindado_rodas(f)) for f in range(4)], corpo=acaba(blindado_corpo()), arma=acaba(a), boca=a.boca, coice=3, tranco=0)
VEIC['blindado'] = blindado


# =====================================================================================
# TORRETA DO CHÃO (automática: a mesma arma do muro num tripé, atrás de sacos de areia) e MINA
# =====================================================================================
TR = dict(W=128, H=78, CX=42, CHAO=72, pivo=(46, 30))
SACO = rampa('#4a4030', '#786a4c', '#a8976c', '#d6c79a')
def saco(q, c, rx, ry, g, k=0):
    q.elipse(c, rx, ry, SACO, g); m = q.do(g)
    q.pinta(m & (np.abs(q.X - (c[0] + rx * (.5 if k % 2 else -.45))) < .5) & (q.Y > c[1] - ry * .5), SACO[0])         # costura
    q.pinta(m & (q.Y > c[1] + ry * .45), SACO[0])

def torreta_base():
    T = TR; q = Quadro(T['W'], T['H']); ch = T['CHAO']; px, py = T['pivo']
    # caixote de munição e caixinha de controle (luz verde: está ligada)
    q.caixa((14, ch - 7), 0, -11, 11, -7, 7, MAD, 'caixote'); c_ = q.do('caixote'); q.pinta(c_ & (q.Y < ch - 12.4), MAD[2]); q.pinta(c_ & (q.Y > ch - 2), MAD[0])
    for x in (6, 22): q.pinta(c_ & (np.abs(q.X - x) < .6), MAD[0])
    q.caixa((14, ch - 7.4), 0, -5, 5, -2.2, 2.2, AVISO, 'caixote', tom=1); q.pinta(q.mcaixa((14, ch - 7.4), 0, -3.4, 3.4, -.6, .6), ESCURO)
    q.caixa((13, ch - 18), 0, -5, 5, -4, 4, ACO, 'controle'); q.caixa((11.4, ch - 18.6), 0, -1.4, 1.4, -1.4, 1.4, [(60, 240, 140)] * 4, 'controle', tom=3, emis=True)
    q.mancha(q.mlinha((16, ch - 22), (19, ch - 44), .5), FERRO, 2, 'antena')
    q.mancha(q.mlinha((18, ch - 16), (px - 6, py + 12), .6), FERRO, 0, 'cabo')
    # tripé: perna de lá (mais escura), duas de cá, coluna e garfo
    q.mancha(q.mlinha((px + 2, py + 13), (px + 9, ch - 1), 1.3), FERRO, 0, 'perna_l')
    q.mancha(q.mlinha((px, py + 13), (px - 17, ch - 1), 1.6), ACO, 1, 'perna1'); q.mancha(q.mlinha((px, py + 13), (px + 21, ch - 1), 1.6), ACO, 1, 'perna2')
    q.pinta(q.do('perna1') & q.mlinha((px - .6, py + 13), (px - 17.6, ch - 1), .6), ACO[3])
    for x in (px - 17, px + 21): q.caixa((x, ch - 1.2), 0, -3.4, 3.4, -1.2, 1.2, FERRO, 'pe%d' % x, tom=1)
    q.mancha(q.mlinha((px - 9, py + 27), (px + 11, py + 27), .8), FERRO, 1, 'trava')
    q.caixa((px, py + 9), 0, -3.2, 3.2, -1, 6, ACO, 'coluna', tom=1); q.caixa((px, py + 9), 0, -6, 6, -2.2, .6, AVISO, 'anel', tom=1)
    for x in (-5, -1, 3): q.caixa((px + x, py + 9), 0, 0, 1, -2.2, .6, [ESCURO] * 4, 'anel', tom=0)
    q.caixa((px, py), 0, -5.5, -3.2, -4, 7.4, ACO, 'garfo', tom=2); q.caixa((px, py), 0, -5.5, 5.5, 5.2, 7.4, ACO, 'garfo', tom=1)
    # sacos de areia na frente (duas fileiras e um por cima)
    for k, x in enumerate((70, 88, 106)): saco(q, (x, ch - 5), 10, 5.6, 'saco_a%d' % k, k)
    for k, x in enumerate((79, 97)): saco(q, (x, ch - 14), 10, 5.4, 'saco_b%d' % k, k + 1)
    saco(q, (60, ch - 4.4), 8, 5, 'saco_c', 1)
    return q

def torreta_arma(calor=0.0):
    from PIL import Image
    im, boca = D.torreta_arma(1.0, calor)                                                    # a mesma arma automática do muro, quase reta
    T = TR; fo = Image.new('RGBA', (T['W'], T['H']), (0, 0, 0, 0)); dx, dy = T['pivo'][0] - D.PIVO[0], T['pivo'][1] - D.PIVO[1]
    fo.alpha_composite(im.crop((max(0, -dx), max(0, -dy), min(im.width, T['W'] - dx), min(im.height, T['H'] - dy))), (max(0, dx), max(0, dy)))
    return fo, (boca[0] + dx, boca[1] + dy)

def mina():
    q = Quadro(28, 16); ch = 14
    q.elipse((14, ch - 1.6), 13, 2.6, TERRA, 'terra')                                         # montinho de terra revirada
    q.caixa((14, ch - 4.6), 0, -9, 9, -2.2, 2.4, D.OLIVA, 'corpo'); m = q.do('corpo'); q.pinta(m & (q.Y < ch - 5.6), D.OLIVA[2]); q.pinta(m & (q.Y > ch - 3.2), D.OLIVA[0])
    q.pinta(m & ((np.abs(q.X - 8) < .5) | (np.abs(q.X - 20) < .5)), D.OLIVA[0])
    q.caixa((14, ch - 7.6), 0, -6, 6, -1.2, .9, ACO, 'prato', tom=1); q.pinta(q.do('prato') & (q.Y < ch - 8), ACO[3])
    q.caixa((14, ch - 9.6), 0, -1.6, 1.6, -1.4, .9, FERRO, 'pino', tom=1); q.caixa((14, ch - 11.2), 0, -1, 1, -1, .6, LANT, 'luz', tom=3, emis=True)
    q.caixa((14, ch - 4.2), 0, -4, 4, -.8, .8, AVISO, 'corpo', tom=2)
    for x in (5.6, 23): q.pinta(q.melipse((x, ch - 2.2), 1.6, 1.0), TERRA[2])
    return acaba(q), (14, ch)

def torreta():
    b = acaba(torreta_base()); armas = []; boca = None
    for c in D_CALOR: im, boca = torreta_arma(c); armas.append(im)
    return dict(TR, base=b, armas=armas, boca=boca)
D_CALOR = [0.0, 0.4, 0.72, 1.0]


if __name__ == '__main__':
    import sys
    from PIL import Image
    ids = [i for i in (sys.argv[2:] or list(VEIC)) if i in VEIC]; K = int(__import__('os').environ.get('K', 3)); linhas = []
    for i in ids:
        V = VEIC[i](); W, H = V['W'], V['H']
        a = junta([V['rodas'][0], V['corpo'], V['arma']], W, H)
        dx = V['coice']; b = Image.new('RGBA', (W, H), (0, 0, 0, 0)); b.alpha_composite(V['rodas'][2]); b.alpha_composite(V['corpo'], (0, 0))
        arm = Image.new('RGBA', (W, H), (0, 0, 0, 0)); arm.paste(V['arma'], (-dx, 0)); b.alpha_composite(arm)
        sol = S.soldado('mira', 0, 'fuzil'); lin = Image.new('RGBA', (W * 2 + 90, H + 8), (126, 140, 150, 255))
        lin.alpha_composite(sol.crop(sol.getbbox()), (6, V['CHAO'] + 4 - (S.CHAO - sol.getbbox()[1])) if False else (6, 4 + V['CHAO'] - (sol.getbbox()[3] - sol.getbbox()[1]) - (S.H - sol.getbbox()[3]) + (S.H - S.CHAO)))
        lin.alpha_composite(a, (84, 4)); lin.alpha_composite(b, (84 + W + 4, 4)); linhas.append(lin)
    if not sys.argv[2:] or 'torreta' in sys.argv[2:]:
        T = torreta(); lin = Image.new('RGBA', (TR['W'] * 2 + 60, TR['H'] + 8), (126, 140, 150, 255))
        lin.alpha_composite(junta([T['base'], T['armas'][0]], TR['W'], TR['H']), (4, 4)); lin.alpha_composite(junta([T['base'], T['armas'][3]], TR['W'], TR['H']), (TR['W'] + 8, 4))
        lin.alpha_composite(mina()[0], (TR['W'] * 2 + 16, TR['H'] - 14)); linhas.append(lin)
    W = max(l.width for l in linhas); fo = Image.new('RGBA', (W, sum(l.height for l in linhas)), (126, 140, 150, 255)); y = 0
    for l in linhas: fo.alpha_composite(l, (0, y)); y += l.height
    fo.resize((fo.width * K, fo.height * K), Image.NEAREST).save(sys.argv[1]); print(sys.argv[1], fo.width * K, fo.height * K)
