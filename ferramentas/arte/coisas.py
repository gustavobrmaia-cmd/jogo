# Pessoas, plantas e objetos da rua vistos de cima, com a versão "acertada pelo laser" (sempre engraçada, nada de sangue).
import math, random
import numpy as np
from pincel import Tela, rampa, hexa, volume
CONT = '#1a1230'

# ---------- pessoas (viradas para cima; o jogo gira de 90 em 90 graus). Cabeça grande e um acessório que se reconhece de longe ----------
def pessoa(quadro, camisa, cabelo, pele, calca='#3a4470', extra='', cor2='#ffffff'):
    t = Tela(25, 23); c, h, p, k = rampa(camisa), rampa(cabelo), rampa(pele), rampa(calca); a = [0, 3, 0, -3][quadro]; cx = 12; b = [0, 1, 0, 1][quadro]
    for l, q in ((-1, a), (1, -a)):   # pernas: o pé que vai na frente aparece
        x = cx - 5 if l < 0 else cx + 1
        if q > 0: t.ret(x, 6 - q, 5, 4, k[3]); t.arred(x, 4 - q, 5, 3, '#ffffff'); t.ret(x, 6 - q, 5, 1, '#b9b2cc')
        elif q < 0: t.ret(x, 14, 5, 2 - q, k[1]); t.ret(x, 15 - q, 5, 1, '#d8d2e6')
    for l, q in ((-1, -a), (1, a)):   # braços
        x = cx - 9 if l < 0 else cx + 7; t.arred(x, 9 - q, 3, 6, c[3 if l < 0 else 1]); t.ret(x, 7 - q, 3, 2, p[4 if l < 0 else 3]); t.px(x + (0 if l < 0 else 2), 7 - q, p[2])
    t.arred(cx - 8, 8, 17, 8, c[2], 3); t.arred(cx - 7, 8, 14, 6, c[3], 2); t.ret(cx - 6, 8, 6, 2, c[5]); t.ret(cx - 5, 15, 11, 1, c[1])      # ombros
    if extra == 'listra': t.ret(cx - 7, 11, 15, 1, cor2); t.ret(cx - 6, 14, 13, 1, cor2)
    if extra == 'mochila': t.arred(cx - 5, 14, 11, 6, '#c85a08', 2); t.arred(cx - 5, 14, 10, 4, cor2, 2); t.ret(cx - 2, 15, 5, 1, '#ffffff'); t.ret(cx - 5, 9, 1, 6, cor2); t.ret(cx + 5, 9, 1, 6, cor2)
    if extra == 'rabo': t.oval(cx, 17 + b, 2.2, 3.2, h[2]); t.oval(cx - 0.4, 16.6 + b, 1.3, 2.3, h[4]); t.ret(cx - 1, 14, 3, 1, cor2)
    y = 9.5   # cabeça
    t.oval(cx, y + 0.6, 5.3, 5.3, h[1]); t.oval(cx, y, 5.0, 5.0, h[2]); t.oval(cx - 0.6, y - 0.4, 4.1, 4.1, h[3]); t.oval(cx - 1.5, y - 1.3, 2.3, 2.1, h[4]); t.ret(cx - 3, y - 2, 2, 1, h[5])
    t.ret(cx - 3, 4, 7, 2, p[4]); t.ret(cx - 2, 4, 3, 1, p[5]); t.ret(cx - 4, 5, 1, 1, p[3]); t.ret(cx + 4, 5, 1, 1, p[2]); t.px(cx, 3, p[4])                    # testa e nariz
    if extra == 'bone': t.oval(cx, y, 5.2, 5.2, rampa(cor2)[2]); t.oval(cx - 0.6, y - 0.5, 4.2, 4.2, rampa(cor2)[4]); t.arred(cx - 4, 2, 9, 4, rampa(cor2)[2], 2); t.ret(cx - 3, 2, 7, 1, rampa(cor2)[4]); t.ret(cx, 6, 1, 8, rampa(cor2)[2]); t.px(cx, 9, '#ffffff')
    if extra == 'chapeu': t.cola(volume(21, [(10, 10, 8.4, 0), (10, 10, 5.0, 3)], '#e8bd6a', 3, 0.10, fresta=1.4), 2, 0); t.moldura(cx - 4, 6, 9, 9, cor2); [t.px(cx + q[0], 6 + q[1], '#f6dca0') for q in ((-4, 0), (4, 0), (-4, 8), (4, 8))]
    if extra == 'fone': t.ret(cx - 7, 8, 3, 5, cor2); t.ret(cx + 5, 8, 3, 5, rampa(cor2)[2]); t.ret(cx - 5, 9, 11, 1, '#241c34'); t.ret(cx - 7, 8, 1, 4, '#ffffff')
    if extra == 'careca': t.oval(cx, y, 4.6, 4.6, p[3]); t.oval(cx - 0.8, y - 0.8, 3.6, 3.5, p[4]); t.ret(cx - 3, y - 2, 3, 2, '#ffffff'); t.ret(cx - 5, 9, 2, 4, h[2]); t.ret(cx + 4, 9, 2, 4, h[1]); t.arred(cx + 6, 3 - a, 6, 8, '#7a4a2a'); t.ret(cx + 6, 3 - a, 5, 2, '#a8683a'); t.ret(cx + 8, 6 - a, 2, 1, '#ffd23f')   # e a maleta
    if extra == 'coque': t.oval(cx, 13 + b, 3.2, 3, h[2]); t.oval(cx - 0.5, 12.5 + b, 2.2, 2, h[4]); t.arred(cx - 12, 6 + a, 6, 6, cor2, 2); t.ret(cx - 11, 7 + a, 3, 1, '#ffffff')
    if extra == 'sacolas': t.arred(cx - 12, 4 + a, 6, 8, '#ff5a8a'); t.ret(cx - 12, 4 + a, 6, 2, '#ffb0cc'); t.arred(cx + 7, 4 - a, 6, 8, '#35c0e8'); t.ret(cx + 7, 4 - a, 6, 2, '#b0ecff')
    if extra == 'chef': t.cola(volume(15, [(4.5, 5, 4, 0), (10, 5, 4, 0), (7, 9.5, 4.4, 0), (7, 6.5, 4, 1.4)], '#f4eefc', 2, 0, claro=0.9, escuro=0.25), cx - 7, 3)
    if extra == 'pizza': t.arred(cx - 6, -1 + 1, 13, 7, '#c98a4a'); t.arred(cx - 6, 0, 12, 6, '#f0d8a8'); t.oval(cx, 3, 2.6, 2.4, '#e8483a'); t.px(cx - 1, 2, '#ffd23f'); t.px(cx + 1, 4, '#ffd23f')
    if extra == 'prancha': t.oval(cx + 8, 11 - a / 2, 2.8, 10.4, rampa(cor2)[1]); t.oval(cx + 7.6, 11 - a / 2, 2.0, 9.6, rampa(cor2)[4]); t.ret(cx + 8, 3, 1, 16, '#ffffff')
    if extra == 'guarda': 
        g = guarda(23, camisa, cor2, '#ffd23f'); t.a[:, :] = 0; [t.ret(cx - 5 if q > 0 else cx + 1, 0, 5, 3, '#ffffff') for q in (a,) if q]; t.cola(g, 1, 0)
    return t.contorno(CONT)
