# Veículos vistos de cima, virados para a frente (para cima na folha). Todos por código.
import math
from pincel import Tela, rampa, hexa
CONT = '#1a1230'
VID = ['#16243f', '#254a73', '#3f86b8', '#8fd3ee', '#e6fbff']   # vidro

def corpo(W, H, perfil, cor, luz=1.0):
    """carroceria com volume: perfil(y) = meia largura na linha y"""
    t = Tela(W, H); r = rampa(cor, 7); cx = (W - 1) / 2
    for y in range(H):
        hw = perfil(y)
        if hw <= 0: continue
        for x in range(W):
            u = (x - cx) / hw
            if abs(u) > 1: continue
            tom = 3.6 - u * 1.0 - max(0, abs(u) - 0.72) * 4.2 + (0.7 if -0.62 < u < -0.38 else 0)
            v = y / (H - 1); tom += (0.6 if v < 0.08 else 0) - (1.3 if v > 0.95 else 0.5 if v > 0.9 else 0) + 0.45 - v * 0.9
            if -0.30 < u + (v - 0.12) * 1.6 < -0.12 and v < 0.3: tom += 1.3      # risco de sol no capô
            if -0.45 < u + (v - 0.92) * 2.2 < -0.30 and v > 0.84: tom += 1.0
            t.px(x, y, r[max(0, min(6, int(round(tom * luz))))])
    return t, r

def perfil_carro(H, hw, frente=3, tras=2, cintura=0.0, rod=None):
    def f(y):
        a = hw - (0.9 if rod else 0)
        if rod: a += 0.95 * max(math.exp(-((y - rod[0] - 3.5) / 5.2) ** 4), math.exp(-((y - rod[1] - 3.5) / 5.2) ** 4))   # para-lamas em cima das rodas
        if y < frente: a = hw - (frente - y) * (1.6 if frente < 5 else 1.0)
        if y > H - 1 - tras: a = min(a, hw - (y - (H - 1 - tras)) * 1.3)
        v = y / (H - 1); a -= cintura * math.exp(-((v - 0.5) / 0.13) ** 2)
        return a
    return f

def vidros(t, H, hw, y0, y1, y2, y3, r, teto=True):
    """para-brisa y0..y1, teto y1..y2, vidro de trás y2..y3"""
    cx = (t.w - 1) / 2; W = t.w
    for y in range(y0, y1 + 1):                       # para-brisa: abre para trás, com reflexo na diagonal
        k = (y - y0) / max(1, y1 - y0); a = hw - 3.2 + k * 0.8 - (1.4 if y == y0 else 0)
        for x in range(W):
            if abs(x - cx) <= a: t.px(x, y, VID[1] if k < 0.35 else VID[2])
        rx = cx - a + 2 + (y1 - y) * 1.1
        for dx, q in ((0, 4), (1, 3), (3, 3)):
            if rx + dx < cx + a - 1: t.px(rx + dx, y, VID[q])
    if teto:
        for y in range(y1 + 1, y2):
            a = hw - 3
            for x in range(W):
                u = (x - cx) / a
                if abs(u) <= 1: t.px(x, y, r[5 if u < -0.35 else 4 if u < 0.55 else 3])
            t.px(cx - a - 1, y, VID[1] if (y - y1) % 9 else r[1]); t.px(cx + a + 1, y, VID[0] if (y - y1) % 9 else r[1])   # janelas do lado
            t.px(cx - a - 2, y, r[4]); t.px(cx + a + 2, y, r[1])
        t.ret(cx - hw + 5, y1 + 1, 2 * hw - 10, 1, r[6])
    for y in range(y2, y3 + 1):
        k = (y - y2) / max(1, y3 - y2); a = hw - 2.8 - k * 0.8 - (1.2 if y == y3 else 0)
        for x in range(W):
            if abs(x - cx) <= a: t.px(x, y, VID[0] if k > 0.5 else VID[1])
        t.px(cx - a + 1 + (y - y2), y, VID[2])

