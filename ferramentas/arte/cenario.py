# Cenário em camadas (céu, cidade longe, cidade meio, perto com neon, chão com subsolo). Brilho já assado.
import sys, os
from PIL import ImageFilter
from base import *
from maquinas import TIJ, ACO, MAD, AMA
CH = 238            # linha onde começa a calçada
VH = 360            # altura da vista
RUA = 84            # calçada + asfalto (faixa de profundidade do 2.5D)
SUBH = 128          # subsolo: terra + galeria das fábricas + lodo
ESC = hexa('#150e2a')
B4 = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16
def veu(C, m, c, t):  # mistura cor: onde já tem tinta mistura; onde está vazio vira tinta meio transparente
    tem = m & (C.a[:, :, 3] > 0); C.a[tem, :3] = (C.a[tem, :3] * (1 - t) + np.array(c) * t).astype(np.uint8)
    vaz = m & (C.a[:, :, 3] == 0); C.a[vaz, :3] = c; C.a[vaz, 3] = int(255 * t)
def brilho(im, raio=5, forca=.5):
    a = np.array(im); em = np.zeros(a.shape[:2], bool)
    for c in EMISS: em |= (a[:, :, :3] == np.array(c)).all(2) & (a[:, :, 3] == 255)
    g = np.zeros_like(a); g[em] = a[em]; halo = Image.fromarray(g, "RGBA").filter(ImageFilter.GaussianBlur(raio)); h = np.array(halo).astype(float); h[:, :, 3] = np.clip(h[:, :, 3] * forca * 2.2, 0, 150)
    mx = h[:, :, :3].max(2, keepdims=True); h[:, :, :3] = np.where(mx > 0, h[:, :, :3] * 255.0 / np.maximum(mx, 1), 0)
    out = im.copy(); out.alpha_composite(Image.fromarray(h.astype(np.uint8), "RGBA")); o = np.array(out); o[em] = a[em]; return Image.fromarray(o, "RGBA")

