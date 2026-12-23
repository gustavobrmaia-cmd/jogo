# Pessoas, plantas e objetos da rua vistos de cima, com a versão "acertada pelo laser" (sempre engraçada, nada de sangue).
import math, random
from pincel import Tela, rampa, hexa
CONT = '#1a1230'

# ---------- pessoas (viradas para cima; o jogo gira de 90 em 90 graus) ----------
def pessoa(quadro, camisa, cabelo, pele, calca='#3a4470', extra=''):
    t = Tela(15, 13); c, h, p, k = rampa(camisa), rampa(cabelo), rampa(pele), rampa(calca); a = [0, 2, 0, -2][quadro]
    if a: t.ret(4, 5 - a - 1, 3, 4, k[2]); t.ret(4, 5 - a - 1, 3, 1, '#ffffff'); t.ret(8, 5 + a - 1, 3, 4, k[2]); t.ret(8, 5 + a - 1, 3, 1, '#ffffff')
    t.arred(2, 4, 11, 6, c[3], 2); t.ret(3, 4, 5, 2, c[4]); t.ret(4, 9, 8, 1, c[1]); t.ret(11, 6, 2, 3, c[2])
    t.ret(1, 5 - a, 2, 4, c[4]); t.ret(1, 4 - a, 2, 1, p[3]); t.ret(12, 5 + a, 2, 4, c[2]); t.ret(12, 4 + a, 2, 1, p[3])
    t.oval(7, 6.5, 3.4, 3.6, h[2]); t.oval(6.7, 6.2, 2.7, 2.8, h[3]); t.ret(5, 4, 2, 1, h[5]); t.ret(6, 3, 3, 1, p[4])
    if extra == 'bone': t.oval(7, 6.5, 3.4, 3.4, c[2]); t.oval(6.6, 6.2, 2.4, 2.4, c[4]); t.ret(4, 2, 6, 2, c[1])
    if extra == 'rabo': t.ret(6, 9, 2, 3, h[2]); t.px(6, 10, '#ff7ab8')
    if extra == 'chapeu': t.oval(7, 6.5, 5, 5, '#e8c27a'); t.oval(6.7, 6.2, 4.2, 4.2, '#f6dca0'); t.oval(7, 6.5, 2.7, 2.7, '#e8c27a'); t.moldura(5, 5, 5, 4, '#d8485a')
    if extra == 'mochila': t.arred(4, 9, 7, 3, '#ff8a2e'); t.ret(5, 9, 3, 1, '#ffc07a')
    if extra == 'fone': t.ret(3, 6, 1, 3, '#ff3b6b'); t.ret(10, 6, 1, 3, '#ff3b6b'); t.linha(4, 5, 9, 5, '#2a2238')
    return t.contorno(CONT)
def torrado(quadro):
    """acertado: preto de fuligem, cabelo em pé, olhão arregalado, braços para o alto"""
    t = Tela(19, 17); r = ['#1f1a2c', '#2f2840', '#453b5a', '#6a5e84']; a = quadro % 2
    t.arred(4, 7, 11, 6, r[1], 2); t.ret(5, 7, 5, 2, r[2]); t.ret(2 - a, 3 + a, 2, 6, r[1]); t.ret(15 + a, 3 + a, 2, 6, r[1]); t.ret(2 - a, 2 + a, 2, 2, r[3]); t.ret(15 + a, 2 + a, 2, 2, r[3])
    for i in range(9): an = math.pi * (0.0 + i / 8 * 1.0) + math.pi; t.linha(9, 8, 9 + math.cos(an) * (6.5 if (i + a) % 2 else 5), 8 + math.sin(an) * (6.5 if (i + a) % 2 else 5), r[0])
    t.oval(9, 8.5, 3.8, 3.6, r[2]); t.ret(6, 7, 3, 3, '#ffffff'); t.ret(10, 7, 3, 3, '#ffffff'); t.px(7 + a, 8, CONT); t.px(11 - a + 0, 8, CONT); t.ret(8, 11, 3, 1, '#ffffff')
    return t.contorno('#0c0816')

