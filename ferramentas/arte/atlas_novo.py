# -*- coding: utf-8 -*-
# =========================
# FOLHAS NOVAS (estilo definitivo). Junta os desenhos novos em folhas à parte (img/atlas1.png: tropas e defesas; img/atlas2.png: zumbis) e escreve
# js/jogo/arte/atlas_novo.js, que acrescenta os quadros ao ATLAS do jogo. Rápido (segundos): não refaz a folha antiga.
# Uso: python3 ferramentas/arte/atlas_novo.py
# Quadros:
#   t_base            suporte da metralhadora automática (âncora = meio da chapa que pisa no muro)
#   t_arma_<a>_<c>    a arma em 7 inclinações (a) e 4 calores (c: 0 fria .. 3 ponta do cano em brasa); âncora = o pivô
#   t_ico             suporte + arma juntos (desenho da carta)
#   arame_0..2        arame farpado deitado ao longo da rua (inteiro, amassado, quase no fim); âncora = meio do pé
#   nv_<veículo>_r0..r3 · _c · _a   veículo em camadas: rodas/lagartas (4 fases de giro), corpo e arma (âncora = o chão no meio do veículo)
#   v_<veículo>_0     o veículo inteiro (desenho da carta)
#   nd_torreta_b · nd_torreta_a0..a3   torreta do chão: base (tripé e sacos) e a arma em 4 calores · d_torreta_0 (carta) · d_minas (mina)
#   heli_0/1 · bombardeiro · missil · foguete · obus · bomba · granada · caixa · caixa_p   apoios e projéteis (mesmos nomes de antes)
#   exps_ exp_ expg_ (explosão pequena, média, grande; âncora = o chão) · fum_ fump_ fume_ (fumaça clara, pequena, escura) · gos_ gosg_ (gosma)
#   cha_ chag_ (labareda) · po_ (poeira; âncora = o chão) · boca_ bocag_ (clarão do cano; âncora = a ponta do cano) · imp_ (impacto) · poca · cura_0
#                     efeitos (folha img/atlas3.png). As séries são numeradas a partir de 0 e a cena conta sozinha quantos quadros cada uma tem
#   muro<1..3>_<0..2> · entulho<1..3> · d_reforco   os 3 muros em 3 estados, o entulho e as chapas do reforço (muro.py; mesmos nomes de antes)
#   nb_<construção>_<pintura>   construções da base (quartel.py) nas 4 pinturas; âncora = o chão no meio. As luzes de cada uma vão em ATLAS.base
#   <zumbi>_a0.., _b0, _b1   os 35 zumbis (folha img/atlas2.png); substituem os quadros antigos de mesmo nome
#   n_<carta>_<q>     soldado no estilo definitivo (âncora = o chão entre os pés). Quadros:
#                     m0 m1 (mira, respirando) · mp (piscando) · mb1 mb2 (boca falando) · t0..t3 (tiro: coice e volta)
#                     a0..a5 (corrida) · r0..r9 (recarga; só quem recarrega) · g0..g7 (granada; só fuzileiros)
# =========================
import os, json, re
from PIL import Image
import defesas_novas as D
import soldado as S
import zumbi as Zm
import veiculo as Vc
import apoio as Ap
import efeitos as Ef
import quartel as Qt
import muro as Mu
import ninho as Ni

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
ANGS = [4, 11, 19, 27, 36, 46, 58]       # graus para baixo (a arma fica no alto do muro e mira nos zumbis lá embaixo)
CALOR = [0.0, 0.4, 0.72, 1.0]
Q = {}; QZ = {}; QE = {}; ZALT = {}; BOCA = []; SOLD = {}; VEIC = {}; APOIO = {}; LUZB = {}
# carta do jogo -> (classe em soldado.py, quais animações além de mira/tiro/corrida: r = recarga, g = granada)
SOLDADOS = {'fuzileiros': ('fuzil', 'rg'), 'atiradores': ('sniper', 'r'), 'lancachamas': ('chamas', ''), 'bazuca': ('bazuca', 'r'), 'medicos': ('medico', ''), 'granadeiros': ('granada', '')}

def poe(nome, im, anc):
    bb = im.getbbox(); Q[nome] = (im.crop(bb), (int(round(anc[0] - bb[0])), int(round(anc[1] - bb[1]))))

def tudo():
    px, py = D.PIVO
    base = D.torreta_base(); poe('t_base', base, (px, py + 25.5))
    for i, a in enumerate(ANGS):
        for j, c in enumerate(CALOR):
            im, boca = D.torreta_arma(a, c)
            poe('t_arma_%d_%d' % (i, j), im, (px, py))
            if j == 0: BOCA.append([round(boca[0] - px, 1), round(boca[1] - py, 1)])
    ico = Image.new('RGBA', base.size, (0, 0, 0, 0)); ico.alpha_composite(base); ico.alpha_composite(D.torreta_arma(8, 0)[0]); poe('t_ico', ico, (px, py + 25.5))
    for i, d in enumerate((0.0, 0.35, 0.7)):
        im = D.arame(150, d, 3); poe('arame_%d' % i, im, (75, 34))