def torrado(quadro):
    """acertado: preto de fuligem, cabelo em pé, olhão arregalado, braços para o alto"""
    t = Tela(27, 27); r = ['#17111f', '#2a2338', '#3f3556', '#665a84']; a = quadro % 2; cx = 13
    t.arred(cx - 7, 13, 15, 9, r[1], 3); t.ret(cx - 5, 13, 6, 2, r[2])
    for l in (-1, 1): x = cx + l * 10 - (0 if l > 0 else 2); t.ret(x, 5 + a * l, 3, 10, r[1]); t.arred(x - 1, 3 + a * l, 5, 4, r[2]); t.px(x, 2 + a * l, r[3]); t.px(x + 2, 2 + a * l, r[3])
    for i in range(13):
        an = math.pi * (1.02 + i / 12 * 0.96); q = 11.5 if (i + a) % 2 else 8.4; x, y = cx + math.cos(an) * q, 12 + math.sin(an) * q; t.linha(cx, 12, x, y, r[0]); t.linha(cx + 1, 12, x + 1, y, r[1])
        if (i + a) % 4 == 0: t.px(x, y, '#ff8a2e'); t.px(x + 1, y, '#ffd23f')
    t.oval(cx, 13, 5.6, 5.4, r[1]); t.oval(cx - 0.6, 12.4, 4.6, 4.4, r[2])
    for l in (-1, 1): x = cx + l * 3; t.oval(x, 12, 2.3, 2.6, '#ffffff'); t.px(x + (1 if a else 0) * l, 12, CONT); t.px(x + (1 if a else 0) * l, 13, CONT)
    t.oval(cx, 17, 1.6 + a * 0.5, 1.2, '#ffffff'); t.px(cx, 17, '#c8243c'); return t.contorno('#0c0816')
def et(quadro):
    """ET disfarçado de gente: verde, olhão, antenas e chapéu de turista. Este é para acertar"""
    t = Tela(27, 25); g = rampa('#52d83a', 7); a = [0, 2, 0, -2][quadro]; cx = 13; b = quadro % 2
    for l, q in ((-1, a), (1, -a)): x = cx - 5 if l < 0 else cx + 2; t.arred(x, 17 + (1 if q > 0 else 0), 4, 5 + (1 if q < 0 else 0), g[2]); t.ret(x, 20 + (1 if q < 0 else 0), 4, 2, g[4])
    t.arred(cx - 7, 13, 15, 7, '#c8409a', 2); t.arred(cx - 7, 13, 14, 5, '#ff6ac0', 2); [t.px(cx + q[0], q[1], '#ffe23a') for q in ((-5, 15), (-1, 17), (3, 14), (5, 17), (1, 14))]   # camisa florida
    t.arred(cx - 10, 12 + a, 3, 6, g[3]); t.arred(cx + 8, 12 - a, 3, 6, g[2])
    for l in (-1, 1): t.linha(cx + l * 4, 4, cx + l * 7, 0 + b, g[2]); t.oval(cx + l * 7, 1 + b, 1.4, 1.4, '#ffe23a')
    t.cola(volume(21, [(10, 9, 8.6, 0)], '#52d83a', 1), cx - 10, 1); t.ret(cx - 5, 4, 4, 2, g[6])
    for l in (-1, 1): t.oval(cx + l * 3.8, 10, 3.1, 3.7, CONT); t.oval(cx + l * 3.8 - 0.8, 8.8, 1.2, 1.3, '#ffffff'); t.px(cx + l * 4, 12, '#6a5ae0')
    t.linha(cx - 2, 16, cx + 2, 16, g[0]); t.px(cx - 3, 15, g[0]); t.px(cx + 3, 15, g[0]); return t.contorno(CONT)
def pombo(q):
    t = Tela(13, 13); c = ['#8f98ba', '#dfe5f6', '#ffffff']
    if q == 0: t.oval(6, 7, 2.6, 4, c[1]); t.oval(5.5, 6.5, 1.6, 3, c[2]); t.oval(6, 3, 1.8, 1.8, '#4fae9a'); t.px(6, 1, '#ff9d2e'); t.ret(5, 10, 3, 2, c[0])
    else:
        w = [0, 5.6, 4.4, 2.6][q]
        for l in (-1, 1): t.linha(6, 5, 6 + l * w, 5 - (2 if q == 1 else 0) + (2 if q == 3 else 0), c[2]); t.linha(6, 6, 6 + l * w, 6 - (2 if q == 1 else 0) + (2 if q == 3 else 0), c[1]); t.linha(6, 7, 6 + l * (w - 1), 7, c[0])
        t.oval(6, 6.5, 1.8, 3.6, c[1]); t.oval(6, 3, 1.5, 1.5, '#4fae9a'); t.px(6, 1, '#ff9d2e'); t.ret(5, 10, 3, 2, '#ffffff')
    return t.contorno(CONT)

