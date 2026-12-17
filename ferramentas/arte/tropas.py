# Os 7 soldados (cores, arma, mochila e capacete de cada carta) no estilo aprovado.
from base import *
BR = rampa(['#3a3a58', '#7c80a0', '#c4c8dc', '#eceef8', '#ffffff']); VD = hexa('#3fd07a'); LAR = rampa('#e8742c'); AZ = rampa('#4a7ad0'); AMA = rampa('#f8c832'); VM = rampa('#d8423a'); ROX = rampa('#9a5ad8')
def cano(T, x, y, w, h=3, R=ARMA): T.px(x, y, R[1], w, h); T.px(x, y, R[3], w, .6); T.px(x, y + h - .6, R[0], w, .6)

def a_metralhadora(T, ox, oy, pose):
    P(T, T.poli([(ox - 5, oy), (ox + 3, oy - 1), (ox + 3, oy + 5), (ox - 5, oy + 6)]), ARMA, nl=1); T.px(ox - 5, oy, ARMA[0], .8, 6)
    P(T, T.ret(ox + 3, oy - 2, 15, 7, 1), ARMA, nl=1, ns=1); T.px(ox + 5, oy, ARMA[0], 6, 1); T.px(ox + 13, oy - .6, ARMA[4], .7, .7); T.px(ox + 15, oy + 2.6, ARMA[4], .7, .7); T.px(ox + 6, oy - 3.6, ARMA[1], 6, 1.6); T.px(ox + 6, oy - 3.6, ARMA[3], 6, .5)
    P(T, T.ret(ox + 7, oy + 5, 9, 8, 1), escura(CAPA), nl=1, ns=1, luz=(1, -1)); T.px(ox + 7, oy + 7.6, CAPA[0], 9, .7); T.px(ox + 9, oy + 9, AMA[3], 2, 2)
    for i in range(5): T.px(ox + 9 + i * 1.3, oy + 4.2 - (i % 2) * .5, AMA[3] if i % 2 else hexa('#c88a2a'), .9, 1.5)
    cano(T, ox + 18, oy - 1, 15, 4)
    for x in range(8): T.px(ox + 19.4 + x * 1.7, oy + .4, ARMA[0], .9, 1.4)
    T.px(ox + 33, oy - .4, ARMA[2], 3, 2.8); T.px(ox + 36, oy - 1, ARMA[0], 2.4, 4); T.px(ox + 36, oy - 1, ARMA[3], 2.4, .6)
    T.cor(T.linha(ox + 28, oy + 3, ox + 24, oy + 9), ARMA[2]); T.cor(T.linha(ox + 29, oy + 3, ox + 31, oy + 9), ARMA[1])
    P(T, T.elipse(ox + 18.4, oy + 3.6, 1.8, 1.5), escura(COLETE))
    if pose == 'tiro': clarao(T, ox + 39, oy + 1, 1.4); T.px(ox + 10, oy - 7, FOGO[1], 1.4, .8); T.px(ox + 7, oy - 10, FOGO[2], 1, .7); T.px(ox + 12, oy - 11, AMA[3], 1, .7)
def a_atirador(T, ox, oy, pose):
    P(T, T.poli([(ox - 6, oy + 1), (ox + 3, oy), (ox + 3, oy + 3.6), (ox - 2, oy + 4), (ox - 6, oy + 6)]), MOCH, nl=1, ns=1); T.px(ox - 6, oy + 1, MOCH[0], .8, 5)
    cano(T, ox + 3, oy, 13, 3.6, MOCH); T.px(ox + 6, oy + 1.4, MOCH[0], 4, .7)
    cano(T, ox + 16, oy + .4, 22, 2.2); T.px(ox + 38, oy - .2, ARMA[0], 6, 3.4); T.px(ox + 38, oy - .2, ARMA[3], 6, .6); T.px(ox + 40, oy + 1, ARMA[2], .7, 1); T.px(ox + 42, oy + 1, ARMA[2], .7, 1)
    P(T, T.capsula(ox + 4, oy - 3.4, ox + 17, oy - 3.4, 1.9), ARMA, nl=1, ns=1); P(T, T.elipse(ox + 17.4, oy - 3.4, 1.6, 2.4), ARMA, nl=1); T.px(ox + 17.2, oy - 4.6, NEON3, 1, 2.4); T.px(ox + 3, oy - 4.6, hexa('#c8f4ff'), .8, 2.2)
    T.px(ox + 7, oy - 1.6, ARMA[0], 1.2, 1.6); T.px(ox + 13, oy - 1.6, ARMA[0], 1.2, 1.6); T.px(ox + 10, oy - 6, ARMA[2], 1.6, 1)
    P(T, T.poli([(ox + 4, oy + 3.6), (ox + 7, oy + 3.6), (ox + 6, oy + 8), (ox + 3, oy + 8)]), MOCH, nl=1, luz=(1, 0)); P(T, T.ret(ox + 9, oy + 3.6, 3.6, 4, .6), ARMA, nl=1)
    T.cor(T.linha(ox + 30, oy + 2.6, ox + 27, oy + 10), ARMA[2]); T.cor(T.linha(ox + 31, oy + 2.6, ox + 33, oy + 10), ARMA[1])
    P(T, T.elipse(ox + 18.4, oy + 3.6, 1.8, 1.5), escura(COLETE))
    if pose == 'tiro': clarao(T, ox + 45, oy + 1.4, 1.2); T.px(ox + 8, oy - 9, AMA[3], 1.4, .8)