def farois(t, H, hw, frente='#fff3b0', tras='#ff3344', yf=1, larg=4):
    cx = (t.w - 1) / 2
    for l in (-1, 1):
        x = cx + l * (hw - 2.5) - (larg - 1 if l > 0 else 0) + (0 if l > 0 else 0)
        x = round(x) if l < 0 else round(cx + hw - 2.5 - larg + 1)
        t.ret(x, yf, larg, 2, frente); t.px(x if l < 0 else x + larg - 1, yf + 1, '#ffffff')
        t.ret(x, H - 2, larg, 1, tras); t.ret(x, H - 3, larg, 1, '#a31430')

def retrov(t, y, hw, c):
    cx = (t.w - 1) / 2
    for l in (-1, 1): t.ret(round(cx + l * (hw + 1)) - (0 if l > 0 else 1), y, 2, 2, c)

def capo(t, y0, y1, hw, r):
    cx = (t.w - 1) / 2
    for y in range(y0, y1): t.px(cx - hw * 0.45 - (y1 - y) * -0.12, y, r[2]); t.px(cx + hw * 0.45 + (y1 - y) * -0.12, y, r[2])

def rodas(t, H, hw, ys, c='#120d1e'):
    cx = (t.w - 1) / 2
    for y in ys:
        for l in (-1, 1): t.ret(round(cx + l * (hw + 0.5)) - (0 if l > 0 else 1), y, 2, 7, c)

def base(W, H, cor, hw=None, frente=3, tras=2, cintura=0.0, vid=(0.30, 0.42, 0.70, 0.80), rod=(6, None), yf=1):
    hw = hw or (W - 5) / 2; yr = [rod[0], H - 13 if rod[1] is None else rod[1]]; p, r = corpo(W, H, perfil_carro(H, hw, frente, tras, cintura, yr), cor); t = Tela(W, H)
    rodas(t, H, hw - 0.5, yr); t.cola(p, 0, 0)
    a = [round(v * H) for v in vid]; capo(t, 3, a[0], hw, r); vidros(t, H, hw, *a, r); farois(t, H, hw, yf=yf); retrov(t, a[0] + 2, hw, r[3]); cx = (W - 1) / 2
    m = (a[1] + a[2]) // 2
    for l in (-1, 1): t.px(round(cx + l * (hw - 1.2)), m, r[1]); t.px(round(cx + l * (hw - 1.2)), m + 2, r[6])      # porta e maçaneta
    t.ret(round(cx - 2.5), H - 2, 6, 1, '#f4eefc'); t.ret(round(cx - 1.5), H - 2, 1, 1, '#3a4470'); t.ret(round(cx + 0.5), H - 2, 1, 1, '#3a4470')   # placa
    return t, r, hw, a

# ---------- trânsito ----------
def hatch(cor):
    t, r, hw, a = base(22, 40, cor, vid=(0.28, 0.42, 0.80, 0.90)); return t.contorno(CONT)
def seda(cor):
    t, r, hw, a = base(22, 42, cor, vid=(0.29, 0.41, 0.66, 0.77)); t.ret(6, 38, 10, 1, r[2]); return t.contorno(CONT)
def taxi():
    t, r, hw, a = base(22, 42, '#ffc21a', vid=(0.29, 0.41, 0.66, 0.77))
    for i, x in enumerate(range(3, 19)):
        if i % 4 < 2: t.px(x, a[2] - 2, CONT); t.px(x, a[2] - 1, '#ffffff')
        else: t.px(x, a[2] - 1, CONT); t.px(x, a[2] - 2, '#ffffff')
    t.ret(7, a[1] + 4, 8, 4, '#fff6d8'); t.moldura(7, a[1] + 4, 8, 4, '#c87a00'); t.ret(9, a[1] + 5, 4, 1, CONT); return t.contorno(CONT)
def van(cor, faixa):
    t, r, hw, a = base(22, 44, cor, frente=2, tras=1, vid=(0.12, 0.24, 0.97, 0.98)); t.ret(4, 13, 14, 1, r[2]); t.ret(4, 28, 14, 1, r[2])
    t.ret(3, 17, 16, 3, faixa); t.ret(3, 20, 16, 1, rampa(faixa)[1]); return t.contorno(CONT)
