# Capa (miniatura) para o Poki: python3 ferramentas/arte/capa.py  -> entregas/capa-zap-lane.png (1080x1080)
# Regras do Poki (developers.poki.com/guide/game-thumbnail): quadrada, no mínimo 628x628, imagem até a borda, sem texto, um assunto só (o carro padrão), com movimento,
# legível bem pequena e longe do #83FFE7 (a cor do fundo do site). É feita só com os desenhos do jogo: o mundo é montado em pixels, ampliado e inclinado.
import json, math, os, random, re
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
A = json.loads(re.search(r'const ATLAS = (\{.*?\});', open(R + '/js/jogo/arte/atlas.js', encoding='utf8').read()).group(1))
F = [Image.open('%s/img/%s.png' % (R, n)).convert('RGBA') for n in ('atlas', 'cidade')]
def spr(n): f, x, y, w, h = A[n]; return F[f].crop((x, y, x + w, y + h))
N, ESC, ANG, C = 240, 10, -17, 120            # mundo em pixels, ampliação, inclinação, centro (onde está o carro)
RUA, PAR = 29, 42                             # meia rua e parede (mais perto que no jogo: na capa tudo tem que ficar grande)
LASER = ('#ff2f68', '#ffc2d4'); rnd = random.Random(7)
w = Image.new('RGBA', (N, N), '#5a9a48'); d = ImageDraw.Draw(w)
def cola(im, x, y, ang=0):
    if ang: im = im.rotate(ang, Image.NEAREST, expand=True)
    w.alpha_composite(im, (0, 0)) if False else w.paste(im, (round(x - im.width / 2), round(y - im.height / 2)), im)
# chão: tiras tiradas do desenho da rua (asfalto do meio, meio-fio e calçada)
rua = spr('rua_bairro')
for y in range(0, N, rua.height):
    w.paste(rua.crop((160 - RUA, 0, 160 + RUA, rua.height)), (C - RUA, y))
    w.paste(rua.crop((160 - 82, 0, 160 - 66, rua.height)), (C - PAR - 1, y)); w.paste(rua.crop((160 + 66, 0, 160 + 82, rua.height)), (C + PAR - 15, y))
w.paste(w.crop((C - 24, C - 62, C - 18, C + 40)).resize((6, 102)), (C - 3, C - 62))   # sem a faixa branca perto do carro (parecia um cano saindo dele)
# casas dos dois lados, deitadas como no jogo
def casas(lado, ordem, y):
    for k in ordem:
        f, t = spr('f_bairro%d' % k), spr('t_bairro%d' % k); g = -90 if lado > 0 else 90
        f, t = f.transpose(Image.ROTATE_270 if lado > 0 else Image.ROTATE_90), t.transpose(Image.ROTATE_270 if lado > 0 else Image.ROTATE_90)
        x = C + PAR if lado > 0 else C - PAR - f.width; w.paste(f, (x, y), f); w.paste(t, (x + f.width if lado > 0 else x - t.width, y), t); y += f.height
casas(-1, (1, 6, 3, 0), -14); casas(1, (2, 0, 1, 6), -44)
d.rectangle((C - PAR, 0, C - PAR + 5, N), fill=None); s = Image.new('RGBA', (N, N)); ImageDraw.Draw(s).rectangle((C - PAR, 0, C - PAR + 9, N), fill=(34, 18, 70, 80)); w.alpha_composite(s)
# marcas de pneu e fumaça atrás: o carro vem derrapando
s = Image.new('RGBA', (N, N)); q = ImageDraw.Draw(s)
for l in (-1, 1): q.line([(C + l * 8 + 13 * (k / 20) ** 2, C + 16 + k * 4) for k in range(21)], fill=(24, 18, 44, 150), width=4)
w.alpha_composite(s)
for k, (x, y, e) in enumerate(((-11, 33, 3), (12, 36, 3), (3, 46, 2), (-6, 55, 3), (15, 54, 2), (6, 64, 3))): cola(spr('fumaca%d' % e), C + x, C + y, k * 90)
LY = C - 15                                   # altura do laser
# o carro (o padrão do jogo), com sombra
s = Image.new('RGBA', (N, N)); car = spr('j_vermelho'); sm = Image.new('RGBA', car.size, (20, 10, 40, 110)); s.paste(sm, (C - 14 + 4, C - 25 + 5), car); w.alpha_composite(s)
# laser: halo, corpo ondulado e miolo branco
s = Image.new('RGBA', (N, N)); q = ImageDraw.Draw(s)
for l in (-1, 1):
    for u in range(10, PAR + 2):
        o = math.sin(u * 0.55) * 0.9; x = C + l * u - (1 if l < 0 else 0)
        for h, c, a in ((8.5, LASER[0], 90), (6 + o, LASER[0], 255), (3.6 + o * 0.6, LASER[1], 255), (2, '#ffffff', 255)): q.line((x, LY - h, x, LY + h), fill=tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) + (a,))
