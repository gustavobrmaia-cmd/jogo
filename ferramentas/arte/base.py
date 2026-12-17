# sprites v3 do estilo neo-noir: o dobro de resolução, muito mais detalhe; zumbis redesenhados por tipo
import math, random
from pincel import *
pi = math.pi
def P(T, m, R, nl=0, ns=0, luz=(0, -1), esf=None): return T.pinta(m, R, luz, nl, ns, False, esf)
def veste(T, m, R, camo=None, luz=(1, -1), n=2):  # tecido: base, camuflagem, sombra com pontilhado, luz
    T.cor(m, R[2])
    if camo is not None: T.manchas(m, R[1], camo, 7, 1.2, 2.4); T.manchas(m, R[3], camo + 1, 4, .9, 1.8)
    s1 = T.faixa(m, -luz[0], -luz[1], n); s2 = T.faixa(m, -luz[0], -luz[1], n * 2) & ~s1
    T.cor(s1, R[1]); T.xad(s2, R[1]); T.cor(T.faixa(m, luz[0], luz[1], 1), R[3]); return m
UNI = rampa(['#1c2a36', '#34543c', '#5c8a48', '#8cb85c', '#c4e088'])
COLETE = rampa(['#141c2a', '#26383e', '#3c5a5c', '#5f8780', '#96bca8'])
CAPA = rampa(['#1c2a36', '#32543a', '#56883f', '#86b858', '#c4e488'])
PELE = rampa(['#6a3444', '#b86e62', '#eab08a', '#fbd4ac', '#fff0dc'])
BOTA = rampa(['#0e0b18', '#1a1526', '#2a2238', '#4a3f5a', '#7a6f8a'])
ARMA = rampa(['#0c0c16', '#181a2a', '#2a2e44', '#50587a', '#8a94b4'])
MOCH = rampa(['#1c1522', '#3a2c33', '#5d4a40', '#86705a', '#b89c7a'])
LENCO = rampa(['#3a0f2a', '#7a1a34', '#c8323c', '#f0604a', '#ffa07a'])
ZPELE = rampa(['#1c2440', '#3a6e52', '#6cb864', '#a4e27c', '#dcfaa8'])
ZBRUTO = rampa(['#18203a', '#2f5258', '#56947a', '#8cce98', '#c8f0b8'])
TQ = rampa(['#141c28', '#2a4034', '#4c6e40', '#7a9c52', '#b8ce78'])
SACO = rampa(['#1c1530', '#4a3a55', '#7f6a70', '#b89a86', '#ecc9a0'])
CONC = rampa(['#1a1630', '#3a3550', '#5f5a78', '#8a86a0', '#bcb8cc'])
FOGO = [hexa(c) for c in ('#fffbe0', '#ffe45c', '#ffad2b', '#f26a1b')]
OLHO = hexa('#8dffb4'); NEON1 = hexa('#ff4fa3'); NEON2 = hexa('#5dffb0'); NEON3 = hexa('#4fd8ff'); JAN1 = hexa('#ffd27a'); JAN2 = hexa('#7ae8ff'); LAMP = hexa('#fff2b0'); GOSMA = hexa('#7dff9a'); LED = hexa('#ff3b4e'); BRASA = hexa('#ff7a3c')
EMISS = FOGO + [OLHO, NEON1, NEON2, NEON3, JAN1, JAN2, LAMP, GOSMA, LED, BRASA]
NOITE = (18, 12, 36); OSSO = hexa('#efe6cc'); OSSO2 = hexa('#a89a98'); SANG = hexa('#3f8a5a'); CARNE = hexa('#2a0c22'); CURA = hexa('#e4dcf0')
I = lambda v: int(round(v))

def clarao(T, x, y, g=1):
    for r, c in ((5 * g, FOGO[3]), (4 * g, FOGO[2]), (3 * g, FOGO[1]), (1.6 * g, FOGO[0])):
        T.cor(T.poli([(x - 1, y - r * .5), (x + r * 1.1, y - r), (x + r * .9, y - r * .3), (x + r * 2.4, y), (x + r * .9, y + r * .3), (x + r * 1.1, y + r), (x - 1, y + r * .5)]), c)
def pes(cx, f, amp, alt, gy=58, hy=38):
    a = 2 * pi * f; x = cx - amp * math.cos(a); l = alt * math.sin(a) if (f % 1) < .5 else 0
    return (x, gy - l), ((cx + x) / 2 + (2.4 if l > 0 else 1.0), (hy + gy) / 2 + .5 - l * .5)
def bota(T, a, B):
    ax, ay = a; P(T, T.poli([(ax - 2, ay), (ax + 2, ay), (ax + 6, ay + 2), (ax + 6, ay + 4), (ax - 2, ay + 4)]), B, nl=1)
    T.px(ax - 2, ay + 3.6, B[0], 8.4, .7); T.px(ax + 3, ay + 2, B[3], 2, .7); T.px(ax - 1.6, ay - .4, B[3], 3.4, .7)
    for d in (0, 1.2, 2.4): T.px(ax + .6 + d, ay + .8 + d * .5, B[4], .6, .6)
def perna(T, h, k, a, R, B, jo=None, camo=None):
    veste(T, T.capsula(h[0], h[1], k[0], k[1], 3.0, 2.6), R, camo, luz=(1, 0)); veste(T, T.capsula(k[0], k[1], a[0], a[1], 2.4, 2.0), R, None if camo is None else camo + 5, luz=(1, 0))
    T.cor(T.linha(k[0] - 2, k[1] + 1.2, k[0] - .4, k[1] + 2.2), R[0]); T.cor(T.linha(a[0] - 1.4, a[1] - 2.2, a[0] + 1.4, a[1] - 2.8), R[0])
    if jo: P(T, T.elipse(k[0] + .8, k[1], 2.3, 2.7), jo, nl=1, ns=1, luz=(1, -1)); T.px(k[0] + .2, k[1] - .4, jo[0], 1.6, .6)
    if B: bota(T, a, B)

