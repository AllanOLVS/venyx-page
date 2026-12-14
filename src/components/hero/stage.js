// Palco: paralaxe do mouse e saída pela rolagem (o lançamento do foguete).
// Só escreve transform e opacity, e só quando algo muda.

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smoothstep = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
};

// profundidade (mouse), saída (rolagem) e escala de cada camada
const LAYERS = {
    sky: [0.05, 0.06, 0],
    planets: [0.12, 0.1, 0],
    far: [0.18, 0.16, 0],
    horizon: [0.34, 0.32, 0],
    moon: [0.58, 0.6, -0.14],
    front: [1, 1.25, 0.38],
};

const TOP_ALTITUDE = 100; // km no fim da rolagem

export function startStage(hero) {
    const stage = hero.querySelector('.hero-stage');
    const pick = (name) => hero.querySelector(`[data-stage="${name}"]`);
    const layers = Object.entries(LAYERS).map(([name, values]) => [pick(name), ...values]);
    const el = Object.fromEntries(
        ['rocket', 'flame', 'smoke', 'wall', 'veil', 'shade', 'copy', 'hud', 'clock', 'hint', 'altitude'].map((n) => [n, pick(n)])
    );
    const puffs = [...el.smoke.children];

    let height = stage.clientHeight;
    let range = 1;
    let target = 0;
    let p = 0;
    let mouseTarget = [0, 0];
    let mouse = [0, 0];
    let frame = 0;
    let last = 0;
    let lastKey = '';

    const measure = () => {
        height = stage.clientHeight;
        range = Math.max(1, hero.offsetHeight - window.innerHeight);
        target = clamp(window.scrollY / range);
        wake();
    };

    const draw = () => {
        const key = `${p.toFixed(4)}|${mouse[0].toFixed(3)}|${mouse[1].toFixed(3)}|${height}`;
        if (key === lastKey) return;
        lastKey = key;
        const [mx, my] = mouse;

        for (const [node, depth, exit, scale] of layers) {
            const x = -mx * 26 * depth;
            const y = -my * 14 * depth - p * exit * height;
            node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${(1 + p * scale).toFixed(4)})`;
        }

        // O motor acende primeiro; depois o foguete ganha velocidade e sai pelo alto.
        const ignition = smoothstep(0.01, 0.08, p);
        const climb = clamp((p - 0.06) / 0.54);
        el.rocket.style.transform = `translate3d(0, ${(-Math.pow(climb, 2.1) * 1.35 * height).toFixed(2)}px, 0)`;
        el.flame.style.opacity = ignition.toFixed(3);
        el.flame.style.transform = `scale3d(1, ${(0.3 + 0.7 * smoothstep(0.02, 0.22, p)).toFixed(3)}, 1)`;

        const spread = smoothstep(0.015, 0.42, p);
        puffs.forEach((puff, i) => {
            const side = i % 2 ? 1 : -1;
            const size = 0.25 + spread * (1.5 + (i % 3) * 0.35);
            puff.style.opacity = (smoothstep(0.015 + i * 0.008, 0.1 + i * 0.012, p) * 0.95).toFixed(3);
            puff.style.transform = `translate3d(${(side * spread * (18 + i * 13)).toFixed(1)}%, ${(-spread * (i % 3) * 8).toFixed(1)}%, 0) scale(${(side * size).toFixed(3)}, ${size.toFixed(3)})`;
        });

        pick('moon').style.opacity = (1 - smoothstep(0.34, 0.6, p)).toFixed(3);
        el.wall.style.transform = `translate3d(${(-mx * 34).toFixed(2)}px, ${((1.16 - 1.62 * p) * height).toFixed(2)}px, 0)`;
        el.veil.style.opacity = smoothstep(0.58, 0.98, p).toFixed(3);
        el.shade.style.opacity = (1 - smoothstep(0.02, 0.3, p)).toFixed(3);

        const copyOpacity = 1 - smoothstep(0.02, 0.3, p);
        el.copy.style.transform = `translate3d(0, ${(-p * 0.62 * height).toFixed(2)}px, 0)`;
        el.copy.style.opacity = copyOpacity.toFixed(3);
        el.copy.style.visibility = copyOpacity <= 0 ? 'hidden' : 'visible';
        el.hint.style.opacity = (1 - smoothstep(0, 0.08, p)).toFixed(3);
        el.clock.style.opacity = (1 - smoothstep(0.02, 0.14, p)).toFixed(3);
        el.hud.style.opacity = (1 - smoothstep(0.34, 0.46, p)).toFixed(3);
        el.altitude.textContent = Math.round(Math.pow(climb, 2.1) * TOP_ALTITUDE);
    };

    const tick = (now) => {
        const dt = Math.min(64, now - last || 16.7) / 16.7;
        last = now;
        const ease = (rate) => 1 - Math.pow(1 - rate, dt);
        p += (target - p) * ease(0.16);
        mouse = mouse.map((v, i) => v + (mouseTarget[i] - v) * ease(0.05));
        const settled =
            Math.abs(target - p) < 0.0002 && mouse.every((v, i) => Math.abs(mouseTarget[i] - v) < 0.001);
        if (settled) {
            p = target;
            mouse = [...mouseTarget];
        }
        draw();
        frame = settled ? 0 : requestAnimationFrame(tick);
    };

    function wake() {
        if (frame) return;
        last = performance.now();
        frame = requestAnimationFrame(tick);
    }

    const onScroll = () => {
        target = clamp(window.scrollY / range);
        if (target !== p) wake();
    };
    const onPointer = (event) => {
        if (event.pointerType !== 'mouse' || target >= 1) return;
        mouseTarget = [(event.clientX / window.innerWidth) * 2 - 1, (event.clientY / window.innerHeight) * 2 - 1];
        wake();
    };

    measure();
    p = target;
    draw();
    const observer = new ResizeObserver(measure);
    observer.observe(hero);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointer, { passive: true });

    return () => {
        cancelAnimationFrame(frame);
        observer.disconnect();
        window.removeEventListener('resize', measure);
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('pointermove', onPointer);
    };
}
