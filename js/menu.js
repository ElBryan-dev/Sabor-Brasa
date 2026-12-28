/* Sabor a Brasa - Carta tipo revista */
(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const container = document.querySelector('.magazine-container');
    const slides = [...document.querySelectorAll('.menu-slide')];
    const pills = [...document.querySelectorAll('.cat-pill')];
    const nav = document.querySelector('.magazine-nav');
    if (!container || !slides.length) return;

    let current = 0, alCambiar = null;

    // Cada foto se monta en su escena: recorte sobre color o foto a sangre
    slides.forEach(s => {
        const caja = s.querySelector('.slide-image'), im = caja.querySelector('img'), e = document.createElement('div');
        const rec = s.classList.contains('recorte'), forma = /sarten|ensalada/.test(im.src) ? 'redondo' : /inca|limonada/.test(im.src) ? 'alto' : '';
        e.className = `escena ${rec ? 'objetual ' + forma + ' ' + [...s.classList].find(c => c.startsWith('c-')) : 'foto'}`;
        if (rec) { const o = document.createElement('div'); o.className = 'objeto'; const v = document.createElement('div'); v.className = 'vuelo'; v.append(im); o.append(v); e.append(o); } else e.append(im);
        caja.append(e);
    });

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
        const mini = slide.querySelector('.slide-image img').cloneNode(); mini.alt = ''; mini.loading = 'lazy'; mini.removeAttribute('fetchpriority'); dot.append(mini);
        const campo = [...slide.classList].find(c => c.startsWith('c-')); if (campo) dot.classList.add(campo, 'con-recorte');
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
        document.body.classList.toggle('claro', slides[i].classList.contains('c-ambar'));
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
        if (window.innerWidth < 861) { const d = dots[i]; nav.scrollTo({ left: d.offsetLeft - nav.clientWidth / 2 + d.offsetWidth / 2, behavior: quieto ? 'auto' : 'smooth' }); }
        if (activePill !== -1 && window.innerWidth < 768) {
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

    // ---- Transición: el campo nuevo cubre al anterior y el plato entra rodando ----
    if (quieto || !window.gsap || !window.SplitText) return;
    const escenario = document.getElementById('escenario');
    const escenas = slides.map(s => {
        const e = s.querySelector('.escena').cloneNode(true), im = e.querySelector('img'); im.alt = ''; im.loading = 'eager';
        escenario.append(e);
        return { e, im, obj: e.querySelector('.vuelo'), redondo: e.classList.contains('redondo') };
    });
    document.documentElement.classList.add('fx');
    let visto = -1, capa = 1; const partidos = [];
    function muestra(i) {
        if (i === visto) return;
        const dir = i > visto ? 1 : -1, antes = escenas[visto], { e, im, obj, redondo } = escenas[i];
        gsap.killTweensOf([e, im, obj]);
        gsap.set(e, { visibility: 'visible', zIndex: ++capa, yPercent: 0 });
        gsap.fromTo(e, { clipPath: dir > 0 ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut', onComplete: () => escenas.forEach((x, j) => { if (j !== visto && x.e !== e) gsap.set(x.e, { visibility: 'hidden' }); }) });
        if (obj) {
            gsap.fromTo(obj, { yPercent: 85 * dir, scale: .8 }, { yPercent: 0, scale: 1, duration: 1.6, delay: .15, ease: 'expo.out' });
            gsap.fromTo(im, { rotation: redondo ? -170 * dir : 16 * dir }, { rotation: 0, duration: redondo ? 2 : 1.7, delay: .15, ease: 'expo.out' });
            if (redondo) gsap.to(im, { rotation: 360, duration: 220, delay: 2.15, ease: 'none', repeat: -1 });
            else gsap.to(im, { y: -14, duration: 2.8, delay: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1 });
        } else {
            gsap.fromTo(im, { scale: 1.35, yPercent: 16 * dir }, { scale: 1.03, yPercent: 0, duration: 1.5, ease: 'expo.inOut' });
            gsap.to(im, { scale: 1.12, duration: 14, delay: 1.5, ease: 'none' }); // acercamiento lento mientras se lee
        }
        if (antes) gsap.to(antes.e, { yPercent: -14 * dir, duration: 1.1, ease: 'expo.inOut' });
        visto = i;
        const t = slides[i].querySelector('.slide-title'), resto = [...slides[i].querySelector('.slide-content').children].filter(x => x !== t);
        partidos[i]?.revert();
        partidos[i] = new SplitText(t, { type: 'lines,chars', mask: 'lines', linesClass: 'renglon' });
        gsap.fromTo(partidos[i].chars, { yPercent: 115 * dir }, { yPercent: 0, duration: 1.1, stagger: .022, delay: .3, ease: 'expo.out' });
        gsap.fromTo(resto, { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: .08, delay: .6, ease: 'power3.out', overwrite: true });
    }
    // los objetos siguen apenas al puntero
    addEventListener('pointermove', ev => { const o = escenas[visto]?.obj; if (o && ev.pointerType === 'mouse') gsap.to(o, { x: (ev.clientX / innerWidth - .5) * -34, duration: 1.4, ease: 'power3.out', overwrite: 'auto' }); }, { passive: true });
    document.fonts.ready.then(() => { alCambiar = muestra; muestra(current); });
})();