def soldado(pose='mira', f=0.0, k=1.5, cores=None, arma=None, costas=None, capacete=None):
    G = globals(); UNI, COLETE, CAPA, LENCO, MOCH = cores or [G[n] for n in ('UNI', 'COLETE', 'CAPA', 'LENCO', 'MOCH')]
    T = TelaK(88, 66, k); by = 0; rc = -2 if pose == 'tiro' else 0
    K1, A1, K2, A2 = (26, 48), (23, 58), (37, 47), (38, 58)
    if pose == 'anda': (A1, K1), (A2, K2) = pes(29, f, 8, 4), pes(31, f + .5, 8, 4); by = -1 if abs(math.cos(2 * pi * f)) < .5 else 0
    ox, oy = 31 + rc, 23 + by + (4 if pose == 'recarga' else 0)
    perna(T, (32, 38 + by), K2, A2, escura(UNI), BOTA, escura(COLETE), 31)
    veste(T, T.capsula(36, 22 + by, 42, 27 + by, 2.1, 1.9), escura(UNI), 40); veste(T, T.capsula(42, 27 + by, ox + 18, oy + 4, 1.9, 1.6), escura(UNI), 41)
    if costas: costas(T, by, pose)
    else:
        T.cor(T.linha(22, 21 + by, 19, 4 + by), ARMA[2]); T.px(18.6, 3.4 + by, LED, .8, .8)
        m = veste(T, T.ret(17.5, 21 + by, 9.5, 14, 2), MOCH, luz=(1, -1)); T.px(17.5, 26.6 + by, MOCH[0], 9.5, .7); T.px(17.5, 27.3 + by, MOCH[3], 9.5, .6)
        P(T, T.ret(19.5, 29 + by, 5.5, 4.6, .6), MOCH, nl=1, ns=1); T.px(19.5, 30.4 + by, MOCH[0], 5.5, .6); T.px(22, 31 + by, ARMA[4], .7, .7)
        for x in (20, 24.4): T.px(x, 21 + by, COLETE[0], .8, 5.4); T.px(x, 23.4 + by, ARMA[4], .8, .7)
        P(T, T.elipse(18.6, 36.6 + by, 1.7, 2), ARMA, esf=(19.6, 35.4 + by, 2.5)); T.px(18.2, 34.2 + by, ARMA[1], .8, 1)
        P(T, T.capsula(18.6, 19.4 + by, 26, 19.4 + by, 2.1), COLETE, nl=1, ns=1); T.px(20, 17.4 + by, MOCH[1], .8, 4); T.px(24, 17.4 + by, MOCH[1], .8, 4)
    w = 1 if pose == 'anda' else 0
    lc = P(T, T.poli([(33, 19 + by), (25, 16 + by - w), (19, 18 + by + w), (16, 15.4 + by), (21.6, 21 + by), (32, 22 + by)]), escura(LENCO), nl=1); T.cor(T.linha(30, 20 + by, 21, 18.4 + by) & lc, LENCO[0])
    # tronco e colete
    m = veste(T, T.poli([(27, 21 + by), (38, 20 + by), (40, 27 + by), (37, 39 + by), (26, 39 + by), (25, 29 + by)]), UNI, 7, luz=(1, 0))
    v = T.poli([(28, 22 + by), (38, 21 + by), (40, 28 + by), (38, 35 + by), (27, 35 + by)]) & m; veste(T, v, COLETE, luz=(1, -1), n=1)
    for yy in (24.2, 26.4, 28.6): T.cor(v & T.fy(yy + by, yy + by + .7), COLETE[1])
    for xx in (30.4, 33, 35.6, 38): T.cor(v & T.fx(xx, xx + .6) & T.fy(23 + by, 29.6 + by), COLETE[1])
    for x in (28, 31.6, 35.2):
        P(T, T.ret(x, 30 + by, 3.2, 5, .6), COLETE, nl=1, ns=1); T.px(x, 31.6 + by, COLETE[0], 3.2, .6); T.px(x + 1.3, 32.6 + by, ARMA[4], .7, .7)
    P(T, T.elipse(39.4, 30.6 + by, 1.5, 1.7), escura(CAPA), esf=(40, 29.6 + by, 2)); T.px(39, 28.2 + by, ARMA[3], 1, 1); T.px(40.2, 28 + by, ARMA[4], .7, .7)
    T.px(26, 36 + by, BOTA[1], 11.6, 2); T.px(26, 36 + by, BOTA[3], 11.6, .6); T.px(33.6, 36 + by, ARMA[4], 1.8, 2); T.px(34.2, 36.6 + by, ARMA[1], .7, .7)
    P(T, T.elipse(26.4, 38.4 + by, 1.8, 2.3), escura(CAPA), esf=(27.4, 37 + by, 2.6)); T.px(26, 35.8 + by, ARMA[2], 1, 1)
    perna(T, (28, 38 + by), K1, A1, UNI, BOTA, COLETE, 13)
    hx_, hy_ = (28 + K1[0]) / 2 - .6, (38 + by + K1[1]) / 2
    P(T, T.ret(hx_ - 1.6, hy_ - 2.4, 3.6, 4.6, .6), UNI, nl=1, ns=1); T.px(hx_ - 1.6, hy_ - 1.2, UNI[0], 3.6, .6); T.px(hx_ - 3, hy_ - 3.4, BOTA[1], 6, .8)
    if arma: arma(T, ox, oy, pose)
    else:
        T.cor(T.linha(ox - 2, oy + 4.6, ox + 7, oy + 9) | T.linha(ox + 7, oy + 9, ox + 17, oy + 3.4), MOCH[1])
        P(T, T.poli([(ox - 4, oy + 1), (ox + 3, oy), (ox + 3, oy + 4), (ox - 4, oy + 5)]), ARMA, nl=1); T.px(ox - 4, oy + 1, ARMA[0], .8, 4); T.px(ox - 2, oy + 2.4, ARMA[0], 3, .6)
        T.px(ox + 3, oy, ARMA[2], 11, 4); T.px(ox + 3, oy, ARMA[3], 11, .7); T.px(ox + 7, oy + 1.6, ARMA[0], 3, 1); T.px(ox + 10.6, oy + 1.8, ARMA[4], .7, .7); T.px(ox + 3, oy + 3.4, ARMA[1], 11, .6)
        T.px(ox + 5, oy - 3, ARMA[1], 7, 2); T.px(ox + 5, oy - 3, ARMA[3], 7, .6); T.px(ox + 6, oy - 1, ARMA[0], 1, 1); T.px(ox + 10, oy - 1, ARMA[0], 1, 1); T.px(ox + 11.6, oy - 2.6, LED, .8, .8); T.px(ox + 5, oy - 2.6, hexa('#5ac8d8'), .7, 1)
        P(T, T.poli([(ox + 4, oy + 4), (ox + 7, oy + 4), (ox + 6, oy + 8), (ox + 3, oy + 8)]), ARMA, nl=1, luz=(1, 0))
        P(T, T.poli([(ox + 9, oy + 4), (ox + 12, oy + 4), (ox + 14, oy + 10), (ox + 11, oy + 10)]), escura(ARMA)); T.cor(T.linha(ox + 12, oy + 4, ox + 14, oy + 9.4), ARMA[3]); T.px(ox + 10.4, oy + 6, ARMA[2], 2, .6); T.px(ox + 11.2, oy + 8, ARMA[2], 2, .6)
        T.px(ox + 14, oy, ARMA[1], 10, 3); T.px(ox + 14, oy, ARMA[3], 10, .6)
        for x in range(10): T.px(ox + 14.4 + x, oy - .6, ARMA[2] if x % 2 else ARMA[0], .6, .6); T.px(ox + 14.6 + x, oy + 1.4, ARMA[0], .5, .8)
        T.px(ox + 24, oy + 1, ARMA[2], 7, 1); T.px(ox + 24, oy + .4, ARMA[3], 5, .6); T.px(ox + 28.6, oy - 1, ARMA[1], .8, 1.4); T.px(ox + 31, oy, ARMA[0], 3, 3); T.px(ox + 31, oy, ARMA[2], 3, .7); T.px(ox + 32, oy + 1.2, ARMA[3], .6, .6)
        P(T, T.elipse(ox + 18.4, oy + 3.6, 1.8, 1.5), escura(COLETE)); T.px(ox + 17.4, oy + 2.6, COLETE[2], 2.4, .6)
    # braço da frente
    veste(T, T.capsula(31, 23 + by, 31, 30 + by, 2.7, 2.4), UNI, 19, luz=(1, 0)); veste(T, T.capsula(31, 30 + by, ox + 5, oy + 6, 2.3, 2.0), UNI, 23, luz=(1, -1))
    T.cor(T.linha(29.4, 29 + by, 31, 30.4 + by) | T.linha(29, 27.6 + by, 30, 28.4 + by), UNI[0]); T.px(29, 21 + by, UNI[4], 4, .6)
    T.px(29.2, 23.6 + by, hexa('#e8b83a'), 2.6, .6); T.px(29.2, 25 + by, hexa('#e8b83a'), 2.6, .6); T.px(33.4, 28.4 + by, UNI[4], .7, 2)
    P(T, T.elipse(ox + 5.5, oy + 6, 2, 2), COLETE, nl=1); T.px(ox + 6, oy + 5, COLETE[0], .6, 2.4)
    # cabeça grande e redonda
    hy = by
    T.px(34.6, 17 + hy, PELE[1], 4, 3)
    lf = P(T, T.poli([(31.6, 18.6 + hy), (41, 17.8 + hy), (42, 21 + hy), (33, 22 + hy)]), LENCO, nl=1); T.cor(T.linha(34, 19.6 + hy, 40, 21 + hy) & lf, LENCO[1])
    fc = P(T, T.elipse(37, 11.6 + hy, 6.8, 6.8), PELE, esf=(40.4, 9 + hy, 9)); T.cor(fc & T.fy(0, 12 + hy), PELE[1]); T.cor(fc & T.fx(0, 32.6), PELE[1])
    T.cor(fc & T.fx(0, 33.4) & T.fy(10 + hy, 15.4 + hy), rampa('#4a2c1c')[1]); P(T, T.elipse(33.6, 13.8 + hy, 1.3, 1.8), PELE); T.px(33.4, 13.4 + hy, PELE[1], .7, 1.2)
    T.cor(T.elipse(40.2, 13.4 + hy, 1.3, 1.9), NOITE); T.px(40.3, 12.2 + hy, hexa('#ffffff'), .8, .8); T.px(38.6, 11 + hy, rampa('#4a2c1c')[1], 3.2, .7)
    T.px(43.4, 13.6 + hy, PELE[2], .9, 1.8); T.px(37.4, 15.4 + hy, hexa('#f58a80'), 2, 1); T.px(40.4, 16.4 + hy, PELE[0], 1.8, .6)
    if capacete: capacete(T, hy, CAPA)
    else:
        d = (T.elipse(36.6, 9.4 + hy, 8.4, 7.4) & T.fy(0, 10.4 + hy)) | T.ret(28.6, 8 + hy, 5, 5.4, 2); P(T, d, CAPA, esf=(41, 3 + hy, 10)); T.manchas(d & ~T.faixa(d, 0, -1, 2), CAPA[1], 3, 6, 1.3, 2.4); T.xad(T.faixa(d, -1, 1, 3) & ~T.faixa(d, -1, 1, 1), CAPA[0])
        T.px(28.4, 10.4 + hy, CAPA[0], 16.8, .9); T.px(44, 10.2 + hy, CAPA[1], 1.6, 1); T.px(29, 6.6 + hy, BOTA[1], 15, 1.6); T.px(29, 6.6 + hy, BOTA[3], 15, .5)
        P(T, T.ret(40, 4.4 + hy, 5.4, 4.2, 1.4), ARMA, nl=1); T.px(41, 5.4 + hy, hexa('#5ac8d8'), 3.4, 2.2); T.px(42, 5.4 + hy, hexa('#c8f4ff'), 1.2, .7)
    T.px(35.6, 11.2 + hy, BOTA[1], .7, 6.6); T.px(35.4, 17.2 + hy, ARMA[4], 1, .7)
    if pose == 'tiro' and not arma: clarao(T, ox + 35, oy + 1, 1.1); T.px(ox + 9, oy - 6, FOGO[1], 1.4, .8); T.px(ox + 7, oy - 8, FOGO[2], 1, .7)
    return T.img()

