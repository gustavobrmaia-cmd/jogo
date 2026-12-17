# Junta todos os desenhos em folhas (atlas) e escreve o índice js/jogo/arte/atlas.js.
# Uso: python3 ferramentas/arte/atlas.py            (gera img/atlas*.png, img/cena/*.png e o índice)
import sys, os, json
import zumbis as Z, tropas as S, maquinas as M, cenario as CE, fortaleza as F
from base import *
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
Q = {}   # nome -> (imagem, ancora)
def poe(nome, im, anc=None, luz=True):
    if hasattr(im, 'img'): im = im.img()
    if luz: im = ilumina(im)
    bb = im.getbbox()
    if anc is None: anc = ((bb[0] + bb[2]) / 2.0, bb[3])
    Q[nome] = (im.crop(bb), (int(round(anc[0] - bb[0])), int(round(anc[1] - bb[1]))))
def poeT(nome, par, luz=True, esp=False):  # par = (Tela, ancora lógica)
    T, a = par; k = getattr(T, 'k', 1); im = T.img(); anc = (a[0] * k, a[1] * k)
    if esp: im = im.transpose(Image.FLIP_LEFT_RIGHT); anc = (im.width - anc[0], anc[1])
    poe(nome, im, anc, luz)

def volume(im, dx=18, dy=46):
    """Dá profundidade a um muro: a face de frente ganha um corpo que vai até o fundo da rua (para cima e para a direita),
    com a lateral na sombra, o tampo claro e contorno escuro. Assim o muro atravessa as duas fileiras em vez de parecer um poste."""
    import numpy as np
    a = np.array(im.convert("RGBA")); h, w = a.shape[:2]; out = np.zeros((h + dy, w + dx, 4), dtype=np.uint8)
    op = a[:, :, 3] > 0; media = a[op][:, :3].astype(float).mean(axis=0)
    noite = np.array([24, 12, 48.0]); lado = media * .5 + noite * .5; lado2 = media * .4 + noite * .6; topo = np.minimum(255, media * .86 + np.array([255, 190, 150]) * .2); topo2 = topo * .82
    primeiro = op & ~np.roll(op, 1, axis=0); primeiro[0] = op[0]; y0 = int(np.argmax(op.any(axis=1))); primeiro[y0 + 14:] = False
    tampo = primeiro | np.roll(primeiro, 1, axis=0); tampo &= op
    linhas = np.zeros_like(op); linhas[::9] = True   # juntas horizontais na lateral
    for i in range(dy, 0, -1):
        ox = int(round(dx * i / dy)); oy = dy - i; reg = out[oy:oy + h, ox:ox + w]
        reg[op] = np.append(lado, 255).astype(np.uint8); reg[op & linhas] = np.append(lado2, 255).astype(np.uint8)
        reg[tampo] = np.append(topo2 if i % 11 == 0 else topo, 255).astype(np.uint8)
    cheio = out[:, :, 3] > 0; borda = cheio & ~(np.roll(cheio, 1, 0) & np.roll(cheio, -1, 0) & np.roll(cheio, 1, 1) & np.roll(cheio, -1, 1))
    out[borda] = np.array([20, 10, 40, 255], dtype=np.uint8)
    reg = out[dy:dy + h, 0:w]; reg[op] = a[op]
    return Image.fromarray(out, "RGBA")
def poeMuro(nome, par, dx=18, dy=46):
    T, a = par; k = getattr(T, 'k', 1); im = ilumina(T.img()); bb = im.getbbox(); im = im.crop(bb); anc = (a[0] * k - bb[0], a[1] * k - bb[1])
    v = volume(im, dx, dy); Q[nome] = (v, (int(round(anc[0])), int(round(anc[1] + dy))))

