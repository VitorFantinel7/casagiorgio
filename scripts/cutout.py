"""Remove o fundo das fotos de produto (rembg, modelo isnet-general-use). Uso:
python -I scripts/cutout.py <dir_entrada> <dir_saida> id1 id2 ..."""
import sys, os
from PIL import Image
from rembg import remove, new_session
s = new_session('isnet-general-use')
src, dst = sys.argv[1], sys.argv[2]
for i in sys.argv[3:]:
    im = Image.open(os.path.join(src, i + '.png')).convert('RGB')
    out = remove(im, session=s, post_process_mask=True)
    out = out.crop(out.getbbox())
    out.save(os.path.join(dst, i + '.png')); print(i, out.size)
