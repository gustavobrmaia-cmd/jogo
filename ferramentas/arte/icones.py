# Ícones da interface (16x16) e o logo do jogo. Tudo desenhado aqui: nada de emoji.
import math
from pincel import Tela, rampa
CONT = '#1a1230'
def ic(f, w=18, h=18): t = Tela(w, h); f(t); return t.contorno(CONT)
def engrenagem(t):
    for i in range(8): a = i / 8 * math.tau; t.oval(8.5 + math.cos(a) * 6, 8.5 + math.sin(a) * 6, 1.9, 1.9, '#c9d0e4')
    t.oval(8.5, 8.5, 5.6, 5.6, '#aab2d0'); t.oval(8, 8, 4.6, 4.6, '#e8ecf8'); t.oval(8.5, 8.5, 2.2, 2.2, CONT)
def pausa(t): t.ret(4, 3, 4, 12, '#ffffff'); t.ret(10, 3, 4, 12, '#ffffff'); t.ret(4, 13, 4, 2, '#c9c2dc'); t.ret(10, 13, 4, 2, '#c9c2dc')
def video(t): t.arred(1, 3, 16, 12, '#ffffff', 2); t.ret(2, 13, 14, 1, '#d8d0ec'); [t.ret(7 + i, 5 + (i + 1) // 2, 1, 8 - 2 * ((i + 1) // 2), '#7a3fe0') for i in range(6)]
def cadeado(t): t.arred(5, 1, 8, 9, '#c9d0e4', 2); t.arred(7, 3, 4, 6, CONT, 1); t.arred(3, 8, 12, 9, '#e8a81a', 1); t.arred(3, 8, 11, 7, '#ffd23f', 1); t.ret(8, 11, 2, 4, CONT)
def certo(t):
    for k in range(3): t.linha(3, 8 + k, 7, 12 + k, '#58f08a'); t.linha(7, 12 + k, 14, 4 + k, '#58f08a')
    t.linha(3, 8, 7, 12, '#d4ffe2'); t.linha(7, 12, 14, 4, '#d4ffe2')
def seta(t, d):
    for i in range(7): x = 4 + i if d < 0 else 13 - i; t.ret(x, 9 - i - 1, 2, 2 * i + 2, '#ffffff')
def bravo(t):
    t.oval(8.5, 8.5, 7.6, 7.6, '#c8243c'); t.oval(8, 8, 6.8, 6.8, '#ff4d5e'); t.oval(6.5, 5.5, 3, 2, '#ff8a94')
    t.linha(4, 5, 7, 7, CONT); t.linha(13, 5, 10, 7, CONT); t.linha(4, 4, 7, 6, CONT); t.linha(13, 4, 10, 6, CONT); t.ret(5, 8, 2, 2, '#ffffff'); t.ret(11, 8, 2, 2, '#ffffff'); t.px(6, 8, CONT); t.px(11, 8, CONT)
    t.ret(6, 12, 6, 1, CONT); t.px(5, 13, CONT); t.px(12, 13, CONT)
def coroa(t):
    t.ret(3, 11, 12, 4, '#ffc21a'); t.ret(3, 14, 12, 1, '#c87a00')
    for x, h in ((3, 7), (8, 9), (13, 7)): t.ret(x, 11 - h + 2, 2, h, '#ffc21a'); t.ret(x, 11 - h + 1, 2, 2, '#ff5a7a')
    for i in range(3): t.ret(5 + i, 9 + i, 1, 4, '#ffc21a'); t.ret(12 - i, 9 + i, 1, 4, '#ffc21a')
    t.ret(4, 11, 10, 1, '#fff2a8')
def chaveIcone(t):
    t.oval(5, 5, 4.4, 4.4, '#c9d0e4'); t.oval(4.6, 4.6, 3.4, 3.4, '#eef1fb'); t.ret(1, 1, 4, 4, None) if False else None
    for k in range(3): t.linha(6 + k, 7, 14 + k - 1, 15, '#aab2d0' if k == 2 else '#eef1fb')
    t.oval(14, 14, 2.6, 2.6, '#c9d0e4'); t.a[0:5, 0:5] = 0; t.linha(3, 6, 6, 3, '#aab2d0')
def lento(t):   # relógio com setas para trás
    t.oval(8.5, 8.5, 7.4, 7.4, '#2aa8ff'); t.oval(8.5, 8.5, 5.8, 5.8, '#f2fbff'); t.ret(8, 4, 2, 5, CONT); t.ret(8, 8, 4, 2, CONT)
    for a in range(4): t.oval(8.5 + math.cos(a * 1.5708) * 4.8, 8.5 + math.sin(a * 1.5708) * 4.8, 0.7, 0.7, '#ff5a7a')
def escudo(t):
    for y in range(15):
        w = 7 if y < 7 else max(0, round(7 - (y - 6) * 0.86)); t.ret(8 - w, 1 + y, 2 * w + 2, 1, '#19b8e0'); w -= 1
        if w > 0 and 0 < y < 13: t.ret(8 - w, 1 + y, w + 1, 1, '#8df2ff'); t.ret(9, 1 + y, w + 1, 1, '#46d8f4')
    t.ret(8, 4, 2, 7, '#ffffff'); t.ret(5, 6, 8, 2, '#ffffff')
def buzina(t):
    t.arred(1, 7, 4, 5, '#ff3b6b', 1); t.ret(5, 8, 4, 3, '#ffc21a')
    for i in range(5): t.ret(9 + i, 7 - i, 1, 5 + 2 * i, '#ffc21a' if i < 4 else '#fff2a8')
    t.ret(5, 8, 4, 1, '#fff2a8'); t.linha(16, 4, 16, 5, '#ffffff'); t.ret(16, 8, 2, 2, '#ffffff'); t.linha(16, 13, 16, 12, '#ffffff')
def duplo(t):
    t.arred(5, 2, 8, 14, '#ff4d5e', 2); t.ret(6, 6, 6, 3, '#8fd3ee'); t.ret(6, 12, 6, 2, '#8fd3ee')
    for y in (5, 12): t.ret(0, y, 5, 2, '#ffe000'); t.ret(13, y, 5, 2, '#ffe000'); t.ret(0, y, 5, 1, '#ffffff'); t.ret(13, y, 5, 1, '#ffffff')
def reparo(t):
    t.oval(5.5, 6, 4.2, 4.2, '#ff5a8a'); t.oval(11.5, 6, 4.2, 4.2, '#ff5a8a')
    for i in range(8): t.ret(2 + i, 8 + i, 14 - 2 * i, 1, '#ff5a8a')
    t.oval(4.6, 4.6, 1.8, 1.8, '#ffd0dc'); t.ret(8, 5, 2, 8, '#ffffff'); t.ret(5, 8, 8, 2, '#ffffff')
def lugar(t, frente):
    t.arred(5, 1, 8, 16, '#e8ecf8', 2); t.ret(6, 5, 6, 3, '#5fb4d8'); t.ret(6, 12, 6, 2, '#5fb4d8'); y = 6 if frente else 12
    t.ret(0, y, 5, 2, '#ff3b6b'); t.ret(13, y, 5, 2, '#ff3b6b'); t.ret(0, y, 5, 1, '#ffd0dc'); t.ret(13, y, 5, 1, '#ffd0dc')
def garagem(t):
    for i in range(7): t.ret(8 - i, 1 + i // 1 if i < 4 else 4, 2 + 2 * i, 1, '#ff4d5e')
    t.ret(2, 5, 14, 12, '#c9d0e4'); t.ret(1, 4, 16, 2, '#ff4d5e'); [t.ret(4, y, 10, 1, '#7a80a0') for y in (7, 9)]; t.arred(4, 11, 10, 5, '#ffc21a', 1); t.ret(6, 11, 6, 2, '#5fb4d8'); t.ret(4, 14, 2, 1, '#ffffff'); t.ret(12, 14, 2, 1, '#ffffff')
def raioIc(t):
    for y, x, w in ((1, 9, 5), (2, 8, 5), (3, 8, 5), (4, 7, 5), (5, 6, 5), (6, 6, 5), (7, 5, 9), (8, 4, 9), (9, 7, 5), (10, 7, 4), (11, 6, 4), (12, 6, 3), (13, 5, 3), (14, 5, 2), (15, 4, 2)): t.ret(x, y, w, 1, '#ffe000'); t.ret(x, y, 2, 1, '#fffbd0')
def dedo(t):
    p, s = '#ffffff', '#d8d0ec'; t.ret(6, 1, 4, 11, p); t.arred(3, 9, 13, 8, p, 2); t.ret(10, 7, 3, 4, p); t.ret(13, 8, 3, 4, p); t.ret(2, 9, 3, 4, p); t.ret(4, 15, 11, 2, s); t.ret(9, 2, 1, 6, s); t.ret(7, 2, 2, 2, '#ffd0c0')

L57 = {'Z': '11111 00011 00110 01100 11000 11000 11111', 'A': '01110 11011 11011 11111 11011 11011 11011', 'P': '11110 11011 11011 11110 11000 11000 11000', 'L': '11000 11000 11000 11000 11000 11000 11111', 'N': '11011 11111 11111 11111 11011 11011 11011', 'E': '11111 11000 11000 11110 11000 11000 11111'}
def palavra(t, txt, x0, y0, k, cores, salto=0):
    for n, ch in enumerate(txt):
        L = L57[ch].split(); x = x0 + n * (5 * k + k); y = y0 + (salto if n % 2 else 0)
        for j in range(7):
            for i in range(5):
                if L[j][i] == '1':
                    for b in range(k): t.ret(x + i * k, y + j * k + b, k, 1, cores[min(len(cores) - 1, (j * k + b) * len(cores) // (7 * k))])
                    if j == 0 or L[j - 1][i] == '0': t.ret(x + i * k, y + j * k, k, 1, '#ffffff')
def base(t, dy, cor):   # extrusão para baixo + contorno grosso
    import numpy as np
    from pincel import hexa
    o = Tela(t.w, t.h); m = t.a[:, :, 3] > 0
    for d in range(1, dy + 1): s = np.zeros_like(m); s[d:, :] = m[:-d, :]; o.a[s] = (*hexa(cor), 255)
    o.a[m] = t.a[m]; return o
def logo():
    W, H = 128, 84; t = Tela(W, H)
    palavra(t, 'ZAP', 16, 5, 5, ['#fff36b', '#ffd23f', '#ffb52b', '#ff8a2e', '#ff5a5a', '#ff3b8a']); z = base(t, 4, '#8a1650')
    u = Tela(W, H); palavra(u, 'LANE', 18, 52, 4, ['#d8fbff', '#8df2ff', '#46d8ff', '#2aa8ff', '#3f7aff']); u = base(u, 3, '#23308a')
    f = Tela(W, H); f.cola(z, 0, 0); f.cola(u, 0, 0); f = f.contorno(CONT); g = Tela(f.w, f.h); g.cola(f, 0, 0); g = g.contorno(CONT)
    o = Tela(W + 40, g.h); m = 48   # dois lasers saindo do meio do logo
    for l in (0, 1):
        x, w = (0, 40) if l == 0 else (W - 4 + 6, 38); o.ret(x, m - 2, w, 6, '#ff3b8a'); o.ret(x, m - 1, w, 4, '#ff9ac0'); o.ret(x, m, w, 2, '#ffffff')
    o.cola(g, 18, 0); return o
def x2(t):
    t.arred(0, 2, 18, 14, '#c8243c', 3); t.arred(0, 2, 18, 12, '#ff4d5e', 3); [t.px(3 + i, 6 + i, '#ffffff') or t.px(4 + i, 6 + i, '#ffffff') or t.px(7 - i, 6 + i, '#ffffff') or t.px(8 - i, 6 + i, '#ffffff') for i in range(5)]
    for x, y, w, h in ((10, 4, 5, 2), (13, 5, 2, 4), (10, 7, 5, 2), (10, 8, 2, 4), (10, 11, 5, 2)): t.ret(x, y, w, h, '#ffe23a')
def ouro(t):
    for y in (13, 10, 7): t.arred(1, y, 10, 4, '#c98a1a', 1); t.arred(1, y, 10, 3, '#ffd23f', 1); t.ret(2, y, 6, 1, '#fff6b0')
    t.arred(9, 2, 8, 8, '#c98a1a', 2); t.arred(9, 2, 8, 7, '#ffd23f', 2); t.ret(12, 4, 2, 4, '#c98a1a'); t.px(10, 3, '#ffffff')
def etIc(t):
    t.oval(8.5, 9.5, 7, 6.4, '#2f9a2a'); t.oval(8.2, 9, 6.4, 5.8, '#6ae84a'); t.ret(3, 1, 2, 4, '#2f9a2a'); t.ret(13, 1, 2, 4, '#2f9a2a'); t.oval(3.5, 1, 1.4, 1.4, '#ffe23a'); t.oval(13.5, 1, 1.4, 1.4, '#ffe23a')
    for l in (-1, 1): t.oval(8.5 + l * 3, 9.5, 2.2, 3, CONT); t.px(round(8 + l * 3), 8, '#ffffff')
def calma(t):
    t.arred(2, 9, 12, 7, '#d8d0ec', 2); t.arred(2, 9, 11, 6, '#ffffff', 2); t.ret(14, 10, 3, 4, '#ffffff'); t.ret(14, 11, 2, 2, CONT); t.ret(3, 10, 9, 2, '#a8683a')
    for x in (4, 8): t.px(x, 6, '#8df2ff'); t.px(x + 1, 5, '#8df2ff'); t.px(x + 1, 4, '#8df2ff'); t.px(x, 3, '#8df2ff'); t.px(x, 2, '#8df2ff')
def seta2(t, cor):
    for i in range(8): t.ret(8 - i, 1 + i, 2 + 2 * i, 1, cor)
    t.ret(5, 9, 8, 8, cor); t.ret(5, 15, 8, 2, '#c9c2dc'); t.ret(7, 3, 2, 1, '#ffffff')
def todos():
    p = {'i_config': ic(engrenagem), 'i_pausa': ic(pausa), 'i_video': ic(video), 'i_cadeado': ic(cadeado), 'i_certo': ic(certo), 'i_esq': ic(lambda t: seta(t, -1)), 'i_dir': ic(lambda t: seta(t, 1)), 'i_bravo': ic(bravo), 'i_coroa': ic(coroa),
         'i_lento': ic(lento), 'i_escudo': ic(escudo), 'i_buzina': ic(buzina), 'i_duplo': ic(duplo), 'i_reparo': ic(reparo), 'i_frente': ic(lambda t: lugar(t, 1)), 'i_tras': ic(lambda t: lugar(t, 0)), 'i_garagem': ic(garagem), 'i_raio': ic(raioIc), 'i_dedo': ic(dedo), 'logo': logo(), 'i_dobro': ic(x2), 'i_ouro': ic(ouro), 'i_ets': ic(etIc), 'i_calma': ic(calma), 'i_cura': ic(reparo), 'i_vira': ic(lambda t: seta2(t, '#ffffff'))}
    return p
