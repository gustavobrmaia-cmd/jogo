# pincel: motor de pintura de pixel art (formas com luz/sombra em tons, contorno por peça, contorno externo escuro)
import numpy as np, colorsys
from PIL import Image, ImageDraw
O = (26, 18, 38)
def hexa(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mist(a, b, t): return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))
def rampa(base):
    if isinstance(base, (list, tuple)): return [hexa(c) for c in base]
    r, g, b = [v / 255 for v in hexa(base)]; h, s, v = colorsys.rgb_to_hsv(r, g, b)
    def tom(alvo, f, s2, v2):
        d = ((alvo - h + .5) % 1) - .5
        return tuple(int(round(c * 255)) for c in colorsys.hsv_to_rgb((h + d * f) % 1, max(0, min(1, s2)), max(0, min(1, v2))))
    return [tom(.72, .22, s + .12, v * .50), tom(.72, .12, s + .06, v * .74), hexa(base), tom(.15, .10, s * .80, v + (1 - v) * .38), tom(.15, .18, s * .50, v + (1 - v) * .72)]
def escura(R): return [R[0], R[0], R[1], R[2], R[3]]
def desl(m, dx, dy):
    o = np.zeros_like(m); h, w = m.shape; dx, dy = int(dx), int(dy)
    o[max(dy, 0):h + min(dy, 0), max(dx, 0):w + min(dx, 0)] = m[max(-dy, 0):h + min(-dy, 0), max(-dx, 0):w + min(-dx, 0)]
    return o
def dil(m): return m | desl(m, 1, 0) | desl(m, -1, 0) | desl(m, 0, 1) | desl(m, 0, -1)
class Tela:
    def __init__(s, w, h):
        s.w, s.h = w, h; s.a = np.zeros((h, w, 4), np.uint8); s.r = np.zeros((h, w), bool); s.Y, s.X = np.mgrid[:h, :w]; s.Yl, s.Xl = s.Y, s.X
    def elipse(s, cx, cy, rx, ry): return ((s.X - cx) / rx) ** 2 + ((s.Y - cy) / ry) ** 2 <= 1
    def ret(s, x, y, w, h, r=0):
        dx = np.maximum(np.maximum(x + r - s.X, s.X - (x + w - 1 - r)), 0); dy = np.maximum(np.maximum(y + r - s.Y, s.Y - (y + h - 1 - r)), 0)
        return (dx * dx + dy * dy <= r * r + r * .6) if r else ((dx == 0) & (dy == 0))
    def poli(s, pts):
        im = Image.new('1', (s.w, s.h)); ImageDraw.Draw(im).polygon([(float(a), float(b)) for a, b in pts], fill=1); return np.array(im, bool)
    def linha(s, x0, y0, x1, y1, e=1):
        im = Image.new('1', (s.w, s.h)); ImageDraw.Draw(im).line([(x0, y0), (x1, y1)], fill=1, width=e); return np.array(im, bool)
    def capsula(s, x0, y0, x1, y1, r0, r1=None):
        r1 = r0 if r1 is None else r1; vx, vy = x1 - x0, y1 - y0; L = (vx * vx + vy * vy) or 1
        t = np.clip(((s.X - x0) * vx + (s.Y - y0) * vy) / L, 0, 1)
        return np.hypot(s.X - (x0 + t * vx), s.Y - (y0 + t * vy)) <= r0 + (r1 - r0) * t
    def cor(s, m, c): s.a[m] = (*c, 255); s.r &= ~m
    def cor_e(s, c): return (s.a[:, :, :3] == np.array(c)).all(2) & (s.a[:, :, 3] > 0)
    def faixa(s, m, dx, dy, n):
        f = np.zeros_like(m)
        for k in range(1, n + 1): f |= m & ~desl(m, -dx * k, -dy * k)
        return f
    def xad(s, m, c, par=0): s.a[m & ((s.X + s.Y) % 2 == par)] = (*c, 255)
    def apaga(s, m): s.a[m] = 0; s.r &= ~m
    def fy(s, a, b): return (s.Yl >= a) & (s.Yl < b)
    def fx(s, a, b): return (s.Xl >= a) & (s.Xl < b)
    def manchas(s, m, c, seed, n, r0, r1):
        import random
        rnd = random.Random(seed); ys, xs = np.nonzero(m)
        for _ in range(n if len(xs) else 0):
            i = rnd.randrange(len(xs)); s.a[m & Tela.elipse(s, xs[i], ys[i], rnd.uniform(r0, r1) * 1.7, rnd.uniform(r0, r1))] = (*c, 255)
    def px(s, x, y, c, w=1, h=1): s.cor(s.ret(x, y, w, h), c)
    def lado(s, m, dx, dy, n, c):  # faixa de n pixels na beirada do lado (dx,dy)
        f = np.zeros_like(m)
        for k in range(1, n + 1): f |= m & ~desl(m, -dx * k, -dy * k)
        s.a[f] = (*c, 255); return f
    def pinta(s, m, R, luz=(0, -1), nl=1, ns=1, borda=True, esf=None, plano=False):
        if borda:
            a = dil(m) & ~m; s.a[a] = (*mist(R[0], O, .5), 255); s.r |= a
        s.a[m] = (*R[2], 255); s.r &= ~m
        if plano: return m
        if esf:
            lx, ly, rr = esf; d = np.hypot(s.X - lx, s.Y - ly) / rr
            s.a[m & (d < .32)] = (*R[3], 255); s.a[m & (d >= .80)] = (*R[1], 255); s.a[m & (d >= 1.12)] = (*R[0], 255)
        else:
            if nl: s.lado(m, luz[0], luz[1], nl, R[3])
            if ns: s.lado(m, -luz[0], -luz[1], ns, R[1])
        return m
    def mapa(s, x, y, linhas, pal):
        for j, l in enumerate(linhas):
            for i, ch in enumerate(l):
                if ch not in ". ": s.px(x + i, y + j, pal[ch])
    def img(s):
        M = s.a[:, :, 3] > 0; e = s.r & M & dil(~M); s.a[e] = (*O, 255)
        return Image.fromarray(s.a, "RGBA")

class TelaK(Tela):  # mesma tela, com as medidas multiplicadas por k (detalhes de 1 pixel continuam finos)
    def __init__(s, w, h, k):
        Tela.__init__(s, int(round(w * k)), int(round(h * k))); s.k = k; s.Yl, s.Xl = s.Y / k, s.X / k
    def elipse(s, cx, cy, rx, ry): k = s.k; return Tela.elipse(s, cx * k, cy * k, rx * k, ry * k)
    def ret(s, x, y, w, h, r=0):
        k = s.k; x0, y0 = int(round(x * k)), int(round(y * k))
        return Tela.ret(s, x0, y0, max(1, int(round((x + w) * k)) - x0), max(1, int(round((y + h) * k)) - y0), int(round(r * k)))
    def poli(s, pts): return Tela.poli(s, [(a * s.k, b * s.k) for a, b in pts])
    def linha(s, x0, y0, x1, y1, e=1): k = s.k; return Tela.linha(s, x0 * k, y0 * k, x1 * k, y1 * k, e)
    def capsula(s, x0, y0, x1, y1, r0, r1=None): k = s.k; return Tela.capsula(s, x0 * k, y0 * k, x1 * k, y1 * k, r0 * k, None if r1 is None else r1 * k)
    def pinta(s, m, R, luz=(0, -1), nl=1, ns=1, borda=True, esf=None, plano=False):
        if esf: esf = tuple(v * s.k for v in esf)
        return Tela.pinta(s, m, R, luz, nl, ns, borda, esf, plano)
