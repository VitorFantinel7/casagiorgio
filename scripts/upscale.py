"""Etapa 2 (opcional): Real-ESRGAN x4plus via spandrel, CPU.
Uso: python -I scripts/upscale.py <modelo.pth> <dir_entrada> <dir_saida>
So roda em imagens com lado maior < 1600 px."""
import sys, os, torch, numpy as np
from PIL import Image
from spandrel import ModelLoader
model = ModelLoader().load_from_file(sys.argv[1]).eval()
src, dst = sys.argv[2], sys.argv[3]
for f in sorted(os.listdir(src)):
    im = Image.open(os.path.join(src, f)).convert('RGB')
    if max(im.size) >= 1600: continue
    x = torch.from_numpy(np.asarray(im).astype('float32') / 255).permute(2, 0, 1)[None]
    with torch.no_grad(): y = model(x).clamp(0, 1)[0].permute(1, 2, 0).numpy()
    Image.fromarray((y * 255).round().astype('uint8')).save(os.path.join(dst, f))
    print('x4', f, im.size)