# ---------- bichos e coisas dos eventos ----------
def pata(q, filhote=False):
    D = 13 if filhote else 17; t = Tela(D, D); c = (D - 1) / 2; b = [0, 1, 0, -1][q]; cor = '#ffe23a' if filhote else '#ffffff'; r = rampa(cor); k = 0.72 if filhote else 1
    for l in (-1, 1): t.ret(round(c + l * 3 * k - 0.5), round(c - 2 * k - (b * l) * 1.4), 2, 3, '#ff8a1f')
    t.oval(c + b * 0.3, c + 1.6 * k, 4.6 * k, 5.6 * k, r[2]); t.oval(c + b * 0.3 - 0.5, c + 1.1 * k, 3.7 * k, 4.6 * k, r[4])
    if not filhote:
        for l in (-1, 1): t.oval(c + l * 3.2, c + 2.4, 1.6, 3.6, '#c9d0e4'); t.oval(c + l * 3.0, c + 2.0, 1.1, 2.8, '#ffffff')
        t.ret(round(c) - 1, round(c + 6), 3, 1, '#c9d0e4')
    t.oval(c, c - 3.4 * k, 2.9 * k, 2.8 * k, r[2]); t.oval(c - 0.3, c - 3.7 * k, 2.3 * k, 2.2 * k, r[5] if filhote else '#ffffff'); t.ret(round(c - 1), round(c - 7.4 * k), 3, 2, '#ff8a1f'); t.px(round(c - 1), round(c - 7.4 * k), '#ffc05c')
    for l in (-1, 1): t.px(round(c + l * 1.6), round(c - 4.2 * k), CONT)
    return t.contorno(CONT)
def caixa():
    t = Tela(16, 16); t.arred(0, 0, 16, 16, '#9a6230', 1); t.ret(1, 0, 14, 14, '#d8a05c'); t.ret(1, 0, 14, 1, '#f0c890'); t.ret(6, 0, 4, 15, '#f4e0b0'); t.ret(6, 0, 4, 1, '#ffffff'); t.ret(2, 10, 3, 1, '#8a5428'); t.ret(2, 12, 3, 1, '#8a5428'); t.ret(12, 3, 2, 3, '#c8443a'); return t.contorno(CONT)
def presente():
    t = Tela(17, 17); t.arred(1, 2, 15, 14, '#b81e5a', 1); t.arred(1, 2, 15, 12, '#ff4d8a', 1); t.ret(2, 2, 13, 1, '#ffb0cc'); t.ret(7, 2, 3, 14, '#ffe23a'); t.ret(1, 8, 15, 3, '#ffe23a'); t.ret(7, 2, 1, 14, '#fff6b0'); t.ret(1, 8, 15, 1, '#fff6b0')
    for l in (-1, 1): t.oval(8 + l * 3.4, 7.6, 2.8, 2.1, '#e0a010'); t.oval(8 + l * 3.4, 7.2, 2.2, 1.5, '#ffe23a'); t.px(8 + l * 3, 7, '#fff6b0')
    t.oval(8, 7.5, 1.5, 1.5, '#ffc21a'); return t.contorno(CONT)
def boneco():
    t = Tela(20, 20); t.cola(volume(19, [(9, 10.5, 7.6, 0)], '#e4ecf8', 1, 0, claro=0.9, escuro=0.28), 0, 0); t.cola(volume(13, [(6, 6, 5, 0)], '#f2f6fc', 1, 0, claro=0.9, escuro=0.25), 3, 1)
    t.linha(1, 9, -1, 6, '#6a4a2a'); t.linha(17, 9, 19, 5, '#6a4a2a'); t.ret(4, 9, 11, 2, '#ff4d5e'); t.ret(12, 10, 2, 5, '#c8243c'); t.oval(9, 5.6, 3.6, 3.4, '#2a2238'); t.oval(8.7, 5.2, 2.6, 2.4, '#4b4663'); t.ret(8, 1, 3, 2, '#ff8a1f'); return t.contorno(CONT)
def pinheiro(D, sem):   # visto de cima: três camadas de pontas com neve e bolinhas
    t = Tela(D, D); c = (D - 1) / 2; rnd = random.Random(sem); r = rampa('#2f8a5a', 7)
    for camada, (R0, n) in enumerate(((0.49, 11), (0.36, 9), (0.22, 7))):
        for y in range(D):
            for x in range(D):
                dx, dy = x - c, y - c; q = math.hypot(dx, dy) / D; a = math.atan2(dy, dx) + camada * 0.4; b = R0 * (0.80 + 0.20 * abs(math.cos(a * n / 2)))
                if q <= b: luz = 2.2 + camada * 0.8 - (dx + dy) / D * 2.6; t.px(x, y, '#ffffff' if q > b - 0.07 and dx + dy < D * 0.22 else '#cfdcf0' if q > b - 0.05 else r[max(0, min(6, int(round(luz))))])
    for i in range(7): a = i / 7 * math.tau + 0.3; q = D * (0.2 if i % 2 else 0.33); x, y = round(c + math.cos(a) * q), round(c + math.sin(a) * q); co = ['#ff4d5e', '#ffd23f', '#35a0ff'][i % 3]; t.ret(x, y, 2, 2, co); t.px(x, y, '#ffffff')
    t.oval(c, c, 2.4, 2.4, '#ffd23f'); t.px(round(c), round(c), '#ffffff'); return t.contorno(CONT)
def disco(q):
    """disco voador grande visto de cima"""
    D = 58; t = Tela(D, D); c = (D - 1) / 2; r = rampa('#8f9ac8', 7)
    for y in range(D):
        for x in range(D):
            dx, dy = x - c, y - c; d = math.hypot(dx, dy)
            if d <= 28.4: a = math.atan2(dy, dx); luz = 3.1 - (dx + dy) / 28 * 1.5 + (0.9 if d > 26 else 0) - (1.2 if 17.5 < d < 19 else 0) - (0.7 if int((a + math.pi) / math.tau * 16) % 2 and d > 19 else 0); t.px(x, y, r[max(0, min(6, int(round(luz))))])
    for i in range(12): a = i / 12 * math.tau; x, y = c + math.cos(a) * 23, c + math.sin(a) * 23; co = ['#58f08a', '#ff5ad8', '#ffe23a'][(i + q) % 3]; t.oval(x, y, 2.1, 2.1, rampa(co)[1 if (i + q) % 2 else 3]); t.px(round(x - 0.6), round(y - 0.6), '#ffffff' if (i + q) % 2 == 0 else rampa(co)[4])
    t.cola(volume(29, [(14, 14, 13, 0)], '#3fd8a0', 2, 0, claro=0.7), round(c - 14), round(c - 14)); g = et(0); t.cola(g, round(c - 14), round(c - 14)); t.oval(c - 6, c - 8, 3, 1.6, '#ffffff', 200); return t.contorno(CONT)

