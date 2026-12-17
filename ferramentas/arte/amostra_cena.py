import sys
from PIL import ImageFilter
from base import *
W, H, E = 640, 360, 2
C = Tela(W, H); rnd = random.Random(11); CH = 262
def mescla(m, c, t):
    t = t[m][:, None] if isinstance(t, np.ndarray) else t
    C.a[m, :3] = (C.a[m, :3] * (1 - t) + np.array(c) * t).astype(np.uint8)
B4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16; lim = B4[C.Y % 4, C.X % 4]
# ---- céu
fx = [(0, '#2a1a66'), (44, '#4a2488'), (90, '#8a2c96'), (136, '#d63c86'), (180, '#ff6a5a'), (222, '#ff9a48'), (CH, '#ffd870')]
C.a[:, :, 3] = 255
for (y0, c0), (y1, c1) in zip(fx, fx[1:]):
    r = (C.Y >= y0) & (C.Y < y1); t = np.round((C.Y - y0) / (y1 - y0) * 8) / 8
    C.a[r & (t <= lim), :3] = hexa(c0); C.a[r & (t > lim), :3] = hexa(c1)
for _ in range(110):
    x, y = rnd.randint(0, W - 1), rnd.randint(0, 100); C.px(x, y, hexa(rnd.choice(('#d8c8ff', '#8a7ac8', '#ffffff', '#6a5aa8'))))
    if rnd.random() < .08: C.px(x - 1, y, hexa('#8a7ac8'), 3, 1); C.px(x, y - 1, hexa('#8a7ac8'), 1, 3); C.px(x, y, hexa('#ffffff'))