def picape(cor):
    t, r, hw, a = base(22, 44, cor, vid=(0.26, 0.37, 0.52, 0.57)); t.ret(4, 26, 14, 15, r[1]); t.ret(5, 27, 12, 13, '#3a3148')
    for y in range(28, 40, 3): t.ret(5, y, 12, 1, '#4d4360')
    t.arred(6, 29, 6, 6, '#c98a4a'); t.ret(7, 30, 4, 1, '#e8b87a'); t.arred(11, 34, 5, 5, '#8a5a34'); t.ret(12, 35, 3, 1, '#b57e4e'); return t.contorno(CONT)
def onibus(cor):
    t, r = corpo(24, 76, perfil_carro(76, 9.8, 2, 1), cor); f = Tela(24, 76); rodas(f, 76, 9.6, [9, 56]); f.cola(t, 0, 0); t = f; hw = 9.8
    vidros(t, 76, hw, 2, 7, 73, 74, r); farois(t, 76, hw, yf=0)
    for y in (16, 44): t.arred(7, y, 10, 9, r[2]); t.arred(8, y + 1, 8, 6, r[5]); t.ret(9, y + 3, 6, 1, r[2]); t.ret(9, y + 5, 6, 1, r[2])
    t.ret(4, 32, 16, 5, '#ffffff'); t.ret(4, 36, 16, 1, '#c9d3e6')
    for x in range(6, 18, 3): t.ret(x, 33, 2, 2, r[2])
    return t.contorno(CONT)
def moto(cor, camisa, pele='#e8b088'):
    t = Tela(12, 25); r = rampa(cor); c = rampa(camisa)
    t.ret(5, 0, 2, 6, '#120d1e'); t.ret(5, 18, 2, 6, '#120d1e'); t.ret(4, 4, 4, 15, r[2]); t.ret(4, 4, 2, 14, r[4]); t.ret(5, 5, 2, 2, '#fff3b0')
    t.ret(1, 7, 10, 1, '#8a90a8'); t.ret(0, 7, 2, 1, '#2a2238'); t.ret(10, 7, 2, 1, '#2a2238')
    t.ret(1, 8, 2, 4, c[2]); t.ret(9, 8, 2, 4, c[1]); t.ret(1, 7, 2, 1, pele); t.ret(9, 7, 2, 1, pele)
    t.arred(2, 11, 8, 6, c[3]); t.ret(3, 11, 3, 5, c[4]); t.ret(8, 12, 1, 4, c[1]); t.oval(5.5, 10.5, 2.9, 2.9, r[1]); t.oval(5.2, 10.2, 2.3, 2.3, r[4]); t.ret(4, 8, 3, 1, VID[3]); t.px(4, 10, '#ffffff')
    t.ret(4, 22, 4, 1, '#ff3344'); return t.contorno(CONT)

def pizza():
    """entregador com uma pizza gigante no teto"""
    t, r, hw, a = base(22, 42, '#e8402a', vid=(0.24, 0.34, 0.84, 0.92)); c = 10.5; y0 = 25
    for y in range(42):
        for x in range(22):
            q = math.hypot(x - c, y - y0)
            if q <= 9.2: t.px(x, y, '#8a4a1a' if q > 8.6 else '#d8904a' if q > 7.3 else '#f0b860' if q > 6.6 else '#ffd84a' if (x - c) + (y - y0) < 1 else '#f2b832')
    for px, py in ((7, 21), (13, 22), (9, 27), (14, 28), (10, 31), (6, 26)): t.oval(px, py, 1.6, 1.6, '#c8302a'); t.px(px - 1, py - 1, '#ff8a6a')
    for px, py in ((10, 23), (12, 25), (7, 29), (12, 31), (15, 25)): t.px(px, py, '#3f9a45')
    for k in range(4): an = k * math.pi / 4; t.linha(c - math.cos(an) * 6, y0 - math.sin(an) * 6, c + math.cos(an) * 6, y0 + math.sin(an) * 6, '#e09a2a') if k % 2 == 0 else None
    return t.contorno(CONT)
