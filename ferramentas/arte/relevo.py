# -*- coding: utf-8 -*-
# =========================
# RELEVO: o mesmo Quadro do boneco.py, só que cada parte sai com VOLUME (luz de esfera/cilindro, 7 tons em vez de 3) e com a
# TEXTURA do material de que é feita: pele com manchas, verrugas e veias; pano com dobras e sujeira; pelo; aço riscado; madeira com veio.
# A textura é calculada nas medidas da própria parte (ao longo e atravessado), então ela anda junto com o braço e não "ferve" entre um quadro e outro.
# Quem diz o material é a rampa de cores: mat(rampa, 'pele'). Rampa sem material sai como antes.
# =========================
import math, zlib
import numpy as np
from boneco import *
import boneco

class Rampa(list): mat = None
def mat(R, nome): r = Rampa(R); r.mat = nome; return r
def longe_m(R, f=.22): r = Rampa(longe(R, f)); r.mat = getattr(R, 'mat', None); return r

FRIO, QUENTE = (30, 22, 74), (255, 240, 176)
def sete(R):
    """7 tons a partir dos 4: a sombra puxa para o azul-violeta e a luz para o amarelo (cor viva, sem ficar cinza)"""
    a, b, c, d = [tuple(int(v) for v in x[:3]) for x in (list(R) + [R[-1]] * 4)[:4]]
    return np.array([mist(a, FRIO, .42), mist(a, FRIO, .14), mist(a, b, .52), b, mist(b, c, .62), mist(c, QUENTE, .10), mist(mist(c, d, .62), QUENTE, .12)], np.uint8)

def _hash(ix, iy, s):
    n = (ix.astype(np.int64) * 374761393 + iy.astype(np.int64) * 668265263 + s * 1274126177) & 0x7fffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0x7fffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.0
def ruido(u, v, s, cel):
    """ruído liso (0..1) com manchas do tamanho de cel"""
    x = u / cel; y = v / cel; ix = np.floor(x); iy = np.floor(y); fx = x - ix; fy = y - iy
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
    a = _hash(ix, iy, s); b = _hash(ix + 1, iy, s); c = _hash(ix, iy + 1, s); d = _hash(ix + 1, iy + 1, s)
    return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy

