# python3 gif.py <pasta de quadros> <saida.gif> <largura> <fps>  (+ folha de contato <saida>_folha.png com 6 quadros)
import sys, glob
from PIL import Image
pasta, saida, larg, fps = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
arqs = sorted(glob.glob(pasta + "/*.png")); ims = []
for a in arqs:
    im = Image.open(a).convert("RGB"); h = im.height * larg // im.width; ims.append(im.resize((larg, h), Image.LANCZOS))
pal = ims[len(ims) // 2].quantize(colors=128, method=Image.MEDIANCUT, dither=Image.NONE)
qs = [im.quantize(palette=pal, dither=Image.NONE) for im in ims]
qs[0].save(saida, save_all=True, append_images=qs[1:], duration=int(1000 / fps), loop=0, optimize=True, disposal=1)
k = [ims[i * (len(ims) - 1) // 5] for i in range(6)]; W, H = k[0].size
f = Image.new("RGB", (W * 3, H * 2))
for i, im in enumerate(k): f.paste(im, ((i % 3) * W, (i // 3) * H))
f.save(saida.replace(".gif", "_folha.png"))
import os; print(saida, len(ims), "quadros", os.path.getsize(saida) // 1024, "KB")