# ---------- plantas ----------
def copa(D, cor, semente, flor=None):
    rnd = random.Random(semente); c = (D - 1) / 2; b = [(c, c, D * 0.30, 0)]
    for i in range(8): a = i / 8 * math.tau + rnd.random() * 0.35; q = D * (0.155 + rnd.random() * 0.035); d = c - q - 1.0; b.append((c + math.cos(a) * d, c + math.sin(a) * d, q, 0))
    for i in range(5): a = i / 5 * math.tau + 0.5 + rnd.random() * 0.4; b.append((c + math.cos(a) * D * 0.17, c + math.sin(a) * D * 0.17, D * 0.17, D * 0.10))
    b.append((c - D * 0.05, c - D * 0.06, D * 0.17, D * 0.19)); t = volume(D, b, cor, semente, 0.13, 8, 0.45, 0.6, 0.9)
    if flor:
        for i in range(int(D * 0.7)):
            x, y = rnd.randrange(2, D - 3), rnd.randrange(2, D - 3)
            if t.tem(x, y) and t.tem(x + 1, y): t.px(x, y, flor); t.px(x + 1, y, '#ffffff')
    return t.contorno(CONT)
def queimada(D, semente):
    rnd = random.Random(semente); t = Tela(D, D); c = (D - 1) / 2; t.oval(c, c, D * 0.36, D * 0.36, '#2a2030', 150)
    for i in range(8):
        a = i / 8 * math.tau + rnd.random() * 0.4; q = D * (0.34 + rnd.random() * 0.12); x, y = c + math.cos(a) * q, c + math.sin(a) * q
        for e in (0, 1): t.linha(c + e, c, x + e, y, '#4a3a48' if e else '#1f1626')
        for f in (0.55, 0.75): t.linha(c + math.cos(a) * q * f, c + math.sin(a) * q * f, c + math.cos(a + 0.55 * (1 if i % 2 else -1)) * q * (f + 0.3), c + math.sin(a + 0.55 * (1 if i % 2 else -1)) * q * (f + 0.3), '#3a2c3a')
        t.px(x, y, '#ff8a2e'); t.px(x + 1, y, '#ffd23f'); t.px(x, y - 1, '#ff4d2e') if i % 2 else None
    t.oval(c, c, 3.6, 3.6, '#4a3640'); t.oval(c - 0.6, c - 0.6, 2.2, 2.2, '#7a5a62'); t.px(c, c, '#ff8a2e'); return t.contorno(CONT)
def palmeira(cor='#2fae5a'):
    D = 37; t = Tela(D, D); r = rampa(cor, 7); c = 18
    for camada, (n0, off, esc) in enumerate(((8, 0.0, 1.0), (6, 0.45, 0.74))):
        for i in range(n0):
            a = i / n0 * math.tau + off; n = (16.6 if i % 2 else 15) * esc
            for k in range(1, 40):
                u = k / 39; an = a + u * 0.5; x, y = c + math.cos(an) * n * u, c + math.sin(an) * n * u; w = 3.0 * esc * math.sin(math.pi * min(1, u * 0.86 + 0.14)); px, py = -math.sin(an), math.cos(an); luz = (-math.cos(an) - math.sin(an)) * 0.5
                for q in range(-3, 4):
                    if abs(q) <= w and not (abs(q) >= 2 and k % 4 == 0): t.px(round(x + px * q), round(y + py * q), r[max(0, min(6, int(round(3 + camada * 0.7 + luz * 1.1 + (1.2 if q == 0 else 0.5 if q < 0 else -1.1)))))])
    for x, y in ((c - 2, c + 2), (c + 2, c + 2), (c, c - 2)): t.cola(volume(7, [(3, 3, 2.6, 0)], '#a8683a', 1), x - 3, y - 3)
    return t.contorno(CONT)

# ---------- objetos ----------
def hidrante():
    t = Tela(15, 15); r = rampa('#ff4438', 7); t.arred(1, 5, 13, 5, r[1], 1); t.ret(1, 5, 12, 2, r[3]); t.arred(5, 1, 5, 13, r[1], 1); t.ret(5, 1, 3, 12, r[3]); t.ret(1, 5, 2, 5, '#ffd23f'); t.ret(12, 5, 2, 5, '#e09a10'); t.ret(5, 12, 5, 2, '#e09a10')
    t.cola(volume(11, [(5, 5, 4.6, 0), (5, 5, 2.4, 3)], '#ff4438', 1, fresta=1.6), 2, 2); t.px(7, 7, '#ffd23f'); t.px(6, 6, '#ffffff'); return t.contorno(CONT)
def lixeira(aberta=False):
    t = Tela(17, 17); r = rampa('#2f9a86', 7); t.oval(8, 8, 7.2, 7.2, r[1]); t.oval(8, 8, 6.4, 6.4, r[4]); t.oval(7.4, 7.4, 5.4, 5.4, r[3])
    for i in range(8): a = i / 8 * math.tau; t.px(8 + math.cos(a) * 6.8, 8 + math.sin(a) * 6.8, r[0])
    if aberta: t.oval(8, 8, 5.2, 5.2, '#1f1a2c'); t.ret(5, 6, 4, 3, '#ffd23f'); t.ret(9, 8, 3, 4, '#ff7ab8'); t.ret(5, 10, 3, 2, '#ffffff'); t.px(9, 5, '#58f08a'); t.px(10, 6, '#58f08a')
    else: t.oval(8, 8, 3.6, 3.6, '#143a3a'); t.oval(8, 8.4, 2.6, 2.4, '#0c2226'); t.ret(4, 3, 4, 1, r[6]); t.px(3, 4, r[6])
    return t.contorno(CONT)