def prancha(cor):
    t, r, hw, a = base(22, 43, cor, vid=(0.27, 0.38, 0.76, 0.86))
    for x, c1, c2 in ((8, '#ffffff', '#ff4d5e'), (13, '#ffe23a', '#2aa8d8')): t.oval(x, 25, 2.1, 13, rampa(c1)[1]); t.oval(x - 0.4, 24.6, 1.6, 12.2, c1); t.ret(x - 1, 20, 3, 2, c2); t.ret(x - 1, 28, 3, 2, c2)
    t.ret(4, 19, 14, 1, '#2a2238'); t.ret(4, 31, 14, 1, '#2a2238'); return t.contorno(CONT)
def malas(cor):
    t, r, hw, a = base(22, 43, cor, vid=(0.27, 0.38, 0.80, 0.90)); t.moldura(4, 17, 14, 17, '#4b4663')
    t.arred(5, 18, 7, 7, '#a8622a'); t.ret(5, 18, 6, 2, '#d8985a'); t.ret(8, 18, 1, 7, '#ffd23f'); t.arred(12, 19, 5, 9, '#2f8f5a'); t.ret(12, 19, 4, 2, '#6ad08a'); t.arred(5, 26, 6, 7, '#8a5ae0'); t.ret(5, 26, 5, 2, '#b89aff'); t.arred(11, 29, 6, 4, '#ff5a8a'); t.ret(11, 29, 5, 1, '#ffb0cc')
    t.linha(5, 18, 16, 32, '#ffe9a8'); return t.contorno(CONT)
def conversivel(cor):
    """sem teto: dá para ver o motorista e a passageira de cabelo ao vento"""
    t, r, hw, a = base(22, 42, cor, vid=(0.30, 0.37, 0.80, 0.81), frente=5, tras=3); t.arred(4, 16, 14, 17, '#4a2430', 2); t.ret(4, 17, 13, 1, '#6a3a40')
    for x, cab, cam in ((7, '#3a2a2a', '#ffffff'), (14, '#ffd23f', '#ff5a8a')):
        t.arred(x - 3, 19, 6, 6, '#b86a4a'); t.arred(x - 3, 20, 6, 5, rampa(cam)[3], 2); t.oval(x - 0.5, 21, 2.3, 2.5, rampa(cab)[2]); t.oval(x - 0.9, 20.6, 1.5, 1.6, rampa(cab)[4]); t.px(x - 1, 18, '#f0b890'); t.px(x, 18, '#f0b890')
    t.ret(13, 23, 3, 4, '#ffd23f'); t.px(14, 27, '#c98a1a'); t.arred(4, 27, 14, 5, '#b86a4a', 1); t.ret(5, 27, 12, 1, '#e09a72'); t.oval(7, 18, 1.4, 0.9, '#17111f'); return t.contorno(CONT)
def policia(q):
    t, r, hw, a = base(22, 44, '#f4f6ff', vid=(0.29, 0.40, 0.70, 0.80)); k = rampa('#2a3560', 7)
    for y in range(2, 13): t.ret(6, y, 10, 1, k[3 if y > 3 else 5]) if y > 2 else None
    for y in range(36, 42): t.ret(5, y, 12, 1, k[2])
    t.ret(7, 3, 3, 8, k[5]); t.arred(9, 5, 4, 5, '#ffd23f'); t.px(10, 6, '#ffffff')
    t.ret(3, 21, 16, 5, '#17111f'); az, ve = ('#e8f4ff', '#7a1a30') if q else ('#1f3f9a', '#ffe0e4'); t.ret(4, 22, 6, 3, '#35a0ff' if q else '#1f3f9a'); t.ret(12, 22, 6, 3, '#7a1a30' if q else '#ff3b4e'); t.ret(5, 22, 3, 1, az) if q else t.ret(14, 22, 3, 1, ve); t.ret(10, 22, 2, 3, '#ffffff')
    return t.contorno(CONT)

