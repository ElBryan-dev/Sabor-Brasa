/* ==========================================================================
   Fuego: simulación de fluidos en WebGL2 (Navier-Stokes simplificado).
   El calor nace de una máscara (letras, carbones...) y sube, gira y se enfría.
   El puntero empuja el aire. Si el equipo no puede, crear() devuelve null y la
   página se queda con su versión estática.
   ========================================================================== */
const Fuego = (() => {
    const VERT = `#version 300 es
    in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

    const COMUN = `#version 300 es
    precision highp float; precision highp sampler2D;
    in vec2 uv; out vec4 o;
    float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*ruido(p); p=p*2.03+17.7; a*=.5; } return s; }
    // Frente de quemado: <0 ya consumido, 0 borde encendido, >0 intacto
    float frente(vec2 u,float asp,float q){ return u.y*.62+fbm(vec2(u.x*asp,u.y)*3.2)*.55-q*1.32+.04; }
    `;

    const FRAG = {
        advectar: `uniform sampler2D v,t; uniform float dt,asp,enfria,resta;
            void main(){ vec2 c=uv-dt*texture(v,uv).xy*vec2(1./asp,1.); o=max(texture(t,c)*exp(-dt*enfria)-vec4(resta*dt,0,0,0),vec4(-9.)); }`,
        fuerza: `uniform sampler2D v,t; uniform vec2 px; uniform float dt,asp,tiempo,empuje,viento;
            float rot(vec2 u){ return texture(v,u+vec2(px.x,0)).y-texture(v,u-vec2(px.x,0)).y-texture(v,u+vec2(0,px.y)).x+texture(v,u-vec2(0,px.y)).x; }
            void main(){
                vec2 a=texture(v,uv).xy; float T=max(texture(t,uv).x,0.);
                float c=rot(uv);
                vec2 g=vec2(abs(rot(uv+vec2(0,px.y)))-abs(rot(uv-vec2(0,px.y))),abs(rot(uv-vec2(px.x,0)))-abs(rot(uv+vec2(px.x,0))));
                a+=normalize(g+1e-5)*c*dt*7.;
                float n=ruido(vec2(uv.x*asp*7.,uv.y*7.-tiempo*2.2))-.5;
                a+=dt*T*vec2(n*3.4+viento,empuje);
                vec2 b=smoothstep(vec2(0.),vec2(.02),uv)*smoothstep(vec2(0.),vec2(.02),1.-uv);
                o=vec4(clamp(a,-3.,3.)*b.x*b.y,0,1);
            }`,
        fuente: `uniform sampler2D t,m; uniform float asp,tiempo,enciende,quema,fuerza,dt;
            void main(){
                float T=texture(t,uv).x;
                float k=texture(m,uv).r;
                float n=fbm(vec2(uv.x*asp*9.,uv.y*9.-tiempo*1.4)+tiempo*.35);
                float on=smoothstep(0.,.12,enciende*1.4-uv.x-.2*ruido(uv*9.));
                float viva=quema>0.?smoothstep(.0,.05,frente(uv,asp,quema)):1.;
                float s=k*on*viva*smoothstep(.42,.72,n)*fuerza;
                if(quema>0.001&&quema<.999){ float f=frente(uv,asp,quema); s=max(s,smoothstep(.035,.0,abs(f-.01))*(.55+.6*n)); }
                o=vec4(max(T,mix(T,s,min(1.,dt*22.))),0,0,1);
            }`,
        soplo: `uniform sampler2D t; uniform vec2 pt; uniform vec3 val; uniform float asp,r;
            void main(){ vec2 d=(uv-pt)*vec2(asp,1.); o=texture(t,uv)+vec4(val,0)*exp(-dot(d,d)/r); }`,
        divergencia: `uniform sampler2D v; uniform vec2 px;
            void main(){ o=vec4(.5*(texture(v,uv+vec2(px.x,0)).x-texture(v,uv-vec2(px.x,0)).x+texture(v,uv+vec2(0,px.y)).y-texture(v,uv-vec2(0,px.y)).y),0,0,1); }`,
        presion: `uniform sampler2D pr,d; uniform vec2 px;
            void main(){ o=vec4((texture(pr,uv+vec2(px.x,0)).x+texture(pr,uv-vec2(px.x,0)).x+texture(pr,uv+vec2(0,px.y)).x+texture(pr,uv-vec2(0,px.y)).x-texture(d,uv).x)*.25,0,0,1); }`,
        gradiente: `uniform sampler2D v,pr; uniform vec2 px;
            void main(){ o=vec4(texture(v,uv).xy-.5*vec2(texture(pr,uv+vec2(px.x,0)).x-texture(pr,uv-vec2(px.x,0)).x,texture(pr,uv+vec2(0,px.y)).x-texture(pr,uv-vec2(0,px.y)).x),0,1); }`,
        halo: `uniform sampler2D t; uniform vec2 paso;
            void main(){ float s=0.,w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/14.); s+=g*texture(t,uv+paso*float(i)).x; w+=g; } o=vec4(s/w,0,0,1); }`,
        pintar: `uniform sampler2D t,m,hl; uniform float asp,tiempo,enciende,quema,letras,transparente;
            const vec3 MORADA=vec3(.141,.039,.122), BRASA=vec3(1.,.23,.07), AJI=vec3(1.,.698,.102), CREMA=vec3(1.,.953,.84);
            vec3 rampa(float T){ vec3 c=mix(vec3(.38,.02,.13),BRASA,smoothstep(.1,.42,T)); c=mix(c,AJI,smoothstep(.4,.78,T)); return mix(c,CREMA,smoothstep(.85,1.25,T)); }
            void main(){
                float T=max(texture(t,uv).x,0.), H=max(texture(hl,uv).x,0.);
                vec2 q=vec2(uv.x*asp,uv.y);
                float a=smoothstep(.04,.34,T);
                vec3 llama=rampa(T);
                if(transparente>.5){ vec3 luz=BRASA*H*.55; float al=max(a,clamp(H*.6,0.,1.)); o=vec4(llama*a+luz*(1.-a),al); return; }
                // pared del horno iluminada por el fuego
                vec3 c=MORADA*(1.+.35*(fbm(q*5.)-.5))+vec3(.95,.2,.12)*pow(H,1.15)*.62+vec3(.5,.02,.2)*H*.25;
                // letras: carbón frío que prende de izquierda a derecha
                float m1=texture(m,uv+vec2(0.,.0015*sin(uv.x*60.+tiempo*3.)*H)).r*letras;
                float on=smoothstep(0.,.14,enciende*1.4-uv.x-.2*ruido(uv*9.));
                float n=fbm(q*7.+vec2(tiempo*.12,-tiempo*.3)), g=fbm(q*22.-tiempo*.15);
                vec3 brasa=mix(BRASA,AJI,smoothstep(.28,.55,n)); brasa=mix(brasa,CREMA,smoothstep(.6,.8,n)*.7);
                brasa=mix(vec3(.62,.09,.03),brasa,smoothstep(.27,.42,g));
                vec3 carbon=vec3(.33,.13,.29)*(.75+.5*g);
                c=mix(c,mix(carbon,brasa,on),smoothstep(.35,.65,m1));
                c=mix(c,llama,a*mix(.92,.28,m1*on));
                float al=1.;
                if(quema>0.){ float f=frente(uv,asp,quema);
                    c=mix(c,vec3(.05,.01,.03),smoothstep(.16,.03,f)*.9*(1.-a));
                    c+=BRASA*2.2*smoothstep(.045,.0,abs(f-.012))*(.55+.7*g)+AJI*1.4*smoothstep(.014,.0,abs(f-.006));
                    al=smoothstep(-.004,.004,f); al=max(al,a*step(-.4,f)*smoothstep(-.25,0.,f)); }
                c+=(h21(gl_FragCoord.xy+tiempo)-.5)*.018;
                o=vec4(clamp(c,0.,1.)*al,al);
            }`
    };

    function crear(canvas, op = {}) {
        const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
        if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
        gl.getExtension('OES_texture_float_linear');

        const prog = {};
        const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s);
            if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
        try {
            const v = sh(gl.VERTEX_SHADER, VERT);
            for (const k in FRAG) {
                const p = gl.createProgram();
                gl.attachShader(p, v); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, COMUN + FRAG[k]));
                gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
                if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
                const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
                for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = [gl.getUniformLocation(p, a.name), a.type]; }
                prog[k] = { p, u };
            }
        } catch (e) { console.warn('Fuego no disponible:', e.message); return null; }

        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

        const fbo = (w, h) => {
            const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
            for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
            const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
            gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
            return { tex, f, w, h };
        };
        const doble = (w, h) => { let a = fbo(w, h), b = fbo(w, h); return { get r() { return a; }, get w() { return b; }, gira() { [a, b] = [b, a]; }, todo: () => [a, b] }; };
        const borra = x => x && (x.todo ? x.todo() : [x]).forEach(t => { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.f); });

        const usa = (k, destino, unis) => {
            const { p, u } = prog[k]; gl.useProgram(p); let slot = 0;
            for (const n in unis) {
                if (!u[n]) continue; const [loc, tipo] = u[n], val = unis[n];
                if (tipo === gl.SAMPLER_2D) { gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, val); gl.uniform1i(loc, slot++); }
                else if (tipo === gl.FLOAT) gl.uniform1f(loc, val);
                else if (tipo === gl.FLOAT_VEC2) gl.uniform2fv(loc, val);
                else gl.uniform3fv(loc, val);
            }
            gl.bindFramebuffer(gl.FRAMEBUFFER, destino ? destino.f : null);
            gl.viewport(0, 0, destino ? destino.w : canvas.width, destino ? destino.h : canvas.height);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };

        const mascara = gl.createTexture();
        const lienzo = document.createElement('canvas');
        let vel, calor, pres, div, h1, h2, asp = 1, calidad = 1, W = 0, H = 0;

        function medir(forzar) {
            const r = canvas.getBoundingClientRect(), w = Math.round(canvas.offsetWidth || r.width), h = Math.round(canvas.offsetHeight || r.height);
            if (!w || !h) return;
            if (!forzar && w === W && h === H) return;
            W = w; H = h; asp = w / h;
            const d = Math.min(devicePixelRatio || 1, w < 800 ? 1.75 : 1.5) * calidad;
            canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
            [vel, calor, pres, div, h1, h2].forEach(borra);
            // la rejilla se calcula sobre el lado corto para que las celdas sean cuadradas
            const esc = n => { const k = asp > 1 ? [n * asp, n] : [n, n / asp]; return k.map(x => Math.max(8, Math.round(x))); };
            const s = esc(calidad < .6 ? 72 : 120), c = esc(calidad < .6 ? 200 : 380), g = esc(48);
            vel = doble(...s); pres = doble(...s); div = fbo(...s); calor = doble(...c); h1 = fbo(...g); h2 = fbo(...g);
            redibujar();
        }

        function redibujar() {
            const k = Math.min(1.5, Math.max(1, canvas.width / W));
            lienzo.width = Math.round(W * k); lienzo.height = Math.round(H * k);
            const ctx = lienzo.getContext('2d');
            ctx.fillStyle = '#000'; ctx.fillRect(0, 0, lienzo.width, lienzo.height);
            ctx.setTransform(k, 0, 0, k, 0, 0); ctx.fillStyle = '#fff';
            op.fuente(ctx, W, H);
            gl.bindTexture(gl.TEXTURE_2D, mascara);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lienzo);
            for (const [q, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, q, v);
        }

        const est = { enciende: op.enciende ?? 1, quema: 0, viento: 0, fuerza: op.fuerza ?? 1.15 };
        const soplos = [];
        let raf = 0, antes = 0, t = Math.random() * 40, lentos = 0, cuadros = 0;

        function paso(dt) {
            t += dt;
            const px = [1 / vel.r.w, 1 / vel.r.h];
            usa('advectar', vel.w, { v: vel.r.tex, t: vel.r.tex, dt, asp, enfria: .5, resta: 0 }); vel.gira();
            usa('fuerza', vel.w, { v: vel.r.tex, t: calor.r.tex, px, dt, asp, tiempo: t, empuje: op.empuje ?? 2.6, viento: est.viento }); vel.gira();
            for (const s of soplos.splice(0)) {
                usa('soplo', vel.w, { t: vel.r.tex, pt: [s.x, s.y], val: [s.dx, s.dy, 0], asp, r: .006 }); vel.gira();
                usa('soplo', calor.w, { t: calor.r.tex, pt: [s.x, s.y], val: [s.c, 0, 0], asp, r: .0009 }); calor.gira();
            }
            usa('divergencia', div, { v: vel.r.tex, px });
            for (let i = 0; i < (calidad < .6 ? 8 : 14); i++) { usa('presion', pres.w, { pr: pres.r.tex, d: div.tex, px }); pres.gira(); }
            usa('gradiente', vel.w, { v: vel.r.tex, pr: pres.r.tex, px }); vel.gira();
            usa('fuente', calor.w, { t: calor.r.tex, m: mascara, asp, tiempo: t, dt, enciende: est.enciende, quema: est.quema, fuerza: est.fuerza }); calor.gira();
            usa('advectar', calor.w, { v: vel.r.tex, t: calor.r.tex, dt, asp, enfria: op.enfria ?? 1.5, resta: op.resta ?? .42 }); calor.gira();
        }

        function cuadro(ahora) {
            raf = requestAnimationFrame(cuadro);
            const real = (ahora - antes) / 1000; antes = ahora;
            const dt = Math.min(Math.max(real, .004), .033);
            // si el equipo no da la talla, baja la resolución por pasos
            if (++cuadros > 20) { lentos = real > .03 ? lentos + 1 : Math.max(0, lentos - 1); if (lentos > 25 && calidad > .4) { calidad *= .68; lentos = 0; cuadros = 0; medir(true); } }
            paso(dt);
            usa('halo', h1, { t: calor.r.tex, paso: [1.6 / h1.w, 0] });
            usa('halo', h2, { t: h1.tex, paso: [0, 1.6 / h1.h] });
            usa('pintar', null, { t: calor.r.tex, m: mascara, hl: h2.tex, asp, tiempo: t, enciende: est.enciende, quema: est.quema, letras: op.letras === false ? 0 : 1, transparente: op.transparente ? 1 : 0 });
        }

        const api = {
            est, medir, redibujar,
            soplar(x, y, dx, dy, c = .25) { if (soplos.length < 6) soplos.push({ x, y, dx, dy, c }); },
            seguir(zona) {
                let ux = null, uy = null;
                zona.addEventListener('pointermove', e => {
                    const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = 1 - (e.clientY - r.top) / r.height;
                    if (ux !== null) { const dx = (x - ux) * asp, dy = y - uy, v = Math.hypot(dx, dy); if (v > .0005) api.soplar(x, y, dx * 16, dy * 16, Math.min(.45, v * 9)); }
                    ux = x; uy = y;
                }, { passive: true });
                zona.addEventListener('pointerleave', () => { ux = null; });
            },
            play() { if (!raf) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } },
            stop() { cancelAnimationFrame(raf); raf = 0; }
        };

        medir(true);
        let espera; new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(() => medir(), 120); }).observe(canvas);
        // Solo gasta GPU cuando está a la vista
        let visible = false; const revisa = () => (visible && !document.hidden && !api.pausa ? api.play() : api.stop());
        api.revisa = revisa;
        new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; revisa(); }).observe(canvas);
        document.addEventListener('visibilitychange', revisa);
        canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.stop(); canvas.dispatchEvent(new Event('fuegoperdido')); });
        return api;
    }

    return { crear };
})();
