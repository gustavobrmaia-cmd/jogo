# Veículos, defesas, muros, fábrica com prensa, suportes, projéteis e efeitos.
from base import *
from tropas import BR, VD, LAR, AZ, AMA, VM, ROX, cano, folha
ACO = rampa(['#1c2038', '#444c6c', '#7c88a8', '#b4c0d8', '#eef4ff']); AZC = rampa(['#141c30', '#2c4460', '#4c7494', '#7ca8c0', '#b8dce4']); AREIA = rampa(['#2a1c2c', '#5c4638', '#94784c', '#c4a868', '#ecd898'])
MAD = rampa(['#3a1c1c', '#6a3420', '#9c5828', '#c88238', '#eab060']); TIJ = rampa(['#2a1430', '#5a2a3c', '#96484a', '#c8705a', '#eca07a']); VIDRO = hexa('#5ac8d8')
def roda(T, cx, cy, r, R=BOTA, aro=ARMA):
    P(T, T.elipse(cx, cy, r, r), R, esf=(cx + r * .3, cy - r * .5, r * 1.2)); T.cor(T.elipse(cx, cy, r * .55, r * .55), aro[3]); T.cor(T.elipse(cx, cy, r * .32, r * .32), aro[1]); T.px(cx - .4, cy - .4, aro[4], .8, .8)
    for a in range(8): T.px(cx - .3 + r * .82 * math.cos(a * pi / 4 + .3), cy - .3 + r * .82 * math.sin(a * pi / 4 + .3), R[3], .7, .7)
def camo(T, m, R, s=3): tp = T.faixa(m, 0, -1, 2); T.manchas(m & ~tp, R[1], s, 9, 2, 5); T.manchas(m & ~tp, R[0], s + 6, 4, 1.4, 3)
def cabeca_s(T, x, y, CP=CAPA):  # cabeça de soldado pequena (motorista, artilheiro)
    fc = P(T, T.elipse(x, y, 5.4, 5.4), PELE, esf=(x + 3, y - 2, 7)); T.cor(fc & T.fy(0, y + .4), PELE[1]); T.cor(T.elipse(x + 2.6, y + 1.4, 1, 1.5), NOITE); T.px(x + 2.7, y + .6, hexa('#ffffff'), .7, .6); T.px(x + .4, y + 3, hexa('#f58a80'), 1.6, .8)
    d = (T.elipse(x - .4, y - 1.6, 6.8, 5.8) & T.fy(0, y - .8)) | T.ret(x - 6.6, y - 3, 4, 4.6, 1.6); P(T, d, CP, esf=(x + 3, y - 7, 8)); T.px(x - 6.8, y - .8, CP[0], 13.6, .8)

def jipe(tiro=False, k=1.5):
    T = TelaK(118, 66, k); R = TQ; rc = -1.4 if tiro else 0
    T.cor(T.linha(14, 34, 10, 6), ARMA[2]); T.px(9.6, 5, LED, .8, .8)
    P(T, T.elipse(7, 38, 6.4, 7.4), BOTA, esf=(9, 34, 8)); T.cor(T.elipse(7, 38, 3, 3.6), ARMA[2])
    # artilheiro de pé e metralhadora no arco
    veste(T, T.poli([(30, 22), (40, 21), (41, 36), (30, 36)]), UNI, 5); P(T, T.ret(31, 23, 9, 8, 1), COLETE, nl=1, ns=1); cabeca_s(T, 36, 15)
    T.px(26, 12, ARMA[2], 1.6, 24); T.px(26, 12, ARMA[2], 22, 1.6); T.px(26, 12, ARMA[4], 22, .5); T.px(47, 12, ARMA[1], 1.6, 12)
    veste(T, T.capsula(38, 25, 46, 21, 2.2, 1.9), UNI, 8)
    P(T, T.ret(44 + rc, 16, 14, 5.6, 1), ARMA, nl=1, ns=1); T.px(42 + rc, 17, ARMA[1], 3, 4); cano(T, 58 + rc, 17, 18, 2.6); T.px(76 + rc, 16.4, ARMA[0], 2.4, 3.8); P(T, T.ret(48 + rc, 21, 6, 5, 1), escura(CAPA), nl=1); T.px(50, 25, ARMA[1], 1.6, 6)
    for i in range(4): T.px(49 + rc + i * 1.3, 20.4, AMA[3] if i % 2 else hexa('#c88a2a'), .9, 1.4)
    if tiro: clarao(T, 79 + rc, 18.4, 1.3)
    # motorista e para-brisa
    cabeca_s(T, 62, 26); veste(T, T.poli([(57, 31), (67, 31), (68, 40), (56, 40)]), UNI, 3)
    T.cor(T.linha(74, 36, 80, 20, 2), ARMA[2]); T.cor(T.linha(75, 34, 79.6, 22), VIDRO); T.cor(T.linha(70, 36, 73, 33, 2), ARMA[1])
    m = T.poli([(10, 36), (26, 35), (30, 38), (52, 38), (56, 35), (76, 35), (104, 39), (110, 46), (108, 53), (12, 53), (8, 46)]); P(T, m, R, nl=1, ns=2); camo(T, m, R, 2); T.cor(T.faixa(m, 0, -1, 1), R[4])
    T.xad(T.faixa(m, 0, 1, 5) & ~T.faixa(m, 0, 1, 2), R[0]); T.px(56, 38, R[0], .8, 13); T.px(30, 39, R[0], .8, 12); T.px(34, 43, R[4], 3, .8); T.px(78, 38, R[0], .8, 14)
    for x in (84, 89, 94): T.px(x, 41, R[0], 3, .8); T.px(x, 43, R[0], 3, .8)
    T.px(105, 42, LAMP, 3, 3); T.px(104.4, 41.4, ARMA[1], 4.2, .8); P(T, T.ret(104, 49, 9, 3.4, 1), ARMA, nl=1); P(T, T.ret(14, 39, 7, 9, 1), VM, nl=1, ns=1); T.px(16, 41, VM[0], 3, .7); T.px(16.6, 37.6, ARMA[2], 2, 1.6)
    T.px(40, 44, hexa('#d8d0c0'), 1, 4); T.px(42.4, 44, hexa('#d8d0c0'), 2.6, .8); T.px(42.4, 47.2, hexa('#d8d0c0'), 2.6, .8); T.px(42.4, 44, hexa('#d8d0c0'), .8, 4); T.px(44.4, 44, hexa('#d8d0c0'), .8, 4)
    for cx in (28, 88): T.cor(T.elipse(cx, 54, 10.6, 10.6) & m, R[0]); roda(T, cx, 54, 8.6)
    return T, (56, 62.6)