# ---------- carros do jogador (30 x 50, com os canhões de laser nas 4 janelas) ----------
def ladrao():
    """carro de fuga: preto, listra branca e um saco de dinheiro no teto"""
    t, r, hw, a = base(22, 43, '#3a3550', vid=(0.27, 0.38, 0.80, 0.90)); [t.ret(6 + (k % 2) * 5, 3 + k * 2, 5, 2, '#ffffff') for k in range(4)]; [t.ret(6 + (k % 2) * 5, 36 + k * 2, 5, 2, '#ffffff') for k in range(2)]
    t.oval(10.5, 26, 6.6, 7.4, '#7a5428'); t.oval(10, 25.4, 5.9, 6.7, '#d8a860'); t.oval(8.6, 23.6, 3, 3.4, '#f0d090'); t.ret(8, 18, 6, 3, '#a8763a'); t.ret(9, 17, 4, 1, '#f0d090')
    for y, x, w in ((22, 9, 4), (23, 8, 2), (24, 9, 3), (25, 11, 2), (26, 8, 4)): t.ret(x, y + 1, w, 1, '#2f7a3a')
    t.ret(10, 22, 1, 7, '#2f7a3a'); return t.contorno(CONT)
def caminhao():
    """mudança: carroceria aberta cheia de caixas e presentes"""
    t, r = corpo(26, 66, perfil_carro(66, 10.8, 2, 1), '#3f8ae0'); f = Tela(26, 66); rodas(f, 66, 10.6, [8, 46]); f.cola(t, 0, 0); t = f
    vidros(t, 66, 10.8, 3, 10, 14, 15, r); farois(t, 66, 10.8, yf=0); t.ret(2, 17, 22, 46, '#6a4426'); t.ret(3, 18, 20, 44, '#a8703a'); [t.ret(3, y, 20, 1, '#8a5628') for y in range(23, 62, 5)]
    from coisas import caixa, presente
    c, p = caixa(), presente(); t.cola(c, 2, 17); t.cola(p, 8, 29); t.cola(c, 5, 43); t.ret(2, 17, 1, 46, '#d8985a'); t.ret(23, 17, 1, 46, '#4a2f1a'); return t.contorno(CONT)
def canhoes(t, W, H, hw, yf, yt):
    cx = (W - 1) / 2
    for y in (yf, yt):
        for l in (-1, 1):
            x = round(cx + l * (hw + 0.5)) - (0 if l > 0 else 2)
            t.ret(x, y - 1, 3, 3, '#4b4663'); t.ret(x, y - 1, 3, 1, '#8f8ab0'); t.px(x + (2 if l > 0 else 0), y, '#ffffff')
YF, YT = 21, 37   # altura das janelas na folha: o centro do carro fica em y = 25 (dados.js laserFrente/laserTras são maiores para dar diferença no jogo)

