# Os 35 zumbis: lê js/jogo/dados/zumbis.js e desenha cada um (andar, bater) no estilo aprovado.
import re, os, hashlib
from base import *
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
def ler_zumbis():
    t = open(os.path.join(RAIZ, "js", "jogo", "dados", "zumbis.js"), encoding="utf8").read(); L = []
    for m in re.finditer(r"\{ id: \"([a-z_]+)\",([^\n]*)\}", t):
        d = {"id": m.group(1)}
        for k, v in re.findall(r"(\w+): (\"[^\"]*\"|[\d.]+)", m.group(2)): d[k] = (v.strip('"') if v.startswith('"') else float(v))
        for c in ('pele', 'roupa', 'calca'):
            if c in d and len(d[c]) == 4: d[c] = '#' + ''.join(ch * 2 for ch in d[c][1:])
        L.append(d)
    return L
def pele_r(cor, f=.5):
    r = rampa('#%02x%02x%02x' % mist(hexa(cor), hexa('#6cb864'), f)); r[0] = mist(r[0], (28, 36, 64), .55); return r
def semente(s): return int(hashlib.md5(s.encode()).hexdigest()[:6], 16)
AMR = rampa('#f8c832'); ACO = rampa(['#1c2038', '#444c6c', '#7c88a8', '#b4c0d8', '#eef4ff']); BRZ = rampa(['#3a1c1c', '#7a4424', '#c07c34', '#e8b050', '#ffe490'])

def cabeca(T, hx, hy, Z, bate, bocao=False):
    jw = 1.8 if bate else 0
    P(T, T.elipse(hx + 3.4, hy + 4.6 + jw * .6, 4, 3), Z, ns=1)
    cr = P(T, T.elipse(hx, hy, 7.2, 7), Z, esf=(hx + 3.6, hy - 5, 10)); T.xad(T.faixa(cr, -1, 1, 4) & ~T.faixa(cr, -1, 1, 2), Z[1])
    P(T, T.elipse(hx - 6, hy + 1.4, 1.3, 2), escura(Z)); T.px(hx - 6.2, hy + 1, Z[0], .7, 1.2)
    T.cor(T.elipse(hx + 2.6, hy - 1.2, 3.3, 3.3) & cr, Z[0]); T.cor(T.elipse(hx + 2.6, hy - 1.2, 2.6, 2.6), OLHO); T.px(hx + 3.2, hy - 1.6, NOITE, 1.3, 1.3); T.px(hx + 1.4, hy - 2.6, hexa('#ffffff'), .7, .7)
    T.cor(T.elipse(hx + 6.2, hy - 1.8, 2, 2.2) & cr, Z[0]); T.cor(T.elipse(hx + 6.2, hy - 1.8, 1.4, 1.6) & cr, OLHO); T.px(hx + 6.4, hy - 1.6, NOITE, .7, .7)
    T.cor(T.linha(hx - .4, hy - 5, hx + 5, hy - 4.2), Z[0]); T.px(hx + 6.6, hy + 1.2, Z[0], .7, .9)
    if bocao:
        bo = T.elipse(hx + 3.6, hy + 4.4, 3.6, 3.4 + jw); T.cor(dil(bo), Z[1]); T.cor(bo, hexa('#3a0f24')); T.cor(T.elipse(hx + 3.6, hy + 5.6 + jw, 2, 1.4), hexa('#c8506a'))
        for d in (1.2, 2.8, 4.4): T.px(hx + d, hy + 1.6, OSSO, .9, 1.3)
    else:
        bo = T.poli([(hx + .4, hy + 2.6), (hx + 6.6, hy + 2), (hx + 6, hy + 5.4 + jw), (hx + 1.2, hy + 5.8 + jw)]); T.cor(dil(bo) & cr, Z[1]); T.cor(bo, hexa('#3a0f24'))
        for d in (.9, 2.2, 3.5, 4.8, 5.8): T.px(hx + d, hy + 2.6 - d * .08, OSSO, .8, 1.3)
        for d in (1.6, 3, 4.4): T.px(hx + d, hy + 4.6 + jw, OSSO, .8, 1)
        T.px(hx + 4.8, hy + 5.6 + jw, GOSMA, .7, 2.4 + (1.4 if bate else 0))
    T.px(hx - 3.6, hy + 2.6, Z[0], 3, .6)
    for d in (0, 1.2, 2.4): T.px(hx - 3.4 + d, hy + 2, Z[0], .6, 1.8)
    return cr
def cabelo(T, hx, hy, H, estilo):
    if estilo == 0: return
    hc = (T.elipse(hx - .8, hy - 1.4, 7.6, 6.6) & T.fy(0, hy - 3.2)) | T.poli([(hx - 7.6, hy - 4), (hx - 4.6, hy - 4), (hx - 5.4, hy + 3.4), (hx - 7.8, hy + 1)])
    T.cor(hc, H[1]); T.cor(T.faixa(hc, 1, -1, 1), H[3]); T.cor(T.faixa(hc, -1, 1, 1), H[0])
    for x, l in ((hx - 4, 2.4), (hx - 1, 1.6), (hx + 1.6, 2.6), (hx + 4, 1.4)): T.px(x, hy - 3.4, H[1], .8, l)
    if estilo == 2:
        for x, l in ((hx - 3, 3), (hx, 2.2), (hx + 2.6, 3.2)): T.cor(T.poli([(x, hy - 6.4), (x + 1.6, hy - 6.4), (x + 1.4, hy - 6.6 - l)]), H[1])