def a_lancachamas(T, ox, oy, pose):
    T.cor(T.linha(ox + 2, oy + 5, ox - 5, oy + 12, 2), BOTA[2]); T.cor(T.linha(ox - 5, oy + 12, ox - 10, oy + 8, 2), BOTA[2]); T.cor(T.linha(ox + 2.6, oy + 5, ox - 4.4, oy + 12, 1), BOTA[4])
    P(T, T.ret(ox - 2, oy - 1, 16, 6.4, 2), LAR, nl=1, ns=1); T.px(ox + 2, oy + 1, LAR[0], 6, .8); T.px(ox + 10, oy, AMA[3], 2, 1.6); T.px(ox, oy - 2.6, ARMA[1], 5, 1.6)
    P(T, T.ret(ox + 5, oy + 5, 4, 5, 1), ARMA, nl=1); cano(T, ox + 14, oy, 14, 3.4); cano(T, ox + 14, oy + 3.6, 10, 1.6, LAR)
    P(T, T.poli([(ox + 28, oy - 1.4), (ox + 34, oy - 2.4), (ox + 34, oy + 5), (ox + 28, oy + 4.4)]), ARMA, nl=1, ns=1); T.px(ox + 30, oy - 2.4, ARMA[4], .7, 7)
    T.px(ox + 34.6, oy + .6, FOGO[1], 1.6, 1.6); T.px(ox + 36, oy, FOGO[2], 1, 1); T.px(ox + 34.4, oy + 1, NEON3, .8, .8)
    P(T, T.elipse(ox + 18.4, oy + 3.6, 1.8, 1.5), escura(COLETE))
    if pose == 'tiro':
        for r, c in ((1, FOGO[3]), (.74, FOGO[2]), (.5, FOGO[1]), (.26, FOGO[0])):
            T.cor(T.poli([(ox + 34, oy + 1 - 2 * r), (ox + 40, oy + 1 - 5 * r), (ox + 46, oy - 1 - 6 * r), (ox + 52, oy + 1 - 3 * r), (ox + 50 + 5 * r, oy + 1), (ox + 50, oy + 2 + 4 * r), (ox + 44, oy + 1 + 5 * r), (ox + 39, oy + 1 + 3 * r), (ox + 34, oy + 1 + 2 * r)]), c)
def a_bazuca(T, ox, oy, pose):
    y = oy - 6
    P(T, T.poli([(ox - 14, y - 2.4), (ox - 9, y - 1.4), (ox - 9, y + 4.6), (ox - 14, y + 5.6)]), escura(TQ), nl=1); T.px(ox - 14, y - 2.4, TQ[0], 1, 8)
    P(T, T.ret(ox - 9, y - 1.2, 40, 5.6, 1), TQ, nl=1, ns=1); T.manchas(T.ret(ox - 6, y, 34, 3), TQ[1], 4, 6, 1.4, 3)
    for x in (ox - 2, ox + 14, ox + 24): T.px(x, y - 1.2, TQ[0], 1.2, 5.6); T.px(x + 1.2, y - 1.2, TQ[4], .6, 5.6)
    P(T, T.poli([(ox + 31, y - 2.6), (ox + 36, y - 3.4), (ox + 36, y + 6.6), (ox + 31, y + 5.8)]), escura(TQ), nl=1, ns=1); T.px(ox + 35, y - 1, NOITE, 1.2, 5)
    P(T, T.ret(ox + 6, y - 5, 6, 4, 1), ARMA, nl=1); T.px(ox + 10.4, y - 4, NEON3, 1.2, 2); T.px(ox + 8, y - 1.4, ARMA[1], 1.4, 1)
    P(T, T.ret(ox + 4, y + 4.4, 3.4, 7, 1), ARMA, nl=1, luz=(1, 0)); P(T, T.ret(ox + 16, y + 4.4, 3.4, 6, 1), ARMA, nl=1, luz=(1, 0)); T.px(ox - 8, y + .6, AMA[3], 4, 1.2)
    if pose != 'tiro': P(T, T.poli([(ox + 36, y - 1.4), (ox + 40, y - .6), (ox + 42, y + 1.6), (ox + 40, y + 3.8), (ox + 36, y + 4.6)]), VM, nl=1, ns=1)
    else:
        clarao(T, ox + 37, y + 1.6, 1.5)
        for r, c in ((1, hexa('#c8c0d8')), (.6, FOGO[1])): T.cor(T.poli([(ox - 14, y - 1), (ox - 22 * r - 8, y - 5 * r), (ox - 26 * r - 8, y + 1.6), (ox - 22 * r - 8, y + 8 * r), (ox - 14, y + 4)]), c)