def caminhao(tiro=False, k=1.5):
    T = TelaK(150, 84, k); R = AZC; ang = -.36; ca, sa = math.cos(ang), math.sin(ang); px0, py0 = 20, 50
    def rot(x, y): return (px0 + x * ca - y * sa, py0 + x * sa + y * ca)
    def caixa(pts): return T.poli([rot(*p) for p in pts])
    T.cor(T.linha(48, 52, 60, 34, 3), ARMA[2]); T.cor(T.linha(30, 54, 34, 48, 3), ARMA[1])
    if tiro:
        bx, by_ = rot(-6, -11)
        for r, c in ((1, hexa('#c8c0d8')), (.66, FOGO[2]), (.36, FOGO[0])): T.cor(T.elipse(bx - 6 * r, by_ + 2 * r, 9 * r, 6 * r), c)
    cx_ = caixa([(0, -20), (74, -20), (74, 0), (0, 0)]); P(T, cx_, R, nl=1, ns=2); camo(T, cx_, R, 5); T.cor(caixa([(0, -20), (74, -20), (74, -18.6), (0, -18.6)]), R[4])
    for j in range(3):
        y = -16.6 + j * 5.6; T.cor(caixa([(4, y + 3.6), (70, y + 3.6), (70, y + 4.4), (4, y + 4.4)]), R[0])
    fr = caixa([(74, -21), (78, -21), (78, 1), (74, 1)]); P(T, fr, escura(R), nl=1)
    for j in range(3):
        x, y = rot(76, -15.6 + j * 5.6)
        if not (tiro and j == 0): P(T, T.elipse(x + 1.6, y + .6, 3, 2.2), VM, esf=(x + 2.6, y - .4, 3.4)); T.px(x + 3.6, y + .2, VM[4], .8, .8)
        else: T.cor(T.elipse(x + .6, y + .6, 2.2, 2), NOITE); clarao(T, x + 2, y, 1.4)
    for x in (10, 40, 66): T.cor(caixa([(x, -20), (x + 1.4, -20), (x + 1.4, 0), (x, 0)]), R[0]); a_, b_ = rot(x + 2.2, -17); T.px(a_, b_, R[4], .7, .7)
    # chassi e cabine
    ch = T.poli([(6, 54), (104, 54), (104, 62), (8, 62)]); P(T, ch, ARMA, nl=1, ns=1)
    for x in range(12, 100, 9): T.px(x, 56, ARMA[0], 1, 4); T.px(x + 1.6, 57, ARMA[4], .7, .7)
    P(T, T.ret(8, 48, 16, 6, 1), escura(MOCH), nl=1, ns=1); P(T, T.ret(62, 47, 12, 7, 1), VM, nl=1, ns=1); T.px(62, 50, VM[0], 12, .7)
    cb = T.poli([(104, 36), (124, 36), (136, 46), (142, 50), (142, 64), (102, 64), (102, 40)]); P(T, cb, R, nl=1, ns=2); camo(T, cb & T.fy(48, 64), R, 8); T.cor(T.faixa(cb, 0, -1, 1), R[4])
    j = T.poli([(108, 39), (123, 39), (131, 46.6), (108, 46.6)]); T.cor(j, hexa('#1c3a4a')); T.cor(T.linha(110, 45, 118, 40) | T.linha(114, 45.6, 121, 41), VIDRO); T.cor(T.linha(124, 40.4, 130, 46), hexa('#c8f4ff'))
    T.px(106, 48.6, R[0], .8, 14); T.px(118, 52, R[4], 3, .8); T.px(138, 52, LAMP, 3.4, 3); T.px(137.4, 51.4, ARMA[1], 4.6, .8); P(T, T.ret(136, 60, 9, 4, 1), ARMA, nl=1); T.px(112, 33, ARMA[2], .8, 3); T.px(111.6, 32, LED, 1.4, 1)
    for x in (126, 130, 134): T.px(x, 56, R[0], .8, 4)
    for cx in (26, 46, 120): T.cor(T.elipse(cx, 66, 11, 11) & (ch | cb), NOITE); roda(T, cx, 66, 9)
    return T, (74, 75.6)