def soldados():
    base = [('m0', 'mira', 0.0, None, False), ('m1', 'mira', 0.25, None, False), ('mp', 'mira', 0.0, None, True), ('mb1', 'mira', 0.0, 1, False), ('mb2', 'mira', 0.0, 2, False)]
    base += [('t%d' % i, 'tiro', i / 4.0 + .01, None, False) for i in range(4)]
    base += [('a%d' % i, 'corre', i / 6.0, None, False) for i in range(6)]
    extra = {'r': [('r%d' % i, 'recarga', (i + .01) / 10.0, None, False) for i in range(10)], 'g': [('g%d' % i, 'granada', (i + .01) / 8.0, None, False) for i in range(8)]}
    for carta, (classe, mais) in SOLDADOS.items():
        for nome, pose, f, boca, pisca in base + sum((extra[k] for k in mais), []):
            q = S.soldado(pose, f, classe, boca=boca, pisca=pisca, acabar=False); pts = q.pontos
            im = q.acabar(contorno=S.CONTORNO, forca_e=0, forca_d=0, contato=.5)
            poe('n_%s_%s' % (carta, nome), im, (S.CX, S.CHAO))
            if nome == 'm0':   # pontos úteis para o jogo, a partir da âncora: boca do cano, janela por onde sai a cápsula, lanterna do ombro, fundo do tubo
                SOLD[carta] = dict((k, [int(round(pts[k][0] - S.CX)), int(round(pts[k][1] - S.CHAO))]) for k in ('boca', 'janela', 'lanterna', 'cabeca', 'tras') if k in pts)

def veiculos():
    """veículos em camadas (veiculo.py), torreta do chão e mina; os pontos que o jogo usa vão em ATLAS.veiculo"""
    def pt(p, V): return [int(round(p[0] - V['CX'])), int(round(p[1] - V['CHAO']))]
    for vid, fn in Vc.VEIC.items():
        V = fn(); anc = (V['CX'], V['CHAO'])
        for i, im in enumerate(V['rodas']): poe('nv_%s_r%d' % (vid, i), im, anc)
        poe('nv_%s_c' % vid, V['corpo'], anc); poe('nv_%s_a' % vid, V['arma'], anc)
        tudo_ = Vc.junta([V['rodas'][0], V['corpo'], V['arma']], V['W'], V['H']); poe('v_%s_0' % vid, tudo_, anc)
        corpo = Vc.junta([V['rodas'][0], V['corpo']], V['W'], V['H'])
        VEIC[vid] = dict(boca=pt(V['boca'], V), coice=V['coice'], tranco=V['tranco'], alt=V['alt'], larg=int(max(V['CX'] - corpo.getbbox()[0], corpo.getbbox()[2] - V['CX'])))
        if 'tras' in V: VEIC[vid]['tras'] = pt(V['tras'], V)
    T = Vc.torreta(); anc = (T['CX'], T['CHAO'])
    poe('nd_torreta_b', T['base'], anc)
    for i, im in enumerate(T['armas']): poe('nd_torreta_a%d' % i, im, anc)
    poe('d_torreta_0', Vc.junta([T['base'], T['armas'][0]], T['W'], T['H']), anc)
    VEIC['torreta'] = dict(boca=pt(T['boca'], T), coice=2, alt=int(T['CHAO'] - T['armas'][0].getbbox()[1]))
    im, anc = Vc.mina(); poe('d_minas', im, anc)

def apoios():
    """helicóptero, bombardeiro, projéteis e caixa de suprimentos (apoio.py), com os mesmos nomes dos quadros antigos"""
    for f in (0, 1):
        h = Ap.helicoptero(f); poe('heli_%d' % f, Ap.acaba(h), (Ap.HL['CX'], Ap.HL['CHAO']))
        if f == 0: APOIO['heli'] = dict(boca=[int(round(h.boca[0] - Ap.HL['CX'])), int(round(h.boca[1] - Ap.HL['CHAO']))])   # boca da metralhadora da porta
    poe('bombardeiro', Ap.acaba(Ap.bombardeiro()), (Ap.BB['CX'], Ap.BB['CHAO']))
    for n in ('missil', 'foguete', 'obus', 'bomba', 'granada', 'caixa', 'caixa_p'):
        im, anc = getattr(Ap, n)(); poe(n, im, anc)

def bases():
    """construções da base nas 4 pinturas (quartel.py); as luzes de cada uma (iguais em todas as pinturas) vão em ATLAS.base"""
    q, lz = Qt.tudo()
    for n, (im, anc) in q.items(): poe(n, im, anc)
    LUZB.update(lz)