def correio():
    t = Tela(16, 16); r = rampa('#2f78e0', 7); t.arred(1, 3, 14, 11, r[1], 3); t.arred(1, 3, 13, 9, r[3], 3); t.arred(2, 3, 9, 4, r[5], 2); t.ret(3, 4, 5, 1, '#ffffff'); t.ret(3, 8, 10, 1, r[0]); t.ret(4, 10, 8, 3, '#ffffff'); t.linha(4, 10, 8, 12, '#b9b2cc'); t.linha(11, 10, 8, 12, '#b9b2cc'); t.ret(13, 0, 2, 6, '#ff3b5e'); t.ret(13, 0, 2, 1, '#ffb0c0'); return t.contorno(CONT)
def banco():
    t = Tela(16, 27); r = rampa('#c9803a', 7)
    for x in (1, 5, 9): t.ret(x, 1, 3, 25, r[3]); t.ret(x, 1, 1, 25, r[5]); t.ret(x + 2, 1, 1, 25, r[1]); [t.px(x + 1, y, r[2]) for y in (5, 11, 17, 22)]
    for y in (3, 13, 22): t.ret(0, y, 13, 2, '#3a3552'); t.ret(0, y, 13, 1, '#6a6488')
    t.ret(12, 0, 3, 27, r[1]); t.ret(12, 0, 1, 27, r[4]); return t.contorno(CONT)
def cone():
    t = Tela(14, 14); t.arred(1, 1, 12, 12, '#b8380a', 2); t.arred(1, 1, 11, 11, '#ff6a1f', 2); t.cola(volume(11, [(5, 5, 4.4, 0)], '#ff7a1f', 1), 1, 1); t.oval(6, 6, 3.2, 3.2, '#ffffff'); t.oval(6.3, 6.3, 2.3, 2.3, '#e8501a'); t.oval(5.8, 5.8, 1.6, 1.6, '#ffb070'); t.px(5, 5, '#ffffff'); return t.contorno(CONT)