def ceu(W=1120, extra=380):
    C = Tela(W, CH + 2); rnd = random.Random(11); lim = B4[C.Y % 4, C.X % 4]; C.a[:, :, 3] = 255
    fx = [(0, '#2a1a66'), (40, '#4a2488'), (82, '#8a2c96'), (124, '#d63c86'), (164, '#ff6a5a'), (202, '#ff9a48'), (CH + 2, '#ffd870')]
    for (y0, c0), (y1, c1) in zip(fx, fx[1:]):
        r = (C.Y >= y0) & (C.Y < y1); t = np.round((C.Y - y0) / (y1 - y0) * 8) / 8; C.a[r & (t <= lim), :3] = hexa(c0); C.a[r & (t > lim), :3] = hexa(c1)
    for _ in range(W * 140 // 800):
        x, y = rnd.randint(0, W - 1), rnd.randint(0, 92); C.px(x, y, hexa(rnd.choice(('#d8c8ff', '#8a7ac8', '#ffffff', '#6a5aa8'))))
        if rnd.random() < .08: C.px(x - 1, y, hexa('#8a7ac8'), 3, 1); C.px(x, y - 1, hexa('#8a7ac8'), 1, 3); C.px(x, y, hexa('#ffffff'))
    sx, sy = W * .5, 196
    C.cor(C.elipse(sx, sy, 84, 84), hexa('#ffb866')); C.cor(C.elipse(sx, sy, 78, 78), hexa('#ffdf8a')); C.cor(C.elipse(sx, sy, 68, 68), hexa('#fff3c0'))
    for i, y in enumerate(range(int(sy) - 20, int(sy) + 60, 10)): C.cor(C.elipse(sx, sy, 84, 84) & (C.Y >= y) & (C.Y < y + 1 + i // 2), hexa('#ff8548'))
    for x, y, rx in ((120, 116, 84), (330, 90, 62), (450, 146, 96), (50, 162, 60), (600, 110, 54), (250, 156, 50), (560, 60, 40), (180, 50, 46), (720, 136, 70), (760, 76, 44), (870, 112, 76), (950, 58, 48), (1020, 152, 84), (1085, 94, 52)):
        m = C.elipse(x, y, rx, 4) | C.elipse(x + rx * .3, y - 4, rx * .5, 3.4) | C.elipse(x - rx * .4, y + 3, rx * .4, 2.4)
        C.cor(m, hexa('#6a2470')); C.cor(C.faixa(m, 0, 1, 2), hexa('#c8456a')); C.cor(C.faixa(m, 0, 1, 1), hexa('#ff8a5c')); C.cor(C.faixa(m, 0, -1, 1), hexa('#4a1c62'))
    for bx_, by_ in ((90, 70), (104, 76), (300, 40), (410, 100), (690, 58)): C.px(bx_, by_, hexa('#1c1034'), 2, 1); C.px(bx_ - 2, by_ - 1, hexa('#1c1034'), 2, 1); C.px(bx_ + 2, by_ - 1, hexa('#1c1034'), 2, 1)
    base = C.img()
    # céu alto (celular em pé mostra muito mais céu): noite com estrelas por cima do pôr do sol
    A = Tela(W, extra); A.a[:, :, 3] = 255; lim = B4[A.Y % 4, A.X % 4]
    fx = [(0, '#0e0830'), (extra * .45, '#190e48'), (extra, '#2a1a66')]
    for (y0, c0), (y1, c1) in zip(fx, fx[1:]):
        r = (A.Y >= y0) & (A.Y < y1); t = np.round((A.Y - y0) / (y1 - y0) * 8) / 8; A.a[r & (t <= lim), :3] = hexa(c0); A.a[r & (t > lim), :3] = hexa(c1)
    for _ in range(W * extra // 900):
        x, y = rnd.randint(1, W - 2), rnd.randint(1, extra - 2); A.px(x, y, hexa(rnd.choice(('#d8c8ff', '#8a7ac8', '#ffffff', '#6a5aa8', '#6a5aa8'))))
        if rnd.random() < .07: A.px(x - 1, y, hexa('#8a7ac8'), 3, 1); A.px(x, y - 1, hexa('#8a7ac8'), 1, 3); A.px(x, y, hexa('#ffffff'))
    out = Image.new("RGBA", (W, extra + base.height)); out.paste(A.img(), (0, 0)); out.paste(base, (0, extra))
    return out

def predio(C, x, w, h, cor, luzc, nivel, sem, base):
    rnd = random.Random(sem); W = C.w; cb, cl = hexa(cor), hexa(luzc); esc = mist(cb, NOITE, .35); top = base - h; m = C.ret(x, top, w, h + 2)
    for _ in range(rnd.randint(1, 3)):
        qx = x + rnd.randint(-2, w - 4); qw, qh = rnd.randint(4, 14), rnd.randint(4, 18)
        m &= ~C.poli([(qx, top - 1), (qx + qw, top - 1), (qx + qw - rnd.randint(0, 4), top + qh), (qx + rnd.randint(0, 3), top + qh * .6)])
        if nivel: C.cor(C.linha(qx + 2, top + qh * .5, qx + 3, top - rnd.randint(2, 7)), esc); C.cor(C.linha(qx + qw - 3, top + qh * .4, qx + qw, top - rnd.randint(1, 6)), esc)
    C.cor(m, cb); C.cor(m & ~desl(m, -1, 0), cl); C.cor(m & ~desl(m, 1, 0), esc)
    if nivel:
        for fy_ in range(top + 9, base - 4, 11): C.cor(m & (C.Y == fy_), mist(cb, cl, .35))
        for jy in range(top + 4, base - 8, 11):
            for jx in range(x + 3, x + w - 5, 7):
                u = rnd.random(); v = rnd.random()
                if 0 <= jx < W - 4 and 0 <= jy and m[jy, jx] and m[jy + 4, jx + 3]:
                    cj = JAN1 if u < .09 else JAN2 if u < .13 else mist(cb, NOITE, .55) if u < .6 else mist(cb, cl, .3)
                    C.px(jx, jy, cj, 4, 5); C.px(jx, jy + 5, mist(cb, cl, .5), 4, 1)
                    if u < .13 and v < .5: C.px(jx, jy, mist(cj, NOITE, .5), 2, 5)
                    if u > .9: C.cor(C.linha(jx, jy + 4, jx + 3, jy), mist(cb, cl, .6))
        if rnd.random() < .5:
            tx = x + rnd.randint(3, max(4, w - 12)); C.px(tx, top - 9, esc, 8, 7); C.px(tx - 1, top - 10, cb, 10, 1); C.px(tx + 1, top - 2, esc, 1, 3); C.px(tx + 6, top - 2, esc, 1, 3); C.px(tx + 7, top - 8, cl, 1, 6)
        if rnd.random() < .6: ax = x + rnd.randint(2, w - 3); C.px(ax, top - rnd.randint(10, 24), esc, 1, 24); C.px(ax - 2, top - 8, esc, 5, 1)
        if rnd.random() < .35:
            for k in range(top + 8, base - 10, 11): C.cor(C.linha(x + w - 2, k, x + w + 5, k + 5) | C.linha(x + w + 5, k + 5, x + w - 2, k + 11), esc); C.px(x + w - 2, k, esc, 8, 1)
        if rnd.random() < .4: C.px(x + rnd.randint(2, w - 8), top + rnd.randint(14, max(15, h - 20)), mist(cb, cl, .6), 6, 4)
    else:
        for _ in range(rnd.randint(0, 4)): C.px(x + rnd.randint(2, w - 3), top + rnd.randint(4, h - 4), hexa('#ffb070'), 1, 2)
        if rnd.random() < .4: C.px(x + w // 2, top - rnd.randint(8, 18), cb, 1, 20)
def fileira(C, cor, luzc, hmin, hmax, passo, nivel, sem, base, enrola=True):
    rnd = random.Random(sem); x = 0; W = C.w; lst = []
    while x < W - (hmin // 3 if enrola else 0):
        w = rnd.randint(22, 48); h = rnd.randint(hmin, hmax); lst.append((x, w, h, rnd.randint(0, 99999))); x += w + rnd.randint(passo[0], passo[1])
    for (x, w, h, s) in lst:
        for dx in ((-W, 0, W) if enrola else (0,)):
            if x + dx + w + 10 > 0 and x + dx - 10 < W: predio(C, x + dx, w, h, cor, luzc, nivel, s, base)
def fumaca(C, x, y, n, rnd, g=1.0, alfa=.3):
    cx, cy = x, y
    for k in range(n):
        r = (5 + k * 1.7) * g; cx += rnd.uniform(1, 6) * g; cy -= rnd.uniform(6, 10) * g
        for j in range(4):
            ox_, oy_ = rnd.uniform(-r, r) * .7, rnd.uniform(-r, r) * .5; m = C.elipse(cx + ox_, cy + oy_, r * rnd.uniform(.8, 1.3), r * rnd.uniform(.6, 1))
            veu(C, m, hexa('#4a2a6a'), alfa); veu(C, m & (C.Y > cy + oy_ + r * .25), hexa('#e8607a'), .08)

def longe(W=640):
    H = 150; C = Tela(W, H); fileira(C, '#b04a90', '#e86a90', 60, 124, (-4, 8), 0, 21, H)
    g = np.clip((C.Y - (H - 80)) / 80.0, 0, 1) * .5; tem = C.a[:, :, 3] > 0; C.a[tem, :3] = (C.a[tem, :3] * (1 - g[tem][:, None]) + np.array(hexa('#ff9a62')) * g[tem][:, None]).astype(np.uint8)
    return C.img()
def meio(W=960):
    H = 190; C = Tela(W, H); rnd = random.Random(5); fileira(C, '#6a3290', '#b04a96', 46, 150, (2, 30), 1, 33, H)
    g = np.clip((C.Y - (H - 46)) / 46.0, 0, 1) * .3; tem = C.a[:, :, 3] > 0; C.a[tem, :3] = (C.a[tem, :3] * (1 - g[tem][:, None]) + np.array(hexa('#ff8a5c')) * g[tem][:, None]).astype(np.uint8)
    for x, y, n, gg in ((176, 80, 9, 1), (504, 100, 8, 1), (760, 90, 8, .8)): fumaca(C, x, y, n, rnd, gg)
    return brilho(C.img(), 3, .35)

def placa(C, x, y, w, h, cor, tipo):
    C.px(x - 1, y - 1, hexa('#120b24'), w + 2, h + 2); C.cor(C.ret(x, y, w, h) & ~C.ret(x + 1, y + 1, w - 2, h - 2), cor); C.px(x + w // 2, y + h + 1, hexa('#120b24'), 1, 5); cx, cy = x + w // 2, y + h // 2
    if tipo == 'seta': C.px(x + 4, cy - 1, cor, w - 12, 2); C.cor(C.poli([(x + w - 9, cy - 5), (x + w - 4, cy), (x + w - 9, cy + 4)]), cor)
    if tipo == 'mais': C.px(cx - 1, y + 3, cor, 3, h - 6); C.px(x + 3, cy - 1, cor, w - 6, 3)
    if tipo == 'copo': C.cor(C.poli([(cx - 6, y + 3), (cx + 6, y + 3), (cx, cy + 1)]), cor); C.px(cx, cy, cor, 1, 5); C.px(cx - 3, y + h - 4, cor, 7, 1)
    if tipo == 'caveira': C.cor(C.elipse(cx, cy - 1, 5, 4.4), cor); C.px(cx - 3, cy + 2, cor, 7, 3); C.px(cx - 3, cy - 2, hexa('#120b24'), 2, 2); C.px(cx + 1, cy - 2, hexa('#120b24'), 2, 2); C.px(cx - 1, cy + 3, hexa('#120b24'), 1, 2); C.px(cx + 1, cy + 3, hexa('#120b24'), 1, 2)
    if tipo == 'raio': C.cor(C.poli([(cx + 2, y + 2), (cx - 4, cy + 1), (cx, cy + 1), (cx - 2, y + h - 2), (cx + 4, cy - 1), (cx, cy - 1)]), cor)
    if tipo == 'barras':
        for i in range(3): C.px(x + 4 + i * 5, y + h - 4 - i * 3, cor, 3, 2 + i * 3)
def muro_t(C, x, w, h, base, rnd, quebra=True):
    m = C.ret(x, base - h, w, h + 1)
    if quebra: m &= ~C.poli([(x + w * .55, base - h - 1), (x + w + 1, base - h - 1), (x + w + 1, base - h * .35), (x + w * .8, base - h * .5), (x + w * .7, base - h * .8)])
    C.cor(m, hexa('#5a3478')); C.cor(m & ((C.Y - base) % 5 == 0), hexa('#2c1a4a'))
    for row in range(h // 5 + 2):
        for bx_ in range(x - 8 + (4 if row % 2 else 0), x + w, 9):
            yy = base - 5 * row; C.cor(m & C.ret(bx_, yy - 5, 1, 5), hexa('#1c1034'))
            if rnd.random() < .22: C.cor(m & C.ret(bx_ + 1, yy - 4, 8, 4), hexa(rnd.choice(('#6c4290', '#48286a', '#7a4a8a'))))
    C.cor(m & ~desl(m, 0, 1), hexa('#c8507f')); C.cor(m & ~desl(m, -1, 0), hexa('#8a3a78')); return m
def poste(C, x, alt, base, lado=1):
    C.px(x, base - alt, ESC, 3, alt); C.px(x + 2, base - alt, hexa('#8a3a78'), 1, alt); C.px(x - 1, base - 4, ESC, 5, 4)
    C.cor(C.linha(x + 1, base - alt, x + 1 + lado * 16, base - alt - 5, 2), ESC); C.px(x + lado * 12 + (0 if lado > 0 else -4), base - alt - 4, ESC, 8, 3); C.px(x + lado * 13 + (0 if lado > 0 else -3), base - alt - 1, LAMP, 6, 2)
    return x + lado * 16, base - alt
def cerca(C, x0, x1, base):
    for x in range(x0, x1 + 1, 46): C.px(x, base - 30, ESC, 2, 30); C.px(x - 1, base - 31, ESC, 4, 1); C.cor(C.linha(x, base - 28, x - 6, base - 34), ESC); C.px(x + 1, base - 30, hexa('#8a3a78'), 1, 30)
    tela_ = (C.X >= x0) & (C.X < x1) & (C.Y >= base - 28) & (C.Y < base) & (((C.X + C.Y) % 6 == 0) | ((C.X - C.Y) % 6 == 0)); C.cor(tela_ & (C.a[:, :, 3] == 0) | tela_, hexa('#2a1a48'))
    for y in (base - 34, base - 31):
        C.cor((C.X >= x0 - 6) & (C.X < x1 + 6) & (C.Y == y + np.round(1.2 * np.sin(C.X / 5.0 + y)).astype(int)), ESC)
        for x in range(x0 - 4, x1 + 4, 6): C.px(x, y - 1, ESC, 1, 3)
def perto(W=3000):
    H = 200; C = Tela(W, H); rnd = random.Random(8); base = H; cones = []
    # prédios escuros de perto (com vãos)
    x = -10
    while x < W:
        w = rnd.randint(24, 50); h = rnd.randint(34, 110)
        if rnd.random() < .62: predio(C, x, w, h, '#3a2466', '#7a3c8a', 1, rnd.randint(0, 99999), base)
        x += w + rnd.randint(6, 70)
    # placas de neon
    x = 60
    while x < W - 40:
        tp = rnd.choice(('seta', 'mais', 'copo', 'caveira', 'raio', 'barras')); cor = rnd.choice((NEON1, NEON2, NEON3)); w, h = (34, 18) if tp == 'seta' else (rnd.choice((18, 20, 22)), rnd.choice((18, 20)))
        placa(C, x, base - rnd.randint(48, 92), w, h, cor, tp); x += rnd.randint(130, 260)
    # trechos: muro de tijolo, cerca, loja, vazio
    x = 0
    while x < W:
        u = rnd.random(); larg = rnd.randint(50, 80)
        if u < .34:
            hh = rnd.randint(28, 52); muro_t(C, x, larg, hh, base, rnd, rnd.random() < .6)
            if rnd.random() < .5: C.cor(C.linha(x + 14, base - hh + 12, x + 26, base - hh + 24, 2) | C.linha(x + 26, base - hh + 12, x + 14, base - hh + 24, 2), rnd.choice((NEON1, NEON2, NEON3)))
            for _ in range(rnd.randint(0, 2)):
                px_, py_ = x + rnd.randint(4, larg - 14), base - rnd.randint(16, max(17, hh - 14)); C.px(px_, py_, hexa(rnd.choice(('#c8c0dc', '#e8b83a', '#d86a5a'))), 9, 12)
                for i, lw in enumerate((7, 5, 6)): C.px(px_ + 1, py_ + 2 + i * 3, hexa('#3a2250'), lw, 1)
        elif u < .58: larg = rnd.choice((92, 138, 184)); cerca(C, x + 4, x + 4 + larg, base); larg += 8
        elif u < .7:
            P(C, C.ret(x + 6, base - 20, 26, 20, 1), rampa('#2a5a5a'), nl=1, ns=2); C.px(x + 4, base - 22, hexa('#1c3a40'), 30, 3); C.px(x + 10, base - 14, hexa('#1c3a40'), 18, 1); C.px(x + 10, base - 8, hexa('#1c3a40'), 18, 1); larg = 44
        elif u < .82:
            for bx_ in (x + 6, x + 20):
                b = C.ret(bx_, base - 20, 12, 20, 2); P(C, b, rampa('#8a3a3a'), nl=1, ns=2, luz=(1, 0)); C.px(bx_, base - 15, hexa('#4a1c2c'), 12, 1); C.px(bx_, base - 8, hexa('#4a1c2c'), 12, 1)
            for kk, c in ((1, FOGO[3]), (.7, FOGO[2]), (.42, FOGO[1])): C.cor(C.poli([(x + 20, base - 20), (x + 22 - 2 * kk, base - 20 - 9 * kk), (x + 26, base - 20 - 16 * kk), (x + 29 + kk, base - 20 - 8 * kk), (x + 32, base - 20)]), c)
            larg = 44
        x += larg + rnd.randint(10, 60)
    # postes com cone de luz e fios
    ant = None
    for i, x in enumerate(range(90, W, 270)):
        lx, ly = poste(C, x + rnd.randint(-20, 20), rnd.randint(92, 106), base, 1 if i % 2 == 0 else -1); cones.append((lx, ly))
        if ant:
            (xa, ya), (xb, yb) = ant, (lx, ly); sag = 20
            for xi in range(int(xa), int(xb)): t = (xi - xa) / float(xb - xa); C.px(xi, I(ya + 3 + (yb - ya) * t + sag * 4 * t * (1 - t)), ESC, 1, 1)
        ant = (lx, ly)
    im = brilho(C.img(), 5, .5); C2 = Tela(W, H); C2.a = np.array(im)
    for lx, ly in cones:
        veu(C2, C2.poli([(lx - 3, ly + 1), (lx + 3, ly + 1), (lx + 44, base), (lx - 44, base)]), hexa('#ffe9a0'), .08); veu(C2, C2.poli([(lx - 2, ly + 1), (lx + 2, ly + 1), (lx + 22, base), (lx - 22, base)]), hexa('#ffe9a0'), .07)
    return C2.img(), cones

def chao(W=640):
    H = RUA + SUBH; C = Tela(W, H); rnd = random.Random(4); C.a[:, :, 3] = 255; S = RUA; T2 = 2 * pi / W
    # calçada e asfalto
    C.cor(C.Y >= 0, hexa('#5a4488')); C.cor(C.Y == 0, hexa('#ff9d72')); C.cor(C.Y == 1, hexa('#a85a7a')); C.cor(C.Y == 2, hexa('#55386a'))
    C.cor((C.Y >= 3) & (C.Y < 8) & (C.X % 16 == 0), hexa('#2b2045')); C.cor(C.Y == 8, hexa('#241a3c')); C.cor(C.Y == 9, hexa('#7a5a9a'))
    tons = ('#58448a', '#544080', '#4f3c7a', '#4a3874', '#44336c')
    for i, c in enumerate(tons):
        y0 = 10 + i * (S - 10) // len(tons); C.cor(C.Y >= y0, hexa(c))
        if i: C.xad((C.Y >= y0 - 2) & (C.Y < y0), hexa(c))
    FY = 10 + (S - 10) // 2
    for x in range(10, W, 64): C.px(x, FY, hexa('#f0d070'), 26, 2); C.xad(C.ret(x, FY, 26, 2), hexa('#544080'), 1)
    for _ in range(110):
        x, y = rnd.randint(0, W - 14), rnd.randint(11, S - 3); C.cor(C.linha(x, y, x + rnd.randint(3, 12), y + rnd.randint(-1, 2)), hexa('#241a3c'))
    for _ in range(170): C.px(rnd.randint(0, W - 3), rnd.randint(10, S - 2), hexa(rnd.choice(('#4a3a6a', '#241a3c', '#55386a', '#6a528e'))), rnd.randint(1, 2), 1)
    for mx in (150, 470): C.cor(C.elipse(mx, 22, 12, 3), hexa('#241a3c')); C.cor(C.elipse(mx, 22, 10, 2.2), hexa('#4a3a6a')); C.px(mx - 7, 22, hexa('#241a3c'), 15, 1); C.px(mx, 20, hexa('#241a3c'), 1, 5)
    for x, y, rx in ((90, 17, 26), (262, 66, 34), (418, 15, 24), (556, 70, 30), (330, 30, 14), (40, 58, 18), (200, 34, 16), (480, 54, 20)):
        m = C.elipse(x, y, rx, 2.8) | C.elipse(x + rx * .5, y + 1, rx * .5, 2); C.cor(m, hexa('#7a60b4')); C.cor(C.faixa(m, 0, 1, 1), hexa('#241a3c')); C.cor(C.faixa(m, 0, -1, 1) & (C.X % 3 == 0), hexa('#c8a0e0'))
    for _ in range(34):
        x, y = rnd.randint(0, W - 6), rnd.randint(11, S - 3); w = rnd.randint(2, 5); C.px(x, y, hexa('#1c1432'), w, 2); C.px(x, y, hexa('#6a4a7a'), w, 1)
    # subsolo: terra e uma galeria grande de tijolo (onde ficam as fábricas), cano, lâmpadas e lodo
    C.cor(C.Y >= S, hexa('#120b22')); C.cor(C.Y >= S + 3, hexa('#5a3a5a')); C.xad((C.Y >= S + 3) & (C.Y < S + 7), hexa('#74506a')); C.cor(C.Y >= S + 8 + np.round(1.6 * np.sin(C.X * T2 * 8)), hexa('#4e3252'))
    for _ in range(26):
        x, y = rnd.randint(6, W - 8), rnd.randint(S + 7, S + 12); r = rnd.randint(2, 3); P(C, C.elipse(x, y, r * 1.4, r), rampa(['#1a1228', '#2e2240', '#4a3a60', '#6f5c88', '#9a88b0']), esf=(x + r * .5, y - r * .7, r * 1.4))
    G0 = S + 15; G1 = H - 11; gal = (C.Y >= G0) & (C.Y < G1); C.cor(gal, hexa('#3c2858')); C.cor(gal & ((C.Y - G0) % 6 == 0), hexa('#241640'))
    for row in range((G1 - G0) // 6 + 1):
        for bx_ in range(-12 + (6 if row % 2 else 0), W, 12):
            C.cor(gal & C.ret(bx_, G0 + row * 6 + 1, 1, 5), hexa('#241640'))
            if rnd.random() < .22 and 0 <= bx_ < W - 12: C.cor(gal & C.ret(bx_ + 1, G0 + row * 6 + 1, 11, 5), hexa(rnd.choice(('#46306a', '#342050', '#4c3470', '#30204a'))))
    C.xad(gal & (C.Y < G0 + 26), hexa('#241640')); C.cor(gal & (C.Y < G0 + 10) & ((C.X + C.Y) % 2 == 0), hexa('#1c1230'))
    for x in range(0, W, 160):   # pilares
        pl = C.ret(x + 2, G0, 12, G1 - G0, 0); C.cor(pl, hexa('#4a3466')); C.cor(pl & (C.X == x + 2), hexa('#241640')); C.cor(pl & (C.X == x + 13), hexa('#7a5a9a')); C.cor(pl & (C.X == x + 12), hexa('#5c4480'))
        for yy in range(G0 + 8, G1, 12): C.cor(pl & (C.Y == yy), hexa('#342050'))
        C.px(x, G0 + 6, hexa('#5c4480'), 16, 3); C.px(x, G1 - 5, hexa('#5c4480'), 16, 5); C.px(x, G1 - 5, hexa('#7a5a9a'), 16, 1)
    vg = C.ret(0, G0, W, 6, 0); P(C, vg, ACO, nl=1, ns=2)
    for x in range(4, W, 16): C.px(x, G0 + 2, ACO[0], 1, 1); C.px(x + 1, G0 + 2, ACO[4], 1, 1)
    CN = rampa(['#0f2230', '#1c4450', '#2f6e74', '#4fa39a', '#8fd8c0']); cn = C.ret(0, G0 + 9, W, 6); P(C, cn, CN, nl=1, ns=2); C.cor(cn & (C.Y == G0 + 10), CN[4])
    for x in range(30, W, 80): P(C, C.ret(x, G0 + 7, 5, 10, 1), CN, nl=1, ns=2); C.px(x + 2, G0 + 9, CN[4], 1, 1)
    for gx in (150, 470): P(C, C.ret(gx - 4, S + 1, 8, G0 - S + 9, 1), CN, nl=1, ns=2, luz=(1, 0)); C.px(gx - 5, G0 + 6, CN[1], 10, 3)
    C.px(236, G0 + 15, CN[0], 6, 2); C.px(238, G0 + 17, GOSMA, 2, 5); C.px(239, G0 + 24, GOSMA, 1, 3)
    C.cor((C.Y >= G1 - 3) & (C.Y < G1), hexa('#6a5a8a')); C.cor(C.Y == G1 - 3, hexa('#a898c8')); C.cor((C.Y >= G1) & (C.Y < G1 + 3), hexa('#2a1c44')); C.cor((C.Y == G1 - 1) & (C.X % 24 == 0), hexa('#3c2858'))
    for x in range(8, W, 32): C.px(x, G1 + 1, hexa('#4a3466'), 14, 1)
    lodo = C.Y >= H - 8; C.cor(lodo, hexa('#1f5a3a')); C.cor(C.Y == H - 8, GOSMA); C.cor((C.Y == H - 7) & ((C.X // 3 + C.X // 7) % 3 == 0), hexa('#d8ffe0')); C.xad((C.Y >= H - 6) & (C.Y < H - 3), hexa('#2f7a4a'))
    for x in (80, 300, 420, 590): C.cor(C.elipse(x, H - 5, 4, 2), hexa('#3a9a5a')); C.px(x, H - 7, hexa('#d8ffe0'), 2, 1)
    C.px(336, G0 + 6, hexa('#6a5a70'), 7, 3); C.px(342, G0 + 5, hexa('#6a5a70'), 3, 3); C.px(344, G0 + 6, LED, 1, 1); C.cor(C.linha(336, G0 + 8, 330, G0 + 7), hexa('#8a6a7a'))
    im = brilho(C.img(), 4, .4); C2 = Tela(W, H); C2.a = np.array(im)
    for x in range(80, W, 160):   # lâmpadas penduradas com cone de luz
        C2.px(x, G0 + 6, ESC, 1, 12); C2.px(x - 4, G0 + 18, ESC, 9, 3); C2.px(x - 3, G0 + 21, LAMP, 7, 2)
        C2.a[C2.poli([(x - 4, G0 + 23), (x + 4, G0 + 23), (x + 50, G1 - 3), (x - 50, G1 - 3)]) & gal, :3] = (C2.a[C2.poli([(x - 4, G0 + 23), (x + 4, G0 + 23), (x + 50, G1 - 3), (x - 50, G1 - 3)]) & gal, :3] * .88 + np.array(hexa('#ffe9a0')) * .12).astype(np.uint8)
        C2.a[C2.poli([(x - 3, G0 + 23), (x + 3, G0 + 23), (x + 24, G1 - 3), (x - 24, G1 - 3)]) & gal, :3] = (C2.a[C2.poli([(x - 3, G0 + 23), (x + 3, G0 + 23), (x + 24, G1 - 3), (x - 24, G1 - 3)]) & gal, :3] * .9 + np.array(hexa('#ffe9a0')) * .1).astype(np.uint8)
    return brilho(C2.img(), 4, .35)

def gerar(pasta):
    os.makedirs(pasta, exist_ok=True); r = {}
    for nome, im in (('ceu', ceu()), ('longe', longe()), ('meio', meio()), ('chao', chao())): im.save(os.path.join(pasta, nome + '.png'), optimize=True); r[nome] = im
    p, cones = perto(); r['perto'] = p
    for i in range(3): p.crop((i * 1000, 0, i * 1000 + 1000, p.height)).save(os.path.join(pasta, 'perto%d.png' % i), optimize=True)
    return r, cones
def amostra(r, cam, W=640):
    T = VH - RUA - SUBH; v = Image.new("RGBA", (W, VH), (0, 0, 0, 255)); hc = r['ceu'].height; v.alpha_composite(r['ceu'].crop((240, hc - T, 240 + W, hc)))
    for nome, par in (('longe', .15), ('meio', .4)):
        im = r[nome]; off = int(cam * par) % im.width
        for k in (0, 1): v.alpha_composite(im, (k * im.width - off, T - im.height)) if k * im.width - off < W else None
    v.alpha_composite(r['perto'].crop((cam, r['perto'].height - T, cam + W, r['perto'].height)), (0, 0)); off = cam % 640
    for k in (0, 1): v.alpha_composite(r['chao'], (k * 640 - off, T))
    return v
if __name__ == "__main__":
    r, cones = gerar(sys.argv[1])
    for n, im in r.items(): print(n, im.size)
    if len(sys.argv) > 2:
        a = Image.new("RGB", (640, 724)); a.paste(amostra(r, 300).convert("RGB"), (0, 0)); a.paste(amostra(r, 1900).convert("RGB"), (0, 364)); a.resize((1280, 1448), Image.NEAREST).save(sys.argv[2])
