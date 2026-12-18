# Cenário em camadas (céu, cidade longe, cidade meio, perto com neon, chão com subsolo). Brilho já assado.
import sys, os
from PIL import ImageFilter
from base import *
from maquinas import TIJ, ACO, MAD, AMA, minerio
CH = 238            # linha onde começa a calçada
VH = 360            # altura da vista
RUA = 84            # calçada + asfalto (faixa de profundidade do 2.5D)
SUBH = 120          # subsolo: fora do bunker é a mina velha; o bunker (fortaleza.py) é desenhado por cima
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

# CÉUS: um por clima (js/jogo/arte/cena.js CLIMAS). grad = cores de cima para baixo; alto = o céu de cima (celular em pé).
CEUS = {
    'ceu':   dict(grad=['#2a1a66', '#4a2488', '#8a2c96', '#d63c86', '#ff6a5a', '#ff9a48', '#ffd870'], alto=['#0e0830', '#190e48', '#2a1a66'], estrelas=1,
                  astro=(.5, 196, 84, ['#ffb866', '#ffdf8a', '#fff3c0'], '#ff8548'), nuvens=['#6a2470', '#c8456a', '#ff8a5c', '#4a1c62'], passaros=True),
    'ceu_o': dict(grad=['#120b3c', '#22145e', '#3e2084', '#6e2c92', '#a83c8c', '#dc5a7a', '#ff9070'], alto=['#070420', '#0c0730', '#120b3c'], estrelas=2,
                  astro=(.36, 232, 60, ['#ff7a5c', '#ffa870', '#ffd8a0'], '#e8506a'), nuvens=['#2e1658', '#6a3084', '#c05080', '#1e0e44']),
    'ceu_n': dict(grad=['#060824', '#0a0f38', '#0f184e', '#162666', '#1e367e', '#284a96', '#3460aa'], alto=['#020314', '#04051c', '#060824'], estrelas=4,
                  astro=(.68, 74, 34, ['#5a78c8', '#dfe8ff', '#ffffff'], None), crateras='#b4c4ec', nuvens=['#0e1844', '#20347a', '#4a68b8', '#080e30']),
    'ceu_t': dict(grad=['#080a1c', '#0e1228', '#161c38', '#1e2848', '#2a3858', '#384a6a', '#4a5e7c'], alto=['#04050e', '#060814', '#080a1c'], estrelas=0,
                  astro=None, nuvens=['#10162e', '#243050', '#40557a', '#0a0e20'], muitas=3),
    'ceu_v': dict(grad=['#34446e', '#4a5c88', '#6a7aa2', '#8e98b8', '#b0b4c8', '#d0c8cc', '#f0dcc4'], alto=['#161e44', '#243058', '#34446e'], estrelas=.3,
                  astro=(.4, 168, 44, ['#e8d4bc', '#f6ead4', '#fffaf0'], None), nuvens=['#62729e', '#94a0c0', '#c8cce0', '#50608e'], muitas=2),
    'ceu_x': dict(grad=['#03121a', '#062228', '#0a3836', '#105244', '#1a7052', '#32965c', '#62c46c'], alto=['#01080e', '#020d14', '#03121a'], estrelas=1.5,
                  astro=(.3, 84, 28, ['#2c8a5c', '#b8ffc8', '#eafff0'], None), crateras='#8ae0a4', nuvens=['#093430', '#1a664e', '#48b06a', '#052424']),
    'ceu_s': dict(grad=['#12031a', '#24082a', '#400c38', '#661244', '#92204c', '#c03852', '#e85c5c'], alto=['#06010c', '#0c0214', '#12031a'], estrelas=1.5,
                  astro=(.5, 128, 62, ['#8a1438', '#f04a5e', '#ff9c8c'], '#b0203e'), crateras='#d83c54', nuvens=['#340a2c', '#761844', '#c63c5a', '#1e061c']),
}
def degrade(C, cores, y0, y1):
    lim = B4[C.Y % 4, C.X % 4]; n = len(cores) - 1
    for i in range(n):
        a, b = y0 + (y1 - y0) * i / n, y0 + (y1 - y0) * (i + 1) / n
        r = (C.Y >= a) & (C.Y < b); t = np.round((C.Y - a) / (b - a) * 8) / 8; C.a[r & (t <= lim), :3] = hexa(cores[i]); C.a[r & (t > lim), :3] = hexa(cores[i + 1])
