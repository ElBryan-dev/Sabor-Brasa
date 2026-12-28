/* Sabor a Brasa - Carta tipo revista */
(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const container = document.querySelector('.magazine-container');
    const slides = [...document.querySelectorAll('.menu-slide')];
    const pills = [...document.querySelectorAll('.cat-pill')];
    const nav = document.querySelector('.magazine-nav');
    if (!container || !slides.length) return;

    let current = 0, alCambiar = null;

    // Índice de inicio de cada categoría (según el slide al que apunta cada pill)
    const pillStarts = pills.map(p => slides.findIndex(s => s.id === p.dataset.target));
    const ctaIndex = slides.findIndex(s => s.classList.contains('cta-slide'));

    // ---- Dots generados automáticamente (si agregas un plato, aparece solo) ----
    const dots = slides.map((slide, i) => {
        const title = slide.querySelector('.slide-title');
        const label = title ? title.textContent.replace(/\s+/g, ' ').trim() : `Sección ${i + 1}`;
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'dot';
        dot.setAttribute('aria-label', label);
        dot.dataset.label = label;
        dot.addEventListener('click', () => goTo(i));
        nav.appendChild(dot);
        return dot;
    });

    function goTo(i) {
        const target = slides[Math.max(0, Math.min(slides.length - 1, i))];
        target.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' });
    }

    function setActive(i) {
        current = i;
        slides.forEach((s, j) => s.classList.toggle('in-view', j === i));
        dots.forEach((d, j) => {
            d.classList.toggle('active', j === i);
            d.setAttribute('aria-current', j === i ? 'true' : 'false');
        });

        let activePill = -1;
        if (i !== ctaIndex) {
            pillStarts.forEach((start, p) => { if (start !== -1 && i >= start) activePill = p; });
        }
        pills.forEach((p, j) => {
            p.classList.toggle('active', j === activePill);
            if (j === activePill) p.setAttribute('aria-current', 'true');
            else p.removeAttribute('aria-current');
        });

        alCambiar?.(i);

        // En móvil, mantener visible la categoría activa en la barra
        if (activePill !== -1 && pills[activePill].scrollIntoView && window.innerWidth < 768) {
            pills[activePill].scrollIntoView({ block: 'nearest', inline: 'center' });
        }
    }

    // ---- Detecta el slide visible (más fiable que dividir por innerHeight) ----
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) setActive(slides.indexOf(entry.target));
        });
    }, { root: container, threshold: 0.55 });
    slides.forEach(s => observer.observe(s));

    // ---- Pills de categoría ----
    pills.forEach(pill => {
        pill.addEventListener('click', () => {
            const target = document.getElementById(pill.dataset.target);
            if (target) goTo(slides.indexOf(target));
        });
    });

    // ---- Teclado: flechas, AvPág/RePág, Inicio/Fin ----
    document.addEventListener('keydown', e => {
        if (e.target.closest('input, textarea, select')) return;
        const keys = {
            ArrowDown: current + 1, PageDown: current + 1, ' ': current + 1,
            ArrowUp: current - 1, PageUp: current - 1,
            Home: 0, End: slides.length - 1
        };
        if (e.key in keys) {
            if (e.key === ' ' && e.target.closest('button, a')) return;
            e.preventDefault();
            goTo(keys[e.key]);
        }
    });

    const backTop = document.getElementById('back-to-top');
    if (backTop) backTop.addEventListener('click', () => goTo(0));

    setActive(0);

    // Si se entra con un #hash (ej. menu.html#bife), ir directo a ese plato
    const destino = location.hash && document.getElementById(location.hash.slice(1));
    if (slides.includes(destino)) destino.scrollIntoView({ behavior: 'instant' });

    // ---- Transición: la foto nueva cubre a la anterior como un telón ----
    if (quieto || !window.gsap || !window.SplitText) return;
    const raiz = document.documentElement, escenario = document.getElementById('escenario');
    const fotos = slides.map(s => {
        const d = document.createElement('div'), im = s.querySelector('.slide-image img').cloneNode();
        im.alt = ''; im.loading = 'eager'; d.append(im); escenario.append(d);
        return { d, im };
    });
    raiz.classList.add('fx');
    let visto = -1, capa = 1; const partidos = [];
    function muestra(i) {
        if (i === visto) return;
        const baja = i > visto, antes = fotos[visto], { d, im } = fotos[i];
        gsap.killTweensOf([d, im]);
        gsap.set(d, { visibility: 'visible', zIndex: ++capa });
        gsap.fromTo(d, { clipPath: baja ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'expo.inOut', onComplete: () => fotos.forEach((f, j) => { if (j !== visto && f.d !== d) gsap.set(f.d, { visibility: 'hidden' }); }) });
        gsap.fromTo(im, { scale: 1.35, yPercent: baja ? 18 : -18 }, { scale: 1.04, yPercent: 0, duration: 1.5, ease: 'expo.inOut' });
        gsap.to(im, { scale: 1.12, duration: 14, delay: 1.5, ease: 'none' }); // acercamiento lento mientras se lee
        if (antes) { gsap.killTweensOf(antes.im); gsap.to(antes.im, { yPercent: baja ? -14 : 14, duration: 1.15, ease: 'expo.inOut' }); }
        visto = i;
        const t = slides[i].querySelector('.slide-title'), resto = [...slides[i].querySelector('.slide-content').children].filter(x => x !== t);
        partidos[i]?.revert();
        partidos[i] = new SplitText(t, { type: 'lines', mask: 'lines' });
        gsap.fromTo(partidos[i].lines, { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: .1, delay: .25, ease: 'expo.out' });
        gsap.fromTo(resto, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .08, delay: .45, ease: 'power3.out', overwrite: true });
    }
    document.fonts.ready.then(() => { alCambiar = muestra; muestra(current); });
})();