# ---------- plantas ----------
def copa(D, cor, semente, flor=None):
    rnd = random.Random(semente); t = Tela(D, D); r = rampa(cor, 6, 0.38, 0.5); c = (D - 1) / 2; bolas = []
    for i in range(9): a = i / 9 * math.tau + rnd.random() * 0.4; bolas.append((c + math.cos(a) * D * 0.27, c + math.sin(a) * D * 0.27, D * 0.20 + rnd.random() * 1.3))
    for x, y, q in bolas: t.oval(x, y, q, q, r[1])
    t.oval(c, c, D * 0.33, D * 0.33, r[1])
    for x, y, q in bolas: t.oval(x - 0.8, y - 0.8, q - 1.2, q - 1.2, r[2])
    t.oval(c - 1, c - 1, D * 0.27, D * 0.27, r[2])
    for x, y, q in bolas[4:9] + bolas[:1]: t.oval(x - 0.4 + (c - x) * 0.25, y - 0.8 + (c - y) * 0.25, q * 0.62, q * 0.62, r[3])
    for i in range(6): a = math.pi * (0.95 + i * 0.13); t.oval(c + math.cos(a) * D * 0.2, c + math.sin(a) * D * 0.2, 2.2, 2.2, r[4])
    for i in range(int(D * 1.6)):
        x, y = rnd.randrange(D), rnd.randrange(D)
        if t.tem(x, y): t.px(x, y, r[5] if x + y < D * 0.85 else r[3] if x + y < D * 1.15 else r[0])
    if flor:
        for i in range(10):
            x, y = rnd.randrange(3, D - 3), rnd.randrange(3, D - 3)
            if t.tem(x, y): t.px(x, y, flor); t.px(x + 1, y, '#ffffff') if t.tem(x + 1, y) else None
    return t.contorno(CONT)
def queimada(D, semente):
    rnd = random.Random(semente); t = Tela(D, D); c = (D - 1) / 2
    for i in range(7):
        a = i / 7 * math.tau + rnd.random() * 0.5; q = D * (0.32 + rnd.random() * 0.12); x, y = c + math.cos(a) * q, c + math.sin(a) * q
        t.linha(c, c, x, y, '#3a2f3f'); t.linha(c + 1, c, x + 1, y, '#241c2c'); t.linha(c + math.cos(a) * q * 0.6, c + math.sin(a) * q * 0.6, c + math.cos(a + 0.5) * q * 0.95, c + math.sin(a + 0.5) * q * 0.95, '#3a2f3f')
        t.px(x, y, '#ff8a2e'); t.px(x + 1, y, '#ffd23f') if i % 2 else None
    t.oval(c, c, 3, 3, '#4a3b4a'); t.oval(c - 0.5, c - 0.5, 1.7, 1.7, '#6a5664'); return t.contorno(CONT)
def palmeira(cor='#2fae5a'):
    D = 29; t = Tela(D, D); r = rampa(cor); c = 14
    for i in range(8):
        a = i / 8 * math.tau + 0.2; n = 13 if i % 2 else 11.5
        for k in range(1, 27):
            u = k / 26; x, y = c + math.cos(a + u * 0.35) * n * u, c + math.sin(a + u * 0.35) * n * u; w = 2.6 * math.sin(math.pi * min(1, u * 0.9 + 0.12)); px, py = -math.sin(a + u * 0.35), math.cos(a + u * 0.35)
            for q in (-w, -w / 2, 0, w / 2, w): t.px(round(x + px * q), round(y + py * q), r[4] if q < 0 else r[5] if q == 0 else r[2])
            if k % 4 == 0: t.px(round(x + px * w), round(y + py * w), r[1])
    t.oval(c, c, 2.6, 2.6, '#8a5a34'); t.oval(c - 0.6, c - 0.6, 1.5, 1.5, '#c98a4a'); t.oval(c + 2, c + 2, 1.4, 1.4, '#6a3f22'); return t.contorno(CONT)

# ---------- objetos ----------
def hidrante():
    t = Tela(11, 11); r = rampa('#ff4438'); t.ret(1, 4, 9, 3, r[2]); t.ret(4, 1, 3, 9, r[2]); t.oval(5, 5, 3.4, 3.4, r[3]); t.oval(4.6, 4.6, 2.2, 2.2, r[5]); t.px(5, 5, '#ffd23f'); t.ret(1, 4, 1, 3, '#ffd23f'); t.ret(9, 4, 1, 3, '#ffd23f'); return t.contorno(CONT)
