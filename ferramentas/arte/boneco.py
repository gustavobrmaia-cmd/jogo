# -*- coding: utf-8 -*-
# =========================
# BONECO: desenho de personagem em pixel art com proporção real (cabeça pequena, pernas longas),
# montado por esqueleto: cada parte é uma forma (cápsula, caixa virada, elipse) pintada pixel a pixel
# com 4 tons (sombra, base, luz, brilho) conforme o lado que olha para a luz.
# Depois de montado: linha escura onde uma parte passa na frente de outra, contorno escuro por fora
# e a "luz de borda" colorida (azul de um lado, rosa do outro) que destaca o boneco no cenário escuro.
# Tudo em pixel inteiro, sem antialias: 1 pixel daqui = 1 pixel do jogo.
# =========================
import math
import numpy as np
from PIL import Image

def hexa(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def mist(a, b, t): return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))
def rampa(*c): return [hexa(x) if isinstance(x, str) else x for x in c]
ESCURO = (18, 13, 28)
def longe(R, f=.22): return [mist(R[0], ESCURO, f), mist(R[0], R[1], .25), mist(R[1], R[2], .2), R[2]]   # parte do lado de lá: 1 tom abaixo

LUZ = (-0.52, -0.85)   # de onde vem a luz (de cima, um pouco da esquerda)

