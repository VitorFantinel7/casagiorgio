// Etapa 3: gera AVIF/WebP/JPEG responsivos + manifesto data/images.json.
// Fonte por item: assets/work/upscaled (se existir) senao assets/work/crops.
// Nunca gera largura maior que a fonte (sem ampliacao extra).
import sharp from 'sharp'; import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync('scripts/crops.json','utf8'));
const TARGET = [640, 1280, 1920, 2560];
fs.mkdirSync('assets/img', { recursive: true });
const warm = img => img
  .recomb([[1.03,0.01,0],[0,1.0,0],[0,0,0.95]])   // temperatura levemente quente
  .modulate({ saturation: 0.96 })
  .linear(0.96, 6);                                // contraste suave
const manifest = {};
for (const it of cfg.items) {
  if (it.circle) continue;
  const up = `assets/work/upscaled/${it.id}.png`, cr = `assets/work/crops/${it.id}.png`;
  const src = fs.existsSync(up) ? up : cr;
  const { width: w, height: h } = await sharp(src).metadata();
  let widths = TARGET.filter(t => t <= w); if (!widths.length || widths.at(-1) < w * 0.9) widths.push(w);
  widths = [...new Set(widths)];
  for (const tw of widths) {
    const base = warm(sharp(src).resize({ width: tw, kernel: 'lanczos3', withoutEnlargement: true }));
    await base.clone().avif({ quality: 52, effort: 6 }).toFile(`assets/img/${it.id}-${tw}.avif`);
    await base.clone().webp({ quality: 78 }).toFile(`assets/img/${it.id}-${tw}.webp`);
    await base.clone().jpeg({ quality: 80, mozjpeg: true, progressive: true }).toFile(`assets/img/${it.id}-${tw}.jpg`);
  }
  manifest[it.id] = { w, h, widths, focal: it.focal, alt: it.alt };
  console.log(it.id, w + 'x' + h, widths.join(','));
}
// Recortes sem fundo (rembg) em assets/work/cutouts: AVIF/WebP com alfa + PNG de fallback
if (fs.existsSync('assets/work/cutouts')) for (const f of fs.readdirSync('assets/work/cutouts').filter(f => f.endsWith('.png'))) {
  const base = f.replace('.png', ''), id = base + '-cut', src = 'assets/work/cutouts/' + f;
  const { width: w, height: h } = await sharp(src).metadata();
  let widths = [320, 640].filter(t => t <= w); if (!widths.length || widths.at(-1) < w * 0.9) widths.push(w);
  for (const tw of widths) {
    const b = warm(sharp(src).resize({ width: tw, kernel: 'lanczos3' }));
    await b.clone().avif({ quality: 55, effort: 6 }).toFile(`assets/img/${id}-${tw}.avif`);
    await b.clone().webp({ quality: 82, alphaQuality: 90 }).toFile(`assets/img/${id}-${tw}.webp`);
    await b.clone().png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(`assets/img/${id}-${tw}.png`);
  }
  const it = cfg.items.find(i => i.id === base);
  manifest[id] = { w, h, widths, focal: '50% 50%', alt: it?.alt ?? '', alpha: true };
  console.log(id, w + 'x' + h, widths.join(','));
}
// Logo: selo circular com fundo transparente + favicons
const logo = cfg.items.find(i => i.circle);
const L = 512, mask = Buffer.from(`<svg width="${L}" height="${L}"><circle cx="${L/2}" cy="${L/2}" r="${L/2-2}" fill="#fff"/></svg>`);
const lsrc = `assets/work/crops/${logo.id}.png`; // logo: Lanczos (Real-ESRGAN deforma o texto pequeno)
const selo = await sharp(lsrc).resize(L, L, { kernel: 'lanczos3' }).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
await sharp(selo).toFile('assets/img/logo-selo-512.png');
await sharp(selo).resize(256).webp({ quality: 90 }).toFile('assets/img/logo-selo-256.webp');
await sharp(selo).resize(128).webp({ quality: 90 }).toFile('assets/img/logo-selo-128.webp');
await sharp(selo).resize(96).webp({ quality: 90 }).toFile('assets/img/logo-selo-96.webp');
await sharp(selo).resize(256).png().toFile('assets/img/logo-selo-256.png');
await sharp(selo).resize(180).flatten({ background: '#f6efe4' }).png().toFile('assets/apple-touch-icon.png');
await sharp(selo).resize(48).png().toFile('assets/favicon-48.png');
await sharp(selo).resize(192).png().toFile('assets/icon-192.png');
// Open Graph 1200x630: creme + foto + selo
const og = await sharp(`assets/img/cookies-bandeja-1040.jpg`).resize(560, 630, { fit: 'cover' }).toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#f6efe4' } })
  .composite([{ input: og, left: 640, top: 0 }, { input: await sharp(selo).resize(300).toBuffer(), left: 170, top: 165 }])
  .jpeg({ quality: 84, mozjpeg: true }).toFile('assets/og-image.jpg');
fs.writeFileSync('data/images.json', JSON.stringify(manifest, null, 2));