def chapeu(T, hx, hy, tipo, R):
    def cupula(Rc, rx=8.4, ry=6.6, aba=19, ax=-8.4):
        cp = (T.elipse(hx - .4, hy - 3, rx, ry) & T.fy(0, hy - 2.6)) | T.ret(hx + ax, hy - 3.6, aba, 1.6, .5); P(T, cp, Rc, esf=(hx + 3, hy - 9, 10)); T.px(hx + ax, hy - 2.6, Rc[0], aba, .6); return cp
    if tipo == 'capacete': cupula(AMR); T.px(hx - 1, hy - 9.4, AMR[1], 1.4, 6); T.px(hx - 5, hy - 6, AMR[4], 2, .8)
    elif tipo == 'lanterna': cupula(AMR); P(T, T.ret(hx + 4, hy - 8.4, 4, 3.6, 1), ARMA, nl=1); T.px(hx + 6.4, hy - 7.6, LAMP, 1.8, 2)
    elif tipo == 'elmo': c = cupula(CAPA, 8.2, 7, 17, -8.2); T.manchas(c & ~T.faixa(c, 0, -1, 2), CAPA[1], 4, 5, 1.2, 2.2)
    elif tipo == 'bombeiro':
        V = rampa('#e03a3a'); cupula(V, 8.4, 7, 22, -11); T.px(hx - 1, hy - 10.4, V[1], 1.6, 7); P(T, T.poli([(hx + 2, hy - 8), (hx + 7, hy - 8), (hx + 6, hy - 3.6), (hx + 3, hy - 3.6)]), AMR, nl=1)
    elif tipo == 'quepe':
        Q = rampa('#2c3c8c'); P(T, T.ret(hx - 7.6, hy - 9, 15.6, 6, 2), Q, nl=1, ns=1); T.px(hx - 7.6, hy - 4.6, NOITE, 15.6, 1.4); P(T, T.poli([(hx + 4, hy - 3.4), (hx + 11.6, hy - 2.6), (hx + 11, hy - 1.6), (hx + 4, hy - 2)]), ARMA); T.px(hx + 3, hy - 7.6, AMR[2], 2, 2.2); T.px(hx + 3.4, hy - 7.2, AMR[4], .8, .8)
    elif tipo == 'bone':
        Q = rampa(R); P(T, (T.elipse(hx - .6, hy - 3, 7.8, 6) & T.fy(0, hy - 2.8)), Q, esf=(hx + 3, hy - 8, 9)); P(T, T.poli([(hx + 4, hy - 4.2), (hx + 12.4, hy - 3), (hx + 12, hy - 1.8), (hx + 4, hy - 2.6)]), escura(Q), nl=1); T.px(hx - 1, hy - 9.2, Q[4], 1.4, 1)
    elif tipo == 'palha':
        Pl = rampa('#e8c060'); P(T, T.elipse(hx, hy - 3.4, 13, 2.4), Pl, nl=1, ns=1); cp = T.elipse(hx - .4, hy - 4, 6.4, 5.6) & T.fy(0, hy - 3.6); P(T, cp, Pl, esf=(hx + 3, hy - 9, 8)); T.xad(cp, Pl[1]); T.px(hx - 6.4, hy - 5.4, hexa('#c84a3a'), 12.4, 1.2)
        T.px(hx - 12, hy - 2.6, Pl[1], .7, 1.6); T.px(hx + 9, hy - 2.4, Pl[1], .7, 1.8)
    elif tipo == 'faixa':
        T.px(hx - 7, hy - 4.6, hexa('#f04a4a'), 14.2, 1.8); T.px(hx - 7, hy - 4.6, hexa('#ff8a7a'), 14.2, .6); T.cor(T.linha(hx - 7, hy - 3.6, hx - 11, hy - 1) | T.linha(hx - 7, hy - 3.6, hx - 10.6, hy - 5), hexa('#f04a4a'))
    elif tipo == 'gorro':
        G = rampa('#d84a3a'); cp = T.elipse(hx - .6, hy - 3.2, 7.8, 7) & T.fy(0, hy - 2.6); P(T, cp, G, esf=(hx + 3, hy - 9, 9)); T.cor(cp & T.fy(hy - 4.6, hy - 2.6), hexa('#f0f0f8')); T.cor(cp & T.fy(hy - 7.4, hy - 6.4), hexa('#f0f0f8')); P(T, T.elipse(hx - 1, hy - 10.6, 2, 2), rampa('#f0f0f8'), esf=(hx, hy - 11.6, 3))
    elif tipo == 'capacete_choque':
        cupula(rampa('#2c3550'), 8.4, 7, 17, -8.4); v = T.ret(hx + 1, hy - 3, 8, 8, 2); T.xad(v, hexa('#9adcf0')); T.cor(T.faixa(v, 1, 0, 1) | T.faixa(v, 0, 1, 1), hexa('#c8f4ff'))
    elif tipo == 'elmo_cavaleiro':
        e = T.elipse(hx, hy - .6, 8.2, 8.2) | T.ret(hx - 7, hy, 15.4, 7.6, 2); P(T, e, ACO, esf=(hx + 4, hy - 7, 12)); T.px(hx + .6, hy - 1.6, NOITE, 7.4, 1.4); T.px(hx + 3, hy - 1.6, OLHO, 1.4, 1.4); T.px(hx + 4.4, hy + 1, ACO[0], .7, 5)
        for d in (1, 2.6, 6): T.px(hx + d, hy + 2, ACO[0], .7, 3)
        P(T, T.poli([(hx - 2, hy - 8.4), (hx - 9, hy - 13), (hx - 11, hy - 6), (hx - 5, hy - 8)]), rampa('#e03a5a'), nl=1)
    elif tipo == 'escafandro':
        e = T.elipse(hx, hy - .4, 9, 9); P(T, e, BRZ, esf=(hx + 4, hy - 7, 13)); j = T.elipse(hx + 3.6, hy - .6, 4.4, 4.4); T.cor(dil(j), BRZ[0]); T.cor(j, hexa('#1c3a4a')); T.cor(T.faixa(j, 1, -1, 1), hexa('#6ac8d8'))
        T.px(hx + 2.6, hy - 1.6, OLHO, 1.6, 1.6); T.px(hx + 5.4, hy - 1.6, OLHO, 1.2, 1.4)
        for a in range(8): T.px(hx + 3.4 + 5.6 * math.cos(a * pi / 4), hy - .8 + 5.6 * math.sin(a * pi / 4), BRZ[4], .7, .7)
        P(T, T.ret(hx - 7, hy + 7, 14, 2.6, 1), BRZ, nl=1, ns=1)