def muros():
    """os 3 muros (inteiro, rachado, quase caindo), o entulho de cada um e o reforço (muro.py), com os mesmos nomes dos quadros antigos"""
    for n, (im, anc) in Mu.tudo().items(): poe(n, im, anc)
    for n, (im, anc) in Ni.tudo().items(): poe(n, im, anc)   # RTS de lado: ninho dos zumbis (3 estados + murcho) e posto avançado

def efeitos():
    """explosões, fumaça, gosma, chamas, poeira, clarão de tiro e impacto (efeitos.py) numa folha só deles"""
    QE.update(Ef.tudo())

def _zumbi(i):
    Z = Zm.todos()[i]; return Z, [(nome, pose, Zm.desenhar(Z, pose, f)) for nome, pose, f in Zm.quadros(Z)]
def zumbis():
    """os 35 zumbis (zumbi.py) numa folha só deles; os nomes dos quadros são os mesmos de antes (<id>_a0.., <id>_b0, <id>_b1)"""
    from multiprocessing import Pool
    with Pool(4) as p: prontos = p.map(_zumbi, range(len(Zm.todos())), chunksize=1)
    for Z, qs in prontos:
        topo = 0; olho = None
        for nome, pose, (im, anc, ol) in qs:
            bb = im.getbbox()
            QZ[Z['id'] + '_' + nome] = (im.crop(bb), (int(round(anc[0] - bb[0])), int(round(anc[1] - bb[1]))))
            if pose == 'anda': topo = max(topo, anc[1] - bb[1]); olho = olho or ol
        ZALT[Z['id']] = [int(round(topo)), int(round(olho[0])), int(round(olho[1]))]   # altura andando (para a barra de vida não pular) e onde ficam os olhos

def paleta(fo, n=255):
    """a folha com no máximo n cores (PNG de paleta: baixa em metade do tempo). A transparência é só 0 ou 255: a cor 255 da paleta fica para ela."""
    import numpy as np
    a = np.array(fo); op = a[..., 3] > 0; cores = a[op][:, :3]; lado = int(np.ceil(np.sqrt(len(cores)))); tira = np.zeros((lado * lado, 3), np.uint8); tira[:len(cores)] = cores; tira[len(cores):] = cores[0]
    p = Image.fromarray(tira.reshape(lado, lado, 3), 'RGB').quantize(n, method=Image.MEDIANCUT, kmeans=3, dither=Image.NONE)
    idx = np.full(op.shape, 255, np.uint8); idx[op] = np.array(p).reshape(-1)[:len(cores)]; pal = np.array(p.getpalette()[:n * 3], np.uint8).reshape(-1, 3)
    print("  paleta: erro médio %.2f por canal" % np.abs(pal[idx[op]].astype(int) - cores.astype(int)).mean())
    im = Image.fromarray(idx, 'P'); im.putpalette(list(pal.reshape(-1)) + [0] * (768 - n * 3)); im.info['transparency'] = 255; return im

def empacota(Qs, L, arquivo, folha):
    nomes = sorted(Qs, key=lambda n: -Qs[n][0].height); x = y = alt = 0; pos = {}
    for n in nomes:
        im = Qs[n][0]
        if x + im.width + 1 > L: x = 0; y += alt + 1; alt = 0
        pos[n] = (x, y); x += im.width + 1; alt = max(alt, im.height)
    H = y + alt; fo = Image.new('RGBA', (L, H), (0, 0, 0, 0)); q = {}
    for n in nomes:
        im, anc = Qs[n]; fo.alpha_composite(im, pos[n]); q[n] = [folha, pos[n][0], pos[n][1], im.width, im.height, anc[0], anc[1]]
    if arquivo == "atlas2.png": fo = paleta(fo); fo.save(os.path.join(RAIZ, "img", arquivo), optimize=True, transparency=255)
    else: fo.save(os.path.join(RAIZ, "img", arquivo), optimize=True)
    print("%s: %d quadros, %dx%d" % (arquivo, len(q), L, H))
    return q