def blindado(tiro=False, k=1.5):
    T = TelaK(150, 74, k); R = AREIA; rc = -1.6 if tiro else 0
    T.cor(T.linha(40, 22, 36, 2), ARMA[2]); T.px(35.6, 1, LED, .8, .8)
    tr = T.poli([(58, 12), (84, 12), (92, 18), (94, 25), (54, 25), (55, 17)]); P(T, tr, R, esf=(86, 8, 30)); camo(T, tr, R, 2); T.cor(T.faixa(tr, 0, -1, 1), R[4]); T.px(62, 15.6, JAN2, 4, 1.4)
    cano(T, 92 + rc, 16.4, 30, 3, R); T.px(120 + rc, 15.6, R[0], 4, 4.6); T.px(120 + rc, 15.6, R[3], 4, .6); cano(T, 92 + rc, 20.4, 16, 1.8)
    if tiro: clarao(T, 125 + rc, 18, 1.6)
    P(T, T.ret(66, 7, 10, 5, 2), escura(R), nl=1, ns=1); T.px(74, 4.4, ARMA[2], 8, 1.6); T.px(72, 3.6, ARMA[1], 2.4, 3.6)
    c = T.poli([(8, 30), (18, 24), (112, 24), (132, 36), (140, 48), (132, 60), (14, 60), (6, 50)]); P(T, c, R, nl=1, ns=2); camo(T, c, R, 4); T.cor(T.faixa(c, 0, -1, 1), R[4]); T.xad(T.faixa(c, 0, 1, 6) & ~T.faixa(c, 0, 1, 2), R[0])
    T.cor(T.poli([(112, 25), (131, 36.4), (138, 48), (112, 48)]) & c, R[1]); T.cor(T.linha(112, 25, 112, 59) & c, R[0]); T.xad(T.poli([(116, 30), (130, 38), (136, 47), (116, 47)]) & c, R[0])
    for x in range(20, 108, 22):
        pl = T.ret(x, 29, 19, 15, 1); P(T, pl, R, nl=1, ns=1, luz=(1, -1)); T.px(x + 1.4, 30.4, R[4], .7, .7); T.px(x + 17, 30.4, R[4], .7, .7); T.px(x + 1.4, 42, R[0], .7, .7); T.px(x + 17, 42, R[0], .7, .7)
    for x in (30, 52, 74): T.px(x, 33, hexa('#1c3a4a'), 6, 2.4); T.px(x, 33, VIDRO, 6, .7)
    T.px(96, 32, R[0], 5, 9); T.px(97, 33, R[3], 3, .7); T.px(134, 44, LAMP, 3, 3); T.px(10, 40, LED, 2, 3)
    # lâmina da frente (segura a horda)
    lm = T.poli([(138, 26), (146, 30), (148, 62), (140, 66), (136, 60), (140, 46), (136, 32)]); P(T, lm, ACO, nl=1, ns=2, luz=(1, 0)); fx_ = lm & T.fy(38, 46); T.cor(fx_, NOITE)
    for kk in range(-8, 22, 6): T.cor(T.poli([(134 + kk, 38), (137 + kk, 38), (141 + kk, 46), (138 + kk, 46)]) & fx_, AMA[3])
    for y in (30, 52, 60): T.px(142, y, ACO[4], .8, .8)
    T.cor(T.linha(126, 44, 138, 40, 2), ARMA[2]); T.cor(T.linha(126, 54, 138, 56, 2), ARMA[2])
    for cx in (24, 50, 86, 112): T.cor(T.elipse(cx, 60, 11, 11) & c, NOITE); roda(T, cx, 60, 9)
    return T, (72, 69.6)

def tanque_q(tiro=False): T_img = tanque(tiro); return T_img

# ---------- muros (3 camadas x 3 estados) ----------
def muro(tipo=1, dano=0, k=1.5):
    W, H = 34, 84; T = TelaK(W, H, k); rnd = random.Random(tipo * 7 + 1); topo = 8
    if tipo == 1:   # sacos, tábuas e arame
        for i, x in enumerate((6, 14, 22)):
            h = (0, 10, 22)[dano] if i == 1 else (0, 4, 30)[dano] if i == 2 else (0, 0, 8)[dano]
            m = T.ret(x, topo + h, 6.4, H - 30 - h, .6); P(T, m, MAD, nl=1, ns=1, luz=(1, 0)); T.cor(T.linha(x + 3, topo + h + 3, x + 3.4, H - 26) & m, MAD[1]); T.px(x + 1, topo + h + 6, MAD[0], 1, 3); T.px(x + 4, H - 40, MAD[0], 1.2, 2)
            if h == 0: T.cor(T.poli([(x, topo), (x + 6.4, topo), (x + 3.2, topo - 5)]), MAD[3])
            else: T.cor(T.poli([(x, topo + h), (x + 2, topo + h - 2.4), (x + 3.4, topo + h), (x + 5, topo + h - 1.6), (x + 6.4, topo + h)]), MAD[2])
        for y in (24, 44): P(T, T.ret(4, y, 26, 3.4, .6), escura(MAD), nl=1); T.px(8, y + 1, ARMA[4], .8, .8); T.px(17, y + 1, ARMA[4], .8, .8); T.px(25, y + 1, ARMA[4], .8, .8)
        if dano < 2:
            for i in range(5): a = T.elipse(7 + i * 5, topo - 1, 3.6, 4.4) & ~T.elipse(7 + i * 5, topo - 1, 2.8, 3.6); T.cor(a, ACO[2]); T.cor(a & T.fy(0, topo - 3), ACO[4])
        for j in range(4 - dano):
            for i in range(3 if j % 2 == 0 else 2): saco(T, 1 + (5 if j % 2 else 0) + i * 10.4, H - 12 - j * 7.6)
    elif tipo == 2:  # concreto com faixa de aviso e vigas
        m = T.poli([(5, topo + 2), (29, topo + 2), (31, H - 4), (3, H - 4)]); P(T, m, CONC, nl=1, ns=2, luz=(1, 0)); T.xad(T.faixa(m, -1, 0, 5) & ~T.faixa(m, -1, 0, 2), CONC[1]); T.cor(T.faixa(m, 0, -1, 2), CONC[4])
        for y in range(topo + 14, H - 6, 13): T.cor(m & T.fy(y, y + .8), CONC[1]); T.cor(m & T.fy(y + .8, y + 1.5), CONC[3])
        fx_ = m & T.fy(30, 38); T.cor(fx_, NOITE)
        for kk in range(-12, 36, 8): T.cor(T.poli([(kk, 30), (kk + 4, 30), (kk + 10, 38), (kk + 6, 38)]) & fx_, AMA[3])
        for x in (8, 24): P(T, T.ret(x, topo - 5, 2.6, 26, .4), ACO, nl=1, luz=(1, 0)); T.px(x + .8, topo + 4, ACO[0], 1, 1); T.px(x + .8, topo + 14, ACO[0], 1, 1)
        T.px(8, topo - 5, ACO[3], 18.6, 2); T.px(15, topo - 8, LED if dano < 2 else ARMA[1], 3, 3)
        if dano >= 1:
            for a_, b_ in (((10, 20), (14, 30)), ((14, 30), (11, 42)), ((22, 40), (26, 52)), ((26, 52), (22, 62)), ((14, 30), (20, 34))): T.cor(T.linha(a_[0], a_[1], b_[0], b_[1]) & m, CONC[0])
        if dano >= 2:
            for cx_, cy_, r in ((27, 22, 6), (6, 50, 5), (20, 66, 5.4)): bur = T.elipse(cx_, cy_, r, r * 1.1) & m; T.apaga(bur) if cx_ != 20 else T.cor(bur, CONC[0]); T.cor(dil(bur) & m & ~bur, CONC[0])
            for a_, b_ in (((16, 44), (8, 56)), ((18, 14), (24, 26)), ((12, 62), (16, 76))): T.cor(T.linha(a_[0], a_[1], b_[0], b_[1]) & m, CONC[0])
            for x, y in ((25, 18), (28, 24), (8, 46)): T.px(x, y, MAD[1], .8, 5)
    else:  # portão de aço com luzes
        m = T.ret(4, topo, 26, H - 12, 1); P(T, m, ACO, nl=1, ns=2, luz=(1, 0)); T.xad(T.faixa(m, -1, 0, 5) & ~T.faixa(m, -1, 0, 2), ACO[1]); T.cor(T.faixa(m, 0, -1, 2), ACO[4])
        for y in range(topo + 10, H - 8, 12): T.cor(m & T.fy(y, y + 1), ACO[0]); T.cor(m & T.fy(y + 1, y + 1.7), ACO[3])
        for y in range(topo + 4, H - 8, 12):
            for x in (6.4, 16.4, 26.4): T.px(x, y, ACO[4], .8, .8); T.px(x + .6, y + .7, ACO[0], .7, .7)
        T.cor(T.linha(5, topo + 12, 29, topo + 34, 2) & m, ACO[1]); T.cor(T.linha(29, topo + 36, 5, topo + 58, 2) & m, ACO[1]); T.cor(T.linha(5.6, topo + 12, 29.6, topo + 34, 1) & m, ACO[3])
        P(T, T.ret(1, topo - 4, 5, H - 6, 1), escura(ACO), nl=1, luz=(1, 0)); P(T, T.ret(28, topo - 4, 5, H - 6, 1), ACO, nl=1, ns=1, luz=(1, 0))
        for x in (2, 29): T.px(x + .6, topo - 7, NEON1 if dano == 2 else AMA[3], 2.4, 3); T.px(x + 1, topo - 6.4, hexa('#ffffff'), .8, .8)
        fx_ = m & T.fy(H - 22, H - 15); T.cor(fx_, NOITE)
        for kk in range(-12, 36, 8): T.cor(T.poli([(kk, H - 22), (kk + 4, H - 22), (kk + 9, H - 15), (kk + 5, H - 15)]) & fx_, AMA[3])
        if dano >= 1:
            for cx_, cy_ in ((12, 30), (22, 52), (10, 62)): d = T.elipse(cx_, cy_, 4.6, 5.4) & m; T.cor(d, ACO[1]); T.cor(T.faixa(d, 1, 1, 1), ACO[3]); T.cor(T.faixa(d, -1, -1, 1), ACO[0])
            for i in range(3): T.cor(T.linha(8 + i * 2.4, 40, 12 + i * 2.4, 47) & m, ACO[0])
        if dano >= 2:
            rs = T.poli([(14, topo), (22, topo), (25, topo + 14), (19, topo + 24), (15, topo + 12)]) & m; T.apaga(rs); T.cor(dil(rs) & m & ~rs, ACO[0])
            rs = T.poli([(4, 50), (10, 54), (8, 62), (4, 60)]) & m; T.cor(rs, NOITE)
            T.manchas(m & T.fy(H - 40, H), hexa('#8a5a3a'), 4, 7, 1.2, 2.6)
    if dano >= 2 and tipo != 1:
        for i in range(6): T.px(rnd.uniform(2, 30), H - 6 + rnd.uniform(-1, 2), (CONC if tipo == 2 else ACO)[rnd.randint(1, 3)], rnd.uniform(1.4, 3.4), rnd.uniform(1.2, 2.4))
    return T, (W / 2, H - 2)