#            roupa      calça      cabelo
TIPOS = {'escritorio': ('#cdc6ea', '#3a4480', '#2a2038'), 'obra': ('#4a7ab4', '#44407a', '#4a2c1c'), 'punk': ('#3c2e5e', '#9a3a62', '#ff4a9a'),
         'medico': ('#d6e2ee', '#38a0a0', '#6a6a80'), 'capuz': ('#4a7ab4', '#3c3c62', '#2a2038')}
def zbraco(T, o, c, m, R, Z, bx=0):
    veste(T, T.capsula(o[0], o[1], c[0], c[1], 2.4, 2.1), R, luz=(1, -1), n=1)
    dx, dy = m[0] - c[0], m[1] - c[1]; L = math.hypot(dx, dy) or 1; ux, uy = dx / L, dy / L
    fa = P(T, T.capsula(c[0], c[1], m[0], m[1], 1.9, 1.5), Z, nl=1, ns=1, luz=(0, -1))
    for t in (.0, .35): T.px(c[0] + ux * t * 3 - .4, c[1] + uy * t * 3 + 1.2 + t, R[1], .8, 1.8 - t * 2)
    wx, wy = c[0] + dx * .5, c[1] + dy * .5; T.px(wx - .8, wy - 1.2, CURA, 1.6, 2.8); T.px(wx - .8, wy + .2, hexa('#a89ac0'), 1.6, .6)
    hx, hy = m[0] + ux * 1.4, m[1] + uy * 1.4; P(T, T.elipse(hx, hy, 2.1, 1.9), Z, nl=1, ns=1)
    for k, ang in enumerate((-.75, -.3, .15, .6)):
        a = math.atan2(uy, ux) + ang; ex, ey = hx + math.cos(a) * 4.4, hy + math.sin(a) * 4.4
        T.cor(T.linha(hx + math.cos(a) * 1.4, hy + math.sin(a) * 1.4, ex, ey), Z[3] if k % 2 == 0 else Z[2]); T.px(ex - .3, ey - .3, OSSO2, .6, .6)
def zperna(T, h, k, a, J, calcado, f2=1.0):
    P(T, T.capsula(k[0], k[1], a[0], a[1], 1.9, 1.5), ZPELE if f2 == 1 else escura(ZPELE), nl=1, ns=1, luz=(1, 0))
    veste(T, T.capsula(h[0], h[1], k[0], k[1], 2.7, 2.3), J, luz=(1, 0), n=1)
    mx, my = k[0] + (a[0] - k[0]) * .5, k[1] + (a[1] - k[1]) * .5
    veste(T, T.capsula(k[0], k[1], mx, my, 2.3, 2.1), J, luz=(1, 0), n=1)
    for d in (-1.6, 0, 1.4): T.px(mx + d, my + 1.2, J[1], .7, 1.4 + (d + 2) * .5)
    T.px(k[0] + .2, k[1] - 1, ZPELE[2], 1.8, 1.8); T.px(k[0] + .2, k[1] - 1.4, J[0], 2, .6)
    T.cor(T.linha(h[0] - 1.6, h[1] + 3, h[0] + 1, h[1] + 4.4), J[0])
    if calcado: bota(T, a, BOTA)
    else:
        ax, ay = a; Z = ZPELE if f2 == 1 else escura(ZPELE)
        P(T, T.poli([(ax - 1.6, ay + .6), (ax + 1.6, ay), (ax + 6.4, ay + 2.6), (ax + 6.4, ay + 4), (ax - 1.6, ay + 4)]), Z, nl=1)
        for d in (3.4, 4.6, 5.8): T.px(ax + d, ay + 3, Z[0], .5, 1)