def humano(z, f=0.0, bate=False, k=None):
    comp = z['comp']; k = k or 1.5 * z.get('tam', 1); T = TelaK(96, 70, k); X0 = 6; Y0 = 4
    Z = pele_r(z['pele']); R = rampa(z['roupa']); J = rampa(z.get('calca', '#3a4478')); ex = z.get('extra', ''); ch = z.get('chapeu', ''); sd = semente(z['id'])
    H = rampa(('#2a2038', '#4a2c1c', '#6a6a80', '#8a4a2c')[sd % 4]); corre = comp == 'corredor'
    by = (-1 if abs(math.cos(2 * pi * f)) < .5 else 0) + Y0; bx = 3 if bate else 0; inc = 2.4 if corre else 0
    (A1, K1), (A2, K2) = pes(26 + X0, f, 9 if corre else 6, 5 if corre else 3, 58 + Y0, 38 + Y0), pes(30 + X0, f + .5, 9 if corre else 6, 5 if corre else 3, 58 + Y0, 38 + Y0)
    x = lambda v: v + X0
    cal = sd % 3 != 0 or ch in ('bombeiro', 'quepe', 'elmo', 'elmo_cavaleiro', 'escafandro', 'capacete_choque')
    zperna(T, (x(30), 40 + by), (K2[0] + 2.4, K2[1]), A2, escura(J), cal and comp == 'blindado', .5)
    if ex == 'barril':
        Bq = rampa('#c8463a'); b = T.ret(x(13), 22 + by, 13, 17, 3); P(T, b, Bq, nl=1, ns=2, luz=(1, 0)); T.cor(b & (T.fy(26 + by, 27.4 + by) | T.fy(33 + by, 34.4 + by)), Bq[0]); T.cor(b & T.fy(28.6 + by, 32 + by), AMR[2])
        for d in range(-2, 14, 4): T.cor(T.poli([(x(13 + d), 28.6 + by), (x(15 + d), 28.6 + by), (x(17 + d), 32 + by), (x(15 + d), 32 + by)]) & b, NOITE)
        T.cor(T.linha(x(19), 22 + by, x(21), 17 + by), ARMA[3]); T.px(x(20.6), 15.6 + by, FOGO[1], 1.4, 1.4); T.px(x(21.6), 14.4 + by, FOGO[2], .8, .8)
    if ex == 'cabelo':
        for i, (dx_, l) in enumerate(((-9, 30), (-7, 34), (-5, 31), (-11, 24))): T.cor(T.linha(x(41 + dx_ + 4), 12 + by, x(41 + dx_ - 2 + math.sin(f * 2 * pi + i) * 1.6), 12 + l + by, 2), hexa('#e8e8f4') if i % 2 else hexa('#b8b8d0'))
    zbraco(T, (x(37 + inc), 25 + by), (x(45 + inc), 28.6 + by), (x(53 + bx + inc), 23 + by - bx), escura(R), escura(Z))
    if ex == 'avental' or comp == 'blindado' and False: pass
    # tronco
    m = veste(T, T.poli([(x(24), 29 + by), (x(31 + inc), 22 + by), (x(39 + inc), 24 + by), (x(38.6 + inc * .6), 32 + by), (x(35), 41 + by), (x(25), 41 + by), (x(22), 35 + by)]), R, luz=(1, -1))
    T.cor(T.linha(x(27), 29.6 + by, x(30.4), 36 + by) & m, R[1]); T.cor(T.linha(x(26), 33 + by, x(27.6), 39 + by) & m, R[1]); T.cor(T.linha(x(33), 25.6 + by, x(35.6), 29 + by) & m, R[1]); T.cor(T.linha(x(28.6), 24.6 + by, x(26), 28 + by) & m, R[3])
    if comp not in ('blindado',):
        for pts, tom in (([(25, 41), (27.4, 41), (26, 45.4)], 1), ([(29, 41), (31.6, 41), (31, 46.6)], 2), ([(33, 41), (35, 41), (34.6, 44.4)], 1)): T.cor(T.poli([(x(a), b_ + by) for a, b_ in pts]), R[tom])
    T.px(x(25), 39.2 + by, BOTA[1], 10.4, 1.6); T.px(x(25), 39.2 + by, BOTA[3], 10.4, .5); T.px(x(31), 39.2 + by, ARMA[4], 1.6, 1.6)
    cv = T.elipse(x(33.4), 32.4 + by, 3.2, 3.8) & m
    if comp == 'blindado':
        pl = T.poli([(x(26), 27 + by), (x(32 + inc), 22.6 + by), (x(39 + inc), 24.4 + by), (x(38), 33 + by), (x(34), 38 + by), (x(26), 38 + by)]) & m; P(T, pl, ACO if ch == 'elmo_cavaleiro' else BRZ, esf=(x(38), 22 + by, 18)); T.cor(T.linha(x(29), 26 + by, x(31), 37.6 + by) & pl, (ACO if ch == 'elmo_cavaleiro' else BRZ)[0])
        for a, b_ in ((27.4, 29), (27.4, 35), (36, 26.4), (35, 35)): T.px(x(a), b_ + by, (ACO if ch == 'elmo_cavaleiro' else BRZ)[4], .8, .8)
    elif ex == 'barriga':
        bg = T.elipse(x(33), 33 + by, 9, 8.4); P(T, bg, Z, esf=(x(37), 27 + by, 13)); T.xad(T.faixa(bg, -1, 1, 4), Z[1]); T.cor(T.linha(x(30), 28 + by, x(34), 34 + by) | T.linha(x(34), 34 + by, x(32), 39 + by) | T.linha(x(36), 29 + by, x(39), 35 + by), GOSMA); T.px(x(38), 34 + by, Z[0], 1.2, 1.2)
        T.cor(T.faixa(bg, 0, -1, 1) & T.fx(x(26), x(34)), R[1])
    else:
        T.cor(dil(cv) & m, R[0]); T.cor(cv, Z[2]); T.cor(T.faixa(cv, -1, 1, 1), Z[1]); T.cor(T.linha(x(31.6), 32.6 + by, x(35.4), 32 + by) & cv, Z[0])
        for xx in (32.2, 33.4, 34.6): T.px(x(xx), 31.4 + by, Z[0], .6, 2.2)
        T.xad(T.elipse(x(27), 33.4 + by, 2.2, 2.8) & m, SANG)
    T.cor(T.poli([(x(33.6 + inc), 22.6 + by), (x(39 + inc), 24 + by), (x(38.4 + inc), 26.6 + by), (x(35 + inc), 25.6 + by)]), R[3])
    if ex == 'numero': n = T.ret(x(26.6), 28 + by, 5.4, 6.4, .5) & m; T.cor(n, hexa('#f4f4ff')); T.px(x(28.6), 29 + by, NOITE, 1.2, 4.4); T.px(x(27.6), 29.6 + by, NOITE, 1.2, .8)
    if ex == 'bolsa': T.cor(T.linha(x(36), 24 + by, x(26), 38 + by, 2) & m, COURO_[1]); P(T, T.ret(x(20), 36 + by, 9, 8, 2), COURO_, nl=1, ns=1, luz=(1, -1)); T.px(x(20), 38.6 + by, COURO_[0], 9, .7); T.px(x(23.6), 40 + by, AMR[3], 1.2, 1.2); T.px(x(22), 34.6 + by, hexa('#f4f4ff'), 3, 1.8)
    if ex == 'papo': pp = T.elipse(x(40.6 + inc), 24.6 + by, 4.6, 4.4); P(T, pp, rampa('#c8e85a'), esf=(x(43 + inc), 22 + by, 6)); T.px(x(41 + inc), 23.6 + by, GOSMA, 1.6, 1.6); T.px(x(39 + inc), 26 + by, hexa('#8ab83a'), 1, 1)
    zperna(T, (x(27), 40 + by), (K1[0] + 2.4, K1[1]), A1, J, cal)
    # cabeça
    hb = by + (1 if .25 < (f % .5) < .5 else 0)   # a cabeça balança um pixel atrasada do corpo
    hx, hy = x(37.4 + inc), 14.2 + hb   # cabeça assentada em cima dos ombros (antes ficava jogada para a frente: parecia torcicolo)
    P(T, T.capsula(x(35.6 + inc), 23.6 + by, x(36.4 + inc), 20.4 + hb, 2.2, 2.0), escura(Z))
    if ch not in ('elmo_cavaleiro', 'escafandro'):
        cabeca(T, hx, hy, Z, bate, ex == 'boca')
        if not ch and ex != 'cabelo': cabelo(T, hx, hy, H, sd % 3)
        if ex == 'cabelo':
            hc = T.elipse(hx - 1, hy - 1.6, 7.8, 6.8) & T.fy(0, hy - 2.6); T.cor(hc, hexa('#e8e8f4')); T.cor(T.faixa(hc, -1, 1, 1), hexa('#b8b8d0'))
            for d in (-5, -2, 1): T.px(hx + d, hy - 3, hexa('#e8e8f4'), 1, 3 + (d % 3))
    if ch: chapeu(T, hx, hy, ch, z['roupa'])
    if ex == 'boca':
        for i, r in enumerate((6, 9.6)): a = T.elipse(hx + 9, hy + 4, r, r * 1.2) & ~T.elipse(hx + 8.4, hy + 4, r - .9, r * 1.2 - .9) & T.fx(hx + 10 + i * 2, 200); T.cor(a, NEON3 if bate else hexa('#b8d8f0'))
    # o que carrega na frente
    zbraco(T, (x(34 + inc), 26 + by), (x(41 + inc), 33 + by), (x(50 + bx + inc), 29.4 + by - bx), R, Z)
    mx, my = x(51.4 + bx + inc), 29 + by - bx
    if ex == 'porta':
        d = T.ret(mx + 1, 12 + by, 9, 44, 1); P(T, d, MAD_, nl=1, ns=2, luz=(1, 0)); T.cor(d & (T.fx(mx + 3.6, mx + 4.4) | T.fx(mx + 6.6, mx + 7.4)), MAD_[1]); P(T, T.ret(mx + 1, 20 + by, 9, 2, 0), ACO, nl=1); P(T, T.ret(mx + 1, 44 + by, 9, 2, 0), ACO, nl=1); T.px(mx + 7, 33 + by, AMR[3], 1.6, 1.6); T.px(mx + 2, 26 + by, MAD_[0], 1, 5)
    if ex == 'escudo':
        d = T.ret(mx + 1, 14 + by, 8, 40, 3); T.cor(dil(d) & ~d, hexa('#2c3550')); T.xad(d, hexa('#9adcf0')); T.xad(d, hexa('#4a6a9a'), 1); T.cor(T.faixa(d, 1, -1, 1), hexa('#e8fbff')); T.px(mx + 2, 30 + by, hexa('#2c3550'), 6, 2.4); T.px(mx + 3, 20 + by, hexa('#e8fbff'), 1, 6)
    if ex in ('pa', 'picareta'):
        T.cor(T.linha(mx - 6, my + 12, mx + 4, my - 16, 2), MAD_[2]); T.cor(T.linha(mx - 5.4, my + 12, mx + 4.6, my - 16, 1), MAD_[3])
        if ex == 'pa': P(T, T.poli([(mx + 2, my - 15), (mx + 7, my - 14), (mx + 9, my - 22), (mx + 6, my - 25), (mx + 2.6, my - 23)]), ACO, nl=1, ns=1, luz=(1, -1))
        else: P(T, T.poli([(mx - 5, my - 13), (mx + 4, my - 19), (mx + 13, my - 15), (mx + 14, my - 13.4), (mx + 4, my - 15.6), (mx - 4, my - 11)]), ACO, nl=1, ns=1)
    return T, (x(30), 62 + Y0)