def barreira(q=0):
    """obras: cavalete listrado com luz piscando"""
    t = Tela(15, 28); t.ret(0, 3, 14, 2, '#4b4663'); t.ret(0, 22, 14, 2, '#4b4663'); t.ret(0, 3, 14, 1, '#8f8ab0'); t.ret(0, 22, 14, 1, '#8f8ab0')
    for y in range(1, 27):
        for x in range(4, 11): k = ((y + x) // 4) % 2; t.px(x, y, ('#ffffff' if k else '#ff6a1f') if x < 9 else ('#c9c2dc' if k else '#c8400a'))
    for y in (4, 22): t.oval(7, y, 2.6, 2.6, '#7a4a00'); t.oval(6.7, y - 0.3, 2.0, 2.0, '#ffd23f' if q else '#c8860a'); t.px(6, y - 1, '#ffffff')
    return t.contorno(CONT)
def vaso(cor):
    t = Tela(19, 19); r = rampa('#d8764a', 7); t.arred(1, 1, 17, 17, r[1], 4); t.arred(1, 1, 16, 16, r[4], 4); t.arred(3, 3, 13, 13, r[2], 3); t.arred(3, 3, 12, 12, '#4a2f2a', 3); t.cola(copa(15, '#3fae4a', 7, cor), 2, 2); return t.contorno(CONT)
def guarda(D, c1, c2, topo='#ffffff'):
    t = Tela(D, D); c = (D - 1) / 2; a, b = rampa(c1, 7), rampa(c2, 7)
    for y in range(D):
        for x in range(D):
            dx, dy = x - c, y - c; q = math.hypot(dx, dy); an = math.atan2(dy, dx); gomo = (an + math.pi) / math.tau * 8 + 0.5
            if q <= c * (0.90 + 0.10 * abs(math.cos(an * 4))):
                f = gomo % 1; luz = 3.4 - (dx + dy) / c * 1.5 + (0.7 if f < 0.3 else -0.6 if f > 0.8 else 0) - (0.8 if q > c * 0.84 else 0); t.px(x, y, (a if int(gomo) % 2 else b)[max(0, min(6, int(round(luz))))])
    t.oval(c, c, 1.8, 1.8, rampa(topo)[1]); t.oval(c - 0.4, c - 0.4, 1.2, 1.2, topo); return t.contorno(CONT)
def barraca(tipo):
    t = Tela(28, 32); r = rampa('#c9d0e4', 7); t.arred(1, 1, 26, 30, r[1], 2); t.arred(1, 1, 25, 29, r[4], 2); t.arred(2, 2, 10, 27, r[2], 1); t.oval(2, 5, 1.6, 3.4, CONT); t.oval(2, 26, 1.6, 3.4, CONT)
    if tipo == 0:   # cachorro-quente
        for k in range(4): t.arred(3, 3 + k * 7, 8, 5, '#a8622a', 2); t.arred(3, 3 + k * 7, 8, 4, '#e8a85a', 2); t.ret(4, 4 + k * 7, 7, 2, '#e8402a'); [t.px(4 + i * 2, 4 + k * 7 + i % 2, '#ffe23a') for i in range(4)]
        g = guarda(23, '#ff4d5e', '#ffffff', '#ffd23f')
    else:           # frutas
        for k in range(18): x, y = 4 + (k % 3) * 3, 4 + (k // 3) * 4.6; q = ['#ff8a1f', '#e8243c', '#7ad13f'][k // 6]; t.oval(x, y, 1.7, 1.7, rampa(q)[2]); t.px(x - 1, y - 1, '#ffffff'); t.px(x, y, rampa(q)[4])
        g = guarda(23, '#2fae5a', '#ffe9a8', '#ffffff')
    t.cola(g, 6, 5); return t.contorno(CONT)
def mesa(c1, c2):
    t = Tela(28, 28)
    for x, y in ((0, 10), (20, 10), (10, 0), (10, 20)): t.arred(x, y, 8, 8, '#7a4a2a', 2); t.arred(x, y, 7, 7, '#c98a4a', 2); t.ret(x + 2, y + 2, 3, 3, '#e8b87a')
    t.cola(guarda(23, c1, c2, '#ffd23f'), 2, 2); return t.contorno(CONT)
def quebrado(D, cores, semente):
    """pedaços no chão, para objeto acertado"""
    rnd = random.Random(semente); t = Tela(D, D); c = (D - 1) / 2; t.oval(c, c, D * 0.42, D * 0.38, '#2a2238', 120); t.oval(c, c, D * 0.30, D * 0.26, '#1a1226')
    for i in range(int(D * 0.75)):
        a, d = rnd.random() * math.tau, (0.15 + rnd.random() * 0.8) * c; x, y = c + math.cos(a) * d, c + math.sin(a) * d; r = rampa(rnd.choice(cores), 6); w, h = rnd.choice(((3, 2), (2, 3), (4, 2), (2, 2), (1, 2)))
        t.ret(x + 1, y + 1, w, h, '#120c1c'); t.ret(x, y, w, h, r[2]); t.ret(x, y, w, 1, r[4]); t.px(x, y, r[5])
    for i in range(4): a = rnd.random() * math.tau; t.px(c + math.cos(a) * c * 0.4, c + math.sin(a) * c * 0.4, rnd.choice(['#ff8a2e', '#ffd23f']))
    return t

# ---------- efeitos ----------
def fumaca(D, k, cor='#a79fc0'):
    rnd = random.Random(k + 3); c = (D - 1) / 2; b = [(c, c, D * 0.30, 0)]
    for i in range(6): a = i / 6 * math.tau + k; q = D * (0.17 + rnd.random() * 0.05); b.append((c + math.cos(a) * (c - q), c + math.sin(a) * (c - q), q, rnd.random() * 1.5))
    return volume(D, b, cor, k, 0, 5, 0.75, 0.36, 0.12)
def ruido(D, sem, esc=(3, 6, 12)):
    rs = np.random.RandomState(sem); o = np.zeros((D, D)); p = 1.0; tot = 0
    for e in esc:
        g = rs.rand(e + 2, e + 2); u = np.linspace(0, e, D, endpoint=False); i = u.astype(int); f = u - i; f = f * f * (3 - 2 * f); fy, fx = f[:, None], f[None, :]
        o += p * ((g[i][:, i] * (1 - fy) + g[i + 1][:, i] * fy) * (1 - fx) + (g[i][:, i + 1] * (1 - fy) + g[i + 1][:, i + 1] * fy) * fx); tot += p; p *= 0.6
    return o / tot
FOGO = ['#ffffff', '#fff6b0', '#ffe04a', '#ffb02a', '#ff7a1f', '#e8401f', '#a8243a', '#5a2a4a', '#3a2b45']
def explosao(q, n=8, D=52):
    """bola de fogo em pixel: nasce branca, abre, vira labareda e se desfaz em fumaça"""
    t = Tela(D, D); k = q / (n - 1); c = (D - 1) / 2; Y, X = np.mgrid[0:D, 0:D].astype(float); R = np.hypot(X - c, Y - c); an = np.arctan2(Y - c, X - c)
    r1, r2 = ruido(D, 5 + q // 2), ruido(D, 40 + q, (5, 9, 17)); raio = c * (0.34 + 0.62 * (1 - (1 - k) ** 2.4)); borda = raio * (0.80 + 0.34 * r1 + 0.05 * np.sin(an * 7 + q))
    calor = (1 - R / np.maximum(borda, 1)) * (1.55 - k * 0.8) + (r2 - 0.5) * (0.5 + k * 1.1) + 0.62 - k * 0.92; furo = (r2 < (k - 0.45) * 1.25) if k > 0.45 else np.zeros_like(R, bool)
    idx = np.clip(((1.15 - calor) * 5.4 + k * 1.6), 0, 8).astype(int); m = (R < borda) & ~furo; cores = np.array([hexa(v) for v in FOGO], np.uint8); t.a[m, :3] = cores[idx[m]]; t.a[m, 3] = 255; return t
def impacto(q):
    """estrela de luz na ponta do laser"""
    D = 27; t = Tela(D, D); c = 13; n = [8, 12, 9, 6][q]; pts = 8
    for i in range(pts):
        a = i / pts * math.tau + q * 0.4; m = n if i % 2 == 0 else n * 0.55
        for u in range(int(m) + 1):
            w = max(0, 2.2 * (1 - u / max(1, m)) - (0.8 if q == 3 else 0))
            for e in np.arange(-w, w + 0.1, 0.7): t.px(round(c + math.cos(a) * u - math.sin(a) * e), round(c + math.sin(a) * u + math.cos(a) * e), '#ffffff' if u < m * 0.55 else '#fff2a8' if u < m * 0.8 else '#ffb52b')
    return t
def chamusco():
    """marca preta no asfalto"""
    D = 34; t = Tela(D, D); c = (D - 1) / 2; r = ruido(D, 77, (4, 8, 15)); Y, X = np.mgrid[0:D, 0:D].astype(float); R = np.hypot(X - c, Y - c) / c; v = 1 - R + (r - 0.5) * 0.9
    for lim, cor, al in ((0.12, '#241a30', 90), (0.32, '#1c1428', 150), (0.58, '#120c1c', 200)): m = v > lim; t.a[m] = (*hexa(cor), al)
    return t
def caco(tipo):
    t = Tela(8, 8)
    if tipo == 'tijolo': t.ret(1, 2, 6, 4, '#a8402f'); t.ret(1, 2, 6, 1, '#e07a5a'); t.ret(1, 2, 1, 4, '#d8604a'); t.ret(5, 5, 2, 1, '#6a2430')
    if tipo == 'vidro': [t.ret(1 + i, 1 + i, 6 - i, 1, ('#ffffff', '#c8f2ff', '#8fd3ee', '#5fb4d8')[min(3, i)]) for i in range(5)]
    if tipo == 'madeira': t.ret(0, 3, 8, 3, '#8a5a34'); t.ret(0, 3, 7, 1, '#d8985a'); t.px(7, 4, '#c98a4a'); t.px(3, 4, '#6a3f22')
    if tipo == 'folha': t.oval(3.5, 3.5, 3, 1.9, '#3f9a45'); t.oval(3, 3, 2.2, 1.2, '#7ad13f'); t.linha(0, 5, 6, 3, '#2f6a3a')
    if tipo == 'roda': t.oval(3.5, 3.5, 3.5, 3.5, '#17111f'); t.oval(3.5, 3.5, 1.9, 1.9, '#c9d0e4'); t.px(3, 3, '#ffffff'); t.px(4, 4, '#6a6488')
    if tipo == 'metal': t.ret(1, 1, 5, 5, '#8f96b4'); t.ret(1, 1, 5, 1, '#ffffff'); t.ret(5, 2, 1, 4, '#4b5070'); t.px(3, 3, '#3a3552')
    if tipo == 'carta': t.ret(0, 1, 8, 6, '#ffffff'); t.linha(0, 1, 4, 4, '#b9b2cc'); t.linha(7, 1, 4, 4, '#b9b2cc'); t.ret(0, 6, 8, 1, '#c9c2dc'); t.px(4, 4, '#ff3b5e')
    if tipo == 'fruta': t.oval(3.5, 4, 2.8, 2.8, '#ff8a1f'); t.oval(3, 3.5, 1.6, 1.6, '#ffc05c'); t.ret(3, 0, 2, 1, '#3f9a45')
    if tipo == 'pano': t.arred(0, 1, 8, 5, '#ff4d5e'); t.ret(2, 1, 2, 5, '#ffffff'); t.ret(6, 1, 1, 5, '#ffffff'); t.ret(0, 5, 8, 1, '#b8243c')
    return t.contorno(CONT) if tipo in ('roda', 'fruta', 'metal') else t
def nota(): t = Tela(9, 6); t.ret(0, 0, 9, 6, '#3f9a5a'); t.ret(0, 0, 9, 5, '#8fe08a'); t.oval(4, 2, 1.4, 1.4, '#3f9a5a'); t.px(1, 1, '#ffffff'); t.px(7, 3, '#ffffff'); return t
def pena(): t = Tela(7, 5); t.oval(3, 2, 3, 1.4, '#ffffff'); t.linha(0, 3, 6, 1, '#c9d0e4'); return t
def neveCaco(): t = Tela(6, 6); t.oval(2.5, 2.5, 2.5, 2.5, '#ffffff'); t.px(4, 4, '#cfdcf0'); t.px(3, 5, '#cfdcf0'); return t
def estrela(q):
    t = Tela(13, 13); m = [6, 4, 2, 4][q]
    for d in range(m + 1):
        for dx, dy in ((d, 0), (-d, 0), (0, d), (0, -d)): t.px(6 + dx, 6 + dy, '#ffffff' if d < m * 0.6 else '#fff2a8')
    if q == 0: [t.px(6 + a, 6 + b, '#ffffff') for a in (-1, 1) for b in (-1, 1)]
    return t

# ---------- marcas no chão (só enfeite; dão vida ao asfalto e à calçada) ----------
def poca(neon=False):
    t = Tela(40, 28); r = ruido(40, 21, (4, 8)); c = ['#4a5a86', '#6a86b8', '#a8d0ee'] if not neon else ['#3a2f7a', '#6a4ae0', '#ff5ad8']
    for y in range(28):
        for x in range(40):
            v = 1 - math.hypot((x - 19.5) / 19, (y - 13.5) / 13) + (r[y, x] - 0.5) * 0.7
            if v > 0.12: t.px(x, y, c[0], 170)
            if v > 0.22: t.px(x, y, c[2] if 0.3 < v < 0.75 and (x + y * 2) % 29 < 4 and (x * 3 + y) % 11 > 3 else c[1], 170)
    return t
def seta():
    t = Tela(11, 38); f = '#f4eefc'; rnd = random.Random(4); t.ret(4, 13, 3, 25, f, 200)
    for y in range(13): w = y // 2; t.ret(5 - w, y, w * 2 + 1, 1, f, 200)
    for i in range(46): x, y = rnd.randrange(11), rnd.randrange(38); t.a[y, x] = 0
    return t
def bueiro():
    t = Tela(17, 17); t.oval(8, 8, 8, 8, '#3a3552'); t.oval(8, 8, 7, 7, '#6a6488'); t.oval(8, 8, 6, 6, '#55506f')
    for y in range(4, 13, 3): t.ret(4, y, 9, 1, '#2a2440'); t.ret(4, y + 1, 9, 1, '#7f7aa0')
    t.ret(5, 2, 4, 1, '#a8a2c8'); return t
def folhas(cores, sem):
    t = Tela(30, 24); rnd = random.Random(sem)
    for i in range(26): a, d = rnd.random() * math.tau, rnd.random() ** 0.7; x, y = 15 + math.cos(a) * 13 * d, 12 + math.sin(a) * 10 * d; c = rampa(rnd.choice(cores)); t.ret(x, y, 2, 1, c[4]); t.px(x + rnd.choice((0, 1)), y + 1, c[2])
    return t
def amarelinha():
    t = Tela(17, 58); cores = ['#ffffff', '#ffe23a', '#7df9ff', '#ff9ad0']; y = 48
    for k, d in enumerate((1, 1, 2, 1, 2, 1)):
        c = cores[k % 4]
        for i in range(d): x = 4 if d == 1 else i * 8; t.moldura(x, y, 9, 9, c); t.ret(x + 4, y + 3, 1, 4, c)
        y -= 8
    t.a[:, :, 3] = np.where(t.a[:, :, 3] > 0, 190, 0); return t
def grade():
    t = Tela(9, 22); t.arred(0, 0, 9, 22, '#3a3552'); [t.ret(1, y, 7, 1, '#120d1e') for y in range(2, 20, 3)]; [t.ret(1, y + 1, 7, 1, '#7f7aa0') for y in range(2, 20, 3)]; return t
def moeda(q):
    t = Tela(11, 11); w = [4.6, 3.2, 1.2, 3.2][q]; r = rampa('#ffc21a'); t.oval(5, 5, w, 4.6, r[2]); t.oval(4.7, 4.7, max(0.8, w - 0.9), 3.7, r[4])
    if w > 2: t.ret(4, 3, 2 if w > 4 else 1, 5, r[2]); t.px(3, 3, '#ffffff')
    return t.contorno(CONT)
def alvo():
    """painel dourado na parede (visto de frente, 30 x 12: o jogo deita na fachada)"""
    t = Tela(30, 14); t.arred(0, 0, 30, 14, '#c87a00', 2); t.arred(1, 1, 28, 12, '#ffc83d', 2); t.ret(2, 1, 26, 1, '#fff6c8')
    for q, c in ((5.6, '#ffffff'), (4.4, '#ff3b6b'), (3.0, '#ffffff'), (1.6, '#ff3b6b')): t.oval(14.5, 6.5, q, q, c)
    for x in (3, 23): t.linha(x, 4, x + 3, 7, '#c8243c'); t.linha(x + 3, 6, x, 10, '#c8243c')
    return t
def semaforo(c):
    t = Tela(9, 21); t.arred(0, 0, 9, 21, '#2a2238', 1); t.ret(1, 1, 1, 19, '#5a4f72')
    for i, k in enumerate(('#ff3344', '#ffc21a', '#39e06a')): t.oval(4, 4 + i * 6, 2.4, 2.4, k if i == c else rampa(k)[0]); t.px(3, 3 + i * 6, '#ffffff') if i == c else None
    return t.contorno(CONT)
def balao():
    t = Tela(21, 17); t.arred(0, 0, 21, 13, '#ffffff', 2); t.ret(5, 13, 4, 1, '#ffffff'); t.ret(5, 14, 3, 1, '#ffffff'); t.ret(5, 15, 1, 1, '#ffffff'); t.ret(2, 11, 17, 1, '#d8d0ec'); return t.contorno(CONT)

GENTE = [('#ff5a7a', '#6a3a22', '#f0b890', '#3a4470', 'rabo', '#ffe23a'), ('#2fa8e0', '#2a1c1c', '#8a5a3c', '#e8e4f4', 'bone', '#ff4d5e'), ('#ffffff', '#e8a03a', '#ffd2ac', '#4a6ad8', 'listra', '#2f6ae0'), ('#8a5ae0', '#1f1a2c', '#c98a5c', '#2a2f4a', 'fone', '#ff3b8b'),
         ('#3fc46a', '#c8502a', '#ffd2ac', '#5a4634', 'mochila', '#ff8a2e'), ('#ffd8e4', '#8a8498', '#f0b890', '#6a7a8a', 'chapeu', '#d8485a'), ('#3a4a7a', '#3a2f3a', '#e8b088', '#2a3350', 'careca'), ('#e65ab8', '#f6d25a', '#ffd2ac', '#ffffff', 'sacolas'),
         ('#a878d8', '#d8d4e8', '#f0c8a8', '#6a5a8a', 'coque', '#3f8f6a'), ('#e8402a', '#241a28', '#6a4430', '#3a3148', 'pizza'), ('#2fc8c0', '#f0c04a', '#e8a878', '#ff7a3a', 'prancha', '#ffe23a'), ('#ff4d5e', '#2a1c1c', '#c98a5c', '#3a4470', 'guarda', '#ffffff')]
def todos():
    p = {}
    for i, g in enumerate(GENTE):
        for q in range(4): p['p%d_%d' % (i, q)] = pessoa(q, *g)
    for q in range(2): p['torrado%d' % q] = torrado(q); p['barreira%d' % q] = barreira(q)
    for q in range(4): p['et%d' % q] = et(q); p['pombo%d' % q] = pombo(q); p['imp%d' % q] = impacto(q); p['estrela%d' % q] = estrela(q)
    for q in range(8): p['exp%d' % q] = explosao(q)
    for k in ('tijolo', 'vidro', 'madeira', 'folha', 'roda', 'metal', 'carta', 'fruta', 'pano'): p['c_' + k] = caco(k)
    p['chamusco'] = chamusco(); p['d_poca'] = poca(); p['d_pocaN'] = poca(True); p['d_seta'] = seta(); p['d_bueiro'] = bueiro(); p['d_folhas'] = folhas(['#7ad13f', '#3f9a45', '#ffd23f'], 3); p['d_folhasO'] = folhas(['#f0962e', '#c8502a', '#ffd23f'], 5); p['d_petalas'] = folhas(['#ff9ad0', '#ffffff', '#f08ac0'], 7); p['d_amarelinha'] = amarelinha(); p['d_grade'] = grade()
    p['arvore0'] = copa(34, '#3fae4a', 3); p['arvore1'] = copa(32, '#5cb832', 11); p['arvore2'] = copa(33, '#f07ab8', 5, '#ffd0e8'); p['arvore3'] = copa(33, '#f08a2a', 9); p['arvoreX'] = queimada(29, 4)
    for q in range(4): p['pata%d' % q] = pata(q); p['pato%d' % q] = pata(q, True)
    for q in range(2): p['disco%d' % q] = disco(q)
    p['caixa'] = caixa(); p['presente'] = presente(); p['boneco'] = boneco(); p['pinheiro0'] = pinheiro(34, 1); p['pinheiro1'] = pinheiro(31, 5); p['c_nota'] = nota(); p['c_pena'] = pena(); p['c_neve'] = neveCaco()
    p['palmeira0'] = palmeira(); p['palmeira1'] = palmeira('#58b83a'); p['palmeiraX'] = queimada(31, 8)
    p['hidrante'] = hidrante(); p['lixeira'] = lixeira(); p['lixeiraX'] = lixeira(True); p['correio'] = correio(); p['banco'] = banco(); p['cone'] = cone(); p['vaso0'] = vaso('#ff5a8a'); p['vaso1'] = vaso('#ffd23f')
    p['barraca0'] = barraca(0); p['barraca1'] = barraca(1); p['mesa0'] = mesa('#2aa8d8', '#ffffff'); p['mesa1'] = mesa('#ff8a2e', '#fff0d0')
    p['quebra_m'] = quebrado(24, ['#c9803a', '#8a5a34'], 2); p['quebra_f'] = quebrado(22, ['#ff4438', '#8f8ab0'], 3); p['quebra_a'] = quebrado(21, ['#2f78e0', '#ffffff'], 5); p['quebra_g'] = quebrado(34, ['#ff4d5e', '#ffffff', '#ffd23f', '#c9d0e4'], 6); p['quebra_v'] = quebrado(22, ['#d8764a', '#3fae4a', '#4a2f2a'], 9)
    for i in range(4): p['fumaca%d' % i] = fumaca([9, 14, 19, 24][i], i); p['fuligem%d' % i] = fumaca([10, 15, 20, 26][i], i + 5, '#4a4058')
    for i in range(4): p['moeda%d' % i] = moeda(i)
    p['alvo'] = alvo(); p['balao'] = balao()
    for i in range(3): p['semaforo%d' % i] = semaforo(i)
    return p
