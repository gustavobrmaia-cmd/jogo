# CENÁRIOS POR FASE: dez fundos diferentes (um por fase), desenhados por código no mesmo estilo e nas mesmas cores da cidade padrão
# (cenario.py). Cada cenário = as camadas da cidade (longe, meio, perto em 3 pedaços de 1000 px, com as versões acesas "_e") + a faixa
# da rua (rua.png, 640x84, que o jogo cola por cima do chão padrão; a mina e o bunker não mudam). O céu e o clima são os da fase.
#   python3 ferramentas/arte/cenarios.py                 -> grava img/cena/<id>/*.png (todos)
#   python3 ferramentas/arte/cenarios.py porto usina     -> só esses
#   python3 ferramentas/arte/cenarios.py --folha a.png   -> também monta uma folha de conferência (todas as camadas juntas, sem clima)
# Regras: os postes ficam nos MESMOS lugares da cidade padrão (ATLAS.cena.postes: é lá que o jogo acende a luz); nada de sangue, ossos,
# bandeiras, estrelas ou insígnias; cruz de saúde só verde. As cores acesas (EMISS de base.py) viram a versão "_e" sozinhas.
import sys, os, math, random, contextlib
import numpy as np
from PIL import Image, ImageDraw
import cenario as CE
from base import hexa, mist, rampa, desl, NOITE, NEON1, NEON2, NEON3, JAN1, JAN2, LAMP, GOSMA, LED, BRASA, FOGO
from pincel import Tela
pi = math.pi
ESC = hexa('#150e2a')
POSTES = [[115, 100], [364, 105], [643, 97], [870, 107], [1201, 105], [1423, 99], [1717, 96], [1948, 104], [2258, 98], [2516, 98], [2813, 96]]   # = ATLAS.cena.postes
AMA = hexa('#dcae36'); AMA2 = hexa('#8a6a2a'); VERDE = hexa('#2a5a5a'); VERDE2 = hexa('#1c3a40'); VINHO = hexa('#8a3a3a'); VINHO2 = hexa('#4a1c2c'); PALHA = hexa('#c8c0dc')

class Pal:   # as 3 cores de uma camada: corpo, beirada clara (a luz vem da direita) e beirada escura
    def __init__(s, b, l, d=None):
        s.b = hexa(b) if isinstance(b, str) else b; s.l = hexa(l) if isinstance(l, str) else l; s.d = (hexa(d) if isinstance(d, str) else d) if d else mist(s.b, NOITE, .35)
    def m(s, t): return mist(s.b, s.l, t)       # entre o corpo e o claro
    def e(s, t): return mist(s.b, NOITE, t)     # entre o corpo e o escuro
    def com(s, c, t): return Pal(mist(s.b, c, t), mist(s.l, c, t), mist(s.d, c, t))
PL = Pal('#b04a90', '#e86a90'); PLF = Pal('#c45c96', '#f07c96'); PM = Pal('#6a3290', '#b04a96'); PMF = Pal('#7c3c94', '#b85a9a'); PP = Pal('#3a2466', '#7a3c8a'); PPC = Pal('#5a3478', '#c8507f', '#2c1a4a')

class Q:   # quadro rápido: desenha direto na imagem (PIL). "volta" = sobra dos lados que dá a volta (camadas que se repetem)
    def __init__(s, w, h, volta=0):
        s.W, s.h, s.m = w, h, volta; s.w = w + 2 * volta; s.im = Image.new("RGBA", (s.w, h), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im); s.pilha = []
    def ret(s, x, y, w, h, c):
        x, y, w, h = int(round(x)), int(round(y)), int(round(w)), int(round(h))
        if w > 0 and h > 0: s.d.rectangle([x + s.m, y, x + s.m + w - 1, y + h - 1], fill=tuple(c) + (255,))
    def poli(s, pts, c): s.d.polygon([(x + s.m, y) for x, y in pts], fill=tuple(c) + (255,))
    def elip(s, cx, cy, rx, ry, c): s.d.ellipse([cx - rx + s.m, cy - ry, cx + rx + s.m, cy + ry], fill=tuple(c) + (255,))
    def aro(s, cx, cy, rx, ry, c, e=1): s.d.ellipse([cx - rx + s.m, cy - ry, cx + rx + s.m, cy + ry], outline=tuple(c) + (255,), width=e)
    def arco(s, cx, cy, rx, ry, a0, a1, c, e=1): s.d.arc([cx - rx + s.m, cy - ry, cx + rx + s.m, cy + ry], a0, a1, fill=tuple(c) + (255,), width=e)
    def fatia(s, cx, cy, rx, ry, a0, a1, c): s.d.pieslice([cx - rx + s.m, cy - ry, cx + rx + s.m, cy + ry], a0, a1, fill=tuple(c) + (255,))
    def lin(s, x0, y0, x1, y1, c, e=1): s.d.line([(x0 + s.m, y0), (x1 + s.m, y1)], fill=tuple(c) + (255,), width=e)
    def fio(s, x0, y0, x1, y1, c, barriga=8, e=1):   # fio pendurado entre dois pontos
        n = max(2, int(abs(x1 - x0) / 3)); s.d.line([(x0 + (x1 - x0) * i / n + s.m, y0 + (y1 - y0) * i / n + barriga * 4 * (i / n) * (1 - i / n)) for i in range(n + 1)], fill=tuple(c) + (255,), width=e)
    def some(s, x, y, w, h): s.d.rectangle([x + s.m, y, x + s.m + w - 1, y + h - 1], fill=(0, 0, 0, 0))
    def some_poli(s, pts): s.d.polygon([(x + s.m, y) for x, y in pts], fill=(0, 0, 0, 0))
    def _abre(s): s.pilha.append((s.im, s.d)); s.im = Image.new("RGBA", (s.w, s.h), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.im)
    def _fecha(s): o = s.im; s.im, s.d = s.pilha.pop(); return o
    @contextlib.contextmanager
    def corpo(s, P=None, l=None, d=None, topo=None):   # o que for desenhado aqui dentro vira UMA peça: ganha beirada clara à direita e escura à esquerda
        s._abre(); yield; o = s._fecha(); bb = o.getbbox()
        if not bb: return
        a = np.array(o.crop(bb)); m = a[..., 3] > 0; l = l or (P and P.l); d = d or (P and P.d)
        if d: a[m & ~desl(m, 1, 0)] = tuple(d) + (255,)
        if l: a[m & ~desl(m, -1, 0)] = tuple(l) + (255,)
        if topo: a[m & ~desl(m, 0, 1)] = tuple(topo) + (255,)
        s.im.alpha_composite(Image.fromarray(a, "RGBA"), (bb[0], bb[1]))
    @contextlib.contextmanager
    def dentro(s, x0, y0, x1, y1):   # o que for desenhado aqui dentro só aparece neste retângulo
        s._abre(); yield; o = s._fecha(); x0, x1 = int(x0) + s.m, int(x1) + s.m; x0, y0 = max(0, x0), max(0, int(y0)); s.im.alpha_composite(o.crop((x0, y0, min(s.w, x1), min(s.h, int(y1)))), (x0, y0))
    @contextlib.contextmanager
    def atras(s):   # o que for desenhado aqui dentro fica ATRÁS do que já está pintado
        s._abre(); yield; o = s._fecha(); o.alpha_composite(s.im); s.im = o; s.d = ImageDraw.Draw(s.im)
    def veu(s, desenha, c, alfa):   # mancha meio transparente (fumaça, vapor, facho de luz): desenha(d) pinta a forma com fill=1
        m = Image.new("L", (s.w, s.h), 0); desenha(ImageDraw.Draw(m), s.m); ov = Image.new("RGBA", (s.w, s.h), tuple(c) + (0,)); ov.putalpha(m.point(lambda v: int(alfa * 255) if v else 0)); s.im.alpha_composite(ov)
    def img(s):
        if not s.m: return s.im
        W, m = s.W, s.m; o = Image.new("RGBA", (W, s.h), (0, 0, 0, 0)); o.alpha_composite(s.im.crop((m + W, 0, m + W + m, s.h)), (0, 0)); o.alpha_composite(s.im.crop((0, 0, m, s.h)), (W - m, 0)); o.alpha_composite(s.im.crop((m, 0, m + W, s.h))); return o

# ---------- peças que servem a vários cenários ----------
def fumaca(q, x, y, n, rnd, g=1.0, alfa=.3, cor=hexa('#4a2a6a'), vento=1):
    cx, cy = x, y
    for k in range(n):
        r = (5 + k * 1.7) * g; cx += rnd.uniform(1, 6) * g * vento; cy -= rnd.uniform(6, 10) * g
        bl = [(cx + rnd.uniform(-r, r) * .7, cy + rnd.uniform(-r, r) * .5, r * rnd.uniform(.8, 1.3), r * rnd.uniform(.6, 1)) for _ in range(4)]
        q.veu(lambda d, m: [d.ellipse([a - c + m, b - e, a + c + m, b + e], fill=255) for a, b, c, e in bl], cor, alfa)
def neblina(im, cor, f, alto):   # o pé da camada puxa para a cor do horizonte (igual à cidade padrão)
    a = np.array(im); H = a.shape[0]; Y = np.mgrid[:H, :a.shape[1]][0]; g = np.clip((Y - (H - alto)) / float(alto), 0, 1) * f; tem = a[..., 3] > 0
    a[tem, :3] = (a[tem, :3] * (1 - g[tem][:, None]) + np.array(cor) * g[tem][:, None]).astype(np.uint8); return Image.fromarray(a, "RGBA")