def cao(z, f=0.0, bate=False, k=None):
    k = k or 1.5 * z.get('tam', 1) * 1.15; T = TelaK(90, 60, k); Fp = rampa(z['pele']); F2 = rampa(z['roupa']); lobo = z['id'] == 'z_lobo'; a = 2 * pi * f; by = round(math.sin(a) * 1.2) + 2
    def pata(hx_, fase, R):
        s = math.sin(a + fase); jx, jy = hx_ + s * 3, 44 + by; px_, py_ = hx_ + s * 8, 53 - max(0, math.cos(a + fase)) * 3
        P(T, T.capsula(hx_, 36 + by, jx, jy, 2.6, 2), R, nl=1, ns=1, luz=(1, 0)); P(T, T.capsula(jx, jy, px_, py_, 1.9, 1.5), R, nl=1, ns=1, luz=(1, 0)); P(T, T.ret(px_ - 1.4, py_ + .6, 5, 2.4, 1), R, nl=1); T.px(px_ + 2.6, py_ + 2, OSSO, .7, .9)
    pata(27, pi, escura(Fp)); pata(50, 0, escura(Fp))
    T.pinta(T.capsula(20, 30 + by, 10 - math.sin(a) * 2, 20 + by, 2.4, 1), Fp, (1, -1), 1, 1, False)
    b = T.elipse(36, 33 + by, 15, 7.4) | T.elipse(47, 31 + by, 8, 7.6); P(T, b, Fp, esf=(46, 22 + by, 22)); T.xad(T.faixa(b, -1, 1, 4) & ~T.faixa(b, -1, 1, 2), Fp[1])
    for xx in (30, 33, 36): T.cor(T.linha(xx, 29 + by, xx - 1, 37 + by) & b, Fp[1])
    pt = T.elipse(40, 34 + by, 4, 3) & b; T.cor(pt, ZPELE[2]); T.cor(dil(pt) & b & ~pt, Fp[0]); T.px(38.6, 33 + by, ZPELE[0], .6, 2.4); T.px(40.2, 33 + by, ZPELE[0], .6, 2.4)
    if lobo:
        for xx in range(26, 50, 4): T.cor(T.poli([(xx, 27 + by), (xx + 3.6, 27 + by), (xx + .6, 22.6 + by)]), Fp[3])
    else: T.px(48, 26 + by, hexa('#e03a4a'), 2, 9); T.px(48.4, 34 + by, AMR[3], 1.4, 1.6)
    pata(24, pi + .5, Fp); pata(47, .5, Fp)
    hx, hy = 59, 26 + by
    h = T.elipse(hx, hy, 6.6, 6); P(T, h, Fp, esf=(hx + 3, hy - 4, 9)); jw = 3 if bate else 1.2
    P(T, T.poli([(hx + 2, hy - 2.4), (hx + 12.6, hy - .4), (hx + 12.6, hy + 2), (hx + 2, hy + 3)]), Fp, nl=1); T.px(hx + 11.4, hy - 1, NOITE, 1.8, 1.6)
    P(T, T.poli([(hx + 1, hy + 3), (hx + 11, hy + 2.6 + jw), (hx + 10, hy + 4.4 + jw), (hx + 1, hy + 5)]), escura(Fp)); T.cor(T.poli([(hx + 3, hy + 3), (hx + 11, hy + 2.4), (hx + 10.6, hy + 2.4 + jw), (hx + 3, hy + 3.4)]), hexa('#3a0f24'))
    for d in (4, 6, 8, 10): T.px(hx + d, hy + 2.4, OSSO, .8, 1.4)
    T.px(hx + 6, hy + 3 + jw, GOSMA, .7, 2.6)
    for dx_ in (-3.4, .6): P(T, T.poli([(hx + dx_, hy - 4.4), (hx + dx_ + 3.4, hy - 4.6), (hx + dx_ + .4, hy - 10.6)]), Fp, nl=1, luz=(1, 0))
    T.cor(T.elipse(hx + 3, hy - 1.4, 2.2, 2), Fp[0]); T.cor(T.elipse(hx + 3, hy - 1.4, 1.5, 1.4), OLHO); T.px(hx + 3.2, hy - 1.8, NOITE, .8, .8)
    return T, (38, 57.4 + 0)

