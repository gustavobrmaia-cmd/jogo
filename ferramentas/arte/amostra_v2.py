# -*- coding: utf-8 -*-
# =========================
# AMOSTRA 2 (animada): os bonecos do estilo definitivo em cima do cenário de verdade do jogo.
# Mostra: soldado mirando, atirando (coice, clarão, cápsula caindo, boca), recarregando e jogando granada;
# metralhadora automática no alto do muro esquentando o cano; arame deitado segurando os zumbis; zumbis voando na explosão.
# Uso: python3 amostra_v2.py fundo.png saida.gif [quadros]   (fundo = print do jogo sem tropas, 2 px de tela por pixel de arte)
# É só uma maquete para aprovar o visual: no jogo estes efeitos são feitos pelo motor.
# =========================
import sys, math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import boneco, soldado as S, defesas_novas as D, zumbi_novo as Z

rnd = random.Random(7)
VW, VH = 620, 196; FRENTE, MEIO, FUNDO = 177, 157, 140; MURO_X = 190
ESC = 1.875
Z.Quadro = lambda w, h: boneco.Quadro(int(round(w * ESC)), int(round(h * ESC)), esc=ESC)
ZPE = (int(round(80 * ESC)) - 36 * ESC, 59 * ESC)

def faz_soldados():
    fr = {}
    def um(pose, i, n, **o):
        q = S.soldado(pose, i / float(n), acabar=False, **o)
        fr[(pose, i)] = (q.acabar(contorno=S.CONTORNO, forca_e=0, forca_d=0, contato=.5), q.pontos)
    for i in range(2): um('mira', i, 2)
    q = S.soldado('mira', 0, acabar=False, pisca=True); fr[('mira', 2)] = (q.acabar(contorno=S.CONTORNO, forca_e=0, forca_d=0, contato=.5), q.pontos)
    q = S.soldado('mira', 0, acabar=False, boca=1); fr[('mira', 3)] = (q.acabar(contorno=S.CONTORNO, forca_e=0, forca_d=0, contato=.5), q.pontos)
    for i in range(4): um('tiro', i, 4)
    for i in range(10): um('recarga', i, 10)
    for i in range(8): um('granada', i, 8)
    return fr
def faz_zumbis():
    fr = {}
    for tipo in ('comum', 'corredor'):
        for i in range(8): fr[(tipo, i)] = Z.zumbi('anda', i / 8.0, tipo, contorno=S.CONTORNO, forca_e=0, forca_d=0)
    return fr

def roteiro(tipo, n):
    s = []
    def tiros(k, lento=False):
        for _ in range(k): s.extend([('tiro', 0, 'tiro'), ('tiro', 1 if lento else 2, None)])
    def recarga(): s.extend([('recarga', i, 'mag' if i == 3 else None) for i in range(10)])
    if tipo == 'A':
        s.extend([('mira', 0, None)] * 3 + [('mira', 3, None)] * 2 + [('mira', 1, None)] * 2)
        tiros(8); recarga(); tiros(5)
        s.extend([('granada', i, 'granada' if i == 4 else None) for i in range(8)])
        s.extend([('mira', 0, None), ('mira', 2, None)]); tiros(9, True); recarga()
    else:
        tiros(5); s.extend([('mira', 1, None)] * 2 + [('mira', 2, None)]); tiros(6); recarga(); s.extend([('mira', 0, None)] * 2 + [('mira', 3, None)] * 2); tiros(9); s.extend([('mira', 1, None)] * 3); tiros(6); recarga()
    while len(s) < n: s.extend([('mira', 0, None), ('mira', 0, None), ('mira', 1, None), ('mira', 1, None)])
    return s[:n]