def a_medico(T, ox, oy, pose):
    P(T, T.poli([(ox - 3, oy + 1), (ox + 3, oy), (ox + 3, oy + 4), (ox - 3, oy + 5)]), BR, nl=1); P(T, T.ret(ox + 3, oy - 1, 14, 6, 1.6), BR, nl=1, ns=1); T.px(ox + 5, oy + 3.6, BR[1], 10, .7)
    t = T.ret(ox + 7, oy - 5, 7, 4.4, 1.6); T.cor(dil(t), BR[0]); T.cor(t, NEON2); T.px(ox + 8, oy - 4.4, hexa('#e0fff0'), 2, 1); T.px(ox + 11, oy - 2.4, VD, 2, 1)
    T.px(ox + 8, oy + .6, VD, 3.4, 1.2); T.px(ox + 9.1, oy - .5, VD, 1.2, 3.4)
    P(T, T.ret(ox + 4, oy + 4, 3.4, 5, 1), BR, nl=1, luz=(1, 0)); cano(T, ox + 17, oy + .4, 8, 3, BR); T.px(ox + 25, oy + 1.2, BR[4], 5, 1.2); T.px(ox + 30, oy + 1.4, NEON2, 1.4, .8)
    P(T, T.elipse(ox + 18.4, oy + 3.6, 1.8, 1.5), escura(COLETE))
    if pose == 'tiro':
        for i, (dx_, dy_) in enumerate(((33, 1.6), (36, -1), (37, 4), (40, 1), (42, -2.4))): T.px(ox + dx_, oy + dy_, NEON2 if i % 2 == 0 else hexa('#e0fff0'), 1.6 - (i % 2) * .6, 1.6 - (i % 2) * .6)
        T.px(ox + 38.4, oy - 4.6, NEON2, 1, 3.4); T.px(ox + 37.2, oy - 3.4, NEON2, 3.4, 1)
def a_granadeiro(T, ox, oy, pose):
    P(T, T.poli([(ox - 5, oy + 1), (ox + 3, oy), (ox + 3, oy + 4), (ox - 5, oy + 5.6)]), MOCH, nl=1, ns=1)
    P(T, T.ret(ox + 3, oy - 1.4, 10, 6.4, 1), ARMA, nl=1, ns=1); d = T.elipse(ox + 13, oy + 3.6, 5.4, 5.4); P(T, d, ARMA, esf=(ox + 15, oy + 1, 7))
    for a in range(6): T.px(ox + 12.6 + 3.2 * math.cos(a * pi / 3), oy + 3.2 + 3.2 * math.sin(a * pi / 3), ROX[3], 1.2, 1.2)
    T.px(ox + 12.6, oy + 3.2, ARMA[4], 1, 1)
    cano(T, ox + 18, oy - 1.6, 12, 5.6); T.px(ox + 30, oy - 2.2, ARMA[0], 2.4, 6.8); T.px(ox + 30, oy - 2.2, ARMA[3], 2.4, .6); T.px(ox + 31.4, oy - .4, NOITE, 1, 3.4)
    T.px(ox + 6, oy - 4, ARMA[1], 7, 1.6); T.px(ox + 20, oy - 3.4, ARMA[2], 1.4, 2); P(T, T.ret(ox + 21, oy + 4, 3.4, 5, 1), MOCH, nl=1, luz=(1, 0))
    if pose == 'tiro': clarao(T, ox + 33, oy + 1.2, 1.3); T.cor(T.elipse(ox + 42, oy - 4, 4.6, 3), hexa('#c8c0d8')); T.cor(T.elipse(ox + 46, oy - 7, 3, 2.2), hexa('#9a92b0'))