class Relevo(Quadro):
    LZ = .62                                                                    # quanto da luz vem de frente (0 = só de cima)
    def __init__(s, W, H, esc=1.0):
        Quadro.__init__(s, W, H, esc); s.esc = esc; s.conta = {}; s.mats = np.zeros((H, W), np.int8)
    def _sem(s, g): s.conta[g] = s.conta.get(g, 0) + 1; return zlib.crc32(('%s%d' % (g, s.conta[g])).encode()) & 0xffff

    def _nivel(s, nx, ny, k, u, v, comp, material, sem):
        """nível 0..6 de cada pixel: luz da forma + textura do material. u, v em pixels de verdade"""
        lx, ly = boneco.LUZ; n = math.sqrt(lx * lx + ly * ly + s.LZ * s.LZ); k = np.minimum(k, 1)
        l = (nx * k * lx + ny * k * ly + np.sqrt(1 - k * k) * s.LZ) / n         # -0.8 .. 1
        t = 1.95 + 3.7 * l; e = s.esc
        if material == 'pele':
            t = t + (ruido(u, v, sem, 4.6) - .5) * 1.5
            t = np.where(ruido(u, v, sem + 7, 3.0) > .80, t - 1.0, t)           # manchas
            t = np.where(np.abs(ruido(u, v * 1.4, sem + 3, 8.0) - .5) < .035, t - .9, t)   # veias (linhas onde o ruído cruza o meio)
        elif material == 'pano':
            t = t + (ruido(u * .8, v, sem, 5.0) - .5) * 1.1
            ponta = np.minimum(u, comp * e - u); dobra_ = np.abs(((u * .8 + v * .75 + 60 * _hash(np.zeros(1), np.zeros(1), sem)) % 6.4) - 3.2)
            t = np.where((dobra_ < .62) & (ponta < 8.5) & (ruido(u, v, sem + 5, 5.0) > .38), t - 1.25, t)      # dobras perto das juntas
            t = np.where((dobra_ > 2.5) & (ponta < 8.5) & (ruido(u, v, sem + 5, 5.0) > .55), t + .7, t)
            t = np.where(ruido(u, v, sem + 9, 2.4) > .87, t - 1.0, t)           # sujeira
        elif material == 'pelo':
            f = _hash(np.floor(v / 1.15), np.floor((u + v * 1.6) / 3.4 + _hash(np.floor(v / 1.15), np.zeros(1), sem) * 3), sem); t = t + (f - .5) * 2.3
        elif material == 'metal':
            t = 2.3 + 3.9 * l; t = np.where(l > .93, 6.4, t); t = np.where((_hash(np.floor((u - v) / 1.0), np.floor((u + v) / 6.5), sem) > .93), t + 1.0, t); t = np.where(ruido(u, v, sem + 2, 3.6) > .80, t - 1.0, t)
        elif material == 'madeira':
            t = t + (_hash(np.floor(v / 1.2), np.floor(u / 9.0), sem) - .5) * 2.0
        elif material == 'pedra':
            t = t + (ruido(u, v, sem, 3.6) - .5) * 3.2; t = np.where(np.abs(ruido(u, v, sem + 3, 7.0) - .5) < .04, t - 2.0, t)
        elif material == 'liso': t = 1.8 + 4.0 * l
        t = np.where((l < -.42) & (k > .80), t + .9, t)                          # luz que volta do chão, na beirada de baixo
        return np.clip(np.round(t), 0, 6).astype(np.int8)

    def poe7(s, m, niv, R, grupo, emis=False):
        s.n += 1; s.cor[m] = sete(R)[niv][m]; s.a |= m; s.grupo[m] = s._g(grupo); s.ordem[m] = s.n; s.emis[m] = emis; return m

    def capsula(s, p0, p1, r0, r1, R, grupo, fino=None, emis=False, corte=None):
        mt = getattr(R, 'mat', None)
        if not mt or emis: return Quadro.capsula(s, p0, p1, r0, r1, R, grupo, fino, emis, corte)
        ax, ay = p0; bx, by = p1; dx, dy = bx - ax, by - ay; L = math.hypot(dx, dy) or 1e-3
        pu = ((s.X - ax) * dx + (s.Y - ay) * dy) / L; pv = (-(s.X - ax) * dy + (s.Y - ay) * dx) / L; t = np.clip(pu / L, 0, 1)
        qx, qy = ax + dx * t, ay + dy * t; d = np.hypot(s.X - qx, s.Y - qy); r = r0 + (r1 - r0) * t; m = d <= r
        if corte is not None: m &= corte
        dd = np.maximum(d, 1e-6); e = s.esc
        return s.poe7(m, s._nivel((s.X - qx) / dd, (s.Y - qy) / dd, d / np.maximum(r, 1e-6), pu * e, pv * e, L, mt, s._sem(grupo)), R, grupo)

    def elipse(s, c, rx, ry, R, grupo, brilho=False, emis=False, corte=None):
        mt = getattr(R, 'mat', None)
        if not mt or emis: return Quadro.elipse(s, c, rx, ry, R, grupo, brilho, emis, corte)
        ex, ey = (s.X - c[0]) / rx, (s.Y - c[1]) / ry; k = np.hypot(ex, ey); m = k <= 1
        if corte is not None: m &= corte
        kk = np.maximum(k, 1e-6); e = s.esc
        return s.poe7(m, s._nivel(ex / kk, ey / kk, k, (s.X - c[0]) * e, (s.Y - c[1]) * e, 0, mt, s._sem(grupo)), R, grupo)

    def poe(s, m, tom, R, grupo, emis=False):                                   # formas retas (caixa, polígono, mancha): o tom pedido mais a textura
        mt = getattr(R, 'mat', None)
        if not mt or emis or mt == 'liso': return Quadro.poe(s, m, tom, R, grupo, emis)
        e = s.esc; ys, xs = np.nonzero(m)
        if not len(xs): return m
        u = (s.X - s.X[ys[0], xs.min()]) * e; v = (s.Y - s.Y[ys[0], 0]) * e; sem = s._sem(grupo)
        base = np.array([1, 3, 5, 6], np.float32)[np.clip(tom, 0, 3)]
        if mt == 'pano': base = base + (ruido(u, v, sem, 4.0) - .5) * 1.9
        elif mt == 'pele': base = base + (ruido(u, v, sem, 3.4) - .5) * 1.6
        elif mt == 'madeira': base = base + (_hash(np.floor(u / 1.6), np.floor(v / 11.0), sem) - .5) * 2.4
        elif mt == 'pelo': base = base + (_hash(np.floor(u / 1.2), np.floor(v / 3.0), sem) - .5) * 2.2
        elif mt == 'metal': base = np.where(ruido(u, v, sem, 3.4) > .78, base - 1.0, base); base = np.where(_hash(np.floor(u - v), np.floor((u + v) / 7.0), sem) > .92, base + 1.0, base)
        return s.poe7(m, np.clip(np.round(base), 0, 6).astype(np.int8), R, grupo)

    def oclusao(s, f1=.30, f2=.16):
        """sombra que uma parte joga na que está atrás dela, 2 a 4 pixels para baixo e para o lado contrário da luz (além da linha de contato)"""
        H, W = s.H, s.W; dx = 1 if boneco.LUZ[0] < 0 else -1; esc = np.zeros((H, W), np.float32)
        for (ox, oy, f) in ((dx, 2, f1), (0, 2, f1), (dx * 2, 3, f2), (0, 4, f2)):
            g2 = np.zeros_like(s.grupo); o2 = np.zeros_like(s.ordem); ys = slice(oy, H); yo = slice(0, H - oy)
            xs = slice(max(0, ox), W + min(0, ox)); xo = slice(max(0, -ox), W + min(0, -ox)); g2[ys, xs] = s.grupo[yo, xo]; o2[ys, xs] = s.ordem[yo, xo]
            m = s.a & (g2 > 0) & (g2 != s.grupo) & (o2 > s.ordem) & ~s.emis; esc[m] = np.maximum(esc[m], f)
        s.cor[:] = (s.cor * (1 - esc[..., None]) + np.array(FRIO, np.float32) * esc[..., None]).astype(np.uint8)
