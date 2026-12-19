# python3 ferramentas/gravar/folha_cenarios.py <pasta das fotos de PC> <saida.png> [pasta das fotos do celular em pé]
# Junta as fotos de ferramentas/gravar/cenarios.js numa folha só: uma fase por quadro, com o número e o nome do cenário.
# De cada foto entra só a parte da cena (céu, cidade e rua); com a pasta do celular, a vista em pé vai ao lado da de PC.
import sys, os, glob
from PIL import Image, ImageDraw, ImageFont
pc, saida = sys.argv[1], sys.argv[2]; pe = sys.argv[3] if len(sys.argv) > 3 else None
FUNDO = (14, 8, 48); AL = 232; LP = 640; LC = 168 if pe else 0; M = 8; COL = 2
def corta(arq, y0, y1, larg):
    im = Image.open(arq).convert("RGB"); im = im.crop((0, int(im.height * y0), im.width, int(im.height * y1))); return im.resize((larg, AL), Image.LANCZOS)
try: fonte = ImageFont.truetype(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "fonte", "jersey15-lat.woff2"), 24)
except Exception: fonte = ImageFont.load_default()
arqs = sorted(glob.glob(os.path.join(pc, "f*.png"))); lin = (len(arqs) + COL - 1) // COL; LQ = LP + (LC + 4 if pe else 0)
o = Image.new("RGB", (COL * LQ + (COL + 1) * M, lin * (AL + M) + M), FUNDO); d = ImageDraw.Draw(o)
for i, a in enumerate(arqs):
    x, y = M + (i % COL) * (LQ + M), M + (i // COL) * (AL + M); nome = os.path.basename(a)
    o.paste(corta(a, 0, .645, LP), (x, y))   # deitado: a cena ocupa os 64% de cima (embaixo ficam as cartas)
    if pe and os.path.exists(os.path.join(pe, nome)): o.paste(corta(os.path.join(pe, nome), .1, .66, LC), (x + LP + 4, y))
    p = nome[:-4].split("_", 1); t = "FASE %d  %s" % (int(p[0][1:]), p[1].upper()); w = d.textlength(t, font=fonte)
    d.rectangle([x, y, x + w + 14, y + 28], fill=FUNDO); d.text((x + 7, y + 2), t, fill=(255, 226, 150), font=fonte)
o.save(saida, optimize=True); print(saida, o.size, os.path.getsize(saida) // 1024, "KB")
