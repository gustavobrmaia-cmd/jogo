# Fachadas (vistas de frente, o jogo deita na lateral da rua com perspectiva), telhados e chão dos 5 bairros.
import math, random
from pincel import Tela, rampa, hexa
from coisas import copa, guarda
CONT = '#1a1230'
VID = ['#1c2f55', '#2f6a9a', '#5fb4d8', '#c8f2ff']
LUZ = []   # cores que brilham à noite (viram a folha _e)
def acende(c): LUZ.append(hexa(c)); return c
JAN = acende('#ffe08a'); JAN2 = acende('#ffb84d'); NEO = [acende(c) for c in ('#ff4fd8', '#35f0ff', '#b6ff3a', '#ffe23a', '#ff6a3d', '#8f6bff')]

def parede(L, H, cor, tipo='liso', sem=1):
    t = Tela(L, H); r = rampa(cor); rnd = random.Random(sem); t.ret(0, 0, L, H, r[3])
    if tipo == 'tijolo':
        for y in range(H):
            for x in range(L):
                if y % 3 == 2: t.px(x, y, r[2])
                elif (x + (y // 3) * 3) % 6 == 0: t.px(x, y, r[2])
                elif rnd.random() < 0.10: t.px(x, y, r[4])
    elif tipo == 'tabua':
        for y in range(0, H, 3): t.ret(0, y, L, 1, r[2]); t.ret(0, y + 1, L, 1, r[4])
    else:
        for i in range(L * H // 26): t.px(rnd.randrange(L), rnd.randrange(H), r[4] if i % 2 else r[2])
    t.ret(0, 0, L, 1, r[5]); t.ret(0, 1, L, 1, r[4]); t.ret(0, H - 2, L, 2, r[1]); t.ret(0, 0, 1, H, r[4]); t.ret(L - 1, 0, 1, H, r[1]); return t, r
def janela(t, x, y, w, h, quadro, luz=None, veneziana=None):
    t.ret(x - 1, y - 1, w + 2, h + 2, quadro); g = [luz, luz, luz] if luz else VID[1:]
    t.ret(x, y, w, h, g[0]); 
    if not luz:
        for j in range(h): t.px(x + max(0, h - 1 - j), y + j, VID[3]); t.px(x + max(0, h - 1 - j) + 2, y + j, VID[2]) if w > h else None
        t.ret(x, y, w, 1, VID[0])
    if w >= 6: t.ret(x + w // 2, y, 1, h, quadro)
    t.ret(x - 1, y + h, w + 2, 1, rampa(quadro)[5])
    if veneziana: t.ret(x - 3, y - 1, 2, h + 2, veneziana); t.ret(x + w + 1, y - 1, 2, h + 2, veneziana)
def porta(t, x, y, w, h, cor):
    r = rampa(cor); t.ret(x - 1, y - 1, w + 2, h + 1, r[0]); t.ret(x, y, w, h, r[3]); t.ret(x, y, 1, h, r[4]); t.ret(x + 1, y + 1, w - 2, max(1, h // 2 - 1), r[2]); t.px(x + w - 2, y + h // 2, '#ffe08a')
def toldo(t, x, y, w, h, a, b):
    ra, rb = rampa(a), rampa(b)
    for i in range(w):
        q = ra if (i // 4) % 2 == 0 else rb
        for j in range(h): t.px(x + i, y + j, q[4] if j == 0 else q[3])
        if i % 4 in (1, 2): t.px(x + i, y + h, q[2])
def letreiro(t, x, y, w, h, fundo, letra, sem, neon=False):
    t.ret(x, y, w, h, fundo); rnd = random.Random(sem); i = x + 2
    while i < x + w - 3:
        q = rnd.choice((2, 3)); t.ret(i, y + 1, q, 1, letra); t.ret(i, y + 1, 1, h - 2, letra)
        if rnd.random() < 0.7: t.ret(i, y + h - 2, q, 1, letra)
        if rnd.random() < 0.5: t.ret(i + q - 1, y + 1, 1, h - 2, letra)
        i += q + 1
def flores(t, x, y, w, sem=1):
    rnd = random.Random(sem); t.ret(x, y + 1, w, 1, '#8a5a34')
    for i in range(w): t.px(x + i, y, rnd.choice(['#3fae4a', '#3fae4a', '#ff5a8a', '#ffd23f', '#ffffff']))

# ---------- fachadas ----------
def casa(cor, port, ven, sem, tipo='tabua', H=22):
    L = 62; t, r = parede(L, H, cor, tipo, sem); b = '#ffffff'; rnd = random.Random(sem)
    t.ret(0, 0, L, 2, '#ffffff'); t.ret(0, 2, L, 1, r[1]); t.ret(0, 3, L, 1, r[2])                              # beiral com sombra
    t.ret(0, H - 5, L, 5, '#b9a8b4'); t.ret(0, H - 5, L, 1, '#e0d4dc'); [t.ret(x + (y % 2) * 3, H - 4 + y * 2, 1, 2, '#94849a') for y in range(2) for x in range(2, L, 6)]   # base de pedra
    for x in (7, 45): janela(t, x, 6, 10, 7, b, None, ven); flores(t, x - 2, 14, 14, sem + x); t.ret(x - 2, 16, 14, 1, r[1])
    t.arred(23, 4, 16, 3, '#ffffff'); t.ret(23, 6, 16, 1, '#b9b2cc'); t.ret(24, 7, 14, H - 9, r[1]); t.ret(24, 7, 2, H - 9, '#ffffff'); t.ret(36, 7, 2, H - 9, '#d8d0e4')          # varanda
    porta(t, 28, 8, 7, H - 11, port); t.ret(26, H - 3, 11, 1, '#ffffff'); t.ret(24, H - 2, 15, 2, '#d8d0e4'); t.ret(29, H - 1, 6, 1, '#d8485a'); t.ret(40, 9, 2, 3, JAN); t.px(40, 8, CONT); t.px(41, 8, CONT)
    for x in (2, 59) if sem % 2 else (19, 42): t.oval(x, H - 3, 2.6, 2.4, '#2f7a3a'); t.oval(x - 0.5, H - 3.6, 1.8, 1.5, '#6fc04a'); t.px(x, H - 4, rnd.choice(['#ff7ab8', '#ffd23f', '#ffffff']))
    return t
def sebe(sem):
    L, H = 58, 9; t = Tela(L, H); r = rampa('#3f9a45'); rnd = random.Random(sem); t.ret(0, 0, L, H, r[2])
    for i in range(170): x, y = rnd.randrange(L), rnd.randrange(H); t.px(x, y, r[4 if y < 4 else 3 if y < 6 else 1])
    for x in range(L): t.px(x, 0, r[4] if x % 3 else r[5])
    for i in range(9): x = rnd.randrange(L - 1); t.ret(x, rnd.randrange(1, 6), 2, 1, rnd.choice(['#ff7ab8', '#ffffff', '#ffd23f']))
    t.ret(0, H - 1, L, 1, r[0]); return t
def cerca(sem):
    L, H = 56, 9; t = Tela(L, H); t.ret(0, 0, L, H, '#6fbf5a')
    for x in range(0, L, 4): t.ret(x, 0, 3, H, '#ffffff'); t.px(x + 2, 1, '#c9c2dc'); t.ret(x + 2, 1, 1, H - 1, '#d8d0e8'); t.px(x, 0, '#6fbf5a'); t.px(x + 2, 0, '#6fbf5a')
    t.ret(0, 3, L, 1, '#e8e2f2'); t.ret(0, 6, L, 1, '#c9c2dc'); return t
def predio(cor, L, H, sem, tipo='tijolo', loja=None, acesa=0.0, quadro='#f4eefc'):
    t, r = parede(L, H, cor, tipo, sem); rnd = random.Random(sem); base = 12 if loja else 0; y = 5
    t.ret(0, 0, L, 2, r[5]); t.ret(0, 2, L, 1, r[1]); [t.ret(x, 2, 2, 1, r[5]) for x in range(1, L, 4)]
    while y + 5 < H - base - 1:
        n = L // 13; e = (L - n * 13) // 2
        for i in range(n):
            x = e + 3 + i * 13; janela(t, x, y, 7, 5, quadro, rnd.choice([JAN, JAN2]) if rnd.random() < acesa else None); q = rnd.random()
            if q < 0.22: t.ret(x, y + 3, 6, 3, '#c9d0e4'); t.ret(x, y + 3, 6, 1, '#ffffff'); t.ret(x + 1, y + 5, 3, 1, '#6a6488')                      # ar-condicionado
            elif q < 0.45: flores(t, x - 1, y + 4, 9, sem + i)
            elif q < 0.6: t.ret(x, y, 3, 5, '#ff9ab0' if i % 2 else '#ffe0a0'); t.ret(x + 5, y, 2, 5, '#ff9ab0' if i % 2 else '#ffe0a0')                 # cortina
        y += 8
    if loja:
        a, b, letra = loja; yy = H - base; t.ret(0, yy - 1, L, base + 1, r[1]); w = (L - 16) // 2
        for x in (3, L - 3 - w):
            t.ret(x, yy + 3, w, 7, JAN if acesa else VID[1]); t.moldura(x - 1, yy + 2, w + 2, 9, quadro)
            if not acesa:
                for j in range(7): t.px(x + 8 - j, yy + 3 + j, VID[3]); t.px(x + 9 - j, yy + 3 + j, VID[3]); t.px(x + 12 - j, yy + 3 + j, VID[2])
            for k in range(x + 2, x + w - 3, 5): q = rampa(rnd.choice(['#ff5a7a', '#ffd23f', '#3fc46a', '#8a5ae0', '#ff8a2e'])); t.ret(k, yy + 7, 3, 3, q[3]); t.ret(k, yy + 7, 3, 1, q[5])
        porta(t, L // 2 - 3, yy + 2, 6, base - 3, '#7a4a2a'); t.ret(1, yy + 2, L - 2, 1, r[0]); toldo(t, 1, yy - 3, L - 2, 5, a, b); t.ret(L // 2 - 16, yy - 10, 32, 7, rampa(letra)[1]); letreiro(t, L // 2 - 15, yy - 10, 30, 6, letra, '#ffffff', sem + 3); t.ret(L // 2 - 15, yy - 10, 30, 1, rampa(letra)[5])
    return t
def vidro(L, H, cor, sem, acesa=0.0):
    t = Tela(L, H); r = rampa(cor); rnd = random.Random(sem); t.ret(0, 0, L, H, r[1])
    for y in range(1, H - 6, 4):
        for x in range(1, L - 2, 7):
            k = (x + y * 2) % 40; ac = rnd.random() < acesa; c = rnd.choice([JAN, JAN2]) if ac else r[5] if k < 7 else r[4] if k < 16 else r[3]; t.ret(x, y, 6, 3, c)
            if not ac: t.ret(x, y, 6, 1, r[4] if k >= 7 else '#ffffff')
    t.ret(0, H - 6, L, 6, '#4b4663'); t.ret(0, H - 6, L, 1, '#c9d0e4')
    for x in range(4, L - 8, 11): t.ret(x, H - 5, 8, 4, JAN if acesa else VID[2]); t.px(x + 1, H - 4, '#ffffff')
    t.ret(0, 0, L, 1, '#ffffff'); return t
def neon(L, H, cor, sem, c1, c2):
    t, r = parede(L, H, cor, 'liso', sem); rnd = random.Random(sem)
    t.ret(0, 0, L, 1, c2); t.ret(0, 2, L, 1, r[1])
    for i in range(L // 12): janela(t, 4 + i * 12, 4, 7, 5, r[5], rnd.choice([JAN, NEO[1], NEO[0], None, JAN2]))
    for x in (1, L - 3): t.ret(x, 11, 2, H - 14, c1); [t.px(x + (y % 2), y, '#ffffff') for y in range(12, H - 4, 3)]
    y = H - 11; t.ret(5, y - 8, L - 10, 8, '#120c24'); t.moldura(5, y - 8, L - 10, 8, c1); letreiro(t, 9, y - 7, L - 18, 6, '#120c24', c2, sem)
    t.ret(4, y + 2, L // 2 - 8, 7, c2); t.ret(5, y + 3, L // 2 - 10, 5, '#2a1f52'); t.ret(L // 2 + 5, y + 2, L // 2 - 9, 7, c1); t.ret(L // 2 + 6, y + 3, L // 2 - 11, 5, '#2a1f52')
    for x in range(7, L // 2 - 7, 4): t.ret(x, y + 5, 2, 3, rnd.choice(NEO))
    for x in range(L // 2 + 8, L - 8, 4): t.ret(x, y + 5, 2, 3, rnd.choice(NEO))
    porta(t, L // 2 - 3, y + 2, 6, 8, '#8f6bff'); t.ret(0, H - 1, L, 1, c1); return t
def praia(cor, L, H, sem, a, b):
    t, r = parede(L, H, cor, 'tabua', sem); rnd = random.Random(sem); t.ret(0, 0, L, 2, '#ffffff'); t.ret(0, 2, L, 1, r[1]); janela(t, 7, 5, 9, 6, '#ffffff', None, a); janela(t, L - 16, 5, 9, 6, '#ffffff', None, a); t.ret(4, H - 6, L - 8, 1, r[0]); toldo(t, 3, H - 11, L - 6, 5, a, b)
    t.ret(5, H - 5, L - 10, 3, VID[1]); porta(t, L // 2 - 3, H - 8, 6, 7, '#2f9ae0'); t.ret(L // 2 - 11, 3, 22, 8, a); letreiro(t, L // 2 - 10, 4, 20, 6, '#ffffff', a, sem)
    for i, x in enumerate(range(8, L - 10, 7)):
        if abs(x - L // 2) > 6: t.arred(x, H - 6, 3, 5, ['#ff5a7a', '#ffd23f', '#2aa8d8', '#3fc46a'][i % 4], 1); t.ret(x + 1, H - 5, 1, 3, '#ffffff')
    return t

# ---------- telhados (L ao longo da rua x 64 de fundo; a borda de baixo encosta na rua) ----------
def nevada(t, sem):   # neve no beiral, pisca-pisca e montinhos no pé da parede
    rnd = random.Random(sem); L, H = t.w, t.h; t.ret(0, 0, L, 3, '#ffffff')
    for x in range(L):
        k = 3 + int(1.4 + 1.4 * math.sin(x * 0.55 + sem)); t.ret(x, 3, 1, k - 3, '#ffffff'); t.px(x, k, '#b8cbe8')
    for i, x in enumerate(range(3, L - 2, 5)): t.px(x, 6 + (i % 2), ['#ff4d5e', '#ffd23f', '#3fc46a', '#35a0ff'][i % 4]); t.px(x, 5 + (i % 2), '#3a4470')
    for x in range(L):
        k = int(1.6 + 1.5 * math.sin(x * 0.3 + sem * 2)); t.ret(x, H - 1 - max(0, k), 1, max(0, k) + 1, '#ffffff')
    return t
def telhaneve(L, cor, sem):
    from coisas import ruido
    t = telha(L, cor); n = ruido(64, sem, (3, 6, 12)); m = lambda k: '#%02x%02x%02x' % tuple(round(a * (1 - k) + b * k) for a, b in zip(hexa(cor)[:3], (244, 249, 255))); r = [m(0.55), m(0.74), m(0.86)]
    for y in range(64):
        for x in range(L):
            v = n[y, x % 64] + (0.24 if 5 < y < 61 else 0.02)
            if v > 0.45: t.px(x, y, r[0] if v < 0.49 else r[1] if v < 0.55 or y > 26 and y % 8 == 0 else r[2])
    t.ret(0, 24, L, 4, '#ffffff'); t.ret(0, 28, L, 1, r[0]); t.ret(L - 1, 0, 1, 64, r[0]); t.ret(0, 0, 1, 64, '#ffffff'); return t
def telha(L, cor):
    D = 64; t = Tela(L, D); r = rampa(cor)
    for y in range(D):
        for x in range(L):
            m = 26; claro = y > m; k = 3 if claro else 2
            if (y % 4) == 0: k -= 1
            elif (x + (y // 4 % 2) * 3) % 6 == 0: k -= 1
            elif (y % 4) == 1: k += 1
            t.px(x, y, r[k])
    t.ret(0, 25, L, 2, r[5]); t.ret(0, 27, L, 1, r[1]); t.ret(0, D - 2, L, 2, r[5]); t.ret(0, 0, 2, D, r[4]); t.ret(L - 2, 0, 2, D, r[1])
    t.ret(L - 18, 46, 9, 9, '#8a5a4a'); t.ret(L - 18, 46, 9, 2, '#c98a74'); t.ret(L - 16, 49, 5, 4, CONT); return t
def laje(L, cor, sem, luz=False):
    D = 64; t = Tela(L, D); r = rampa(cor); rnd = random.Random(sem); t.ret(0, 0, L, D, r[2])
    for i in range(L * D // 22): t.px(rnd.randrange(L), rnd.randrange(D), r[3] if i % 2 else r[1])
    for x in range(12, L, 16): t.ret(x, 0, 1, D, r[1])
    t.ret(0, 0, 3, D, r[4]); t.ret(L - 3, 0, 3, D, r[1]); t.ret(0, D - 4, L, 4, r[4]); t.ret(0, D - 4, L, 1, r[1]); t.ret(0, D - 1, L, 1, r[5]); t.ret(3, 0, 1, D - 4, r[0])
    x = 7
    while x < L - 20:
        k = rnd.randrange(5); y = rnd.randrange(41, 46)
        if k == 0: t.ret(x + 1, y + 2, 13, 12, r[0]); t.arred(x, y, 13, 12, '#c9d0e4', 1); t.oval(x + 6, y + 6, 4.4, 4.4, '#5a5f7a'); t.linha(x + 3, y + 3, x + 9, y + 9, '#8f96b4'); t.linha(x + 9, y + 3, x + 3, y + 9, '#8f96b4'); t.oval(x + 6, y + 6, 1, 1, '#ffffff')
        elif k == 1: t.oval(x + 8, y + 8, 7, 7, r[0]); t.oval(x + 7, y + 6, 7, 7, '#a8683a'); t.oval(x + 7, y + 6, 5.6, 5.6, '#c98a4a'); t.oval(x + 6, y + 5, 3, 3, '#e8b87a')
        elif k == 2:
            t.ret(x, y, 15, 11, '#e8ecf8'); 
            for j in range(3): t.ret(x + 1 + j * 5, y + 1, 4, 9, VID[1]); t.linha(x + 1 + j * 5, y + 5, x + 4 + j * 5, y + 2, VID[3])
        elif k == 3:
            t.ret(x, y, 16, 13, '#4a7a3a'); t.moldura(x, y, 16, 13, '#a8683a')
            for i in range(28): t.px(x + 1 + rnd.randrange(14), y + 1 + rnd.randrange(11), rnd.choice(['#6fbf5a', '#3f9a45', '#ff7ab8', '#ffd23f']))
        else: t.ret(x + 1, y + 1, 9, 11, r[0]); t.ret(x, y, 9, 11, r[4]); t.ret(x, y, 9, 1, r[5]); t.ret(x + 2, y + 6, 5, 5, '#5a4a6a')
        x += rnd.randrange(18, 26)
    if luz:
        for x in range(4, L - 3, 8): t.px(x, D - 3, luz); t.px(x + 1, D - 3, luz)
        t.ret(0, D - 1, L, 1, luz)
    return t
def quintal(L, sem):
    D = 64; t = Tela(L, D); r = rampa('#6cc04a'); rnd = random.Random(sem); t.ret(0, 0, L, D, r[3])
    for i in range(L * D // 9): t.px(rnd.randrange(L), rnd.randrange(D), r[4] if i % 3 else r[2])
    if sem % 2: t.arred(12, 34, L - 24, 24, '#ffffff', 4); t.arred(14, 36, L - 28, 20, '#2fb4e8', 3); t.linha(18, 42, 26, 39, '#c8f2ff'); t.linha(28, 50, 38, 46, '#8fe0ff'); t.oval(L - 22, 45, 3.4, 3.4, '#ff5a7a'); t.oval(L - 22, 45, 1.5, 1.5, '#2fb4e8')
    else: t.cola(copa(25, '#3fae4a', sem), 6, 35); t.cola(guarda(17, '#ff8a2e', '#ffffff'), L - 23, 42)
    return t

# ---------- chão ----------
LARG, PER, CRUZ = 320, 128, 74
CHAO = {   # asfalto, faixa, meio-fio, calçada, junta, detalhe, terreno
    'bairro': ('#7b7f96', '#ffffff', '#d8d2e0', '#cfc6cc', '#b0a5b2', '#74c04e', '#6cc04a'), 'centro': ('#736d86', '#ffd95a', '#cfc4cc', '#b9aab4', '#988a9a', '#a08fa0', '#5a4f6a'),
    'neon': ('#4a4672', '#5ff0ff', '#a884e8', '#6a5a9a', '#54457f', '#7f6cb8', '#2a2248'), 'praia': ('#95909e', '#ffffff', '#fff0d0', '#f2d79a', '#d8b878', '#ffe9b8', '#f6dfa4'),
    'neve': ('#8c98b4', '#ffe27a', '#ffffff', '#dfe8f6', '#bccbe4', '#ffffff', '#eef4fc')}
def asfalto(t, x0, y0, w, h, cor, rnd):
    r = rampa(cor, 7, 0.3, 0.3); t.ret(x0, y0, w, h, r[3])
    for i in range(w * h // 16): t.px(x0 + rnd.randrange(w), y0 + rnd.randrange(h), r[4] if i % 2 else r[2])
    return r
def calcada(t, x0, w, y0, h, C, id, rnd):
    r = rampa(C[3], 7, 0.35, 0.3); j = C[4]; t.ret(x0, y0, w, h, r[3])
    for i in range(w * h // 14): t.px(x0 + rnd.randrange(w), y0 + rnd.randrange(h), r[4] if i % 2 else r[2])
    if id == 'praia':
        for y in range(y0, y0 + h, 4): t.ret(x0, y, w, 1, j); t.ret(x0, y + 1, w, 1, r[5])
        for y in range(y0, y0 + h, 4): t.px(x0 + (y * 7) % w, y + 2, j)
    else:
        for y in range(y0, y0 + h, 16): t.ret(x0, y, w, 1, j); t.ret(x0, y + 1, w, 1, r[4])
        t.ret(x0 + w // 2, y0, 1, h, j)
def rua(id):
    C = CHAO[id]; t = Tela(LARG, PER); rnd = random.Random(5); m = LARG // 2; t.ret(0, 0, LARG, PER, C[6]); g = rampa(C[6])
    for i in range(1200): t.px(rnd.randrange(LARG), rnd.randrange(PER), g[4] if i % 2 else g[2])
    r = asfalto(t, m - 66, 0, 132, PER, C[0], rnd)
    for l in (-1, 1):   # marcas de pneu e faixa de estacionar
        for d in (20, 38): x = m + l * d; [t.px(x + rnd.choice((0, 0, 1)), y, r[2]) for y in range(PER) if rnd.random() < 0.55]
        x = m + l * 42 - (0 if l > 0 else 1)
        for y in range(0, PER, 64): t.ret(m + 42 if l > 0 else m - 64, y, 22, 1, r[5])
        for y in range(0, PER, 8): t.ret(x, y, 1, 3, r[5])
    for y in range(0, PER, 32):   # linha do meio, onde o carro anda
        t.ret(m - 2, y + 6, 4, 18, C[1]); t.ret(m + 1, y + 6, 1, 18, rampa(C[1])[2 if id != 'neon' else 3])
    t.arred(m - 34, 80, 9, 9, r[1], 3); t.arred(m - 33, 81, 7, 7, r[4], 2); [t.ret(m - 32, y, 5, 1, r[1]) for y in (82, 84, 86)]
    t.arred(m + 24, 22, 15, 12, r[2], 1); t.linha(m + 10, 100, m + 16, 108, r[1]); t.linha(m + 16, 108, m + 14, 114, r[1])
    for l in (-1, 1):
        x0 = m + 66 if l > 0 else m - 86; calcada(t, x0, 20, 0, PER, C, id, rnd)
        x = m + 66 if l > 0 else m - 68; q = rampa(C[2]); t.ret(x, 0, 2, PER, q[4]); t.ret(m + 65 if l > 0 else m - 66, 0, 1, PER, r[1]); [t.ret(x, y, 2, 1, q[2]) for y in range(0, PER, 16)]
        if id == 'bairro':   # canteiro de grama
            x = m + 69 if l > 0 else m - 78; gr = rampa(C[5]); t.ret(x, 0, 9, PER, gr[3]); [t.px(x + rnd.randrange(9), rnd.randrange(PER), gr[4 if i % 3 else 2]) for i in range(330)]; t.ret(x + 8 if l > 0 else x, 0, 1, PER, gr[1])
            for i in range(9): t.px(x + rnd.randrange(1, 8), rnd.randrange(PER), rnd.choice(['#ffffff', '#ffd23f', '#ff7ab8']))
        if id == 'neon':
            for y in range(8, PER, 32): t.ret(m + l * 84 - (0 if l > 0 else 1), y, 2, 16, acende('#8f6bff'))
        t.ret(m + 84 if l > 0 else m - 86, 0, 2, PER, rampa(C[4], 7, 0.3, 0.3)[1])   # sombra da parede
    return t
def cruzamento(id):
    C = CHAO[id]; t = Tela(LARG, CRUZ); rnd = random.Random(8); m = LARG // 2; r = asfalto(t, 0, 0, LARG, CRUZ, C[0], rnd); f = '#ffffff' if id != 'neon' else '#c9b8ff'
    for y in (2, CRUZ - 12):   # faixa de pedestres na nossa rua
        for x in range(m - 62, m + 60, 10): t.ret(x, y, 6, 10, f); t.ret(x + 5, y, 1, 10, rampa(f)[2]); t.px(x + rnd.randrange(5), y + rnd.randrange(10), r[4])
    for l in (-1, 1):          # e na rua que cruza
        x = m + 70 if l > 0 else m - 82
        for y in range(6, CRUZ - 8, 10): t.ret(x, y, 12, 6, f); t.ret(x, y + 5, 12, 1, rampa(f)[2])
        for x in range(90, LARG // 2, 18): t.ret(m + l * x - (0 if l > 0 else 10), CRUZ // 2 - 1, 10, 2, C[1])
        t.ret(m + 86 if l > 0 else m - 88, 0 if l > 0 else CRUZ // 2, 2, CRUZ // 2, f)
        for y0 in (0, CRUZ - 2): t.ret(m + 84 if l > 0 else 0, y0, LARG // 2 - 84, 2, rampa(C[2])[3])
    return t

def cruzGrande(id):
    """o miolo do cruzamento da bifurcação: 172x172 e igual dos 4 lados, para o mundo poder girar 90 graus em cima dele sem emenda"""
    import numpy as np
    N = 172; C = CHAO[id]; t = Tela(N, N); rnd = random.Random(12); f = '#ffffff' if id != 'neon' else '#c9b8ff'; r = asfalto(t, 0, 0, N, N, C[0], rnd); k = rampa(C[2]); s = rampa(C[3], 7, 0.35, 0.3)
    canto = Tela(N, N); canto.ret(0, 0, 21, 21, s[3]); [canto.ret(0, y, 21, 1, C[4]) for y in (6, 13)]; [canto.ret(x, 0, 1, 21, C[4]) for x in (6, 13)]; canto.ret(19, 0, 2, 21, k[4]); canto.ret(0, 19, 21, 2, k[4]); canto.ret(21, 0, 1, 22, r[1]); canto.ret(0, 21, 22, 1, r[1]); canto.a[20, 20] = 0; canto.a[21, 21] = 0
    for x in range(24, 146, 10): canto.ret(x, 5, 6, 12, f); canto.ret(x + 5, 5, 1, 12, rampa(f)[2])
    for q in range(4): m = np.rot90(canto.a, q); v = m[:, :, 3] > 0; t.a[v] = m[v]
    for q in range(4):   # seta fina apontando para cada saída
        z = Tela(N, N); y = 34; [z.ret(85 - i, y + i, 2 + i * 2, 1, C[1]) for i in range(7)]; z.ret(84, y + 7, 4, 13, C[1]); m = np.rot90(z.a, q); v = m[:, :, 3] > 0; t.a[v] = (t.a[v] * 0.45 + m[v] * 0.55).astype('uint8'); t.a[v, 3] = 255
    return t
def muro(id, L=96, H=12):
    if id == 'neve': t = Tela(L, H); a = cerca(1); t.cola(a, 0, 1); t.cola(a, 56, 1); t.ret(0, 0, L, 3, '#ffffff'); t.ret(0, H - 2, L, 2, '#ffffff'); return t
    if id == 'bairro': t = Tela(L, H); a, b = cerca(1), cerca(1); t.cola(a, 0, 1); t.cola(b, 56, 1); t.ret(0, 0, L, 1, '#6fbf5a'); return t
    if id == 'praia': t, r = parede(L, H, '#f0c890', 'tabua', 3); [t.ret(x, 0, 1, H, r[1]) for x in range(0, L, 12)]; return t
    t, r = parede(L, H, '#a8788a' if id == 'centro' else '#3f3a74', 'tijolo', 4); rnd = random.Random(3)
    for i, x in enumerate(range(6, L - 14, 20)): letreiro(t, x, 2, 15, 6, r[2], (['#ffd23f', '#5fe0ff', '#ff7ab8', '#9df07a'] if id == 'centro' else NEO)[i % 4], i)
    return t

FACH = {   # nome: (fachada, telhado). O jogo sorteia por bairro
    'bairro': [(casa('#ffd98a', '#c8443a', '#3f8f6a', 1), telha(62, '#e0574a')), (casa('#a8dcf0', '#ffffff', '#2f6ab0', 2), telha(62, '#5a7ae0')), (casa('#ffb8c4', '#6a4ae0', '#ffffff', 3), telha(62, '#a85ac0')),
               (casa('#c8ec9a', '#ff8a2e', '#3f7a3a', 4), telha(62, '#e88a3a')), (sebe(1), quintal(58, 1)), (cerca(1), quintal(56, 2)), (casa('#fff4e0', '#2f9a8a', '#2f9a8a', 6), telha(62, '#3f9a9a'))],
    'centro': [(predio('#c8583f', 68, 30, 1, 'tijolo', ('#2fae5a', '#ffffff', '#1f7a44')), laje(68, '#9a8f9f', 1)), (predio('#e0b070', 74, 31, 2, 'liso', ('#ff4d5e', '#ffffff', '#c8243c')), laje(74, '#b09a8a', 2)), (vidro(72, 31, '#4a9ad0', 3), laje(72, '#8a94b0', 3)),
               (predio('#8a6ab0', 66, 32, 4, 'tijolo', ('#ffc21a', '#ffffff', '#a8620a')), laje(66, '#8f86a6', 4)), (predio('#5f8fa8', 70, 30, 5, 'tijolo', ('#ff8a2e', '#fff0d0', '#c8500a')), laje(70, '#7f8f9f', 5)), (vidro(64, 30, '#3fb0a0', 6), laje(64, '#8fa89f', 6))],
    'neon': [(neon(72, 31, '#4a3a86', 1, NEO[0], NEO[1]), laje(72, '#4a4078', 1, NEO[0])), (neon(66, 29, '#2f4a8a', 2, NEO[1], NEO[3]), laje(66, '#3a4678', 2, NEO[1])), (neon(76, 32, '#6a2f7a', 3, NEO[3], NEO[0]), laje(76, '#54386a', 3, NEO[3])),
             (vidro(64, 31, '#3a4aa0', 4, 0.5), laje(64, '#3f4478', 4, NEO[5])), (neon(70, 30, '#2f5f7a', 5, NEO[4], NEO[2]), laje(70, '#38506a', 5, NEO[2]))],
    'praia': [(praia('#8fe0d8', 64, 25, 1, '#ff5a7a', '#ffffff'), telha(64, '#ff8a6a')), (praia('#ffc4a0', 70, 25, 2, '#2aa8d8', '#ffffff'), telha(70, '#3fb0c8')), (praia('#fff0a8', 62, 24, 3, '#ff8a2e', '#fff6d8'), laje(62, '#f0dcc0', 3)),
              (praia('#e8b8f0', 66, 25, 4, '#2fae7a', '#ffffff'), telha(66, '#a878d8')), (sebe(5), quintal(58, 3)), (praia('#ffffff', 68, 25, 6, '#2f6ae0', '#ffffff'), telha(68, '#4a8ae8'))],
    'neve': [(nevada(casa('#e07a5a', '#3f7a4a', '#ffffff', 7), 1), telhaneve(62, '#a8483a', 1)), (nevada(casa('#6aa8c8', '#c8443a', '#ffffff', 8), 2), telhaneve(62, '#3f6a9a', 2)), (nevada(casa('#f0c878', '#2f6ab0', '#c8443a', 9), 3), telhaneve(62, '#8a5a3a', 3)),
             (nevada(casa('#8fb88a', '#ffffff', '#c8443a', 10), 4), telhaneve(62, '#4a7a4a', 4)), (nevada(casa('#c89ad0', '#6a4ae0', '#ffffff', 11), 5), telhaneve(62, '#6a4a8a', 5))]}
def brilho(t):
    o = Tela(t.w, t.h)
    for c in set(LUZ): m = (t.a[:, :, 0] == c[0]) & (t.a[:, :, 1] == c[1]) & (t.a[:, :, 2] == c[2]) & (t.a[:, :, 3] > 0); o.a[m] = t.a[m]
    return o
def todos():
    p = {}
    for b, l in FACH.items():
        for i, (f, te) in enumerate(l):
            p['f_%s%d' % (b, i)] = f; p['t_%s%d' % (b, i)] = te
            if b == 'neon': p['f_%s%d_e' % (b, i)] = brilho(f); p['t_%s%d_e' % (b, i)] = brilho(te)
        m = muro(b); p['f_%s_m' % b] = m; p['t_%s_m' % b] = quintal(96, 4) if b in ('bairro', 'praia') else telhaneve(96, '#7a6a8a', 9) if b == 'neve' else laje(96, '#8a7f94' if b == 'centro' else '#3a3564', 9)
        if b == 'neon': p['f_neon_m_e'] = brilho(m)
        p['rua_' + b] = rua(b); p['cruz_' + b] = cruzamento(b); p['cruzG_' + b] = cruzGrande(b)
    return p
