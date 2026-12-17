# A BASE: fábrica de processamento com prensa hidráulica, bunker em corte (salas), QG, torre de vigia, tendas, caixas,
# holofote, gerador, antena e o morteiro do comandante. Tudo em pixels (Tela), no mesmo estilo do resto.
import math, random
from math import pi
from base import *
from maquinas import ACO, AZC, MAD, TIJ, minerio, cabeca_s
from tropas import AMA, VM, LAR, AZ, BR
CAL = rampa(['#141c30', '#24344e', '#3a5478', '#5a7aa0', '#8aa8c8']); COL = rampa(['#4a1c10', '#a04414', '#f08a2c', '#ffb45a', '#ffe0a0'])
CN = rampa(['#0f2230', '#1c4450', '#2f6e74', '#4fa39a', '#8fd8c0']); LONA = rampa(['#18261e', '#2e4a30', '#4e7440', '#7a9c58', '#b4cc80'])
PAR = rampa(['#191430', '#262046', '#342c5c', '#463e74', '#5c5490'])
PRETO = hexa('#1a1426'); BRANCO = hexa('#ffffff')

def listras(T, m, c1=None, c2=PRETO, passo=4):   # faixa de perigo na diagonal
    T.cor(m, c1 or AMA[2]); T.cor(m & (((T.X + T.Y) // passo) % 2 == 0), c2)
def lingote(T, x, y, quente=0.0):   # barra de minério prensado (quente = acabou de sair da prensa)
    m = T.poli([(x - 6, y), (x - 4.5, y - 4), (x + 4.5, y - 4), (x + 6, y)])
    if quente > .5: T.cor(dil(m), FOGO[3]); T.cor(m, FOGO[1]); T.cor(m & T.fy(y - 4, y - 2), FOGO[0])
    else: P(T, m, AMA, nl=1, ns=1); T.px(x - 2, y - 3, BRANCO, 3, 1)
def caixote(T, x, y, w, h, R=MAD):
    m = T.ret(x, y, w, h); P(T, m, R); T.cor(T.ret(x, y, w, 2), R[3]); T.cor(T.ret(x, y + h - 2, w, 2), R[1]); T.cor(T.ret(x, y, 2, h), R[1]); T.cor(T.ret(x + w - 2, y, 2, h), R[3])
    T.cor(T.linha(x + 2, y + 2, x + w - 3, y + h - 3, 1), R[1]); T.cor(dil(m) & ~m, PRETO)
def barril(T, x, y, R, w=9, h=14):
    m = T.ret(x, y - h, w, h, 2); T.cor(dil(m) & ~m, PRETO); P(T, m, R, nl=2, ns=2, luz=(1, 0)); T.cor(m & T.fy(y - h + 3, y - h + 4), R[0]); T.cor(m & T.fy(y - 5, y - 4), R[0])
def operario(T, x, y, mao=None, vira=1):   # x = centro, y = pé; a mão vai até "mao" (alavanca)
    for dx in (-4, 1): P(T, T.ret(x + dx, y - 13, 4, 11, 1), CAL, nl=1, ns=1, luz=(1, 0)); P(T, T.ret(x + dx - 1, y - 3, 6, 3, 1), BOTA, nl=1)
    tr = T.ret(x - 7, y - 29, 14, 17, 3); T.cor(dil(tr) & ~tr, PRETO); P(T, tr, COL, nl=2, ns=2, luz=(1, 0)); T.cor(tr & T.fy(y - 22, y - 20), hexa('#fff3c0')); T.cor(tr & T.fy(y - 14, y - 12), COL[0])
    hx, hy = x + vira, y - 36
    fc = T.elipse(hx, hy, 7.5, 7.5); T.cor(dil(fc) & ~fc, PRETO); P(T, fc, PELE, esf=(hx + 3 * vira, hy - 3, 9))
    T.cor(T.ret(hx + 3 * vira - 1, hy - 1, 2, 4), NOITE); T.px(hx + 3 * vira, hy - 1, BRANCO, 1, 1); T.px(hx - 1 + vira, hy + 4, hexa('#f58a80'), 3, 1)
    cp = T.elipse(hx - vira, hy - 2, 9, 7.5) & T.fy(0, hy - 1); T.cor(dil(cp) & ~cp & T.fy(0, hy - 1), PRETO); P(T, cp, AMA, esf=(hx + 4 * vira, hy - 9, 10)); T.px(hx - 10 + 2 * vira, hy - 2, AMA[1], 20, 2); T.px(hx - 1, hy - 9, AMA[4], 3, 1)
    if mao:
        ox, oy = x + 4 * vira, y - 25; br = T.capsula(ox, oy, mao[0], mao[1], 3, 2.4); T.cor(dil(br) & ~br, PRETO); P(T, br, COL, nl=1); P(T, T.elipse(mao[0], mao[1], 2.6, 2.6), PELE)

# ---------- FÁBRICA: funil de minério -> esteira -> prensa hidráulica -> barras no carrinho ----------
def fabrica(t=0.0, quebrada=False):
    W, H = 152, 98; T = Tela(W, H); gy = H - 2; yb = gy - 22; cx = 71; D = 38.0
    desce = 0.0 if quebrada else max(0.0, 1 - abs(t - .5) / .19)
    # duto do teto e funil (esquerda)
    du = T.ret(11, 0, 18, 24); P(T, du, AZC, nl=2, ns=3, luz=(1, 0))
    for y in (6, 16): T.cor(du & T.fy(y, y + 2), AZC[1]); T.cor(du & T.fy(y + 2, y + 3), AZC[4])
    fu = T.poli([(2, 22), (38, 22), (38, 31), (29, yb - 11), (11, yb - 11), (2, 31)]); T.cor(dil(fu) & ~fu, PRETO); P(T, fu, ACO, nl=2, ns=3, luz=(1, 0))
    T.cor(fu & T.fy(22, 25), ACO[4]); T.cor(fu & T.fy(25, 26), ACO[0])
    jn = T.ret(9, 30, 22, 10, 2); T.cor(dil(jn), ACO[0]); T.cor(jn, hexa('#1c1432'))   # janela: o minério lá dentro
    for i, x in enumerate((13, 19, 25, 16, 22)): minerio(T, x + 1, 40 - (3 if i > 2 else 0), .7, i + 20)
    T.cor(T.ret(10, 30, 20, 1), hexa('#5ac8d8')); T.px(5, 27, ACO[0], 2, 2); T.px(33, 27, ACO[0], 2, 2); T.px(11, yb - 12, ACO[0], 18, 2)
    if not quebrada and t > .78: minerio(T, 15, yb - 11 + (t - .78) / .22 * 10, 1.3, 7)
    # plataforma, console com alavanca e o operário (atrás da esteira)
    T.px(88, gy - 11, ARMA[1], 40, 2); T.px(90, gy - 9, ARMA[0], 2, 9); T.px(124, gy - 9, ARMA[0], 2, 9)
    cs = T.ret(112, 62, 15, 16, 1); T.cor(dil(cs) & ~cs, PRETO); P(T, cs, escura(AZC), nl=1, ns=1, luz=(1, 0)); T.px(114, 65, NOITE if quebrada else JAN2, 11, 5)
    if not quebrada: T.px(115, 68, NEON2, 2, 2); T.px(118, 67, NEON2, 2, 3); T.px(121, 66, NEON2, 2, 4); T.px(114, 72, LED, 2, 2); T.px(118, 72, VM[3] if desce > .3 else VM[0], 2, 2)
    b = min(1.0, desce * 1.4); mao = (111 - 3 * b, 53 + 8 * b)
    if not quebrada:
        T.cor(T.linha(118, 63, mao[0], mao[1], 2), ACO[1]); P(T, T.elipse(mao[0], mao[1], 2.4, 2.4), VM)
        operario(T, 99, gy - 11, mao)
    # carrinho de mina com as barras prontas (direita)
    T.px(118, gy - 1, ACO[1], 34, 1)
    cr = T.poli([(124, gy - 17), (151, gy - 17), (148, gy - 5), (127, gy - 5)]); T.cor(dil(cr) & ~cr, PRETO); P(T, cr, escura(ACO), nl=1, ns=2); T.cor(cr & T.fy(gy - 17, gy - 15), ACO[3]); T.px(128, gy - 11, ACO[0], 20, 1)
    for x in (131, 144): r_ = T.elipse(x, gy - 3, 3, 3); T.cor(dil(r_), PRETO); P(T, r_, ACO, esf=(x + 1, gy - 4, 4)); T.px(x, gy - 3, PRETO, 1, 1)
    if not quebrada:
        for x, y in ((132, gy - 17), (143, gy - 17), (137, gy - 21)): lingote(T, x, y)
    # esteira
    es = T.ret(6, yb, 114, 6, 3); T.cor(dil(es) & ~es, PRETO); P(T, es, ARMA, nl=1, ns=1); mov = 0 if quebrada else (t * D) % 6
    for x in range(-6, 124, 6): T.cor(T.ret(x + mov + 6, yb + 2, 2, 3) & es, ARMA[0])
    T.cor(es & T.fy(yb, yb + 1), ARMA[4])
    for x in (9, 40, 102, 117): r_ = T.elipse(x, yb + 3, 3, 3); P(T, r_, ACO, esf=(x + 1, yb + 1.5, 4)); T.px(x, yb + 3, ACO[0], 1, 1)
    for x in (12, 38, 104, 114): T.px(x, yb + 7, ARMA[2], 3, gy - yb - 7); T.px(x, yb + 7, ARMA[4], 1, gy - yb - 7)
    T.px(8, gy - 2, ARMA[1], 110, 2)
    # minério (antes da prensa) e barras (depois)
    if not quebrada:
        for i in range(-1, 4):
            x = 14 + (i + t) * D
            if x < 14 or x > 128: continue
            if x > 119: lingote(T, x + 3, yb + (x - 119) * 1.2, 0)
            elif x < cx - .5: minerio(T, x, yb, 1.5, i + 7)
            else: lingote(T, x, yb, 1 if x < cx + 24 else 0)
    else:
        for x in (30, 52, 100): minerio(T, x, yb, 1.4, x)
    # prensa: mesa, colunas, travessa amarela, cilindro, haste e cabeça
    bd = T.ret(cx - 23, yb + 6, 46, gy - yb - 6, 1); T.cor(dil(bd) & ~bd, PRETO); P(T, bd, escura(ACO), nl=1, ns=1); listras(T, bd & T.fy(gy - 7, gy - 2)); T.px(cx - 19, yb + 9, ACO[0], 38, 1)
    for x in (cx - 24, cx + 18):
        c = T.ret(x, 18, 6, yb - 12); T.cor(dil(c) & ~c, PRETO); P(T, c, ACO, nl=1, ns=2, luz=(1, 0)); T.cor(c & T.fx(x + 3, x + 4), BRANCO)
        s_ = T.ret(x - 2, yb + 1, 10, 6, 1); T.cor(dil(s_) & ~s_, PRETO); P(T, s_, escura(ACO), nl=1)
    hb = yb - 4 - (1 - desce) * 22; ht = hb - 13
    if quebrada: hb = yb - 2; ht = hb - 13
    rm = T.ret(cx - 4, 22, 8, max(1, ht - 22)); T.cor(dil(rm) & ~rm, PRETO); P(T, rm, ACO, nl=2, ns=2, luz=(1, 0)); T.cor(rm & T.fx(cx + 1, cx + 2), BRANCO)
    if quebrada: hd = T.poli([(cx - 17, ht + 6), (cx + 11, ht - 4), (cx + 17, ht), (cx + 19, hb - 2), (cx - 15, hb + 2)])
    else: hd = T.poli([(cx - 14, ht), (cx + 14, ht), (cx + 18, ht + 4), (cx + 18, hb), (cx - 18, hb), (cx - 18, ht + 4)])
    T.cor(dil(hd) & ~hd, PRETO); P(T, hd, escura(ACO), nl=1, ns=2); T.cor(hd & T.fy(ht + 4, ht + 7), VM[2]); T.cor(hd & T.fy(ht + 4, ht + 5), VM[3]); T.cor(hd & T.fy(hb - 2, hb), PRETO)
    ch = T.ret(cx - 30, 8, 60, 15, 2); T.cor(dil(ch) & ~ch, PRETO); P(T, ch, AMA, nl=2, ns=2); listras(T, ch & T.fy(16, 21), AMA[3], PRETO, 4)
    for x in (cx - 26, cx - 9, cx + 7, cx + 24): T.px(x, 11, AMA[0], 2, 2); T.px(x, 11, AMA[4], 1, 1)
    ci = T.ret(cx - 10, 0, 20, 9, 1); T.cor(dil(ci) & ~ci & T.fy(0, 8), PRETO); P(T, ci, ACO, nl=1, ns=2, luz=(1, 0)); T.cor(ci & T.fx(cx + 4, cx + 6), BRANCO); T.px(cx - 10, 3, ACO[0], 20, 1)
    g_ = T.elipse(cx + 21, 4, 4, 4); T.cor(dil(g_), PRETO); T.cor(g_, BRANCO); T.cor(T.linha(cx + 21, 4, cx + (23 if desce > .3 else 19), 2, 1), VM[2])
    T.px(cx - 27, 5, PRETO, 6, 3); T.cor(T.ret(cx - 26, 2, 4, 4, 1), NOITE if quebrada else FOGO[2] if desce > 0 else COL[1])
    if desce > .9:   # bateu: clarão e faíscas
        T.px(cx - 17, yb - 5, FOGO[0], 35, 2)
        for a in range(14):
            d = 6 + (a % 4) * 5; s_ = 1 if a % 2 else -1; g2 = 2 if a % 3 == 0 else 1
            T.px(cx + s_ * (18 + d * (.4 + .6 * math.cos(a * .5) ** 2)), yb - 4 - d * abs(math.sin(a * .9 + .4)) * .9, FOGO[a % 3], g2, g2)
    if not quebrada and .55 < t < .95:   # vapor soltando depois da batida
        k2 = (t - .55) / .4
        for sx in (-1, 1):
            ex, ey = cx + sx * (35 + k2 * 5), 22 - k2 * 10; m = T.elipse(ex, ey, 3 + k2 * 3, 2 + k2 * 2)
            if k2 < .6: T.cor(m, hexa('#e4dcf4')); T.cor(T.elipse(ex + 1, ey + 1, 2 + k2 * 2, 1 + k2), hexa('#b8aed0'))
            else: T.xad(m, hexa('#e4dcf4'))
    if quebrada:
        for a_, b_ in (((cx - 20, 30), (cx - 12, 46)), ((cx + 22, 26), (cx + 14, 40))): T.cor(T.linha(a_[0], a_[1], b_[0], b_[1], 2), NOITE)
        for x, hgt in ((46, 18), (86, 24), (120, 14)):
            for kk, c in ((1, FOGO[3]), (.7, FOGO[2]), (.42, FOGO[1]), (.2, FOGO[0])): T.cor(T.poli([(x - 6 * kk, yb), (x - 2 * kk, yb - hgt * kk * .6), (x + 1, yb - hgt * kk), (x + 4 * kk, yb - hgt * kk * .5), (x + 6 * kk, yb)]), c)
    return T, (W / 2.0, gy)

def fab_vaga():   # lugar de fábrica ainda vazio: cavaletes e a planta da prensa
    T = Tela(124, 72); gy = 70
    for x in (6, 88):
        for dx in (1, 24): P(T, T.ret(x + dx, gy - 24, 3, 24), MAD, nl=1, luz=(1, 0))
        for y, h in ((gy - 22, 6), (gy - 11, 5)): m = T.ret(x - 1, y, 31, h); T.cor(dil(m) & ~m, PRETO); listras(T, m, AMA[2], PRETO, 4)
    T.px(60, gy - 20, MAD[1], 4, 20); pl = T.ret(40, gy - 58, 44, 40, 2); T.cor(dil(dil(pl)) & ~pl, PRETO); T.cor(pl, hexa('#1c2a5c'))
    for x in range(44, 84, 8): T.cor(pl & T.fx(x, x + 1), hexa('#24347a'))
    for y in range(gy - 54, gy - 18, 8): T.cor(pl & T.fy(y, y + 1), hexa('#24347a'))
    c = NEON3; T.px(48, gy - 52, c, 28, 4); T.px(50, gy - 48, c, 2, 20); T.px(72, gy - 48, c, 2, 20); T.px(60, gy - 48, c, 4, 6); T.px(54, gy - 42, c, 16, 5); T.px(48, gy - 28, c, 28, 3)
    caixote(T, 46, gy - 14, 14, 14); caixote(T, 64, gy - 11, 12, 11)
    return T, (62, gy)

# ---------- morteiro do comandante (quem atira é o jogador) ----------
def morteiro(tiro=False, k=1.5):
    T = TelaK(46, 40, k); gy = 38
    P(T, T.ret(14, gy - 3, 16, 3, 1), ARMA, nl=1); T.cor(T.linha(27, gy - 14, 34, gy - 1, 2), ARMA[1]); T.cor(T.linha(27, gy - 14, 22, gy - 1, 2), ARMA[2])
    tb = T.capsula(20, gy - 3, 31, gy - 24, 3, 2.8); T.cor(dil(tb) & ~tb, PRETO); P(T, tb, CAPA, nl=1, ns=1, luz=(-1, -1)); P(T, T.capsula(30.4, gy - 22.6, 31.6, gy - 25, 3.3, 3.3), ARMA, nl=1); T.px(24, gy - 12, CAPA[0], 4, 1)
    for x in (0, 13, 28): saco(T, x, gy - 9)
    saco(T, 7, gy - 16)
    if tiro: clarao(T, 33, gy - 29, 1.2)
    return T, (22, gy)

# ---------- construções da superfície ----------
def qg():
    W, H = 200, 108; T = Tela(W, H); gy = H - 2
    cp = T.poli([(4, gy), (12, 48), (188, 48), (196, gy)]); T.cor(dil(cp) & ~cp, PRETO); P(T, cp, CONC, nl=2, ns=3, luz=(1, 0))
    for y in range(58, gy, 11): T.cor(cp & T.fy(y, y + 1), CONC[1])
    for x in range(24, 190, 28): T.cor(cp & T.fx(x, x + 1), CONC[1])
    T.cor(cp & T.fy(48, 51), CONC[4]); T.cor(cp & T.fy(51, 52), CONC[0]); T.manchas(cp & T.fy(60, gy), CONC[1], 7, 9, 2, 5)
    an = T.ret(48, 20, 104, 30, 2); T.cor(dil(an) & ~an, PRETO); P(T, an, CONC, nl=2, ns=2, luz=(1, 0)); T.cor(an & T.fy(20, 23), CONC[4])
    jn = T.ret(56, 28, 88, 12, 1); T.cor(dil(jn), PRETO); T.cor(jn, JAN2); T.cor(jn & T.fy(28, 30), hexa('#d8fbff'))
    for x in range(67, 144, 11): T.cor(jn & T.fx(x, x + 1), PRETO)
    for x in (74, 96, 121): T.cor((T.elipse(x, 37, 3.5, 3.5) | T.ret(x - 4, 39, 9, 2)) & jn, hexa('#1e4a6a'))   # operadores lá dentro
    # portão de aço com faixa de perigo
    fr = T.ret(74, 58, 52, gy - 58, 1); T.cor(dil(fr) & ~fr, PRETO); P(T, fr, escura(CONC), nl=1); listras(T, T.ret(76, 60, 48, 6), AMA[2], PRETO, 4)
    pt = T.ret(79, 68, 42, gy - 68); P(T, pt, escura(ACO), nl=1, ns=1, luz=(1, 0))
    for y in range(72, gy, 5): T.cor(pt & T.fy(y, y + 1), ACO[0])
    T.cor(pt & T.fx(99, 101), PRETO); T.px(95, 84, AMA[3], 2, 4); T.px(103, 84, AMA[3], 2, 4)
    for x in (70, 128): T.px(x, 54, PRETO, 4, 4); T.px(x + 1, 55, LED, 2, 2)
    # seteiras acesas, placa verde e sacos
    for x in (20, 140):
        s_ = T.ret(x, 66, 40, 7, 1); T.cor(dil(s_), PRETO); T.cor(s_, JAN1); T.cor(s_ & T.fx(x + 12, x + 14), PRETO); T.cor(s_ & T.fx(x + 26, x + 28), PRETO)
    pv = T.ret(30, 80, 13, 13, 2); T.cor(dil(pv), PRETO); T.cor(pv, hexa('#2f9a5a')); T.px(35, 82, BRANCO, 3, 9); T.px(32, 85, BRANCO, 9, 3)
    for x in (2, 14, 170, 182): saco(T, x, gy - 9)
    saco(T, 8, gy - 17); saco(T, 176, gy - 17)
    # telhado: grade, radar, antena e holofote
    for x in range(14, 48, 6): T.px(x, 42, ACO[1], 1, 6)
    for x in range(154, 188, 6): T.px(x, 42, ACO[1], 1, 6)
    T.px(14, 42, ACO[3], 34, 1); T.px(154, 42, ACO[3], 34, 1)
    T.px(70, 8, ACO[1], 3, 12); ds = T.elipse(72, 7, 12, 6) & T.fy(4, 20); T.cor(dil(ds) & ~ds, PRETO); P(T, ds, BR, nl=1, ns=2); T.cor(T.linha(72, 8, 80, 1, 1), ACO[1]); T.px(80, 0, VM[2], 2, 2)
    T.px(132, 0, ACO[1], 2, 20); T.px(128, 6, ACO[1], 10, 1); T.px(129, 12, ACO[1], 8, 1); T.px(132, 0, BRASA, 2, 2)
    hl = T.ret(160, 28, 12, 9, 2); T.cor(dil(hl) & ~hl, PRETO); P(T, hl, ARMA, nl=1); T.px(170, 30, LAMP, 3, 5); T.px(165, 37, ACO[1], 2, 6)
    ar = T.ret(24, 34, 16, 9, 1); T.cor(dil(ar) & ~ar, PRETO); P(T, ar, AZC, nl=1, ns=1)
    for x in range(26, 39, 3): T.px(x, 36, AZC[0], 1, 5)
    return T, (W / 2.0, gy)

def torre():
    W, H = 62, 108; T = Tela(W, H); gy = H - 2
    for pts in ([(7, gy), (12, gy), (19, 44), (14, 44)], [(50, gy), (55, gy), (48, 44), (43, 44)]): m = T.poli(pts); T.cor(dil(m) & ~m, PRETO); P(T, m, MAD, nl=1, ns=1, luz=(1, 0))
    for a_, b_ in (((11, 92), (46, 64)), ((51, 92), (16, 64)), ((14, 62), (48, 46)), ((48, 62), (14, 46))): T.cor(T.linha(a_[0], a_[1], b_[0], b_[1], 2), MAD[1])
    for y in (62, 86): m = T.ret(10 if y > 70 else 14, y, 42 if y > 70 else 34, 3); P(T, m, MAD, nl=1)
    for x in (28, 34): T.px(x, 44, ACO[1], 1, gy - 44)
    for y in range(48, gy, 6): T.px(28, y, ACO[2], 7, 1)
    pf = T.ret(4, 40, 54, 5, 1); T.cor(dil(pf) & ~pf, PRETO); P(T, pf, escura(MAD), nl=1)
    cabeca_s(T, 24, 21)
    pp = T.ret(5, 26, 52, 14); T.cor(dil(pp) & ~pp, PRETO); P(T, pp, MAD, nl=1, ns=1)
    for x in range(12, 56, 8): T.cor(pp & T.fx(x, x + 1), MAD[1])
    ch = T.ret(22, 28, 18, 10); P(T, ch, AZC, nl=1, ns=1); T.px(24, 30, AZC[0], 2, 2); T.px(36, 34, AZC[0], 2, 2)
    for x in (7, 52): T.px(x, 10, MAD[1], 3, 16)
    tl = T.poli([(0, 12), (62, 12), (54, 3), (8, 3)]); T.cor(dil(tl) & ~tl, PRETO); P(T, tl, AZC, nl=1, ns=2)
    for x in range(6, 60, 6): T.cor(tl & T.fx(x, x + 1), AZC[1])
    hl = T.ret(40, 15, 13, 9, 2); T.cor(dil(hl) & ~hl, PRETO); P(T, hl, ARMA, nl=1); T.px(51, 17, LAMP, 3, 5)
    return T, (W / 2.0, gy)

def tenda():
    W, H = 92, 50; T = Tela(W, H); gy = H - 2
    T.cor(T.linha(24, 9, 1, gy, 1), SACO[3]); T.cor(T.linha(68, 9, 91, gy, 1), SACO[3])
    lo = T.poli([(6, gy), (24, 8), (68, 8), (86, gy)]); T.cor(dil(lo) & ~lo, PRETO); P(T, lo, LONA, nl=2, ns=3, luz=(1, 0)); T.manchas(lo, LONA[1], 5, 10, 2, 5); T.manchas(lo, LONA[3], 9, 5, 1.5, 3)
    T.cor(lo & T.fy(8, 10), LONA[4])
    for x in (32, 60): T.cor(T.linha(x, 9, x + (x - 46) * .5, gy, 1) & lo, LONA[0])
    ab = T.poli([(36, gy), (46, 18), (56, gy)]); T.cor(ab, hexa('#150e2a')); T.cor(T.poli([(40, gy), (46, 26), (50, gy)]), JAN1)
    T.cor(T.poli([(46, 18), (56, gy), (61, gy), (49, 18)]), LONA[1]); T.px(45, 5, MAD[1], 2, 14)
    return T, (W / 2.0, gy)

def caixas():
    T = Tela(70, 44); gy = 42
    barril(T, 46, gy - 6, VM); barril(T, 57, gy - 4, AZC)
    caixote(T, 2, gy - 17, 19, 17); caixote(T, 23, gy - 17, 19, 17); caixote(T, 12, gy - 33, 18, 16)
    am = T.ret(42, gy - 10, 18, 10, 1); T.cor(dil(am) & ~am, PRETO); P(T, am, LONA, nl=1, ns=1); T.px(42, gy - 7, AMA[2], 18, 2); T.px(49, gy - 10, PRETO, 4, 2)
    return T, (35, gy)

def holofote():
    T = Tela(26, 88); gy = 86
    T.px(11, 14, ACO[1], 3, gy - 14); T.px(11, 14, ACO[3], 1, gy - 14); T.px(6, gy - 3, ACO[0], 13, 3)
    for y in range(24, gy - 6, 12): T.px(9, y, ACO[0], 7, 1)
    hl = T.ret(1, 3, 24, 11, 2); T.cor(dil(hl) & ~hl, PRETO); P(T, hl, ARMA, nl=1); T.px(3, 5, LAMP, 9, 7); T.px(14, 5, LAMP, 9, 7); T.px(12, 5, PRETO, 2, 7)
    return T, (13, gy)

def gerador():
    T = Tela(52, 34); gy = 32
    T.px(34, 0, ACO[1], 4, 10); T.px(33, 0, ACO[0], 6, 2)
    cx_ = T.ret(2, 8, 40, 20, 2); T.cor(dil(cx_) & ~cx_, PRETO); P(T, cx_, AZC, nl=2, ns=2, luz=(1, 0))
    for x in range(6, 24, 3): T.px(x, 12, AZC[0], 1, 10)
    T.px(27, 12, PRETO, 11, 7); T.px(28, 13, NEON2, 3, 2); T.px(33, 13, LED, 2, 2); T.px(28, 16, JAN2, 8, 2); T.px(4, gy - 4, ARMA[1], 36, 4); T.px(8, gy - 2, PRETO, 4, 2); T.px(32, gy - 2, PRETO, 4, 2)
    lt = T.ret(44, gy - 12, 7, 12, 1); T.cor(dil(lt) & ~lt, PRETO); P(T, lt, VM, nl=1, ns=1, luz=(1, 0)); T.px(45, gy - 14, PRETO, 4, 2)
    return T, (26, gy)

def antena():
    T = Tela(30, 108); gy = 106
    T.cor(T.linha(5, gy, 13, 8, 2), ACO[1]); T.cor(T.linha(25, gy, 16, 8, 2), ACO[2])
    for i, y in enumerate(range(gy - 6, 14, -14)):
        k1 = (gy - y) / float(gy - 8); k2 = (gy - y + 14) / float(gy - 8); xa, xb = 5 + 8 * k1, 25 - 9 * k1; xc, xd = 5 + 8 * k2, 25 - 9 * k2
        T.cor(T.linha(xa, y, xb, y, 1), ACO[1]); T.cor(T.linha(xa, y, xd, y - 14, 1) if i % 2 else T.linha(xb, y, xc, y - 14, 1), ACO[0])
    T.px(14, 0, ACO[1], 2, 10); T.px(13, 0, BRASA, 4, 3)
    ds = T.elipse(22, 40, 6, 6); T.cor(dil(ds), PRETO); P(T, ds, BR, esf=(24, 38, 8)); T.px(22, 40, ACO[0], 2, 2)
    return T, (15, gy)

# ---------- BUNKER em corte: 8 salas de 150 (4 da base + 4 galpões de fábrica) ----------
def luminaria(C, x, y): C.px(x - 6, y, PRETO, 13, 3); C.px(x - 5, y + 3, LAMP, 11, 2)
def cone(C, x, y0, y1, dentro, larg=46, f=.13):
    for lg, ff in ((larg, f), (larg * .5, f * .8)):
        m = C.poli([(x - 5, y0), (x + 5, y0), (x + lg, y1), (x - lg, y1)]) & dentro
        C.a[m, :3] = (C.a[m, :3] * (1 - ff) + np.array(hexa('#ffe9a0')) * ff).astype(np.uint8)
def sala_gerador(C, x0, TETO, PISO):
    cab = C.ret(x0 + 108, PISO - 50, 30, 50, 1); C.cor(dil(cab) & ~cab, PRETO); P(C, cab, escura(AZC), nl=1, ns=1, luz=(1, 0))
    for i in range(3): g_ = C.elipse(x0 + 115 + i * 8, PISO - 42, 3, 3); C.cor(dil(g_), PRETO); C.cor(g_, BRANCO); C.px(x0 + 115 + i * 8, PISO - 44, VM[2], 1, 3)
    for i in range(8): C.px(x0 + 112 + (i % 4) * 6, PISO - 34 + (i // 4) * 5, (NEON2, LED, JAN2, NEON2, LED, NEON2, FOGO[2], NEON2)[i], 3, 2)
    C.px(x0 + 112, PISO - 22, PRETO, 22, 12); listras(C, C.ret(x0 + 113, PISO - 21, 20, 3), AMA[2], PRETO, 4)
    du = C.ret(x0 + 40, TETO, 12, 24); P(C, du, escura(ACO), nl=1, ns=2, luz=(1, 0))
    tb = C.ret(x0 + 18, PISO - 46, 78, 34, 12); C.cor(dil(tb) & ~tb, PRETO); P(C, tb, AZC, nl=3, ns=5)
    for x in range(x0 + 30, x0 + 90, 9): C.cor(tb & C.fx(x, x + 2), AZC[1]); C.cor(tb & C.fx(x + 2, x + 3), AZC[4])
    C.cor(tb & C.fy(PISO - 44, PISO - 42), AZC[4])
    r_ = C.elipse(x0 + 24, PISO - 29, 9, 13); C.cor(dil(r_) & ~r_, PRETO); P(C, r_, ACO, esf=(x0 + 27, PISO - 34, 14)); C.cor(C.elipse(x0 + 24, PISO - 29, 4, 6), ACO[0]); C.px(x0 + 23, PISO - 30, FOGO[1], 2, 3)
    pl = C.ret(x0 + 52, PISO - 38, 16, 14, 1); C.cor(pl, AMA[2]); C.cor(C.poli([(x0 + 61, PISO - 36), (x0 + 56, PISO - 30), (x0 + 60, PISO - 30), (x0 + 58, PISO - 26), (x0 + 64, PISO - 32), (x0 + 60, PISO - 32), (x0 + 63, PISO - 36)]), PRETO)
    for x in (x0 + 26, x0 + 84): b_ = C.ret(x, PISO - 12, 8, 12); P(C, b_, escura(ACO), nl=1, luz=(1, 0))
    listras(C, C.ret(x0 + 16, PISO - 3, 84, 3), AMA[2], PRETO, 4)
    C.cor(C.linha(x0 + 96, PISO - 26, x0 + 108, PISO - 16, 2), PRETO); C.cor(C.linha(x0 + 96, PISO - 22, x0 + 108, PISO - 10, 2), VM[1])
def sala_dormitorio(C, x0, TETO, PISO):
    COB = (LONA, VM, AZ)
    for n, bx in enumerate((x0 + 14, x0 + 62)):
        for x in (bx, bx + 40): C.px(x, PISO - 50, ACO[1], 3, 50); C.px(x, PISO - 50, ACO[3], 1, 50)
        for j, y in enumerate((PISO - 16, PISO - 40)):
            C.px(bx, y + 6, ACO[0], 43, 2); cl = C.ret(bx + 3, y, 37, 6, 2); P(C, cl, BR, nl=1, ns=1); cb = C.ret(bx + 14, y - 1, 26, 7, 2); P(C, cb, COB[(n + j) % 3], nl=1, ns=2)
            tv = C.ret(bx + 4, y - 3, 9, 5, 2); P(C, tv, BR, nl=1)
            if (n + j) % 2 == 0:   # alguém dormindo
                h = C.elipse(bx + 10, y - 5, 5, 5); C.cor(dil(h) & ~h, PRETO); P(C, h, PELE, esf=(bx + 12, y - 7, 6)); C.px(bx + 11, y - 5, NOITE, 3, 1); C.cor(C.elipse(bx + 8, y - 7, 5, 4) & C.fy(0, y - 6), CAPA[1])
        for y in range(PISO - 34, PISO - 16, 5): C.px(bx + 40, y, ACO[2], 5, 1)
    for i in range(3):
        ar = C.ret(x0 + 110 + i * 11, PISO - 46, 10, 46); C.cor(dil(ar) & ~ar, PRETO); P(C, ar, escura(AZC) if i != 1 else AZC, nl=1, ns=1, luz=(1, 0))
        for y in (PISO - 42, PISO - 40, PISO - 38): C.px(x0 + 112 + i * 11, y, PRETO, 6, 1)
        C.px(x0 + 117 + i * 11, PISO - 24, ACO[4], 1, 3)
    ps = C.ret(x0 + 112, TETO + 14, 22, 16); C.cor(dil(ps), PRETO); C.cor(ps, hexa('#e8dcc0')); C.cor(C.elipse(x0 + 123, TETO + 21, 5, 4), hexa('#3fd07a')); C.px(x0 + 116, TETO + 27, VM[2], 14, 1)
def sala_comando(C, x0, TETO, PISO):
    tl = C.ret(x0 + 22, TETO + 16, 66, 34, 2); C.cor(dil(dil(tl)) & ~tl, PRETO); C.cor(tl, hexa('#0e2a3a'))
    for x in range(x0 + 30, x0 + 88, 10): C.cor(tl & C.fx(x, x + 1), hexa('#143a4c'))
    for y in range(TETO + 22, TETO + 50, 8): C.cor(tl & C.fy(y, y + 1), hexa('#143a4c'))
    C.px(x0 + 26, TETO + 40, NEON2, 58, 1); C.px(x0 + 44, TETO + 22, NEON2, 3, 26); C.px(x0 + 66, TETO + 28, NEON2, 3, 20)   # as 3 muralhas no mapa
    for x, y in ((74, 30), (79, 36), (83, 27), (77, 43), (84, 40)): C.px(x0 + x, TETO + y, FOGO[3], 2, 2)
    for x, y in ((30, 32), (36, 44), (52, 34)): C.px(x0 + x, TETO + y, JAN2, 2, 2)
    for i, c in enumerate((JAN2, JAN1)):
        s_ = C.ret(x0 + 96, TETO + 16 + i * 18, 26, 14, 1); C.cor(dil(s_), PRETO); C.cor(s_, hexa('#122c44'))
        for j in range(5): hh = (4, 8, 5, 10, 7)[(j + i * 2) % 5]; C.px(x0 + 99 + j * 4, TETO + 28 + i * 18 - hh, c, 2, hh)
    rd = C.elipse(x0 + 134, TETO + 30, 10, 10); C.cor(dil(dil(rd)) & ~rd, PRETO); C.cor(rd, hexa('#0e3a2a')); C.cor(C.elipse(x0 + 134, TETO + 30, 6, 6) & ~C.elipse(x0 + 134, TETO + 30, 5, 5), hexa('#1f7a4a')); C.cor(C.linha(x0 + 134, TETO + 30, x0 + 141, TETO + 24, 1), NEON2); C.px(x0 + 129, TETO + 33, NEON2, 2, 2)
    for hx in (x0 + 40, x0 + 76, x0 + 112):
        enc = C.ret(hx - 8, PISO - 34, 16, 22, 3); C.cor(dil(enc) & ~enc, PRETO); P(C, enc, escura(ACO), nl=1)
        tr = C.ret(hx - 6, PISO - 26, 13, 16, 3); P(C, tr, UNI, nl=1, ns=2, luz=(1, 0)); cabeca_s(C, hx + 1, PISO - 31); C.px(hx - 6, PISO - 33, PRETO, 2, 6); C.px(hx - 6, PISO - 36, PRETO, 9, 1)
    ms = C.ret(x0 + 20, PISO - 16, 112, 4); C.cor(dil(ms) & ~ms, PRETO); P(C, ms, ACO, nl=1, ns=1)
    for x in (x0 + 24, x0 + 76, x0 + 126): C.px(x, PISO - 12, ACO[0], 3, 12)
    for x in (x0 + 48, x0 + 84, x0 + 120): C.px(x, PISO - 22, PRETO, 10, 6); C.px(x + 1, PISO - 21, JAN2, 8, 4)
    C.px(x0 + 28, PISO - 21, ARMA[2], 8, 5); C.px(x0 + 30, PISO - 26, ARMA[1], 1, 5); C.px(x0 + 29, PISO - 19, NEON2, 2, 1); C.px(x0 + 98, PISO - 19, BRANCO, 4, 3)
def sala_deposito(C, x0, TETO, PISO):
    for sx in (x0 + 12, x0 + 76):
        for x in (sx, sx + 50): C.px(x, PISO - 62, ACO[1], 3, 62); C.px(x, PISO - 62, ACO[3], 1, 62)
        for y in (PISO - 44, PISO - 23): C.px(sx, y, ACO[0], 53, 3); C.px(sx, y, ACO[2], 53, 1)
    caixote(C, x0 + 17, PISO - 15, 16, 15); caixote(C, x0 + 35, PISO - 13, 14, 13); barril(C, x0 + 51, PISO, VM, 9, 14)
    caixote(C, x0 + 17, PISO - 37, 13, 13, LONA); caixote(C, x0 + 32, PISO - 39, 15, 15); barril(C, x0 + 50, PISO - 23, AZC, 9, 13)
    for i in range(5): C.px(x0 + 18 + i * 8, PISO - 58, AMA[2], 4, 14); C.px(x0 + 18 + i * 8, PISO - 61, VM[2], 4, 3); C.px(x0 + 18 + i * 8, PISO - 58, AMA[4], 1, 14); C.px(x0 + 19 + i * 8, PISO - 63, VM[3], 2, 2)
    for i in range(4): am = C.ret(x0 + 81 + i * 11, PISO - 54, 10, 10, 1); P(C, am, LONA, nl=1, ns=1); C.px(x0 + 81 + i * 11, PISO - 51, AMA[2], 10, 2)
    for i in range(6): C.px(x0 + 82 + i * 7, PISO - 42, ARMA[1], 2, 19); C.px(x0 + 81 + i * 7, PISO - 30, MAD[2], 4, 7); C.px(x0 + 82 + i * 7, PISO - 42, ARMA[4], 1, 8)
    caixote(C, x0 + 82, PISO - 16, 20, 16); barril(C, x0 + 106, PISO, AZC, 10, 15); barril(C, x0 + 117, PISO, VM, 9, 13)
def sala_fabrica(C, x0, TETO, PISO, n):
    listras(C, C.ret(x0 + 8, PISO, 134, 3), AMA[2], PRETO, 4)
    pl = C.ret(x0 + 112, TETO + 16, 28, 14, 1); C.cor(dil(pl), PRETO); C.cor(pl, hexa('#2a2248')); minerio(C, x0 + 119, TETO + 27, .8, n); C.px(x0 + 125, TETO + 22, BRANCO, 4, 1); C.px(x0 + 127, TETO + 21, BRANCO, 1, 3); lingote(C, x0 + 134, TETO + 27)
    for i in range(n + 1): C.px(x0 + 12 + i * 5, TETO + 18, AMA[2], 3, 7)   # número do galpão em tracinhos
    C.px(x0 + 6, PISO - 2, ACO[1], 140, 1)

def bunker(SUBH=120, N=8, L=150):
    W = 15 + N * L + 15; H = SUBH; C = Tela(W, H); TETO = 14; PISO = H - 12; rnd = random.Random(11)
    C.cor(C.fy(3, H), CONC[1]); C.cor(C.fy(3, TETO), CONC[2]); C.cor(C.fy(3, 5), CONC[4]); C.cor(C.fy(TETO - 2, TETO), CONC[0])
    for x in range(6, W, 26): C.px(x, 8, CONC[1], 2, 2); C.px(x + 12, 6, CONC[3], 3, 1)
    for _ in range(30): x = rnd.randint(0, W - 12); C.cor(C.linha(x, rnd.randint(5, 11), x + rnd.randint(3, 9), rnd.randint(5, 11), 1), CONC[1])
    inn = C.fy(TETO, PISO) & C.fx(15, W - 15); C.cor(inn, PAR[1])
    for x in range(15, W - 15, 25): C.cor(inn & C.fx(x, x + 1), PAR[0])
    C.cor(inn & C.fy(PISO - 26, PISO), hexa('#1e1838')); C.cor(inn & C.fy(PISO - 29, PISO - 26), CN[1]); C.cor(inn & C.fy(PISO - 29, PISO - 28), CN[2])
    C.xad(inn & C.fy(TETO, TETO + 12), PAR[0]); C.cor(inn & C.fy(TETO, TETO + 3), PAR[0])
    for _ in range(60): x, y = rnd.randint(18, W - 24), rnd.randint(TETO + 14, PISO - 34); C.px(x, y, PAR[2] if rnd.random() < .6 else PAR[0], rnd.randint(2, 5), 1)
    C.cor(C.fy(PISO, PISO + 3), hexa('#6a5a8a')); C.cor(C.Y == PISO, hexa('#a898c8')); C.cor(C.fy(PISO + 3, H), CONC[0]); C.xad(C.fy(PISO + 3, PISO + 6), CONC[1])
    for x in range(10, W, 34): C.px(x, PISO + 8, CONC[1], 14, 1)
    salas = (sala_gerador, sala_dormitorio, sala_comando, sala_deposito)
    for k in range(N):
        x0 = 15 + k * L
        if k < 4: salas[k](C, x0, TETO, PISO)
        else: sala_fabrica(C, x0, TETO, PISO, k - 4)
    # canos e bandeja de cabos no teto
    cn = C.ret(15, TETO + 3, W - 30, 5); P(C, cn, CN, nl=1, ns=2)
    for x in range(40, W - 20, 50): j = C.ret(x, TETO + 2, 4, 7); P(C, j, CN, nl=1, ns=2)
    C.px(15, TETO + 10, VM[1], W - 30, 1); C.px(15, TETO + 12, PRETO, W - 30, 1)
    # paredes entre as salas, com a passagem aberta embaixo
    for k in range(1, N):
        X = 15 + k * L; pw = C.ret(X - 5, TETO, 10, PISO - TETO - 62); P(C, pw, CONC, nl=2, ns=2, luz=(1, 0)); vg = C.ret(X - 8, PISO - 66, 16, 6, 1); C.cor(dil(vg) & ~vg & inn, PRETO); listras(C, vg, AMA[2], PRETO, 4)
        C.px(X - 2, PISO - 60, PRETO, 4, 3); C.px(X - 1, PISO - 59, LED if k % 2 else NEON2, 2, 2)
    C.cor(C.fx(0, 15) & C.fy(3, H), CONC[1]); C.cor(C.fx(13, 15) & C.fy(TETO, PISO), CONC[0]); C.cor(C.fx(0, 2) & C.fy(3, H), CONC[0])
    pr = C.fx(W - 15, W) & C.fy(3, PISO - 64); C.cor(pr, CONC[2]); C.cor(C.fx(W - 15, W - 13) & C.fy(TETO, PISO - 64), CONC[0]); C.cor(C.fx(W - 2, W) & C.fy(3, PISO - 64), CONC[0])
    pt = C.ret(W - 13, PISO - 70, 11, 12); P(C, pt, escura(ACO), nl=1, ns=1); listras(C, C.ret(W - 15, PISO - 64, 15, 5), AMA[2], PRETO, 4)   # porta blindada levantada
    C.a[C.fx(W - 15, W) & C.fy(PISO - 59, PISO), 3] = 0   # vão por onde entram os escavadores
    im = brilho(C.img(), 4, .4); C2 = Tela(W, H); C2.a = np.array(im); dentro = C2.fy(TETO + 14, PISO) & C2.fx(15, W - 15)
    for k in range(N):
        for dx in (38, 112): x = 15 + k * L + dx; luminaria(C2, x, TETO + 9); cone(C2, x, TETO + 14, PISO, dentro)
    return brilho(C2.img(), 4, .35)

from cenario import brilho
if __name__ == "__main__":
    import sys
    pecas = [fabrica(0)[0].img(), fabrica(.375)[0].img(), fabrica(.5)[0].img(), fabrica(.75)[0].img(), fabrica(0, True)[0].img(), fab_vaga()[0].img(), morteiro(False)[0].img(), morteiro(True)[0].img(),
             qg()[0].img(), torre()[0].img(), tenda()[0].img(), caixas()[0].img(), holofote()[0].img(), gerador()[0].img(), antena()[0].img()]
    pecas = [ilumina(p) for p in pecas]
    bk = bunker(); W = 1240; folha = Image.new("RGBA", (W, 480), (60, 44, 100, 255)); x = y = 4; lin = 0
    for p in pecas:
        if x + p.width + 6 > W: x = 4; y += lin + 6; lin = 0
        folha.alpha_composite(p, (x, y)); x += p.width + 6; lin = max(lin, p.height)
    folha.alpha_composite(bk, (4, y + lin + 8)); folha.save(sys.argv[1]); print(folha.size, bk.size)