def zumbi(f=0.0, bate=False, tipo='escritorio', k=1.5):
    T = TelaK(88, 66, k); c = TIPOS[tipo]; R = rampa(c[0]); J = rampa(c[1]); H = rampa(c[2]); Z = ZPELE
    by = -1 if abs(math.cos(2 * pi * f)) < .5 else 0; bx = 3 if bate else 0
    (A1, K1), (A2, K2) = pes(26, f, 6, 3), pes(30, f + .5, 6, 3)
    zperna(T, (30, 40 + by), (K2[0] + 2.4, K2[1]), A2, escura(J), False, .5)
    zbraco(T, (37, 25 + by), (45, 28.6 + by), (53 + bx, 23 + by - bx), escura(R), escura(Z))
    if tipo == 'medico': veste(T, T.poli([(24, 38 + by), (34, 38 + by), (33, 47 + by), (30, 45 + by), (28, 48 + by), (24.6, 46 + by)]), escura(R), n=1)
    # tronco curvado
    m = veste(T, T.poli([(24, 29 + by), (31, 22 + by), (39, 24 + by), (38.6, 32 + by), (35, 41 + by), (25, 41 + by), (22, 35 + by)]), R, luz=(1, -1))
    T.cor(T.linha(27, 29.6 + by, 30.4, 36 + by) & m, R[1]); T.cor(T.linha(26, 33 + by, 27.6, 39 + by) & m, R[1]); T.cor(T.linha(33, 25.6 + by, 35.6, 29 + by) & m, R[1]); T.cor(T.linha(28.6, 24.6 + by, 26, 28 + by) & m, R[3])
    for pts, tom in (([(25, 41), (27.4, 41), (26, 45.4)], 1), ([(29, 41), (31.6, 41), (31, 46.6)], 2), ([(33, 41), (35, 41), (34.6, 44.4)], 1)):
        T.cor(T.poli([(x, y + by) for x, y in pts]), R[tom])
    T.px(25, 39.2 + by, BOTA[1], 10.4, 1.6); T.px(25, 39.2 + by, BOTA[3], 10.4, .5); T.px(31, 39.2 + by, ARMA[4], 1.6, 1.6)
    # rasgo mostrando a barriga, com pontos
    cv = T.elipse(33.4, 32.4 + by, 3.2, 3.8) & m; T.cor(dil(cv) & m, R[0]); T.cor(cv, Z[2]); T.cor(T.faixa(cv, -1, 1, 1), Z[1]); T.cor(T.linha(31.6, 32.6 + by, 35.4, 32 + by) & cv, Z[0])
    for xx in (32.2, 33.4, 34.6): T.px(xx, 31.4 + by, Z[0], .6, 2.2)
    T.xad(T.elipse(27, 33.4 + by, 2.2, 2.8) & m, SANG); T.xad(T.elipse(34.6, 37.6 + by, 2.6, 2) & m, SANG)
    T.cor(T.poli([(33.6, 22.6 + by), (39, 24 + by), (38.4, 26.6 + by), (35, 25.6 + by)]), R[3]); T.cor(T.linha(35, 25.6 + by, 38.4, 26.6 + by), R[1])
    if tipo == 'escritorio':
        T.cor(T.linha(37.6, 26 + by, 39.6 + (1 if by else 0), 35 + by, max(2, I(1.4 * k))), LENCO[2]); T.cor(T.linha(38.4, 26 + by, 40.2 + (1 if by else 0), 35 + by), LENCO[1]); T.px(36.6, 25.2 + by, LENCO[3], 2, 1.2)
        T.px(27.6, 30 + by, R[1], 3, .6); T.px(27.6, 30.6 + by, R[3], 3, 2.4); T.px(28.2, 29.4 + by, NEON3 if 0 else hexa('#4a7ad8'), .6, 1.6)
    if tipo == 'obra':
        vv = T.poli([(25, 29.4 + by), (31, 23 + by), (36, 24 + by), (35.6, 32 + by), (33, 38.4 + by), (26, 38.4 + by), (23.4, 34 + by)]) & m & ~cv & ~dil(cv)
        T.cor(vv, hexa('#e8742a')); T.cor(T.faixa(vv, -1, 1, 2), hexa('#a8442a')); T.cor(vv & T.fy(30 + by, 31.4 + by), hexa('#e8e4a0')); T.cor(vv & T.fy(34.6 + by, 36 + by), hexa('#e8e4a0'))
    if tipo == 'punk':
        for x, y in ((26, 31), (28, 34), (30, 27), (36.6, 28), (26.6, 37), (30.6, 38)): T.px(x, y + by, ARMA[4], .7, .7)
        T.cor(T.linha(31, 23 + by, 33.6, 38 + by) & m & ~cv, ARMA[3])
    if tipo == 'medico':
        T.cor(T.linha(34.4, 26 + by, 31.6, 38 + by) & m & ~cv, R[1]); T.px(27.4, 29.6 + by, R[1], 3.4, 3); T.px(27.4, 29.6 + by, R[4], 3.4, .6); T.px(28, 28.4 + by, hexa('#4a7ad8'), .6, 1.4); T.px(29.2, 28.4 + by, hexa('#e8b83a'), .6, 1.4); T.xad(T.elipse(36, 30 + by, 2.4, 3) & m & ~cv, SANG)
    if tipo == 'capuz':
        T.cor(T.ret(27, 34 + by, 6.4, 4, 1) & m & ~cv, R[1]); T.cor(T.linha(36, 26 + by, 36.4, 31 + by) | T.linha(37.6, 26 + by, 38.2, 30 + by), hexa('#d8d0e8'))
    zperna(T, (27, 40 + by), (K1[0] + 2.4, K1[1]), A1, J, tipo in ('obra', 'punk', 'escritorio'))
    # cabeça grande e redonda
    hx, hy = 41, 14.6 + by; jw = 1.8 if bate else 0
    P(T, T.capsula(36.4, 23.4 + by, 39, 20.6 + by, 1.8, 1.6), escura(Z)); T.cor(T.linha(36.6, 22 + by, 38.4, 20.4 + by), Z[0])
    if tipo == 'capuz': hd = T.elipse(hx - 2.4, hy + .6, 9.2, 9) | T.poli([(32, 20 + by), (36.6, 26 + by), (40, 23.6 + by), (36, 18 + by)]); P(T, hd, R, esf=(hx + 3, hy - 8, 13)); T.xad(T.faixa(hd, -1, 1, 4), R[0]); T.cor(T.faixa(hd, -1, 1, 1), R[0])
    P(T, T.elipse(hx + 3.4, hy + 4.6 + jw * .6, 4, 3), Z, ns=1)
    cr = P(T, T.elipse(hx, hy, 7.2, 7), Z, esf=(hx + 3.6, hy - 5, 10)); T.xad(T.faixa(cr, -1, 1, 4) & ~T.faixa(cr, -1, 1, 2), Z[1])
    P(T, T.elipse(hx - 6, hy + 1.4, 1.3, 2), escura(Z)); T.px(hx - 6.2, hy + 1, Z[0], .7, 1.2)
    T.cor(T.elipse(hx + 2.6, hy - 1.2, 3.3, 3.3) & cr, Z[0]); T.cor(T.elipse(hx + 2.6, hy - 1.2, 2.6, 2.6), OLHO); T.px(hx + 3.2, hy - 1.6, NOITE, 1.3, 1.3); T.px(hx + 1.4, hy - 2.6, hexa('#ffffff'), .7, .7)
    T.cor(T.elipse(hx + 6.2, hy - 1.8, 2, 2.2) & cr, Z[0]); T.cor(T.elipse(hx + 6.2, hy - 1.8, 1.4, 1.6) & cr, OLHO); T.px(hx + 6.4, hy - 1.6, NOITE, .7, .7)
    T.cor(T.linha(hx - .4, hy - 5, hx + 5, hy - 4.2), Z[0]); T.px(hx + 6.6, hy + 1.2, Z[0], .7, .9)
    bo = T.poli([(hx + .4, hy + 2.6), (hx + 6.6, hy + 2), (hx + 6, hy + 5.4 + jw), (hx + 1.2, hy + 5.8 + jw)]); T.cor(dil(bo) & cr, Z[1]); T.cor(bo, hexa('#3a0f24'))
    for d in (.9, 2.2, 3.5, 4.8, 5.8): T.px(hx + d, hy + 2.6 - d * .08, OSSO, .8, 1.3)
    for d in (1.6, 3, 4.4): T.px(hx + d, hy + 4.6 + jw, OSSO, .8, 1)
    T.px(hx + 4.8, hy + 5.6 + jw, GOSMA, .7, 2.4 + (1.4 if bate else 0))
    T.px(hx - 3.6, hy + 2.6, Z[0], 3, .6)
    for d in (0, 1.2, 2.4): T.px(hx - 3.4 + d, hy + 2, Z[0], .6, 1.8)
    T.px(hx - 2, hy + 4.6, Z[1], 1.6, 1.2)
    if tipo in ('escritorio', 'medico', 'obra'):
        hc = (T.elipse(hx - .8, hy - 1.4, 7.6, 6.6) & T.fy(0, hy - 3.2)) | T.poli([(hx - 7.6, hy - 4), (hx - 4.6, hy - 4), (hx - 5.4, hy + 3.4), (hx - 7.8, hy + 1)])
        T.cor(hc, H[1]); T.cor(T.faixa(hc, 1, -1, 1), H[3]); T.cor(T.faixa(hc, -1, 1, 1), H[0])
        for x, l in ((hx - 4, 2.4), (hx - 1, 1.6), (hx + 1.6, 2.6), (hx + 4, 1.4)): T.px(x, hy - 3.4, H[1], .8, l)
        for x, l in ((hx - 3, 3), (hx, 2.2), (hx + 2.6, 3.2)): T.cor(T.poli([(x, hy - 6.4), (x + 1.6, hy - 6.4), (x + 1.4, hy - 6.6 - l)]), H[1])
    if tipo == 'obra':
        AMR = rampa('#f8c832'); cp = (T.elipse(hx - .4, hy - 3, 8.4, 6.6) & T.fy(0, hy - 2.6)) | T.ret(hx - 8.4, hy - 3.6, 19, 1.6, .5); P(T, cp, AMR, esf=(hx + 3, hy - 9, 10)); T.px(hx - 1, hy - 9.4, AMR[1], 1.4, 6); T.px(hx - 8.4, hy - 2.6, AMR[0], 19, .6); T.px(hx - 5, hy - 6, AMR[4], 2, .8)
    if tipo == 'punk':
        for i, (x, l) in enumerate(((hx - 6, 3), (hx - 4.2, 5.4), (hx - 2.2, 7), (hx - .2, 7.4), (hx + 1.8, 6), (hx + 3.6, 4))):
            T.cor(T.poli([(x, hy - 5.6), (x + 2.2, hy - 5.6), (x + .6, hy - 5.6 - l)]), H[2] if i % 2 else H[3]); T.px(x, hy - 6, H[1], 2.2, 1.2)
        T.px(hx - 6.2, hy + .4, ARMA[4], .8, .8); T.px(hx - 6.2, hy + 2, ARMA[4], .8, .8)
    if tipo == 'medico': T.px(hx + 1.4, hy + 6.6, hexa('#9adcd8'), 4.4, 2); T.px(hx - 3, hy + 3.6, hexa('#9adcd8'), 4.2, .6)
    # braço da frente
    zbraco(T, (34, 26 + by), (41, 33 + by), (50 + bx, 29.4 + by - bx), R, Z)
    return T.img()

