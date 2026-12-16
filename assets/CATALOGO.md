# Catálogo de imagens · Casa Giorgio

Situação: recebi **4 imagens**, todas capturas de tela pequenas (a maior tem 826 px de altura). Nenhuma é foto original de câmera. Três são artes de story com texto; por isso **nenhuma foi usada inteira**: recortei só a área de foto de cada produto, sem textos, ícones ou barra do Instagram.

## Originais (`assets/originals/`)

| Arquivo | O que mostra | Resolução | Qualidade | Uso |
|---|---|---|---|---|
| `logo-selo-redondo.png` | Selo redondo do logo (fundo escuro, bandeira italiana, ramo de oliveira) | 183 × 194 | baixa | Selo do rodapé, favicon, Open Graph (recorte circular, Lanczos) |
| `story-monte-sua-caixa-cookies.png` | Story "Monte sua caixa": 3 cookies sobre travessa branca + preços + barra "Reply to…" | 510 × 826 | baixa | Só recortes dos cookies (sem texto) |
| `story-cardapio-cinamon.png` | Story "Cardápio Cinamon": 4 cinamons em cards + preços + selo | 506 × 783 | baixa | Só recortes das 4 fotos de cinamon |
| `story-brownie-tub.png` | Story "Brownie Tub": 3 potes + preços | 430 × 437 | baixa | Só recortes dos 3 potes |

## Recortes usados na página (`assets/img/`)

Todos abaixo de 1600 px, então passaram por **Real-ESRGAN x4plus** (local, CPU). Isso é uma ampliação de **4x**, acima do limite de 1,5x: estou avisando aqui. Nenhuma foto foi gerada ou inventada, só ampliada a partir do recorte real.

| id | Recorte de origem | Após x4 | Qualidade final | Uso na página | Ponto focal |
|---|---|---|---|---|---|
| `cookies-bandeja` | 260 × 375 | 1040 × 1500 | ok para até ~520 px de tela | Foto principal do hero, Open Graph | 55% 50% |
| `cookie-mms` | 144 × 185 | 576 × 740 | fraca | Camada flutuante do hero, card Cookie | 55% 45% |
| `cookie-escuro` | 180 × 182 | 720 × 728 | fraca | Nossa história (mosaico) | 50% 50% |
| `cookie-chocolate` | 196 × 205 | 784 × 820 | fraca | Card Cookie (alternativa), mosaico | 50% 50% |
| `cinamon-tradicional` | 147 × 86 | 588 × 344 | **muito fraca** | Card, seção pinada, caixas | 50% 45% |
| `cinamon-ferrero` | 147 × 89 | 588 × 356 | **muito fraca** | Card, seção pinada, camada do hero | 50% 40% |
| `cinamon-pistache` | 147 × 88 | 588 × 352 | **muito fraca** | Card, seção pinada, caixas | 50% 40% |
| `cinamon-caramelo` | 147 × 90 | 588 × 360 | **muito fraca** | Card, seção pinada, caixas | 50% 40% |
| `brownie-caramelo` | 104 × 70 | 416 × 280 | **muito fraca** | Card Brownie Tub | 50% 50% |
| `brownie-pistache` | 104 × 70 | 416 × 280 | **muito fraca** | Card Brownie Tub | 50% 50% |
| `brownie-biscoff` | 104 × 72 | 416 × 288 | **muito fraca** | Card Brownie Tub | 50% 50% |

Formatos: AVIF, WebP e JPEG. As larguras 1280, 1920 e 2560 **não foram geradas** porque nenhuma fonte chega a esse tamanho (o script nunca amplia além da fonte). Assim que chegarem os originais, rodar `npm run images` gera todas.

Tratamento: mesma curva para todas (temperatura levemente quente, saturação -4%, contraste suave), em `scripts/build-images.mjs`.

## Peças esperadas x recebidas

| Peça | Situação |
|---|---|
| Cookie bar / caixas de cookies | Parcial: 3 cookies na travessa (recorte de story). Falta foto da caixa |
| Cinamons (tradicional, ferrero, pistache, caramelo) | Parcial: recortes de 147 px. **Parecem imagens de arte do cardápio, talvez geradas; confirmar se são fotos reais do produto** |
| Brownie tub | Parcial: recortes de 104 px |
| Box Noite Mexicana | **Falta.** A seção funciona só com texto até chegar a foto |
| Fachada | **Falta.** Bloco fica oculto até chegar |
| Fundador | **Falta.** Bloco fica oculto até chegar |
| Logo redondo | Parcial: 183 px. **Pedir o arquivo vetorial (SVG/PDF/AI) ou PNG ≥ 1000 px** |

## Pedir ao cliente (prioridade)

1. Fotos originais (do celular/câmera, não print) dos 4 cinamons, de cima e de lado, idealmente ≥ 2000 px.
2. Box Noite Mexicana montado.
3. Fachada da loja e foto do fundador.
4. Caixa de cookies e caixa de 4 cinamons.
5. Logo em vetor.
6. Brownie tub em foto original.

Para trocar: colocar o arquivo em `assets/originals/`, ajustar `scripts/crops.json` (crop `null` se a foto já vier limpa) e rodar `npm run images`.
