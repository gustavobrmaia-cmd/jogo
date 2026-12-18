# -*- coding: utf-8 -*-
# monta uma folha de conferência: python3 folha.py saida.png k colunas "pose:f,pose:f,..."
import sys
from soldado import *
def folha(lista, k=3, col=7, lw=100, x0=16, fundo=(126, 140, 150, 255)):
    lin = (len(lista) + col - 1) // col
    fo = Image.new('RGBA', (col * lw * k, lin * H * k), fundo)
    for i, (p, f) in enumerate(lista):
        im = soldado(p, f).crop((x0, 0, x0 + lw, H)).resize((lw * k, H * k), Image.NEAREST)
        fo.alpha_composite(im, ((i % col) * lw * k, (i // col) * H * k))
    return fo
if __name__ == '__main__':
    lista = [(a.split(':')[0], float(a.split(':')[1])) for a in sys.argv[4].split(',')]
    folha(lista, int(sys.argv[2]), int(sys.argv[3])).save(sys.argv[1])
