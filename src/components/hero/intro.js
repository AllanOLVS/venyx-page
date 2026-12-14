import gsap from 'gsap';

// Entrada em camadas. Cada camada tem duas caixas: a de fora recebe o palco (stage.js),
// a de dentro recebe a entrada, e por isso as duas nunca disputam o mesmo transform.
export function playIntro(hero, { onClock }) {
    let cancelled = false;
    let timeline;

    const context = gsap.context(() => {
        const height = hero.querySelector('.hero-stage').clientHeight;
        const from = {
            '[data-intro="sky"]': { opacity: 0 },
            '[data-intro="planets"]': { opacity: 0, y: 24 },
            '[data-intro="far"]': { opacity: 0, y: 40 },
            '[data-intro="horizon"]': { opacity: 0, y: 70 },
            '[data-intro="moon"]': { opacity: 0, y: height * 0.2, scale: 0.94 },
            '[data-intro="front"]': { opacity: 0, y: 130 },
            '[data-intro="shade"]': { opacity: 0 },
            '[data-intro="letter"]': { yPercent: 115 },
            '[data-intro="orbit"]': { opacity: 0, scale: 0, rotation: -140 },
            '[data-intro="line"]': { yPercent: 110 },
            '[data-intro="cta"]': { opacity: 0, y: 16 },
            '[data-intro="hud"]': { opacity: 0 },
            '[data-intro="hint"]': { opacity: 0 },
        };
        Object.entries(from).forEach(([selector, vars]) => gsap.set(selector, vars));

        const clock = { t: 0 };
        timeline = gsap
            .timeline({ paused: true, defaults: { ease: 'expo.out' } })
            .to('[data-intro="sky"]', { opacity: 1, y: 0, duration: 1.4, ease: 'power2.inOut' }, 0)
            .to('[data-intro="planets"]', { opacity: 1, y: 0, duration: 1.8 }, 0.5)
            .to('[data-intro="far"]', { opacity: 1, y: 0, duration: 1.8 }, 0.3)
            .to('[data-intro="horizon"]', { opacity: 1, y: 0, duration: 2 }, 0.45)
            .to('[data-intro="moon"]', { opacity: 1, y: 0, duration: 2.8, ease: 'power3.out', scale: 1 }, 0.6)
            .to('[data-intro="front"]', { opacity: 1, y: 0, duration: 2.2 }, 0.8)
            .to('[data-intro="shade"]', { opacity: 1, y: 0, duration: 1.8 }, 0.8)
            .to('[data-intro="letter"]', { duration: 1.4, yPercent: 0, stagger: 0.065 }, 1.15)
            .to('[data-intro="hud"]', { opacity: 1, y: 0, duration: 1 }, 1.3)
            .to(clock, { t: 1, duration: 1.9, ease: 'power2.out', onUpdate: () => onClock(clock.t) }, 1.3)
            .to('[data-intro="line"]', { duration: 1.2, yPercent: 0, stagger: 0.09 }, 1.4)
            .to('[data-intro="orbit"]', { duration: 1.5, scale: 1, rotation: 0, opacity: 1 }, 1.55)
            .to('[data-intro="cta"]', { opacity: 1, y: 0, duration: 1 }, 1.7)
            .to('[data-intro="hint"]', { opacity: 1, y: 0, duration: 1 }, 2.3);
    }, hero);

    const images = [...hero.querySelectorAll('[data-intro="moon"] img')].map((img) => img.decode().catch(() => {}));
    const ready = Promise.all([...images, document.fonts.ready]);
    const limit = new Promise((resolve) => setTimeout(resolve, 3000));
    Promise.race([ready, limit]).then(() => !cancelled && timeline.play());

    return () => {
        cancelled = true;
        context.revert();
    };
}