def c_tanques(T, by, pose):
    for x, R in ((15.6, VM), (20.6, LAR)):
        m = T.ret(x, 18 + by, 5.6, 19, 2.6); P(T, m, R, nl=1, ns=2, luz=(1, 0)); T.px(x, 23 + by, R[0], 5.6, .8); T.px(x, 32 + by, R[0], 5.6, .8); T.px(x + 1.6, 16.4 + by, ARMA[2], 2.4, 2); T.px(x + 2, 15.4 + by, ARMA[4], 1.6, 1)
    T.px(17, 26 + by, AMA[3], 3, 3); T.cor(T.poli([(17.6, 28.4 + by), (19.4, 28.4 + by), (18.5, 26.4 + by)]), NOITE); T.px(15.6, 36 + by, ARMA[1], 11, 1.6)
    for x in (20, 24.4): T.px(x, 21 + by, COLETE[0], .8, 5.4)
def c_medico(T, by, pose):
    m = T.ret(16.6, 20 + by, 10.4, 15, 2); P(T, m, BR, nl=1, ns=2, luz=(1, -1)); T.px(16.6, 25 + by, BR[1], 10.4, .7); T.px(20.4, 27 + by, VD, 3, 6.4); T.px(18.7, 28.7 + by, VD, 6.4, 3)
    P(T, T.capsula(18, 18.6 + by, 26, 18.6 + by, 2), rampa('#3fd0b0'), nl=1, ns=1); T.cor(T.linha(22, 20 + by, 19, 5 + by), ARMA[2]); T.px(18.6, 4.4 + by, NEON2, .8, .8)
def c_foguetes(T, by, pose):
    m = T.ret(17.4, 22 + by, 9.6, 14, 2); P(T, m, MOCH, nl=1, ns=2, luz=(1, -1)); T.px(17.4, 28 + by, MOCH[0], 9.6, .7)
    for i, x in enumerate((17, 20.4, 23.8)):
        P(T, T.ret(x, 11 + by + i, 2.8, 12 - i, .6), TQ, nl=1, luz=(1, 0)); P(T, T.poli([(x, 11 + by + i), (x + 2.8, 11 + by + i), (x + 1.4, 6.4 + by + i)]), VM, nl=1, luz=(1, 0))
def c_granadas(T, by, pose):
    m = T.ret(17.5, 21 + by, 9.5, 14, 2); veste(T, m, MOCH, luz=(1, -1)); T.px(17.5, 26.6 + by, MOCH[0], 9.5, .7)
    for i, (x, y) in enumerate(((19, 23), (23, 23), (19, 29), (23, 29))): P(T, T.elipse(x + .6, y + 1 + by, 1.7, 2), ROX, esf=(x + 1.4, y + by, 2.6)); T.px(x, y - 1.6 + by, ARMA[3], 1.2, 1)
    P(T, T.capsula(18.6, 19.4 + by, 26, 19.4 + by, 2.1), COLETE, nl=1, ns=1)

def h_chapeu(T, hy, CAPA):
    P(T, T.elipse(36, 8.6 + hy, 12, 2.6), CAPA, nl=1, ns=1); d = (T.elipse(36.4, 7 + hy, 7.6, 6.4) & T.fy(0, 8.4 + hy)); P(T, d, CAPA, esf=(40, 2 + hy, 9)); T.manchas(d, CAPA[1], 3, 6, 1.3, 2.4); T.px(29, 6.6 + hy, MOCH[1], 15, 1.4)
    for x, l in ((27, 3), (25, 5), (30, 2.4), (46, 3)): T.px(x, 9.6 + hy, CAPA[1], .8, l)
    T.px(31, 4 + hy, CAPA[3], 1, 2.4); T.px(33.6, 3 + hy, CAPA[1], 1, 2)
def h_medico(T, hy, CAPA):
    d = (T.elipse(36.6, 9.4 + hy, 8.4, 7.4) & T.fy(0, 10.4 + hy)) | T.ret(28.6, 8 + hy, 5, 5.4, 2); P(T, d, BR, esf=(41, 3 + hy, 10)); T.xad(T.faixa(d, -1, 1, 3) & ~T.faixa(d, -1, 1, 1), BR[1])
    T.px(28.4, 10.4 + hy, BR[0], 16.8, .9); T.px(37, 3.6 + hy, VD, 2, 5.4); T.px(35.3, 5.3 + hy, VD, 5.4, 2)