def bruto(f=0.2, k=1.5):
    T = TelaK(130, 100, k); Z = ZBRUTO
    (A1, K1), (A2, K2) = pes(48, f, 7, 3, 88, 66), pes(56, f + .5, 7, 3, 88, 66); J = rampa('#2a2a4a')
    def pernao(h, kk, a, R, Zr):
        veste(T, T.capsula(h[0], h[1], kk[0], kk[1], 7, 6), R, luz=(1, 0), n=2); P(T, T.capsula(kk[0], kk[1], a[0], a[1], 5.5, 4.5), Zr, nl=1, ns=2, luz=(1, 0))
        for d in (-4, -1.6, 1, 3.4): T.cor(T.poli([(kk[0] + d, kk[1]), (kk[0] + d + 2.4, kk[1]), (kk[0] + d + 1, kk[1] + 4 + (d % 3))]), R[1])
        P(T, T.ret(a[0] - 5, a[1] + 2, 14, 6, 2), Zr, nl=1, ns=1)
        for d in (2, 5, 8): T.px(a[0] - 5 + d + 3, a[1] + 5.4, Zr[0], .6, 2.4)
    pernao((56, 64), K2, A2, escura(J), escura(Z))
    P(T, T.capsula(66, 34, 82, 54, 7, 6), escura(Z), nl=1, ns=2, luz=(1, -1)); P(T, T.capsula(82, 54, 92, 70, 6, 7), escura(Z), nl=1, ns=2, luz=(1, -1)); P(T, T.elipse(93, 73, 7, 6.4), escura(Z), esf=(96, 68, 9))
    for x, y in ((36, 21), (31, 28), (28, 37), (28, 47), (31, 56)):
        P(T, T.poli([(x + 2, y - 2), (x - 9, y - 5), (x + 3, y + 5)]), rampa(['#3a3048', '#7a7088', '#c8c0d8', '#ece6f4', '#ffffff']), nl=1, luz=(0, -1))
    t = T.elipse(52, 44, 22, 24) | T.elipse(44, 34, 16, 14); P(T, t, Z, esf=(64, 22, 34)); T.xad(T.faixa(t, -1, 1, 7) & ~T.faixa(t, -1, 1, 4), Z[1]); T.cor(T.faixa(t, -1, 1, 4), Z[1]); T.cor(T.faixa(t, -1, 1, 2), Z[0])
    for a, b in (((50, 28), (60, 34)), ((60, 34), (58, 44)), ((58, 44), (66, 50)), ((44, 40), (52, 48)), ((40, 30), (44, 40))):
        T.cor(T.linha(*a, *b) & t, GOSMA)
    T.cor(T.elipse(62, 40, 8, 5) & t, Z[3]); T.cor(T.linha(55, 44, 70, 42) & t, Z[1]); T.cor(T.linha(56, 36, 68, 35) & t, Z[1])
    sh = T.poli([(33, 52), (73, 50), (71, 68), (36, 68)]) & t; veste(T, sh, J, luz=(1, 0), n=2); T.cor(sh & T.fy(50, 53.6), BOTA[1]); T.px(52, 51, ARMA[4], 3, 2.6)
    for x in range(38, 70, 5): T.apaga(T.poli([(x, 69), (x + 1.2, 64.6 + (x % 3)), (x + 2.4, 69)]))
    T.cor(T.linha(42, 24, 54, 38, 1) & t, Z[0])
    for kk in range(5): T.cor(T.linha(43 + kk * 2.6, 27.6 + kk * 2.6, 46 + kk * 2.6, 25 + kk * 2.6), Z[0])
    T.xad(T.elipse(40, 46, 5, 6) & t, SANG)
    pernao((46, 64), K1, A1, J, Z)
    c = P(T, T.elipse(70, 24, 10.4, 10), Z, esf=(75, 16, 15)); T.xad(T.faixa(c, -1, 1, 5) & ~T.faixa(c, -1, 1, 2), Z[1])
    jw = P(T, T.poli([(64, 29), (81, 28), (81.6, 36), (78, 40), (66, 40)]), Z, nl=0, ns=1); T.cor(T.poli([(66.6, 31), (79.6, 30.2), (79, 36), (68, 36.6)]), hexa('#3a0f24'))
    for x in (67.4, 69.6, 71.8, 74, 76.2, 78): T.px(x, 30.6, OSSO, 1.2, 1.8)
    T.cor(T.poli([(68.4, 37), (70.2, 37), (69.4, 32)]), OSSO); T.cor(T.poli([(76.4, 37), (78.2, 37), (77.6, 32)]), OSSO); T.px(73, 36.4, GOSMA, .8, 5)
    T.cor(T.elipse(71, 21.6, 3.6, 3.4) & c, Z[0]); T.cor(T.elipse(71, 21.6, 2.8, 2.6), OLHO); T.px(71.6, 21.2, NOITE, 1.4, 1.4)
    T.cor(T.elipse(77.6, 21, 2.8, 2.8) & c, Z[0]); T.cor(T.elipse(77.6, 21, 2, 2), OLHO); T.px(78, 20.8, NOITE, 1, 1)
    T.cor(T.linha(66.6, 17.4, 74, 18.6) | T.linha(75.4, 18.6, 80, 17.6), Z[0]); T.px(62, 22, Z[0], 3, 1)
    for d in (0, 1.6, 3.2): T.px(63 + d, 14.4, Z[0], .7, 2.6)
    T.px(62.6, 15.4, Z[0], 5, .7)
    P(T, T.capsula(52, 32, 62, 54, 9, 7.5), Z, nl=2, ns=3, luz=(1, -1)); P(T, T.capsula(62, 54, 74, 72, 7, 8.5), Z, nl=2, ns=3, luz=(1, -1))
    T.cor(T.linha(50, 34, 58, 50), GOSMA); T.cor(T.linha(58, 50, 66, 58), GOSMA); T.cor(T.linha(58, 50, 56, 58), GOSMA); T.cor(T.linha(60, 38, 66, 46), Z[1])
    P(T, T.ret(63, 61, 12, 4, 1), ARMA, nl=1, ns=1); T.px(64, 62, ARMA[4], 1, 1); T.px(71, 62, ARMA[4], 1, 1)
    for i in range(4): T.cor(T.elipse(62 - i * .6, 66.4 + i * 3, 1.6, 2) & ~T.elipse(62 - i * .6, 66.4 + i * 3, .8, 1.1), ARMA[3])
    fi = P(T, T.elipse(76, 76, 9, 8), Z, esf=(80, 70, 12))
    for kk in range(4): T.cor(T.linha(76 + kk * 2.4, 70 + kk * .6, 79 + kk * 2, 79 + kk * .4) & fi, Z[0])
    T.xad(T.elipse(79, 79, 5, 3.6) & fi, SANG)
    return T.img()