def escreve():
    q = empacota(Q, 1024, "atlas1.png", 0); q.update(empacota(QZ, 2048, "atlas2.png", 1)); q.update(empacota(QE, 1024, "atlas3.png", 2))
    js = '"use strict";\n// GERADO por ferramentas/arte/atlas_novo.py — não editar à mão. Acrescenta as folhas novas (estilo definitivo) ao ATLAS.\n'
    js += '(function() {\n  const n = ATLAS.folhas.length, q = %s;\n' % json.dumps(q, separators=(',', ':'), sort_keys=True)
    js += '  ATLAS.folhas.push("img/atlas1.png", "img/atlas2.png", "img/atlas3.png");\n  Object.keys(q).forEach(function(k) { q[k][0] += n; ATLAS.q[k] = q[k]; });\n'
    js += '  // metralhadora do muro: inclinações desenhadas (graus para baixo) e onde fica a boca do cano em cada uma (a partir do pivô)\n'
    js += '  ATLAS.torreta = { ang: %s, boca: %s };\n' % (json.dumps(ANGS), json.dumps(BOCA))
    js += '  // soldados no estilo definitivo: pontos do desenho a partir do chão entre os pés (x para a frente, y para baixo)\n'
    js += '  ATLAS.soldado = %s;\n' % json.dumps(SOLD, sort_keys=True)
    js += '  // veículos e torreta do chão: boca do cano a partir do chão no meio do veículo, quanto a arma recua no tiro (coice), quanto o corpo vai junto (tranco), altura e meia largura\n'
    js += '  ATLAS.veiculo = %s;\n' % json.dumps(VEIC, sort_keys=True)
    js += '  // apoios: boca da metralhadora da porta do helicóptero (a partir do pé do desenho)\n  ATLAS.apoio = %s;\n' % json.dumps(APOIO, sort_keys=True)
    js += '  // construções da base: luzes [x, y, raio, tipo, força] a partir do chão no meio (tipo 0 lâmpada na cor escolhida, 1 vermelha piscando, 2 janela azul, 3 verde piscando, 4 foco da torre)\n'
    js += '  ATLAS.base = %s;\n' % json.dumps(LUZB, separators=(',', ':'), sort_keys=True)
    js += '  // zumbis: [altura andando, x dos olhos, y dos olhos] a partir do chão (desenho olhando para a esquerda)\n'
    js += '  ATLAS.zumbi = %s;\n})();\n' % json.dumps(ZALT, separators=(',', ':'), sort_keys=True)
    open(os.path.join(RAIZ, "js", "jogo", "arte", "atlas_novo.js"), "w").write(js)

SEM_USO = re.compile(r'^(s_|v_.*_1$|d_torreta_1$|b_(qg|antena|torre|holofote|tenda|caixas|gerador)$)')   # desenhos antigos que o jogo não pede mais (soldados, quadro de tiro dos veículos e da torreta, prédios da base)
def enxuga():
    """tira da folha antiga (img/atlas0.png) os quadros que as folhas novas substituíram e reempacota o que sobra.
    Rodar atlas.py traz tudo de volta; rodar este arquivo depois enxuga de novo."""
    cam = os.path.join(RAIZ, "js", "jogo", "arte", "atlas.js"); t = open(cam, encoding='utf8').read()
    mq = re.search(r'q: (\{.*?\})\s*\n', t, re.S); q = json.loads(mq.group(1)); mf = re.search(r'folhas: (\[.*?\])', t); folhas = json.loads(mf.group(1))
    fica = dict((n, f) for n, f in q.items() if n not in Q and n not in QZ and n not in QE and not SEM_USO.match(n))
    if len(fica) == len(q): print("folha antiga: nada para tirar (%d quadros)" % len(q)); return
    ims = [Image.open(os.path.join(RAIZ, f)).convert('RGBA') for f in folhas]; rets = {}
    for n, f in fica.items(): rets.setdefault(tuple(f[:5]), []).append(n)                    # nomes diferentes podem apontar para o mesmo recorte
    ordem = sorted(rets, key=lambda r: (-r[4], -r[3])); L = max(1024, max(r[3] for r in ordem) + 1); x = y = alt = 0; pos = {}
    for r in ordem:
        if x + r[3] + 1 > L: x = 0; y += alt + 1; alt = 0
        pos[r] = (x, y); x += r[3] + 1; alt = max(alt, r[4])
    fo = Image.new('RGBA', (L, y + alt), (0, 0, 0, 0)); nq = {}
    for r in ordem:
        fo.paste(ims[r[0]].crop((r[1], r[2], r[1] + r[3], r[2] + r[4])), pos[r])
        for n in rets[r]: nq[n] = [0, pos[r][0], pos[r][1]] + fica[n][3:]
    for f in folhas[1:]: os.remove(os.path.join(RAIZ, f))
    fo.save(os.path.join(RAIZ, folhas[0]), optimize=True)
    t = t[:mq.start(1)] + json.dumps(nq, separators=(',', ':')) + t[mq.end(1):]; t = t.replace(mf.group(0), 'folhas: %s' % json.dumps(folhas[:1]))
    open(cam, "w", encoding='utf8').write(t)
    print("folha antiga: %d -> %d quadros, %dx%d" % (len(q), len(nq), L, y + alt))

if __name__ == '__main__':
    tudo(); soldados(); veiculos(); apoios(); bases(); muros(); efeitos(); zumbis(); escreve(); enxuga()
