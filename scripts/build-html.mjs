// Gera index.html a partir de scripts/index.template.html, inserindo <picture> com as larguras reais.
import fs from 'node:fs';
import { pictureHTML } from '../js/picture.js';
const m = JSON.parse(fs.readFileSync('data/images.json', 'utf8'));
let html = fs.readFileSync('scripts/index.template.html', 'utf8');
html = html.replace(/<!--pic:([\w-]+)\|([^|]*)\|(\w+)-->/g, (_, id, sizes, loading) => {
  if (!m[id]) throw new Error('imagem ausente no manifesto: ' + id);
  return pictureHTML(id, m[id], { sizes, loading });
});
html = html.replace(/<!--preload:([\w-]+)\|([^>]*)-->/g, (_, id, sizes) =>
  `<link rel="preload" as="image" type="image/avif" imagesrcset="${m[id].widths.map(w => `assets/img/${id}-${w}.avif ${w}w`).join(', ')}" imagesizes="${sizes}" fetchpriority="high">`);
const frag = fs.readFileSync('scripts/selo.svgfrag', 'utf8');
const end = frag.indexOf('</defs>') + 7;
html = html.replace('<!--selo-->', frag.slice(0, end) + `\n  <symbol id="selo" viewBox="0 0 400 400">${frag.slice(end)}</symbol>`);
fs.writeFileSync('index.html', html);
console.log('index.html gerado');