class Quadro:
    def __init__(s, W, H, esc=1.0):
        s.W, s.H = W, H
        s.cor = np.zeros((H, W, 3), np.uint8); s.a = np.zeros((H, W), bool)
        s.grupo = np.zeros((H, W), np.int16); s.ordem = np.zeros((H, W), np.int32)
        s.emis = np.zeros((H, W), bool); s.n = 0; s.grupos = {}
        yy, xx = np.mgrid[0:H, 0:W]; s.X = (xx + 0.5) / esc; s.Y = (yy + 0.5) / esc   # esc > 1: as mesmas medidas rendem um boneco maior

    def _g(s, nome):
        if nome not in s.grupos: s.grupos[nome] = len(s.grupos) + 1
        return s.grupos[nome]

    def poe(s, m, tom, R, grupo, emis=False):
        s.n += 1
        cores = np.array(R[:4] if len(R) >= 4 else list(R) + [R[-1]] * (4 - len(R)), np.uint8)
        s.cor[m] = cores[np.clip(tom, 0, 3)][m]
        s.a |= m; s.grupo[m] = s._g(grupo); s.ordem[m] = s.n; s.emis[m] = emis
        return m

    def _tons(s, nx, ny, k, fino=False, brilho=None):
        l = (nx * LUZ[0] + ny * LUZ[1]) * k
        t = np.ones(s.X.shape, np.int8)
        if not fino: t[l > 0.40] = 2; t[l < -0.28] = 0
        else: t[l > 0.55] = 2; t[l < -0.5] = 0
        if brilho is not None: t[brilho] = 3
        return t

    def capsula(s, p0, p1, r0, r1, R, grupo, fino=None, emis=False, corte=None):
        ax, ay = p0; bx, by = p1; dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy or 1e-6
        t = np.clip(((s.X - ax) * dx + (s.Y - ay) * dy) / L2, 0, 1)
        px, py = ax + dx * t, ay + dy * t
        d = np.hypot(s.X - px, s.Y - py); r = r0 + (r1 - r0) * t
        m = d <= r
        if corte is not None: m &= corte
        dd = np.maximum(d, 1e-6)
        tom = s._tons((s.X - px) / dd, (s.Y - py) / dd, d / np.maximum(r, 1e-6), fino if fino is not None else max(r0, r1) < 1.7)
        return s.poe(m, tom, R, grupo, emis)

    def elipse(s, c, rx, ry, R, grupo, brilho=False, emis=False, corte=None):
        ex, ey = (s.X - c[0]) / rx, (s.Y - c[1]) / ry
        k = np.hypot(ex, ey); m = k <= 1
        if corte is not None: m &= corte
        kk = np.maximum(k, 1e-6); b = None
        if brilho: b = np.hypot(s.X - (c[0] + LUZ[0] * rx * .5), s.Y - (c[1] + LUZ[1] * ry * .5)) < 0.75
        return s.poe(m, s._tons(ex / kk, ey / kk, k, False, b), R, grupo, emis)

    def local(s, o, ang):   # coordenadas (u ao longo, v atravessado) de cada pixel num eixo virado
        c, n = math.cos(ang), math.sin(ang)
        X, Y = s.X - o[0], s.Y - o[1]
        return X * c + Y * n, -X * n + Y * c

    def caixa(s, o, ang, u0, u1, v0, v1, R, grupo, luz='cima', emis=False, tom=None, inclina=0.0):
        u, v = s.local(o, ang); v = v - inclina * (u - u0)
        m = (u >= u0) & (u <= u1) & (v >= v0) & (v <= v1)
        t = np.ones(s.X.shape, np.int8)
        if tom is not None: t[:] = tom
        elif luz == 'cima' and (v1 - v0) >= 1.9: t[v < v0 + 1] = 2; t[v > v1 - 1] = 0
        elif luz == 'cima': t[v < (v0 + v1) / 2] = 2 if (v1 - v0) > 1.2 else 1
        return s.poe(m, t, R, grupo, emis)

    def ponto(s, x, y, cor, grupo, emis=False):
        m = (np.floor(s.X) == math.floor(x)) & (np.floor(s.Y) == math.floor(y))
        return s.poe(m, np.zeros(s.X.shape, np.int8), [cor] * 4, grupo, emis)

    # ---------- formas livres e retoques (para os detalhes do boneco grande) ----------
    def mpoli(s, pts):
        """máscara de um polígono (regra par-ímpar)"""
        m = np.zeros(s.X.shape, bool); n = len(pts)
        for i in range(n):
            x0, y0 = pts[i]; x1, y1 = pts[(i + 1) % n]
            if y0 == y1: continue
            c = ((y0 <= s.Y) & (s.Y < y1)) | ((y1 <= s.Y) & (s.Y < y0))
            m ^= c & (s.X < x0 + (s.Y - y0) * (x1 - x0) / (y1 - y0))
        return m
    def mlinha(s, p0, p1, larg=0.5):
        ax, ay = p0; bx, by = p1; dx, dy = bx - ax, by - ay; L2 = dx * dx + dy * dy or 1e-6
        t = np.clip(((s.X - ax) * dx + (s.Y - ay) * dy) / L2, 0, 1)
        return np.hypot(s.X - (ax + dx * t), s.Y - (ay + dy * t)) <= larg
    def mcaixa(s, o, ang, u0, u1, v0, v1):
        u, v = s.local(o, ang); return (u >= u0) & (u <= u1) & (v >= v0) & (v <= v1)
    def melipse(s, c, rx, ry): return np.hypot((s.X - c[0]) / rx, (s.Y - c[1]) / ry) <= 1
    def do(s, grupo): return s.a & (s.grupo == s._g(grupo))
    def poligono(s, pts, R, grupo, tom=1, emis=False, corte=None):
        m = s.mpoli(pts)
        if corte is not None: m &= corte
        t = tom if isinstance(tom, np.ndarray) else np.full(s.X.shape, tom, np.int8)
        return s.poe(m, t, R, grupo, emis)
    def mancha(s, m, R, tom, grupo, emis=False):
        """pinta uma máscara como parte nova (entra na ordem: ganha linha de contato)"""
        return s.poe(m, np.full(s.X.shape, tom, np.int8), R, grupo, emis)
    def pinta(s, m, cor, grupo=None):
        """troca a cor de pixels que já existem (não muda de quem é o pixel)"""
        m = m & s.a
        if grupo is not None: m &= s.grupo == s._g(grupo)
        s.cor[m] = cor; return m
    def tinge(s, m, cor, f, grupo=None):
        m = m & s.a & ~s.emis
        if grupo is not None: m &= s.grupo == s._g(grupo)
        s.cor[m] = (s.cor[m].astype(np.float32) * (1 - f) + np.array(cor, np.float32) * f).astype(np.uint8); return m
    def escurece(s, m, f=.35, grupo=None): return s.tinge(m, ESCURO, f, grupo)
    def clareia(s, m, f=.3, grupo=None): return s.tinge(m, (255, 246, 226), f, grupo)

    def espelha(s):
        for n in ('cor', 'a', 'grupo', 'ordem', 'emis'): setattr(s, n, np.ascontiguousarray(getattr(s, n)[:, ::-1]))
        return s

    # ---------- acabamento ----------
    def acabar(s, contorno=ESCURO, borda_e=(96, 238, 226), borda_d=(226, 84, 188), forca_e=1.0, forca_d=1.0, contato=0.58):
        H, W = s.H, s.W
        def viz(a, dx, dy):
            o = np.zeros_like(a)
            ys = slice(max(0, dy), H + min(0, dy)); yo = slice(max(0, -dy), H + min(0, -dy))
            xs = slice(max(0, dx), W + min(0, dx)); xo = slice(max(0, -dx), W + min(0, -dx))
            o[ys, xs] = a[yo, xo]; return o
        cor = s.cor.astype(np.float32)
        # 1) linha de contato: o pixel da parte de baixo, colado numa parte que passa por cima (de outro grupo)
        escurece = np.zeros((H, W), bool)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            g2 = viz(s.grupo, dx, dy); o2 = viz(s.ordem, dx, dy); a2 = viz(s.a, dx, dy)
            escurece |= s.a & a2 & (g2 != s.grupo) & (o2 > s.ordem)
        escurece &= ~s.emis
        cor[escurece] = cor[escurece] * (1 - contato) + np.array(ESCURO if contorno is None else contorno, np.float32) * contato
        # 2) por dentro: a beirada que olha para a luz (esquerda/cima) clareia um pouco
        fora = ~s.a
        be = s.a & viz(fora, 1, 0) & ~s.emis; bc = s.a & viz(fora, 0, 1) & ~s.emis
        if forca_e:
            m = be | bc
            cor[m] = cor[m] * (1 - .22 * forca_e) + np.array(borda_e, np.float32) * (.22 * forca_e)
        # 3) contorno por fora: escuro; do lado da luz vira a luz de borda (azul), do outro lado o tom rosa escuro
        im = np.zeros((H, W, 4), np.uint8)
        if contorno is not None:
            c = fora & (viz(s.a, 1, 0) | viz(s.a, -1, 0) | viz(s.a, 0, 1) | viz(s.a, 0, -1))
            im[c] = tuple(contorno) + (255,)
            esq = c & viz(s.a, -1, 0) & ~viz(s.a, 1, 0)                           # o boneco está à direita deste pixel
            cima = c & ~esq & viz(s.a, 0, -1) & ~viz(s.a, 1, 0) & ~viz(s.a, 0, 1)  # o boneco está embaixo
            dire = c & ~esq & ~cima & viz(s.a, 1, 0)
            if forca_e: im[esq, :3] = mist(contorno, borda_e, .9 * forca_e); im[cima, :3] = mist(contorno, borda_e, .5 * forca_e)
            if forca_d: im[dire, :3] = mist(contorno, borda_d, .5 * forca_d)
        im[s.a, :3] = np.clip(cor, 0, 255).astype(np.uint8)[s.a]; im[s.a, 3] = 255
        return Image.fromarray(im, 'RGBA')