def tudo():
    zs = Z.ler_zumbis()
    for z in zs:
        grande = z['comp'] in ('chefe', 'gigante'); n = 4 if grande else 6
        for i in range(n): im, a = Z.quadro(z, i / float(n), False); bb = im.getbbox(); Q['%s_a%d' % (z['id'], i)] = (im.crop(bb), (a[0] - bb[0], a[1] - bb[1]))
        for i, (f, b) in enumerate(((.1, True), (.35, False))): im, a = Z.quadro(z, f, b); bb = im.getbbox(); Q['%s_b%d' % (z['id'], i)] = (im.crop(bb), (a[0] - bb[0], a[1] - bb[1]))
    for id in S.SOLDADOS:
        for pose, suf in (('mira', 'm'), ('tiro', 't'), ('recarga', 'r')): im, a = S.quadro(id, pose); bb = im.getbbox(); Q['s_%s_%s' % (id, suf)] = (im.crop(bb), (a[0] - bb[0], a[1] - bb[1]))
        for i in range(6): im, a = S.quadro(id, 'anda', i / 6.0); bb = im.getbbox(); Q['s_%s_a%d' % (id, i)] = (im.crop(bb), (a[0] - bb[0], a[1] - bb[1]))
    for nome, fn in (('jipe', M.jipe), ('misseis', M.caminhao), ('blindado', M.blindado)):
        for i in (0, 1): poeT('v_%s_%d' % (nome, i), fn(bool(i)))
    for i in (0, 1): poe('v_tanque_%d' % i, tanque(bool(i)), (84 * 1.68, 67 * 1.68)); poe('d_torreta_%d' % i, ninho(bool(i)), (48 * 1.5, 59 * 1.5))
    poe('d_arame', arame(5)); poe('d_minas', mina()); poeT('d_reforco', M.reforco()); poe('sacos', sacos()); poe('barreira', barreira(2)); poe('carro', carro())
    for tp in (1, 2, 3):
        for d in (0, 1, 2): poeMuro('muro%d_%d' % (tp, d), M.muro(tp, d))
        poeMuro('entulho%d' % tp, M.entulho(tp), 18, 46)
    for i in range(8): poeT('fab_%d' % i, F.fabrica(i / 8.0))
    poeT('fab_q', F.fabrica(0, True)); poeT('fab_vaga', F.fab_vaga())
    for i in (0, 1): poeT('b_morteiro_%d' % i, F.morteiro(bool(i)))
    for nome, fn in (('b_qg', F.qg), ('b_torre', F.torre), ('b_tenda', F.tenda), ('b_caixas', F.caixas), ('b_holofote', F.holofote), ('b_gerador', F.gerador), ('b_antena', F.antena)): poeT(nome, fn())
    for i in (0, 1): poeT('heli_%d' % i, M.helicoptero(i))
    for nome, fn in (('bombardeiro', M.bombardeiro), ('bomba', M.bomba), ('obus', M.obus), ('missil', M.missil), ('foguete', M.foguete), ('granada', M.granada), ('cuspe', M.cuspe), ('poca', M.poca), ('buraco', M.buraco)): poeT(nome, fn(), luz=nome in ('bombardeiro',))
    poeT('caixa_p', M.caixa_sup(True)); poeT('caixa', M.caixa_sup(False))
    for i in range(7): poeT('exp_%d' % i, M.explosao_q(.04 + i * .15), luz=False)
    for i in range(4): poeT('fum_%d' % i, M.fumaca_q(.08 + i * .22), luz=False)
    for i in range(4): poeT('gos_%d' % i, M.gosma_q(.08 + i * .24), luz=False)
    return zs

def empacota(LADO=2048):
    nomes = sorted(Q, key=lambda n: (-Q[n][0].height, -Q[n][0].width)); folhas = []; idx = {}; vistos = {}
    x = y = lin = 0; fo = Image.new("RGBA", (LADO, LADO))
    for n in nomes:
        im, a = Q[n]; ch = (im.size, im.tobytes())
        if ch in vistos: f, px_, py_ = vistos[ch]; idx[n] = [f, px_, py_, im.width, im.height, a[0], a[1]]; continue
        if x + im.width + 1 > LADO: x = 0; y += lin + 1; lin = 0
        if y + im.height + 1 > LADO: folhas.append(fo); fo = Image.new("RGBA", (LADO, LADO)); x = y = lin = 0
        fo.alpha_composite(im, (x, y)); idx[n] = [len(folhas), x, y, im.width, im.height, a[0], a[1]]; vistos[ch] = (len(folhas), x, y); x += im.width + 1; lin = max(lin, im.height)
    folhas.append(fo); return folhas, idx

if __name__ == "__main__":
    zs = tudo(); folhas, idx = empacota(); os.makedirs(os.path.join(RAIZ, "img"), exist_ok=True); arqs = []
    for i, f in enumerate(folhas):
        bb = f.getbbox(); f = f.crop((0, 0, bb[2], bb[3])); p = os.path.join(RAIZ, "img", "atlas%d.png" % i)
        q = f.quantize(256, method=2, dither=Image.NONE) if '--cores' in sys.argv else f; q.save(p, optimize=True); arqs.append("img/atlas%d.png" % i); print(p, f.size, os.path.getsize(p) // 1024, "KB")
    _, cones = CE.gerar(os.path.join(RAIZ, "img", "cena")); F.bunker(CE.SUBH).save(os.path.join(RAIZ, "img", "cena", "bunker.png"), optimize=True)
    js = "\"use strict\";\n// GERADO por ferramentas/arte/atlas.py — não editar à mão.\n// q[nome] = [folha, x, y, largura, altura, âncoraX, âncoraY] (âncora = pé do desenho)\n"
    js += "const ATLAS = {\n  folhas: %s,\n  cena: { ceu: %d, rua: %d, sub: %d, piso: %d, bunker: 150, postes: %s },\n  q: %s\n};\n" % (json.dumps(arqs), CE.CH + 2, CE.RUA, CE.SUBH, CE.RUA + CE.SUBH - 12, json.dumps([[int(a), int(b)] for a, b in cones]), json.dumps(idx, separators=(',', ':')))
    open(os.path.join(RAIZ, "js", "jogo", "arte", "atlas.js"), "w", encoding="utf8").write(js); print(len(idx), "quadros;", "atlas.js", len(js) // 1024, "KB")
