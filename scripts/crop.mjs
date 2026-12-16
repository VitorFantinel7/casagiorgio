// Etapa 1: recorta os originais (remove interface e arte de story). Uso: node scripts/crop.mjs
import sharp from 'sharp'; import fs from 'node:fs';
const cfg = JSON.parse(fs.readFileSync('scripts/crops.json','utf8'));
for (const it of cfg.items) {
  let img = sharp('assets/originals/' + it.src);
  if (it.crop) img = img.extract(it.crop);
  await img.png().toFile(`assets/work/crops/${it.id}.png`);
  console.log('crop', it.id);
}