def lixeira(aberta=False):
    t = Tela(13, 13); r = rampa('#3f9a8a'); t.oval(6, 6, 4.9, 4.9, r[1]); t.oval(6, 6, 4.2, 4.2, r[3]); t.oval(5.4, 5.4, 3.2, 3.2, r[4])
    if aberta: t.oval(6, 6, 3.6, 3.6, '#1f1a2c'); t.ret(4, 5, 2, 2, '#ffd23f'); t.ret(7, 6, 2, 2, '#ff7ab8'); t.px(6, 8, '#ffffff')
    else: t.ret(4, 5, 5, 2, r[1]); t.ret(4, 5, 5, 1, r[5])
    return t.contorno(CONT)
def correio():
    t = Tela(12, 12); r = rampa('#2f78e0'); t.arred(1, 2, 10, 8, r[2], 2); t.arred(1, 2, 9, 6, r[4], 2); t.ret(3, 4, 6, 1, CONT); t.ret(3, 7, 5, 2, '#ffffff'); t.px(5, 8, '#ff3b6b'); t.ret(10, 0, 1, 4, '#ffd23f'); return t.contorno(CONT)
def banco():
    t = Tela(12, 23); r = rampa('#c9803a')
    for x in (1, 4, 7): t.ret(x, 1, 2, 21, r[4]); t.ret(x + 1, 1, 1, 21, r[2])
    for y in (3, 11, 18): t.ret(1, y, 9, 1, '#4b4663')
    t.ret(9, 0, 2, 23, r[1]); t.ret(9, 0, 1, 23, r[3]); return t.contorno(CONT)
def cone():
    t = Tela(11, 11); t.arred(1, 1, 9, 9, '#d9480f', 1); t.arred(1, 1, 8, 8, '#ff7a1f', 1); t.oval(5, 5, 3, 3, '#ffffff'); t.oval(5, 5, 2, 2, '#ff7a1f'); t.px(4, 4, '#ffd9b0'); t.px(5, 5, '#ffffff'); return t.contorno(CONT)
def vaso(cor):
    t = Tela(15, 15); r = rampa('#d8764a'); t.arred(1, 1, 13, 13, r[2], 3); t.arred(1, 1, 12, 12, r[4], 3); t.arred(3, 3, 9, 9, '#4a2f2a', 2); c = copa(11, '#3fae4a', 7, cor); t.cola(c, 2, 2); return t.contorno(CONT)
def guarda(D, c1, c2, topo='#ffffff'):
    t = Tela(D, D); c = (D - 1) / 2; a, b = rampa(c1), rampa(c2)
    for y in range(D):
        for x in range(D):
            dx, dy = x - c, y - c; q = math.hypot(dx, dy)
            if q <= c * (0.93 + 0.07 * abs(math.cos(math.atan2(dy, dx) * 4))): g = int((math.atan2(dy, dx) + math.pi) / math.tau * 8 + 0.5) % 2; luz = 4 if dx + dy < -c * 0.25 else 3 if dx + dy < c * 0.6 else 2; t.px(x, y, (a if g else b)[luz])
    t.oval(c, c, 1.5, 1.5, topo); return t.contorno(CONT)
