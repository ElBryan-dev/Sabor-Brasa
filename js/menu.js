/* Sabor a Brasa - Carta tipo revista */
(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const container = document.querySelector('.magazine-container');
    const slides = [...document.querySelectorAll('.menu-slide')];
    const pills = [...document.querySelectorAll('.cat-pill')];
    const nav = document.querySelector('.magazine-nav');
    if (!container || !slides.length) return;

    let current = 0;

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

    // ---- Efecto: cada plato se quema y deja ver el siguiente ----
    if (quieto || !window.gsap || location.protocol === 'file:') return;
    const lienzo = document.getElementById('lienzo-carta');
    const movil = matchMedia('(max-width: 860px)');
    const fx = Quemado.crear(lienzo, slides.map(s => ({
        src: s.dataset.img, color: s.dataset.color, foco: s.dataset.foco.split(',').map(Number), tipo: s.dataset.img ? 'foto' : 'gaseosa'
    })), {
        dir: [.12, 1],
        // la foto alterna de lado en escritorio; en el celular va arriba
        rect: i => movil.matches ? [-.1, -.1, 1.1, .5] : i % 2 ? [-.1, -.1, .52, 1.1] : [.48, -.1, 1.1, 1.1]
    });
    if (!fx) return;
    document.documentElement.classList.add('fx');
    lienzo.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('fx'));

    const textos = slides.map(s => s.querySelector('.slide-content'));
    const letras = [];
    let ultimo = -1;
    function entra(i) {
        if (i === ultimo) return; ultimo = i;
        const t = slides[i].querySelector('.slide-title');
        letras[i] = letras[i] || new SplitText(t, { type: 'words,chars' }).chars;
        gsap.fromTo(letras[i], { yPercent: 60, rotation: 12, scale: .7 }, { yPercent: 0, rotation: 0, scale: 1, duration: .8, stagger: .022, ease: 'back.out(2)', overwrite: true });
        const resto = [...textos[i].children].filter(x => x !== t);
        gsap.fromTo(resto, { y: 28 }, { y: 0, duration: .7, stagger: .07, delay: .1, ease: 'power3.out', overwrite: true });
    }
    let actual = container.scrollTop / container.clientHeight, meta = actual;
    const lee = () => { meta = container.scrollTop / container.clientHeight; };
    container.addEventListener('scroll', lee, { passive: true }); addEventListener('resize', lee);
    gsap.ticker.add((t, dt) => {
        actual += (meta - actual) * (1 - Math.exp(-dt / 90)); if (Math.abs(meta - actual) < .0005) actual = meta;
        fx.progreso(actual);
        textos.forEach((x, i) => { const d = Math.abs(i - meta); const o = Math.max(0, 1 - d * 3.2); if (x._o !== o) { x._o = o; x.style.opacity = o; } });
        const c = Math.round(meta); if (Math.abs(c - meta) < .3) entra(c); else if (ultimo !== -1 && Math.abs(ultimo - meta) > .5) ultimo = -1;
    });
    // El foco de teclado nunca cae en un texto invisible
    container.addEventListener('focusin', e => { const i = slides.indexOf(e.target.closest('.menu-slide')); if (i > -1 && i !== current) goTo(i); });
})();
