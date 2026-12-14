# Cena 3D do hero

Fonte das imagens de `public/hero/`. Não faz parte do site: só é usada para gerar as imagens de novo.

Precisa do Google Chrome instalado e de uma placa de vídeo. Dentro desta pasta:

```sh
npm init -y && npm i three@0.170 three-gpu-pathtracer@0.0.23 three-mesh-bvh@0.7.8 esbuild playwright-core
node run.mjs moon:2000:1760:500 moon-e:1000:880:120 rocket:2000:1760:500 rocket-e:1000:880:100 ring:900:620:400 gas:600:600:300 rock:500:500:300
node post.mjs
```

- `scene.js`: lua, astronauta, telas, foguete, planetas e luzes.
- `run.mjs`: renderiza. Cada item é `nome:largura:altura:amostras`. Deixe `moon` em primeiro.
- `post.mjs`: aplica o brilho, recolore as nuvens para a noite (a partir de `zenite/files/layers/`) e grava em `public/hero/`.
