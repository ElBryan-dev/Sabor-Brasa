/* ==========================================================================
   Quemado: transición entre escenas (color + foto) que se consumen como papel.
   progreso(1.4) = entre la escena 1 y la 2, al 40 % de quemado.
   ========================================================================== */
const Quemado = (() => {
    const VERT = `#version 300 es
    in vec2 p; out vec2 uv; void main(){ uv=vec2(p.x*.5+.5,.5-p.y*.5); gl_Position=vec4(p,0.,1.); }`;
    const FRAG = `#version 300 es
    precision highp float; in vec2 uv; out vec4 o;
    uniform sampler2D ta,tb; uniform vec2 sa,sb,fa,fb; uniform vec3 ca,cb; uniform vec4 ra,rb;
    uniform float ka,kb,q,asp,tiempo,za,zb; uniform vec2 dir;
    const vec3 BRASA=vec3(1.,.23,.07), AJI=vec3(1.,.698,.102), CARBON=vec3(.05,.01,.03);
    float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float ruido(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
    float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ruido(p); p=p*2.03+17.7; a*=.5; } return s; }

    // Bebida dorada: líquido, burbujas y espuma, todo por matemática
    vec3 gaseosa(vec2 u){
        vec2 p=vec2(u.x*asp,u.y);
        float luz=fbm(p*1.6+vec2(tiempo*.05,tiempo*.12));
        vec3 c=mix(vec3(.80,.38,.0),vec3(1.,.80,.12),smoothstep(.15,.85,luz+.35*(1.-u.y)));
        for(int k=0;k<5;k++){
            float e=3.2+float(k)*2.6, col=floor(p.x*e), rc=h21(vec2(col,float(k)*13.));
            vec2 g=vec2(p.x*e,p.y*e*.8+rc*40.+tiempo*(.35+.5*rc)*(1.+.25*float(k)));   // cada columna sube a su ritmo
            vec2 i=vec2(col,floor(g.y)),f=fract(g)-.5; float r=h21(i+float(k)*31.),r2=h21(i.yx+7.3);
            float R=.05+.17*r2*r2; f.x+=(r-.5)*(.9-2.2*R)+.05*sin(tiempo*2.4+r*30.); f.y=(f.y+(r2-.5)*.5)/.8; float d=length(f), g1=.02*(1.+float(k)*.4);
            float on=step(.5,r);
            c+=on*(smoothstep(g1,.0,abs(d-R))*.38+smoothstep(R,.0,d)*.07+smoothstep(R*.32,.0,length(f+R*.42))*.75);
        }
        return c;
    }
    vec3 foto(sampler2D t,vec2 s,vec2 foco,vec4 r,vec2 u,float k,float z){
        if(k>.5&&k<1.5) return gaseosa(u);
        vec2 l=(u-r.xy)/(r.zw-r.xy); float ar=(r.z-r.x)*asp/(r.w-r.y), ai=s.x/s.y;
        vec2 e=ar>ai?vec2(1.,ai/ar):vec2(ar/ai,1.); e*=z;
        vec2 c=clamp(foco,e*.5,1.-e*.5);
        return texture(t,clamp(c+(l-.5)*e,.001,.999)).rgb;
    }
    vec3 escena(sampler2D t,vec2 s,vec2 foco,vec3 c,vec4 r,float k,float z,vec2 u){
        vec2 p=vec2(u.x*asp,u.y);
        vec2 m=(r.xy+r.zw)*.5*vec2(asp,1.), b=(r.zw-r.xy)*.5*vec2(asp,1.);
        vec2 d2=abs(p-m)-b; float d=max(d2.x,d2.y);
        float n=fbm(p*5.+7.), fino=fbm(p*26.);
        float e=d+(n-.5)*.13+(fino-.5)*.022;                       // borde rasgado
        vec3 base=c*(.97+.06*fino);
        base=mix(base,CARBON,smoothstep(.055,.0,e)*.55);
        vec3 f=k>1.5?c:foto(t,s,foco,r,u,k,z);
        f=mix(f,CARBON,smoothstep(-.06,.0,e)*.92);
        vec3 x=mix(f,base,smoothstep(-.002,.002,e));
        float pul=.45+.55*ruido(p*9.+tiempo*.9);
        x+=k>1.5?vec3(0.):BRASA*smoothstep(.009,.0,abs(e))*pul*1.3;
        return x;
    }
    void main(){
        vec2 p=vec2(uv.x*asp,uv.y);
        float f=9.;
        vec2 u=uv;
        if(q>0.&&q<1.){
            float a=dot(dir,vec2(uv.x,1.-uv.y));
            f=a*.7+fbm(p*3.1+3.)*.6-q*1.42+.06;
            u+=vec2(ruido(p*14.-vec2(0,tiempo*3.))-.5,0.)*.02*smoothstep(.22,.0,abs(f)); // aire caliente
        }
        vec3 c;
        if(f>.0) c=escena(ta,sa,fa,ca,ra,ka,za,u); else c=escena(tb,sb,fb,cb,rb,kb,zb,u);
        if(f<8.){
            float g=ruido(p*30.+tiempo*1.5);
            c=mix(c,vec3(.32,.10,.04),smoothstep(.24,.08,f)*.55*step(0.,f));
            c=mix(c,CARBON,smoothstep(.10,.025,f)*step(0.,f));
            c+=BRASA*2.4*smoothstep(.04,.0,abs(f-.01))*(.4+.8*g)+AJI*1.8*smoothstep(.012,.0,abs(f-.004));
            c+=BRASA*.55*smoothstep(.3,.0,abs(f));
            // chispas que suben desde el frente
            for(int k=0;k<3;k++){ float e=12.+7.*float(k); vec2 w=vec2(p.x*e+sin(p.y*7.+tiempo+float(k))*.7,p.y*e+tiempo*(4.+2.*float(k)));
                vec2 i=floor(w),l=fract(w)-.5; float r=h21(i+float(k)*9.);
                c+=AJI*step(.86,r)*smoothstep(.13,.0,length(l+(vec2(r,fract(r*7.))-.5)*.6))*smoothstep(.42,.05,abs(f-.1))*1.6; }
        }
        o=vec4(clamp(c,0.,1.),1.);
    }`;

    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

    // escenas: [{ src, color, foco:[x,y], tipo:'foto'|'gaseosa'|'color' }]   rect(i, ancho, alto) -> [x0,y0,x1,y1] en 0..1
    function crear(canvas, escenas, { rect, dir = [0, 1] }) {
        const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
        if (!gl) return null;
        const p = gl.createProgram();
        for (const [t, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x);
            if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(x)); return null; } }
        gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
        gl.useProgram(p);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        const L = n => gl.getUniformLocation(p, n), u = {};
        'ta tb sa sb fa fb ca cb ra rb ka kb q asp tiempo za zb dir'.split(' ').forEach(n => { u[n] = L(n); });
        gl.uniform1i(u.ta, 0); gl.uniform1i(u.tb, 1); gl.uniform2fv(u.dir, dir);

        const tex = escenas.map(e => {
            const t = gl.createTexture(), x = { t, s: [1, 1], listo: false, pedido: false };
            gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([...hex(e.color).map(v => v * 200), 255]));
            for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
            return x;
        });
        const cargar = i => {
            const x = tex[i]; if (!x || x.pedido) return; x.pedido = true; if (!escenas[i].src) return;
            const im = new Image(); im.decoding = 'async';
            im.onload = async () => {
                try { await im.decode(); } catch (e) { /* onload basta */ }
                gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, x.t);
                gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); x.s = [im.naturalWidth, im.naturalHeight];
            };
            im.src = escenas[i].src;
        };

        let prog = 0, raf = 0, visible = false, W = 0, H = 0, calidad = 1, lentos = 0, antes = 0;
        const t0 = performance.now(), n = escenas.length;
        const medir = () => { W = canvas.offsetWidth; H = canvas.offsetHeight; const d = Math.min(devicePixelRatio || 1, 1.75) * calidad; canvas.width = Math.max(1, W * d); canvas.height = Math.max(1, H * d); };
        const lado = (k, i, zoom) => {
            const e = escenas[i], x = tex[i];
            gl.activeTexture(k === 'a' ? gl.TEXTURE0 : gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, x.t);
            gl.uniform2fv(u['s' + k], x.s); gl.uniform2fv(u['f' + k], e.foco || [.5, .5]); gl.uniform3fv(u['c' + k], hex(e.color));
            gl.uniform4fv(u['r' + k], rect(i, W, H)); gl.uniform1f(u['k' + k], { gaseosa: 1, color: 2 }[e.tipo] || 0); gl.uniform1f(u['z' + k], zoom);
        };
        const cuadro = ahora => {
            raf = requestAnimationFrame(cuadro);
            const dt = ahora - antes; antes = ahora; lentos = dt > 32 ? lentos + 1 : Math.max(0, lentos - 1);
            if (lentos > 30 && calidad > .45) { calidad *= .7; lentos = 0; medir(); }
            const i = Math.min(n - 1, Math.max(0, Math.floor(prog))), j = Math.min(n - 1, i + 1), q = prog - i;
            [i, j, i - 1, i + 2].forEach(cargar);
            gl.viewport(0, 0, canvas.width, canvas.height);
            lado('a', i, .94 - .08 * q); lado('b', j, 1 - .06 * q);
            gl.uniform1f(u.q, q); gl.uniform1f(u.asp, W / H); gl.uniform1f(u.tiempo, (ahora - t0) / 1000);
            gl.drawArrays(gl.TRIANGLES, 0, 3);
        };
        const revisa = () => { cancelAnimationFrame(raf); raf = 0; if (visible && !document.hidden && !api.pausa) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } };
        const api = { progreso(v) { prog = Math.min(n - 1, Math.max(0, v)); }, revisa, pausa: false };
        medir(); new ResizeObserver(medir).observe(canvas);
        new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; revisa(); }).observe(canvas);
        document.addEventListener('visibilitychange', revisa);
        return api;
    }
    return { crear };
})();
