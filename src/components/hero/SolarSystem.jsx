// Sistema solar ao fundo: um sol pequeno no alto à direita (a mesma direção da luz da cena),
// órbitas finas e planetas posicionados sobre elas.
const TILT = -14;

const onOrbit = (sun, rx, ry, deg) => {
    const a = (deg * Math.PI) / 180;
    const t = (TILT * Math.PI) / 180;
    const x = rx * Math.cos(a);
    const y = ry * Math.sin(a);
    return [sun[0] + x * Math.cos(t) - y * Math.sin(t), sun[1] + x * Math.sin(t) + y * Math.cos(t)];
};

const views = {
    desktop: {
        size: [1456, 840],
        sun: [1262, 196],
        orbits: [[92, 27], [176, 52], [330, 98], [640, 178], [1090, 290]],
        // planeta, índice da órbita, ângulo, largura da imagem, altura da imagem
        planets: [
            ['rock', 1, 35, 22, 22],
            ['gas', 2, 88, 62, 62],
            ['rock', 3, 205, 15, 15],
            ['ring', 4, 206, 236, 163],
        ],
    },
    mobile: {
        size: [390, 844],
        sun: [338, 150],
        orbits: [[44, 13], [96, 28], [190, 56], [330, 98]],
        planets: [
            ['rock', 0, 40, 10, 10],
            ['gas', 1, 80, 24, 24],
            ['ring', 3, 212, 84, 58],
        ],
    },
};

function View({ name }) {
    const { size, sun, orbits, planets } = views[name];
    return (
        <svg
            className={`hero-system hero-system-${name}`}
            viewBox={`0 0 ${size[0]} ${size[1]}`}
            preserveAspectRatio="xMidYMin slice"
            aria-hidden="true"
        >
            <defs>
                <radialGradient id={`sol-${name}`}>
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="0.09" stopColor="#dbe8ff" />
                    <stop offset="0.16" stopColor="#7fb0ff" stopOpacity="0.5" />
                    <stop offset="0.45" stopColor="#3b82f6" stopOpacity="0.14" />
                    <stop offset="1" stopColor="#3b82f6" stopOpacity="0" />
                </radialGradient>
            </defs>
            <g transform={`rotate(${TILT} ${sun[0]} ${sun[1]})`} fill="none" stroke="#93c5fd" strokeWidth="1">
                {orbits.map(([rx, ry], idx) => (
                    <ellipse key={rx} cx={sun[0]} cy={sun[1]} rx={rx} ry={ry} strokeOpacity={0.3 - idx * 0.035} />
                ))}
            </g>
            <circle cx={sun[0]} cy={sun[1]} r={name === 'mobile' ? 52 : 92} fill={`url(#sol-${name})`} />
            {planets.map(([kind, orbit, deg, w, h]) => {
                const [x, y] = onOrbit(sun, ...orbits[orbit], deg);
                return <image key={`${kind}-${orbit}`} href={`/hero/planet-${kind}.webp`} x={x - w / 2} y={y - h / 2} width={w} height={h} />;
            })}
        </svg>
    );
}

export default function SolarSystem() {
    return (
        <>
            <View name="desktop" />
            <View name="mobile" />
        </>
    );
}