def tanque(tiro=False, k=1.68):
    T = TelaK(200, 72, k); R = TQ; rc = -3 if tiro else 0
    T.cor(T.linha(60, 0, 62, 14), ARMA[2]); T.px(59.4, 0, LED, 1.2, .8)
    e = T.poli([(8, 47), (150, 47), (162, 53), (155, 66), (14, 66), (4, 56)]); P(T, e, ARMA, nl=1, ns=1)
    T.cor(T.poli([(12, 50), (150, 50), (157, 54), (152, 63), (16, 63), (9, 56)]), ARMA[0])
    for x in range(10, 158, 3): T.cor(T.ret(x, 46, 1.4, 1.6) & e, ARMA[3]); T.cor(T.ret(x + 1, 65, 1.4, 1.6) & e, ARMA[1])
    for cx, cy, r in ((11, 54, 4.2), (155, 54, 4.6)):
        P(T, T.elipse(cx + .5, cy + .5, r, r), escura(R), esf=(cx + 2, cy - 2, r + 1)); T.px(cx, cy, R[0], 1.6, 1.6)
        for a in range(6): T.px(cx + .2 + 2.8 * math.cos(a * pi / 3), cy + .2 + 2.8 * math.sin(a * pi / 3), R[0], .6, .6)
    for cx in range(24, 146, 19):
        P(T, T.elipse(cx + .5, 57.5, 6.4, 6.4), R, esf=(cx + 3, 54, 7.5)); T.cor(T.elipse(cx + .5, 57.5, 4.6, 4.6) & ~T.elipse(cx + .5, 57.5, 3.8, 3.8), R[1]); T.cor(T.elipse(cx + .5, 57.5, 2.4, 2.4), R[1]); T.cor(T.elipse(cx + .5, 57.5, 1.4, 1.4), R[3])
        for a in range(8): T.px(cx + .2 + 3 * math.cos(a * pi / 4), 57.2 + 3 * math.sin(a * pi / 4), R[0], .6, .6)
        T.xad(T.elipse(cx + .5, 61.6, 5, 2.4), MOCH[1])
    for cx in range(34, 140, 19): P(T, T.elipse(cx + .5, 49.6, 1.8, 1.8), R, nl=1)
    c = T.poli([(4, 35), (134, 35), (166, 42), (160, 49), (8, 49), (2, 43)]); P(T, c, R, nl=1, ns=2)
    d = T.poli([(12, 29), (128, 29), (140, 35), (8, 35)]); P(T, d, R, nl=1, ns=1)
    topo = T.faixa(c | d, 0, -1, 2); T.manchas((c | d) & ~topo, R[1], 3, 16, 3, 7); T.manchas((c | d) & ~topo, R[0], 9, 5, 2, 4); T.cor(T.faixa(c | d, 0, -1, 1), R[3])
    T.cor(T.poli([(134, 36), (165, 43), (160, 48), (134, 48)]) & c, R[1]); T.cor(T.linha(134, 36, 134, 48) & c, R[0]); T.xad(T.poli([(140, 38), (163, 43), (160, 47), (140, 47)]) & c, R[0])
    sk = P(T, T.ret(14, 43, 116, 7), escura(R), nl=1, ns=1); T.xad(sk & T.fy(47.6, 50), MOCH[1])
    for x in range(14, 130, 20): T.px(x, 43, R[0], .7, 7); T.px(x + 1.6, 44.4, R[3], .7, .7); T.px(x + 18, 44.4, R[3], .7, .7); T.px(x + 1.6, 48, R[3], .7, .7)
    for x in range(14, 42, 2): T.px(x, 30.6, R[0], 1.2, .7); T.px(x, 32.2, R[0], 1.2, .7); T.px(x, 33.6, R[0], 1.2, .7)
    P(T, T.ret(-1, 38, 6, 4, 1), ARMA, nl=1); T.xad(T.ret(-1, 39, 3, 2), BRASA)
    P(T, T.ret(44, 24, 14, 6, 1), MOCH, nl=1, ns=1); T.px(50.6, 25, MOCH[0], .7, 5); T.px(46, 26.6, ARMA[4], .7, .7); P(T, T.capsula(96, 31.6, 122, 31.6, 1.6), MOCH, nl=1, ns=1); T.px(100, 30, ARMA[1], .8, 3.4); T.px(116, 30, ARMA[1], .8, 3.4)
    T.cor(T.linha(126, 38, 146, 40) | T.linha(146, 40, 152, 44), ARMA[3]); T.px(150, 40, LAMP, 3, 2); T.px(149, 39, ARMA[1], 5, 1)
    T.px(20, 37.6, hexa('#d8d0c0'), 1, 3.4); T.px(22, 37.6, hexa('#d8d0c0'), 2.4, .8); T.px(22, 40.2, hexa('#d8d0c0'), 2.4, .8); T.px(24, 37.6, hexa('#d8d0c0'), .8, 3.4); T.px(22, 37.6, hexa('#d8d0c0'), .8, 3.4); T.px(27, 37.6, hexa('#d8d0c0'), .8, 3.4); T.px(27, 37.6, hexa('#d8d0c0'), 2.6, .8); T.px(29, 37.6, hexa('#d8d0c0'), .8, 3.4)
    t = T.poli([(66, 13), (110, 13), (124, 19), (128, 29), (58, 29), (60, 19)]); P(T, t, R, esf=(104, 10, 40)); tt = T.faixa(t, 0, -1, 2); T.manchas(t & ~tt, R[1], 5, 7, 3, 6); T.cor(T.faixa(t, 0, -1, 1), R[4]); T.cor(T.faixa(t, 0, 1, 2), R[0]); T.xad(T.faixa(t, 0, 1, 4), R[0])
    T.cor(T.linha(92, 14, 94, 28) & t, R[0]); T.cor(T.linha(93, 14, 95, 28) & t, R[3])
    for x, y in ((62, 21), (62, 24.4)): P(T, T.ret(x, y, 4, 2.4, .6), ARMA, nl=1)
    for x, y in ((70, 16), (84, 16), (100, 16), (112, 20), (70, 26), (88, 26), (106, 26), (120, 26)): T.px(x, y, R[0], .7, .7); T.px(x + .6, y - .6, R[4], .6, .6)
    P(T, T.ret(76, 8, 14, 6, 2), escura(R), nl=1, ns=1); T.px(78, 10, JAN2, 3, 1); T.px(84, 10, R[0], 4, .7)
    T.px(82, 4, ARMA[2], 14, 2); T.px(82, 4, ARMA[4], 14, .6); T.px(84, 6, ARMA[1], 2, 3); T.px(80, 3, ARMA[1], 3, 4); T.px(96, 4.4, ARMA[0], 2, 1.2); P(T, T.ret(86, 6, 5, 3, .6), escura(MOCH), nl=1)
    P(T, T.ret(124, 17, 9, 11, 2), escura(R), nl=1, ns=2); T.px(126, 19, R[0], .7, 7); T.px(130, 19, R[0], .7, 7)
    b = P(T, T.ret(133 + rc, 20, 52, 4), R, nl=1, ns=1); P(T, T.ret(152 + rc, 19, 11, 6, 2), R, nl=1, ns=2); T.px(153 + rc, 19.6, R[0], .7, 5); T.px(161.6 + rc, 19.6, R[0], .7, 5)
    for x in (140, 146, 170, 178): T.px(x + rc, 20.6, R[1], .7, 3.4)
    P(T, T.ret(184 + rc, 18, 8, 8, 1), escura(R), nl=1, ns=2); T.px(186 + rc, 21, R[0], 2, 2); T.px(189 + rc, 21, R[0], 2, 2); T.px(184 + rc, 18, R[3], 8, .6)
    if tiro: clarao(T, 193 + rc, 22, 2.3)
    return T.img()