def jogador(id):
    W, H = 28, 50; hw = 11.0
    def pronto(t): canhoes(t, W, H, hw - 0.5, 20, 35); return t.contorno(CONT)
    if id == 'vermelho':
        t, r, _, a = base(W, H, '#f0324c', hw, 4, 2, 0.6, (0.28, 0.40, 0.70, 0.81)); cx = 13
        t.ret(12, 1, 1, 13, '#ffffff'); t.ret(15, 1, 1, 13, '#ffffff'); t.ret(12, a[1] + 1, 1, a[2] - a[1] - 1, '#ffffff'); t.ret(15, a[1] + 1, 1, a[2] - a[1] - 1, '#ffffff'); t.ret(12, 41, 1, 8, '#ffffff'); t.ret(15, 41, 1, 8, '#ffffff')
        t.arred(10, 6, 8, 4, r[1], 1); t.ret(11, 7, 6, 1, CONT); return pronto(t)
    if id == 'taxi':
        t, r, _, a = base(W, H, '#ffc21a', hw, 4, 2, 0.3)
        for i, x in enumerate(range(4, 24)): t.px(x, a[1] + 2 + (0 if i % 4 < 2 else 1), CONT); t.px(x, a[2] - 3 + (0 if i % 4 < 2 else 1), CONT)
        t.arred(8, 25, 12, 5, '#fff6d8'); t.moldura(8, 25, 12, 5, '#c87a00'); t.ret(10, 27, 8, 1, CONT); return pronto(t)
    if id == 'picape':
        t, r, _, a = base(W, H, '#2fae5a', hw, 3, 1, 0, (0.24, 0.36, 0.56, 0.62)); t.ret(5, 32, 18, 15, r[1]); t.ret(6, 33, 16, 13, '#3a3148')
        for y in range(34, 46, 3): t.ret(6, y, 16, 1, '#4d4360')
        t.oval(11, 38, 4, 4, '#ff9d2e'); t.oval(10.5, 37.5, 2.6, 2.6, '#ffc05c'); t.ret(11, 34, 1, 2, '#3f8f3a'); t.oval(17, 42, 3.4, 3.4, '#ff8a1f'); t.oval(16.6, 41.6, 2, 2, '#ffb84d'); t.ret(17, 38, 1, 2, '#3f8f3a')   # abóboras
        t.ret(6, 4, 16, 1, '#e8e4f4'); return pronto(t)
    if id == 'sorvete':
        t, r, _, a = base(W, H, '#fff0f6', hw, 2, 1, 0, (0.12, 0.23, 0.96, 0.97))
        for i, x in enumerate(range(4, 24, 3)): t.ret(x, 13, 3, 6, '#ff7ab8' if i % 2 else '#ffffff'); t.ret(x, 19, 3, 1, '#d94f92' if i % 2 else '#e3cfe0')
        t.oval(13.5, 33, 6.5, 6.5, '#d9964a'); t.oval(13.5, 32.5, 5.6, 5.6, '#ff9ccf'); t.oval(12, 31, 3, 2.6, '#ffc4e4'); t.oval(14, 32, 1.7, 1.7, '#e0243c'); t.px(13, 31, '#ffffff')
        for p in ((10, 34), (17, 35), (15, 28), (11, 29), (17, 30), (13, 36)): t.px(*p, '#4ac3ff')
        return pronto(t)
    if id == 'esporte':
        t, r, _, a = base(W, H, '#1f8fff', hw, 7, 3, 1.6, (0.36, 0.48, 0.66, 0.78)); t.ret(9, 5, 3, 9, r[1]); t.ret(16, 5, 3, 9, r[1]); t.ret(10, 6, 1, 7, CONT); t.ret(17, 6, 1, 7, CONT)
        t.ret(3, 45, 22, 3, r[1]); t.ret(3, 45, 22, 1, r[6]); t.ret(12, 14, 4, 3, r[6]); t.ret(13, 1, 2, 13, '#ffffff'); return pronto(t)
    if id == 'joaninha':
        def p(y): v = y / 49 * 2 - 1; return 11.4 * math.sqrt(max(0, 1 - abs(v) ** 3.0))
        b, r = corpo(W, H, p, '#ff4326'); t = Tela(W, H); rodas(t, H, 10.3, [8, 35]); t.cola(b, 0, 0)
        for y in range(0, 13):
            for x in range(W):
                if t.tem(x, y) and abs(x - 13.5) <= p(y): t.px(x, y, '#2a2038' if x < 15 else '#1c1428')
        t.oval(8.5, 7, 3, 3, '#ffffff'); t.oval(18.5, 7, 3, 3, '#ffffff'); t.oval(9, 6, 1.4, 1.4, CONT); t.oval(18, 6, 1.4, 1.4, CONT)
        for y in range(15, 21): t.ret(7, y, 14, 1, VID[2] if y > 16 else VID[1])
        t.linha(9, 20, 13, 15, VID[4]); t.ret(13, 22, 2, 27, '#2a1a30')
        for q in ((7, 26), (20, 26), (8, 35), (19, 35), (10, 43), (17, 43)): t.oval(q[0], q[1], 2.5, 2.5, '#2a1a30'); t.px(q[0] - 1, q[1] - 1, '#5a4668')
        return pronto(t)
    if id == 'corrida':
        t = Tela(W, H); r = rampa('#f4f6ff'); b = rampa('#e8243c')
        for y, x, h in ((6, 1, 9), (6, 22, 9), (35, 0, 11), (35, 22, 11)): t.arred(x, y, 6 if x in (0, 22) and y > 20 else 5, h, '#1c1628'); t.ret(x + 1, y + 1, 1, h - 2, '#4a4260')
        for y in range(0, 50):
            a = 2.4 + min(1, y / 16) * 2.4 + (2.6 if 18 < y < 40 else 0) * min(1, (y - 18) / 5 if y < 30 else (40 - y) / 4)
            for x in range(W):
                u = (x - 13.5) / a
                if abs(u) <= 1: t.px(x, y, r[5 if u < -0.2 else 4 if u < 0.5 else 2])
        t.ret(4, 1, 20, 4, b[3]); t.ret(4, 1, 20, 1, b[5]); t.ret(4, 4, 20, 1, b[1]); t.ret(3, 44, 22, 5, b[3]); t.ret(3, 44, 22, 1, b[5]); t.ret(3, 48, 22, 1, b[1])
        t.ret(12, 5, 4, 12, b[3]); t.ret(12, 5, 1, 12, b[5]); t.arred(10, 21, 8, 10, CONT, 2); t.oval(13.5, 26, 3.4, 3.4, b[2]); t.oval(13, 25.5, 2.5, 2.5, b[4]); t.ret(11, 23, 5, 1, VID[3]); t.ret(12, 34, 4, 9, r[2]); return pronto(t)
    if id == 'pato':
        def p(y): v = y / 49; return 11.4 * math.sqrt(max(0, 1 - abs((v - 0.6) / 0.42) ** 2.6)) if v > 0.2 else 0
        b, r = corpo(W, H, p, '#ffd21f'); t = Tela(W, H); rodas(t, H, 10, [16, 37]); t.cola(b, 0, 0)
        t.oval(13.5, 11, 8, 8, r[3]); t.oval(12.6, 10.2, 6.6, 6.6, r[4]); t.oval(11, 8.6, 3, 2.6, r[6]); t.arred(9, 0, 10, 6, '#ff8a1f', 2); t.ret(10, 1, 8, 1, '#ffc05c'); t.ret(10, 4, 8, 1, '#c85a08')
        t.oval(7.5, 8, 1.6, 1.8, CONT); t.oval(19.5, 8, 1.6, 1.8, CONT); t.px(7, 7, '#ffffff'); t.px(19, 7, '#ffffff')
        for y in range(22, 27): t.ret(7, y, 14, 1, VID[2] if y > 23 else VID[1])
        t.linha(9, 26, 12, 22, VID[4])
        for l in (-1, 1):
            for k in range(7): t.ret(13.5 + l * (6 + k * 0.4) - 1, 30 + k * 2, 3, 2, r[2])
        t.arred(10, 45, 8, 4, r[5], 1); return pronto(t)
    if id == 'tubarao':
        t, r, _, a = base(W, H, '#3f8fb0', hw, 8, 6, 0.8, (0.36, 0.47, 0.64, 0.73)); 
        for x in range(8, 20, 2): t.px(x, 4, '#ffffff'); t.px(x, 5, '#ffffff'); t.px(x + 1, 4, '#ffffff')
        t.ret(8, 3, 12, 1, '#7a1230'); t.oval(6.5, 11, 2.2, 2.2, '#ffffff'); t.oval(20.5, 11, 2.2, 2.2, '#ffffff'); t.px(7, 10, CONT); t.px(7, 11, CONT); t.px(20, 10, CONT); t.px(20, 11, CONT)
        t.ret(13, 25, 2, 11, r[6]); t.ret(12, 29, 1, 7, r[2]); t.ret(15, 29, 1, 7, r[1])
        for l in (0, 1):
            for k in range(3): t.ret(5 + l * 15, 15 + k * 2, 3, 1, r[1])
        for l in (-1, 1): t.linha(13.5 + l * 3, 48, 13.5 + l * 10, 49, r[2]); t.linha(13.5 + l * 3, 47, 13.5 + l * 10, 48, r[4])
        return pronto(t)
    if id == 'neon':
        t, r, _, a = base(W, H, '#2a1d52', hw, 6, 3, 1.4, (0.34, 0.46, 0.68, 0.79)); L = '#d45bff'; M = '#3df0ff'
        for y in range(4, 47):
            for l in (-1, 1): t.px(13.5 + l * 8.6, y, L if y < 26 else M)
        t.linha(13, 1, 6, 9, M); t.linha(14, 1, 21, 9, M); t.ret(8, 46, 12, 1, L); t.linha(8, a[1] + 2, 13, a[1] + 6, M); t.linha(19, a[1] + 2, 14, a[1] + 6, M); t.linha(8, a[1] + 6, 13, a[1] + 10, L); t.linha(19, a[1] + 6, 14, a[1] + 10, L); t.ret(5, 1, 5, 1, M); t.ret(18, 1, 5, 1, M); return pronto(t)
    if id == 'ovni':
        t = Tela(W, H); r = rampa('#b9c4dc'); 
        for y in range(H):
            for x in range(W):
                e = ((x - 13.5) / 12.6) ** 2 + ((y - 25) / 22) ** 2
                if e <= 1: d = (x - 13.5) / 12.6 + (y - 25) / 22; t.px(x, y, r[max(0, min(5, int(round(3.4 - d * 1.5 - (1.6 if e > 0.84 else 0)))))])
        for i in range(10):
            an = i / 10 * math.tau; t.oval(13.5 + math.cos(an) * 9.6, 25 + math.sin(an) * 17.5, 1.5, 1.5, ['#ffe45a', '#6dff3b', '#ff5ad0'][i % 3])
        t.oval(13.5, 25, 6.8, 9.5, '#1f6a4a'); t.oval(13.5, 25, 6, 8.6, '#58e08a'); t.oval(13.5, 27, 3.6, 3.8, '#2f9a55'); t.oval(12.2, 26, 0.9, 1.3, CONT); t.oval(15.2, 26, 0.9, 1.3, CONT); t.oval(11, 20, 1.6, 2.6, '#d8ffe4'); return pronto(t)
    if id == 'ouro':
        t, r, _, a = base(W, H, '#ffb81f', hw, 4, 3, 0.8, (0.32, 0.44, 0.68, 0.79)); t.ret(6, 0, 16, 2, '#fff6d8'); t.ret(12, 2, 4, 14, r[6]); t.ret(4, 44, 20, 3, r[1]); t.ret(4, 44, 20, 1, '#ffffff')
        for q in ((9, 26), (13, 24), (17, 26)): t.linha(q[0], q[1], q[0], 31, '#fff6d8'); t.px(q[0], q[1] - 1, '#ff3b6b')
        t.ret(8, 30, 12, 3, '#fff6d8'); t.ret(8, 32, 12, 1, r[1]); return pronto(t)
