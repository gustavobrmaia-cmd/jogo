# python3 ferramentas/arte/desenha.py  -> img/atlas.png (carros, gente, objetos, efeitos), img/cidade.png (prédios e ruas)
# e js/jogo/arte/atlas.js (onde está cada desenho: nome: [folha, x, y, largura, altura]). Nunca edite os PNG à mão.
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import carros, coisas, cidade, icones
from pincel import empacota
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'); os.makedirs(R + '/img', exist_ok=True); os.makedirs(R + '/js/jogo/arte', exist_ok=True)
pos = {}; lat = {}
def lateral(q, x, y, w, h):   # cor média de cada altura da fachada, do chão para cima: pinta a lateral do prédio que dá para o cruzamento
    r = []
    for v in range(h - 1, -1, -1):
        px = [q.getpixel((x + u, y + v)) for u in range(2, w, 3)]; r.append('#%02x%02x%02x' % tuple(round(sum(p[c] for p in px) / len(px) * 0.62) for c in range(3)))
    return r
for n, (arq, pecas, larg) in enumerate((('atlas', {**carros.todos(), **coisas.todos(), **icones.todos()}, 400), ('cidade', cidade.todos(), 645))):
    img, p = empacota(pecas, larg)
    q = img.convert('RGBA'); q.save('%s/img/%s.png' % (R, arq), optimize=True)
    for k, v in p.items():
        pos[k] = [n] + v
        if k.startswith('f_') and not k.endswith('_e'): lat[k] = lateral(q, *v)
    print(arq, img.size, len(p), 'desenhos', os.path.getsize('%s/img/%s.png' % (R, arq)) // 1024, 'KB')
nf = {b: len(l) for b, l in cidade.FACH.items()}
open(R + '/js/jogo/arte/atlas.js', 'w', encoding='utf8').write('"use strict";\n// Gerado por ferramentas/arte/desenha.py. Não editar.\nconst ATLAS_ARQ = ["img/atlas.png", "img/cidade.png"];\nconst ATLAS = ' + json.dumps(pos, separators=(',', ':')) + ';\nconst PREDIOS = ' + json.dumps(nf, separators=(',', ':')) + ';   // quantas fachadas tem cada bairro\nconst LATERAIS = ' + json.dumps(lat, separators=(',', ':')) + ';   // cor da lateral de cada prédio, do chão para cima\n')