sx, sy = 300, 214
C.cor(C.elipse(sx, sy, 84, 84), hexa('#ffb866')); C.cor(C.elipse(sx, sy, 78, 78), hexa('#ffdf8a')); C.cor(C.elipse(sx, sy, 68, 68), hexa('#fff3c0'))
for i, y in enumerate(range(sy - 20, sy + 60, 10)): C.cor(C.elipse(sx, sy, 84, 84) & (C.Y >= y) & (C.Y < y + 1 + i // 2), hexa('#ff8548'))
for x, y, rx in ((120, 126, 84), (330, 100, 62), (450, 156, 96), (50, 172, 60), (600, 120, 54), (250, 166, 50), (560, 70, 40), (180, 60, 46)):
    m = C.elipse(x, y, rx, 4) | C.elipse(x + rx * .3, y - 4, rx * .5, 3.4) | C.elipse(x - rx * .4, y + 3, rx * .4, 2.4)
    C.cor(m, hexa('#6a2470')); C.cor(C.faixa(m, 0, 1, 2), hexa('#c8456a')); C.cor(C.faixa(m, 0, 1, 1), hexa('#ff8a5c')); C.cor(C.faixa(m, 0, -1, 1), hexa('#4a1c62'))
for bx_, by_ in ((90, 80), (104, 86), (300, 50), (410, 110)): C.px(bx_, by_, hexa('#1c1034'), 2, 1); C.px(bx_ - 2, by_ - 1, hexa('#1c1034'), 2, 1); C.px(bx_ + 2, by_ - 1, hexa('#1c1034'), 2, 1)
# ---- cidade em camadas
def predios(cor, luzc, hmin, hmax, passo, nivel):
    x = -6; cb, cl = hexa(cor), hexa(luzc); esc = mist(cb, NOITE, .35)
    while x < W:
        w = rnd.randint(22, 48); h = rnd.randint(hmin, hmax); top = CH - h; m = C.ret(x, top, w, h + 2)
        for _ in range(rnd.randint(1, 3)):
            qx = x + rnd.randint(-2, w - 4); qw, qh = rnd.randint(4, 14), rnd.randint(4, 18)
            m &= ~C.poli([(qx, top - 1), (qx + qw, top - 1), (qx + qw - rnd.randint(0, 4), top + qh), (qx + rnd.randint(0, 3), top + qh * .6)])
            if nivel: C.cor(C.linha(qx + 2, top + qh * .5, qx + 3, top - rnd.randint(2, 7)), esc); C.cor(C.linha(qx + qw - 3, top + qh * .4, qx + qw, top - rnd.randint(1, 6)), esc)
        C.cor(m, cb); C.cor(m & ~desl(m, -1, 0), cl); C.cor(m & ~desl(m, 1, 0), esc)
        if nivel:
            for fy_ in range(top + 9, CH - 4, 11): C.cor(m & (C.Y == fy_), mist(cb, cl, .35))
            for jy in range(top + 4, CH - 8, 11):
                for jx in range(x + 3, x + w - 5, 7):
                    if 0 <= jx < W - 4 and m[jy, jx] and m[jy + 4, jx + 3]:
                        u = rnd.random(); cj = JAN1 if u < .09 else JAN2 if u < .13 else mist(cb, NOITE, .55) if u < .6 else mist(cb, cl, .3)
                        C.px(jx, jy, cj, 4, 5); C.px(jx, jy + 5, mist(cb, cl, .5), 4, 1)
                        if u < .13 and rnd.random() < .5: C.px(jx, jy, mist(cj, NOITE, .5), 2, 5)
                        if u > .9: C.cor(C.linha(jx, jy + 4, jx + 3, jy), mist(cb, cl, .6))
            if rnd.random() < .5:
                tx = x + rnd.randint(3, max(4, w - 12)); C.px(tx, top - 9, esc, 8, 7); C.px(tx - 1, top - 10, cb, 10, 1); C.px(tx + 1, top - 2, esc, 1, 3); C.px(tx + 6, top - 2, esc, 1, 3); C.px(tx + 7, top - 8, cl, 1, 6)
            if rnd.random() < .6: ax = x + rnd.randint(2, w - 3); C.px(ax, top - rnd.randint(10, 24), esc, 1, 24); C.px(ax - 2, top - 8, esc, 5, 1)
            if rnd.random() < .35:
                for k in range(top + 8, CH - 10, 11): C.cor(C.linha(x + w - 2, k, x + w + 5, k + 5) | C.linha(x + w + 5, k + 5, x + w - 2, k + 11), esc); C.px(x + w - 2, k, esc, 8, 1)
            if rnd.random() < .4: C.px(x + rnd.randint(2, w - 8), top + rnd.randint(14, max(15, h - 20)), mist(cb, cl, .6), 6, 4)
        else:
            for _ in range(rnd.randint(0, 4)): C.px(x + rnd.randint(2, w - 3), top + rnd.randint(4, h - 4), hexa('#ffb070'), 1, 2)
            if rnd.random() < .4: C.px(x + w // 2, top - rnd.randint(8, 18), cb, 1, 20)
        x += w + rnd.randint(passo[0], passo[1])
predios('#b04a90', '#e86a90', 60, 124, (-4, 8), 0)
g = np.clip((C.Y - (CH - 80)) / 80.0, 0, 1) * .5; mescla((C.Y > CH - 80) & (C.Y < CH), hexa('#ff9a62'), g)
predios('#6a3290', '#b04a96', 46, 150, (2, 30), 1)
g = np.clip((C.Y - (CH - 46)) / 46.0, 0, 1) * .3; mescla((C.Y > CH - 46) & (C.Y < CH), hexa('#ff8a5c'), g)
def fumaca(x, y, n, g=1.0, alfa=.3):
    cx, cy = x, y
    for k in range(n):
        r = (5 + k * 1.7) * g; cx += rnd.uniform(1, 6) * g; cy -= rnd.uniform(6, 10) * g
        for j in range(4):
            ox_, oy_ = rnd.uniform(-r, r) * .7, rnd.uniform(-r, r) * .5; m = C.elipse(cx + ox_, cy + oy_, r * rnd.uniform(.8, 1.3), r * rnd.uniform(.6, 1)) & (C.Y < CH)
            mescla(m, hexa('#4a2a6a'), alfa); mescla(m & (C.Y > cy + oy_ + r * .25), hexa('#e8607a'), .08)
fumaca(176, 130, 14); fumaca(404, 160, 12); fumaca(60, 150, 10, .8)
SNAP = C.a.copy()
predios('#3a2466', '#7a3c8a', 34, 96, (26, 90), 1)
# placas de neon e letreiros
def placa(x, y, w, h, cor, tipo):
    C.px(x - 1, y - 1, hexa('#120b24'), w + 2, h + 2); C.cor(C.ret(x, y, w, h) & ~C.ret(x + 1, y + 1, w - 2, h - 2), cor); C.px(x + w // 2, y + h + 1, hexa('#120b24'), 1, 5)
    cx, cy = x + w // 2, y + h // 2
    if tipo == 'seta': C.px(x + 4, cy - 1, cor, w - 12, 2); C.cor(C.poli([(x + w - 9, cy - 5), (x + w - 4, cy), (x + w - 9, cy + 4)]), cor)
    if tipo == 'cruz': C.px(cx - 1, y + 3, cor, 3, h - 6); C.px(x + 3, cy - 1, cor, w - 6, 3)
    if tipo == 'copo': C.cor(C.poli([(cx - 6, y + 3), (cx + 6, y + 3), (cx, cy + 1)]), cor); C.px(cx, cy, cor, 1, 5); C.px(cx - 3, y + h - 4, cor, 7, 1)
    if tipo == 'caveira': C.cor(C.elipse(cx, cy - 1, 5, 4.4), cor); C.px(cx - 3, cy + 2, cor, 7, 3); C.px(cx - 3, cy - 2, hexa('#120b24'), 2, 2); C.px(cx + 1, cy - 2, hexa('#120b24'), 2, 2); C.px(cx - 1, cy + 3, hexa('#120b24'), 1, 2); C.px(cx + 1, cy + 3, hexa('#120b24'), 1, 2)
placa(284, 176, 34, 18, NEON1, 'seta'); placa(92, 190, 18, 18, NEON2, 'cruz'); placa(436, 196, 22, 20, NEON3, 'copo'); placa(574, 184, 20, 20, NEON1, 'caveira')
# muros baixos de tijolo, loja, cerca, poste, fios
def muro(x, w, h, quebra=True):
    m = C.ret(x, CH - h, w, h + 1)
    if quebra: m &= ~C.poli([(x + w * .55, CH - h - 1), (x + w + 1, CH - h - 1), (x + w + 1, CH - h * .35), (x + w * .8, CH - h * .5), (x + w * .7, CH - h * .8)])
    C.cor(m, hexa('#5a3478')); C.cor(m & ((C.Y - CH) % 5 == 0), hexa('#2c1a4a'))
    for row in range(h // 5 + 2):
        for bx_ in range(x - 8 + (4 if row % 2 else 0), x + w, 9):
            yy = CH - 5 * row; C.cor(m & C.ret(bx_, yy - 5, 1, 5), hexa('#1c1034'))
            if rnd.random() < .22: C.cor(m & C.ret(bx_ + 1, yy - 4, 8, 4), hexa(rnd.choice(('#6c4290', '#48286a', '#7a4a8a'))))
    C.cor(m & ~desl(m, 0, 1), hexa('#c8507f')); C.cor(m & ~desl(m, -1, 0), hexa('#8a3a78'))
    return m
m1 = muro(4, 76, 44); muro(330, 58, 30); muro(596, 60, 52, False)
C.cor(C.linha(20, CH - 30, 34, CH - 16, 2) | C.linha(34, CH - 30, 20, CH - 16, 2), NEON2); C.cor(C.elipse(52, CH - 22, 7, 7) & ~C.elipse(52, CH - 22, 5, 5), NEON1)
for px_, py_, cc in ((346, CH - 24, '#c8c0dc'), (360, CH - 26, '#e8b83a'), (612, CH - 40, '#c8c0dc'), (630, CH - 34, '#d86a5a')):
    C.px(px_, py_, hexa(cc), 9, 12); C.px(px_ + 1, py_ + 2, hexa('#3a2250'), 7, 1); C.px(px_ + 1, py_ + 5, hexa('#3a2250'), 5, 1); C.px(px_ + 1, py_ + 8, hexa('#3a2250'), 6, 1); C.px(px_ + 6, py_ + 10, hexa('#3a2250'), 3, 2)
ESC = hexa('#150e2a')
for x in range(100, 330, 46):
    C.px(x, CH - 30, ESC, 2, 30); C.px(x - 1, CH - 31, ESC, 4, 1); C.cor(C.linha(x, CH - 28, x - 6, CH - 34), ESC)
    C.px(x + 1, CH - 30, hexa('#8a3a78'), 1, 30)
tela_ = (C.X >= 100) & (C.X < 286) & (C.Y >= CH - 28) & (C.Y < CH) & (((C.X + C.Y) % 6 == 0) | ((C.X - C.Y) % 6 == 0)); C.cor(tela_, hexa('#2a1a48'))
buraco = C.elipse(214, CH - 12, 14, 12); C.a[tela_ & buraco] = SNAP[tela_ & buraco] if False else C.a[tela_ & buraco]
for y in (CH - 34, CH - 31):
    C.cor((C.X >= 94) & (C.X < 292) & (C.Y == y + np.round(1.2 * np.sin(C.X / 5.0 + y)).astype(int)), ESC)
    for x in range(96, 290, 6): C.px(x, y - 1, ESC, 1, 3)
def poste(x, alt, lado=1):
    C.px(x, CH - alt, ESC, 3, alt); C.px(x + 2, CH - alt, hexa('#8a3a78'), 1, alt); C.px(x - 1, CH - 4, ESC, 5, 4)
    C.cor(C.linha(x + 1, CH - alt, x + 1 + lado * 16, CH - alt - 5, 2), ESC); C.px(x + lado * 12 + (0 if lado > 0 else -4), CH - alt - 4, ESC, 8, 3); C.px(x + lado * 13 + (0 if lado > 0 else -3), CH - alt - 1, LAMP, 6, 2)
    lx = x + lado * 16; CONES.append((lx, CH - alt)); return lx, CH - alt
CONES = []; P1 = poste(360, 104); P2 = poste(86, 96, -1)
for (xa, ya), (xb, yb), sag in (((0, 150), (362, CH - 108), 16), ((362, CH - 108), (640, 140), 22), ((0, 166), (88, CH - 100), 8)):
    for i in range(xa, xb):
        t = (i - xa) / (xb - xa); y = ya + (yb - ya) * t + sag * 4 * t * (1 - t); C.px(i, I(y), ESC, 1, 1)
C.px(200, 177, ESC, 7, 13); C.px(202, 179, LED, 3, 3); C.px(202, 183, hexa('#3a2a1a'), 3, 3); C.px(202, 187, hexa('#1a3a2a'), 3, 3)
# lixeira, barris, hidrante, cones
P(C, C.ret(292, CH - 20, 26, 20, 1), rampa('#2a5a5a'), nl=1, ns=2); C.px(290, CH - 22, hexa('#1c3a40'), 30, 3); C.px(296, CH - 14, hexa('#1c3a40'), 18, 1); C.px(296, CH - 8, hexa('#1c3a40'), 18, 1); C.xad(C.ret(292, CH - 6, 26, 6), hexa('#1c3a40'))
for bx_ in (560, 574):
    b = C.ret(bx_, CH - 20, 12, 20, 2); P(C, b, rampa('#8a3a3a'), nl=1, ns=2, luz=(1, 0)); C.px(bx_, CH - 15, hexa('#4a1c2c'), 12, 1); C.px(bx_, CH - 8, hexa('#4a1c2c'), 12, 1)
for kk, c in ((1, FOGO[3]), (.7, FOGO[2]), (.42, FOGO[1])): C.cor(C.poli([(574, CH - 20), (576 - 2 * kk, CH - 20 - 9 * kk), (580, CH - 20 - 16 * kk), (583 + kk, CH - 20 - 8 * kk), (586, CH - 20)]), c)
# ---- rua
C.cor(C.Y >= CH, hexa('#5a4488')); C.cor(C.Y == CH, hexa('#ff9d72')); C.cor(C.Y == CH + 1, hexa('#a85a7a')); C.cor((C.Y == CH + 2), hexa('#55386a'))
C.cor((C.Y >= CH + 3) & (C.Y < CH + 6) & (C.X % 16 == 0), hexa('#2b2045')); C.cor(C.Y == CH + 6, hexa('#241a3c'))
C.cor(C.Y >= CH + 7, hexa('#544080')); C.cor(C.Y >= CH + 16, hexa('#4c3a76')); C.xad((C.Y >= CH + 14) & (C.Y < CH + 16), hexa('#4c3a76')); C.cor(C.Y >= CH + 23, hexa('#44336c')); C.xad((C.Y >= CH + 21) & (C.Y < CH + 23), hexa('#44336c'))
for x in range(10, W, 64): C.px(x, CH + 15, hexa('#f0d070'), 26, 2); C.xad(C.ret(x, CH + 15, 26, 2), hexa('#544080'), 1)
for _ in range(60):
    x, y = rnd.randint(0, W), rnd.randint(CH + 8, CH + 25); C.cor(C.linha(x, y, x + rnd.randint(3, 12), y + rnd.randint(-1, 2)), hexa('#241a3c'))
for _ in range(90): C.px(rnd.randint(0, W - 2), rnd.randint(CH + 7, CH + 25), hexa(rnd.choice(('#4a3a6a', '#241a3c', '#55386a'))), rnd.randint(1, 2), 1)
for mx in (150, 500): C.cor(C.elipse(mx, CH + 19, 12, 3), hexa('#241a3c')); C.cor(C.elipse(mx, CH + 19, 10, 2.2), hexa('#4a3a6a')); C.px(mx - 7, CH + 19, hexa('#241a3c'), 15, 1); C.px(mx, CH + 17, hexa('#241a3c'), 1, 5)
POCAS = np.zeros((H, W), bool)
for x, y, rx in ((90, CH + 11, 26), (262, CH + 21, 34), (418, CH + 9, 24), (556, CH + 20, 30), (330, CH + 12, 14)):
    m = C.elipse(x, y, rx, 2.8) | C.elipse(x + rx * .5, y + 1, rx * .5, 2); POCAS |= m; C.cor(m, hexa('#6a50a0')); C.cor(C.faixa(m, 0, 1, 1), hexa('#241a3c'))
for _ in range(26):
    x, y = rnd.randint(0, W - 6), rnd.randint(CH + 8, CH + 25); w = rnd.randint(2, 5); C.px(x, y, hexa('#1c1432'), w, 2); C.px(x, y, hexa('#6a4a7a'), w, 1)
# ---- subsolo
SUB = CH + 27
C.cor(C.Y >= SUB, hexa('#120b22')); C.cor(C.Y >= SUB + 3, hexa('#5a3a5a')); C.xad((C.Y >= SUB + 3) & (C.Y < SUB + 8), hexa('#74506a')); C.cor(C.Y >= SUB + 8 + np.round(1.6 * np.sin(C.X / 13.0)), hexa('#4e3252'))
C.cor(C.Y >= SUB + 20 + np.round(2 * np.sin(C.X / 17.0)), hexa('#42294a'))
for _ in range(30):
    x, y = rnd.randint(4, W - 6), rnd.randint(SUB + 9, SUB + 24); r = rnd.randint(2, 4); P(C, C.elipse(x, y, r * 1.4, r), rampa(['#1a1228', '#2e2240', '#4a3a60', '#6f5c88', '#9a88b0']), esf=(x + r * .5, y - r * .7, r * 1.4))
for x in range(20, W, 70):
    for k in range(3): C.cor(C.linha(x + k * 9, SUB + 3, x + k * 9 + rnd.randint(-5, 5), SUB + rnd.randint(9, 20)), hexa('#4a2c3a'))
T0 = SUB + 26; tun = C.Y >= T0
C.cor(tun, hexa('#5c3a70')); C.cor(tun & ((C.Y - T0) % 5 == 0), hexa('#2e1c48'))
for row in range(12):
    for bx_ in range(-8 + (5 if row % 2 else 0), W, 11):
        C.px(bx_, T0 + row * 5 + 1, hexa('#2e1c48'), 1, 4)
        if rnd.random() < .2: C.px(bx_ + 1, T0 + row * 5 + 1, hexa(rnd.choice(('#6e4884', '#4a2c60', '#7a4c80'))), 10, 4)
C.cor((C.Y >= T0) & (C.Y < T0 + 3), hexa('#1c1230')); C.cor(C.Y == T0 + 3, hexa('#6a4a7a'))
vao = (C.Y >= T0 + 8) & (C.Y < H - 9); C.cor(vao, hexa('#2a1a44')); C.xad((C.Y >= T0 + 6) & (C.Y < T0 + 10), hexa('#2a1a44'))
for x in range(40, W, 120):
    C.px(x, T0 + 3, hexa('#2a1a3a'), 10, H - T0); C.px(x, T0 + 3, hexa('#4a3058'), 2, H - T0); C.px(x + 2, T0 + 8, hexa('#1c1230'), 1, 30)
CN = rampa(['#0f2230', '#1c4450', '#2f6e74', '#4fa39a', '#8fd8c0'])
cn = C.ret(0, T0 + 12, W, 9); P(C, cn, CN, nl=2, ns=3); C.cor(cn & (C.Y == T0 + 13), CN[4])
for x in range(30, W, 96): P(C, C.ret(x, T0 + 10, 6, 13, 1), CN, nl=2, ns=3); C.px(x + 2, T0 + 12, CN[4], 1, 1); C.px(x + 2, T0 + 20, CN[0], 1, 1)
for gx in (150, 500): P(C, C.ret(gx - 4, SUB + 1, 8, T0 - SUB + 10, 1), CN, nl=1, ns=2, luz=(1, 0)); C.px(gx - 5, T0 + 8, CN[1], 10, 3)
C.px(236, T0 + 19, CN[0], 6, 3); C.px(238, T0 + 22, GOSMA, 2, 6); C.px(239, T0 + 30, GOSMA, 1, 3)
lodo = C.Y >= H - 9; C.cor(lodo, hexa('#1f5a3a')); C.cor(C.Y == H - 9, GOSMA); C.cor((C.Y == H - 8) & ((C.X // 3 + C.X // 7) % 3 == 0), hexa('#d8ffe0')); C.xad((C.Y >= H - 7) & (C.Y < H - 4), hexa('#2f7a4a')); C.cor(C.elipse(239, H - 9, 8, 2), hexa('#d8ffe0'))
for x in (80, 300, 420, 590): C.cor(C.elipse(x, H - 6, 4, 2), hexa('#3a9a5a')); C.px(x, H - 8, hexa('#d8ffe0'), 2, 1)
ossos = hexa('#cfc2d8'); C.px(456, SUB + 14, ossos, 9, 1); C.px(455, SUB + 13, ossos, 2, 3); C.px(464, SUB + 13, ossos, 2, 3); C.cor(C.elipse(44, SUB + 15, 4, 3.4), ossos); C.px(42, SUB + 15, NOITE, 2, 2); C.px(45, SUB + 15, NOITE, 2, 2); C.px(42, SUB + 18, ossos, 5, 2); C.px(43, SUB + 19, NOITE, 1, 1); C.px(45, SUB + 19, NOITE, 1, 1)
# rato no cano
C.px(336, T0 + 9, hexa('#4a3a50'), 7, 3); C.px(342, T0 + 8, hexa('#4a3a50'), 3, 3); C.px(344, T0 + 9, LED, 1, 1); C.cor(C.linha(336, T0 + 11, 330, T0 + 10), hexa('#8a6a7a'))

PERTO = (np.abs(C.a[:, :, :3].astype(int) - SNAP[:, :, :3].astype(int)).sum(2) > 0) | (C.Y >= CH)
for lx, ly in CONES:
    mescla(C.poli([(lx - 3, ly + 1), (lx + 3, ly + 1), (lx + 44, CH), (lx - 44, CH)]), hexa('#ffe9a0'), .07); mescla(C.poli([(lx - 2, ly + 1), (lx + 2, ly + 1), (lx + 22, CH), (lx - 22, CH)]), hexa('#ffe9a0'), .06)
base = Image.fromarray(C.a, "RGBA"); LZ = []; MK = Image.new("RGBA", (W, H))
def luz(x, y, r, cor, f=1.0): LZ.append((x, y, r, cor, f))
def poe(sp, x, pe_, esp=False, sombra=True, rim=1.0):
    if esp: sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
    sp = ilumina(sp, f=rim); bb = sp.getbbox()
    if sombra:
        s = Tela(W, H); s.a[s.elipse(x + (bb[0] + bb[2]) / 2, pe_, (bb[2] - bb[0]) * .46, 2.6)] = (14, 9, 30, 140); base.alpha_composite(s.img())
    y0 = pe_ - bb[3] + 1; base.alpha_composite(sp, (int(x), int(y0))); MK.alpha_composite(sp, (int(x), int(y0))); return x, y0
def rastro(x0, y0, x1, y1):
    s = Tela(W, H); s.cor(s.linha(x0, y0, x1, y1), FOGO[2]); dx, dy = x1 - x0, y1 - y0
    s.cor(s.linha(x0 + dx * .45, y0 + dy * .45, x1, y1), FOGO[1]); s.cor(s.linha(x0 + dx * .8, y0 + dy * .8, x1, y1, 2), FOGO[0]); base.alpha_composite(s.img())
    s = Tela(W, H)
    for a in range(9):
        an = pi * .5 + (a - 4) * .32; d = 3 + (a * 7) % 6; s.px(I(x1 + math.cos(an) * d + 2), I(y1 - abs(math.sin(an)) * d + 2), GOSMA if a % 3 else hexa('#3a9a5a'), 1 + a % 2, 1)
    base.alpha_composite(s.img()); luz(x1, y1, 16, GOSMA, .5)
def voando(sp, x, y, ang):
    s = ilumina(sp.transpose(Image.FLIP_LEFT_RIGHT)).rotate(ang, resample=Image.NEAREST, expand=True); base.alpha_composite(s, (x, y))
fila = [
 ('s', tanque(True), -96, CH + 8, False), ('s', barreira(3), 244, CH + 7, False), ('s', bruto(.2), 486, CH + 8, True),
 ('s', soldado('tiro'), 104, CH + 13, False), ('s', zumbi(.15, tipo='obra'), 408, CH + 13, True), ('s', zumbi(.7, tipo='medico'), 474, CH + 14, True),
 ('x', None, 0, CH + 12, False), ('s', mina(), 384, CH + 15, False),
 ('s', soldado('mira'), 16, CH + 25, False), ('s', ninho(True), 214, CH + 23, False), ('s', soldado('tiro'), 152, CH + 26, False),
 ('s', arame(5), 376, CH + 26, False), ('s', zumbi(.55, True, 'escritorio'), 356, CH + 23, True), ('s', zumbi(.3, tipo='punk'), 440, CH + 26, True), ('s', zumbi(.85, tipo='capuz'), 520, CH + 25, True), ('s', mina(), 560, CH + 22, False)]
EX = (456, CH - 44)
for tp, sp, x, p_, esp in sorted(fila, key=lambda t: t[3]):
    if tp == 'x':
        for k in range(10):
            r = 9 + k * 2.4; s = Tela(W, H); s.a[s.elipse(EX[0] + 10 + k * 5, EX[1] - 20 - k * 12, r * 1.3, r)] = (70, 44, 100, 150); base.alpha_composite(s.img())
        e = explosao(22); base.alpha_composite(e, (EX[0] - 44, EX[1] - 44)); voando(zumbi(.2, tipo='capuz'), 380, CH - 168, 62); voando(zumbi(.6, True, 'escritorio'), 470, CH - 190, -118)
        s = Tela(W, H)
        for k in range(14):
            a = pi + k * .26; s.px(I(EX[0] + math.cos(a) * (40 + k * 3 % 17)), I(EX[1] + math.sin(a) * (38 + k * 5 % 23)), hexa(('#1c1432', '#55386a', '#3a2250')[k % 3]), 2 + k % 2, 2)
        base.alpha_composite(s.img())
    else: poe(sp, x, p_, esp, sombra=(sp.width > 30))
# rastros de bala e luzes
rastro(104 + 104, CH + 13 - 57, 440, CH - 34); rastro(152 + 104, CH + 26 - 57, 404, CH - 22); rastro(214 + 156, CH + 23 - 40, 500, CH - 16); rastro(214 + 156, CH + 23 - 40, 432, CH - 12)
luz(104 + 110, CH - 44, 40, FOGO[1], .8); luz(152 + 110, CH - 31, 40, FOGO[1], .8); luz(214 + 160, CH - 17, 44, FOGO[1], .8); luz(-96 + 336, CH - 76, 80, FOGO[1], 1.0)
luz(EX[0], EX[1], 76, FOGO[2], .9); luz(580, CH - 30, 40, FOGO[2], .7)
luz(301, 185, 46, NEON1, .7); luz(101, 199, 34, NEON2, .6); luz(447, 206, 40, NEON3, .6); luz(584, 194, 36, NEON1, .6); luz(P1[0], CH - 8, 46, LAMP, .4); luz(P2[0], CH - 8, 46, LAMP, .4); luz(36, CH - 22, 30, NEON2, .4)
luz(392, CH + 13, 12, LED, .7); luz(568, CH + 20, 12, LED, .7)
for x in range(0, W, 60): luz(x + 20, H - 8, 34, GOSMA, .55)
# fagulhas
s = Tela(W, H)
for cx, cy, n, sp_ in ((EX[0], EX[1], 46, 90), (606, CH - 40, 22, 50), (206, CH - 80, 12, 40), (580, CH - 40, 10, 30)):
    for _ in range(n):
        x, y = I(cx + rnd.gauss(0, sp_ * .5)), I(cy - abs(rnd.gauss(0, sp_ * .6)) + 6)
        if 0 <= x < W - 2 and 0 <= y < CH + 20: s.px(x, y, rnd.choice((FOGO[1], FOGO[2], BRASA, FOGO[3])), 1, rnd.randint(1, 2))
base.alpha_composite(s.img())
# ---- iluminação dinâmica em degraus pontilhados
a = np.array(base).astype(float); rgb = a[:, :, :3]
LIT = (PERTO | (np.array(MK)[:, :, 3] > 0)).astype(float)[:, :, None]
em = np.zeros((H, W), bool)
for c in EMISS: em |= (rgb == np.array(c)).all(2)
Lm = np.zeros((H, W, 3))
for x, y, r, cor, f in LZ: Lm += np.exp(-(((C.X - x) ** 2 + (C.Y - y) ** 2) / float(r * r)) * 2.2)[:, :, None] * (np.array(cor) / 255.0) * f
Lm = np.clip(np.floor(Lm * 7 + lim[:, :, None]) / 7, 0, 1.0)
orig = rgb.copy(); rgb[:] = np.clip(rgb * (1 + Lm * 1.05 * LIT) + Lm * 14 * LIT, 0, 255); rgb[em] = orig[em]
# reflexo nas poças
src = np.clip((CH - (C.Y - CH) * 2.6 - 2).astype(int), 0, H - 1); sxx = np.clip(C.X + ((C.Y % 2) * 2 - 1), 0, W - 1)
ref = rgb[src, sxx]; rgb[POCAS] = rgb[POCAS] * .45 + ref[POCAS] * .6
# brilho
Lg = np.zeros_like(rgb); Lg[em] = orig[em]; Li = Image.fromarray(Lg.astype(np.uint8))
halo = np.array(Li.filter(ImageFilter.GaussianBlur(6))).astype(float) * 1.0 + np.array(Li.filter(ImageFilter.GaussianBlur(2.2))).astype(float) * .6
rgb[:] = np.clip(rgb + halo, 0, 255)
# ---- primeiro plano em silhueta
F = Tela(W, H); PR = (12, 8, 26)
for (xa, ya), (xb, yb), sag in (((0, 20), (640, 44), 30), ((0, 8), (420, -2), 22)):
    for i in range(xa, xb):
        t = (i - xa) / float(xb - xa); F.px(i, I(ya + (yb - ya) * t + sag * 4 * t * (1 - t)), PR, 1, 2)
F.cor(F.poli([(626, 0), (634, 0), (640, 110), (640, 360), (636, 360)]), PR)
F.cor(F.poli([(0, 360), (0, 318), (18, 310), (30, 322), (52, 318), (74, 334), (96, 340), (120, 360)]), PR); F.cor(F.linha(22, 316, 34, 280, 2) | F.linha(50, 320, 44, 292, 2) | F.linha(34, 280, 40, 276, 2), PR)
fa = np.array(F.img()).astype(float); fm = fa[:, :, 3] > 0; tp = fm & ~desl(fm, 0, 1); fa[tp, :3] = (120, 50, 110)
rgb[fm] = fa[fm, :3]
im = Image.fromarray(a.astype(np.uint8), "RGBA").convert("RGB").resize((W * E, H * E), Image.NEAREST)
# ---- acabamento: leve separação de cor, linhas de varredura, vinheta
b = np.array(im).astype(float); o = b.copy()
yy, xx = np.mgrid[:H * E, :W * E]; o[yy % 2 == 1] *= .97
vy, vx = (yy - H * E / 2) / (H * E / 2), (xx - W * E / 2) / (W * E / 2); o *= (1 - .16 * np.clip(vx * vx * .6 + vy * vy * .55, 0, 1))[:, :, None]
Image.fromarray(np.clip(o, 0, 255).astype(np.uint8)).save(sys.argv[1]); print("ok")