def h_mascara(T, hy, CAPA):
    d = (T.elipse(36.6, 9.4 + hy, 8.4, 7.4) & T.fy(0, 10.4 + hy)) | T.ret(28.6, 8 + hy, 5, 5.4, 2); P(T, d, CAPA, esf=(41, 3 + hy, 10)); T.px(28.4, 10.4 + hy, CAPA[0], 16.8, .9)
    v = T.ret(36.4, 10.6 + hy, 8.4, 5, 2); T.cor(dil(v), ARMA[0]); T.cor(v, hexa('#ffb040')); T.cor(T.faixa(v, 1, -1, 1), hexa('#ffe8a0')); T.px(37.4, 13.6 + hy, hexa('#c8641c'), 6, 1)
    P(T, T.ret(38, 15.6 + hy, 5.4, 3.4, 1.4), ARMA, nl=1); T.px(39.4, 16.6 + hy, ARMA[4], .7, 1.4); T.px(41, 16.6 + hy, ARMA[4], .7, 1.4)
def h_boina(T, hy, CAPA):
    d = (T.elipse(35.6, 8 + hy, 8.8, 5.6) & T.fy(0, 9.4 + hy)) | T.elipse(30.4, 8.6 + hy, 4.6, 3.6); P(T, d, CAPA, esf=(40, 3 + hy, 9)); T.px(29.4, 9 + hy, NOITE, 14.6, 1.2); T.px(40, 6 + hy, AMA[3], 2, 2); T.px(34, 2.6 + hy, CAPA[1], 1.4, 1.4)
def cores(uni, colete, capa, lenco, moch=None): return [rampa(uni), rampa(colete), rampa(capa), rampa(lenco), moch or MOCH]
SOLDADOS = {
    'fuzileiros': dict(),
    'metralhadora': dict(cores=cores('#4a8a7a', '#2c4450', '#3c7a6c', '#f0b830'), arma=a_metralhadora),
    'atiradores': dict(cores=cores('#8a9a5a', '#4a4a3a', '#7a8a4a', '#4a8ad8'), arma=a_atirador, capacete=h_chapeu),
    'lancachamas': dict(cores=cores('#c8742c', '#3a3040', '#8a4a2c', '#3a3040'), arma=a_lancachamas, costas=c_tanques, capacete=h_mascara),
    'bazuca': dict(cores=cores('#5a7ab8', '#2c3450', '#4a6aa8', '#f08a30'), arma=a_bazuca, costas=c_foguetes),
    'medicos': dict(cores=cores('#d0e4dc', '#2c8a7a', '#e8f0f0', '#3fd0b0'), arma=a_medico, costas=c_medico, capacete=h_medico),
    'granadeiros': dict(cores=cores('#5c8a48', '#3a2c4a', '#7a4ab0', '#b06ae8'), arma=a_granadeiro, costas=c_granadas, capacete=h_boina),
}
def quadro(id, pose, f=0.0):
    T_img = soldado(pose, f, 1.5, **SOLDADOS[id]); return ilumina(T_img), (int(round(30 * 1.5)), int(round(62 * 1.5)))
def quadros(id, n=6): return {'mira': [quadro(id, 'mira')], 'tiro': [quadro(id, 'tiro')], 'recarga': [quadro(id, 'recarga')], 'anda': [quadro(id, 'anda', i / float(n)) for i in range(n)]}

def folha(itens, arq, W=1180, fundo=(90, 60, 130, 255)):
    its = [s.crop(s.getbbox()) for s in itens]; x = y = 6; lin = 0; pos = []; fo = Image.new("RGBA", (W, 4000), fundo)
    for s in its:
        if x + s.width > W: x = 6; y += lin + 8; lin = 0
        pos.append((x, y)); x += s.width + 8; lin = max(lin, s.height)
    rows = {}
    for p, s in zip(pos, its): rows.setdefault(p[1], []).append(s)
    for p, s in zip(pos, its): fo.alpha_composite(s, (p[0], p[1] + max(t.height for t in rows[p[1]]) - s.height))
    fo = fo.crop((0, 0, W, y + lin + 6)); fo.convert("RGB").save(arq); return fo.size
if __name__ == "__main__":
    import sys
    its = []
    for id in SOLDADOS: its += [quadro(id, 'mira')[0], quadro(id, 'tiro')[0], quadro(id, 'anda', .2)[0]]
    print(folha(its, sys.argv[1], 1500))
