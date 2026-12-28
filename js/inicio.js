/* Portada: escenas con scroll, zonas con foto y resumen de la reserva. */
(() => {
    const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const raiz = document.documentElement, S = ReservasStore;
    const mov = raiz.classList.contains('mov') && !!window.gsap && !!window.ScrollTrigger && !!window.SplitText;
    if (!mov) raiz.classList.remove('mov');

    /* ---------- Cabecera que se aparta al bajar ---------- */
    const cab = $('.header'); let ultimo = scrollY;
    addEventListener('scroll', () => {
        const y = scrollY; if (Math.abs(y - ultimo) < 6) return;
        cab.classList.toggle('oculto', y > ultimo && y > innerHeight * .6 && !$('.nav').classList.contains('active')); ultimo = y;
    }, { passive: true });

    /* ---------- Zonas con foto y asientos libres ---------- */
    const f = $('#reservation-form'), plano = $('#plano'), sel = f.elements;
    const zonas = Object.entries(S.CONFIG.zones).map(([id, z], i) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'zona';
        const foto = ['salon', 'terraza', 'barra', 'vip'][i] || 'salon';
        b.innerHTML = `<img src="assets/escenas/zona-${foto}.webp" alt="" loading="lazy" width="640" height="640"><span><b></b><small></small></span>`;
        $('b', b).textContent = z.label;
        b.addEventListener('click', () => { sel.zone.value = id; sel.zone.dispatchEvent(new Event('change', { bubbles: true })); });
        plano.append(b);
        return { id, z, b, nota: $('small', b), regla: z.minGuests ? `Desde ${z.minGuests} personas` : z.maxGuests ? `Hasta ${z.maxGuests} personas` : `${z.capacity} asientos` };
    });
    plano.hidden = false; plano.parentElement.classList.add('con-plano'); sel.zone.tabIndex = -1; sel.zone.setAttribute('aria-hidden', 'true');

    const dd = Object.fromEntries($$('[data-c]').map(e => [e.dataset.c, e]));
    function sincroniza() {
        const v = k => sel[k].value;
        zonas.forEach(({ id, z, b, nota, regla }) => {
            b.setAttribute('aria-pressed', v('zone') === id);
            const libres = v('date') && v('time') ? Math.max(0, z.capacity - S.occupiedSeats(v('date'), v('time'), id)) : null;
            nota.textContent = libres === null ? regla : libres === 1 ? '1 asiento libre' : `${libres} asientos libres`;
        });
        const datos = { name: v('name').trim(), guests: v('guests'), zone: S.CONFIG.zones[v('zone')]?.label || '', date: v('date') ? S.formatDate(v('date')) : '', time: S.formatTime(v('time')), occasion: v('occasion') };
        for (const k in datos) if (dd[k].textContent !== datos[k]) {
            dd[k].textContent = datos[k];
            if (k !== 'name') { dd[k].classList.remove('nuevo'); void dd[k].offsetWidth; dd[k].classList.add('nuevo'); }
        }
    }
    ['input', 'change'].forEach(e => f.addEventListener(e, sincroniza));
    $('#slot-grid').addEventListener('click', () => setTimeout(sincroniza));
    f.addEventListener('reset', () => setTimeout(sincroniza));
    sincroniza(); document.addEventListener('DOMContentLoaded', sincroniza); // app.js llena las zonas al cargar

    if (!mov) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);

    /* ---------- Scroll con inercia ---------- */
    if (window.Lenis) {
        const lenis = new Lenis({ lerp: .11, anchors: true });
        lenis.on('scroll', ScrollTrigger.update);
        gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
        // con el menú o la confirmación abiertos, la página no se mueve
        new MutationObserver(() => document.body.style.overflow === 'hidden' ? lenis.stop() : lenis.start()).observe(document.body, { attributes: true, attributeFilter: ['style'] });
    }

    const mm = gsap.matchMedia(), ESC = '(min-width: 861px)', CEL = '(max-width: 860px)';

    const inicia = () => {
        /* ---------- Portada: se abre el telón y luego la foto ocupa todo ---------- */
        const foto = $('.portada-foto'), img = $('img', foto), texto = $('.portada-texto');
        const lineas = new SplitText('.portada h1', { type: 'lines', mask: 'lines', autoSplit: true, onSplit: s => gsap.from(s.lines, { yPercent: 110, duration: 1.3, stagger: .11, delay: .55, ease: 'expo.out' }) });
        gsap.set([foto, texto], { visibility: 'visible' });
        gsap.from($$('.portada-pie p, .acciones > *'), { autoAlpha: 0, y: 26, duration: 1.1, stagger: .1, delay: 1.05, ease: 'power3.out', clearProps: 'transform,opacity,visibility' });
        gsap.from(cab, { yPercent: -100, duration: 1.1, delay: .9, ease: 'expo.out', clearProps: 'transform' });
        gsap.from(img, { scale: 1.45, duration: 2.2, ease: 'expo.out' });
        mm.add({ esc: ESC, cel: CEL }, c => {
            const esc = c.conditions.esc, cerrado = { r: esc ? 21 : 0, v: 0 }, est = { ...cerrado, v: 50 };
            const pinta = () => { foto.style.clipPath = `inset(${est.v}% ${est.r}% ${est.v}% ${est.r}%)`; foto.style.transform = `translateX(${est.r}%)`; };
            pinta();
            gsap.to(est, { v: 0, duration: 1.5, ease: 'expo.inOut', onUpdate: pinta });
            gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.portada', start: 'top top', end: 'bottom bottom', scrub: true } })
                .to(est, { r: 0, duration: 1, onUpdate: pinta }, 0)
                .fromTo($('picture', foto), { rotation: 0, scale: 1 }, { rotation: esc ? 9 : 4, scale: 1.32, duration: 1 }, 0)
                .to(texto, { yPercent: -28, autoAlpha: 0, duration: .5 }, .05);
            return () => { foto.style.clipPath = foto.style.transform = ''; };
        });

        /* ---------- Manifiesto: las palabras se encienden al leer ---------- */
        const palabras = new SplitText('.manifiesto', { type: 'words' }).words;
        gsap.fromTo(palabras, { opacity: .22 }, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: '.manifiesto', start: 'top 82%', end: 'bottom 48%', scrub: true } });

        /* ---------- Fotos que se descubren ---------- */
        $$('.revela').forEach(m => {
            gsap.fromTo(m, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.5, ease: 'expo.inOut', scrollTrigger: { trigger: m, start: 'top 85%' } });
            gsap.fromTo($('img', m), { scale: 1.25, yPercent: -7 }, { scale: 1.12, yPercent: 5, ease: 'none', scrollTrigger: { trigger: m, start: 'top bottom', end: 'bottom top', scrub: true } });
        });

        /* ---------- Proceso: cada foto sube sobre la anterior ---------- */
        const pasos = $$('.paso');
        const tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: '.proceso', start: 'top top', end: 'bottom bottom', scrub: true } });
        tl.fromTo($('img', pasos[0]), { scale: 1.2 }, { scale: 1, duration: 1.6 }, 0);
        pasos.forEach((p, i) => {
            if (!i) return;
            const t = i * 1.15 - .45, ant = pasos[i - 1];
            tl.fromTo(p, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .8, ease: 'power1.inOut' }, t)
                .fromTo($('img', p), { yPercent: 22, scale: 1.25 }, { yPercent: 0, scale: 1.12, duration: .8, ease: 'power1.inOut' }, t)
                .to($('img', p), { scale: 1, duration: .7 }, t + .8)
                .to($('.paso-foto', ant), { yPercent: -16, duration: .8, ease: 'power1.inOut' }, t)
                .to($('.paso-texto', ant), { y: -110, opacity: 0, duration: .4 }, t);
        });
        tl.to({}, { duration: .35 });
        pasos.forEach((p, i) => {
            const l = new SplitText($('h2', p), { type: 'lines', mask: 'lines' }).lines, d = $('.paso-texto p', p);
            const anim = gsap.timeline({ paused: true }).fromTo(l, { yPercent: 110 }, { yPercent: 0, duration: 1.1, stagger: .1, ease: 'expo.out' }).fromTo(d, { y: 22, opacity: 0 }, { y: 0, opacity: 1, duration: .9, ease: 'power3.out' }, .2);
            const en = i ? (i * 1.15 + .1) : 0;
            ScrollTrigger.create({ trigger: '.proceso', start: i ? () => `top+=${en / tl.duration() * innerHeight * 3} top` : 'top 45%', onEnter: () => anim.play(), onLeaveBack: () => anim.reverse() });
        });

        /* ---------- Platos: el scroll recorre la mesa ---------- */
        mm.add(ESC, () => {
            const sec = $('.platos'), pista = $('.platos-pista'), largo = () => Math.max(0, pista.scrollWidth - innerWidth);
            const alto = () => { sec.style.height = `${innerHeight + largo()}px`; };
            alto(); ScrollTrigger.addEventListener('refreshInit', alto);
            const x = gsap.to(pista, { x: () => -largo(), ease: 'none', scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true } });
            $$('.plato-marco', pista).forEach(m => gsap.fromTo($('img', m), { xPercent: 0 }, { xPercent: -19, ease: 'none', scrollTrigger: { trigger: m, containerAnimation: x, start: 'left right', end: 'right left', scrub: true } }));
            // con teclado, enfocar un plato lo trae a la vista
            const foco = e => { const p = e.target.closest('.plato'); if (p && e.target.matches(':focus-visible')) { $('.platos-fijo').scrollLeft = 0; scrollTo({ top: x.scrollTrigger.start + Math.min(largo(), Math.max(0, p.offsetLeft - innerWidth * .3)) }); } };
            pista.addEventListener('focusin', foco);
            return () => { ScrollTrigger.removeEventListener('refreshInit', alto); pista.removeEventListener('focusin', foco); sec.style.height = ''; };
        });

        /* ---------- Títulos y zonas ---------- */
        ['.platos-intro h2', '.reservas-intro h2', '.gestion h2'].forEach(q => new SplitText(q, { type: 'lines', mask: 'lines', autoSplit: true, onSplit: s => gsap.from(s.lines, { yPercent: 110, duration: 1.2, stagger: .1, ease: 'expo.out', scrollTrigger: { trigger: q, start: 'top 85%' } }) }));
        gsap.from('.zona', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, stagger: .1, ease: 'expo.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: '.zonas', start: 'top 88%' } });
        const marca = new SplitText('.footer-marca', { type: 'chars', tag: 'span' });
        gsap.from(marca.chars, { yPercent: 105, stagger: .04, duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: '.footer', start: 'top 45%' } });

        chispas();
        ScrollTrigger.sort(); ScrollTrigger.refresh();
        if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    };

    /* ---------- Chispas: brasas que flotan sobre la portada ---------- */
    function chispas() {
        const c = $('#chispas'), x = c.getContext('2d'); let w, h, viva = true, raton = 0;
        const punto = document.createElement('canvas'); punto.width = punto.height = 32;
        const g = punto.getContext('2d'), d = g.createRadialGradient(16, 16, 0, 16, 16, 16);
        d.addColorStop(0, 'rgba(255,225,165,1)'); d.addColorStop(.22, 'rgba(245,150,50,.75)'); d.addColorStop(1, 'rgba(200,70,10,0)'); g.fillStyle = d; g.fillRect(0, 0, 32, 32);
        const mide = () => { const k = Math.min(devicePixelRatio, 1.5); w = c.clientWidth; h = c.clientHeight; c.width = w * k; c.height = h * k; x.setTransform(k, 0, 0, k, 0, 0); };
        mide(); addEventListener('resize', mide);
        const nace = (p, y) => Object.assign(p, { x: Math.random() * w, y: y ?? h + 10, r: 1.5 + Math.random() ** 3 * 7, v: 16 + Math.random() * 42, f: Math.random() * 7, a: .35 + Math.random() * .65 });
        const ps = Array.from({ length: innerWidth < 860 ? 22 : 46 }, () => nace({}, Math.random() * h));
        new IntersectionObserver(e => { viva = e[0].isIntersecting; }).observe(c);
        addEventListener('pointermove', e => { raton = (e.clientX / innerWidth - .5) * 26; }, { passive: true });
        gsap.ticker.add((t, dt) => {
            if (!viva) return; dt = Math.min(dt, 50) / 1000;
            x.clearRect(0, 0, w, h); x.globalCompositeOperation = 'lighter';
            for (const p of ps) {
                p.y -= p.v * dt; p.x += (Math.sin(t * .9 + p.f) * 12 + raton * p.r / 5) * dt;
                if (p.y < -12) nace(p);
                x.globalAlpha = p.a * Math.min(1, Math.max(0, p.y / h) * 1.5) * (.7 + .3 * Math.sin(t * 5 + p.f * 3));
                const s = p.r * 2.4; x.drawImage(punto, p.x - s / 2, p.y - s / 2, s, s);
            }
        });
    }

    // Las líneas se parten con la letra definitiva ya cargada
    Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]).then(inicia);
})();