def estrelas(C, rnd, n, ymax):
    for _ in range(int(n)):
        x, y = rnd.randint(1, C.w - 2), rnd.randint(1, ymax); C.px(x, y, hexa(rnd.choice(('#d8c8ff', '#8a7ac8', '#ffffff', '#6a5aa8'))))
        if rnd.random() < .08: C.px(x - 1, y, hexa('#8a7ac8'), 3, 1); C.px(x, y - 1, hexa('#8a7ac8'), 1, 3); C.px(x, y, hexa('#ffffff'))
def ceu(tipo='ceu', W=1120, extra=380):
    cf = CEUS[tipo]; C = Tela(W, CH + 2); rnd = random.Random(11); C.a[:, :, 3] = 255
    degrade(C, cf['grad'], 0, CH + 2)
    estrelas(C, rnd, W * 140 // 800 * cf['estrelas'], 92 if cf['estrelas'] <= 1 else 150)
    if cf['astro']:
        fx_, sy, r, cs, risca = cf['astro']; sx = W * fx_
        C.cor(C.elipse(sx, sy, r, r), hexa(cs[0])); C.cor(C.elipse(sx, sy, r * .93, r * .93), hexa(cs[1])); C.cor(C.elipse(sx, sy, r * .81, r * .81), hexa(cs[2]))
        if risca:
            for i, y in enumerate(range(int(sy - r * .24), int(sy + r * .72), max(4, int(r * .12)))): C.cor(C.elipse(sx, sy, r, r) & (C.Y >= y) & (C.Y < y + 1 + i // 2), hexa(risca))
        if cf.get('crateras'):
            for dx, dy, cr in ((-.3, -.25, .2), (.25, .1, .26), (-.1, .4, .16), (.42, -.38, .1), (-.5, .2, .09)):
                C.cor(C.elipse(sx + dx * r, sy + dy * r, cr * r, cr * r * .85) & C.elipse(sx, sy, r * .8, r * .8), hexa(cf['crateras']))
    nv = cf['nuvens']; lista = [(120, 116, 84), (330, 90, 62), (450, 146, 96), (50, 162, 60), (600, 110, 54), (250, 156, 50), (560, 60, 40), (180, 50, 46), (720, 136, 70), (760, 76, 44), (870, 112, 76), (950, 58, 48), (1020, 152, 84), (1085, 94, 52)]
    for k in range(1, cf.get('muitas', 1)):
        lista += [((x * 7 + 190 * k) % W, 20 + (y * 3 + 47 * k) % 190, rx + 30 * k) for x, y, rx in lista[:14]]
    for x, y, rx in lista:
        g_ = 1.6 if cf.get('muitas') else 1
        m = C.elipse(x, y, rx, 4 * g_) | C.elipse(x + rx * .3, y - 4 * g_, rx * .5, 3.4 * g_) | C.elipse(x - rx * .4, y + 3 * g_, rx * .4, 2.4 * g_)
        C.cor(m, hexa(nv[0])); C.cor(C.faixa(m, 0, 1, 2), hexa(nv[1])); C.cor(C.faixa(m, 0, 1, 1), hexa(nv[2])); C.cor(C.faixa(m, 0, -1, 1), hexa(nv[3]))
    if cf.get('passaros'):
        for bx_, by_ in ((90, 70), (104, 76), (300, 40), (410, 100), (690, 58)): C.px(bx_, by_, hexa('#1c1034'), 2, 1); C.px(bx_ - 2, by_ - 1, hexa('#1c1034'), 2, 1); C.px(bx_ + 2, by_ - 1, hexa('#1c1034'), 2, 1)
    base = C.img()
    # céu alto (celular em pé mostra muito mais céu)
    A = Tela(W, extra); A.a[:, :, 3] = 255; degrade(A, cf['alto'], 0, extra)
    estrelas(A, rnd, W * extra // 900 * max(.4, cf['estrelas']), extra - 2)
    out = Image.new("RGBA", (W, extra + base.height)); out.paste(A.img(), (0, 0)); out.paste(base, (0, extra))
    return out
# só o que brilha (janelas, neon, lâmpadas) + um halo: à noite o jogo soma isto por cima da camada escurecida
def emissivo(im, lim=226):
    a = np.array(im.convert("RGBA")).astype(np.int32); v = a[..., :3].max(axis=2); mn = a[..., :3].min(axis=2)
    m = (a[..., 3] > 200) & (v >= lim) & (v - mn >= 60)
    o = np.zeros_like(a); o[m] = a[m]; o[..., 3] = np.where(m, 255, 0)
    nucleo = Image.fromarray(o.astype(np.uint8), "RGBA")
    pre = o.copy().astype(np.float32); pre[..., :3] *= (pre[..., 3:4] / 255.0)
    bl = np.array(Image.fromarray(pre.astype(np.uint8), "RGBA").filter(ImageFilter.GaussianBlur(4))).astype(np.float32)
    al = np.clip(bl[..., 3] * 1.7, 0, 150); rgb = np.where(bl[..., 3:4] > 1, bl[..., :3] / np.maximum(bl[..., 3:4], 1) * 255, 0)
    halo = np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8); out = Image.fromarray(halo, "RGBA"); out.alpha_composite(nucleo)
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
    # subsolo fora do bunker: terra em camadas, pedras, veios de minério e a galeria da mina velha (por onde vêm os escavadores)
    ond = lambda a, f, d=0: np.round(a * np.sin(C.X * T2 * f + d))
    C.cor(C.Y >= S, hexa('#120b22')); C.cor(C.Y >= S + 3, hexa('#5a3a5a')); C.xad((C.Y >= S + 3) & (C.Y < S + 7), hexa('#74506a'))
    for y0, a_, f_, d_, c in ((15, 2, 5, 0, '#4a2f52'), (27, 2.5, 3, 1, '#3c2748')):
        C.cor(C.Y >= S + y0 + ond(a_, f_, d_), hexa(c)); C.xad((C.Y >= S + y0 - 2 + ond(a_, f_, d_)) & (C.Y < S + y0 + ond(a_, f_, d_)), hexa(c))
    PED = rampa(['#1a1228', '#2e2240', '#4a3a60', '#6f5c88', '#9a88b0'])
    for _ in range(44):
        x, y = rnd.randint(6, W - 8), rnd.randint(S + 16, S + 34); r = rnd.randint(2, 4); P(C, C.elipse(x, y, r * 1.4, r), PED, esf=(x + r * .5, y - r * .7, r * 1.4))
    CN = rampa(['#0f2230', '#1c4450', '#2f6e74', '#4fa39a', '#8fd8c0']); cn = C.ret(0, S + 7, W, 5); P(C, cn, CN, nl=1, ns=2)
    for x in range(30, W, 80): P(C, C.ret(x, S + 6, 4, 7, 1), CN, nl=1, ns=2)
    for gx in (150, 470): P(C, C.ret(gx - 3, S + 1, 6, 8, 1), CN, nl=1, ns=2, luz=(1, 0))
    def cristal(x, y, s_, c):
        m = C.poli([(x, y - 3 * s_), (x + 2 * s_, y), (x, y + 2 * s_), (x - 2 * s_, y)]); C.cor(dil(m), hexa('#1a1228')); C.cor(m, c); C.px(x - 1, y - s_, hexa('#ffffff'), 1, 1)
    for vx, vy in ((70, S + 24), (232, S + 29), (396, S + 22), (560, S + 30)):
        for i in range(7): cristal(vx + rnd.randint(-16, 16), vy + rnd.randint(-5, 5), rnd.choice((1, 1, 1.5)), rnd.choice((NEON3, NEON3, AMA[3], hexa('#c88cff'))))
    G1 = H - 12; teto = S + 38 + ond(2.5, 6) + ond(1.5, 13, 1); gal = (C.Y >= teto) & (C.Y < G1)
    C.cor(gal, hexa('#221634'))
    for _ in range(150):
        x, y = rnd.randint(0, W - 10), rnd.randint(S + 42, G1 - 6); C.cor(gal & C.ret(x, y, rnd.randint(3, 9), rnd.randint(1, 2)), hexa(rnd.choice(('#2b1c40', '#1b112b', '#2b1c40', '#34224c'))))
    C.xad(gal & (C.Y < teto + 8), hexa('#150e22')); C.cor(gal & (C.Y < teto + 2), hexa('#150e22'))
    for _ in range(16): cristal(rnd.randint(8, W - 8), rnd.randint(S + 54, G1 - 22), 1, hexa(rnd.choice(('#3a8aa0', '#7a5ab0', '#3a8aa0'))))
    for n_, x in enumerate(range(40, W, 128)):   # escoras de madeira e lampiões
        for dx in (0, 44): P(C, C.ret(x + dx, S + 40, 5, G1 - S - 40) & (C.Y >= teto - 1), MAD, nl=1, ns=1, luz=(1, 0))
        P(C, C.ret(x - 5, S + 43, 59, 5), MAD, nl=1, ns=1); C.cor(C.linha(x + 5, S + 62, x + 17, S + 48, 2), MAD[1]); C.cor(C.linha(x + 43, S + 62, x + 31, S + 48, 2), MAD[1])
        if n_ % 2 == 0: C.px(x + 24, S + 48, ESC, 1, 6); C.px(x + 21, S + 54, ESC, 7, 2); C.px(x + 22, S + 56, LAMP, 5, 2)
    # trilho, chão de terra, poças de gosma e um carrinho largado
    C.cor(C.Y >= G1, hexa('#2a1c3c')); C.cor(C.Y == G1, hexa('#5a466e')); C.cor(C.Y >= G1 + 4, hexa('#1a1028')); C.xad((C.Y >= G1 + 4) & (C.Y < G1 + 7), hexa('#2a1c3c'))
    for x in range(2, W, 8): C.px(x, G1 - 2, MAD[1], 4, 2)
    C.cor(C.Y == G1 - 3, ACO[2]); C.cor((C.Y == G1 - 3) & (C.X % 16 == 0), ACO[4])
    for x in (110, 330, 598): C.cor(C.elipse(x, G1 + 1, 11, 2), hexa('#3a9a5a')); C.cor(C.elipse(x - 1, G1, 7, 1), GOSMA)
    cr = C.poli([(488, G1 - 19), (514, G1 - 19), (511, G1 - 7), (491, G1 - 7)]); P(C, cr, escura(ACO), nl=1, ns=2); C.cor(cr & (C.Y < G1 - 17), ACO[3])
    for x in (495, 507): P(C, C.elipse(x, G1 - 5, 3, 3), ACO, esf=(x + 1, G1 - 6, 4))
    for i, x in enumerate((494, 501, 508)): minerio(C, x, G1 - 19, 1.1, i + 3)
    im = brilho(C.img(), 4, .4); C2 = Tela(W, H); C2.a = np.array(im)
    for x in range(40, W, 256):
        for lg, ff in ((40, .1), (20, .08)):
            m = C2.poli([(x + 21, S + 58), (x + 27, S + 58), (x + 24 + lg, G1), (x + 24 - lg, G1)]) & gal
            C2.a[m, :3] = (C2.a[m, :3] * (1 - ff) + np.array(hexa('#ffe9a0')) * ff).astype(np.uint8)
    return brilho(C2.img(), 4, .35)

def gerar(pasta):
    os.makedirs(pasta, exist_ok=True); r = {}
    for nome, im in [(k, ceu(k)) for k in CEUS] + [('longe', longe()), ('meio', meio()), ('chao', chao())]: im.save(os.path.join(pasta, nome + '.png'), optimize=True); r[nome] = im
    for nome in ('longe', 'meio'): emissivo(r[nome]).save(os.path.join(pasta, nome + '_e.png'), optimize=True)
    p, cones = perto(); r['perto'] = p
    for i in range(3):
        c = p.crop((i * 1000, 0, i * 1000 + 1000, p.height)); c.save(os.path.join(pasta, 'perto%d.png' % i), optimize=True); emissivo(c).save(os.path.join(pasta, 'perto%d_e.png' % i), optimize=True)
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