w.alpha_composite(s); cola(car, C, C)
# explosões na parede, pedaços voando e moedas
for l in (-1, 1): cola(spr('exp%d' % (2 if l < 0 else 3)), C + l * (PAR + 3), LY + 1, 90 if l < 0 else 0)
def longe(x, y): return abs(x - C) > 17 or abs(y - C) > 30
for i in range(46):
    l = -1 if i % 2 else 1; an = rnd.uniform(-1.25, 1.25); r = rnd.uniform(20, 46); x, y = C + l * (PAR + 2) - l * math.cos(an) * r, LY + math.sin(an) * r * 1.35
    if not longe(x, y) or abs(y - LY) < 9: continue
    if i % 5 == 0: cola(spr('moeda%d' % rnd.choice((0, 0, 1))), x, y)
    elif i % 3 == 0: cola(spr(rnd.choice(('c_tijolo', 'c_madeira', 'c_vidro'))), x, y, 90 * rnd.randrange(4))
    else: c = rnd.choice(('#ffffff', '#ffe45a', '#ff9d2e')); k = rnd.uniform(3, 6); d.line((x, y, x - l * math.cos(an) * k, y + math.sin(an) * k), fill=c, width=1)
# ---- em alta: ampliar com pixels nítidos, inclinar, somar brilho e escurecer os cantos
T = 1080; g = w.convert('RGB').resize((N * ESC, N * ESC), Image.NEAREST); luz = Image.new('RGB', g.size); q = ImageDraw.Draw(luz); E = lambda v: v * ESC
q.rectangle((E(C - PAR), E(LY - 7), E(C + PAR), E(LY + 7)), fill='#8a1838')
for l in (-1, 1): x = E(C + l * PAR); q.ellipse((x - E(20), E(LY - 20), x + E(20), E(LY + 20)), fill='#a8641c'); q.ellipse((x - E(9), E(LY - 9), x + E(9), E(LY + 9)), fill='#ffd890')
luz = luz.resize((N * 2, N * 2), Image.BILINEAR).filter(ImageFilter.GaussianBlur(9)).resize(g.size, Image.BICUBIC); g = ImageChops.screen(g, luz)
g = g.rotate(-ANG, Image.BICUBIC, center=(E(C), E(C))); cx, cy = E(C) + 0, E(C) - 20; g = g.crop((cx - T // 2, cy - T // 2, cx + T // 2, cy + T // 2))
yy, xx = np.mgrid[0:T, 0:T]; k = np.hypot(xx - T / 2, yy - T / 2) / (T * 0.72); k = 1 - 0.2 * np.clip(k - 0.45, 0, 1)[..., None] / 0.55
g = ImageEnhance.Contrast(ImageEnhance.Color(g).enhance(1.35)).enhance(1.12); g = Image.fromarray(np.clip(np.asarray(g) * k, 0, 255).astype('uint8')); os.makedirs(R + '/entregas', exist_ok=True); g.save(R + '/entregas/capa-zap-lane.png', optimize=True)
print('capa', g.size, os.path.getsize(R + '/entregas/capa-zap-lane.png') // 1024, 'KB')