def entulho(tipo=1, k=1.5):
    T = TelaK(40, 20, k); rnd = random.Random(tipo); R = (MAD, CONC, ACO)[tipo - 1]
    for i in range(11):
        x, w, h = rnd.uniform(2, 30), rnd.uniform(4, 9), rnd.uniform(3, 7); y = 18 - h - rnd.uniform(0, 5) * (1 - abs(x - 16) / 16)
        m = T.poli([(x, y + h), (x + rnd.uniform(0, 2), y), (x + w - rnd.uniform(0, 2), y + rnd.uniform(0, 2)), (x + w, y + h)]); P(T, m, R, nl=1, ns=1, luz=(1, -1))
    if tipo == 1: saco(T, 4, 10); saco(T, 20, 11)
    return T, (20, 18)

# ---------- fábrica: usina de minério com prensa hidráulica ----------
def minerio(T, x, y, s=1.0, sem=0):
    rnd = random.Random(sem); RO = rampa(['#201830', '#4a3c5c', '#7a6c88', '#a89cb0', '#d8d0dc'])
    m = T.poli([(x - 4 * s, y), (x - 3.4 * s, y - 3 * s), (x - 1 * s, y - 5 * s), (x + 2.4 * s, y - 4.4 * s), (x + 4 * s, y - 2 * s), (x + 3.6 * s, y)]); P(T, m, RO, nl=1, ns=1, luz=(1, -1))
    for i in range(3): T.px(x + rnd.uniform(-2.6, 1.8) * s, y - rnd.uniform(1, 3.6) * s, (AMA[3], NEON3, AMA[4])[i], 1.1, 1.1)
