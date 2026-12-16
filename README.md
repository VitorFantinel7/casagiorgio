# Casa Giorgio · Landing page

Site estático (HTML, CSS e JS puros), sem framework e sem CDN.

## Como rodar

```bash
npm install          # só para os scripts de imagem (sharp) e o Lighthouse
npx serve -l 3000 .  # abre em http://localhost:3000
```

Precisa de um servidor, porque o cardápio é carregado de `data/menu.json` via `fetch` e abrir o `index.html` direto do disco não funciona.

## Estrutura

```
index.html               gerado a partir de scripts/index.template.html (npm run html)
css/styles.css           tokens (claro/escuro), layout mobile-first, efeitos
js/config.js             NÚMERO DO WHATSAPP e chaves de storage (único lugar para trocar)
js/main.js               tema + inicialização
js/cart.js               cardápio, filtros, carrinho, validação, mensagem do WhatsApp
js/fx.js                 selo que vira porta, fitas, tampa do box, parallax, tilt (um loop rAF)
js/picture.js            gera <picture> AVIF/WebP/JPEG (usado no navegador e no build)
data/menu.json           produtos, preços e fotos
data/images.json         manifesto das imagens (gerado)
assets/originals/        imagens recebidas, intocadas
assets/work/             recortes e versões ampliadas (Real-ESRGAN)
assets/img/              imagens finais otimizadas
assets/fonts/            Cormorant Garamond e Jost em woff2 (autohospedadas)
assets/CATALOGO.md       catálogo das imagens e o que falta pedir
scripts/                 pipeline de imagens e HTML
```

## Editar

- **Selo:** desenhado em vetor em `scripts/selo.svgfrag` (reinterpretação do logo; trocar pelo vetor oficial quando chegar) e inserido no HTML no build.
- **Caixa de 4:** regra em `data/menu.json` > `caixa` (0 especiais R$ 40, 1 ou 2 R$ 50, 3 ou 4 R$ 60).
- **Preços e produtos:** `data/menu.json`. Cookie usa `combo` (a cada 3 sai por R$ 30). `preco: null` vira "Sob consulta".
- **WhatsApp:** `js/config.js` (`WHATSAPP_NUMBER`). Também aparece no schema.org do `scripts/index.template.html` (telephone) e no texto do `<noscript>`.
- **Textos da página:** edite `scripts/index.template.html` e rode `npm run html`.

## Trocar ou adicionar fotos

1. Coloque o arquivo original em `assets/originals/`.
2. Adicione ou ajuste a entrada em `scripts/crops.json` (`crop: null` se a foto já vier limpa; `focal` define o object-position).
3. Rode `npm run images` (recorta, gera AVIF/WebP/JPEG em 640/1280/1920/2560 até a largura real da foto e regera o `index.html`).
4. Recortes sem fundo (usados no hero, no montador de caixa e no cookie): `python -I scripts/cutout.py assets/work/upscaled assets/work/cutouts <ids>` e depois `python -I scripts/fill_holes.py assets/work/cutouts/*.png` (precisa de `rembg`). Revise o resultado: o brownie de caramelo e o cookie colorido não recortaram bem e ficaram de fora.
5. Se a foto tiver menos de 1600 px e precisar de ampliação, rode antes o Real-ESRGAN:
   `python -I scripts/upscale.py RealESRGAN_x4plus.pth assets/work/crops assets/work/upscaled`
   (precisa de `torch`, `spandrel`, `pillow`, `numpy` e do modelo `RealESRGAN_x4plus.pth`). Para uma foto boa, apague o arquivo dela em `assets/work/upscaled/` e o pipeline usa o recorte direto.

## Publicação

Qualquer hospedagem estática serve (Netlify, Vercel, GitHub Pages, Cloudflare Pages). Configure cache longo para `assets/` (`Cache-Control: public, max-age=31536000, immutable`). Ajuste o domínio em `canonical`, `og:url`, `og:image` e no schema.org (hoje: `casagiorgio.com.br`, provisório).