IDS = ['vermelho', 'taxi', 'picape', 'sorvete', 'esporte', 'joaninha', 'corrida', 'pato', 'tubarao', 'neon', 'ovni', 'ouro']

def todos():
    p = {'j_' + i: jogador(i) for i in IDS}
    cores = ['#4a78e0', '#e8e6f2', '#2fb37a', '#8a5ae0', '#f08a2c', '#3b3d5c', '#e65a8a']
    for i, c in enumerate(cores): p['v%d' % i] = hatch(c) if i % 2 else seda(c)
    p['v7'] = taxi(); p['v8'] = van('#f4f2fa', '#2aa8d8'); p['v9'] = van('#e8b04a', '#7a3a1a'); p['v10'] = picape('#c8443a'); p['v11'] = picape('#4a8a9a')
    p['v12'] = pizza(); p['v13'] = prancha('#2fb8b0'); p['v14'] = malas('#5a8ad8'); p['v15'] = conversivel('#ff4d8a'); p['ladrao'] = ladrao(); p['caminhao'] = caminhao(); p['policia0'] = policia(0); p['policia1'] = policia(1)
    p['bus0'] = onibus('#ff7a2e'); p['bus1'] = onibus('#2f9ae0')
    for i, (a, b) in enumerate((('#e8243c', '#3a3f6a'), ('#2aa8ff', '#e8e4f4'), ('#ffc21a', '#2f8f5a'), ('#6a4ae0', '#ff8a4a'))): p['m%d' % i] = moto(a, b)
    return p