def barraca(tipo):
    t = Tela(24, 28); r = rampa('#c9d0e4'); t.arred(1, 1, 21, 25, r[2], 2); t.arred(1, 1, 20, 24, r[4], 2); t.ret(1, 6, 2, 14, '#ff4d5e')
    if tipo == 0:   # cachorro-quente
        for k in range(3): t.arred(4, 3 + k * 7, 5, 6, '#d9964a', 2); t.ret(5, 4 + k * 7, 3, 4, '#ff5a3a'); t.px(6, 5 + k * 7, '#ffd23f'); t.px(6, 7 + k * 7, '#ffd23f')
        g = guarda(17, '#ff4d5e', '#ffffff', '#ffd23f')
    else:           # frutas
        for k in range(12): t.oval(4 + (k % 2) * 4, 4 + (k // 2) * 4, 1.9, 1.9, ['#ff8a1f', '#e8243c', '#7ad13f'][k // 4])
        g = guarda(17, '#2fae5a', '#ffe9a8', '#ffffff')
    t.cola(g, 7, 6); return t.contorno(CONT)
def mesa(c1, c2):
    t = Tela(22, 22)
    for x, y in ((0, 8), (16, 8), (8, 0), (8, 16)): t.arred(x + 0, y, 5, 5, '#8a5a34'); t.ret(x + 1, y + 1, 3, 2, '#c98a4a')
    t.cola(guarda(17, c1, c2, '#ffd23f'), 2, 2); return t.contorno(CONT)
def quebrado(D, cores, semente):
    """pedaços no chão, para objeto acertado"""
    rnd = random.Random(semente); t = Tela(D, D); t.oval(D / 2 - 0.5, D / 2 - 0.5, D * 0.36, D * 0.32, '#2a2338'); t.oval(D / 2 - 0.5, D / 2 - 0.5, D * 0.24, D * 0.2, '#171122')
    for i in range(int(D * 0.9)): x, y = rnd.randrange(1, D - 3), rnd.randrange(1, D - 3); c = rnd.choice(cores); t.ret(x, y, rnd.choice((1, 2, 2)), rnd.choice((1, 2)), rampa(c)[rnd.choice((2, 3, 4))])
    return t

# ---------- efeitos ----------
def fumaca(D, k):
    t = Tela(D, D); c = (D - 1) / 2; tons = ['#fff2c0', '#c9c2d8', '#8f86a6', '#5f5678']
    for i in range(6): a = i / 6 * math.tau + k; q = D * 0.24; t.oval(c + math.cos(a) * q, c + math.sin(a) * q, D * 0.2, D * 0.2, tons[2])
    t.oval(c, c, D * 0.3, D * 0.3, tons[2]); t.oval(c - D * 0.08, c - D * 0.1, D * 0.24, D * 0.22, tons[1]); return t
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

GENTE = [('#ff5a7a', '#5a3420', '#f0b890', '#3a4470', 'rabo'), ('#2fa8e0', '#2a1c1c', '#8a5a3c', '#e8e4f4', 'bone'), ('#ffc21a', '#e8a03a', '#ffd2ac', '#4a6ad8', ''), ('#8a5ae0', '#1f1a2c', '#c98a5c', '#2a2f4a', 'fone'),
         ('#3fc46a', '#c8502a', '#ffd2ac', '#5a4634', 'mochila'), ('#ffffff', '#8a8498', '#f0b890', '#6a7a8a', 'chapeu'), ('#ff8a2e', '#241a28', '#6a4430', '#2f5a8a', ''), ('#e65ab8', '#f6d25a', '#ffd2ac', '#ffffff', 'rabo')]
def todos():
    p = {}
    for i, g in enumerate(GENTE):
        for q in range(4): p['p%d_%d' % (i, q)] = pessoa(q, *g)
    for q in range(2): p['torrado%d' % q] = torrado(q)
    p['arvore0'] = copa(26, '#3fae4a', 3); p['arvore1'] = copa(25, '#58b83a', 11); p['arvore2'] = copa(25, '#f08ac0', 5, '#ffffff'); p['arvore3'] = copa(26, '#f0962e', 9); p['arvoreX'] = queimada(24, 4)
    p['palmeira0'] = palmeira(); p['palmeira1'] = palmeira('#58b83a'); p['palmeiraX'] = queimada(26, 8)
    p['hidrante'] = hidrante(); p['lixeira'] = lixeira(); p['lixeiraX'] = lixeira(True); p['correio'] = correio(); p['banco'] = banco(); p['cone'] = cone(); p['vaso0'] = vaso('#ff5a8a'); p['vaso1'] = vaso('#ffd23f')
    p['barraca0'] = barraca(0); p['barraca1'] = barraca(1); p['mesa0'] = mesa('#2aa8d8', '#ffffff'); p['mesa1'] = mesa('#ff8a2e', '#fff0d0')
    p['quebra_m'] = quebrado(18, ['#c9803a', '#8a5a34'], 2); p['quebra_f'] = quebrado(18, ['#ff4438', '#8f8ab0'], 3); p['quebra_a'] = quebrado(16, ['#2f78e0', '#ffffff'], 5); p['quebra_g'] = quebrado(28, ['#ff4d5e', '#ffffff', '#ffd23f', '#c9d0e4'], 6); p['quebra_v'] = quebrado(17, ['#d8764a', '#3fae4a', '#4a2f2a'], 9)
    for i in range(3): p['fumaca%d' % i] = fumaca([9, 14, 19][i], i)
    for i in range(4): p['moeda%d' % i] = moeda(i)
    p['alvo'] = alvo(); p['balao'] = balao()
    for i in range(3): p['semaforo%d' % i] = semaforo(i)
    return p
