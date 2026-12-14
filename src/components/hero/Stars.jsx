import { useEffect, useRef } from 'react';

// Sequência fixa para as estrelas ficarem sempre no mesmo lugar.
const sequence = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const random = sequence(53);
const twinkles = Array.from({ length: 14 }, () => ({
    left: `${random() * 100}%`,
    top: `${random() * 46}%`,
    animationDelay: `${-random() * 7}s`,
    animationDuration: `${4 + random() * 4}s`,
}));

export default function Stars({ width, height }) {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !width) return;
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        const ctx = canvas.getContext('2d');
        ctx.scale(dpr, dpr);
        const rnd = sequence(1977);
        const total = Math.round((width * height) / 3600);
        for (let i = 0; i < total; i++) {
            const y = Math.pow(rnd(), 1.4) * 0.66;
            const size = 0.35 + Math.pow(rnd(), 6) * 1.1;
            ctx.globalAlpha = (0.25 + rnd() * 0.65) * (1 - y / 0.7);
            ctx.fillStyle = rnd() > 0.7 ? '#93c5fd' : '#ffffff';
            ctx.beginPath();
            ctx.arc(rnd() * width, y * height, size, 0, Math.PI * 2);
            ctx.fill();
        }
    }, [width, height]);

    return (
        <>
            <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
            {twinkles.map((style, idx) => (
                <span key={idx} className="hero-twinkle" style={style} />
            ))}
            <span className="hero-meteor" style={{ '--left': '38%', '--top': '6%', '--wait': '11s', '--delay': '3.5s' }} />
            <span className="hero-meteor" style={{ '--left': '72%', '--top': '2%', '--wait': '17s', '--delay': '9s' }} />
            <span className="hero-meteor" style={{ '--left': '20%', '--top': '12%', '--wait': '23s', '--delay': '14s' }} />
        </>
    );
}