def barra(T, x, y): m = T.poli([(x - 4.4, y), (x - 3.4, y - 2.4), (x + 3.4, y - 2.4), (x + 4.4, y)]); P(T, m, AMA, nl=1, ns=1); T.px(x - 1, y - 2.2, hexa('#ffffff'), 1.6, .6)
def fabrica(t=0.0, quebrada=False, k=1.5):
    W, H = 132, 100; T = TelaK(W, H, k); gy = H - 4; R = TIJ; px_ = 66
    # chaminés ao fundo
    for x, h in ((16, 6), (28, 14)):
        ch = T.ret(x, h, 8, 46 - h, .6); P(T, ch, R, nl=1, ns=2, luz=(1, 0)); T.cor(ch & T.fy(h + 4, h + 7), hexa('#e8e4f0')); T.cor(ch & T.fy(h, h + 1.6), R[0])
        for y in range(h + 10, 44, 4): T.cor(ch & T.fy(y, y + .7), R[1])
    # galpão: telhado dente de serra, parede aberta mostrando a prensa
    tl = T.poli([(2, 44), (2, 34), (24, 26), (24, 34), (56, 22), (56, 30), (92, 18), (92, 28), (130, 22), (130, 44)]); P(T, tl, AZC, nl=1, ns=1); T.cor(T.faixa(tl, 0, -1, 1), AZC[4])
    for x in range(6, 130, 5): T.cor(T.fx(x, x + .7) & tl, AZC[1])
    for x0, y0, x1, y1 in ((25, 27, 54, 23.6), (57, 23, 90, 19.4)): T.cor(T.linha(x0, y0 + 2, x1, y1 + 1.6, 3) & tl, JAN1 if not quebrada else NOITE)
    pa = T.ret(2, 44, 128, gy - 44, 0); T.cor(pa, hexa('#241c3c')); T.xad(pa & T.fy(44, 52), NOITE)
    for x in range(8, 128, 14): T.cor(pa & T.fx(x, x + .8), hexa('#2e2648'))
    for y in (56, 70): T.cor(pa & T.fy(y, y + .8), hexa('#2e2648'))
    for x in (2, 122):
        pl = T.ret(x, 40, 8, gy - 40, 0); P(T, pl, R, nl=1, ns=1, luz=(1, 0))
        for y in range(44, gy, 4): T.cor(pl & T.fy(y, y + .7), R[1]); T.px(x + (2 if (y // 4) % 2 else 5), y, R[1], .7, 4)
    vg = T.ret(2, 40, 128, 4.6, 0); P(T, vg, ACO, nl=1, ns=1)
    for x in range(6, 128, 8): T.px(x, 41.6, ACO[0], .8, .8)
    # silo e cano de entrada (esquerda)
    sl = T.poli([(10, 46), (34, 46), (30, 62), (14, 62)]); P(T, sl, ACO, nl=1, ns=2, luz=(1, 0)); T.px(12, 50, ACO[0], 20, .7); T.px(15, 62, ACO[1], 14, 3)
    for i, (x, y) in enumerate(((14, 46), (20, 44.6), (26, 46), (30, 45))): minerio(T, x + 1, y, .8, i)
    # esteira
    ey = gy - 14; es = T.ret(6, ey, 120, 5, 2.4); P(T, es, ARMA, nl=1, ns=1); mov = (t * 12) % 4
    for x in range(-2, 124, 4): T.cor(T.ret(x + mov + 6, ey + 1.4, 1.2, 2.4) & es, ARMA[0])
    for x in (10, 36, 66, 96, 122): P(T, T.elipse(x, ey + 2.5, 2.3, 2.3), ACO, esf=(x + 1, ey + 1.4, 3)); T.px(x - .4, ey + 2.1, ACO[0], .8, .8)
    for x in (12, 40, 92, 120): T.px(x, ey + 5, ARMA[2], 2, gy - ey - 5); T.px(x, ey + 5, ARMA[4], .6, gy - ey - 5)
    T.px(8, gy - 1.6, ARMA[1], 116, 1.6)
    # prensa: desce quando o minério chega embaixo dela (t ~ 0.5)
    desce = 0 if quebrada else max(0.0, 1 - abs(t - .56) / .1) if .46 < t < .66 else 0; curso = 13; pyb = 60 + desce * curso
    for x in (px_ - 15, px_ + 12): P(T, T.ret(x, 44, 3.4, ey - 44, .4), ACO, nl=1, ns=1, luz=(1, 0)); T.px(x + 1, 50, ACO[0], 1.2, 1.2); T.px(x + 1, 66, ACO[0], 1.2, 1.2)
    cb = T.ret(px_ - 17, 43, 34, 9, 1); P(T, cb, AMA, nl=1, ns=2); fx_ = cb & T.fy(46, 50); T.cor(fx_, NOITE)
    for kk in range(-8, 40, 7): T.cor(T.poli([(px_ - 17 + kk, 46), (px_ - 14 + kk, 46), (px_ - 10 + kk, 50), (px_ - 13 + kk, 50)]) & fx_, AMA[3])
    hs = T.ret(px_ - 3, 52, 6, pyb - 52 - 6, 0); P(T, hs, ACO, nl=2, ns=1, luz=(1, 0)); T.cor(hs & T.fx(px_ - 2, px_ - 1.2), hexa('#ffffff'))
    cab = T.poli([(px_ - 11, pyb - 7), (px_ + 11, pyb - 7), (px_ + 13, pyb - 2), (px_ + 13, pyb), (px_ - 13, pyb), (px_ - 13, pyb - 2)]); P(T, cab, ACO, nl=1, ns=2); T.px(px_ - 9, pyb - 5, VM[2], 18, 1.6); T.px(px_ - 13, pyb - .8, NOITE, 26, .8)
    T.cor(T.linha(px_ + 17, 48, px_ + 26, 52, 2), ARMA[2]); P(T, T.ret(px_ + 22, 48, 10, 12, 1), escura(AZC), nl=1, ns=1); T.px(px_ + 24, 50, NEON2 if not quebrada else NOITE, 2, 2); T.px(px_ + 28, 50, VM[3] if desce > .3 else VM[0], 2, 2); T.px(px_ + 24, 54, JAN2 if not quebrada else NOITE, 6, 3)
    P(T, T.ret(px_ - 12, ey - 2.4, 24, 2.6, .4), ACO, nl=1, ns=1)
    # minérios: 3 na esteira, espaçados de 30; o do meio é esmagado
    if not quebrada:
        for i in range(-1, 4):
            x = 6 + (i + t) * 30
            if x < 8 or x > 124: continue
            if x < px_ - 1.5: minerio(T, x, ey - (2.4 if abs(x - px_) < 12 else 0), 1.15, i + 7) if x < px_ - 6 or desce < .5 else barra(T, x, ey - 2.4)
            else: barra(T, x, ey - (2.4 if abs(x - px_) < 12 else 0))
        if desce > .55:
            for a in range(9): d = 12 + (a % 3) * 4; T.px(px_ + d * math.cos(a * .7 + .2) * (1 if a % 2 else -1), ey - 3 - abs(d * math.sin(a * .7)) * .5, FOGO[a % 3], 1.2, 1.2)
            T.px(px_ - 12, ey - 3.6, FOGO[0], 24, 1.2)
    else:
        for x in (30, 84): minerio(T, x, ey, 1.1, x)
        for a_, b_ in (((40, 44), (52, 66)), ((96, 44), (88, 60))): T.cor(T.linha(a_[0], a_[1], b_[0], b_[1], 2), NOITE)
        for x, hgt in ((50, 16), (58, 10), (100, 14)):
            for kk, c in ((1, FOGO[3]), (.7, FOGO[2]), (.42, FOGO[1]), (.2, FOGO[0])): T.cor(T.poli([(x - 5 * kk, ey), (x - 2 * kk, ey - hgt * kk * .6), (x + 1, ey - hgt * kk), (x + 3 * kk, ey - hgt * kk * .5), (x + 5 * kk, ey)]), c)
    # caixa de saída com barras (direita) e placa
    P(T, T.ret(104, gy - 9, 18, 8, 1), MAD, nl=1, ns=1); T.px(104, gy - 5, MAD[0], 18, .7)
    for i in range(3 if not quebrada else 1): barra(T, 109 + i * 4, gy - 9 - (i % 2) * 2.2)
    pl = T.ret(40, 30, 26, 9, 1); T.cor(dil(pl), NOITE); T.cor(pl, hexa('#2a2248'))
    if not quebrada:
        for i, x in enumerate((43, 49, 55, 61)): barra(T, x + 1, 37) if i % 2 == 0 else minerio(T, x + 1, 37.4, .6, i)
        T.cor(T.faixa(pl, 0, 1, 1), NEON3)
    return T, (W / 2, gy)

# ---------- defesas ----------
def torreta(tiro=False): return ninho(tiro)
def reforco(k=1.5):  # chapas de aço que cobrem o muro
    T = TelaK(34, 84, k)
    for i, y in enumerate((10, 34, 58)):
        m = T.poli([(3, y), (31, y + (1 if i % 2 else -1)), (31, y + 21), (3, y + 22)]); P(T, m, ACO, nl=1, ns=2, luz=(1, 0)); T.xad(T.faixa(m, -1, 0, 4) & ~T.faixa(m, -1, 0, 2), ACO[1])
        for x in (5, 28):
            for dy in (2.4, 18): T.px(x, y + dy, ACO[4], 1, 1); T.px(x + .7, y + dy + .7, ACO[0], .7, .7)
        T.cor(T.linha(8, y + 6, 26, y + 16, 2) & m, ACO[1]); T.cor(T.linha(8.6, y + 6, 26.6, y + 16, 1) & m, ACO[3])
    return T, (17, 82)

# ---------- suportes e projéteis ----------
def helicoptero(q=0, k=1.5):
    T = TelaK(170, 64, k); R = TQ
    P(T, T.poli([(8, 26), (70, 24), (70, 32), (10, 30)]), R, nl=1, ns=1); T.cor(T.poli([(2, 8), (10, 8), (16, 26), (8, 28)]), R[2]); T.cor(T.linha(2, 8, 8, 27), R[4]); T.px(4, 10, LED, 1.6, 1.4)
    for a in ((0, 9), (9, 0)) if q == 0 else ((6.4, 6.4), (-6.4, 6.4)): T.cor(T.linha(6 - a[0], 14 - a[1], 6 + a[0], 14 + a[1], 2), ARMA[3])
    b = T.elipse(96, 32, 34, 14) | T.poli([(60, 22), (96, 18), (96, 46), (70, 44), (58, 34)]); P(T, b, R, esf=(112, 14, 44)); camo(T, b, R, 3); T.xad(T.faixa(b, 0, 1, 5) & ~T.faixa(b, 0, 1, 2), R[0])
    j = T.poli([(104, 21), (118, 22), (128, 30), (128, 36), (104, 36)]) & b; T.cor(j, hexa('#1c3a4a')); T.cor(T.faixa(j, 0, -1, 1), VIDRO); T.cor(T.linha(108, 34, 116, 24) & j, VIDRO); T.cor(T.linha(112, 35, 120, 26) & j, hexa('#c8f4ff')); T.px(115, 22, R[0], .8, 14)
    pt = T.ret(78, 24, 20, 17, 1) & b; T.cor(pt, hexa('#241c3c')); cabeca_s(T, 88, 30); veste(T, T.poli([(83, 35), (93, 35), (94, 41), (82, 41)]), UNI, 3)
    P(T, T.ret(90, 36, 12, 4, 1), ARMA, nl=1); cano(T, 102, 37, 14, 2.2); T.px(96, 40, ARMA[1], 1.6, 6)
    P(T, T.ret(84, 10, 12, 8, 2), escura(R), nl=1, ns=1); T.px(89, 4, ARMA[2], 2, 7)
    if q == 0: T.px(14, 3, ARMA[3], 152, 1.6); T.px(14, 3, ARMA[4], 152, .5); T.xad(T.ret(14, 4.6, 152, 1.2), ARMA[2])
    else: T.px(56, 3, ARMA[3], 68, 1.6); T.px(56, 3, ARMA[4], 68, .5); T.xad(T.ret(20, 3, 36, 1.6), ARMA[2]); T.xad(T.ret(124, 3, 36, 1.6), ARMA[2])
    T.px(88, 2, ARMA[1], 4, 3)
    for x in (76, 108): T.cor(T.linha(x, 45, x - 2, 54, 2), ARMA[2])
    P(T, T.capsula(62, 55, 122, 55, 1.6), ARMA, nl=1); T.cor(T.linha(122, 55, 127, 51, 2), ARMA[2]); T.px(126, 40, LAMP, 2.4, 2)
    return T, (90, 58)
def bombardeiro(k=1.5):
    T = TelaK(190, 56, k); R = AZC
    P(T, T.poli([(4, 6), (16, 6), (30, 26), (8, 28)]), R, nl=1, ns=1, luz=(1, -1)); T.px(8, 9, VM[2], 5, 3)
    b = T.poli([(6, 26), (40, 22), (150, 20), (172, 26), (184, 33), (170, 40), (60, 42), (10, 34)]); P(T, b, R, esf=(140, 8, 80)); camo(T, b, R, 6); T.xad(T.faixa(b, 0, 1, 6) & ~T.faixa(b, 0, 1, 2), R[0]); T.cor(T.faixa(b, 0, -1, 1), R[4])
    j = T.poli([(150, 22), (166, 25), (176, 30), (150, 30)]) & b; T.cor(j, hexa('#1c3a4a')); T.cor(T.faixa(j, 0, -1, 1), VIDRO); T.cor(T.linha(156, 29, 164, 24) & j, hexa('#c8f4ff'))
    for x in range(60, 140, 14): T.px(x, 26, hexa('#1c3a4a'), 5, 3); T.px(x, 26, VIDRO, 5, .7)
    w = T.poli([(70, 32), (128, 32), (116, 44), (58, 46)]); P(T, w, escura(R), nl=1, ns=2); T.cor(T.faixa(w, 0, -1, 1), R[3])
    for x in (78, 104): P(T, T.capsula(x, 42, x + 18, 41, 4.4), ARMA, nl=1, ns=1); T.px(x + 22, 33, ARMA[3], 1.4, 17); T.xad(T.ret(x + 21, 31, 3.4, 21), ARMA[2]); T.px(x + 21.6, 40, AMA[3], 1.6, 1.6)
    pb = T.ret(92, 40, 22, 4, 1) & b; T.cor(pb, NOITE); T.px(40, 30, hexa('#d8d0c0'), 10, 1); T.px(182, 32, LAMP, 2, 2)
    return T, (95, 50)
def bomba(k=1.5):
    T = TelaK(14, 26, k); P(T, T.elipse(7, 14, 4.6, 8.6), ARMA, esf=(9, 9, 9)); T.px(3, 13, AMA[3], 8, 1.6); P(T, T.poli([(3, 4), (11, 4), (9, 9), (5, 9)]), escura(TQ), nl=1); T.px(6.4, 1, TQ[1], 1.4, 5); T.px(6, 21.6, VM[2], 2.4, 2); return T, (7, 14)
def obus(k=1.5):
    T = TelaK(10, 22, k); P(T, T.poli([(2.4, 4), (7.6, 4), (7.6, 14), (5, 20), (2.4, 14)]), AMA, nl=1, ns=1, luz=(1, 0)); T.px(2.4, 8, ARMA[1], 5.2, 1.4); T.px(2.4, 4, BRZ_[1], 5.2, 2)
    for r, c in ((1, FOGO[2]), (.5, FOGO[0])): T.cor(T.poli([(5 - 2.4 * r, 4), (5, 4 - 4 * r), (5 + 2.4 * r, 4)]), c)
    return T, (5, 12)
BRZ_ = rampa(['#3a1c1c', '#7a4424', '#c07c34', '#e8b050', '#ffe490'])
def missil(k=1.5):  # míssil grande (cai de ponta)
    T = TelaK(62, 20, k); b = T.poli([(8, 6), (44, 6), (56, 10), (44, 14), (8, 14)]); P(T, b, BR, nl=1, ns=2); T.cor(b & T.fx(40, 60), VM[2]); T.cor(b & T.fx(40, 60) & T.fy(6, 7.4), VM[4]); T.cor(b & T.fx(18, 21), VM[2]); T.px(30, 9, VD, 3, 3)
    for pts in ([(8, 6), (16, 6), (6, 1)], [(8, 14), (16, 14), (6, 19)]): P(T, T.poli(pts), VM, nl=1)
    for r, c in ((1, FOGO[3]), (.66, FOGO[1]), (.34, FOGO[0])): T.cor(T.poli([(8, 10 - 3 * r), (8 - 8 * r, 10), (8, 10 + 3 * r)]), c)
    return T, (31, 10)
def foguete(k=1.5):
    T = TelaK(24, 10, k); b = T.poli([(6, 3), (17, 3), (22, 5), (17, 7), (6, 7)]); P(T, b, TQ, nl=1, ns=1); T.cor(b & T.fx(16, 23), VM[2]); T.px(6, 2, TQ[1], 2, 6)
    for r, c in ((1, FOGO[2]), (.5, FOGO[0])): T.cor(T.poli([(6, 5 - 2 * r), (6 - 5 * r, 5), (6, 5 + 2 * r)]), c)
    return T, (12, 5)
def granada(k=1.5): T = TelaK(8, 8, k); P(T, T.elipse(4, 4.6, 2.6, 3), ROX, esf=(5, 3.4, 4)); T.px(3.4, .8, ARMA[3], 1.4, 1.4); T.px(4.6, 1, FOGO[1], .8, .8); return T, (4, 4)
def cuspe(k=1.5): T = TelaK(12, 8, k); m = T.elipse(7, 4, 3.4, 3); T.cor(dil(m), hexa('#3f8a5a')); T.cor(m, GOSMA); T.px(7.6, 2.6, hexa('#e8fff0'), 1.4, 1); T.px(1.6, 3.6, GOSMA, 2, 1); T.px(.2, 4.4, hexa('#3f8a5a'), 1, .7); return T, (6, 4)
def caixa_sup(paraquedas=True, k=1.5):
    T = TelaK(52, 62, k); cy = 46 if paraquedas else 46
    if paraquedas:
        pq = T.elipse(26, 22, 24, 20) & T.fy(0, 22); P(T, pq, VM, esf=(34, 0, 30))
        for i, x in enumerate(range(2, 50, 8)): g = T.ret(x, 0, 8, 22.4, 0) & pq; T.cor(g, BR[2]) if i % 2 else None; T.cor(T.faixa(g, 0, -1, 1), BR[4] if i % 2 else VM[4])
        for x in range(2, 51, 8): T.cor(T.elipse(x + 4, 22, 4, 2.4) & T.fy(22, 30), (0, 0, 0)); T.apaga(T.elipse(x + 4, 22.6, 3.4, 2)); T.cor(T.linha(x, 22, 26, 42), BR[1])
        T.cor(T.linha(50, 22, 26, 42), BR[1])
    c = T.ret(14, cy - 6, 24, 20, 1); P(T, c, MAD, nl=1, ns=2, luz=(1, -1)); T.px(14, cy - .4, MAD[0], 24, .8); T.px(14, cy + 6.6, MAD[0], 24, .8); T.px(19, cy - 6, MAD[1], 1.4, 20); T.px(31.6, cy - 6, MAD[1], 1.4, 20)
    T.px(22.6, cy + .8, hexa('#f4f4ff'), 6.8, 5.4); T.px(25, cy + 1.6, VD, 2, 3.8); T.px(24.1, cy + 2.5, VD, 3.8, 2); P(T, T.ret(13, cy - 7.4, 26, 2.6, .6), ACO, nl=1)
    return T, (26, cy + 14)

# ---------- efeitos em quadros ----------
def explosao_q(t, r=34):
    T = Tela(r * 4, r * 4); c = r * 2; rnd = random.Random(5); cres = min(1, t / .25) ** .6; fogo = max(0, 1 - max(0, t - .2) / .55); fum = min(1, max(0, t - .1) / .5); some = max(0, (t - .7) / .3)
    for k in range(18):
        a = rnd.random() * 2 * pi; d = r * (.5 + rnd.random() * .5) * (.5 + fum * .8); rr = r * (.2 + rnd.random() * .25) * (.5 + fum * .6) * (1 - some * .8); cc = hexa(rnd.choice(('#3a2a4c', '#4c3858', '#5c4460')))
        if fum > 0 and rr > 1: m = T.elipse(c + d * math.cos(a), c + d * math.sin(a) * .8 - r * .3 * fum - r * .3 * some, rr, rr); T.cor(m, cc); T.cor(T.faixa(m, 1, -1, 1), hexa('#8a6a7a'))
    if fogo > 0:
        for rad, col, n in ((r * .95, FOGO[3], 11), (r * .72, FOGO[2], 9), (r * .5, FOGO[1], 7), (r * .28, FOGO[0], 5)):
            rad = rad * cres * (.25 + .75 * fogo) if t > .2 else rad * cres
            pts = [(c + rad * (1 + .32 * math.sin(i * 2.4 + rad)) * math.cos(i * 2 * pi / (n * 2)), c + rad * (1 + .32 * math.sin(i * 2.4 + rad)) * math.sin(i * 2 * pi / (n * 2)) - r * .2 * (1 - fogo)) for i in range(n * 2)]
            if rad > 1.5: T.cor(T.poli(pts), col)
    if t < .12: T.cor(T.elipse(c, c, r * .6 * (t / .12 + .3), r * .6 * (t / .12 + .3)), FOGO[0])
    for k in range(40):
        a = rnd.random() * 2 * pi; d = r * (.4 + rnd.random() * 1.5) * min(1, t * 2.2 + .15); 
        if t < .8: T.px(I(c + d * math.cos(a)), I(c + d * math.sin(a) + r * t * t * .8), rnd.choice((FOGO[1], FOGO[2], BRASA, hexa('#3a2a4c'))), rnd.randint(1, 2), rnd.randint(1, 2))
    return T, (c, c)
def fumaca_q(t, r=12):
    T = Tela(r * 4, r * 4); c = r * 2; rnd = random.Random(3)
    for k in range(6):
        a = rnd.random() * 2 * pi; d = r * .5 * (.3 + t); rr = r * (.35 + rnd.random() * .3) * (.6 + t * .7) * (1 - max(0, t - .6) * 2.2)
        if rr > 1: m = T.elipse(c + d * math.cos(a), c + d * math.sin(a) - r * t * .6, rr, rr); T.cor(m, hexa('#6a5a78')); T.cor(T.faixa(m, 1, -1, 1), hexa('#a898b0')); T.cor(T.faixa(m, -1, 1, 1), hexa('#3a2a4c'))
    return T, (c, c)
def gosma_q(t, r=12):
    T = Tela(r * 4, r * 4); c = r * 2; rnd = random.Random(9)
    for k in range(12):
        a = -pi * rnd.random(); d = r * (.3 + rnd.random() * 1.2) * min(1, t * 1.6 + .2); s = max(1, int(round(3 * (1 - t))) + rnd.randint(0, 1))
        T.px(I(c + d * math.cos(a)), I(c + d * math.sin(a) + r * 1.6 * t * t), GOSMA if k % 3 else hexa('#3f8a5a'), s, s)
    return T, (c, c)
def poca(k=1.5): T = TelaK(30, 8, k); m = T.elipse(15, 4, 13, 3); T.cor(m, hexa('#3f8a5a')); T.cor(T.elipse(14, 3.6, 10, 2), GOSMA); T.px(8, 2.6, hexa('#e8fff0'), 4, .7); return T, (15, 4)
def buraco(k=1.5):  # de onde sai o zumbi escavador
    T = TelaK(40, 14, k); m = T.elipse(20, 8, 16, 4.6); T.cor(m, NOITE); T.cor(T.faixa(m, 0, -1, 1), hexa('#3a2a4c'))
    for i, (x, y, w) in enumerate(((3, 5, 7), (11, 2, 8), (22, 1.6, 9), (31, 4, 7))): P(T, T.elipse(x + w / 2, y + 3, w / 2, 3), MAD if i % 2 else CONC, nl=1, ns=1)
    return T, (20, 8)

if __name__ == "__main__":
    import sys
    il = lambda T: ilumina(T[0].img() if hasattr(T[0], 'img') else T[0])
    its = [il(jipe()), il(jipe(True)), ilumina(tanque(True)), il(caminhao()), il(caminhao(True)), il(blindado(True))]
    its += [il(muro(tp, d)) for tp in (1, 2, 3) for d in (0, 1, 2)] + [il(entulho(tp)) for tp in (1, 2, 3)] + [il(reforco())]
    its += [il(fabrica(.1)), il(fabrica(.56)), il(fabrica(.8)), il(fabrica(0, True))]
    its += [il(helicoptero(0)), il(helicoptero(1)), il(bombardeiro()), il(bomba()), il(obus()), il(missil()), il(foguete()), il(granada()), il(cuspe()), il(caixa_sup()), il(caixa_sup(False)), il(poca()), il(buraco())]
    its += [explosao_q(t)[0].img() for t in (.05, .2, .35, .5, .65, .8, .95)] + [fumaca_q(t)[0].img() for t in (.1, .4, .7)] + [gosma_q(t)[0].img() for t in (.1, .4, .7)]
    print(folha(its, sys.argv[1], 1560))
