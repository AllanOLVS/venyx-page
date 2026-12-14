import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import SolarSystem from './hero/SolarSystem';
import Stars from './hero/Stars';
import { layoutClouds } from './hero/clouds';
import { playIntro } from './hero/intro';
import { startStage } from './hero/stage';
import './hero/hero.css';

const NAME = [...'Venyx'];
const LINES = ['Software que leva o seu negócio', 'para outro patamar. Sites, aplicativos', 'e sistemas feitos sob medida.'];
const SMOKE = [4, 2, 3, 7, 4, 2];
const MOON_SIZES = '(max-width: 760px) 122vw, (max-aspect-ratio: 1/1) 122vw, min(66vw, 118vh)';

const brasiliaTime = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
});

// Um quadrado de ruído, gerado uma vez, que cobre a cena inteira.
function makeGrain() {
    const size = 180;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(size, size);
    for (let i = 0; i < image.data.length; i += 4) {
        image.data[i] = image.data[i + 1] = image.data[i + 2] = Math.random() * 255;
        image.data[i + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    return `url(${canvas.toDataURL()})`;
}

function Clouds({ layer, size }) {
    if (!size.width) return null;
    return layoutClouds(layer, size.width, size.height).map(({ key, src, style }) => (
        <img key={key} src={src} alt="" className="hero-cloud" style={style} />
    ));
}

export default function Hero() {
    const heroRef = useRef(null);
    const stageRef = useRef(null);
    const clockRef = useRef(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [grain] = useState(makeGrain);

    useLayoutEffect(() => {
        const stage = stageRef.current;
        const measure = () =>
            setSize((prev) =>
                prev.width === stage.clientWidth && prev.height === stage.clientHeight
                    ? prev
                    : { width: stage.clientWidth, height: stage.clientHeight }
            );
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(stage);
        return () => observer.disconnect();
    }, []);

    // Entrada, palco e relógio. Com "reduzir movimento", só o relógio.
    useLayoutEffect(() => {
        const hero = heroRef.current;
        const showTime = (progress = 1) => {
            const rewind = (1 - progress) * 5 * 60 * 60 * 1000;
            clockRef.current.textContent = brasiliaTime.format(new Date(Date.now() - rewind));
        };
        showTime();
        const timer = setInterval(showTime, 10000, 1);

        const media = reducedMotion();
        let cleanups = [];
        const setup = () => {
            cleanups.forEach((fn) => fn());
            cleanups = media.matches ? [] : [playIntro(hero, { onClock: showTime }), startStage(hero)];
            if (media.matches) hero.querySelectorAll('[data-stage]').forEach((node) => node.removeAttribute('style'));
        };
        setup();
        media.addEventListener('change', setup);

        return () => {
            clearInterval(timer);
            media.removeEventListener('change', setup);
            cleanups.forEach((fn) => fn());
        };
    }, []);

    // Nada se move enquanto o topo está fora da tela.
    useEffect(() => {
        const hero = heroRef.current;
        const observer = new IntersectionObserver(([entry]) => hero.classList.toggle('is-paused', !entry.isIntersecting));
        observer.observe(hero);
        return () => observer.disconnect();
    }, []);

    return (
        <section id="inicio" ref={heroRef} aria-labelledby="hero-title" className="hero">
            <div ref={stageRef} className="hero-stage">
                <div data-stage="sky" className="hero-layer">
                    <div data-intro="sky" className="hero-layer hero-sky">
                        <Stars width={size.width} height={size.height} />
                    </div>
                </div>

                <div data-stage="planets" className="hero-layer">
                    <div data-intro="planets" className="hero-layer">
                        <SolarSystem />
                    </div>
                </div>

                <div data-stage="far" className="hero-layer">
                    <div data-intro="far" className="hero-layer">
                        <Clouds layer="far" size={size} />
                    </div>
                </div>

                <div data-stage="horizon" className="hero-layer">
                    <div data-intro="horizon" className="hero-layer">
                        <Clouds layer="horizon" size={size} />
                        <div className="hero-haze hero-haze-horizon" />
                    </div>
                </div>

                <div data-stage="moon" className="hero-layer hero-moon-layer">
                    <div data-intro="moon" className="hero-layer">
                        <div className="hero-moon">
                            <img
                                src="/hero/moon.webp"
                                srcSet="/hero/moon-sm.webp 1100w, /hero/moon.webp 2000w"
                                sizes={MOON_SIZES}
                                width={2000}
                                height={1760}
                                fetchPriority="high"
                                alt="Astronauta sobre a lua operando as telas de um site, de um aplicativo e de um painel de sistema. Trilhas de luz ligam as telas a um foguete com o símbolo da Venyx."
                            />
                            <div data-stage="rocket" className="hero-rocket">
                                <div data-stage="flame" className="hero-flame">
                                    <span />
                                    <span />
                                    <span />
                                </div>
                                <img
                                    src="/hero/rocket.webp"
                                    srcSet="/hero/rocket-sm.webp 1100w, /hero/rocket.webp 2000w"
                                    sizes={MOON_SIZES}
                                    width={2000}
                                    height={1760}
                                    alt=""
                                />
                            </div>
                            <div data-stage="smoke" className="hero-smoke">
                                {SMOKE.map((n, idx) => (
                                    <img key={idx} src={`/hero/cloud-${n}.webp`} alt="" />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                <div data-stage="front" className="hero-layer hero-front-layer">
                    <div data-intro="front" className="hero-layer">
                        <Clouds layer="front" size={size} />
                        <div className="hero-haze hero-haze-front" />
                    </div>
                </div>

                <div data-stage="shade" className="hero-layer">
                    <div data-intro="shade" className="hero-layer hero-shade" />
                </div>

                <div data-stage="hud" className="hero-hud">
                    <div data-stage="clock">
                        <p data-intro="hud">
                            <span ref={clockRef} /> em Brasília
                            <br />
                            Resposta em até 24h úteis
                        </p>
                    </div>
                    <p data-intro="hud" aria-hidden="true" className="text-right">
                        Altitude
                        <br />
                        <span data-stage="altitude">0</span> km
                    </p>
                </div>

                <div data-stage="copy" className="hero-copy-grid">
                    <h1 id="hero-title" className="hero-name">
                        <span className="sr-only">Venyx Technology</span>
                        <span aria-hidden="true" className="hero-name-line">
                            {NAME.map((letter, idx) => (
                                <span key={idx} data-intro="letter" className="inline-block">
                                    {letter}
                                </span>
                            ))}
                        </span>
                        <svg aria-hidden="true" data-intro="orbit" className="hero-orbit" viewBox="0 0 100 100">
                            <circle cx="50" cy="50" r="13" fill="#60a5fa" />
                            <g className="hero-orbit-spin">
                                <circle cx="50" cy="50" r="39" fill="none" stroke="#ffffff" strokeWidth="5" strokeOpacity="0.55" />
                                <circle cx="50" cy="11" r="10" fill="#ffffff" />
                            </g>
                        </svg>
                    </h1>

                    <div className="hero-pitch">
                        <p>
                            {LINES.map((line) => (
                                <span key={line} className="block overflow-hidden">
                                    <span data-intro="line" className="block">
                                        {line}{' '}
                                    </span>
                                </span>
                            ))}
                        </p>
                        <a
                            href="#contato"
                            data-intro="cta"
                            className="group mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-7 py-4 font-semibold text-white shadow-[0_8px_24px_-10px_rgba(37,99,235,0.7)] transition-[background-color,box-shadow] duration-300 hover:bg-blue-500 hover:shadow-[0_12px_32px_-10px_rgba(37,99,235,0.9)] md:mt-6"
                        >
                            Falar com um sócio
                            <ArrowRight
                                size={18}
                                aria-hidden="true"
                                className="transition-transform duration-300 motion-safe:group-hover:translate-x-1"
                            />
                        </a>
                    </div>
                </div>

                <p data-stage="hint" aria-hidden="true" className="hero-hint">
                    <span data-intro="hint" className="block">
                        Role para decolar
                    </span>
                </p>

                <div data-stage="wall" className="hero-layer hero-wall">
                    <Clouds layer="wall" size={size} />
                    <div className="hero-haze hero-haze-wall" />
                </div>

                <div aria-hidden="true" className="hero-grain" style={{ backgroundImage: grain }} />
                <div data-stage="veil" className="hero-layer hero-veil" />
            </div>
        </section>
    );
}

function reducedMotion() {
    return window.matchMedia('(prefers-reduced-motion: reduce)');
}
