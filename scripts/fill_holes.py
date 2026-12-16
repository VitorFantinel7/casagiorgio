"""Fecha buracos internos da máscara alfa (glacê escorrendo vira 'furo' no recorte)."""
import sys, numpy as np
from PIL import Image
from collections import deque
for p in sys.argv[1:]:
    im = Image.open(p).convert('RGBA'); a = np.array(im)
    t = a[..., 3] < 128; h, w = t.shape; seen = np.zeros_like(t); q = deque()
    for y in range(h):
        for x in (0, w - 1):
            if t[y, x] and not seen[y, x]: seen[y, x] = 1; q.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if t[y, x] and not seen[y, x]: seen[y, x] = 1; q.append((y, x))
    while q:
        y, x = q.popleft()
        for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
            ny, nx = y + dy, x + dx
            if 0 <= ny < h and 0 <= nx < w and t[ny, nx] and not seen[ny, nx]: seen[ny, nx] = 1; q.append((ny, nx))
    holes = t & ~seen.astype(bool); a[holes, 3] = 255
    Image.fromarray(a).save(p); print(p, int(holes.sum()), 'px preenchidos')