def rastejante(z, f=0.0, bate=False, k=None):
    k = k or 1.5 * z.get('tam', 1) * 1.1; T = TelaK(96, 50, k); Z = pele_r(z['pele']); R = rampa(z['roupa']); J = rampa(z.get('calca', '#555a6e')); a = 2 * pi * f; s = math.sin(a); gy = 44
    if z.get('extra') == 'gosma':
        g = T.elipse(22, gy, 20, 2.6); T.cor(g, hexa('#3f9a5a')); T.cor(T.faixa(g, 0, -1, 1), GOSMA); T.px(8, gy - 1, hexa('#d8ffe0'), 3, .7)
    P(T, T.capsula(26, gy - 4, 12, gy - 2.6, 2.6, 2.2), escura(J), nl=1); P(T, T.capsula(12, gy - 2.6, 3, gy - 2, 2, 1.6), escura(Z), nl=1)
    veste(T, T.capsula(28, gy - 5, 16, gy - 4 + s, 3, 2.6), J, luz=(0, -1), n=1); P(T, T.capsula(16, gy - 4 + s, 6, gy - 2.6, 2.2, 1.8), Z, nl=1); T.px(4, gy - 3.6, Z[2], 3, 2.6)
    r1 = 6 * s
    P(T, T.capsula(46, gy - 13, 52 - r1 * .5, gy - 17, 2, 1.8), escura(R)); P(T, T.capsula(52 - r1 * .5, gy - 17, 60 - r1, gy - 4, 1.8, 1.5), escura(Z))
    m = veste(T, T.poli([(26, gy - 9), (40, gy - 16), (50, gy - 14), (50, gy - 5), (40, gy - 1), (27, gy - 1)]), R, luz=(1, -1))
    for xx in (30, 35): T.cor(T.poli([(xx, gy - 1), (xx + 2, gy - 1), (xx + 1, gy + 2)]), R[1])
    T.xad(T.elipse(36, gy - 7, 3, 2.6) & m, SANG); T.cor(T.linha(42, gy - 14, 44, gy - 5) & m, R[1])
    hx, hy = 56, gy - 19 + (1 if s > 0 else 0)
    P(T, T.capsula(49, gy - 12, 53, gy - 15, 1.8, 1.6), escura(Z)); cabeca(T, hx, hy, Z, bate); cabelo(T, hx, hy, rampa('#2a2038'), semente(z['id']) % 3)
    P(T, T.capsula(44, gy - 11, 54 + r1 * .5, gy - 12, 2.2, 2), R, nl=1); fa = (54 + r1 * .5, gy - 12); mo = (64 + r1 + (2 if bate else 0), gy - 2.4 - (4 if bate else 0))
    P(T, T.capsula(fa[0], fa[1], mo[0], mo[1], 1.8, 1.5), Z, nl=1); P(T, T.elipse(mo[0] + 1, mo[1] + .6, 2.2, 1.8), Z, nl=1)
    for d in (-1, .4, 1.8): T.cor(T.linha(mo[0] + 2, mo[1] + d * .6, mo[0] + 6, mo[1] + d + .4), Z[3])
    return T, (36, gy + 2.6)
