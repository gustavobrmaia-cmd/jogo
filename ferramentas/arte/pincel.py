# Pincel de pixel art: tela RGBA pequena com formas nítidas (sem borrão), paletas com mudança de matiz e contorno automático.
import colorsys
import numpy as np
from PIL import Image

def hexa(c):
    if isinstance(c, (tuple, list)): return tuple(int(v) for v in c[:3])
    c = c.lstrip('#'); return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))

def rampa(cor, n=6, claro=0.42, escuro=0.55):
    """n tons do mais escuro ao mais claro; a sombra puxa para o azul/roxo e a luz para o amarelo (cara de pixel art)."""
    r, g, b = [v / 255 for v in hexa(cor)]; h, l, s = colorsys.rgb_to_hls(r, g, b); out = []
    for i in range(n):
        k = i / (n - 1) * 2 - 1.0        # -1 escuro .. 0 base .. 1 claro
        ll = l * (1 + k * escuro) if k < 0 else l + (1 - l) * k * claro
        alvo = 0.70 if k < 0 else 0.14
        d = ((alvo - h + 0.5) % 1) - 0.5; hh = (h + d * abs(k) * 0.10) % 1
        ss = min(1, s * (1 + 0.10 * abs(k)))
        out.append(tuple(int(round(v * 255)) for v in colorsys.hls_to_rgb(hh, max(0, min(1, ll)), ss)))
    return out

class Tela:
    def __init__(s, w, h): s.w, s.h = w, h; s.a = np.zeros((h, w, 4), np.uint8)
    def px(s, x, y, c, al=255):
        x, y = int(x), int(y)
        if 0 <= x < s.w and 0 <= y < s.h: s.a[y, x] = (*hexa(c), al)
    def ret(s, x, y, w, h, c, al=255):
        x, y, w, h = int(x), int(y), int(w), int(h); x0, y0, x1, y1 = max(0, x), max(0, y), min(s.w, x + w), min(s.h, y + h)
        if x1 > x0 and y1 > y0: s.a[y0:y1, x0:x1] = (*hexa(c), al)
    def moldura(s, x, y, w, h, c): s.ret(x, y, w, 1, c); s.ret(x, y + h - 1, w, 1, c); s.ret(x, y, 1, h, c); s.ret(x + w - 1, y, 1, h, c)
    def arred(s, x, y, w, h, c, r=1):
        for j in range(h):
            k = max(0, r - j, r - (h - 1 - j)); s.ret(x + k, y + j, w - 2 * k, 1, c)
    def oval(s, cx, cy, rx, ry, c, al=255):
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1.0: s.px(x, y, c, al)
    def linha(s, x0, y0, x1, y1, c):
        n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
        for i in range(n + 1): s.px(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), c)
    def cola(s, o, x, y):
        x, y = int(x), int(y)
        for j in range(o.h):
            for i in range(o.w):
                p = o.a[j, i]
                if p[3] and 0 <= x + i < s.w and 0 <= y + j < s.h: s.a[y + j, x + i] = p
    def tem(s, x, y): return 0 <= x < s.w and 0 <= y < s.h and s.a[y, x, 3] > 0
    def contorno(s, c, diag=False):
        m = s.a[:, :, 3] > 0; f = np.zeros_like(m)
        f[1:] |= m[:-1]; f[:-1] |= m[1:]; f[:, 1:] |= m[:, :-1]; f[:, :-1] |= m[:, 1:]
        if diag: f[1:, 1:] |= m[:-1, :-1]; f[:-1, :-1] |= m[1:, 1:]; f[1:, :-1] |= m[:-1, 1:]; f[:-1, 1:] |= m[1:, :-1]
        s.a[f & ~m] = (*hexa(c), 255); return s
    def espelha(s):
        o = Tela(s.w, s.h); o.a = s.a[:, ::-1].copy(); return o
    def gira(s, n):
        a = np.rot90(s.a, n).copy(); o = Tela(a.shape[1], a.shape[0]); o.a = a; return o
    def troca(s, mapa):
        o = Tela(s.w, s.h); o.a = s.a.copy()
        for de, para in mapa.items():
            m = np.all(s.a[:, :, :3] == hexa(de), axis=2) & (s.a[:, :, 3] > 0); o.a[m, :3] = hexa(para)
        return o
    def img(s): return Image.fromarray(s.a, 'RGBA')

def empacota(pecas, larg=512):
    """junta {nome: Tela} numa folha; devolve (imagem, {nome: [x, y, w, h]})"""
    ordem = sorted(pecas.items(), key=lambda p: (-p[1].h, -p[1].w)); x = y = linha = 0; pos = {}
    for nome, t in ordem:
        if x + t.w > larg: x = 0; y += linha + 1; linha = 0
        pos[nome] = [x, y, t.w, t.h]; x += t.w + 1; linha = max(linha, t.h)
    img = Image.new('RGBA', (larg, y + linha + 1), (0, 0, 0, 0))
    for nome, t in ordem: img.paste(t.img(), tuple(pos[nome][:2]))
    return img, pos

def volume(D, bolas, cor, sem=1, textura=0.0, n=7, claro=0.42, escuro=0.58, fresta=0.55, H=None, luz=(-0.55, -0.62, 0.56)):
    """forma com volume: bolas = [(x, y, raio, altura)]; a luz vem de cima à esquerda, com fresta escura entre uma bola e outra.
    textura > 0 põe folhinhas. É a base das copas, da fumaça e do que for redondo."""
    H = H or D; t = Tela(D, H); r = np.array(rampa(cor, n, claro, escuro), np.uint8); rs = np.random.RandomState(sem)
    Y, X = np.mgrid[0:H, 0:D].astype(float); topo = np.full((H, D), -99.0); seg = np.full((H, D), -99.0); NX = np.zeros((H, D)); NY = np.zeros((H, D)); NZ = np.ones((H, D))
    for x, y, q, h in bolas:
        d2 = ((X - x) ** 2 + (Y - y) ** 2) / (q * q); m = d2 <= 1; z = np.where(m, h + q * np.sqrt(np.clip(1 - d2, 0, 1)), -99.0); novo = z > topo
        seg = np.where(novo, topo, np.maximum(seg, z)); topo = np.where(novo, z, topo)
        NX = np.where(novo, (X - x) / q, NX); NY = np.where(novo, (Y - y) / q, NY); NZ = np.where(novo, np.sqrt(np.clip(1 - d2, 0, 1)), NZ)
    dentro = topo > -90; L = NX * luz[0] + NY * luz[1] + NZ * luz[2]
    cx, cy = (D - 1) / 2, (H - 1) / 2; geral = -((X - cx) / cx + (Y - cy) / cy) * 0.22
    tom = 0.42 + L * 0.42 + geral
    tom -= np.where((seg > -90) & (topo - seg < 1.3), fresta * 0.3, 0)
    if textura:
        f = rs.rand(H, D); tom += np.where(f > 0.80, textura, np.where(f < 0.16, -textura, 0)); tom[1:] += np.where(f[:-1] > 0.80, -textura * 0.5, 0)
    k = np.clip(np.rint(tom * (n - 1)), 0, n - 1).astype(int); t.a[dentro, :3] = r[k[dentro]]; t.a[dentro, 3] = 255; return t