def saco(T, x, y):
    m = T.ret(x, y, 15, 9, 3); T.pinta(m, SACO, nl=1, ns=2); T.xad(T.faixa(m, 0, 1, 4) & ~T.faixa(m, 0, 1, 2), SACO[1]); T.px(x + 4, y + 5.6, SACO[1], 5, .7); T.px(x + 10, y + 2.6, SACO[1], 2, .7); T.px(x + 1.6, y + 3, SACO[0], .7, 3); T.px(x + 12, y + 1.6, SACO[4], 1.4, .6)
def sacos(n=(4, 3), k=1.5):
    T = TelaK(70, 30, k)
    for j, q in enumerate(n):
        for i in range(q): saco(T, 2 + j * 7 + i * 14, 20 - j * 8)
    return T.img()
def ninho(tiro=True, k=1.5):
    T = TelaK(110, 60, k)
    veste(T, T.poli([(20, 30), (32, 28), (36, 44), (20, 46)]), UNI, 4); P(T, T.ret(22, 30, 11, 9, 1), COLETE, nl=1, ns=1); T.px(22, 33, COLETE[1], 11, .7); T.px(22, 36, COLETE[1], 11, .7)
    fc = P(T, T.elipse(29.6, 22, 6.4, 6.4), PELE, esf=(33, 19.6, 9)); T.cor(fc & T.fy(0, 22.4), PELE[1]); T.cor(T.elipse(32.6, 23.6, 1.2, 1.8), NOITE); T.px(32.7, 22.6, hexa('#ffffff'), .8, .7); T.px(32.4, 26.6, PELE[0], 1.8, .6); T.px(30, 25.6, hexa('#f58a80'), 1.8, 1)
    d = (T.elipse(29.2, 20, 8, 7) & T.fy(0, 20.8)) | T.ret(21.6, 18.6, 5, 5.4, 2); P(T, d, CAPA, esf=(33, 13, 10)); T.manchas(d & ~T.faixa(d, 0, -1, 2), CAPA[1], 3, 5, 1.2, 2.4); T.px(21.4, 20.8, CAPA[0], 16, .9)
    veste(T, T.capsula(30, 32, 40, 34, 2.4, 2), UNI, 9); P(T, T.elipse(41, 34, 2, 2), COLETE, nl=1)
    T.cor(T.linha(50, 37, 44, 50, 2), ARMA[1]); T.cor(T.linha(50, 37, 58, 50, 2), ARMA[2]); T.cor(T.linha(50, 37, 51, 50, 1), ARMA[0])
    P(T, T.ret(40, 31, 20, 6, 1), ARMA, nl=1, ns=1); T.px(42, 29, ARMA[1], 5, 2); T.px(38, 32, ARMA[1], 3, 5); T.px(44, 33, ARMA[0], 6, 1); T.px(52, 33, ARMA[4], .7, .7); T.px(56, 32.4, ARMA[4], .7, .7)
    P(T, T.poli([(50, 20), (56, 20), (57, 31), (49, 31)]), escura(COLETE), nl=1, ns=1, luz=(1, -1)); T.px(51.6, 24, NOITE, 3, 1.4)
    P(T, T.ret(47, 37, 9, 8, 1), escura(MOCH), nl=1, ns=1); T.px(47, 40, MOCH[0], 9, .7)
    for i in range(5): T.px(50.4 + i * 1.2, 36.6 - i * .7, FOGO[1] if i % 2 else hexa('#c88a2a'), .8, 1.4)
    P(T, T.ret(60, 32, 22, 4), ARMA, nl=1, ns=1)
    for x in range(62, 81, 3): T.px(x, 33, ARMA[0], 1.2, 1.6)
    T.px(82, 33, hexa('#a8402a'), 5, 2); T.px(87, 33, BRASA, 6, 2); T.px(93, 33, FOGO[2], 4, 2); T.px(97, 32, ARMA[1], 2, 4); T.px(82, 32.4, ARMA[2], 15, .6)
    if tiro: clarao(T, 100, 34, 1.3)
    for j, q in enumerate((4, 3)):
        for i in range(q): saco(T, 26 + j * 7 + i * 14, 50 - j * 8)
    return T.img()