COURO_ = rampa(['#2f1a17', '#55301f', '#834c27', '#b27236', '#d99f55']); MAD_ = rampa(['#3a1c1c', '#6a3420', '#9c5828', '#c88238', '#eab060'])

def grandao(z, f=0.2, bate=False, k=None):
    tam = z.get('tam', 1.4); k = k or min(2.5, 1.5 * tam / 1.76); T = TelaK(150, 112, k); Z = pele_r(z['pele'], .35 if z['id'] != 'z_pedra' else 0); J = rampa(z.get('calca', '#2a2a4a')); R = rampa(z['roupa']); ex = z.get('extra', ''); ch = z.get('chapeu', ''); idz = z['id']; OX, OY = 8, 12
    if idz == 'z_pedra': Z = rampa(['#262a3c', '#4c5466', '#868e98', '#b8c0c0', '#e4ece4'])
    X = lambda v: v + OX; Yy = lambda v: v + OY
    (A1, K1), (A2, K2) = pes(48 + OX, f, 7, 3, 88 + OY, 66 + OY), pes(56 + OX, f + .5, 7, 3, 88 + OY, 66 + OY); sc = 1 if bate else 0
    def pernao(h, kk, a, Rr, Zr):
        veste(T, T.capsula(h[0], h[1], kk[0], kk[1], 7, 6), Rr, luz=(1, 0), n=2); P(T, T.capsula(kk[0], kk[1], a[0], a[1], 5.5, 4.5), Zr, nl=1, ns=2, luz=(1, 0))
        for d in (-4, -1.6, 1, 3.4): T.cor(T.poli([(kk[0] + d, kk[1]), (kk[0] + d + 2.4, kk[1]), (kk[0] + d + 1, kk[1] + 4 + (d % 3))]), Rr[1])
        P(T, T.ret(a[0] - 5, a[1] + 2, 14, 6, 2), Zr, nl=1, ns=1)
        for d in (2, 5, 8): T.px(a[0] - 2 + d, a[1] + 5.4, Zr[0], .6, 2.4)
    pernao((X(56), Yy(64)), K2, A2, escura(J), escura(Z))
    # braço de trás (segura cajado)
    P(T, T.capsula(X(66), Yy(34), X(82), Yy(54), 7, 6), escura(Z), nl=1, ns=2, luz=(1, -1)); P(T, T.capsula(X(82), Yy(54), X(92), Yy(70), 6, 7), escura(Z), nl=1, ns=2, luz=(1, -1)); P(T, T.elipse(X(93), Yy(73), 7, 6.4), escura(Z), esf=(X(96), Yy(68), 9))
    if ex == 'cajado':
        T.cor(T.linha(X(96), Yy(96), X(100), Yy(4), 3), MAD_[1]); T.cor(T.linha(X(97), Yy(96), X(101), Yy(4), 1), MAD_[3]); o = T.elipse(X(100.4), Yy(2), 6, 6); T.cor(dil(o), NOITE); T.cor(o, NEON1); T.cor(T.elipse(X(101.4), Yy(.6), 2.6, 2.6), hexa('#ffd0ea'))
        for a_ in range(5): T.px(X(100.4) + 9 * math.cos(a_ * 1.26), Yy(2) + 9 * math.sin(a_ * 1.26), NEON1, 1, 1)
    if idz in ('z_bruto', 'b_colosso', 'z_gigante'):
        for xx, yy in ((36, 21), (31, 28), (28, 37), (28, 47), (31, 56)): P(T, T.poli([(X(xx + 2), Yy(yy - 2)), (X(xx - 9), Yy(yy - 5)), (X(xx + 3), Yy(yy + 5))]), rampa(['#3a3048', '#7a7088', '#c8c0d8', '#ece6f4', '#ffffff']), nl=1, luz=(0, -1))
    t = T.elipse(X(52), Yy(44), 22, 24) | T.elipse(X(44), Yy(34), 16, 14); P(T, t, Z, esf=(X(64), Yy(22), 34)); T.xad(T.faixa(t, -1, 1, 7) & ~T.faixa(t, -1, 1, 4), Z[1]); T.cor(T.faixa(t, -1, 1, 4), Z[1]); T.cor(T.faixa(t, -1, 1, 2), Z[0])
    if idz == 'z_pedra':
        for a_, b_ in (((40, 26), (48, 38)), ((48, 38), (44, 50)), ((58, 30), (64, 42)), ((64, 42), (58, 56)), ((36, 42), (42, 46))): T.cor(T.linha(X(a_[0]), Yy(a_[1]), X(b_[0]), Yy(b_[1])) & t, Z[0])
        T.manchas(t & T.fy(0, Yy(40)), hexa('#5a9a4a'), 8, 6, 1.6, 3)
    else:
        for a_, b_ in (((50, 28), (60, 34)), ((60, 34), (58, 44)), ((58, 44), (66, 50)), ((44, 40), (52, 48)), ((40, 30), (44, 40))): T.cor(T.linha(X(a_[0]), Yy(a_[1]), X(b_[0]), Yy(b_[1])) & t, GOSMA)
    T.cor(T.elipse(X(62), Yy(40), 8, 5) & t, Z[3]); T.cor(T.linha(X(55), Yy(44), X(70), Yy(42)) & t, Z[1])
    # roupa do tronco
    if idz in ('z_lenhador', 'z_lutador', 'b_rainha', 'b_necro', 'b_tanque'):
        cm = T.poli([(X(30), Yy(30)), (X(46), Yy(20)), (X(62), Yy(24)), (X(74), Yy(40)), (X(73), Yy(52)), (X(33), Yy(54))]) & t
        if idz == 'z_lutador': cm = T.poli([(X(40), Yy(22)), (X(46), Yy(20)), (X(60), Yy(52)), (X(54), Yy(53))]) & t | (T.poli([(X(58), Yy(23)), (X(64), Yy(25)), (X(50), Yy(53)), (X(44), Yy(53))]) & t)
        veste(T, cm, R, luz=(1, -1), n=2)
        if idz == 'z_lenhador':
            for yy in range(22, 56, 6): T.cor(cm & T.fy(Yy(yy), Yy(yy + 1.6)), R[0])
            for xx in range(32, 76, 7): T.cor(cm & T.fx(X(xx), X(xx + 1.6)), R[0])
        if idz == 'b_tanque':
            T.manchas(cm, CAPA[1], 5, 9, 2, 4); pl = T.elipse(X(58), Yy(38), 13, 11) & t; P(T, pl, ACO, esf=(X(64), Yy(30), 16))
            for a_, b_ in ((50, 32), (66, 32), (50, 44), (66, 44)): T.px(X(a_), Yy(b_), ACO[4], 1, 1)
            P(T, T.elipse(X(48), Yy(26), 10, 7), ACO, esf=(X(52), Yy(21), 12))
        if idz == 'b_necro': T.cor(cm & T.faixa(cm, 0, 1, 2), NEON1)
        if idz == 'b_rainha': T.cor(cm & T.fy(Yy(46), Yy(49)), AMR[2]); T.xad(cm & T.fy(Yy(30), Yy(34)), R[3])
    if ex == 'avental':
        av = T.poli([(X(52), Yy(26)), (X(70), Yy(30)), (X(74), Yy(50)), (X(72), Yy(74)), (X(44), Yy(74)), (X(42), Yy(46))]); veste(T, av & (t | T.fy(Yy(50), 300)), rampa('#eef0f8'), luz=(1, -1), n=2); T.xad(T.elipse(X(60), Yy(52), 7, 8) & av, SANG); T.xad(T.elipse(X(52), Yy(66), 4, 5) & av, SANG); T.cor(T.linha(X(52), Yy(26), X(44), Yy(18), 2), rampa('#eef0f8')[1])
    sh = T.poli([(X(33), Yy(52)), (X(73), Yy(50)), (X(71), Yy(68)), (X(36), Yy(68))]) & t
    if ex != 'avental': veste(T, sh, J, luz=(1, 0), n=2); T.cor(sh & T.fy(Yy(50), Yy(53.6)), BOTA[1]); T.px(X(52), Yy(51), ARMA[4], 3, 2.6)
    if ex == 'cinto': c_ = T.poli([(X(33), Yy(50)), (X(73), Yy(48)), (X(73), Yy(55)), (X(34), Yy(57))]) & t; P(T, c_, AMR, nl=1, ns=1); P(T, T.elipse(X(60), Yy(52), 6, 5), AMR, esf=(X(62), Yy(49), 7)); T.px(X(58.6), Yy(50.6), hexa('#e03a4a'), 2.6, 2.6)
    T.cor(T.linha(X(42), Yy(24), X(54), Yy(38), 1) & t, Z[0])
    for kk in range(5): T.cor(T.linha(X(43 + kk * 2.6), Yy(27.6 + kk * 2.6), X(46 + kk * 2.6), Yy(25 + kk * 2.6)) & t, Z[0])
    pernao((X(46), Yy(64)), K1, A1, J, Z)
    # cabeça
    cx, cy = X(70), Yy(24)
    if ch == 'capuz': hd = T.elipse(cx - 3, cy, 13, 13) | T.poli([(cx - 14, cy + 6), (cx - 4, cy + 16), (cx + 4, cy + 12)]); P(T, hd, R, esf=(cx + 4, cy - 10, 18)); T.xad(T.faixa(hd, -1, 1, 5), R[0])
    c = P(T, T.elipse(cx, cy, 10.4, 10), Z, esf=(cx + 5, cy - 8, 15)); T.xad(T.faixa(c, -1, 1, 5) & ~T.faixa(c, -1, 1, 2), Z[1]); jd = 2.4 * sc
    P(T, T.poli([(cx - 6, cy + 5), (cx + 11, cy + 4), (cx + 11.6, cy + 12 + jd), (cx + 8, cy + 16 + jd), (cx - 4, cy + 16 + jd)]), Z, nl=0, ns=1); T.cor(T.poli([(cx - 3.4, cy + 7), (cx + 9.6, cy + 6.2), (cx + 9, cy + 12 + jd), (cx - 2, cy + 12.6 + jd)]), hexa('#3a0f24'))
    for xx in (-2.6, -.4, 1.8, 4, 6.2, 8): T.px(cx + xx, cy + 6.6, OSSO, 1.2, 1.8)
    T.cor(T.poli([(cx - 1.6, cy + 13 + jd), (cx + .2, cy + 13 + jd), (cx - .6, cy + 8 + jd)]), OSSO); T.cor(T.poli([(cx + 6.4, cy + 13 + jd), (cx + 8.2, cy + 13 + jd), (cx + 7.6, cy + 8 + jd)]), OSSO); T.px(cx + 3, cy + 12.4 + jd, GOSMA, .8, 5)
    T.cor(T.elipse(cx + 1, cy - 2.4, 3.6, 3.4) & c, Z[0]); T.cor(T.elipse(cx + 1, cy - 2.4, 2.8, 2.6), OLHO); T.px(cx + 1.6, cy - 2.8, NOITE, 1.4, 1.4)
    T.cor(T.elipse(cx + 7.6, cy - 3, 2.8, 2.8) & c, Z[0]); T.cor(T.elipse(cx + 7.6, cy - 3, 2, 2), OLHO); T.px(cx + 8, cy - 3.2, NOITE, 1, 1)
    T.cor(T.linha(cx - 3.4, cy - 6.6, cx + 4, cy - 5.4) | T.linha(cx + 5.4, cy - 5.4, cx + 10, cy - 6.4), Z[0])
    if ch == 'coroa':
        cr_ = T.poli([(cx - 8, cy - 7), (cx - 9, cy - 17), (cx - 5, cy - 12), (cx - 2, cy - 19), (cx + 1, cy - 12), (cx + 5, cy - 18), (cx + 7, cy - 12), (cx + 10, cy - 15), (cx + 9, cy - 6)]); P(T, cr_, AMR, nl=1, ns=1, luz=(1, -1))
        for xx, cc in ((-5, '#e03a4a'), (0, '#4ad0f0'), (5.4, '#e03a4a')): T.px(cx + xx, cy - 10, hexa(cc), 2, 2)
    elif ch == 'elmo': d = (T.elipse(cx - .6, cy - 3, 12, 10) & T.fy(0, cy - 4)) | T.ret(cx - 12.6, cy - 5, 27, 2, .6); P(T, d, CAPA, esf=(cx + 5, cy - 12, 14)); T.manchas(d & ~T.faixa(d, 0, -1, 2), CAPA[1], 5, 6, 1.6, 3); T.px(cx - 12.6, cy - 3.6, CAPA[0], 27, .8)
    elif ch == 'gorro': d = T.elipse(cx - 1, cy - 4, 11, 9.6) & T.fy(0, cy - 4); G = rampa('#d84a3a'); P(T, d, G, esf=(cx + 4, cy - 12, 13)); T.cor(d & T.fy(cy - 7, cy - 4), hexa('#f0f0f8')); P(T, T.elipse(cx - 2, cy - 14.6, 2.8, 2.8), rampa('#f0f0f8'), esf=(cx - 1, cy - 16, 4))
    elif ch != 'capuz' and idz not in ('z_pedra',):
        for d in (0, 1.6, 3.2): T.px(cx - 7 + d, cy - 9.6, Z[0], .7, 2.6)
        T.px(cx - 7.4, cy - 8.6, Z[0], 5, .7)
    # braço da frente (soca)
    om, co, pu = (X(52), Yy(32)), ((X(62), Yy(54)) if not bate else (X(70), Yy(46))), ((X(74), Yy(72)) if not bate else (X(94), Yy(50)))
    P(T, T.capsula(om[0], om[1], co[0], co[1], 9, 7.5), Z, nl=2, ns=3, luz=(1, -1)); P(T, T.capsula(co[0], co[1], pu[0], pu[1], 7, 8.5), Z, nl=2, ns=3, luz=(1, -1))
    if idz != 'z_pedra': T.cor(T.linha(om[0] - 2, om[1] + 2, (om[0] + co[0]) / 2, (om[1] + co[1]) / 2), GOSMA); T.cor(T.linha((om[0] + co[0]) / 2, (om[1] + co[1]) / 2, co[0] + 2, co[1] + 2), GOSMA)
    if idz == 'b_tanque': P(T, T.elipse(om[0] + 1, om[1] - 2, 10, 8), ACO, esf=(om[0] + 5, om[1] - 8, 12)); T.px(om[0] - 2, om[1] - 3, ACO[0], 6, .8)
    if ex == 'corrente' or idz in ('z_bruto', 'z_gigante'):
        wx_, wy_ = co[0] + (pu[0] - co[0]) * .55, co[1] + (pu[1] - co[1]) * .55; P(T, T.elipse(wx_, wy_, 7.6, 3), ARMA, nl=1, ns=1)
        for i in range(5 if ex == 'corrente' else 3): T.cor(T.elipse(wx_ - 6 - i * .6, wy_ + 4 + i * 3.2, 1.8, 2.2) & ~T.elipse(wx_ - 6 - i * .6, wy_ + 4 + i * 3.2, .9, 1.2), ARMA[3])
    fx_, fy_ = pu[0] + 2, pu[1] + 4; fi = P(T, T.elipse(fx_, fy_, 9, 8), Z, esf=(fx_ + 4, fy_ - 6, 12))
    for kk in range(4): T.cor(T.linha(fx_ + kk * 2.4, fy_ - 6 + kk * .6, fx_ + 3 + kk * 2, fy_ + 3 + kk * .4) & fi, Z[0])
    if ex == 'machado':
        T.cor(T.linha(fx_ - 6, fy_ + 10, fx_ + 12, fy_ - 34, 3), MAD_[2]); T.cor(T.linha(fx_ - 5, fy_ + 10, fx_ + 13, fy_ - 34, 1), MAD_[4])
        P(T, T.poli([(fx_ + 9, fy_ - 36), (fx_ + 24, fy_ - 40), (fx_ + 28, fy_ - 28), (fx_ + 22, fy_ - 18), (fx_ + 12, fy_ - 26)]), ACO, nl=2, ns=1, luz=(1, 0)); T.px(fx_ + 14, fy_ - 30, ACO[0], 6, .8)
    return T, (X(52), Yy(96.4))

