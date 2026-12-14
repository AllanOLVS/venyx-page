// Nuvens: [arquivo, x (fração da largura), cy (fração da altura), largura em "u", { e: espelhada, a: opacidade }]
// Os números vêm do guia do Zênite; só as imagens foram recoloridas para a noite.
export const CLOUD_SIZE = {
    1: [1110, 240],
    2: [350, 211],
    3: [705, 369],
    4: [434, 255],
    6: [1208, 246],
    7: [279, 210],
};

const desktop = {
    far: [
        [2, 0.03, 0.4, 11, { e: 1, a: 0.6 }],
        [7, 0.79, 0.36, 8, { a: 0.5 }],
        [4, 0.89, 0.46, 12, { a: 0.65 }],
        [1, 0.6, 0.4, 18, { a: 0.4 }],
    ],
    horizon: [
        [3, -0.05, 0.56, 33],
        [6, 0.16, 0.69, 74],
        [1, 0.6, 0.63, 52, { e: 1 }],
        [4, 0.86, 0.55, 19, { e: 1 }],
    ],
    front: [
        [6, 0.3, 0.86, 72, { e: 1 }],
        [1, -0.2, 0.9, 80],
        [3, 0.72, 0.83, 36, { e: 1 }],
        [7, 0.06, 0.78, 13],
        [2, 0.5, 0.98, 30],
    ],
    wall: [
        [3, -0.05, 0.17, 70],
        [4, 0.6, 0.15, 52, { e: 1 }],
        [6, -0.3, 0.42, 160, { e: 1 }],
        [1, 0.36, 0.47, 140],
        [3, 0.42, 0.66, 80, { e: 1 }],
        [6, -0.2, 0.78, 170],
    ],
};

const mobile = {
    far: [
        [2, -0.12, 0.2, 30, { e: 1, a: 0.5 }],
        [4, 0.78, 0.42, 26, { a: 0.6 }],
    ],
    horizon: [
        [3, -0.36, 0.49, 78],
        [6, 0.04, 0.57, 150],
        [1, 0.52, 0.52, 110, { e: 1 }],
    ],
    front: [
        [6, -0.3, 0.64, 160, { e: 1 }],
        [3, 0.56, 0.63, 82, { e: 1 }],
        [1, 0.2, 0.75, 170],
        [4, -0.2, 0.86, 80],
        [7, 0.7, 0.94, 50],
    ],
    wall: [
        [3, -0.4, 0.14, 150],
        [4, 0.45, 0.12, 110, { e: 1 }],
        [6, -1, 0.38, 320, { e: 1 }],
        [1, -0.3, 0.44, 280],
        [3, 0.1, 0.62, 170, { e: 1 }],
        [6, -0.6, 0.76, 330],
    ],
};

const SPEED = { far: 0.32, horizon: 0.55, front: 0.95, wall: 0.5 };
const BLUR = { far: 0.8, horizon: 0.3, front: 0, wall: 2.2 };

// Calcula posição, tamanho e deriva de cada nuvem de uma camada para o tamanho atual da tela.
export function layoutClouds(layer, width, height) {
    const isMobile = width <= 760 || width < height; // igual à media query de hero.css
    const u = (isMobile ? Math.max(width, 0.62 * height) : Math.min(width, 1.9 * height)) / 100;

    return (isMobile ? mobile : desktop)[layer].map(([n, x, cy, w, opts = {}], idx) => {
        const [naturalW, naturalH] = CLOUD_SIZE[n];
        const cloudW = w * u;
        const cloudH = (cloudW * naturalH) / naturalW;
        const start = -cloudW - 90;
        const distance = width + cloudW + 180;
        const duration = distance / (SPEED[layer] * u);
        const phase = (x * width - start) / distance;

        return {
            key: `${layer}-${idx}`,
            src: `/hero/cloud-${n}.webp`,
            style: {
                width: cloudW,
                height: cloudH,
                top: cy * height - cloudH / 2,
                opacity: opts.a ?? 1,
                filter: BLUR[layer] ? `blur(${((BLUR[layer] * u) / 14).toFixed(2)}px)` : undefined,
                '--x': `${x * width}px`,
                '--from': `${start}px`,
                '--to': `${start + distance}px`,
                '--flip': opts.e ? -1 : 1,
                animationDuration: `${duration}s`,
                animationDelay: `${-phase * duration}s`,
            },
        };
    });
}
