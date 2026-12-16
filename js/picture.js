// Gera <picture> com AVIF/WebP/JPEG a partir do manifesto data/images.json.
// Usado no navegador (cardápio) e no build (scripts/build-html.mjs).
export function pictureHTML(id, meta, { sizes = '100vw', loading = 'lazy', cls = '', alt } = {}) {
  if (!meta) return '';
  const set = ext => meta.widths.map(w => `assets/img/${id}-${w}.${ext} ${w}w`).join(', ');
  const fb = meta.alpha ? 'png' : 'jpg';
  const fallbackW = meta.widths.filter(w => w <= 1280).at(-1) ?? meta.widths[0];
  const top = meta.widths.at(-1);
  const h = Math.round(meta.h * top / meta.w);
  const pri = loading === 'eager' ? ' fetchpriority="high"' : '';
  const a = (alt ?? meta.alt).replace(/"/g, '&quot;');
  return `<picture${cls ? ` class="${cls}"` : ''}>` +
    `<source type="image/avif" srcset="${set('avif')}" sizes="${sizes}">` +
    `<source type="image/webp" srcset="${set('webp')}" sizes="${sizes}">` +
    `<img src="assets/img/${id}-${fallbackW}.${fb}" srcset="${set(fb)}" sizes="${sizes}" width="${top}" height="${h}" alt="${a}" style="object-position:${meta.focal}" loading="${loading}" decoding="${loading === 'eager' ? 'sync' : 'async'}"${pri}>` +
    `</picture>`;
}