def janelas(q, x, y, w, h, P, rnd, aceso=.1, dx=7, dy=11, jw=4, jh=5, frio=.3):
    esc, cla, pe = P.e(.55), P.m(.3), P.m(.5)
    for jy in range(int(y), int(y + h - jh + 1), dy):
        for jx in range(int(x), int(x + w - jw + 1), dx):
            u = rnd.random(); c = (JAN2 if rnd.random() < frio else JAN1) if u < aceso else esc if u < .6 else cla
            q.ret(jx, jy, jw, jh, c); q.ret(jx, jy + jh, jw, 1, pe)
            if u < aceso and rnd.random() < .4: q.ret(jx, jy, jw // 2, jh, mist(c, NOITE, .5))
def predio(q, x, w, h, base, P, rnd, aceso=.1, jan=True, quebra=True, frio=.3, dx=7, dy=11):
    top = base - h
    with q.corpo(P):
        q.ret(x, top, w, h + 2, P.b)
        if quebra:
            for _ in range(rnd.randint(1, 2)):
                qx = x + rnd.randint(-2, max(0, w - 6)); qw, qh = rnd.randint(4, 12), rnd.randint(3, 12); q.some_poli([(qx, top - 1), (qx + qw, top - 1), (qx + qw - rnd.randint(0, 3), top + qh), (qx + rnd.randint(0, 3), top + qh * .6)])
    if jan:
        for fy in range(top + 9, base - 4, dy): q.ret(x + 1, fy, w - 2, 1, P.m(.35))
        janelas(q, x + 3, top + 4 + (10 if quebra else 0), w - 6, h - 12 - (10 if quebra else 0), P, rnd, aceso, dx, dy, frio=frio)
def antena(q, x, top, h, P, luz=False):
    q.ret(x, top - h, 1, h, P.d); q.ret(x - 2, top - h + 5, 5, 1, P.d)
    if luz: q.ret(x, top - h - 1, 1, 1, LED)
def arvore(q, cx, base, h, r, P, rnd, seca=False):
    q.ret(cx - 1, base - h, 3 if r > 9 else 2, h, P.d)
    if seca or r < 3:
        for k in range(rnd.randint(4, 6)):
            y0 = base - h + rnd.randint(0, int(h * .45)); s = rnd.choice((-1, 1)); L = rnd.randint(5, max(6, int(r))); q.lin(cx, y0 + 6, cx + s * L, y0 - L * .6, P.d); q.lin(cx + s * L * .5, y0 + 2, cx + s * L * .9, y0 - L * .9, P.d)
        return
    with q.corpo(P):
        for k in range(6): q.elip(cx + rnd.uniform(-r, r) * .65, base - h - rnd.uniform(-r * .35, r * .5), r * rnd.uniform(.5, .8), r * rnd.uniform(.45, .7), P.b)
    for k in range(int(r * 1.2)):   # folhagem: pontinhos claros do lado da luz e escuros do outro
        a = rnd.uniform(0, 2 * pi); d = rnd.uniform(0, r * .8); px, py = cx + math.cos(a) * d, base - h + math.sin(a) * d * .6
        if q.im.getpixel((min(q.w - 1, max(0, int(px) + q.m)), min(q.h - 1, max(0, int(py)))))[3]: q.ret(px, py, 2, 1, P.m(.45) if px > cx - r * .2 else P.e(.3))
def poste(q, lx, ly, base, lado, P, estilo='rua', quebrado=False, luz=LAMP):   # a lâmpada fica SEMPRE em (lx, ly): é lá que o jogo acende
    x = lx - lado * 16; c = P.d; lz = P.e(.5) if quebrado else luz
    if estilo == 'rua':
        q.ret(x, ly, 3, base - ly, ESC); q.ret(x + 2, ly, 1, base - ly, P.l); q.ret(x - 1, base - 4, 5, 4, ESC); q.lin(x + 1, ly, x + 1 + lado * 16, ly - 5, ESC, 2); q.ret(lx - 4, ly - 4, 8, 3, ESC); q.ret(lx - 3, ly - 1, 6, 2, lz)
    elif estilo == 'antigo':   # lampião de ferro: coluna fina, braço em volta e lanterna
        q.ret(x, ly + 2, 2, base - ly - 2, ESC); q.ret(x - 2, base - 6, 6, 6, ESC); q.ret(x - 1, base - 22, 4, 2, ESC); q.arco(x + lado * 8, ly + 4, 8, 8, 180 if lado > 0 else 270, 270 if lado > 0 else 360, ESC, 2)
        q.lin(x, ly - 4, lx, ly - 4, ESC, 1); q.ret(lx - 1, ly - 4, 1, 2, ESC); q.poli([(lx - 4, ly - 2), (lx + 4, ly - 2), (lx + 2, ly - 5), (lx - 2, ly - 5)], ESC); q.ret(lx - 3, ly - 1, 6, 3, lz); q.ret(lx - 3, ly + 2, 6, 1, ESC)
    elif estilo == 'mastro':   # mastro alto de rodovia: braço reto e luminária chata
        q.ret(x, ly - 6, 4, base - ly + 6, ESC); q.ret(x + 3, ly - 6, 1, base - ly + 6, P.l); q.ret(x - 2, base - 8, 8, 8, ESC); q.ret(min(x, lx) - 1, ly - 6, abs(lx - x) + 6, 2, ESC); q.ret(lx - 5, ly - 4, 10, 3, ESC); q.ret(lx - 3, ly - 1, 6, 2, lz)
    elif estilo == 'refletor':   # torre de refletores (porto, hospital, usina): treliça e holofote virado para a rua
        for k in range(ly + 4, base, 8): q.lin(x - 2, k, x + 3, k + 8, ESC); q.lin(x + 3, k, x - 2, k + 8, ESC)
        q.ret(x - 3, ly, 1, base - ly, ESC); q.ret(x + 3, ly, 1, base - ly, ESC); q.ret(x - 5, base - 3, 11, 3, ESC); q.ret(min(x, lx) - 3, ly - 2, abs(lx - x) + 7, 2, ESC); q.ret(lx - 5, ly - 5, 10, 4, ESC); q.ret(lx - 3, ly - 1, 6, 2, lz); q.ret(lx - 5 + (0 if lado > 0 else 9), ly - 8, 1, 3, ESC)
    elif estilo == 'casulo':   # poste tomado pela colmeia: cipó enrolado e um casulo aceso no lugar da lâmpada
        q.ret(x, ly, 3, base - ly, ESC); q.lin(x + 1, ly, x + 1 + lado * 16, ly - 5, ESC, 2)
        for k in range(ly + 6, base - 4, 9): q.lin(x - 2, k + 5, x + 4, k, P.b, 2)
        q.elip(x + 1, base - 3, 7, 4, P.b); q.elip(lx, ly - 1, 5, 4, P.b); q.elip(lx, ly, 3, 2, lz); q.lin(lx, ly + 2, lx + lado * 2, ly + 9, P.b)
def postes_da_rua(q, base, P, estilo='rua', fios=True, luz=LAMP, cor_fio=ESC, barriga=20):
    ant = None
    for i, (lx, ly) in enumerate(POSTES):
        poste(q, lx, ly, base, 1 if i % 2 == 0 else -1, P, estilo, i % 5 == 3, luz)
        if ant and fios: q.fio(ant[0], ant[1] - 4, lx, ly - 4, cor_fio, barriga)
        ant = (lx, ly)
def cerca_tela(q, x0, x1, base, alt=28, arame=True, c=ESC, tela=hexa('#2a1a48')):
    with q.dentro(x0, base - alt, x1, base):
        for k in range(int(x0) - alt - 6, int(x1) + 6, 6): q.lin(k, base, k + alt, base - alt, tela); q.lin(k, base - alt, k + alt, base, tela)
    for x in range(int(x0), int(x1) + 1, 46): q.ret(x, base - alt - 2, 2, alt + 2, c); q.ret(x + 1, base - alt - 2, 1, alt + 2, PP.l); q.lin(x, base - alt, x - 6, base - alt - 6, c)
    q.ret(x0, base - alt, x1 - x0, 1, c)
    if arame:
        for y in (base - alt - 6, base - alt - 3):
            q.d.line([(x + q.m, y + round(1.2 * math.sin(x / 5.0 + y))) for x in range(int(x0) - 6, int(x1) + 6)], fill=c + (255,))
            for x in range(int(x0) - 4, int(x1) + 4, 6): q.ret(x, y - 1, 1, 3, c)
def muro_tijolo(q, x, w, h, base, rnd, quebra=True):
    with q.corpo(None, l=hexa('#8a3a78'), topo=hexa('#c8507f')):
        q.ret(x, base - h, w, h + 1, hexa('#5a3478'))
        if quebra: q.some_poli([(x + w * .55, base - h - 1), (x + w + 1, base - h - 1), (x + w + 1, base - h * .35), (x + w * .8, base - h * .5), (x + w * .7, base - h * .8)])
    a = np.array(q.im.crop((x + q.m, base - h, x + q.m + w, base))); m = a[..., 3] > 0; Y, X = np.mgrid[:a.shape[0], :a.shape[1]]
    a[m & ((Y - h) % 5 == 0) & (Y > 0)] = (44, 26, 74, 255); a[m & ((Y - h) % 5 != 0) & ((X + 4 * (((Y - h) // 5) % 2)) % 9 == 0) & (Y > 0)] = (28, 16, 52, 255)
    q.im.paste(Image.fromarray(a, "RGBA"), (x + q.m, base - h))
def barril(q, x, base, c=VINHO, c2=VINHO2, marca=None):
    q.ret(x, base - 20, 12, 20, c); q.ret(x + 10, base - 20, 2, 20, mist(c, PALHA, .35)); q.ret(x, base - 20, 2, 20, c2); q.ret(x, base - 15, 12, 1, c2); q.ret(x, base - 8, 12, 1, c2); q.ret(x + 1, base - 21, 10, 1, c2)
    if marca: q.poli([(x + 6, base - 14), (x + 3, base - 9), (x + 9, base - 9)], marca)
def caixote(q, x, base, w=18, h=14, c=hexa('#5a4466'), c2=hexa('#2c1a4a')):
    q.ret(x, base - h, w, h, c); q.ret(x, base - h, w, 1, mist(c, PALHA, .3)); q.ret(x, base - h, 1, h, c2); q.ret(x + w - 1, base - h, 1, h, mist(c, PALHA, .2)); q.lin(x + 1, base - h + 1, x + w - 2, base - 2, c2); q.ret(x, base - 1, w, 1, c2)
def cacamba(q, x, base):
    q.ret(x + 6, base - 20, 26, 20, VERDE); q.ret(x + 4, base - 22, 30, 3, VERDE2); q.ret(x + 10, base - 14, 18, 1, VERDE2); q.ret(x + 10, base - 8, 18, 1, VERDE2); q.ret(x + 30, base - 19, 2, 19, mist(VERDE, PALHA, .3))
def cone(q, x, base):
    q.poli([(x + 3, base - 10), (x + 5, base - 10), (x + 7, base - 1), (x + 1, base - 1)], hexa('#d86a3a')); q.ret(x + 2, base - 6, 5, 2, PALHA); q.ret(x, base - 1, 9, 1, hexa('#8a3a2a'))
def mureta(q, x, base, w=30, faixa=True):   # barreira de concreto de estrada
    with q.corpo(None, l=hexa('#8a7ab0'), d=hexa('#2c1a4a')): q.poli([(x + 4, base - 14), (x + w - 4, base - 14), (x + w - 3, base - 6), (x + w, base), (x, base), (x + 3, base - 6)], hexa('#5a4a80'))
    if faixa:
        with q.dentro(x + 4, base - 13, x + w - 4, base - 8):
            for k in range(x - 8, x + w + 8, 8): q.poli([(k, base - 8), (k + 4, base - 8), (k + 9, base - 14), (k + 5, base - 14)], AMA)
def carro(q, x, base, rnd, tipo='sedan', c=None, vira=1, farol=None, aberto=False):
    c = c or rnd.choice((hexa('#4a3a6a'), hexa('#5a3478'), VERDE, VINHO, hexa('#3a2466'), hexa('#5a4a80'))); esc = mist(c, NOITE, .55); cl = mist(c, PALHA, .3); vd = mist(hexa('#1c1034'), JAN2, .12)
    def X(v, w=0): return x + v if vira > 0 else x + L - v - w
    L, H, rodas, r = {'sedan': (48, 11, (10, 38), 4), 'van': (52, 20, (10, 41), 4), 'pickup': (52, 12, (10, 41), 5), 'onibus': (104, 26, (16, 30, 86), 5), 'caminhao': (120, 28, (12, 54, 66, 100, 110), 5)}[tipo]; by = base - r - 1
    with q.corpo(None, l=cl, d=esc, topo=cl):
        if tipo == 'sedan': q.ret(x, by - H, L, H, c); q.poli([(X(10), by - H), (X(15), by - H - 8), (X(33), by - H - 8), (X(40), by - H)], c)
        elif tipo == 'van': q.ret(x, by - H, L, H, c); q.some_poli([(X(L - 9), by - H - 1), (X(L + 1), by - H - 1), (X(L + 1), by - H + 9)])
        elif tipo == 'pickup': q.ret(x, by - H, L, H, c); q.ret(X(20, 16), by - H - 8, 16, 8, c); q.ret(X(0, 20), by - H, 20, 3, esc)
        elif tipo == 'onibus': q.ret(x, by - H, L, H, c)
        else: q.ret(X(0, 82), by - H, 82, H, mist(c, hexa('#5a4a80'), .5)); q.ret(X(86, 34), by - 20, 34, 20, c); q.ret(X(82, 6), by - 5, 6, 3, esc)
    if tipo == 'sedan': q.poli([(X(13), by - H), (X(16), by - H - 6), (X(23), by - H - 6), (X(23), by - H)], vd); q.poli([(X(25), by - H), (X(25), by - H - 6), (X(32), by - H - 6), (X(37), by - H)], vd)
    elif tipo == 'van': q.ret(X(34, 10), by - H + 3, 10, 7, vd); q.ret(X(4, 26), by - H + 3, 26, 1, esc); q.ret(X(30, 1), by - H + 2, 1, H - 3, esc)
    elif tipo == 'pickup': q.ret(X(23, 11), by - H - 6, 11, 6, vd)
    elif tipo == 'onibus':
        for k in range(6, L - 14, 12): q.ret(X(k, 9), by - H + 4, 9, 8, vd if rnd.random() < .8 else esc)
        q.ret(X(L - 10, 8), by - H + 4, 8, 12, vd); q.ret(x + 1, by - 8, L - 2, 1, esc)
    else:
        q.ret(X(104, 12), by - 17, 12, 7, vd)
        for k in range(6, 80, 8): q.ret(X(k, 1), by - H + 2, 1, H - 4, mist(c, NOITE, .3))
    q.ret(x + 1, by, L - 2, 2, esc)
    for rx in rodas: cx = X(rx); q.elip(cx, base - r - 1, r, r, hexa('#120b24')); q.elip(cx, base - r - 1, 1.5, 1.5, hexa('#5a4a80'))
    if farol: q.ret(X(L - 2, 2), by - 5, 2, 2, farol)
    if aberto and tipo in ('sedan', 'pickup'): q.poli([(X(24), by - H + 1), (X(24), by - 1), (X(17), by + 2), (X(17), by - H + 4)], esc)
    return L
def conteiner(q, x, y, w, h, c, rnd, porta=False):
    esc = mist(c, NOITE, .5); cl = mist(c, PALHA, .28); q.ret(x, y, w, h, c)
    for k in range(x + 2, x + w - 1, 3): q.ret(k, y + 2, 1, h - 4, mist(c, NOITE, .28))
    q.ret(x, y, w, 1, cl); q.ret(x, y + h - 1, w, 1, esc); q.ret(x, y, 1, h, esc); q.ret(x + w - 1, y, 1, h, cl)
    if porta: q.ret(x + w - 12, y + 1, 11, h - 2, mist(c, NOITE, .15)); q.ret(x + w - 7, y + 2, 1, h - 4, esc); q.ret(x + w - 10, y + 3, 1, h - 6, cl); q.ret(x + w - 4, y + 3, 1, h - 6, cl)
    elif rnd.random() < .5: q.ret(x + 5, y + h // 2 - 2, rnd.randint(8, 14), 3, cl)
def curva(pts, n=24):   # passa por todos os pontos (Catmull-Rom)
    P = [pts[0]] + list(pts) + [pts[-1]]; o = []
    for i in range(1, len(P) - 2):
        for k in range(n):
            t = k / float(n); t2, t3 = t * t, t * t * t
            o.append(tuple(.5 * ((2 * P[i][j]) + (-P[i - 1][j] + P[i + 1][j]) * t + (2 * P[i - 1][j] - 5 * P[i][j] + 4 * P[i + 1][j] - P[i + 2][j]) * t2 + (-P[i - 1][j] + 3 * P[i][j] - 3 * P[i + 1][j] + P[i + 2][j]) * t3) for j in (0, 1)))
    return o + [pts[-1]]
def tubo(q, pts, r0, r1, c, n=24):   # cipó / tentáculo / cano torto: grosso numa ponta, fino na outra
    cs = curva(pts, n)
    for i, (x, y) in enumerate(cs): r = r0 + (r1 - r0) * i / float(len(cs) - 1); q.elip(x, y, r, r, c)
def placa(q, x, y, w, h, cor, tipo, pe=5):   # letreiro de neon com desenho (sem letras: serve para qualquer idioma)
    f = hexa('#120b24'); q.ret(x - 1, y - 1, w + 2, h + 2, f); q.ret(x, y, w, 1, cor); q.ret(x, y + h - 1, w, 1, cor); q.ret(x, y, 1, h, cor); q.ret(x + w - 1, y, 1, h, cor)
    if pe: q.ret(x + w // 2, y + h + 1, 1, pe, f)
    cx, cy = x + w // 2, y + h // 2
    if tipo == 'seta': q.ret(x + 4, cy - 1, w - 12, 2, cor); q.poli([(x + w - 9, cy - 5), (x + w - 4, cy), (x + w - 9, cy + 4)], cor)
    elif tipo == 'mais': q.ret(cx - 1, y + 3, 3, h - 6, NEON2); q.ret(cx - (h - 6) // 2, cy - 1, h - 5, 3, NEON2)
    elif tipo == 'copo': q.poli([(cx - 6, y + 3), (cx + 6, y + 3), (cx, cy + 1)], cor); q.ret(cx, cy, 1, 5, cor); q.ret(cx - 3, y + h - 4, 7, 1, cor)
    elif tipo == 'raio': q.poli([(cx + 2, y + 2), (cx - 4, cy + 1), (cx, cy + 1), (cx - 2, y + h - 2), (cx + 4, cy - 1), (cx, cy - 1)], cor)
    elif tipo == 'barras':
        for i in range(3): q.ret(cx - 7 + i * 5, y + h - 4 - i * 3, 3, 2 + i * 3, cor)
    elif tipo == 'play': q.poli([(cx - 4, y + 3), (cx + 5, cy), (cx - 4, y + h - 4)], cor)
    elif tipo == 'sacola': q.ret(cx - 5, cy - 2, 11, h // 2 - 1, cor); q.arco(cx, cy - 2, 3, 4, 180, 360, cor)
    elif tipo == 'lua': q.elip(cx, cy, 5, 5, cor); q.elip(cx + 3, cy - 1, 4, 4, f)
    elif tipo == 'onda':
        for k in range(-7, 7, 2): q.ret(cx + k, cy + (2 if (k // 2) % 2 else -2), 2, 2, cor)
    elif tipo == 'olho': q.aro(cx, cy, 7, 4, cor); q.ret(cx - 1, cy - 1, 3, 3, cor)
SINAIS = ('seta', 'copo', 'raio', 'barras', 'play', 'sacola', 'lua', 'onda', 'olho')
def torre_energia(q, x, base, h, P):
    q.lin(x - 6, base, x - 1, base - h, P.d); q.lin(x + 6, base, x + 1, base - h, P.d)
    for k in (.3, .55): q.lin(x - 6 + 5 * k, base - h * k, x + 6 - 5 * k * .2, base - h * (k + .22), P.d); q.lin(x + 6 - 5 * k, base - h * k, x - 6 + 5 * k * .2, base - h * (k + .22), P.d)
    q.ret(x - 9, base - h * .74, 19, 1, P.d); q.ret(x - 6, base - h * .9, 13, 1, P.d)
def caixa_dagua(q, x, base, h, r, P, luz=False):
    for s in (-1, 1): q.lin(x + s * r * .9, base, x + s * r * .6, base - h + r, P.d, 2 if r > 8 else 1)
    q.lin(x - r * .8, base - h * .3, x + r * .7, base - h * .6, P.d); q.lin(x + r * .8, base - h * .3, x - r * .7, base - h * .6, P.d); q.ret(x, base - h + r, 2 if r > 8 else 1, h - r, P.d)
    with q.corpo(P): q.ret(x - r, base - h - r * .2, 2 * r + 1, r * 1.2, P.b); q.elip(x, base - h + r, r, r * .35, P.b); q.poli([(x - r - 1, base - h - r * .2), (x + r + 1, base - h - r * .2), (x, base - h - r * .8)], P.b)
    q.ret(x - r, base - h + r * .3, 2 * r + 1, 1, P.d)
    if luz: q.ret(x, base - h - r * .8 - 2, 1, 2, LED)
def casa(q, x, base, w, h, P, T, rnd, aceso=0, frente=None, g=1):   # g = tamanho dos detalhes (1 no meio, 2 de perto)
    top = base - h; th = int(w * rnd.uniform(.26, .36)); frente = rnd.random() < .45 if frente is None else frente
    with q.corpo(P): q.ret(x, top, w, h + 1, P.b)
    cx = x + rnd.randint(w // 5, 4 * w // 5 - 4 * g); q.ret(cx, top - th - 3 * g, 4 * g, th, P.d); q.ret(cx - 1, top - th - 3 * g, 4 * g + 2, g, P.b)
    with q.corpo(T, topo=T.l):
        if frente: q.poli([(x - 3 * g, top + 1), (x + w + 3 * g, top + 1), (x + w * .5, top - th)], T.b)
        else: q.poli([(x - 3 * g, top + 1), (x + w + 3 * g, top + 1), (x + w - 5 * g, top - th), (x + 5 * g, top - th)], T.b)
    if frente: q.ret(x + w // 2 - 2 * g, top - th * .45, 4 * g, 3 * g, P.e(.5))
    else:
        for k in range(top - th + 3, top, 3 * g): q.ret(x + 3 * g, k, w - 6 * g, 1, T.e(.2))
    jw, jh = 5 * g + 1, 6 * g; px = x + rnd.choice((w // 2 - 3 * g, 3 * g, w - 9 * g)); q.ret(px, base - 10 * g, 5 * g, 10 * g, P.e(.6)); q.ret(px + 4 * g - 1, base - 5 * g, 1, 1, P.l); q.ret(px - g, base - g, 7 * g, g, P.m(.4))
    for jx in range(x + 3 * g, x + w - jw - 2 * g + 1, jw + 4 * g):
        if abs(jx - px) < jw + g: continue
        lit = rnd.random() < aceso; c = JAN1 if lit else P.e(.55); jy = base - h + 4 * g + (0 if h < 16 * g else 2 * g); q.ret(jx - 1, jy - 1, jw + 2, jh + 2, P.m(.45)); q.ret(jx, jy, jw, jh, c); q.ret(jx + jw // 2, jy, 1, jh, P.m(.45)); q.ret(jx, jy + jh // 2, jw, 1, P.m(.45))
    return th
def cerca_madeira(q, x0, x1, base, P, alt=18, passo=5):
    c = P.m(.55); q.ret(x0, base - alt + 5, x1 - x0, 2, P.m(.25)); q.ret(x0, base - 6, x1 - x0, 2, P.m(.25))
    for x in range(int(x0), int(x1) - 2, passo): q.ret(x, base - alt + 2, 3, alt - 2, c); q.ret(x + 1, base - alt, 1, 2, c); q.ret(x + 2, base - alt + 2, 1, alt - 2, P.l)
def sebe(q, x, base, w, h, P, rnd):
    with q.corpo(P, topo=P.m(.4)):
        q.ret(x, base - h + 3, w, h - 3, P.b)
        for k in range(x + 4, x + w - 3, 7): q.elip(k, base - h + 4, 5, 4, P.b)
    for _ in range(w // 3): q.ret(x + rnd.randint(2, w - 4), base - rnd.randint(2, h - 3), 2, 1, rnd.choice((P.m(.3), P.e(.3))))

# ================= 1. SUBÚRBIO (tarde): morros com torres de energia, rua de casas com telhado e árvores =================
def longe_suburbio(rnd):
    W, H = 640, 150; q = Q(W, H, 80); mo = lambda x, a, k, f: a * (math.sin(2 * pi * k * x / W + f) * .6 + math.sin(2 * pi * (k + 1) * x / W + f * 2.3) * .4)
    y1 = lambda x: H - 50 - mo(x, 15, 2, 1.0); y2 = lambda x: H - 24 - mo(x, 10, 3, 2.0)
    q.poli([(-80, H)] + [(x, y1(x)) for x in range(-80, W + 81, 4)] + [(W + 80, H)], PLF.b)
    tx = [50, 210, 370, 530]
    for i, x in enumerate(tx):
        torre_energia(q, x, y1(x) + 2, 46, PLF); x2 = tx[(i + 1) % 4] + (W if i == 3 else 0)
        for dy in (.74, .9): q.fio(x - 8, y1(x) + 2 - 46 * dy, x2 - 8, y1(x2) + 2 - 46 * dy, PLF.d, 7); q.fio(x + 8, y1(x) + 2 - 46 * dy, x2 + 8, y1(x2) + 2 - 46 * dy, PLF.d, 7)
    for x in range(8, W, 23):
        if rnd.random() < .6: arvore(q, x, y1(x) + 2, rnd.randint(6, 12), rnd.randint(4, 7), PLF, rnd)
    q.poli([(-80, H)] + [(x, y2(x)) for x in range(-80, W + 81, 4)] + [(W + 80, H)], PL.b)
    caixa_dagua(q, 300, y2(300) + 2, 58, 11, PL); T = PL.com(hexa('#ff9a62'), .25); x = 6
    while x < W - 10:
        u = rnd.random(); w = rnd.randint(11, 18)
        if u < .5: casa(q, x, int(y2(x + w / 2)) + 3, w, rnd.randint(6, 9), PL, T, rnd, g=1) if False else casinha(q, x, int(y2(x + w / 2)) + 3, w, rnd.randint(6, 9), PL, T, rnd)
        elif u < .85: arvore(q, x + 5, y2(x + 5) + 2, rnd.randint(8, 18), rnd.randint(5, 9), PL, rnd)
        x += w + rnd.randint(2, 14)
    return q.img()
def casinha(q, x, base, w, h, P, T, rnd):
    q.ret(x, base - h, w, h + 2, P.b); q.ret(x + w - 1, base - h, 1, h + 2, P.l); q.ret(x, base - h, 1, h + 2, P.d); q.poli([(x - 2, base - h), (x + w + 1, base - h), (x + w // 2, base - h - w * .38)], T.b); q.ret(x + 2, base - h + 2, 2, 3, P.d)
    if w > 13: q.ret(x + w - 5, base - h + 2, 2, 3, P.d)
def meio_suburbio(rnd):
    W, H = 960, 190; q = Q(W, H, 80); T = PM.com(hexa('#c8507f'), .3)
    for x in range(30, W, 74): arvore(q, x + rnd.randint(-16, 16), H, rnd.randint(52, 96), rnd.randint(14, 22), PMF, rnd)
    px = list(range(70, W, 178)); ph = 84
    for i, x in enumerate(px):
        q.ret(x, H - ph, 2, ph, PM.d); q.ret(x - 7, H - ph + 4, 16, 1, PM.d); q.ret(x - 5, H - ph + 10, 12, 1, PM.d); x2 = px[(i + 1) % len(px)] + (W if i == len(px) - 1 else 0)
        for dx, dy in ((-7, 4), (8, 4), (-5, 10)): q.fio(x + dx, H - ph + dy, x2 + dx, H - ph + dy, PM.d, 9)
    caixa_dagua(q, 742, H, 128, 17, PMF, True); x = 4; chs = []
    while x < W - 30:
        u = rnd.random()
        if u < .62:
            w = rnd.randint(42, 66); h = rnd.choice((24, 28, 30, 46)); th = casa(q, x, H, w, h, PM, T, rnd, .12)
            if rnd.random() < .5: q.ret(x + w, H - 16, 22, 16, PM.e(.15)); q.ret(x + w, H - 17, 24, 2, T.b); q.ret(x + w + 3, H - 12, 16, 12, PM.e(.5)); [q.ret(x + w + 3, k, 16, 1, PM.b) for k in range(H - 10, H, 3)]; w += 24
            chs.append((x + w // 2, H - h - th)); x += w + rnd.randint(8, 30)
        elif u < .85: arvore(q, x + 12, H, rnd.randint(34, 60), rnd.randint(12, 18), PM, rnd); x += rnd.randint(26, 40)
        else: sebe(q, x, H, rnd.randint(26, 44), 11, PM, rnd); x += 50
    for cx, cy in rnd.sample(chs, 2): fumaca(q, cx, cy, 8, rnd, .9)
    return q.img()
def perto_suburbio(rnd):
    W, H = 3000, 200; q = Q(W, H); T = PP.com(hexa('#c8507f'), .22); PV = PP.com(hexa('#2a5a5a'), .3); x = -20
    while x < W:
        u = rnd.random()
        if u < .3:
            w = rnd.randint(96, 128); h = rnd.randint(46, 58); casa(q, x, H, w, h, PP, T, rnd, .2, g=2)
            vx = x + rnd.choice((8, w - 44)); q.ret(vx - 2, H - 34, 40, 3, T.b); q.ret(vx - 2, H - 34, 40, 1, T.l)   # varanda
            for k in (0, 17, 34): q.ret(vx + k, H - 31, 2, 31, PP.m(.5))
            q.ret(vx, H - 12, 36, 1, PP.m(.4)); [q.ret(vx + k, H - 12, 1, 12, PP.m(.3)) for k in range(3, 34, 4)]; q.ret(vx + 16, H - 37, 2, 2, LAMP)
            x += w + rnd.randint(14, 50)
        elif u < .5: L = rnd.randint(60, 150); cerca_madeira(q, x, x + L, H, PP); x += L + rnd.randint(6, 30)
        elif u < .68: arvore(q, x + 30, H, rnd.randint(86, 128), rnd.randint(24, 32), PV, rnd, rnd.random() < .2); x += rnd.randint(50, 80)
        elif u < .78: L = rnd.randint(40, 90); sebe(q, x, H, L, rnd.randint(14, 20), PV, rnd); x += L + 14
        elif u < .84:   # balanço
            q.lin(x, H, x + 12, H - 54, ESC, 2); q.lin(x + 24, H, x + 12, H - 54, ESC, 2); q.lin(x + 58, H, x + 70, H - 54, ESC, 2); q.lin(x + 82, H, x + 70, H - 54, ESC, 2); q.ret(x + 10, H - 56, 62, 3, ESC); q.ret(x + 10, H - 56, 62, 1, PP.l)
            for k, d in ((28, 0), (52, 5)): q.lin(x + k, H - 53, x + k + d, H - 16, PP.m(.5)); q.lin(x + k + 8, H - 53, x + k + 8 + d, H - 16, PP.m(.5)); q.ret(x + k + d - 1, H - 16, 11, 2, PP.l)
            x += 100
        elif u < .9: L = carro(q, x, H, rnd, rnd.choice(('sedan', 'pickup')), aberto=rnd.random() < .5); x += L + rnd.randint(20, 50)
        elif u < .95: q.ret(x + 4, H - 22, 2, 22, ESC); q.ret(x, H - 28, 12, 7, PP.m(.5)); q.ret(x, H - 28, 12, 1, PP.l); q.ret(x + 11, H - 32, 1, 5, VINHO); q.ret(x + 20, H - 16, 10, 16, VERDE); q.ret(x + 19, H - 18, 12, 2, VERDE2); x += 46
        else: x += rnd.randint(30, 70)
    postes_da_rua(q, H, PP, 'rua', True)
    return q.img()

# ================= 2. CENTRO COMERCIAL (ocaso): arranha-céus, outdoors no alto e lojas com toldo e vitrine =================
def arranha(q, x, w, h, base, P, rnd, luzes=6, cor=hexa('#ffb070')):
    top = base - h
    with q.corpo(P):
        q.ret(x, top, w, h + 2, P.b); u = rnd.random()
        if u < .35: q.ret(x + 3, top - 8, w - 6, 8, P.b); q.ret(x + 6, top - 14, max(2, w - 12), 6, P.b)
        elif u < .55: q.poli([(x, top), (x + w, top), (x + w, top - w * .5)], P.b)
        elif u < .7: q.poli([(x, top), (x + w, top), (x + w // 2, top - 12)], P.b)
    if rnd.random() < .6: q.ret(x + w // 2, top - rnd.randint(16, 30), 1, 30, P.b)
    for _ in range(rnd.randint(luzes // 2, luzes)): q.ret(x + rnd.randint(2, max(3, w - 3)), top + rnd.randint(4, max(5, h - 6)), 1, 2, cor)
def longe_centro(rnd):
    W, H = 640, 150; q = Q(W, H, 60); x = 0
    while x < W: w = rnd.randint(18, 32); arranha(q, x, w, rnd.randint(96, 140), H, PLF, rnd, 4); x += w + rnd.randint(0, 12)
    x = 6
    while x < W: w = rnd.randint(20, 40); arranha(q, x, w, rnd.randint(48, 100), H, PL, rnd, 9); x += w + rnd.randint(-4, 6)
    return q.img()
def outdoor(q, x, y, w, h, cor, tipo, P, pes=True):   # painel grande de propaganda
    f = hexa('#120b24')
    if pes: q.ret(x + 5, y + h, 2, 12, P.d); q.ret(x + w - 7, y + h, 2, 12, P.d); q.lin(x + 6, y + h, x + w - 6, y + h + 11, P.d)
    q.ret(x - 1, y - 1, w + 2, h + 2, f); q.ret(x, y, w, 1, cor); q.ret(x, y + h - 1, w, 1, cor); q.ret(x, y, 1, h, cor); q.ret(x + w - 1, y, 1, h, cor); q.ret(x + 3, y + 3, w - 6, h - 6, mist(f, cor, .16))
    placa(q, x + w // 2 - 10, y + h // 2 - 7, 20, 14, cor, tipo, 0)
    for k in range(x + 4, x + w - 3, 6): q.ret(k, y - 3, 1, 2, P.d)
def meio_centro(rnd):
    W, H = 960, 190; q = Q(W, H, 80); x = 0; NE = (NEON1, NEON2, NEON3)
    while x < W - 20:
        w = rnd.randint(34, 70); h = rnd.randint(70, 178); u = rnd.random(); P = PM if rnd.random() < .7 else PMF
        predio(q, x, w, h, H, P, rnd, .2, quebra=False, frio=.5, dx=6 if u < .4 else 7, dy=9 if u < .4 else 11); top = H - h
        if u < .3: outdoor(q, x + 3, top - 30, min(w - 6, 44), 18, rnd.choice(NE), rnd.choice(SINAIS), P)
        elif u < .5: q.ret(x + 4, top - 8, w - 8, 8, P.b); q.ret(x + w - 5, top - 8, 1, 8, P.l); antena(q, x + w // 2, top - 8, rnd.randint(14, 26), P, True)
        elif u < .65: caixa = x + rnd.randint(4, w - 14); q.ret(caixa, top - 9, 9, 8, P.d); q.ret(caixa - 1, top - 10, 11, 1, P.b); q.ret(caixa + 1, top - 2, 1, 3, P.d); q.ret(caixa + 7, top - 2, 1, 3, P.d)
        if rnd.random() < .35 and h > 90:   # letreiro em pé na lateral
            c = rnd.choice(NE); sx = x + w - 2; sy = top + rnd.randint(14, 30); q.ret(sx, sy - 1, 8, 38, hexa('#120b24'))
            for k in range(4): q.ret(sx + 1, sy + k * 9, 6, 7, c); q.ret(sx + 2, sy + k * 9 + 1, 4, 5, hexa('#120b24')); q.ret(sx + 3, sy + k * 9 + 2, 2, 3, c)
        x += w + rnd.randint(2, 26)
    for cx, cy in ((250, 60), (640, 80)): fumaca(q, cx, cy, 7, rnd, .9)
    return q.img()
def loja(q, x, base, w, h, rnd, cor):
    P = PP; top = base - h; f = hexa('#120b24'); vd = mist(f, JAN2, .14)
    with q.corpo(P, topo=P.l): q.ret(x, top, w, h + 1, P.b)
    q.ret(x, top + 2, w, 2, P.e(.3)); vw = w - 26; q.ret(x + 4, base - 28, vw, 22, f); q.ret(x + 5, base - 27, vw - 2, 20, vd)   # vitrine
    for k in range(x + 12, x + vw - 6, 17): q.elip(k, base - 21, 2, 2, P.b); q.ret(k - 2, base - 19, 5, 9, P.b); q.ret(k - 1, base - 10, 3, 3, P.e(.3))   # manequins
    q.lin(x + 8, base - 9, x + 20, base - 26, mist(vd, PALHA, .25)); q.lin(x + 12, base - 9, x + 24, base - 26, mist(vd, PALHA, .25))
    q.ret(x + w - 18, base - 27, 12, 27, f); q.ret(x + w - 17, base - 26, 10, 14, vd); q.ret(x + w - 9, base - 12, 1, 3, P.l); q.ret(x + 3, base - 5, w - 22, 5, P.e(.3))
    c2 = mist(cor, NOITE, .5)   # toldo listrado
    for k in range(0, w - 2, 6): q.poli([(x + 2 + k, base - 38), (x + 2 + k + 6, base - 38), (x + k + 5, base - 30), (x + k - 1, base - 30)], c2 if (k // 6) % 2 else P.m(.7)); q.ret(x + k, base - 30, 5, 2, c2 if (k // 6) % 2 else P.m(.7))
    q.ret(x + 1, base - 39, w - 2, 1, P.l)
    placa(q, x + rnd.randint(4, max(5, w - 30)), top + 5, rnd.choice((20, 22, 34)), 16, cor, rnd.choice(SINAIS), 0)
def perto_centro(rnd):
    W, H = 3000, 200; q = Q(W, H); NE = (NEON1, NEON2, NEON3); x = -10
    while x < W:   # prédios de trás
        w = rnd.randint(40, 70); h = rnd.randint(84, 170)
        if rnd.random() < .5:
            predio(q, x, w, h, H, PP, rnd, .12, quebra=rnd.random() < .5)
            if rnd.random() < .4:
                for k in range(H - h + 8, H - 40, 11): q.lin(x + w - 2, k, x + w + 5, k + 5, ESC); q.lin(x + w + 5, k + 5, x + w - 2, k + 11, ESC); q.ret(x + w - 2, k, 8, 1, ESC)
        x += w + rnd.randint(10, 80)
    x = 30
    while x < W - 60:
        u = rnd.random()
        if u < .5: w = rnd.randint(70, 108); loja(q, x, H, w, rnd.randint(58, 72), rnd, rnd.choice(NE)); x += w + rnd.randint(0, 40)
        elif u < .62:   # ponto de ônibus
            q.ret(x, H - 34, 48, 3, ESC); q.ret(x, H - 34, 48, 1, PP.l); q.ret(x + 2, H - 31, 2, 31, ESC); q.ret(x + 44, H - 31, 2, 31, ESC)
            with q.dentro(x + 4, H - 30, x + 44, H - 12):
                for k in range(x - 20, x + 50, 5): q.lin(k, H - 12, k + 18, H - 30, hexa('#2a1a48'))
            q.ret(x + 8, H - 10, 30, 2, PP.l); q.ret(x + 10, H - 8, 2, 8, ESC); q.ret(x + 34, H - 8, 2, 8, ESC); c = rnd.choice(NE); q.ret(x + 50, H - 36, 12, 22, hexa('#120b24')); q.ret(x + 51, H - 35, 10, 20, mist(hexa('#120b24'), c, .2)); q.ret(x + 51, H - 35, 10, 1, c); q.ret(x + 51, H - 16, 10, 1, c); q.ret(x + 55, H - 14, 2, 14, ESC)
            x += 84
        elif u < .74:   # outdoor em poste
            c = rnd.choice(NE); hh = rnd.randint(54, 84); q.ret(x + 30, H - hh, 3, hh, ESC); q.ret(x + 32, H - hh, 1, hh, PP.l); outdoor(q, x, H - hh - 30, 62, 30, c, rnd.choice(SINAIS), PP, False); x += rnd.randint(80, 130)
        elif u < .84:   # semáforo
            q.ret(x + 3, H - 62, 2, 62, ESC); q.ret(x, H - 80, 8, 20, hexa('#120b24')); a = rnd.randint(0, 2)
            for k, c in enumerate((LED, JAN1, NEON2)): q.ret(x + 2, H - 78 + k * 6, 4, 4, c if k == a else mist(hexa('#120b24'), c, .25))
            q.ret(x + 16, H - 9, 5, 9, VINHO); q.ret(x + 15, H - 11, 7, 2, VINHO); q.ret(x + 17, H - 13, 3, 2, VINHO); x += rnd.randint(36, 60)
        elif u < .92: cacamba(q, x, H); q.ret(x + 44, H - 24, 2, 24, ESC); q.ret(x + 42, H - 30, 6, 7, PP.m(.5)); x += 64
        else: x += rnd.randint(30, 60)
    postes_da_rua(q, H, PP, 'rua', True)
    return q.img()

# ================= 3. ZONA INDUSTRIAL (noite): chaminés com fumaça, galpões de telhado em serra, canos e tambores =================
def chamine(q, x, base, h, w0, w1, P, luz=True, faixas=2):
    with q.corpo(P): q.poli([(x - w0 / 2., base), (x - w1 / 2., base - h), (x + w1 / 2., base - h), (x + w0 / 2., base)], P.b)
    for k in range(faixas): q.ret(x - w1 / 2. - 1, base - h + 3 + k * 5, w1 + 2, 2, P.d)
    if luz: q.ret(x - 1, base - h - 2, 2, 2, LED)
def galpao_serra(q, x, base, w, h, n, P, rnd, aceso=.3, vidro=JAN2):
    t = w / float(n); top = base - h
    with q.corpo(P):
        q.ret(x, top, w, h + 2, P.b)
        for k in range(n): q.poli([(x + k * t, top), (x + k * t, top - t * .55), (x + (k + 1) * t, top)], P.b)
    for k in range(n):
        lit = rnd.random() < aceso
        for j in range(2, int(t * .55) - 1, 3): q.ret(x + k * t + 1, top - j - 1, 2, 2, vidro if lit else P.e(.5))
def silo(q, x, base, w, h, P, cone_=True):
    with q.corpo(P):
        q.ret(x, base - h, w, h + 1, P.b); q.elip(x + w / 2. - .5, base - h, w / 2., w * .22, P.b)
        if cone_: q.poli([(x, base - h), (x + w, base - h), (x + w / 2., base - h - w * .5)], P.b)
    for k in range(x + 3, x + w - 1, 4): q.ret(k, base - h + 2, 1, h - 3, P.e(.18))
    q.ret(x, base - h + h // 3, w, 1, P.d); q.ret(x, base - h + 2 * h // 3, w, 1, P.d)
def esteira(q, x0, y0, x1, y1, P, e=5):
    q.lin(x0, y0, x1, y1, P.d, 2); q.lin(x0, y0 - e, x1, y1 - e, P.b, 2); n = max(2, int(abs(x1 - x0) / 7))
    for i in range(n): a = i / float(n); b = (i + 1) / float(n); q.lin(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b - e, P.d)
def longe_industria(rnd):
    W, H = 640, 150; q = Q(W, H, 60); ch = []
    for x in range(20, W, 92):
        xx = x + rnd.randint(-14, 14); h = rnd.randint(84, 132); chamine(q, xx, H, h, 12, 7, PLF, True); ch.append((xx, H - h))
        if rnd.random() < .5: chamine(q, xx + 16, H, h - rnd.randint(14, 30), 10, 6, PLF, False); ch.append((xx + 16, H - h + 20))
    x = 0
    while x < W:
        u = rnd.random()
        if u < .4: w = rnd.randint(50, 80); galpao_serra(q, x, H, w, rnd.randint(30, 44), w // 12, PL, rnd, .3, hexa('#ffb070')); x += w + rnd.randint(2, 20)
        elif u < .6: w = rnd.randint(26, 36); silo(q, x, H, w, rnd.randint(40, 62), PL, False); q.ret(x + w - 3, H - 60, 1, 60, PL.d); x += w + rnd.randint(4, 16)
        elif u < .8:
            for k in range(rnd.randint(2, 3)): silo(q, x + k * 13, H, 12, rnd.randint(50, 70), PL)
            x += 50
        else: arranha(q, x, 26, rnd.randint(34, 56), H, PL, rnd, 4); x += 34
    for cx, cy in ch: fumaca(q, cx, cy, 6, rnd, .8, .25, hexa('#8a3a80'))
    return q.img()
def meio_industria(rnd):
    W, H = 960, 190; q = Q(W, H, 90); ch = []
    for x, h in ((96, 170), (428, 150), (690, 182), (870, 136)):   # chaminés altas de tijolo, com escada e anéis
        chamine(q, x, H, h, 20, 12, PMF, True, 3); q.ret(x + 2, H - h + 6, 1, h - 6, PMF.d); ch.append((x, H - h))
        for k in range(H - h + 30, H - 10, 26): q.ret(x - 9, k, 19, 1, PMF.d)
    x = 0
    while x < W - 30:
        u = rnd.random()
        if u < .38:
            w = rnd.randint(110, 170); h = rnd.randint(48, 66); galpao_serra(q, x, H, w, h, w // 22, PM, rnd, .45)
            for k in range(x + 6, x + w - 10, 14): q.ret(k, H - h + 8, 8, 5, JAN1 if rnd.random() < .3 else PM.e(.5))
            q.ret(x + w // 2 - 13, H - 30, 26, 30, PM.e(.4)); [q.ret(x + w // 2 - 13, k, 26, 1, PM.b) for k in range(H - 28, H, 4)]
            if rnd.random() < .5: q.ret(x + w // 2 - 11, H - 7, 22, 7, BRASA); q.ret(x + w // 2 - 7, H - 3, 14, 3, FOGO[1])
            x += w + rnd.randint(6, 30)
        elif u < .58:
            n = rnd.randint(2, 4); hh = rnd.randint(70, 104)
            for k in range(n): silo(q, x + k * 22, H, 20, hh, PM)
            esteira(q, x + n * 22 + 46, H - 20, x + n * 11, H - hh - 14, PM); q.ret(x, H - hh - 16, n * 22, 3, PM.d); x += n * 22 + 54
        elif u < .74:   # tanque redondo com escada em caracol
            w = rnd.randint(54, 76); h = rnd.randint(40, 56)
            with q.corpo(PM): q.ret(x, H - h, w, h + 1, PM.b); q.elip(x + w / 2., H - h, w / 2., 7, PM.b)
            for k in range(0, w, 6): q.ret(x + k, H - h + int(h * k / float(w)) - 2, 6, 1, PM.l); q.ret(x + k + 5, H - h + int(h * k / float(w)) - 7, 1, 6, PM.d)
            q.ret(x, H - h + 12, w, 1, PM.d); q.ret(x + w // 2, H - h - 12, 1, 6, PM.d); q.ret(x + w // 2, H - h - 13, 1, 1, LED); x += w + rnd.randint(8, 24)
        else:   # ponte rolante
            w = 80; q.ret(x + 4, H - 70, 3, 70, PM.d); q.ret(x + w - 6, H - 70, 3, 70, PM.d); q.ret(x, H - 74, w, 5, PM.b); q.ret(x, H - 74, w, 1, PM.l); q.ret(x + 30, H - 69, 10, 5, PM.d); q.ret(x + 34, H - 64, 1, 22, PM.d); q.ret(x + 30, H - 42, 9, 2, PM.d)
            for k in range(x + 8, x + w - 8, 10): q.lin(k, H - 70, k + 5, H - 74, PM.d)
            x += w + 14
    q.ret(-90, H - 44, W + 180, 3, PMF.d); q.ret(-90, H - 44, W + 180, 1, PMF.l)   # cano que cruza tudo
    for k in range(10, W, 70): q.ret(k, H - 41, 2, 41, PMF.d); q.ret(k - 2, H - 46, 6, 7, PMF.d)
    for cx, cy in ch: fumaca(q, cx, cy, 9, rnd, 1.1, .3)
    return q.img()
def cano(q, x0, x1, y, P, d=7, apoio=60, base=200, valvula=None):
    q.ret(x0, y, x1 - x0, d, P.b); q.ret(x0, y, x1 - x0, 1, P.l); q.ret(x0, y + d - 2, x1 - x0, 2, P.d)
    for k in range(int(x0) + 20, int(x1) - 4, 44): q.ret(k, y - 1, 3, d + 2, P.m(.5)); q.ret(k, y - 1, 3, 1, P.l)
    for k in range(int(x0) + 8, int(x1) - 4, apoio): q.ret(k, y + d, 3, base - y - d, ESC); q.ret(k - 3, y + d, 9, 2, ESC)
    if valvula: q.ret(valvula, y - 8, 2, 8, ESC); q.aro(valvula + 1, y - 10, 5, 5, VINHO); q.ret(valvula - 4, y - 10, 10, 1, VINHO); q.ret(valvula + 1, y - 15, 1, 10, VINHO)
def perto_industria(rnd):
    W, H = 3000, 200; q = Q(W, H); x = -10
    for fx in (330, 1560, 2700):   # chaminé grossa de perto (some lá em cima)
        with q.corpo(PP): q.poli([(fx, H), (fx + 5, 0), (fx + 25, 0), (fx + 30, H)], PP.b)
        for k in range(8, H, 30): q.ret(fx + 1, k, 28, 2, PP.d)
        q.ret(fx + 19, 0, 1, H, PP.d); [q.ret(fx + 17, k, 5, 1, PP.d) for k in range(4, H, 5)]
    while x < W:
        u = rnd.random()
        if u < .26:   # galpão com portão de enrolar e lâmpada
            w = rnd.randint(116, 168); h = rnd.randint(64, 86); galpao_serra(q, x, H, w, h, w // 28, PP, rnd, .5, JAN2); pw = rnd.randint(36, 48); px = x + rnd.randint(8, w - pw - 8)
            q.ret(px - 2, H - 50, pw + 4, 50, ESC); q.ret(px, H - 48, pw, 48, PP.e(.25)); [q.ret(px, k, pw, 1, PP.m(.3)) for k in range(H - 46, H, 4)]; q.ret(px + pw // 2 - 3, H - 56, 6, 2, ESC); q.ret(px + pw // 2 - 2, H - 54, 4, 2, LAMP)
            if rnd.random() < .5: q.ret(px, H - 12, pw, 12, hexa('#120b24')); q.ret(px + 2, H - 9, pw - 4, 9, mist(BRASA, NOITE, .45)); q.ret(px + 5, H - 5, pw - 10, 5, BRASA); q.ret(px + 9, H - 2, pw - 18, 2, FOGO[1])   # portão entreaberto: o forno aceso lá dentro
            for k in range(x + 6, x + w - 12, 16):
                if abs(k - px) > pw: q.ret(k, H - h + 8, 10, 7, JAN1 if rnd.random() < .34 else PP.e(.5)); q.ret(k + 5, H - h + 8, 1, 7, PP.b)
            with q.dentro(x, H - 8, x + w, H):
                for k in range(x - 8, x + w + 8, 8): q.poli([(k, H), (k + 4, H), (k + 10, H - 8), (k + 6, H - 8)], AMA2)
            x += w + rnd.randint(10, 60)
        elif u < .44:   # cerca de chapa com arame
            L = rnd.randint(70, 150); hh = rnd.randint(38, 48); q.ret(x, H - hh, L, hh, PP.b)
            for k in range(x, x + L, 4): q.ret(k, H - hh, 2, hh, PP.e(.25))
            q.ret(x, H - hh, L, 1, PP.l); [q.ret(k, H - hh - 3, 2, hh + 3, ESC) for k in range(x, x + L + 1, 35)]
            q.d.line([(k, H - hh - 4 + round(1.2 * math.sin(k / 5.0))) for k in range(x - 4, x + L + 4)], fill=ESC + (255,))
            if rnd.random() < .6: px = x + rnd.randint(6, L - 20); q.poli([(px + 7, H - hh + 8), (px, H - hh + 20), (px + 14, H - hh + 20)], AMA); q.ret(px + 6, H - hh + 12, 2, 4, ESC); q.ret(px + 6, H - hh + 17, 2, 2, ESC)
            x += L + rnd.randint(8, 40)
        elif u < .62: L = rnd.randint(150, 260); y = H - rnd.choice((44, 58, 66)); cano(q, x, x + L, y, PP.com(VERDE, .25), 8, 58, H, x + rnd.randint(30, L - 30)); q.ret(x + L - 8, y, 8, H - y, PP.com(VERDE, .25).b); q.ret(x + L - 1, y, 1, H - y, PP.l); x += L + rnd.randint(10, 40)
        elif u < .76:
            n = rnd.randint(2, 4)
            for k in range(n): barril(q, x + k * 14, H, *rnd.choice(((VINHO, VINHO2), (VERDE, VERDE2), (hexa('#5a4a80'), hexa('#2c1a4a')))))
            if n > 2: barril(q, x + 7, H - 20)
            elif rnd.random() < .7:   # tambor com fogo
                bx = x + n * 14 + 6; barril(q, bx, H, hexa('#5a4a80'), hexa('#2c1a4a'))
                for kk, c in ((1, FOGO[3]), (.7, FOGO[2]), (.42, FOGO[1])): q.poli([(bx, H - 20), (bx + 2 - 2 * kk, H - 20 - 9 * kk), (bx + 6, H - 20 - 16 * kk), (bx + 9 + kk, H - 20 - 8 * kk), (bx + 12, H - 20)], c)
            x += n * 14 + rnd.randint(22, 44)
        elif u < .86: caixote(q, x, H, 22, 18); caixote(q, x + 24, H, 18, 14); caixote(q, x + 8, H - 18, 18, 14); x += rnd.randint(50, 80)
        elif u < .93:   # carretel de cabo
            q.elip(x + 14, H - 14, 14, 14, hexa('#5a4466')); q.elip(x + 14, H - 14, 10, 10, PP.e(.3)); q.elip(x + 14, H - 14, 3, 3, hexa('#5a4466')); q.aro(x + 14, H - 14, 14, 14, hexa('#2c1a4a')); x += 44
        else: x += rnd.randint(30, 70)
    postes_da_rua(q, H, PP, 'rua', True)
    return q.img()

# ================= 4. PORTO (chuva): mar com navios e farol, guindastes de pórtico e pilhas de contêineres =================
CORES_CONT = (VERDE, VINHO, hexa('#5a3478'), AMA2, hexa('#3a4a80'), hexa('#5a4a80'))
def navio(q, x, wl, L, P, rnd, g=1, janelas_=False):
    hh = 8 * g
    with q.corpo(P): q.poli([(x, wl - hh), (x + L + 6 * g, wl - hh - 2 * g), (x + L - 2 * g, wl), (x + 5 * g, wl)], P.b)
    q.ret(x + 5 * g, wl - 2 * g, L - 8 * g, g, P.e(.4)); cx = x + 4 * g; cw = 15 * g
    with q.corpo(P): q.ret(cx, wl - hh - 14 * g, cw, 14 * g, P.b); q.ret(cx - 2 * g, wl - hh - 17 * g, cw + 4 * g, 3 * g, P.b); q.ret(cx + 4 * g, wl - hh - 24 * g, 5 * g, 8 * g, P.b)
    q.ret(cx + 4 * g, wl - hh - 22 * g, 5 * g, 2 * g, P.d); q.ret(cx + cw // 2, wl - hh - 32 * g, 1, 9 * g, P.d)
    if janelas_:
        for jy in range(wl - hh - 12 * g, wl - hh - 2 * g, 5):
            for jx in range(cx + 3, cx + cw - 3, 5): q.ret(jx, jy, 3, 2, JAN1 if rnd.random() < .45 else P.e(.5))
    else:
        for _ in range(3): q.ret(cx + rnd.randint(2, cw - 3), wl - hh - rnd.randint(4, 12 * g), 1, 1, hexa('#ffb070'))
    k = cx + cw + 4 * g
    while k < x + L - 12 * g:   # contêineres no convés
        n = rnd.randint(1, 4); w = 9 * g
        for j in range(n): c = rnd.choice(CORES_CONT); q.ret(k, wl - hh - (j + 1) * 4 * g, w - 1, 4 * g - 1, mist(P.b, c, .35) if g > 1 else rnd.choice((P.m(.25), P.e(.2), P.b)))
        k += w
    q.ret(x + L - 6 * g, wl - hh - 12 * g, 1, 12 * g, P.d)
def portico(q, x, base, g, P, rnd, lanca_alta=False, carga=True, luz=True):   # guindaste de cais: pernas, viga, lança sobre a água, cabine e carga pendurada
    w, h = 22 * g, 58 * g; e = max(1, int(g)); top = base - h
    for k in (x, x + w): q.ret(k, top, e + 1, h, P.d); q.ret(k + e, top, 1, h, P.l)
    q.lin(x, base - h * .15, x + w, base - h * .5, P.d, e); q.lin(x + w, base - h * .15, x, base - h * .5, P.d, e); q.ret(x, base - h * .5, w, e, P.d); q.ret(x - 2 * g, base - 3 * g, w + 5 * g, 3 * g, P.d)
    L1, L0 = 38 * g, 16 * g; q.ret(x - L0, top, w + L0, 3 * e, P.b); q.ret(x - L0, top, w + L0, 1, P.l)
    ax, ay = x + w * .5, top - 16 * g; q.lin(x, top, ax, ay, P.d, e); q.lin(x + w, top, ax, ay, P.d, e); q.lin(ax, ay, x - L0, top, P.d)
    if lanca_alta: q.lin(x + w, top, x + w + L1 * .55, top - L1 * .8, P.b, 2 * e); q.lin(ax, ay, x + w + L1 * .55, top - L1 * .8, P.d)
    else:
        q.ret(x + w, top, L1, 3 * e, P.b); q.ret(x + w, top, L1, 1, P.l); q.lin(ax, ay, x + w + L1, top, P.d); q.lin(ax, ay, x + w + L1 * .5, top, P.d)
        for k in range(int(x + w), int(x + w + L1 - 4), max(4, 5 * e)): q.lin(k, top + 3 * e, k + 3 * e, top, P.d)
        tx = x + w + L1 * rnd.uniform(.3, .8); q.ret(tx - 3 * g, top + 3 * e, 6 * g, 3 * g, P.d)
        if carga: ly = top + rnd.randint(int(14 * g), int(30 * g)); q.ret(tx - 2 * g, top + 3 * e, 1, ly - top, P.d); q.ret(tx + 2 * g, top + 3 * e, 1, ly - top, P.d); c = rnd.choice(CORES_CONT); q.ret(tx - 6 * g, ly, 12 * g, 5 * g, mist(P.b, c, .4) if g > 1.5 else P.e(.2)); q.ret(tx - 6 * g, ly, 12 * g, 1, P.l)
    q.ret(x + w - 2 * g, top + 3 * e, 6 * g, 5 * g, P.b); q.ret(x + w - g, top + 3 * e + g, 3 * g, 2 * g, JAN2 if luz else P.e(.5))
    if luz: q.ret(ax, ay - 2, 1, 2, LED); q.ret(x + w * .5, top + 3 * e, 2, 2, LAMP); q.ret(x - L0 + 2, top + 3 * e, 2, 2, LAMP)
    if luz and not lanca_alta: q.ret(x + w + L1 - 3, top + 3 * e, 2, 2, LAMP)
def longe_porto(rnd):
    W, H = 640, 150; q = Q(W, H, 90); wl = H - 26; MAR = Pal(mist(PL.b, hexa('#6a4ab0'), .5), PL.l)
    q.poli([(-90, wl)] + [(x, wl - 10 - 7 * math.sin(2 * pi * 2 * x / W + 1) - 4 * math.sin(2 * pi * 5 * x / W)) for x in range(-90, W + 91, 6)] + [(W + 90, wl)], PLF.b)   # costa do outro lado
    for x in (36, 78, 120, 380, 424): portico(q, x, wl - 6, .75, PLF, rnd, rnd.random() < .4, False, False)
    q.ret(-90, wl, W + 180, H - wl, MAR.b); q.ret(-90, wl, W + 180, 1, PL.l)
    for _ in range(90): y = rnd.randint(wl + 3, H - 2); x = rnd.randint(0, W); q.ret(x, y, rnd.randint(4, 14), 1, MAR.m(.35) if rnd.random() < .6 else MAR.e(.2))
    navio(q, 190, wl + 3, 130, PL, rnd); navio(q, 470, wl + 2, 96, PL, rnd); navio(q, 30, wl + 1, 60, PLF, rnd)
    q.poli([(520, wl + 6), (530, wl - 2), (620, wl - 3), (640, wl + 6)], PL.d)   # quebra-mar com o farol
    with q.corpo(PL): q.poli([(585, wl - 2), (589, wl - 54), (597, wl - 54), (601, wl - 2)], PL.b)
    q.ret(587, wl - 34, 12, 4, PL.d); q.ret(586, wl - 58, 14, 4, PL.d); q.ret(589, wl - 64, 8, 6, LAMP); q.poli([(588, wl - 64), (598, wl - 64), (593, wl - 70)], PL.d)
    q.veu(lambda d, m: d.polygon([(590 + m, wl - 61), (430 + m, wl - 86), (430 + m, wl - 56)], fill=255), hexa('#ffe9a0'), .16)
    return q.img()
def pilha(q, x, base, w, h, n, rnd, P=None, porta=.3):
    for j in range(n):
        c = rnd.choice(CORES_CONT); c = mist(P.b, c, .45) if P else c; conteiner(q, x + (rnd.randint(-2, 2) if j else 0), base - (j + 1) * h, w, h - 1, c, rnd, rnd.random() < porta)
def meio_porto(rnd):
    W, H = 960, 190; q = Q(W, H, 120); wl = H - 8
    for x in (30, 500, 800): q.ret(x, H - 112, 2, 112, PMF.d); q.ret(x - 6, H - 116, 14, 4, PMF.d); [q.ret(x - 5 + k * 4, H - 112, 3, 2, LAMP) for k in range(3)]   # torres de luz
    navio(q, 150, wl, 300, PMF, rnd, 3, True)
    for x in (60, 330, 620, 860): portico(q, x, H, 2.3, PM, rnd, x == 620)
    x = 0
    while x < W - 20:
        u = rnd.random()
        if u < .6:
            for k in range(rnd.randint(1, 3)): pilha(q, x, H, 32, 12, rnd.randint(1, 4), rnd, PM, 0); x += 33
            x += rnd.randint(4, 40)
        elif u < .8:   # armazém de teto curvo
            w = rnd.randint(84, 120)
            with q.corpo(PM): q.ret(x, H - 26, w, 27, PM.b); q.fatia(x + w / 2., H - 26, w / 2., 20, 180, 360, PM.b)
            q.ret(x + w // 2 - 12, H - 22, 24, 22, PM.e(.45)); [q.ret(x + w // 2 - 12, k, 24, 1, PM.b) for k in range(H - 20, H, 4)]; q.ret(x + 8, H - 30, 6, 4, JAN1 if rnd.random() < .5 else PM.e(.5)); x += w + rnd.randint(6, 30)
        else: x += rnd.randint(30, 60)
    return q.img()
def perto_porto(rnd):
    W, H = 3000, 200; q = Q(W, H); x = -10
    for fx in (520, 1820, 2580):   # perna do guindaste: treliça que some lá em cima
        for k in (fx, fx + 26): q.ret(k, 0, 4, H - 12, PP.b); q.ret(k + 3, 0, 1, H - 12, PP.l); q.ret(k, 0, 1, H - 12, ESC)
        for k in range(-6, H - 30, 26): q.lin(fx + 3, k, fx + 26, k + 26, PP.b, 2); q.lin(fx + 26, k, fx + 3, k + 26, PP.e(.3), 2); q.ret(fx, k + 26, 30, 2, PP.b)
        with q.dentro(fx, H - 44, fx + 30, H - 12):
            for k in range(fx - 40, fx + 40, 10): q.poli([(k, H - 12), (k + 5, H - 12), (k + 37, H - 44), (k + 32, H - 44)], AMA2)
        q.ret(fx - 12, H - 12, 54, 8, ESC); q.ret(fx - 12, H - 12, 54, 1, PP.l); [q.elip(fx - 6 + k * 14, H - 3, 3, 3, hexa('#120b24')) for k in range(4)]; q.ret(fx + 13, H - 18, 4, 3, BRASA)
    while x < W:
        u = rnd.random()
        if u < .36:
            for k in range(rnd.randint(1, 3)): pilha(q, x, H, 66, 27, rnd.choice((1, 2, 2, 3)), rnd); x += 67
            x += rnd.randint(8, 50)
        elif u < .56: L = rnd.choice((92, 138, 184)); cerca_tela(q, x + 4, x + 4 + L, H); x += L + rnd.randint(14, 40)
        elif u < .68:   # cabeços de amarração com corda
            n = rnd.randint(2, 3)
            for k in range(n):
                bx = x + k * 44; q.ret(bx + 2, H - 10, 6, 10, hexa('#5a4a80')); q.ret(bx, H - 13, 10, 4, hexa('#5a4a80')); q.ret(bx, H - 13, 10, 1, PP.l); q.ret(bx + 7, H - 9, 1, 9, PP.l)
                if k: q.fio(bx - 38, H - 9, bx + 4, H - 9, hexa('#8a7a6a'), 3)
            x += n * 44 + rnd.randint(4, 30)
        elif u < .76:   # empilhadeira
            q.ret(x + 2, H - 34, 3, 30, ESC); q.ret(x + 5, H - 34, 1, 30, PP.l); q.ret(x - 8, H - 8, 12, 2, ESC); q.ret(x + 6, H - 20, 26, 14, AMA2); q.ret(x + 6, H - 20, 26, 1, AMA); q.ret(x + 10, H - 36, 2, 16, ESC); q.ret(x + 24, H - 36, 2, 16, ESC); q.ret(x + 9, H - 37, 19, 2, ESC); q.ret(x + 17, H - 40, 3, 3, BRASA)
            q.elip(x + 12, H - 5, 5, 5, hexa('#120b24')); q.elip(x + 27, H - 4, 4, 4, hexa('#120b24')); caixote(q, x - 10, H - 8, 14, 12); x += rnd.randint(50, 80)
        elif u < .84:   # guarita
            q.ret(x, H - 42, 34, 42, PP.b); q.ret(x + 33, H - 42, 1, 42, PP.l); q.ret(x - 3, H - 45, 40, 4, ESC); q.ret(x - 3, H - 45, 40, 1, PP.l); q.ret(x + 5, H - 34, 16, 12, JAN1 if rnd.random() < .6 else PP.e(.5)); q.ret(x + 12, H - 34, 1, 12, PP.b); q.ret(x + 24, H - 26, 7, 26, PP.e(.5)); x += rnd.randint(50, 80)
        elif u < .92:
            for k in range(rnd.randint(2, 3)): barril(q, x + k * 14, H, VERDE, VERDE2)
            q.elip(x + 56, H - 9, 9, 9, VINHO); q.ret(x + 48, H - 10, 17, 2, PALHA); q.ret(x + 55, H - 22, 2, 5, ESC); q.ret(x + 54, H - 24, 4, 2, NEON2); x += rnd.randint(80, 110)   # boia
        else: x += rnd.randint(30, 60)
    postes_da_rua(q, H, PP, 'refletor', False)
    return q.img()

# ================= 5. PARQUE DE DIVERSÕES (névoa): roda-gigante, montanha-russa, lonas listradas e luzinhas =================
def roda(q, cx, cy, r, base, P, n=12, g=1, luz=None, giro=.2):
    e = max(1, int(g))
    for s in (-1, 1): q.lin(cx, cy, cx + s * r * .5, base, P.d, 2 * e)
    q.ret(cx - r * .5, base - 2 * e, r, 2 * e, P.d); q.aro(cx, cy, r, r, P.b, 2 * e); q.aro(cx, cy, r * .82, r * .82, P.d, 1)
    for k in range(n):
        a = giro + 2 * pi * k / n; x1, y1 = cx + math.cos(a) * r, cy + math.sin(a) * r; q.lin(cx, cy, x1, y1, P.d, 1)
        q.ret(x1 - 2 * g, y1 + 1, 4 * g + 1, 4 * g, P.b); q.ret(x1 - 2 * g, y1 + 1, 4 * g + 1, 1, P.l)
        if luz and k % 2 == 0: q.ret(x1, y1, 1, 1, luz)
    q.elip(cx, cy, 3 * g, 3 * g, P.b)
def montanha(q, x0, x1, base, f, P, passo=14, e=2):
    pts = [(x, f(x)) for x in range(int(x0), int(x1) + 1, 3)]
    for x in range(int(x0), int(x1), passo):
        y = f(x); q.ret(x, y, 1, base - y, P.d)
        if base - y > 18: q.lin(x, y + 4, x + passo, min(base, f(x + passo) + 16), P.d); [q.ret(x, k, passo, 1, P.d) for k in range(int(y) + 18, int(base) - 6, 22)]
    q.d.line([(x + q.m, y) for x, y in pts], fill=P.b + (255,), width=e); q.d.line([(x + q.m, y - 1) for x, y in pts], fill=P.l + (255,), width=1)
def tenda(q, cx, base, w, h, P, c2, rnd, luzes=None):
    top = base - int(h * .42); n = max(4, int(w / 9))
    for k in range(n): q.ret(cx - w / 2. + k * w / float(n), top, w / float(n) + 1, base - top, c2 if k % 2 else P.b)
    q.ret(cx + w / 2. - 1, top, 1, base - top, P.l); q.ret(cx - 4, base - int(h * .3), 8, int(h * .3), P.e(.55)); ap = (cx, base - h)
    for k in range(n): q.poli([ap, (cx - w / 2. - 3 + k * (w + 6) / float(n), top), (cx - w / 2. - 3 + (k + 1) * (w + 6) / float(n), top)], P.m(.25) if k % 2 else c2)
    for k in range(n): q.fatia(cx - w / 2. - 3 + (k + .5) * (w + 6) / float(n), top, (w + 6) / float(n) / 2., 3, 0, 180, P.m(.25) if k % 2 else c2)
    q.ret(cx, base - h - 5, 1, 5, P.d); q.elip(cx, base - h - 6, 2, 2, P.l)
    if luzes:
        for k in range(n + 1): q.ret(cx - w / 2. - 3 + k * (w + 6) / float(n), top - 1, 1, 2, luzes[k % len(luzes)])
def luzinhas(q, x0, y0, x1, y1, cores, barriga=8, passo=8, fio_=ESC):
    q.fio(x0, y0, x1, y1, fio_, barriga); n = max(2, int(abs(x1 - x0) / passo))
    for i in range(1, n): t = i / float(n); q.ret(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + barriga * 4 * t * (1 - t) + 1, 1, 2, cores[i % len(cores)])
def longe_parque(rnd):
    W, H = 640, 150; q = Q(W, H, 100)
    for x in range(10, W, 38): arvore(q, x + rnd.randint(-10, 10), H, rnd.randint(18, 34), rnd.randint(7, 11), PLF, rnd)
    f = lambda x: H - 46 - 34 * math.sin(2 * pi * 2 * (x - 250) / W) - 16 * math.sin(2 * pi * 5 * (x - 250) / W + 1); montanha(q, 250, 640 + 90, H, f, PLF, 12, 2)
    roda(q, 150, H - 62, 54, H, PL, 14, 1, hexa('#ffb070'))
    q.ret(380, H - 124, 3, 124, PL.d); q.ret(385, H - 124, 3, 124, PL.d); [q.ret(380, k, 8, 1, PL.d) for k in range(H - 120, H, 7)]; q.ret(374, H - rnd.randint(50, 90), 20, 6, PL.b); q.ret(378, H - 130, 12, 6, PL.b); q.ret(383, H - 133, 2, 3, hexa('#ffb070'))   # torre de queda
    for cx, w, h in ((40, 46, 34), (250, 60, 44), (470, 50, 36), (560, 70, 50)): tenda(q, cx, H, w, h, PL, PL.m(.55), rnd)
    return q.img()
def cavalinho(q, x, y, c, vira=1):
    X = lambda v: x + v * vira; q.elip(x, y, 6, 3, c); q.poli([(X(3), y - 2), (X(7), y - 9), (X(10), y - 8), (X(7), y)], c); q.poli([(X(6), y - 9), (X(12), y - 7), (X(11), y - 5), (X(7), y - 6)], c); q.lin(X(-5), y, X(-8), y + 5, c); q.lin(X(-3), y + 2, X(-3), y + 8, c); q.lin(X(4), y + 2, X(6), y + 7, c); q.lin(X(-6), y - 2, X(-10), y + 1, c)
def meio_parque(rnd):
    W, H = 960, 190; q = Q(W, H, 110); L = (JAN1, NEON1, JAN2)
    for x in range(20, W, 66): arvore(q, x + rnd.randint(-14, 14), H, rnd.randint(30, 60), rnd.randint(12, 18), PMF, rnd, rnd.random() < .25)
    f = lambda x: H - 76 - 56 * math.sin(2 * pi * (x - 400) / 480.) * (1 if (x - 400) % 480 < 240 else .45) - 14 * math.sin(2 * pi * (x - 400) / 96.); montanha(q, 400, 880, H, f, PMF, 16, 3)
    q.aro(900, H - 70, 34, 34, PMF.b, 3); q.aro(900, H - 70, 31, 31, PMF.d, 1); q.ret(866, H - 38, 70, 3, PMF.b); [q.ret(k, H - 36, 1, 36, PMF.d) for k in range(868, 936, 11)]   # o laço
    roda(q, 210, H - 92, 82, H, PM, 16, 2, JAN1)
    for cx, w, h, c in ((60, 92, 74, PM.com(hexa('#c8507f'), .5).b), (640, 120, 92, PM.m(.6)), (800, 70, 56, PM.com(NEON3, .3).b)): tenda(q, cx, H, w, h, PM, c, rnd, L)
    cx = 430; q.ret(cx - 2, H - 62, 4, 62, PM.d)   # carrossel
    q.poli([(cx - 44, H - 44), (cx + 44, H - 44), (cx, H - 66)], PM.b); [q.poli([(cx, H - 66), (cx - 44 + k * 11, H - 44), (cx - 44 + (k + 1) * 11, H - 44)], PM.m(.6)) for k in range(0, 8, 2)]; q.ret(cx - 46, H - 44, 92, 4, PM.d); q.ret(cx - 44, H - 5, 88, 5, PM.d); q.elip(cx, H - 68, 2, 2, PM.l)
    for k in range(-36, 40, 18): q.ret(cx + k, H - 40, 1, 36, PM.l); cavalinho(q, cx + k, H - 16 - (k % 36) // 4, PM.m(.5))
    for k in range(-44, 45, 8): q.ret(cx + k, H - 46, 1, 2, L[(k // 8) % 3])
    cx = 540; q.ret(cx - 2, H - 104, 4, 104, PM.d); q.poli([(cx - 26, H - 100), (cx + 26, H - 100), (cx, H - 114)], PM.b); q.ret(cx - 26, H - 100, 52, 2, PM.l)   # chapéu mexicano
    for k in (-24, -14, 14, 24): q.lin(cx + k, H - 98, cx + k * 1.5, H - 60, PM.d); q.ret(cx + k * 1.5 - 1, H - 60, 3, 4, PM.l)
    for a, b in ((104, 300), (300, 388), (470, 580), (700, 764)): luzinhas(q, a, H - 60, b, H - 56, L, 7)
    return q.img()
def perto_parque(rnd):
    W, H = 3000, 200; q = Q(W, H); L = (LAMP, NEON1, NEON3); x = -10
    cx, cy, r = 2440, H - 190, 168   # roda-gigante de perto: só o pé e as cabines de baixo cabem
    for s in (-1, 1): q.lin(cx, cy, cx + s * 80, H, PP.b, 6); q.lin(cx + 2, cy, cx + s * 80 + 2, H, PP.l, 1)
    q.aro(cx, cy, r, r, PP.b, 4); q.aro(cx, cy, r - 14, r - 14, PP.d, 2)
    for k in range(16):
        a = .1 + 2 * pi * k / 16; x1, y1 = cx + math.cos(a) * r, cy + math.sin(a) * r; q.lin(cx, cy, x1, y1, PP.d, 2)
        if y1 > 0: q.ret(x1 - 9, y1 + 3, 19, 15, PP.b); q.ret(x1 - 9, y1 + 3, 19, 2, PP.l); q.ret(x1 - 6, y1 + 7, 13, 5, PP.e(.5)); q.ret(x1, y1 - 1, 1, 4, ESC); q.ret(x1 - 1, y1 - 2, 3, 3, L[k % 3])
    ax = 1500   # arco da entrada
    for k in (ax, ax + 118): q.ret(k, H - 96, 14, 96, PP.b); q.ret(k + 13, H - 96, 1, 96, PP.l); q.ret(k - 2, H - 10, 18, 10, PP.d); q.ret(k - 2, H - 98, 18, 3, PP.l); q.elip(k + 7, H - 104, 5, 5, PP.m(.4))
    q.arco(ax + 66, H - 96, 62, 46, 180, 360, PP.b, 12); q.arco(ax + 66, H - 96, 62, 46, 180, 360, PP.l, 1)
    for k in range(13): a = pi + pi * k / 12.; q.ret(ax + 66 + math.cos(a) * 56, H - 96 + math.sin(a) * 40, 2, 2, L[k % 3])
    while x < W:
        if 1470 < x < 1640 or 2330 < x < 2550: x += 40; continue
        u = rnd.random()
        if u < .3:   # barraca de jogo: balcão, lona listrada e prêmios
            w = rnd.randint(64, 92); c = rnd.choice((PP.com(hexa('#c8507f'), .55).b, PP.com(NEON3, .35).b, PP.com(AMA, .4).b)); q.ret(x + 2, H - 50, w - 4, 50, PP.e(.45)); q.ret(x, H - 52, 3, 52, PP.b); q.ret(x + w - 3, H - 52, 3, 52, PP.b)
            for k in range(0, w, 8): q.ret(x + k, H - 16, 8, 16, c if (k // 8) % 2 else PP.m(.6)); q.poli([(x + k, H - 62), (x + k + 8, H - 62), (x + k + 7, H - 50), (x + k - 1, H - 50)], PP.m(.6) if (k // 8) % 2 else c); q.fatia(x + k + 3.5, H - 50, 4, 3, 0, 180, PP.m(.6) if (k // 8) % 2 else c)
            q.ret(x, H - 18, w, 2, PP.l); q.ret(x, H - 63, w, 1, PP.l)
            for k in range(x + 10, x + w - 8, 12): q.elip(k, H - 30, 3, 3, rnd.choice((PP.m(.8), c, PP.b))); q.elip(k, H - 35, 2, 2, PP.m(.5))
            for k in range(x + 4, x + w - 2, 7): q.ret(k, H - 48, 1, 2, L[(k // 7) % 3])
            x += w + rnd.randint(10, 50)
        elif u < .42:   # bilheteria
            q.ret(x, H - 54, 30, 54, PP.b); q.ret(x + 29, H - 54, 1, 54, PP.l); q.poli([(x - 4, H - 54), (x + 34, H - 54), (x + 15, H - 76)], PP.com(hexa('#c8507f'), .5).b); q.elip(x + 15, H - 78, 2, 2, PP.l); q.ret(x + 6, H - 40, 18, 14, JAN1 if rnd.random() < .5 else PP.e(.5)); [q.ret(k, H - 40, 1, 14, PP.d) for k in range(x + 9, x + 24, 4)]; q.ret(x + 4, H - 25, 22, 2, PP.l)
            for k in range(x - 2, x + 34, 6): q.ret(k, H - 53, 1, 2, L[(k // 6) % 3])
            x += rnd.randint(50, 80)
        elif u < .54:   # carrinho de pipoca
            q.ret(x + 4, H - 28, 26, 18, VINHO); q.ret(x + 4, H - 28, 26, 1, mist(VINHO, PALHA, .4)); q.ret(x + 8, H - 42, 18, 14, mist(hexa('#120b24'), JAN1, .25)); q.ret(x + 8, H - 42, 18, 1, PP.l); q.ret(x + 11, H - 36, 12, 7, JAN1); q.aro(x + 10, H - 6, 6, 6, ESC, 2); q.aro(x + 26, H - 5, 5, 5, ESC, 2); q.ret(x + 16, H - 58, 2, 16, ESC)
            for k in range(5): q.poli([(x + 17, H - 66), (x - 3 + k * 8, H - 56), (x + 5 + k * 8, H - 56)], PP.m(.7) if k % 2 else VINHO)
            x += rnd.randint(50, 76)
        elif u < .64: cavalinho(q, x + 14, H - 26, PP.m(.5), rnd.choice((-1, 1))); q.ret(x + 13, H - 62, 2, 62, PP.l); q.ret(x + 8, H - 3, 12, 3, ESC); x += rnd.randint(36, 60)
        elif u < .76:   # bate-bate e xícara
            with q.corpo(None, l=mist(VERDE, PALHA, .3), d=VERDE2): q.ret(x + 2, H - 11, 28, 9, VERDE); q.elip(x + 8, H - 10, 7, 6, VERDE); q.ret(x + 20, H - 17, 8, 7, VERDE)
            q.ret(x, H - 4, 32, 3, hexa('#120b24')); q.ret(x + 26, H - 56, 1, 40, ESC); q.ret(x + 24, H - 58, 5, 2, PP.l)
            with q.corpo(None, l=PP.m(.9), d=PP.b): q.poli([(x + 44, H - 20), (x + 70, H - 20), (x + 66, H - 2), (x + 48, H - 2)], PP.m(.5))
            q.aro(x + 73, H - 12, 5, 5, PP.m(.5), 2); q.ret(x + 44, H - 21, 26, 2, PP.m(.9)); x += rnd.randint(90, 120)
        elif u < .9:   # cerquinha de corda com balões
            n = rnd.randint(3, 5)
            for k in range(n):
                q.ret(x + k * 22, H - 16, 3, 16, PP.m(.4)); q.elip(x + k * 22 + 1, H - 17, 2, 2, PP.l)
                if k: q.fio(x + k * 22 - 20, H - 13, x + k * 22, H - 13, VINHO, 3)
            for k in range(rnd.randint(0, 3)): bx, by = x + rnd.randint(-6, 10), H - rnd.randint(46, 70); q.lin(x + 1, H - 17, bx, by, PP.l); q.elip(bx, by - 5, 5, 6, rnd.choice((mist(NEON1, NOITE, .45), mist(NEON3, NOITE, .45), mist(AMA, NOITE, .3))))
            x += n * 22 + rnd.randint(4, 30)
        else: x += rnd.randint(30, 60)
    postes_da_rua(q, H, PP, 'antigo', False); ant = None
    for i, (lx, ly) in enumerate(POSTES):
        if ant: luzinhas(q, ant[0], ant[1] - 5, lx, ly - 5, L, 16, 9)
        ant = (lx, ly)
    return q.img()

# ================= 6. VIADUTO (tempestade): pistas elevadas, um vão caído, carros largados e placas de estrada =================
def viaduto(q, x0, x1, y, base, P, vao=90, e=8, g=1, buraco=None, luzes=None):   # tabuleiro com guarda-corpo e pilares de cabeça larga
    for x in range(int(x0) + vao // 2, int(x1), vao):
        if buraco and buraco[0] - 6 < x < buraco[1] + 6: continue
        with q.corpo(P): q.ret(x - 3 * g, y + e, 6 * g, base - y - e + 1, P.b); q.poli([(x - 9 * g, y + e), (x + 9 * g, y + e), (x + 3 * g, y + e + 7 * g), (x - 3 * g, y + e + 7 * g)], P.b)
    q.ret(x0, y, x1 - x0, e, P.b); q.ret(x0, y, x1 - x0, 1, P.l); q.ret(x0, y + e - max(1, e // 4), x1 - x0, max(1, e // 4), P.d); q.ret(x0, y - 3 * g, x1 - x0, 1, P.d)
    for x in range(int(x0), int(x1), 6 * g): q.ret(x, y - 3 * g, 1, 3 * g, P.d)
    if luzes:
        for x in range(int(x0) + 20, int(x1), vao):
            if not (buraco and buraco[0] - 8 < x < buraco[1] + 8): q.ret(x, y - 22 * g, 1, 22 * g, P.d); q.ret(x, y - 22 * g, 5 * g, 1, P.d); q.ret(x + 3 * g, y - 22 * g + 1, 2, 1, luzes)
    if buraco:
        a, b = buraco; q.some(a, y - 3 * g - 1, b - a, e + 3 * g + 2); q.some_poli([(a - 6, y - 4 * g), (a + 1, y - 4 * g), (a + 1, y + e + 1), (a - 3, y + e * .5)]); q.some_poli([(b + 5, y - 4 * g), (b - 1, y - 4 * g), (b - 1, y + e + 1), (b + 2, y + e * .4)])
        for k in range(4): q.lin(a - 1, y + 2 + k * 2, a + 4 + k * 2, y + 8 + k * 4, P.d); q.lin(b, y + 2 + k * 2, b - 4 - k * 2, y + 7 + k * 4, P.d)
        with q.corpo(P): q.poli([(a + 4, base), (a + 10, base - (b - a) * .55), (a + 10 + e, base - (b - a) * .55 + 4), (b - 6, base)], P.b)   # o pedaço que caiu
def placa_estrada(q, x, y, w, h, rnd, c=VERDE, fr=PALHA):
    q.ret(x, y, w, h, c); q.ret(x, y, w, 1, fr); q.ret(x, y + h - 1, w, 1, fr); q.ret(x, y, 1, h, fr); q.ret(x + w - 1, y, 1, h, fr); cy = y + h // 2
    if rnd.random() < .5: q.ret(x + 5, cy - 1, w - 16, 2, fr); q.poli([(x + w - 11, cy - 5), (x + w - 5, cy), (x + w - 11, cy + 4)], fr)
    else: q.ret(x + 5, y + 4, w - 12, 2, fr); q.ret(x + 5, y + 8, w - 18, 2, fr); q.poli([(x + w // 2 - 4, y + h - 8), (x + w // 2 + 4, y + h - 8), (x + w // 2, y + h - 3)], fr)
def longe_viaduto(rnd):
    W, H = 640, 150; q = Q(W, H, 70); x = 0
    while x < W: w = rnd.randint(20, 36); arranha(q, x, w, rnd.randint(30, 66), H, PLF, rnd, 4); x += w + rnd.randint(0, 14)
    viaduto(q, -70, W + 70, H - 96, H, PLF, 64, 5, 1)
    q.d.line([(x + q.m, H - 58 - 30 * math.sin(pi * (x - 150) / 340.)) for x in range(150, 491, 4)], fill=PL.b + (255,), width=5)   # alça que sobe e desce
    for x in range(170, 480, 40): y = H - 58 - 30 * math.sin(pi * (x - 150) / 340.); q.ret(x, y, 3, H - y, PL.d)
    viaduto(q, -70, W + 70, H - 52, H, PL, 80, 7, 1, (396, 440), hexa('#ffb070'))
    for _ in range(9): x = rnd.randint(0, W - 12); q.ret(x, H - 57, rnd.choice((6, 8, 12)), 3, PL.d)
    return q.img()
def meio_viaduto(rnd):
    W, H = 960, 190; q = Q(W, H, 120); x = 0
    while x < W: w = rnd.randint(34, 60); predio(q, x, w, rnd.randint(40, 80), H, PMF, rnd, .12); x += w + rnd.randint(10, 60)
    viaduto(q, -120, W + 120, H - 104, H, PM, 120, 11, 2, (590, 668), LAMP)
    x = -20
    while x < W:   # trânsito parado em cima da pista
        if 560 < x < 690: x += 60; continue
        t = rnd.choice(('sedan', 'sedan', 'van', 'onibus', 'caminhao', 'pickup')); L = carro(q, x, H - 104, rnd, t, mist(PM.b, rnd.choice(CORES_CONT), .3), rnd.choice((-1, 1)), LAMP if rnd.random() < .18 else BRASA if rnd.random() < .1 else None); x += L + rnd.randint(4, 50)
    for x in (250, 790):   # pórtico de placas
        q.ret(x, H - 150, 3, 46, PM.d); q.ret(x + 92, H - 150, 3, 46, PM.d); q.ret(x, H - 150, 95, 2, PM.d); q.ret(x, H - 142, 95, 1, PM.d); [q.lin(k, H - 142, k + 4, H - 150, PM.d) for k in range(x + 2, x + 92, 8)]
        placa_estrada(q, x + 8, H - 146, 36, 18, rnd, mist(PM.b, VERDE, .6), PM.m(1)); placa_estrada(q, x + 50, H - 146, 36, 18, rnd, mist(PM.b, VERDE, .6), PM.m(1))
    for x in range(40, W, 150): mureta(q, x, H, 26, False)
    return q.img()
def perto_viaduto(rnd):
    W, H = 3000, 200; q = Q(W, H); x = -10
    for fx in (240, 1100, 1890, 2740):   # pilar do viaduto de perto (some lá em cima) e a sombra do tabuleiro
        with q.corpo(PP): q.ret(fx, 26, 34, H - 26, PP.b); q.poli([(fx - 40, 0), (fx + 74, 0), (fx + 74, 14), (fx + 34, 34), (fx, 34), (fx - 40, 14)], PP.b)
        for k in range(50, H - 30, 34): q.ret(fx + 1, k, 32, 1, PP.e(.3))
        with q.dentro(fx, H - 26, fx + 34, H - 8):
            for k in range(fx - 30, fx + 40, 10): q.poli([(k, H - 8), (k + 5, H - 8), (k + 23, H - 26), (k + 18, H - 26)], AMA2)
        q.ret(fx + 22, 60, 2, H - 90, PP.e(.4)); q.ret(fx + 8, 90, 2, 40, PP.e(.3))
    for gx in (640, 2200):   # pórtico de placas grandes atravessando a rua
        q.ret(gx, H - 124, 5, 124, ESC); q.ret(gx + 4, H - 124, 1, 124, PP.l); q.ret(gx + 196, H - 124, 5, 124, ESC); q.ret(gx, H - 126, 201, 3, ESC); q.ret(gx, H - 110, 201, 2, ESC); [q.lin(k, H - 110, k + 8, H - 124, ESC) for k in range(gx + 4, gx + 196, 12)]
        placa_estrada(q, gx + 16, H - 122, 78, 34, rnd); placa_estrada(q, gx + 108, H - 122, 72, 34, rnd); q.ret(gx + 40, H - 88, 2, 3, ESC); q.ret(gx + 38, H - 86, 6, 2, LAMP)
    while x < W:
        u = rnd.random()
        if u < .34: t = rnd.choice(('sedan', 'sedan', 'van', 'pickup', 'onibus', 'caminhao')); L = carro(q, x, H, rnd, t, None, rnd.choice((-1, 1)), BRASA if rnd.random() < .15 else None, rnd.random() < .5); x += L + rnd.randint(6, 46)
        elif u < .56:   # defensa de metal
            L = rnd.randint(80, 190); q.ret(x, H - 15, L, 5, hexa('#5a4a80')); q.ret(x, H - 15, L, 1, PP.m(.9)); q.ret(x, H - 12, L, 1, PP.d)
            for k in range(x + 4, x + L, 22): q.ret(k, H - 17, 3, 17, ESC)
            if rnd.random() < .5: q.some(x + L - 26, H - 16, 26, 7); q.lin(x + L - 27, H - 13, x + L - 8, H - 3, hexa('#5a4a80'), 3)
            x += L + rnd.randint(8, 40)
        elif u < .7:
            for k in range(rnd.randint(2, 4)): mureta(q, x + k * 31, H)
            x += 130
        elif u < .8:
            for k in range(rnd.randint(2, 5)): cone(q, x + k * rnd.randint(11, 15), H)
            x += rnd.randint(60, 90)
        elif u < .9:   # placa de beira de estrada
            q.ret(x + 10, H - 60, 2, 60, ESC); q.ret(x + 11, H - 60, 1, 60, PP.l)
            if rnd.random() < .5: q.elip(x + 11, H - 66, 10, 10, PALHA); q.elip(x + 11, H - 66, 7, 7, VINHO); q.ret(x + 5, H - 67, 13, 3, PALHA)
            else: q.poli([(x + 11, H - 80), (x + 23, H - 60), (x - 1, H - 60)], AMA); q.poli([(x + 11, H - 75), (x + 19, H - 62), (x + 3, H - 62)], ESC); q.ret(x + 10, H - 71, 2, 5, AMA); q.ret(x + 10, H - 65, 2, 2, AMA)
            x += rnd.randint(40, 70)
        else: x += rnd.randint(30, 70)
    postes_da_rua(q, H, PP, 'mastro', False)
    return q.img()

# ================= 7. ESTAÇÃO DE TREM (breu): viaduto de arcos, gare de ferro e vidro, relógio e vagões parados =================
def vagao(q, x, base, w, h, P, rnd, tipo='passageiro', aceso=.3, g=1, c=None):
    c = c or P.b; esc = mist(c, NOITE, .5); cl = mist(c, PALHA, .28); by = base - 5 * g; top = by - h
    with q.corpo(None, l=cl, d=esc, topo=cl):
        if tipo == 'tanque': q.ret(x + 3 * g, top + 3 * g, w - 6 * g, h - 5 * g, c); q.elip(x + 5 * g, top + h * .5, 5 * g, h * .5 - 2 * g, c); q.elip(x + w - 5 * g, top + h * .5, 5 * g, h * .5 - 2 * g, c); q.ret(x + w // 2 - 3 * g, top, 6 * g, 4 * g, c)
        elif tipo == 'loco': q.ret(x, top + h * .3, w, h * .7, c); q.ret(x + w * .6, top, w * .4, h, c); q.poli([(x, top + h * .3), (x + 6 * g, top + h * .12), (x + w * .6, top + h * .12), (x + w * .6, top + h * .3)], c)
        else: q.ret(x, top + 2 * g, w, h - 2 * g, c); q.ret(x + 2 * g, top, w - 4 * g, 3 * g, c)
    q.ret(x, by - 2 * g, w, 2 * g, esc)
    if tipo == 'passageiro':
        for k in range(x + 7 * g, x + w - 9 * g, 8 * g): q.ret(k, top + 6 * g, 5 * g, 5 * g, JAN1 if rnd.random() < aceso else mist(esc, JAN2, .12))
        q.ret(x + 2 * g, top + 5 * g, 3 * g, h - 8 * g, esc); q.ret(x + w - 5 * g, top + 5 * g, 3 * g, h - 8 * g, esc); q.ret(x + g, top + h * .72, w - 2 * g, g, cl)
    elif tipo == 'carga':
        for k in range(x + 3 * g, x + w - 2 * g, 4 * g): q.ret(k, top + 4 * g, 1, h - 7 * g, esc)
        q.ret(x + w // 2 - 6 * g, top + 3 * g, 12 * g, h - 5 * g, mist(c, NOITE, .7) if rnd.random() < .5 else mist(c, NOITE, .2)); q.ret(x + w // 2 - 6 * g, top + 3 * g, 12 * g, 1, cl)
    elif tipo == 'loco': q.ret(x + w * .66, top + 3 * g, w * .2, 5 * g, mist(esc, JAN2, .15)); q.ret(x + 1, top + h * .45, 2 * g, 2 * g, LAMP if aceso else esc); q.ret(x + w * .2, top + h * .12 - 4 * g, 4 * g, 4 * g, esc); [q.ret(k, top + h * .45, 1, h * .4, esc) for k in range(int(x + 8 * g), int(x + w * .55), 5 * g)]
    else: q.ret(x + 3 * g, top + h * .5, w - 6 * g, 1, esc); q.ret(x + w // 2 + 5 * g, top + 4 * g, 1, h - 5 * g, esc); [q.ret(x + w // 2 + 4 * g, k, 3 * g, 1, esc) for k in range(int(top + 5 * g), int(by - 2 * g), 3 * g)]
    for rx in (6 * g, 13 * g, w - 13 * g, w - 6 * g): q.elip(x + rx, base - 3 * g, 3 * g, 3 * g, hexa('#120b24')); q.elip(x + rx, base - 3 * g, g, g, hexa('#5a4a80'))
    q.ret(x - 2 * g, by - 3 * g, 2 * g, 2 * g, esc); q.ret(x + w, by - 3 * g, 2 * g, 2 * g, esc)
def sinal_trem(q, x, base, h, P, luz=LED, alta=False):
    q.ret(x, base - h, 2, h, ESC); q.ret(x + 1, base - h, 1, h, P.l); q.ret(x - 2, base - 3, 6, 3, ESC); q.ret(x - 2, base - h - 12, 6, 13, hexa('#120b24'))
    for k, c in enumerate((LED, NEON2)): q.ret(x - 1, base - h - 10 + k * 6, 4, 4, c if c == luz else mist(hexa('#120b24'), c, .22))
    if alta: q.ret(x - 12, base - h + 8, 12, 3, PALHA); q.ret(x - 12, base - h + 8, 4, 3, VINHO)
def longe_estacao(rnd):
    W, H = 640, 150; q = Q(W, H, 80); x = 0
    while x < W: w = rnd.randint(20, 40); arranha(q, x, w, rnd.randint(34, 70), H, PLF, rnd, 4); x += w + rnd.randint(4, 26)
    with q.corpo(PLF): q.ret(150, H - 128, 20, 128, PLF.b); q.poli([(146, H - 128), (174, H - 128), (160, H - 150)], PLF.b)   # torre do relógio lá longe
    q.elip(160, H - 114, 6, 6, hexa('#ffb070')); q.ret(160, H - 118, 1, 4, PLF.d); q.ret(160, H - 114, 3, 1, PLF.d)
    with q.corpo(PLF): q.fatia(470, H - 40, 70, 36, 180, 360, PLF.b); q.ret(400, H - 40, 140, 40, PLF.b)   # cúpula da gare
    for k in range(410, 540, 14): q.lin(k, H - 40, 470 + (k - 470) * .4, H - 74, PLF.d)
    y = H - 44; q.ret(-80, y, W + 160, 6, PL.b); q.ret(-80, y, W + 160, 1, PL.l); q.ret(-80, y + 6, W + 160, H - y - 6, PL.b)   # viaduto de arcos, com um trem em cima
    for x in range(-70, W + 70, 32): q.fatia(x + 16, H + 1, 12, 30, 180, 360, (0, 0, 0)); q.d.pieslice([x + 4 + q.m, H - 29, x + 28 + q.m, H + 31], 180, 360, fill=(0, 0, 0, 0)); q.ret(x, y + 6, 1, H - y - 6, PL.d)
    for k in range(6): q.ret(220 + k * 31, y - 10, 29, 9, PL.d); q.ret(220 + k * 31, y - 10, 29, 1, PL.b); [q.ret(223 + k * 31 + j * 6, y - 7, 3, 2, hexa('#ffb070') if rnd.random() < .35 else PL.b) for j in range(4)]
    q.ret(190, y - 12, 28, 11, PL.d); q.ret(190, y - 15, 8, 3, PL.d); q.ret(189, y - 7, 2, 2, hexa('#ffb070'))
    for x in range(30, W, 86): q.ret(x, y - 26, 1, 26, PL.d); q.ret(x - 5, y - 26, 11, 1, PL.d); q.fio(x, y - 25, x + 86, y - 25, PL.d, 4)
    return q.img()
def meio_estacao(rnd):
    W, H = 960, 190; q = Q(W, H, 110)
    for x0 in (20, 250):   # as naves da gare: ferro e vidro
        w, hh = 220, 78
        with q.corpo(PMF): q.fatia(x0 + w / 2., H - 30, w / 2., hh, 180, 360, PMF.b); q.ret(x0, H - 30, w, 31, PMF.b)
        with q.dentro(x0 + 4, H - 30 - hh, x0 + w - 4, H - 30):
            for k in range(-9, 10): q.lin(x0 + w / 2., H - 30, x0 + w / 2. + k * 14, H - 30 - hh - 6, PMF.d)
            for r in (.35, .62, .86): q.arco(x0 + w / 2., H - 30, w / 2. * r, hh * r, 180, 360, PMF.d)
        with q.dentro(x0 + 6, H - 30 - hh, x0 + w - 6, H - 31):
            for _ in range(26):
                a = rnd.uniform(pi * 1.05, pi * 1.95); r = rnd.uniform(.4, .95); q.ret(x0 + w / 2. + math.cos(a) * w / 2. * r - 3, H - 30 + math.sin(a) * hh * r - 2, 6, 4, JAN2 if rnd.random() < .3 else PMF.e(.35))
        for k in range(x0 + 12, x0 + w - 8, 26): q.fatia(k + 9, H - 2, 9, 22, 180, 360, PMF.e(.5)); q.ret(k, H - 4, 19, 4, PMF.e(.5))
    x0 = 500; w = 150   # o prédio da estação com a torre do relógio
    predio(q, x0, w, 70, H, PM, rnd, .25, quebra=False, frio=.1, dx=9, dy=14); q.ret(x0 - 3, H - 73, w + 6, 4, PM.d); q.ret(x0 - 3, H - 73, w + 6, 1, PM.l)
    q.fatia(x0 + w / 2., H - 4, 22, 40, 180, 360, hexa('#120b24')); q.fatia(x0 + w / 2., H - 4, 19, 36, 180, 360, mist(hexa('#120b24'), JAN1, .5)); [q.lin(x0 + w / 2., H - 4, x0 + w / 2. + k * 8, H - 44, hexa('#120b24')) for k in range(-3, 4)]; q.ret(x0 + w / 2. - 22, H - 6, 44, 6, PM.e(.5))
    tx = x0 + 104
    with q.corpo(PM): q.ret(tx, H - 150, 28, 80, PM.b); q.poli([(tx - 4, H - 150), (tx + 32, H - 150), (tx + 14, H - 178)], PM.b)
    q.ret(tx - 2, H - 152, 32, 3, PM.d); q.elip(tx + 14, H - 130, 10, 10, hexa('#120b24')); q.elip(tx + 14, H - 130, 8, 8, LAMP); q.ret(tx + 14, H - 136, 1, 7, hexa('#120b24')); q.ret(tx + 14, H - 130, 5, 1, hexa('#120b24')); janelas(q, tx + 6, H - 112, 18, 36, PM, rnd, .15, 8, 12)
    caixa_dagua(q, 760, H, 96, 16, PM, False); x = 690
    for t in ('carga', 'tanque', 'carga', 'carga'): w = rnd.randint(52, 64); vagao(q, x, H, w, 22, PM, rnd, t, 0, 1, mist(PM.b, rnd.choice(CORES_CONT), .3)); x += w + 4
    for x in range(40, W, 120): q.ret(x, H - 92, 2, 92, PM.d); q.ret(x - 9, H - 92, 20, 1, PM.d); q.lin(x - 9, H - 92, x, H - 84, PM.d); q.fio(x - 8, H - 90, x + 112, H - 90, PM.d, 5)
    sinal_trem(q, 470, H, 60, PM, NEON2); sinal_trem(q, 664, H, 50, PM, LED, True)
    return q.img()
def perto_estacao(rnd):
    W, H = 3000, 200; q = Q(W, H); x = 60; PT = PP.com(VERDE, .2)
    while x < W - 200:   # trens parados
        if rnd.random() < .6:
            n = rnd.randint(2, 4); tp = rnd.choice(('passageiro', 'passageiro', 'carga')); c = rnd.choice((hexa('#3a2466'), mist(hexa('#3a2466'), VERDE, .5), mist(hexa('#3a2466'), VINHO, .45)))
            if rnd.random() < .6: vagao(q, x, H, 96, 46, PP, rnd, 'loco', 1, 2, c); x += 104
            for k in range(n): t = tp if tp == 'passageiro' else rnd.choice(('carga', 'carga', 'tanque')); vagao(q, x, H, 132, 44 if t == 'passageiro' else 40, PP, rnd, t, .35, 2, c if t == 'passageiro' else mist(hexa('#3a2466'), rnd.choice(CORES_CONT), .45)); x += 140
        x += rnd.randint(60, 260)
    for a, b in ((150, 610), (900, 1330), (1700, 2140), (2400, 2880)):   # cobertura da plataforma: ferro trabalhado
        q.ret(a - 14, H - 70, b - a + 28, 4, PT.b); q.ret(a - 14, H - 70, b - a + 28, 1, PT.l); q.ret(a - 14, H - 66, b - a + 28, 1, ESC)
        for k in range(a - 12, b + 12, 6): q.ret(k, H - 65, 3, 3, PT.b); q.ret(k + 1, H - 62, 1, 1, PT.b)
        for k in range(a, b + 1, (b - a) // max(1, round((b - a) / 110.))):
            q.ret(k, H - 66, 4, 66, ESC); q.ret(k + 3, H - 66, 1, 66, PT.l); q.ret(k - 2, H - 5, 8, 5, ESC); q.arco(k - 12, H - 54, 12, 12, 270, 360, ESC, 2); q.arco(k + 16, H - 54, 12, 12, 180, 270, ESC, 2)
        cx = (a + b) // 2; q.ret(cx, H - 66, 1, 8, ESC); q.elip(cx, H - 52, 7, 7, ESC); q.elip(cx, H - 52, 5, 5, LAMP); q.ret(cx, H - 56, 1, 4, ESC); q.ret(cx, H - 52, 3, 1, ESC)   # relógio pendurado
        q.ret(a + 40, H - 60, 50, 9, hexa('#120b24')); q.ret(a + 42, H - 58, 30, 2, PT.m(.9)); q.ret(a + 42, H - 55, 18, 1, PT.m(.5))
    x = 30
    while x < W:
        u = rnd.random()
        if u < .22: q.ret(x, H - 10, 30, 2, PP.m(.7)); q.ret(x + 2, H - 8, 2, 8, ESC); q.ret(x + 26, H - 8, 2, 8, ESC); q.ret(x, H - 18, 30, 2, PP.m(.5)); q.ret(x, H - 18, 2, 10, ESC); q.ret(x + 28, H - 18, 2, 10, ESC); x += rnd.randint(50, 90)   # banco
        elif u < .42:   # carrinho de malas
            q.ret(x, H - 8, 34, 2, ESC); q.ret(x + 32, H - 26, 2, 20, ESC); q.elip(x + 6, H - 3, 3, 3, hexa('#120b24')); q.elip(x + 26, H - 3, 3, 3, hexa('#120b24'))
            for mx, mw, mh, c in ((2, 14, 10, VINHO), (17, 13, 13, VERDE), (5, 12, 8, hexa('#5a4466'))): yy = H - 8 - mh - (10 if mx == 5 else 0); q.ret(x + mx, yy, mw, mh, c); q.ret(x + mx, yy, mw, 1, mist(c, PALHA, .35)); q.ret(x + mx + mw // 2 - 2, yy - 2, 4, 2, ESC)
            x += rnd.randint(60, 100)
        elif u < .58: sinal_trem(q, x + 12, H, rnd.randint(52, 70), PP, rnd.choice((LED, LED, NEON2)), rnd.random() < .5); x += rnd.randint(50, 80)
        elif u < .7:   # cancela
            q.ret(x, H - 26, 6, 26, ESC); q.ret(x + 5, H - 26, 1, 26, PP.l); a = rnd.choice((.25, 1.2))
            for k in range(0, 56, 8): q.lin(x + 3 + math.cos(a) * k, H - 22 - math.sin(a) * k, x + 3 + math.cos(a) * (k + 8), H - 22 - math.sin(a) * (k + 8), PALHA if (k // 8) % 2 else VINHO, 3)
            q.ret(x + 1, H - 30, 4, 3, LED); x += rnd.randint(50, 80)
        elif u < .8: q.ret(x, H - 14, 20, 14, ESC); q.ret(x + 2, H - 20, 16, 7, VINHO); q.ret(x + 2, H - 20, 16, 1, mist(VINHO, PALHA, .4)); q.ret(x + 6, H - 12, 3, 12, PP.l); q.ret(x + 12, H - 12, 3, 12, PP.l); x += rnd.randint(40, 70)   # para-choque de fim de linha
        else: x += rnd.randint(30, 70)
    postes_da_rua(q, H, PP, 'antigo', True, cor_fio=ESC, barriga=10)
    return q.img()

# ================= 8. USINA QUÍMICA (tóxico): torres de resfriamento, tanques, colunas, canos verdes e vazamentos =================
def torre_resfria(q, cx, base, w, h, P):
    pts = [(cx - (w / 2.) * (.62 + .38 * ((k / 20. - .68) / .68) ** 2), base - h * k / 20.) for k in range(21)]
    with q.corpo(P): q.poli(pts + [(2 * cx - x, y) for x, y in reversed(pts)], P.b)
    q.ret(cx - w * .31, base - h, w * .62, 2, P.d)
    for k in range(-2, 3): q.d.line([(cx + k * (x - cx) / 2.6 * -1 + q.m, y) for x, y in pts[1:-1]], fill=P.e(.15) + (255,))
def coluna(q, x, base, w, h, P, rnd, luz=True):   # coluna de destilação com passarelas
    with q.corpo(P): q.ret(x, base - h, w, h + 1, P.b); q.elip(x + w / 2. - .5, base - h, w / 2., w * .5, P.b)
    for k in range(base - h + 10, base - 8, rnd.randint(16, 24)): q.ret(x - 3, k, w + 6, 2, P.d); q.ret(x - 3, k - 4, 1, 4, P.d); q.ret(x + w + 2, k - 4, 1, 4, P.d); q.ret(x - 3, k - 4, w + 6, 1, P.d)
    q.ret(x + w + 3, base - h + 6, 1, h - 6, P.d)
    if luz: q.ret(x + w // 2, base - h - w // 2 - 3, 1, 3, P.d); q.ret(x + w // 2, base - h - w // 2 - 4, 1, 1, LED)
def esfera(q, cx, base, r, P, vaza=False):
    for s in (-.7, 0, .7): q.ret(cx + s * r - 1, base - r, 2, r, P.d)
    q.lin(cx - r * .7, base - r * .2, cx + r * .7, base - r * .8, P.d); q.lin(cx + r * .7, base - r * .2, cx - r * .7, base - r * .8, P.d)
    with q.corpo(P): q.elip(cx, base - r * 1.9, r, r, P.b)
    q.arco(cx, base - r * 1.9, r, r * .3, 0, 180, P.d); q.elip(cx + r * .4, base - r * 2.3, r * .22, r * .16, P.m(.6))
    if vaza: q.ret(cx - 2, base - r * .95, 3, r * .9, GOSMA); q.elip(cx, base - 1, 7, 2, GOSMA)
def tocha(q, x, base, h, P, fogo=GOSMA, g=1):
    q.ret(x, base - h, 2, h, P.d)
    for k in range(base - h + 8, base, 12): q.lin(x - 4, k + 12, x + 1, k, P.d); q.lin(x + 5, k + 12, x + 1, k, P.d)
    q.poli([(x - 2 * g, base - h), (x + 1, base - h - 12 * g), (x + 4 * g, base - h - 5 * g), (x + 3 * g, base - h)], fogo); q.poli([(x, base - h), (x + 1, base - h - 6 * g), (x + 2 * g, base - h)], mist(fogo, (255, 255, 255), .6))
def longe_usina(rnd):
    W, H = 640, 150; q = Q(W, H, 80); vap = []
    for cx, w, h in ((80, 70, 104), (150, 62, 92), (420, 76, 110), (496, 60, 88)): torre_resfria(q, cx, H, w, h, PLF); vap.append((cx, H - h))
    for cx, cy in vap: fumaca(q, cx - 8, cy + 4, 7, rnd, 1.5, .22, hexa('#f0a0b0'))
    x = 200
    for _ in range(5): h = rnd.randint(70, 120); coluna(q, x, H, 7, h, PL, rnd); x += rnd.randint(12, 26)
    tocha(q, 320, H, 128, PL); tocha(q, 600, H, 104, PL); x = 0
    while x < W:
        u = rnd.random()
        if u < .4: w = rnd.randint(28, 44); silo(q, x, H, w, rnd.randint(24, 40), PL, False); x += w + rnd.randint(2, 12)
        elif u < .6: esfera(q, x + 12, H, 11, PL); x += 30
        elif u < .8: arranha(q, x, rnd.randint(24, 40), rnd.randint(24, 46), H, PL, rnd, 5, hexa('#9affb0')); x += 44
        else: x += rnd.randint(10, 30)
    q.ret(-80, H - 36, W + 160, 2, PL.d); [q.ret(k, H - 34, 1, 34, PL.d) for k in range(6, W, 38)]
    return q.img()
def meio_usina(rnd):
    W, H = 960, 190; q = Q(W, H, 100); PV = PM.com(VERDE, .3)
    for x in (60, 84, 112, 500, 528, 820):
        h = rnd.randint(110, 176); coluna(q, x, H, rnd.choice((12, 14, 16)), h, PMF, rnd)
    tocha(q, 380, H, 172, PMF, GOSMA, 2); tocha(q, 930, H, 140, PMF, GOSMA, 2); x = 0
    while x < W - 20:
        u = rnd.random()
        if u < .42:   # tanque com escada em caracol e faixa de aviso
            w = rnd.randint(58, 92); h = rnd.randint(46, 84); P = rnd.choice((PM, PV))
            with q.corpo(P): q.ret(x, H - h, w, h + 1, P.b); q.elip(x + w / 2., H - h, w / 2., 8, P.b)
            for k in range(0, w, 6): q.ret(x + k, H - h + int(h * k / float(w)) - 2, 6, 1, P.l); q.ret(x + k + 5, H - h + int(h * k / float(w)) - 7, 1, 6, P.d)
            q.ret(x, H - h + 14, w, 5, mist(P.b, AMA, .5)); [q.poli([(k, H - h + 19), (k + 3, H - h + 19), (k + 8, H - h + 14), (k + 5, H - h + 14)], P.d) for k in range(x - 4, x + w - 6, 9)]; q.ret(x + w - 1, H - h + 14, 6, 5, (0, 0, 0)); q.some(x + w, H - h + 14, 8, 5)
            if rnd.random() < .4: q.ret(x + rnd.randint(8, w - 8), H - h + 22, 2, h - 22, GOSMA)
            x += w + rnd.randint(4, 26)
        elif u < .62:
            n = rnd.randint(1, 2)
            for k in range(n): esfera(q, x + 26 + k * 54, H, 24, PM, rnd.random() < .4)
            x += n * 54 + 14
        elif u < .8:   # casa de controle com cúpula
            w = rnd.randint(60, 90); predio(q, x, w, 44, H, PM, rnd, .25, quebra=False, frio=.9); q.fatia(x + w // 2, H - 44, 22, 20, 180, 360, PM.b); q.arco(x + w // 2, H - 44, 22, 20, 300, 360, PM.l); antena(q, x + w // 2, H - 64, 14, PM, True); x += w + rnd.randint(6, 24)
        else: x += rnd.randint(20, 50)
    for y, P in ((H - 58, PV), (H - 50, PM)):   # ponte de canos
        q.ret(-100, y, W + 200, 4, P.b); q.ret(-100, y, W + 200, 1, P.l); q.ret(-100, y + 3, W + 200, 1, P.d)
    for k in range(24, W, 96): q.ret(k, H - 60, 3, 60, PM.d); q.ret(k + 22, H - 60, 3, 60, PM.d); q.ret(k, H - 62, 25, 2, PM.d); q.lin(k + 2, H - 20, k + 22, H - 44, PM.d); q.lin(k + 22, H - 20, k + 2, H - 44, PM.d)
    for k in (180, 610, 760): q.ret(k, H - 78, 4, 20, PV.b); q.ret(k, H - 78, 30, 4, PV.b); q.ret(k + 26, H - 78, 4, 20, PV.b); q.ret(k, H - 78, 30, 1, PV.l)
    for cx, cy in ((92, 40), (520, 50)): fumaca(q, cx, cy, 7, rnd, 1.0, .25, hexa('#3a8a6a'))
    return q.img()
def perto_usina(rnd):
    W, H = 3000, 200; q = Q(W, H); x = -10; PV = PP.com(VERDE, .45); PA = PP.com(hexa('#5a4a80'), .5)
    for fx, w, h in ((420, 120, 150), (1640, 100, 128), (2460, 130, 164)):   # tanque grande de perto
        with q.corpo(PP): q.ret(fx, H - h, w, h + 1, PP.b); q.elip(fx + w / 2., H - h, w / 2., 12, PP.b)
        for k in range(fx + 6, fx + w - 2, 9): q.ret(k, H - h + 4, 1, h - 4, PP.e(.2))
        for k in (H - h + 30, H - h + 80, H - 24): q.ret(fx, k, w, 2, PP.d)
        q.ret(fx, H - h + 40, w, 12, AMA2)
        with q.dentro(fx, H - h + 40, fx + w, H - h + 52):
            for k in range(fx - 20, fx + w + 10, 14): q.poli([(k, H - h + 52), (k + 6, H - h + 52), (k + 18, H - h + 40), (k + 12, H - h + 40)], ESC)
        q.ret(fx + w - 14, H - h - 6, 2, h + 6, ESC); q.ret(fx + w - 7, H - h - 6, 2, h + 6, ESC); [q.ret(fx + w - 14, k, 9, 1, ESC) for k in range(H - h - 4, H, 5)]
        vx = fx + rnd.randint(16, w - 40); q.ret(vx, H - 62, 3, 62, GOSMA); q.ret(vx + 1, H - 62, 1, 62, mist(GOSMA, (255, 255, 255), .5)); q.elip(vx + 1, H - 1, 12, 2, GOSMA)
    for a, b, y, P, d in ((0, 3000, H - 84, PA, 7), (120, 1300, H - 52, PV, 9), (1500, 2950, H - 46, PV, 9)):   # canos compridos, com descidas
        cano(q, a, b, y, P, d, 74, H)
        for k in range(a + 130, b - 40, rnd.randint(230, 330)):
            q.ret(k, y, d, H - y, P.b); q.ret(k + d - 1, y, 1, H - y, P.l); q.ret(k - 1, H - 20, d + 2, 3, P.m(.5)); q.ret(k + d // 2 - 1, y - 9, 2, 9, ESC); q.aro(k + d // 2, y - 11, 5, 5, VINHO); q.ret(k + d // 2 - 5, y - 11, 11, 1, VINHO)
            if rnd.random() < .5: gx = k + rnd.choice((-22, 30)); q.ret(gx, y + d, 2, rnd.randint(8, 22), GOSMA); q.elip(gx + 1, H - 1, 8, 2, GOSMA)
    while x < W:
        u = rnd.random()
        if u < .28:
            n = rnd.randint(2, 4)
            for k in range(n): barril(q, x + k * 14, H, *rnd.choice(((VERDE, VERDE2, AMA), (AMA2, hexa('#4a3a1a'), ESC), (VERDE, VERDE2, None))))
            if rnd.random() < .5: q.elip(x + n * 14 + 6, H - 1, 9, 2, GOSMA)
            x += n * 14 + rnd.randint(16, 40)
        elif u < .46:   # caixa-tanque com gosma dentro
            q.ret(x, H - 30, 30, 26, mist(hexa('#120b24'), GOSMA, .22)); q.ret(x + 1, H - rnd.randint(14, 24), 28, 12, mist(hexa('#120b24'), GOSMA, .5)); q.ret(x, H - 4, 30, 4, ESC)
            for k in range(x, x + 31, 10): q.ret(k, H - 30, 1, 26, PP.m(.6))
            for k in (H - 30, H - 21, H - 12): q.ret(x, k, 30, 1, PP.m(.6))
            q.ret(x + 12, H - 34, 7, 4, ESC); x += rnd.randint(44, 70)
        elif u < .62: L = rnd.choice((92, 138)); cerca_tela(q, x + 4, x + 4 + L, H); px = x + L // 2 - 3; q.poli([(px + 8, H - 26), (px, H - 12), (px + 16, H - 12)], AMA); q.ret(px + 7, H - 21, 2, 5, ESC); q.ret(px + 7, H - 15, 2, 2, ESC); x += L + rnd.randint(14, 40)
        elif u < .76:   # painel de controle
            q.ret(x, H - 38, 24, 38, PA.b); q.ret(x + 23, H - 38, 1, 38, PA.l); q.ret(x, H - 38, 24, 1, PA.l); q.ret(x + 3, H - 34, 18, 10, hexa('#120b24'))
            for k in range(4): q.ret(x + 4 + k * 4, H - 32, 2, 2, rnd.choice((NEON2, LED, NEON2, mist(hexa('#120b24'), NEON2, .3)))); q.ret(x + 4 + k * 4, H - 28, 2, 2, rnd.choice((NEON2, JAN1, mist(hexa('#120b24'), LED, .3))))
            q.aro(x + 8, H - 16, 4, 4, PALHA); q.ret(x + 8, H - 17, 3, 1, VINHO); q.ret(x + 15, H - 20, 5, 12, PA.d); x += rnd.randint(40, 70)
        elif u < .86:   # respiro soltando vapor verde
            q.ret(x + 4, H - 44, 8, 44, PA.b); q.ret(x + 11, H - 44, 1, 44, PA.l); q.ret(x + 2, H - 47, 12, 4, PA.d); fumaca(q, x + 6, H - 46, 5, rnd, .7, .3, hexa('#3aa070'), -.6); x += rnd.randint(40, 70)
        else: x += rnd.randint(30, 60)
    postes_da_rua(q, H, PP, 'refletor', False)
    return q.img()

# ================= 9. HOSPITAL / QUARENTENA (garoa): prédio com a cruz verde, barracas, holofotes e ambulâncias =================
def cruz(q, cx, cy, r, c=NEON2, fundo=None):
    if fundo: q.ret(cx - r - 3, cy - r - 3, 2 * r + 7, 2 * r + 7, fundo)
    t = max(1, int(round(r * .36))); q.ret(cx - t, cy - r, 2 * t + 1, 2 * r + 1, c); q.ret(cx - r, cy - t, 2 * r + 1, 2 * t + 1, c)
def barraca(q, x, base, w, h, P, rnd, aceso=True, g=1):   # barraca de campanha: lona de duas águas, janelas de plástico e a cruz verde
    T = P.com(PALHA, .45); top = base - h; om = base - h * .58
    with q.corpo(T): q.poli([(x, base), (x, om), (x + w * .5, top), (x + w, om), (x + w, base)], T.b)
    q.poli([(x + 1, om), (x + w * .5, top + 1), (x + w - 1, om), (x + w - 1, om + 2 * g), (x + w * .5, top + 1 + 2 * g), (x + 1, om + 2 * g)], T.m(.5))
    for k in range(1, 6): q.ret(x + w * k / 6., om + 2 * g + (0 if k != 3 else -h * .2), 1, base - om - 2 * g, T.e(.25))
    q.poli([(x + w * .5 - 5 * g, base), (x + w * .5, base - 13 * g), (x + w * .5 + 5 * g, base)], P.e(.55)); q.lin(x, om, x - 5 * g, base, T.d); q.lin(x + w, om, x + w + 5 * g, base, T.d)
    for k in (x + w * .14, x + w * .72):
        lit = aceso and rnd.random() < .7; q.ret(k, om + 5 * g, 7 * g, 4 * g, mist(JAN2, NOITE, .45) if lit else T.e(.45)); q.ret(k, om + 5 * g, 7 * g, 1, JAN2 if lit else T.e(.3))
    cruz(q, x + w * .5, top + h * .24, 2 * g + 1, NEON2 if aceso else mist(T.b, NEON2, .4))
def ambulancia(q, x, base, rnd, vira=1, luz=True):
    c = PALHA; esc = mist(c, NOITE, .55); L = 74; X = lambda v, w=0: x + v if vira > 0 else x + L - v - w
    with q.corpo(None, l=(255, 255, 255), d=esc, topo=(255, 255, 255)): q.ret(X(0, 50), base - 40, 50, 34, mist(c, NOITE, .15)); q.ret(X(50, 24), base - 30, 24, 24, mist(c, NOITE, .15)); q.poli([(X(50), base - 30), (X(50), base - 38), (X(62), base - 38), (X(70), base - 30)], mist(c, NOITE, .15))
    q.ret(X(53, 13), base - 36, 13, 8, mist(hexa('#120b24'), JAN2, .2)); q.ret(X(0, 50), base - 22, 50, 3, mist(NEON2, NOITE, .35)); cruz(q, X(25), base - 31, 5, mist(NEON2, NOITE, .25)); q.ret(x, base - 7, L, 2, esc)
    for rx in (14, 60): q.elip(X(rx), base - 6, 6, 6, hexa('#120b24')); q.elip(X(rx), base - 6, 2, 2, hexa('#5a4a80'))
    q.ret(X(20, 12), base - 43, 12, 3, esc)
    if luz: q.ret(X(21, 4), base - 43, 4, 2, LED); q.ret(X(27, 4), base - 43, 4, 2, JAN2)
def longe_hospital(rnd):
    W, H = 640, 150; q = Q(W, H, 60); x = 0
    while x < W: w = rnd.randint(22, 40); arranha(q, x, w, rnd.randint(36, 80), H, PLF, rnd, 4); x += w + rnd.randint(2, 18)
    for x0, w, h in ((90, 120, 112), (380, 96, 96)):   # o bloco do hospital, com a cruz verde no alto
        with q.corpo(PL): q.ret(x0, H - h, w, h + 1, PL.b); q.ret(x0 + w * .3, H - h - 10, w * .4, 10, PL.b)
        for jy in range(H - h + 6, H - 8, 7):
            for jx in range(x0 + 4, x0 + w - 4, 5): q.ret(jx, jy, 2, 3, hexa('#ffb070') if rnd.random() < .22 else PL.e(.25))
        cruz(q, x0 + w // 2, H - h - 22, 6, hexa('#9affb0'), PL.d); q.ret(x0 + w // 2, H - h - 13, 1, 4, PL.d)
        q.ret(x0 + 6, H - h - 3, 26, 3, PL.d); q.ret(x0 + 6, H - h - 4, 26, 1, PL.l)
    for x in range(20, W, 110): q.ret(x, H - 70, 1, 70, PL.d); q.ret(x - 3, H - 72, 7, 2, PL.d); q.ret(x - 2, H - 70, 5, 1, hexa('#ffb070'))
    return q.img()
def meio_hospital(rnd):
    W, H = 960, 190; q = Q(W, H, 90)
    x0, w, h = 60, 300, 126; predio(q, x0, w, h, H, PM, rnd, .28, quebra=False, frio=.85, dx=8, dy=12)   # o hospital
    predio(q, x0 + w, 130, 74, H, PMF, rnd, .22, quebra=False, frio=.85, dx=8, dy=12); q.ret(x0 + 110, H - h - 16, 80, 16, PM.b); q.ret(x0 + 189, H - h - 16, 1, 16, PM.l); cruz(q, x0 + 150, H - h - 34, 11, NEON2, hexa('#120b24')); q.ret(x0 + 148, H - h - 20, 4, 5, PM.d)
    q.ret(x0 + 16, H - h - 4, 60, 4, PM.d); q.ret(x0 + 16, H - h - 5, 60, 1, PM.l); q.aro(x0 + 46, H - h - 3, 14, 2, PM.l)   # heliponto
    q.ret(x0 + 96, H - 30, 110, 4, PM.d); q.ret(x0 + 96, H - 30, 110, 1, PM.l); [q.ret(k, H - 26, 3, 26, PM.d) for k in (x0 + 100, x0 + 200)]; q.ret(x0 + 120, H - 24, 62, 24, mist(hexa('#120b24'), JAN2, .4)); [q.ret(k, H - 24, 1, 24, PM.d) for k in range(x0 + 120, x0 + 183, 12)]; cruz(q, x0 + 151, H - 38, 4, NEON2, hexa('#120b24'))
    predio(q, 640, 110, 90, H, PMF, rnd, .15, frio=.6); predio(q, 800, 90, 60, H, PM, rnd, .15, frio=.6)
    for x in (30, 520, 770, 930): q.ret(x, H - 104, 2, 104, PM.d); q.ret(x - 7, H - 108, 16, 4, PM.d); [q.ret(x - 6 + k * 4, H - 104, 3, 2, LAMP) for k in range(4)]   # torres de luz
    for x in (486, 566, 646, 726, 842): barraca(q, x, H, 70, 30, PM, rnd)
    for x in range(0, W, 46): q.ret(x, H - 14, 1, 14, PM.d)
    q.ret(-90, H - 14, W + 180, 1, PM.d); q.ret(-90, H - 8, W + 180, 1, PM.d)
    return q.img()
def perto_hospital(rnd):
    W, H = 3000, 200; q = Q(W, H); x = -10
    while x < W:
        u = rnd.random()
        if u < .26: w = rnd.randint(110, 150); barraca(q, x, H, w, rnd.randint(50, 60), PP, rnd, True, 2); x += w + rnd.randint(8, 50)
        elif u < .38: L = 74; ambulancia(q, x, H, rnd, rnd.choice((-1, 1)), rnd.random() < .6); x += L + rnd.randint(20, 60)
        elif u < .54:   # cerca com plástico e fita de aviso
            L = rnd.choice((92, 138, 184)); cerca_tela(q, x + 4, x + 4 + L, H, 34, False)
            for k in range(x + 4, x + L - 30, 46):
                if rnd.random() < .6: q.veu(lambda d, m, k=k: d.rectangle([k + 3 + m, H - 32, k + 43 + m, H - 4], fill=255), PALHA, .28)
            q.fio(x + 4, H - 20, x + 4 + L, H - 22, AMA, 4, 2); x += L + rnd.randint(14, 40)
        elif u < .64:   # caixas de mantimento com a cruz verde
            for k, (cw, ch) in enumerate(((24, 18), (20, 14))): caixote(q, x + k * 26, H, cw, ch, hexa('#6a5a86')); cruz(q, x + k * 26 + cw // 2, H - ch // 2, 3, mist(NEON2, NOITE, .3))
            if rnd.random() < .6: caixote(q, x + 8, H - 18, 20, 14, hexa('#6a5a86'))
            x += rnd.randint(60, 90)
        elif u < .74:   # maca e suporte de soro
            q.ret(x, H - 16, 40, 3, PALHA); q.ret(x, H - 20, 9, 4, PALHA); q.ret(x + 10, H - 19, 28, 3, mist(NEON2, NOITE, .5)); q.lin(x + 4, H - 13, x + 34, H - 2, ESC); q.lin(x + 34, H - 13, x + 4, H - 2, ESC); q.elip(x + 4, H - 2, 2, 2, hexa('#120b24')); q.elip(x + 34, H - 2, 2, 2, hexa('#120b24'))
            q.ret(x + 48, H - 44, 1, 44, PP.l); q.ret(x + 44, H - 44, 9, 1, PP.l); q.ret(x + 44, H - 43, 4, 7, mist(hexa('#120b24'), JAN2, .5)); q.ret(x + 45, H - 2, 7, 2, ESC); x += rnd.randint(70, 100)
        elif u < .82:   # arco de limpeza
            q.ret(x, H - 62, 4, 62, PP.m(.5)); q.ret(x + 50, H - 62, 4, 62, PP.m(.5)); q.ret(x, H - 64, 54, 4, PP.m(.5)); q.ret(x, H - 64, 54, 1, PP.l)
            for k in range(x + 8, x + 50, 9): q.ret(k, H - 60, 2, 3, ESC); [q.ret(k + (j % 2), H - 54 + j * 7, 1, 3, mist(JAN2, NOITE, .35)) for j in range(rnd.randint(2, 6))]
            q.ret(x - 4, H - 4, 62, 4, ESC); x += rnd.randint(80, 110)
        elif u < .9: mureta(q, x, H); mureta(q, x + 31, H); q.ret(x + 70, H - 30, 2, 30, ESC); cruz(q, x + 71, H - 38, 6, NEON2, hexa('#120b24')); x += rnd.randint(100, 130)
        else: x += rnd.randint(30, 60)
    postes_da_rua(q, H, PP, 'refletor', False)
    return q.img()

# ================= 10. COLMEIA (lua vermelha): prédios tomados por casulos, cipós grossos e bolsas que brilham em verde =================
def casulo(q, cx, cy, rx, ry, P, aceso=True, fio_=0):
    if fio_: q.ret(cx, cy - ry - fio_, 1, fio_ + 2, P.d)
    with q.corpo(P): q.elip(cx, cy, rx, ry, P.b); q.poli([(cx - rx * .6, cy + ry * .5), (cx + rx * .6, cy + ry * .5), (cx, cy + ry * 1.5)], P.b)
    q.arco(cx, cy, rx * .55, ry * .9, 100, 260, P.e(.3)); q.arco(cx, cy, rx * .2, ry * .9, 280, 80, P.m(.4))
    if aceso: q.elip(cx, cy + ry * .15, max(1, rx * .32), max(1.5, ry * .5), GOSMA); q.ret(cx, cy + ry * .15 - max(1, ry * .25), 1, max(2, ry * .5), mist(GOSMA, (255, 255, 255), .6))
def massa(q, x, base, w, h, P, rnd, poros=True):   # monte de matéria da colmeia: bolhas juntas, com poros (alguns acesos)
    with q.corpo(P):
        for k in range(max(3, int(w / 7))): t = rnd.random(); cx = x + w * t; rr = rnd.uniform(.25, .5) * h * (1 - abs(t - .5) * .9) + 3; q.elip(cx, base - rr * .8, rr * 1.2, rr, P.b)
        q.ret(x + 3, base - 4, w - 6, 5, P.b)
    if poros:
        for _ in range(max(2, int(w * h / 260))):
            px, py = x + rnd.uniform(.1, .9) * w, base - rnd.uniform(.1, .7) * h
            if q.im.getpixel((min(q.w - 1, max(0, int(px) + q.m)), min(q.h - 1, max(0, int(py)))))[3]: u = rnd.random(); q.elip(px, py, 2 if u < .7 else 3, 1.5 if u < .7 else 2.5, GOSMA if u < .25 else P.e(.5))
def ruina(q, x, w, h, base, P, rnd, aceso=.012):
    predio(q, x, w, h, base, P, rnd, aceso)
    for _ in range(rnd.randint(1, 3)): cx = x + rnd.choice((0, w)); cy = base - rnd.randint(10, max(11, h - 8)); massa(q, cx - 10, cy + 8, 20, rnd.randint(12, 22), P.com(hexa('#c8507f'), .12), rnd)
def longe_colmeia(rnd):
    W, H = 640, 150; q = Q(W, H, 100); x = 0; tops = []
    while x < W:
        w = rnd.randint(20, 36); h = rnd.randint(40, 110); arranha(q, x, w, h, H, PLF, rnd, 2, hexa('#9affb0')); tops.append((x + w // 2, H - h))
        if rnd.random() < .6: q.elip(x + rnd.choice((0, w)), H - rnd.randint(20, h), rnd.randint(5, 9), rnd.randint(7, 12), PLF.b)
        x += w + rnd.randint(4, 22)
    for i in range(len(tops) - 1):
        if rnd.random() < .7: (a, b), (c, d) = tops[i], tops[i + 1]; q.fio(a, b + 6, c, d + 6, PLF.d, rnd.randint(6, 14))
    cx = 330   # o monte da colmeia, com torres tortas e buracos acesos
    with q.corpo(PL):
        q.fatia(cx, H + 4, 124, 112, 180, 360, PL.b)
        for dx, hh, r in ((-86, 96, 13), (-40, 132, 16), (20, 146, 18), (74, 110, 14), (108, 70, 10)): tubo(q, [(cx + dx, H - 30), (cx + dx + r * .4, H - hh * .5), (cx + dx - r * .8, H - hh * .85), (cx + dx + r * .3, H - hh)], r, 2, PL.b, 16)
    for _ in range(46):
        a = rnd.uniform(pi * 1.08, pi * 1.92); r = rnd.uniform(.2, .92); px, py = cx + math.cos(a) * 124 * r, H + 4 + math.sin(a) * 112 * r; u = rnd.random(); q.elip(px, py, 2.5, 2, hexa('#9affb0') if u < .3 else PL.e(.3))
    for dx, hh in ((-40, 132), (20, 146), (74, 110)): q.elip(cx + dx, H - hh * .6, 2, 3, hexa('#9affb0'))
    for a, b in ((60, 200), (470, 600), (560, 700)): tubo(q, [(a, H), (a + (b - a) * .3, H - 60), (a + (b - a) * .7, H - 66), (b, H)], 4, 3, PL.b, 16)
    return q.img()
def meio_colmeia(rnd):
    W, H = 960, 190; q = Q(W, H, 110); x = 0; PO = PM.com(hexa('#c8507f'), .18); tops = []
    while x < W - 20:
        w = rnd.randint(36, 62); h = rnd.randint(60, 160); ruina(q, x, w, h, H, PMF if rnd.random() < .4 else PM, rnd); tops.append((x, w, h)); x += w + rnd.randint(16, 60)
    for i in range(len(tops)):   # cipós grossos de um prédio para o outro e casulos pendurados neles
        (x0, w0, h0), (x1, w1, h1) = tops[i], tops[(i + 1) % len(tops)]; x1 += W if i == len(tops) - 1 else 0; a = (x0 + w0 - 2, H - h0 * rnd.uniform(.5, .9)); b = (x1 + 2, H - h1 * rnd.uniform(.5, .9)); mx, my = (a[0] + b[0]) / 2., max(a[1], b[1]) + rnd.randint(8, 26)
        tubo(q, [a, (mx, my), b], 3, 3, PO.b, 14); q.d.line([(px + q.m, py - 2) for px, py in curva([a, (mx, my), b], 14)], fill=PO.l + (255,))
        for _ in range(rnd.randint(1, 3)): t = rnd.uniform(.25, .75); px = a[0] + (b[0] - a[0]) * t; py = my - abs(t - .5) * 10; casulo(q, px, py + 16, rnd.randint(5, 7), rnd.randint(8, 11), PO, rnd.random() < .6, 8)
    for cx, hh, r in ((150, 150, 16), (470, 172, 20), (760, 138, 15)):   # torres da colmeia
        with q.corpo(PO): tubo(q, [(cx, H), (cx + r * .5, H - hh * .4), (cx - r * .7, H - hh * .75), (cx + r * .2, H - hh)], r, 3, PO.b, 18)
        for k in range(6): py = H - hh * (.12 + k * .14); q.elip(cx + math.sin(k * 1.9) * r * .3, py, 3, 2.5, GOSMA if k % 2 else PO.e(.5))
    for x in range(10, W, 90): massa(q, x + rnd.randint(-20, 20), H, rnd.randint(40, 70), rnd.randint(16, 30), PO, rnd)
    for _ in range(40): q.ret(rnd.randint(0, W), rnd.randint(20, H - 30), 1, 1, mist(NEON2, PM.b, .4))
    return q.img()
def perto_colmeia(rnd):
    W, H = 3000, 200; q = Q(W, H); x = -10; PO = PP.com(hexa('#c8507f'), .2); PO2 = PP.com(hexa('#c8507f'), .38)
    while x < W:   # ruínas no fundo
        w = rnd.randint(40, 64); h = rnd.randint(50, 150)
        if rnd.random() < .45: ruina(q, x, w, h, H, PP, rnd, .012)
        x += w + rnd.randint(20, 110)
    for a, b, alt in ((260, 560, 150), (980, 1240, 120), (1560, 1900, 170), (2120, 2380, 130), (2600, 2940, 160)):   # arcos de cipó por cima da rua, com casulos pendurados
        pts = [(a, H), (a + (b - a) * .12, H - alt * .7), (a + (b - a) * .5, H - alt), (a + (b - a) * .88, H - alt * .66), (b, H)]
        with q.corpo(PO): tubo(q, pts, 8, 7, PO.b, 20)
        cs = curva(pts, 20)
        for i in range(8, len(cs) - 8, 9):
            px, py = cs[i]
            if rnd.random() < .7: casulo(q, px, py + 26, rnd.randint(8, 11), rnd.randint(13, 17), PO2, rnd.random() < .65, 12)
        for i in range(4, len(cs) - 4, 7): q.elip(cs[i][0], cs[i][1], 2, 2, GOSMA if rnd.random() < .3 else PO.e(.4))
    x = 20
    while x < W:
        u = rnd.random()
        if u < .34: w = rnd.randint(50, 120); massa(q, x, H, w, rnd.randint(22, 54), PO, rnd); x += w + rnd.randint(4, 40)
        elif u < .52:   # ninhada de bolsas
            n = rnd.randint(2, 5)
            for k in range(n): r = rnd.randint(7, 11); casulo(q, x + k * 17 + r, H - r * 1.2, r, r * 1.25, PO2, rnd.random() < .75)
            massa(q, x - 4, H, n * 17 + 12, 10, PO, rnd, False); x += n * 17 + rnd.randint(14, 40)
        elif u < .64:   # carro tomado
            L = carro(q, x, H, rnd, rnd.choice(('sedan', 'van')), hexa('#3a2466')); massa(q, x + rnd.randint(0, 14), H - 8, rnd.randint(26, 40), 22, PO, rnd); casulo(q, x + L - 8, H - 12, 6, 8, PO2, True); x += L + rnd.randint(14, 40)
        elif u < .78:   # espinho torto da colmeia
            hh = rnd.randint(50, 110); s = rnd.choice((-1, 1))
            with q.corpo(PO): tubo(q, [(x + 14, H), (x + 14 + s * 6, H - hh * .4), (x + 14 - s * 8, H - hh * .75), (x + 14 + s * 4, H - hh)], 9, 2, PO.b, 16)
            for k in range(4): q.elip(x + 14 + math.sin(k * 2.1) * 4, H - hh * (.15 + k * .17), 2.5, 2, GOSMA if k % 2 else PO.e(.5))
            x += rnd.randint(40, 70)
        elif u < .88: muro_tijolo(q, x, rnd.randint(50, 80), rnd.randint(28, 46), H, rnd); massa(q, x + rnd.randint(-6, 20), H, 40, 20, PO, rnd); x += rnd.randint(80, 110)
        else: x += rnd.randint(30, 60)
    postes_da_rua(q, H, PO, 'casulo', False, luz=GOSMA); ant = None
    for i, (lx, ly) in enumerate(POSTES):   # teias entre os postes
        if ant and i % 2: q.fio(ant[0], ant[1] - 2, lx, ly - 2, PO.b, 26, 2); q.fio(ant[0], ant[1] + 8, lx, ly + 20, PO.d, 18)
        ant = (lx, ly)
    return q.img()

# ================= A RUA de cada cenário (640x84: calçada + asfalto). As cores de base são as do chão padrão (cenario.py chao) =================
def rua(id):
    W, S = 640, 84; C = Tela(W, S); rnd = random.Random(40 + len(id)); C.a[:, :, 3] = 255; h = hexa
    C.cor(C.Y >= 0, h('#5a4488')); C.cor(C.Y == 0, h('#ff9d72')); C.cor(C.Y == 1, h('#a85a7a')); C.cor(C.Y == 2, h('#55386a'))
    C.cor((C.Y >= 3) & (C.Y < 8) & (C.X % 16 == 0), h('#2b2045')); C.cor(C.Y == 8, h('#241a3c')); C.cor(C.Y == 9, h('#7a5a9a'))
    tons = ('#58448a', '#544080', '#4f3c7a', '#4a3874', '#44336c')
    for i, c in enumerate(tons):
        y0 = 10 + i * (S - 10) // len(tons); C.cor(C.Y >= y0, h(c))
        if i: C.xad((C.Y >= y0 - 2) & (C.Y < y0), h(c))
    FY = 47; BR = h('#a898c8'); AMR = h('#f0d070'); ESCU = h('#241a3c'); asf = C.Y >= 10
    def tracos(y, cor, cheio=26, passo=64, x0=10, falha=0):
        for x in range(x0, W, passo):
            if rnd.random() >= falha: C.px(x, y, cor, cheio, 2); C.xad(C.ret(x, y, cheio, 2), h('#544080'), 1)
    def continua(y, cor, alt=2): m = (C.Y >= y) & (C.Y < y + alt); C.cor(m, cor); C.xad(m, h('#544080'), 1)
    def rachas(n):
        for _ in range(n): x, y = rnd.randint(0, W - 14), rnd.randint(11, S - 3); C.cor(C.linha(x, y, x + rnd.randint(3, 12), y + rnd.randint(-1, 2)), ESCU)
    def graos(n, cores, y0=10, y1=S - 2):
        for _ in range(n): C.px(rnd.randint(0, W - 3), rnd.randint(y0, y1), h(rnd.choice(cores)), rnd.randint(1, 2), 1)
    def bueiro(mx): C.cor(C.elipse(mx, 22, 12, 3), ESCU); C.cor(C.elipse(mx, 22, 10, 2.2), h('#4a3a6a')); C.px(mx - 7, 22, ESCU, 15, 1); C.px(mx, 20, ESCU, 1, 5)
    def pocas(n, cor='#7a60b4', brilho_='#c8a0e0'):
        for _ in range(n):
            x, y, rx = rnd.randint(20, W - 40), rnd.randint(14, S - 8), rnd.randint(14, 32); m = (C.elipse(x, y, rx, 2.8) | C.elipse(x + rx * .5, y + 1, rx * .5, 2)) & asf; C.cor(m, h(cor)); C.cor(C.faixa(m, 0, 1, 1), ESCU); C.cor(C.faixa(m, 0, -1, 1) & (C.X % 3 == 0), h(brilho_))
    def juntas(px_, py_=None, cor='#3e2f66'):
        C.cor(asf & (C.X % px_ == 0), h(cor))
        if py_: C.cor(asf & (C.Y == py_), h(cor))
    def perigo(): m = (C.Y >= 3) & (C.Y < 8) & (((C.X + C.Y) // 5) % 2 == 0); C.cor(m, h('#b08a30')); C.cor((C.Y >= 3) & (C.Y < 8) & ~m, h('#2b2045'))
    def trilho(y):
        for x in range(0, W, 10): C.px(x, y - 3, h('#33264e'), 4, 13 if y + 10 < S else 6); C.px(x, y - 3, h('#4a3a66'), 4, 1)
        for yy in (y, y + 7): C.cor(C.Y == yy, h('#9a88b0')); C.cor(C.Y == yy + 1, ESCU)
    graos(170, ('#4a3a6a', '#241a3c', '#55386a', '#6a528e'))
    if id == 'suburbio':
        tracos(FY, BR); rachas(70); bueiro(470); pocas(4)
        for _ in range(70): C.px(rnd.randint(0, W - 2), rnd.randint(3, 8), h(rnd.choice(('#3a7a5a', '#2a5a4a', '#4a8a5a'))), 1, rnd.randint(1, 3))
        graos(60, ('#c8703a', '#a85a4a', '#d8904a'))
    elif id == 'centro':
        continua(FY - 2, AMR, 1); continua(FY + 2, AMR, 1); rachas(90); [bueiro(mx) for mx in (90, 330, 560)]; pocas(5); graos(40, ('#a898c8', '#8a78b8'))
        for x0 in (200, 520):
            for y in range(13, S - 2, 7): C.px(x0, y, h('#8a78b8'), 26, 3); C.xad(C.ret(x0, y, 26, 3), h('#544080'), 1)
    elif id == 'industria':
        perigo(); juntas(80, 46); continua(FY + 12, AMR, 1); rachas(80); pocas(3)
        for x, y, rx in ((70, 30, 22), (260, 66, 30), (420, 24, 18), (560, 60, 26), (350, 40, 14)): m = C.elipse(x, y, rx, 3.4) & asf; C.cor(m, h('#33265a')); C.xad(m & (C.Y < y), h('#3e2f66')); C.px(x - 3, y - 1, h('#6a5a9a'), 5, 1)
    elif id == 'porto':
        perigo(); juntas(64, 44); rachas(60); pocas(11)
        for yy in (17, 23): C.cor(C.Y == yy, h('#9a88b0')); C.cor(C.Y == yy + 1, ESCU)
        for x in range(0, W, 32): C.px(x, 16, h('#33264e'), 3, 10)
        for x in (100, 420): C.cor(C.elipse(x, 62, 7, 2.4) & ~C.elipse(x, 62, 4, 1.2), h('#8a7ab0'))
    elif id == 'parque':
        for y in range(12, S, 6):
            C.cor((C.Y == y), h('#4a3878')); C.cor((C.Y > y) & (C.Y < y + 6) & ((C.X + (y // 6 % 2) * 7) % 14 == 0), h('#4a3878'))
        rachas(30); pocas(4); graos(90, ('#c8507f', '#4fa3c8', '#dcae36', '#8fd8a0', '#c8c0dc'))
    elif id == 'viaduto':
        continua(13, BR, 1); tracos(34, BR, 30, 64, 0); tracos(60, BR, 30, 64, 32); rachas(110); pocas(8); graos(70, ('#a898c8', '#c8c0dc'))
        for x0, y0 in ((60, 40), (300, 66), (470, 28)):
            for d in (0, 5): C.cor(C.linha(x0, y0 + d, x0 + 70, y0 + d + 6) & asf, h('#33265a')); C.xad(C.linha(x0 + 70, y0 + d + 6, x0 + 96, y0 + d + 11) & asf, h('#33265a'))
    elif id == 'estacao':
        m = (C.Y >= 4) & (C.Y < 6); C.cor(m, h('#b08a30')); C.xad(m, h('#5a4488'), 1); graos(240, ('#6a528e', '#3a2c5c', '#7a629a'), 34, 60); trilho(40); rachas(50); pocas(3)
    elif id == 'usina':
        perigo(); juntas(80); continua(FY, AMR, 1); rachas(70)
        for x in (130, 380, 600): C.px(x, 14, ESCU, 18, 7); [C.px(x + k, 15, h('#5a4a7a'), 1, 5) for k in range(2, 17, 3)]
        pocas(7, '#2c5c5a', '#4a8a76')
    elif id == 'hospital':
        tracos(FY, BR); rachas(70); bueiro(330); pocas(9)
        for x in range(60, 150, 9): C.cor(C.linha(x, 26, x + 12, 12) & asf, h('#b08a30'))
        C.cor(C.ret(58, 11, 104, 1) | C.ret(58, 27, 104, 1), h('#b08a30'))
    elif id == 'colmeia':
        tracos(FY, AMR, 16, 64, 10, .55); rachas(200); pocas(4, '#2c5c5a', '#4a8a76')
        for x0 in (40, 150, 250, 370, 470, 590):   # raízes da colmeia saindo da calçada
            x, y = x0, 9
            for _ in range(rnd.randint(4, 8)): nx, ny = x + rnd.randint(-22, 22), y + rnd.randint(5, 11); C.cor(C.linha(x, y, nx, ny, 2) & (C.Y >= 3), h('#33204e')); C.cor(C.linha(x, y - 1, nx, ny - 1) & (C.Y >= 3), h('#6a3a7a')); x, y = nx, ny
            C.px(x, y, h('#3f8a6a'), 2, 1)
        graos(22, ('#3f8a6a', '#2c5c5a'))
    for _ in range(24): x, y = rnd.randint(0, W - 6), rnd.randint(11, S - 3); w = rnd.randint(2, 5); C.px(x, y, h('#1c1432'), w, 2); C.px(x, y, h('#6a4a7a'), w, 1)
    return C.img()

# ================= acabamento, versão acesa, gravação =================
BRANCO = (255, 255, 255)
LUZES = [tuple(c) for c in (list(FOGO) + [NEON1, NEON2, NEON3, JAN1, JAN2, LAMP, GOSMA, LED, BRASA, hexa('#ffb070'), hexa('#9affb0'), mist(GOSMA, BRANCO, .5), mist(GOSMA, BRANCO, .6)])]
def aceso(bruto):   # só o que é luz de verdade (cores de LUZES), com um halo em volta: o jogo soma isto por cima quando a fase é escura
    from PIL import ImageFilter
    a = np.array(bruto.convert("RGBA")); m = np.zeros(a.shape[:2], bool)
    for c in LUZES: m |= (a[..., :3] == np.array(c, np.uint8)).all(2)
    m &= a[..., 3] == 255; o = np.zeros_like(a); o[m] = a[m]; nucleo = Image.fromarray(o, "RGBA")
    bl = np.array(nucleo.filter(ImageFilter.GaussianBlur(4))).astype(np.float32); al = np.clip(bl[..., 3] * 1.7, 0, 150); rgb = np.where(bl[..., 3:4] > 1, bl[..., :3] / np.maximum(bl[..., 3:4], 1) * 255, 0)
    out = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), al]).astype(np.uint8), "RGBA"); out.alpha_composite(nucleo); return out
NEB = {'porto': (.35, 60)}
def acabar(camada, bruto, id):
    if camada == 'longe': return neblina(bruto, hexa('#ff9a62'), *NEB.get(id, (.5, 80)))
    if camada == 'meio': return CE.brilho(neblina(bruto, hexa('#ff8a5c'), .3, 46), 3, .35)
    return CE.brilho(bruto, 5, .5)
# degraus de aperto, do mais fiel ao mais apertado: (passo das cores opacas, passo da cor do meio transparente, passo da transparência).
# Aperta primeiro o que é halo/fumaça (ninguém nota) e só depois as cores cheias.
DEGRAUS = sorted(((po, pc, pa) for po in (1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 24) for pc, pa in ((8, 13), (8, 17), (12, 17), (12, 21), (16, 21), (16, 25), (24, 25), (32, 34), (48, 50))), key=lambda d: 5 * d[0] + d[1] * .6 + d[2] * .4)
def paleta(im):   # PNG de paleta (até 256 cores, com transparência). As cores mais usadas ficam EXATAS; as vizinhas raras (degradês, halos) se juntam a elas
    a = np.array(im.convert("RGBA")).astype(np.int64); a[a[..., 3] < 6] = 0
    cores, inv, cont = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1)
    for po, pc, pa in DEGRAUS:   # po = passo das cores opacas; pc / pa = passo da cor / da transparência do que é meio transparente
        op = cores[:, 3] == 255; cel = np.where(op[:, None], cores // po, np.column_stack([cores[:, :3] // pc, (cores[:, 3] + pa // 2) // pa + 1000])); cel[cores[:, 3] == 0] = -1
        _, grupo = np.unique(cel, axis=0, return_inverse=True); grupo = grupo.reshape(-1); n = grupo.max() + 1
        if n <= 256: break
    ordem = np.lexsort((-cont, grupo)); prim = np.ones(len(ordem), bool); prim[1:] = grupo[ordem][1:] != grupo[ordem][:-1]; rep = np.zeros(n, np.int64); rep[grupo[ordem][prim]] = ordem[prim]   # o representante de cada grupo = a cor mais usada dele
    pal = cores[rep]; idx = grupo[inv].reshape(a.shape[:2]).astype(np.uint8)
    p = Image.fromarray(idx, "P"); p.putpalette([int(v) for c in pal for v in c[:3]]); p.info['transparency'] = bytes(int(c[3]) for c in pal); return p
def gravar(im, arq):
    p = paleta(im); p.save(arq, optimize=True, **({'transparency': p.info['transparency']} if 'transparency' in p.info else {})); return os.path.getsize(arq)

TEMAS = ['suburbio', 'centro', 'industria', 'porto', 'parque', 'viaduto', 'estacao', 'usina', 'hospital', 'colmeia']   # na ordem das fases (js/jogo/dados/fases.js CENARIO_FASE)
def desenhar(id):
    G = globals(); r = {}
    for n, k in enumerate(('longe', 'meio', 'perto')):
        bruto = G[k + '_' + id](random.Random(n * 7 + TEMAS.index(id) * 31 + 3)); r[k] = acabar(k, bruto, id); r[k + '_e'] = aceso(bruto)
    r['rua'] = rua(id); return r
def gerar(id, pasta):
    r = desenhar(id); d = os.path.join(pasta, id); os.makedirs(d, exist_ok=True); t = 0
    for k in ('longe', 'longe_e', 'meio', 'meio_e', 'rua'): t += gravar(r[k], os.path.join(d, k + '.png'))
    for i in range(3):
        for s in ('', '_e'): t += gravar(r['perto' + s].crop((i * 1000, 0, i * 1000 + 1000, 200)), os.path.join(d, 'perto%d%s.png' % (i, s)))
    return r, t
def vista(r, cam, ceu, chao, W=1000, T=200, noite=0):   # como fica no jogo sem o clima (para conferir): céu, longe, meio, perto e a rua
    v = Image.new("RGBA", (W, T + 84), (14, 8, 48, 255)); v.alpha_composite(ceu.crop((60, ceu.height - T, 60 + W, ceu.height)))
    def cam_(nome, par, y):
        im = r[nome]; off = int(cam * par) % im.width
        for k in range(-1, 4):
            if -im.width < k * im.width - off < W: v.alpha_composite(im, (k * im.width - off, y))
    for nome, par in (('longe', .15), ('meio', .4), ('perto', 1.0)): cam_(nome, par, T - r[nome].height)
    for k in range(3): v.alpha_composite(r['rua'], (k * 640 - cam % 640, T))
    return v
if __name__ == "__main__":
    args = sys.argv[1:]; folha = None
    if '--folha' in args: i = args.index('--folha'); folha = args[i + 1]; del args[i:i + 2]
    raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'img', 'cena'); ids = args or TEMAS; tot = 0; vs = []
    for id in ids:
        r, t = gerar(id, raiz); tot += t; print('%-10s %4d KB' % (id, t // 1024))
        if folha: ceu = Image.open(os.path.join(raiz, 'ceu.png')).convert("RGBA"); vs.append(vista(r, 1400, ceu, None))
    print('total: %d KB em %d cenários' % (tot // 1024, len(ids)))
    if folha:
        o = Image.new("RGB", (1000, 284 * len(vs)))
        for i, v in enumerate(vs): o.paste(v.convert("RGB"), (0, 284 * i))
        o.save(folha)
