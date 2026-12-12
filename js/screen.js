/* ==========================================================================
   Tela curva (monitor ultrawide curvo)
   --------------------------------------------------------------------------
   Uma superficie cilindrica REAL, nao uma inclinacao:

   1) A SUPERFICIE (foto, vidro dos paineis, bordas, sombras, moldura) e uma malha
      subdividida em WebGL. Cada vertice e deformado sobre o mesmo arco e projetado
      por uma camera em perspectiva. As bordas de cima e de baixo acompanham o arco.

   2) O CONTEUDO (texto, botoes, notas) continua DOM de verdade, para manter edicao,
      foco, selecao e hover. Cada bloco recebe uma transformacao 3D calculada com a
      MESMA matematica do shader, entao fica assentado na superficie curva.

   Geometria (px de CSS, origem no centro da tela):
       u  = posicao horizontal "planificada" (comprimento de arco)
       theta = u / R
       X = R sin(theta)           Z = -sg * R (1 - cos(theta))
       k = D / (D - Z)            (perspectiva; Z>0 = mais perto de quem olha)
       tela = (cx + X k , cy + v k)

   Ajustes rapidos: CFG abaixo. No console: __curve.set({edges:'front'}).
   -------------------------------------------------------------------------- */
(function () {
  'use strict';

  var CFG = {
    minW: 761,        // abaixo disso (celular): sem curva
    edges: 'front',   // 'front' = monitor curvo fisico: bordas avancam e abracam quem olha | 'back' = centro mais perto, bordas recuam (convexo)
                      // dica: abra o site com ?curva=back ou ?curva=front para comparar sem editar o codigo
    kappa: 1.5,       // distancia da camera / raio do cilindro (menor = perspectiva mais forte)
    angle: 0,         // angulo da borda em graus; 0 = automatico (cresce em telas mais largas)
    margin: 8,        // folga entre a tela e a janela
    bezel: 5,         // espessura da moldura (px)
    rs: 36,           // raio dos cantos da tela
    insL: 40, insR: 40, insT: 68, insB: 26   // area util dentro da tela (onde ficam os paineis)
  };

  var root = document.documentElement;
  try { var qm = /[?&]curva=(front|back)/.exec(location.search); if (qm) CFG.edges = qm[1]; } catch (e) { }
  var LEAF = '.brand,.side .sec,.rside .sec,.nav>button,.modes>button,.tl2>.it,.tfoot>*,.pop,.prof,.foot>.it,.head>div,.head>.tools,.grid>*';
  var PANELS = ['.side', '.main', '.rside'];

  var active = false, G = null, gl = null, cv = null, glare = null, probe = null;
  var prog = null, vao = null, nIdx = 0, tex = null, texW = 1, texH = 1, hasTex = 0, U = {};
  var leaves = [], panels = [], raf = 0, sraf = 0, ro = null, mo = null, glReady = false;
  var theme = { glass: [0.29, 0.29, 0.31, 0.58], line: [1, 1, 1, 0.28], ovl: [0, 0, 0, 0] };
  var themeFrom = null, themeTo = null, themeT0 = 0;
  var PAN = new Float32Array(12), PANR = new Float32Array(3);

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function f(n) { return (Math.round(n * 100) / 100) + ''; }

  /* ---------- geometria ---------- */
  function geom() {
    var W = window.innerWidth, H = window.innerHeight, m = CFG.margin;
    var ar = W / H;
    var deg = CFG.angle || clamp(24 + (ar - 1.7) * 9, 22, 33);
    var ang = deg * Math.PI / 180;
    var sg = CFG.edges === 'front' ? -1 : 1;
    var kap = CFG.kappa;
    var sE = kap / (kap + sg * (1 - Math.cos(ang)));     // escala (perspectiva) nas bordas
    var g = (Math.sin(ang) / ang) * sE;                   // metade da largura projetada / metade planificada
    var A = (W / 2 - m) / g;                              // meia largura (arco) para a tela encostar na janela
    var B = (H / 2 - m) / Math.max(1, sE);                // meia altura
    var R = A / ang;
    return { W: W, H: H, cx: W / 2, cy: H / 2, A: A, B: B, R: R, D: kap * R, sg: sg, ang: ang, sE: sE };
  }
  function proj(g, u, v) {
    var th = u / g.R, X = g.R * Math.sin(th), Z = -g.sg * g.R * (1 - Math.cos(th)), k = g.D / (g.D - Z);
    return [g.cx + X * k, g.cy + v * k];
  }
  function unprojX(g, xs) {                                // x de tela -> u (bisseccao; x(u) e monotonica)
    var lo = -g.A * 1.2, hi = g.A * 1.2, i, mid;
    for (i = 0; i < 28; i++) { mid = (lo + hi) / 2; if (proj(g, mid, 0)[0] < xs) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  }

  /* transformacao de um bloco plano para o cilindro (centro do bloco encosta na superficie) */
  function leafTransform(g, left, top, w, h) {
    var lcx = w / 2, lcy = h / 2, u = left + lcx - g.cx, th = u / g.R;
    var dx = g.R * Math.sin(th) - u, dz = -g.sg * g.R * (1 - Math.cos(th));
    var vx = g.cx - left, vy = g.cy - top;
    return 'translate(' + f(vx) + 'px,' + f(vy) + 'px) perspective(' + f(g.D) + 'px) translate(' + f(-vx) + 'px,' + f(-vy) + 'px) ' +
      'translate(' + f(lcx) + 'px,' + f(lcy) + 'px) translate3d(' + f(dx) + 'px,0,' + f(dz) + 'px) rotateY(' + (g.sg * th).toFixed(5) + 'rad) ' +
      'translate(' + f(-lcx) + 'px,' + f(-lcy) + 'px)';
  }

  /* ---------- tema (cores lidas das variaveis CSS) ---------- */
  function cssColor(v) {
    probe.style.background = 'var(' + v + ')';
    var m = getComputedStyle(probe).backgroundColor.match(/[\d.]+/g) || [0, 0, 0, 0];
    return [m[0] / 255, m[1] / 255, m[2] / 255, m[3] !== undefined ? +m[3] : 1];
  }
  function readTheme(animate) {
    if (!probe) return;
    var t = { glass: cssColor('--glass'), line: cssColor('--line'), ovl: cssColor('--ovl') };
    if (!animate) { theme = t; return; }
    themeFrom = JSON.parse(JSON.stringify(theme)); themeTo = t; themeT0 = performance.now();
    requestAnimationFrame(tweenTheme);
  }
  function tweenTheme(now) {
    if (!themeTo) return;
    var k = clamp((now - themeT0) / 450, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, key, i;
    for (key in themeTo) for (i = 0; i < 4; i++) theme[key][i] = themeFrom[key][i] + (themeTo[key][i] - themeFrom[key][i]) * e;
    draw();
    if (k < 1) requestAnimationFrame(tweenTheme); else themeTo = null;
  }

  /* ---------- WebGL ---------- */
  var VS = '#version 300 es\nprecision highp float;\nin vec2 aUV;\nuniform vec2 uView,uC,uHalf;\nuniform float uR,uD,uSg;\nout vec2 vP;\n' +
    'void main(){vec2 p=aUV*uHalf;float th=p.x/uR;float X=uR*sin(th);float Z=-uSg*uR*(1.0-cos(th));float k=uD/(uD-Z);' +
    'vec2 s=uC+vec2(X*k,p.y*k);vP=p;gl_Position=vec4(s.x/uView.x*2.0-1.0,1.0-s.y/uView.y*2.0,0.0,1.0);}';

  var FS = '#version 300 es\nprecision highp float;\nin vec2 vP;\nout vec4 o;\n' +
    'uniform vec2 uScr,uTexSz;uniform float uRs,uBez,uHasTex;uniform sampler2D uTex;\n' +
    'uniform vec4 uGlass,uLine,uOvl;uniform vec4 uPan[3];uniform float uPanR[3];uniform int uNP;\n' +
    'float sdRB(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return min(max(q.x,q.y),0.0)+length(max(q,0.0))-r;}\n' +
    'void main(){\n' +
    '  float aa=max(fwidth(vP.x),fwidth(vP.y))*0.75+1e-4;\n' +
    '  float sdS=sdRB(vP,uScr,uRs);\n' +
    '  float inS=1.0-smoothstep(-aa,aa,sdS);\n' +
    '  float inB=1.0-smoothstep(-aa,aa,sdS-uBez);\n' +
    '  vec3 col=vec3(0.388,0.333,0.310);\n' +
    '  if(uHasTex>0.5){vec2 box=uScr*2.0;float sc=max(box.x/uTexSz.x,box.y/uTexSz.y);vec2 disp=uTexSz*sc;vec2 off=(box-disp)*vec2(0.5,0.42);col=texture(uTex,(vP+uScr-off)/disp).rgb;}\n' +
    '  col=mix(col,uOvl.rgb,uOvl.a);\n' +
    '  for(int i=0;i<3;i++){\n' +
    '    if(i>=uNP)break;\n' +
    '    vec2 c=uPan[i].xy,h=uPan[i].zw;float r=uPanR[i];vec2 p=vP-c;\n' +
    '    float sd=sdRB(p,h,r);float cvg=1.0-smoothstep(-aa,aa,sd);\n' +
    '    float ssd=sdRB(p-vec2(0.0,36.0),max(h-26.0,vec2(1.0)),max(r-26.0,2.0));\n' +
    '    col=mix(col,vec3(0.0),(1.0-smoothstep(-50.0,50.0,ssd))*0.55*(1.0-cvg));\n' +
    '    col=mix(col,uGlass.rgb,uGlass.a*cvg);\n' +
    '    float ring=cvg-(1.0-smoothstep(-aa,aa,sd+1.0));\n' +
    '    col=mix(col,uLine.rgb,uLine.a*clamp(ring,0.0,1.0));\n' +
    '    vec2 hi=max(h-1.0,vec2(1.0));float ri=max(r-1.0,0.0);\n' +
    '    float inn=1.0-smoothstep(-aa,aa,sdRB(p,hi,ri));\n' +
    '    float dn=1.0-smoothstep(-aa,aa,sdRB(p-vec2(0.0,1.0),hi,ri));\n' +
    '    float up=1.0-smoothstep(-aa,aa,sdRB(p+vec2(0.0,1.0),hi,ri));\n' +
    '    col=mix(col,vec3(1.0),0.38*clamp(inn-dn,0.0,1.0));\n' +
    '    col=mix(col,vec3(1.0),0.08*clamp(inn-up,0.0,1.0));\n' +
    '  }\n' +
    '  float t=clamp(vP.y/uScr.y*0.5+0.5,0.0,1.0);\n' +
    '  vec3 bez=vec3(0.028)+vec3(0.07)*(1.0-t);\n' +
    '  float rim=clamp(inB-(1.0-smoothstep(-aa,aa,sdS-uBez+1.0)),0.0,1.0);\n' +
    '  vec3 outc=mix(bez,col,inS)+vec3(0.10)*rim*(1.0-inS);\n' +
    '  o=vec4(outc*inB,inB);\n' +
    '}';

  function shader(type, src) {
    var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); }
    return s;
  }
  function buildGL() {
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    var names = ['uView', 'uC', 'uHalf', 'uR', 'uD', 'uSg', 'uScr', 'uTexSz', 'uRs', 'uBez', 'uHasTex', 'uTex', 'uGlass', 'uLine', 'uOvl', 'uPan', 'uPanR', 'uNP'], i;
    for (i = 0; i < names.length; i++) U[names[i]] = gl.getUniformLocation(prog, names[i]);
    // malha subdividida: NX x NY celulas, vertices em [-1,1]
    var NX = 192, NY = 6, vx, vy, verts = [], idx = [];
    for (vy = 0; vy <= NY; vy++) for (vx = 0; vx <= NX; vx++) verts.push(vx / NX * 2 - 1, vy / NY * 2 - 1);
    for (vy = 0; vy < NY; vy++) for (vx = 0; vx < NX; vx++) {
      var a = vy * (NX + 1) + vx, b = a + 1, c = a + NX + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
    nIdx = idx.length;
    vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'aUV'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
    loadTexture();
  }
  function loadTexture() {
    var img = new Image(), tried = 0;
    img.onload = function () {
      try {
        tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        texW = img.naturalWidth; texH = img.naturalHeight; hasTex = 1; draw();
      } catch (e) { hasTex = 0; }
    };
    img.onerror = function () { if (!tried++) img.src = 'css/bg.jpg'; };
    img.src = 'css/bg.webp';
  }
  function initGL() {
    cv = document.getElementById('scr');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'scr'; cv.setAttribute('aria-hidden', 'true'); document.body.insertBefore(cv, document.body.firstChild); }
    gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return false;
    try { buildGL(); } catch (e) { if (window.console) console.warn('[tela curva] WebGL falhou:', e); gl = null; return false; }
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); glReady = false; });
    cv.addEventListener('webglcontextrestored', function () { try { buildGL(); glReady = true; draw(); } catch (e) { } });
    glReady = true;
    return true;
  }

  function draw() {
    if (!glReady || !gl || !G) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(G.W * dpr), h = Math.round(G.H * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(prog);
    gl.uniform2f(U.uView, G.W, G.H); gl.uniform2f(U.uC, G.cx, G.cy);
    gl.uniform2f(U.uHalf, G.A + CFG.bezel + 3, G.B + CFG.bezel + 3);
    gl.uniform1f(U.uR, G.R); gl.uniform1f(U.uD, G.D); gl.uniform1f(U.uSg, G.sg);
    gl.uniform2f(U.uScr, G.A, G.B); gl.uniform1f(U.uRs, CFG.rs); gl.uniform1f(U.uBez, CFG.bezel);
    gl.uniform1f(U.uHasTex, hasTex); gl.uniform2f(U.uTexSz, texW, texH);
    if (hasTex) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.uTex, 0); }
    gl.uniform4fv(U.uGlass, theme.glass); gl.uniform4fv(U.uLine, theme.line); gl.uniform4fv(U.uOvl, theme.ovl);
    var i, n = 0;
    for (i = 0; i < panels.length && n < 3; i++, n++) {
      PAN[n * 4] = panels[i].x; PAN[n * 4 + 1] = panels[i].y; PAN[n * 4 + 2] = panels[i].hw; PAN[n * 4 + 3] = panels[i].hh; PANR[n] = panels[i].r;
    }
    gl.uniform4fv(U.uPan, PAN); gl.uniform1fv(U.uPanR, PANR); gl.uniform1i(U.uNP, n);
    gl.bindVertexArray(vao);
    gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0);
  }

  /* ---------- contorno da tela (recortes) e brilho ---------- */
  function outline(g, grow) {
    var pts = [], A = g.A + grow, B = g.B + grow, r = CFG.rs + grow, i, n = 56, c, a;
    function P(u, v) { var q = proj(g, u, v); pts.push(f(q[0]) + 'px ' + f(q[1]) + 'px'); }
    for (i = 0; i <= n; i++) P(-A + r + (2 * A - 2 * r) * i / n, -B);
    for (i = 1; i <= 12; i++) { a = -Math.PI / 2 + (Math.PI / 2) * i / 12; P(A - r + r * Math.cos(a), -B + r + r * Math.sin(a)); }
    for (i = 0; i <= n; i++) P(A, -B + r + (2 * B - 2 * r) * i / n);
    for (i = 1; i <= 12; i++) { a = (Math.PI / 2) * i / 12; P(A - r + r * Math.cos(a), B - r + r * Math.sin(a)); }
    for (i = 0; i <= n; i++) P(A - r - (2 * A - 2 * r) * i / n, B);
    for (i = 1; i <= 12; i++) { a = Math.PI / 2 + (Math.PI / 2) * i / 12; P(-A + r + r * Math.cos(a), B - r + r * Math.sin(a)); }
    for (i = 0; i <= n; i++) P(-A, B - r - (2 * B - 2 * r) * i / n);
    for (i = 1; i < 12; i++) { a = Math.PI + (Math.PI / 2) * i / 12; P(-A + r + r * Math.cos(a), -B + r + r * Math.sin(a)); }
    return 'polygon(' + pts.join(',') + ')';
  }
  function buildGlare(g) {
    if (!glare) { glare = document.getElementById('glare'); if (!glare) { glare = document.createElement('div'); glare.id = 'glare'; glare.setAttribute('aria-hidden', 'true'); document.body.appendChild(glare); } }
    var N = 32, i, dark = [], light = [], xs, u, t, e, s;
    for (i = 0; i <= N; i++) {
      xs = g.W * i / N; u = unprojX(g, xs); t = clamp(Math.abs(u) / g.A, 0, 1);
      e = Math.pow(t, 2.3) * 0.34;                                           // as pontas ficam mais escuras (anguladas / mais longe)
      s = 0.055 * Math.exp(-Math.pow((u + g.A * 0.42) / (g.A * 0.22), 2));   // reflexo suave de uma janela, no lado esquerdo
      dark.push('rgba(0,0,0,' + e.toFixed(3) + ') ' + (i / N * 100).toFixed(2) + '%');
      light.push('rgba(255,255,255,' + s.toFixed(3) + ') ' + (i / N * 100).toFixed(2) + '%');
    }
    glare.style.background = 'linear-gradient(90deg,' + light.join(',') + '),linear-gradient(90deg,' + dark.join(',') + ')';
    var clip = outline(g, 0);
    glare.style.clipPath = clip; glare.style.webkitClipPath = clip;
    root.style.setProperty('--sclip', clip);
  }

  /* recorte curvo para rolagens: a borda reta de uma area rolavel vira a curva certa na projecao */
  function curvedClip(g, r) {
    var pts = [], n = 40, i, u, q, l = r.left - g.cx, rr = r.right - g.cx, top = r.top - g.cy, bot = r.bottom - g.cy, pad = 80;
    for (i = 0; i <= n; i++) { u = l + (rr - l) * i / n; q = proj(g, u, top); pts.push(f(q[0] - r.left) + 'px ' + f(q[1] - r.top) + 'px'); }
    for (i = n; i >= 0; i--) { u = l + (rr - l) * i / n; q = proj(g, u, bot); pts.push(f(q[0] - r.left) + 'px ' + f(q[1] - r.top) + 'px'); }
    return 'polygon(' + pts.join(',') + ')';
  }

  /* ---------- passada de layout ---------- */
  function setVar(n, v) { if (root.style.getPropertyValue(n) !== v) root.style.setProperty(n, v); }
  function layout() {
    raf = 0;
    if (!active) return;
    G = geom();
    setVar('--fx', f(G.cx - G.A + CFG.insL) + 'px'); setVar('--fy', f(G.cy - G.B + CFG.insT) + 'px');
    setVar('--fw', f(2 * G.A - CFG.insL - CFG.insR) + 'px'); setVar('--fh', f(2 * G.B - CFG.insT - CFG.insB) + 'px');

    var els = document.querySelectorAll(LEAF), i, el, r, rec;
    for (i = 0; i < els.length; i++) els[i].style.transform = '';       // mede o layout plano
    leaves = [];
    for (i = 0; i < els.length; i++) {
      el = els[i]; r = el.getBoundingClientRect();
      if (!r.width || !r.height) { el.removeAttribute('data-cv'); continue; }
      if (!el.hasAttribute('data-cv')) el.setAttribute('data-cv', '');
      rec = { el: el, left: r.left, top: r.top, w: r.width, h: r.height, sc: el.closest('.grid'), sc0: 0, sTop: 0, sBot: 0 };
      if (rec.sc) { var sr = rec.sc.getBoundingClientRect(); rec.sc0 = rec.sc.scrollTop; rec.sTop = sr.top; rec.sBot = sr.bottom; bindScroll(rec.sc); }
      leaves.push(rec);
      if (ro) ro.observe(el);
    }
    panels = [];
    for (i = 0; i < PANELS.length; i++) {
      el = document.querySelector(PANELS[i]); if (!el) continue;
      r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
      panels.push({ x: r.left + r.width / 2 - G.cx, y: r.top + r.height / 2 - G.cy, hw: r.width / 2, hh: r.height / 2, r: parseFloat(getComputedStyle(el).borderTopLeftRadius) || 44 });
      if (ro) ro.observe(el);
    }
    var gr = document.querySelector('.grid');
    if (gr) { var rr2 = gr.getBoundingClientRect(), cp = curvedClip(G, rr2); gr.style.clipPath = cp; gr.style.webkitClipPath = cp; }
    for (i = 0; i < leaves.length; i++) applyLeaf(leaves[i]);
    draw(); buildGlare(G);
  }
  function applyLeaf(rec) {
    var top = rec.top;
    if (rec.sc) {
      top -= rec.sc.scrollTop - rec.sc0;
      if (top + rec.h < rec.sTop - 240 || top > rec.sBot + 240) { rec.el.style.transform = ''; return; }   // fora da vista: sem camada extra
    }
    rec.el.style.transform = leafTransform(G, rec.left, top, rec.w, rec.h);
  }
  function bindScroll(sc) {
    if (sc.__cvb) return; sc.__cvb = 1;
    sc.addEventListener('scroll', function () {
      if (sraf) return;
      sraf = requestAnimationFrame(function () { sraf = 0; if (!active || !G) return; for (var i = 0; i < leaves.length; i++) if (leaves[i].sc === sc) applyLeaf(leaves[i]); });
    }, { passive: true });
  }
  function schedule() { if (active && !raf) raf = requestAnimationFrame(layout); }

  /* ---------- liga / desliga ---------- */
  function clearAll() {
    var els = document.querySelectorAll('[data-cv]'), i;
    for (i = 0; i < els.length; i++) { els[i].style.transform = ''; els[i].removeAttribute('data-cv'); }
    var gr = document.querySelector('.grid'); if (gr) { gr.style.clipPath = ''; gr.style.webkitClipPath = ''; }
    root.style.removeProperty('--sclip');
  }
  function on() {
    if (active) return;
    if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;pointer-events:none;visibility:hidden'; document.body.appendChild(probe); }
    if (!gl && !initGL()) { root.classList.remove('cv'); return; }
    readTheme(false);
    active = true; root.classList.add('cv');
    layout();
  }
  function off() {
    if (!active && !root.classList.contains('cv')) return;
    active = false; root.classList.remove('cv'); clearAll();
  }
  function sync() { if (window.matchMedia('(min-width:' + CFG.minW + 'px)').matches) on(); else off(); }

  function start() {
    sync();
    window.addEventListener('resize', function () { sync(); schedule(); });
    if ('ResizeObserver' in window) ro = new ResizeObserver(schedule);
    var slab = document.getElementById('slab') || document.body;
    mo = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var t = list[i].target;
        if (t && t.nodeType === 1 && t.closest && t.closest('.nb')) continue;      // digitar numa nota nao refaz o layout
        schedule(); return;
      }
    });
    mo.observe(slab, { childList: true, subtree: true });
    var rs = document.getElementById('rside'); if (rs) mo.observe(rs, { childList: true });
    new MutationObserver(function () { if (active) readTheme(true); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    slab.addEventListener('animationend', schedule); slab.addEventListener('transitionend', schedule);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
    window.addEventListener('load', schedule);
  }

  window.__curve = {
    cfg: CFG,
    set: function (o) { for (var k in o) CFG[k] = o[k]; schedule(); },
    relayout: schedule
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