def quadro(z, f, bate):
    c = z['comp']
    if c == 'cao': T, anc = cao(z, f, bate)
    elif c == 'rastejante': T, anc = rastejante(z, f, bate)
    elif c in ('bruto', 'gigante', 'chefe'): T, anc = grandao(z, f, bate)
    else: T, anc = humano(z, f, bate)
    im = ilumina(T.img().transpose(Image.FLIP_LEFT_RIGHT)); k = T.k
    return im, (im.width - int(round(anc[0] * k)), int(round(anc[1] * k)))
def quadros(z, n=6):
    return {'anda': [quadro(z, i / float(n), False) for i in range(n)], 'bate': [quadro(z, .1, True), quadro(z, .35, False)]}

if __name__ == "__main__":
    import sys
    Zs = ler_zumbis(); print(len(Zs), "zumbis")
    its = [quadro(z, .12 + (i % 3) * .2, i % 5 == 0)[0] for i, z in enumerate(Zs)]
    its = [s.crop(s.getbbox()) for s in its]; W = 1180; x = y = 6; lin = 0; fo = Image.new("RGBA", (W, 1400), (90, 60, 130, 255)); pos = []
    for s in its:
        if x + s.width > W: x = 6; y += lin + 8; lin = 0
        pos.append((x, y)); x += s.width + 8; lin = max(lin, s.height)
    rows = {}
    for (px_, py_), s in zip(pos, its): rows.setdefault(py_, []).append(s)
    for (px_, py_), s in zip(pos, its): fo.alpha_composite(s, (px_, py_ + max(t.height for t in rows[py_]) - s.height))
    fo = fo.crop((0, 0, W, y + lin + 6)); fo.convert("RGB").save(sys.argv[1]); print(fo.size)