# ---------- esqueleto ----------
def gira(v, ang): c, n = math.cos(ang), math.sin(ang); return (v[0] * c - v[1] * n, v[0] * n + v[1] * c)
def soma(a, b): return (a[0] + b[0], a[1] + b[1])
def rad(g): return g * math.pi / 180
def dobra(a, c, l1, l2, para='frente'):
    """duas partes (l1, l2) de a até c: devolve a junta do meio. para: 'frente' (x maior), 'tras', 'baixo', 'cima'"""
    dx, dy = c[0] - a[0], c[1] - a[1]; d = math.hypot(dx, dy)
    d2 = max(abs(l1 - l2) + 1e-3, min(l1 + l2 - 1e-3, d))
    if d > 1e-6: c = (a[0] + dx / d * d2, a[1] + dy / d * d2)
    ang = math.atan2(dy, dx); A = math.acos(max(-1, min(1, (l1 * l1 + d2 * d2 - l2 * l2) / (2 * l1 * d2))))
    j1 = (a[0] + l1 * math.cos(ang + A), a[1] + l1 * math.sin(ang + A))
    j2 = (a[0] + l1 * math.cos(ang - A), a[1] + l1 * math.sin(ang - A))
    esc = {'frente': lambda j: j[0], 'tras': lambda j: -j[0], 'baixo': lambda j: j[1], 'cima': lambda j: -j[1]}[para]
    return (j1 if esc(j1) >= esc(j2) else j2), c