def salva_gif(quadros, saida, dur=84, cores=160):
    """GIF enxuto: uma paleta só e, de um quadro para o outro, grava só os pixels que mudaram"""
    amostra = Image.new('RGB', (quadros[0].width, quadros[0].height * 3))
    for i, n in enumerate((len(quadros) // 5, len(quadros) // 2, len(quadros) * 3 // 4)): amostra.paste(quadros[n], (0, i * quadros[0].height))
    pal = amostra.quantize(colors=cores, method=Image.MEDIANCUT)
    idx = [np.array(q.quantize(palette=pal, dither=Image.NONE)) for q in quadros]
    saem = [Image.fromarray(idx[0], 'P')]
    for i in range(1, len(idx)):
        a = idx[i].copy(); a[idx[i] == idx[i - 1]] = 255; saem.append(Image.fromarray(a, 'P'))
    for im in saem: im.putpalette(pal.getpalette())
    saem[0].save(saida, save_all=True, append_images=saem[1:], duration=dur, loop=0, optimize=False, transparency=255, disposal=1)

def main(fundo, saida, N=84, k=2):
    sol = faz_soldados(); zum = faz_zumbis()
    base = D.torreta_base(); armas = {}
    def arma(ang, calor, coice):
        ch = (int(round(ang / 3.0)) * 3, int(round(calor * 6)), coice)
        if ch not in armas: armas[ch] = D.torreta_arma(ch[0], ch[1] / 6.0, coice)
        return armas[ch]
    arames = [D.arame(150, 0, 3), D.arame(150, .35, 3), D.arame(150, .7, 3)]
    bg = Image.open(fundo).convert('RGBA').crop((0, 0, VW * 2, VH * 2)).resize((VW, VH), Image.NEAREST)
    soldados = [dict(x=60, y=FUNDO, rot=roteiro('B', N)), dict(x=104, y=FRENTE, rot=roteiro('A', N))]
    zs = []
    for i, (x, y, tp) in enumerate(((390, FRENTE, 'comum'), (455, MEIO, 'comum'), (520, FRENTE, 'corredor'), (560, FUNDO, 'comum'), (610, MEIO, 'comum'), (660, FRENTE, 'comum'), (700, FUNDO, 'corredor'), (760, MEIO, 'comum'), (800, FRENTE, 'comum'), (850, MEIO, 'corredor'), (900, FRENTE, 'comum'), (960, FUNDO, 'comum'))):
        zs.append(dict(x=float(x), y=y, tipo=tp, fase=rnd.random(), vida=20 if tp == 'comum' else 14, vx=0, vy=0, ar=False, rot=0.0, caido=0, bate=0))
    ARAME = [(330, FRENTE + 3), (372, MEIO + 2)]
    parts = []; tor = dict(ang=4.0, calor=0.0, frio=False, cad=0)
    quadros = []
    for n in range(N):
        im = bg.copy(); glow = Image.new('RGBA', (VW, VH), (0, 0, 0, 0)); d = ImageDraw.Draw(im); dg = ImageDraw.Draw(glow)
        desenhos = []          # (profundidade, função)
        vivos = [z for z in zs if z['vida'] > 0 and not z['ar'] and z['x'] < VW + 10]
        def alvo(de_x, faixas=None):
            c = [z for z in vivos if z['x'] > MURO_X + 30 and (faixas is None or z['y'] in faixas)]
            return min(c, key=lambda z: z['x']) if c else None
        def acerta(z, dano=1):
            z['vida'] -= dano; z['bate'] = 2
            parts.append(dict(t='gosma', x=z['x'] + rnd.uniform(-3, 3), y=z['y'] - rnd.uniform(40, 62), vx=rnd.uniform(.5, 2), vy=rnd.uniform(-2, -.5), vida=6))
            if z['vida'] <= 0: z['caido'] = 1
        # ----- soldados -----
        for sd in soldados:
            pose, i, ev = sd['rot'][n]; img, pts = sol[(pose, i)]
            ox, oy = sd['x'] - S.CX, sd['y'] - S.CHAO
            def W(p, ox=ox, oy=oy): return (p[0] + ox, p[1] + oy)
            if ev == 'tiro':
                bx, by = W(pts['boca']); z = alvo(bx, None)
                x1 = z['x'] - 4 if z else VW + 20
                parts.append(dict(t='clarao', x=bx, y=by, vida=1)); parts.append(dict(t='rastro', x0=max(bx + 6, MURO_X + 34), x1=x1, y=by + rnd.uniform(-.6, .6), vida=1))
                jx, jy = W(pts['janela']); parts.append(dict(t='capsula', x=jx, y=jy, vx=rnd.uniform(-2.6, -1.2), vy=rnd.uniform(-4.2, -2.8), chao=sd['y'] + rnd.uniform(-2, 3), vida=46, r=rnd.random()))
                if z: acerta(z)
            if ev == 'mag':
                px, py = W(pts['poco']); parts.append(dict(t='mag', x=px, y=py + 6, vx=.6, vy=.5, chao=sd['y'] + 1, vida=60, r=0.0))
            if ev == 'granada':
                mx, my = W(pts['mao']); zz = sorted(vivos, key=lambda z: z['x']); tx = (zz[min(1, len(zz) - 1)]['x'] + 4) if zz else 420
                parts.append(dict(t='granada', x=mx, y=my - 4, vx=(tx - mx) / 11.0, vy=-6.2, chao=sd['y'] - 1, vida=11, r=0.0))
            lx, ly = W(pts['lanterna'])
            def des(img=img, ox=ox, oy=oy, sd=sd, lx=lx, ly=ly):
                d.ellipse([sd['x'] - 17, sd['y'] - 3, sd['x'] + 19, sd['y'] + 3], fill=(20, 14, 34, 120))
                im.alpha_composite(img, (int(round(ox)), int(round(oy))))
                dg.polygon([(lx, ly - 1), (lx + 64, ly - 13), (lx + 64, ly + 15), (lx, ly + 1)], fill=(255, 240, 190, 22))
                dg.ellipse([lx - 3, ly - 3, lx + 3, ly + 3], fill=(255, 240, 190, 120))
            desenhos.append((sd['y'], des))
        # ----- torreta: mira sozinha no zumbi mais perto; esquenta atirando; em brasa, para e esfria soltando vapor -----
        piv = (MURO_X + 1, 41)
        z = alvo(piv[0])
        if z:
            quer = math.degrees(math.atan2((z['y'] - 50) - piv[1], z['x'] - piv[0])); tor['ang'] += max(-4, min(4, quer - tor['ang']))
        coice = 0
        if tor['frio']:
            tor['calor'] = max(0, tor['calor'] - .028)
            if tor['calor'] < .22: tor['frio'] = False
            if n % 2 == 0: parts.append(dict(t='vapor', x=piv[0] + 36 * math.cos(math.radians(tor['ang'])) + rnd.uniform(-3, 3), y=piv[1] + 36 * math.sin(math.radians(tor['ang'])) - 2, vx=rnd.uniform(-.2, .5), vy=-1.1, vida=9))
        elif z:
            tor['cad'] += 1
            if tor['cad'] % 2 == 0:
                coice = 2; tor['calor'] = min(1, tor['calor'] + .058)
                a = math.radians(tor['ang']); bx, by = piv[0] + 43 * math.cos(a), piv[1] + 43 * math.sin(a) - 1
                parts.append(dict(t='clarao', x=bx, y=by, vida=1, ang=a)); parts.append(dict(t='rastro2', x0=bx + 5 * math.cos(a), y0=by + 5 * math.sin(a), x1=z['x'] - 2, y1=z['y'] - 48, vida=1))
                parts.append(dict(t='capsula', x=piv[0] - 4, y=piv[1], vx=rnd.uniform(-2.2, -1.0), vy=rnd.uniform(-3.5, -2), chao=FRENTE + 6, vida=50, r=rnd.random()))
                acerta(z)
                if tor['calor'] >= 1: tor['frio'] = True
        ta, _ = arma(tor['ang'], tor['calor'], coice)
        def des_t(ta=ta):
            im.alpha_composite(base, (piv[0] - D.PIVO[0], piv[1] - D.PIVO[1])); im.alpha_composite(ta, (piv[0] - D.PIVO[0], piv[1] - D.PIVO[1]))
            if tor['calor'] > .4:
                a = math.radians(tor['ang']); gx, gy = piv[0] + 36 * math.cos(a), piv[1] + 36 * math.sin(a)
                dg.ellipse([gx - 9, gy - 6, gx + 9, gy + 6], fill=(255, 90, 40, int(110 * tor['calor'])))
        desenhos.append((MEIO - 30, des_t))
        # ----- arame deitado -----
        for j, (ax, ay) in enumerate(ARAME):
            est = arames[min(2, n // 34)]
            desenhos.append((ay, lambda est=est, ax=ax, ay=ay: im.alpha_composite(est, (ax, ay - 34))))
        # ----- zumbis -----
        for z in zs:
            if z['ar']:                                    # voando com a explosão
                z['x'] += z['vx']; z['y2'] += z['vy']; z['vy'] += .75; z['rot'] += z['vr']
                if z['y2'] >= z['y']: z['y2'] = z['y']; z['ar'] = False; z['caido'] = 1; z['vida'] = 0; z['rot'] = 90
            elif z['vida'] > 0:
                no_arame = any(ax - 6 < z['x'] < ax + 150 and abs((ay - 3) - z['y']) < 6 for ax, ay in ARAME)
                v = (2.3 if z['tipo'] == 'corredor' else 1.5) * (.34 if no_arame else 1)
                if z['x'] > MURO_X + 46: z['x'] -= v
                z['fase'] = (z['fase'] + max(v, .7) / 15.0) % 1.0
                if no_arame and n % 9 == 0: acerta(z, 0)
            elif z['caido']: z['caido'] += 1
            if z['caido'] > 26:                            # some e volta a entrar pela direita (a horda não para)
                z.update(x=VW + rnd.uniform(-10, 90), vida=20 if z['tipo'] == 'comum' else 14, caido=0, rot=0.0, ar=False, bate=0); z.pop('y2', None)
            if z['x'] > VW + 60: continue
            def des_z(z=z):
                img = zum[(z['tipo'], int(z['fase'] * 8) % 8)]
                if z['bate']:
                    a = np.array(img); a[..., :3] = (a[..., :3].astype(np.int16) * .35 + 255 * .65).astype(np.uint8); img = Image.fromarray(a, 'RGBA'); z['bate'] -= 1
                yy = z.get('y2', z['y']) if z['ar'] else z['y']
                if z['ar'] or z['caido']:
                    rot = z['rot'] if z['ar'] else min(90, z['caido'] * 22)
                    lado = Image.new('RGBA', (240, 240), (0, 0, 0, 0)); lado.alpha_composite(img, (int(120 - ZPE[0]), int(120 - ZPE[1] + 30)))
                    lado = lado.rotate(-rot, Image.NEAREST, center=(120, 120 - 0))
                    if z['caido'] > 14: aa = np.array(lado); aa[..., 3] = (aa[..., 3] * max(0, 1 - (z['caido'] - 14) / 12.0)).astype(np.uint8); lado = Image.fromarray(aa, 'RGBA')
                    im.alpha_composite(lado, (int(z['x'] - 120), int(yy - 120 - (30 if z['ar'] else 6 + min(1, z['caido'] / 4.0) * 0))))
                else:
                    d.ellipse([z['x'] - 15, z['y'] - 3, z['x'] + 15, z['y'] + 3], fill=(20, 14, 34, 120))
                    im.alpha_composite(img, (int(round(z['x'] - ZPE[0])), int(round(z['y'] - ZPE[1]))))
            desenhos.append((z['y'] + .5, des_z))
        for _, f in sorted(desenhos, key=lambda p: p[0]): f()
        # ----- partículas e efeitos (por cima) -----
        vivas = []
        for p in parts:
            t = p['t']
            if t == 'clarao':
                x, y = p['x'], p['y']
                for pts_, cor in (([(x, y - 5), (x + 4, y), (x, y + 5), (x - 2, y)], (255, 190, 60)), ([(x, y - 2), (x + 13, y), (x, y + 2)], (255, 236, 150)), ([(x, y - 1), (x + 7, y), (x, y + 1)], (255, 255, 240))):
                    if 'ang' in p: pts_ = [(x + (a - x) * math.cos(p['ang']) - (b - y) * math.sin(p['ang']), y + (a - x) * math.sin(p['ang']) + (b - y) * math.cos(p['ang'])) for a, b in pts_]
                    d.polygon(pts_, fill=cor + (255,))
                dg.ellipse([x - 12, y - 10, x + 18, y + 10], fill=(255, 200, 90, 150))
            elif t == 'rastro':
                a = p['x0'] + rnd.uniform(0, max(1, (p['x1'] - p['x0']) * .5)); b = min(p['x1'], a + rnd.uniform(46, 80))
                d.line([a, p['y'], b, p['y']], fill=(255, 214, 90, 255)); d.line([b - 7, p['y'], b, p['y']], fill=(255, 255, 236, 255)); dg.line([a, p['y'], b, p['y']], fill=(255, 190, 80, 200), width=3)
            elif t == 'rastro2':
                L = math.hypot(p['x1'] - p['x0'], p['y1'] - p['y0']) or 1; ux, uy = (p['x1'] - p['x0']) / L, (p['y1'] - p['y0']) / L
                s0 = rnd.uniform(0, L * .45); s1 = min(L, s0 + rnd.uniform(50, 90))
                d.line([p['x0'] + ux * s0, p['y0'] + uy * s0, p['x0'] + ux * s1, p['y0'] + uy * s1], fill=(255, 214, 90, 255)); d.line([p['x0'] + ux * (s1 - 7), p['y0'] + uy * (s1 - 7), p['x0'] + ux * s1, p['y0'] + uy * s1], fill=(255, 255, 236, 255))
                dg.line([p['x0'] + ux * s0, p['y0'] + uy * s0, p['x0'] + ux * s1, p['y0'] + uy * s1], fill=(255, 190, 80, 200), width=3)
            elif t in ('capsula', 'mag', 'granada'):
                p['x'] += p['vx']; p['y'] += p['vy']; p['vy'] += .8; p['r'] += .35
                if p['y'] >= p['chao']:
                    if t == 'granada': p['vida'] = 0
                    p['y'] = p['chao']; p['vy'] = -p['vy'] * .35 if abs(p['vy']) > 2 else 0; p['vx'] *= .45
                x, y = int(p['x']), int(p['y'])
                if t == 'capsula':
                    deitada = int(p['r'] * 2) % 2 == 0 or p['vy'] == 0
                    d.rectangle([x, y - (1 if deitada else 3), x + (2 if deitada else 0), y - 1], fill=(214, 164, 48, 255)); d.point((x, y - 1), fill=(255, 236, 150, 255))
                elif t == 'mag': d.rectangle([x - 2, y - 7, x + 2, y - 1], fill=(48, 51, 63, 255), outline=S.CONTORNO + (255,)); d.line([x - 1, y - 6, x - 1, y - 2], fill=(86, 91, 110, 255))
                else:
                    d.ellipse([x - 3, y - 4, x + 3, y + 2], fill=(51, 73, 46, 255), outline=S.CONTORNO + (255,)); d.point((x - 1, y - 2), fill=(134, 168, 108, 255))
                    if p['vida'] <= 1:                     # explode: clarão, anel, fumaça e os zumbis de perto voam
                        parts.append(dict(t='explosao', x=p['x'], y=p['chao'] - 6, vida=13, i=0))
                        for z in zs:
                            if z['vida'] > 0 and abs(z['x'] - p['x']) < 78:
                                z['ar'] = True; z['y2'] = z['y'] - 4; z['vx'] = (1 if z['x'] >= p['x'] else -1) * rnd.uniform(2.5, 5.5); z['vy'] = rnd.uniform(-9.5, -6.5); z['vr'] = rnd.choice((-1, 1)) * rnd.uniform(22, 40)
            elif t == 'explosao':
                i = p['i']; x, y = p['x'], p['y']; p['i'] += 1
                if i < 2: r = 16 + i * 12; d.ellipse([x - r, y - r * .8, x + r, y + r * .6], fill=(255, 250, 220, 255)); dg.ellipse([x - r * 2.2, y - r * 2, x + r * 2.2, y + r * 1.6], fill=(255, 210, 120, 230))
                elif i < 5:
                    r = 30 + (i - 2) * 6; d.ellipse([x - r, y - r * .8, x + r, y + r * .55], fill=(255, 150, 50, 255)); r2 = r - 9 - (i - 2) * 5
                    if r2 > 2: d.ellipse([x - r2, y - r2 * .8 - 3, x + r2, y + r2 * .5 - 3], fill=(255, 226, 120, 255))
                    dg.ellipse([x - r * 1.4, y - r * 1.3, x + r * 1.4, y + r], fill=(255, 150, 60, 90))
                for j in range(6):                           # fumaça subindo depois do fogo
                    if i >= 4:
                        fx = x + (j - 2.5) * 10 + math.sin(j * 2.1 + i * .7) * 3; fy = y - 10 - (i - 4) * 5 - (j % 3) * 7; fr_ = max(1.5, 12 - (i - 4) * 1.2 - (j % 2) * 2)
                        c = (58, 54, 74, 255) if j % 2 else (92, 88, 110, 255); d.ellipse([fx - fr_, fy - fr_, fx + fr_, fy + fr_], fill=c)
                        if i < 7 and j % 2 == 0: d.ellipse([fx - fr_ * .5, fy - fr_ * .3, fx + fr_ * .5, fy + fr_ * .6], fill=(255, 150, 60, 255))
            elif t == 'vapor':
                p['x'] += p['vx']; p['y'] += p['vy']; r = 2 + (9 - p['vida']) * .5
                c = (226, 230, 240, 255) if p['vida'] > 4 else (170, 176, 194, 255); d.ellipse([p['x'] - r, p['y'] - r, p['x'] + r, p['y'] + r], fill=c)
            elif t == 'gosma':
                p['x'] += p['vx']; p['y'] += p['vy']; p['vy'] += .5
                d.rectangle([p['x'], p['y'], p['x'] + 1, p['y'] + 1], fill=(150, 220, 90, 255))
            p['vida'] -= 1
            if p['vida'] > 0: vivas.append(p)
        parts = vivas + [p for p in parts if p not in vivas and p.get('vida', 0) > 0]
        # brilho: soma uma cópia borrada das luzes
        luz = glow.filter(ImageFilter.GaussianBlur(3.2)); rgb = Image.new('RGB', (VW, VH), (0, 0, 0)); rgb.paste(luz.convert('RGB'), mask=luz.split()[3])
        fim = ImageChops.add(im.convert('RGB'), rgb).crop((0, 0, 600, VH)).resize((600 * k, VH * k), Image.NEAREST)
        quadros.append(fim)
    salva_gif(quadros, saida)
    quadros[int(sys.argv[4]) if len(sys.argv) > 4 else 20].save(saida.replace('.gif', '.png'))
    return quadros

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 84)