def arame(n=5, k=1.5):
    T = TelaK(26 + n * 12, 30, k); F = rampa(['#141226', '#2c2a44', '#555270', '#8a88a8', '#c8c6e0'])
    for i in range(n + 1):
        x = 8 + i * 12; T.cor(T.linha(x - 5, 28, x + 5, 8, 2), MOCH[1]); T.cor(T.linha(x + 5, 28, x - 5, 8, 2), MOCH[2]); T.cor(T.linha(x + 5.6, 28, x - 4.4, 8, 1), MOCH[3])
    for i in range(n * 2):
        x = 10 + i * 6; a = T.elipse(x, 15, 7, 9) & ~T.elipse(x, 15, 6.2, 8.2); T.cor(a, F[2] if i % 2 else F[1]); T.cor(a & T.fy(0, 10), F[4])
        for ang in (0.3, 1.2, 2.2, 3.1, 3.9, 4.8, 5.6): T.px(x + 6.6 * math.cos(ang) - .3, 15 + 8.6 * math.sin(ang) - .3, F[4], .7, .7)
    return T.img()
def mina(k=1.5):
    T = TelaK(16, 8, k); P(T, T.ret(2, 4, 12, 4, 2), ARMA, nl=1, ns=1); T.px(6, 2.6, ARMA[1], 4, 1.4); T.px(7.2, 1.4, LED, 1.6, 1.4); T.px(3.6, 5.4, ARMA[4], .7, .7); T.px(11.6, 5.4, ARMA[4], .7, .7); return T.img()
def barreira(n=3, k=1.5):
    T = TelaK(n * 24 + 4, 30, k); AM = hexa('#e8b83a')
    for i in range(n):
        x = 2 + i * 24; m = T.poli([(x + 5, 3), (x + 18, 3), (x + 20, 17), (x + 23, 28), (x, 28), (x + 3, 17)]); P(T, m, CONC, nl=1, ns=2); T.cor(T.faixa(m, 1, 0, 1), CONC[3]); T.xad(T.faixa(m, -1, 0, 4), CONC[1])
        fx_ = m & T.fy(9, 15); T.cor(fx_, hexa('#1a1630'))
        for kk in range(-20, 30, 8): T.cor(T.poli([(x + kk, 9), (x + kk + 4, 9), (x + kk + 8, 15), (x + kk + 4, 15)]) & fx_, AM)
        T.cor(T.linha(x + 8, 18, x + 11, 23) & m, CONC[0]); T.cor(T.linha(x + 11, 23, x + 9, 27) & m, CONC[0]); T.cor(T.linha(x + 15, 4, x + 13, 8) & m, CONC[0]); T.xad(T.elipse(x + 16, 22, 3, 4) & m, CONC[1])
        T.px(x + 6, 1, hexa('#8a4a3a'), .7, 2.4); T.px(x + 16, .4, hexa('#8a4a3a'), .7, 3)
    return T.img()
def carro(k=1.5):
    T = TelaK(100, 50, k); K = rampa('#4a3a6a')
    for cx in (22, 74): P(T, T.elipse(cx, 40, 7, 7), BOTA, esf=(cx + 2, 36, 8)); T.cor(T.elipse(cx, 40, 3.6, 3.6), ARMA[3]); T.cor(T.elipse(cx, 40, 2, 2), ARMA[1]); T.px(cx - .4, 39.6, ARMA[4], .8, .8)
    m = T.poli([(4, 26), (26, 24), (36, 12), (64, 12), (76, 24), (94, 27), (96, 38), (4, 38)]); P(T, m, K, nl=1, ns=2); T.xad(T.faixa(m, 0, 1, 5), K[1]); T.manchas(m & T.fy(26, 36), hexa('#6a3a3a'), 4, 6, 1, 2.4)
    for cx in (22, 74): T.cor((T.elipse(cx, 40, 9, 9) & ~T.elipse(cx, 40, 7.6, 7.6)) & m, K[0])
    T.cor(T.poli([(30, 23), (38, 14), (48, 14), (48, 23)]), NOITE); T.cor(T.poli([(51, 14), (62, 14), (71, 23), (51, 23)]), NOITE); T.cor(T.linha(52, 22, 60, 15) | T.linha(55, 22, 61, 17) | T.linha(33, 22, 39, 16), hexa('#6a5a9a')); T.px(49, 24, K[0], .8, 13); T.px(26, 24.6, K[0], .7, 13)
    T.px(92, 29, JAN1, 3, 3); T.px(5, 29, LED, 2, 3); T.px(56, 29.6, K[4], 4, .8); T.px(34, 29.6, K[4], 4, .8); T.px(4, 35, ARMA[2], 92, 1.4); T.px(4, 35, ARMA[4], 92, .5)
    for x, hgt in ((78, 16), (84, 22), (90, 13), (72, 9)):
        for kk, c in ((1, FOGO[3]), (.72, FOGO[2]), (.45, FOGO[1]), (.2, FOGO[0])):
            T.cor(T.poli([(x - 5 * kk, 26), (x - 2 * kk, 26 - hgt * kk * .6), (x + 1, 26 - hgt * kk), (x + 3 * kk, 26 - hgt * kk * .5), (x + 5 * kk, 26)]), c)
    return T.img()
def explosao(r=30):
    T = Tela(r * 4, r * 4); c = r * 2; rnd = random.Random(5)
    for k in range(18):
        a = rnd.random() * 2 * pi; d = r * (.8 + rnd.random() * .5); rr = r * (.2 + rnd.random() * .25); cc = hexa(rnd.choice(('#2a1a3a', '#3a2444', '#4a2c48')))
        m = T.elipse(c + d * math.cos(a), c + d * math.sin(a) * .8 - r * .2, rr, rr); T.cor(m, cc); T.cor(T.faixa(m, 1, -1, 1), hexa('#7a4a5a'))
    for rad, col, n in ((r * .95, FOGO[3], 11), (r * .72, FOGO[2], 9), (r * .5, FOGO[1], 7), (r * .28, FOGO[0], 5)):
        pts = [(c + rad * (1 + .32 * math.sin(i * 2.4 + rad)) * math.cos(i * 2 * pi / (n * 2)), c + rad * (1 + .32 * math.sin(i * 2.4 + rad)) * math.sin(i * 2 * pi / (n * 2))) for i in range(n * 2)]
        T.cor(T.poli(pts), col)
    for k in range(40):
        a = rnd.random() * 2 * pi; d = r * (1.0 + rnd.random() * .9); T.px(I(c + d * math.cos(a)), I(c + d * math.sin(a)), rnd.choice((FOGO[1], FOGO[2], BRASA, hexa('#2a1a3a'))), rnd.randint(1, 2), rnd.randint(1, 2))
    return T.img()

def ilumina(im, lado=1, rim=(255, 170, 110), f=1.0):
    a = np.array(im).astype(float); M = a[:, :, 3] > 0; rgb = a[:, :, :3]
    em = np.zeros_like(M)
    for c in EMISS: em |= (rgb == np.array(c)).all(2)
    esc = M & (~desl(M, lado, 0) | ~desl(M, 0, -1)) & ~em; rgb[esc] = rgb[esc] * .55 + np.array(NOITE) * .45
    lit = M & ~desl(M, -lado, 0) & ~em; rgb[lit] = rgb[lit] * (1 - .78 * f) + np.array(rim) * .78 * f
    top = M & ~desl(M, 0, 1) & ~lit & ~em; rgb[top] = rgb[top] * (1 - .38 * f) + np.array(rim) * .38 * f
    return Image.fromarray(a.astype(np.uint8), "RGBA")
