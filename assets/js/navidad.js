/*
 * Efecto navideño LUXPONT: nevada en canvas + copos y estrellas SVG que
 * caen como nieve por toda la pantalla. Mismo comportamiento y misma fecha
 * de retiro que el componente `navidad` de los sitios Next (dinvbox.it /
 * elise.technology): se auto-desactiva tras el 07-ene-2027 (fin de día,
 * hora local). Para retirarlo antes, basta quitar este <script> de las
 * páginas y borrar el archivo.
 *
 * - Canvas fijo a viewport, pointer-events:none, fuera del árbol accesible.
 * - prefers-reduced-motion: un fotograma fijo de nieve, sin decos animados.
 */
(function () {
  'use strict';

  // Fin de día 7 de enero de 2027 (hora local): tras esta fecha no se monta nada.
  var EXPIRA = new Date(2027, 0, 7, 23, 59, 59);
  if (new Date() > EXPIRA) return;

  // RNG determinista: la nevada inicial es idéntica en cada carga.
  function mulberry32(seed) {
    var s = seed;
    return function () {
      var t = (s += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function copoSvg(size) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '"><g stroke="#9abbff" stroke-width="1.6" stroke-linecap="round" fill="none"><path d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5M4.5 9.5L8 10.6l1.3-3.4M19.5 9.5L16 10.6l-1.3-3.4M4.5 14.5L8 13.4l1.3 3.4M19.5 14.5L16 13.4l-1.3 3.4"/></g></svg>';
  }
  function destelloSvg(size) {
    return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '"><path fill="#e9b949" d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z"/></svg>';
  }

  // Copos y estrellas que caen repartidos por todo el ancho de la pantalla.
  var DECOS = [
    { left: '7%',  tipo: 'copo',     size: 44, op: 0.70, rot: '-12deg', dur: 14, delay: -2,  sway: 26, drift: 30 },
    { left: '19%', tipo: 'destello', size: 22, op: 0.90, rot: '8deg',   dur: 11, delay: -7,  sway: 18, drift: -24 },
    { left: '33%', tipo: 'copo',     size: 30, op: 0.55, rot: '6deg',   dur: 16, delay: -11, sway: 32, drift: 40 },
    { left: '48%', tipo: 'destello', size: 18, op: 0.85, rot: '0deg',   dur: 10, delay: -4,  sway: 14, drift: -18 },
    { left: '62%', tipo: 'copo',     size: 38, op: 0.60, rot: '-6deg',  dur: 15, delay: -9,  sway: 24, drift: 26 },
    { left: '77%', tipo: 'destello', size: 26, op: 0.85, rot: '10deg',  dur: 12, delay: -1,  sway: 20, drift: -30 },
    { left: '90%', tipo: 'copo',     size: 32, op: 0.50, rot: '14deg',  dur: 17, delay: -13, sway: 28, drift: 22 }
  ];

  var Z = 40;

  var style = document.createElement('style');
  style.textContent = [
    '@keyframes navidad-caer {',
    '  from { transform: translate3d(0, -12vh, 0); }',
    '  to   { transform: translate3d(var(--navidad-drift, 0px), 112vh, 0); }',
    '}',
    '@keyframes navidad-balanceo {',
    '  from { transform: translateX(calc(-1 * var(--navidad-sway, 20px))) rotate(var(--navidad-rot, 0deg)); }',
    '  to   { transform: translateX(var(--navidad-sway, 20px)) rotate(var(--navidad-rot, 0deg)); }',
    '}',
    '.navidad-deco { position: fixed; top: 0; pointer-events: none; z-index: ' + Z + ';',
    '  animation: navidad-caer var(--navidad-dur, 14s) linear infinite;',
    '  animation-delay: var(--navidad-delay, 0s); }',
    '.navidad-deco-inner { opacity: var(--navidad-op, 0.7);',
    '  animation: navidad-balanceo 5s ease-in-out infinite alternate; }',
    '@media (prefers-reduced-motion: reduce) { .navidad-deco { display: none; } }'
  ].join('\n');
  document.head.appendChild(style);

  // Decos SVG que caen como nieve.
  DECOS.forEach(function (d) {
    var outer = document.createElement('div');
    outer.className = 'navidad-deco';
    outer.setAttribute('aria-hidden', 'true');
    outer.style.left = d.left;
    outer.style.setProperty('--navidad-dur', d.dur + 's');
    outer.style.setProperty('--navidad-delay', d.delay + 's');
    outer.style.setProperty('--navidad-drift', d.drift + 'px');
    var inner = document.createElement('div');
    inner.className = 'navidad-deco-inner';
    inner.style.setProperty('--navidad-sway', d.sway + 'px');
    inner.style.setProperty('--navidad-rot', d.rot);
    inner.style.setProperty('--navidad-op', String(d.op));
    inner.innerHTML = d.tipo === 'copo' ? copoSvg(d.size) : destelloSvg(d.size);
    outer.appendChild(inner);
    document.body.appendChild(outer);
  });

  // Nevada en canvas.
  var canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:' + Z + ';';
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var rand = mulberry32(1225);
  var W = window.innerWidth;
  var H = window.innerHeight;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var FLAKES = 44;
  var BOKEH = 7;

  var nieve = [];
  for (var i = 0; i < FLAKES; i++) {
    var esBokeh = i < BOKEH;
    nieve.push({
      bx: rand() * W,
      y: rand() * H,
      r: esBokeh ? 9 + rand() * 9 : 1.6 + rand() * 3.4,
      sp: 26 + rand() * 44,
      amp: 12 + rand() * 26,
      ph: rand() * Math.PI * 2,
      a: esBokeh ? 0.08 + rand() * 0.08 : 0.22 + rand() * 0.38,
      c: rand() < 0.7 ? '154,187,255' : '207,224,255'
    });
  }

  function sizeCanvas() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  sizeCanvas();
  window.addEventListener('resize', sizeCanvas);

  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    for (var i = 0; i < nieve.length; i++) {
      var f = nieve[i];
      var x = f.bx + Math.sin(t * 0.7 + f.ph) * f.amp;
      ctx.fillStyle = 'rgba(' + f.c + ',' + f.a + ')';
      ctx.beginPath();
      ctx.arc(x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    draw(0);
    return;
  }

  var raf = 0;
  var lastTs = performance.now();
  function loop(ts) {
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    for (var i = 0; i < nieve.length; i++) {
      var f = nieve[i];
      f.y += f.sp * dt;
      if (f.y > H + 20) {
        f.y = -20;
        f.bx = Math.random() * W;
      }
    }
    draw(ts / 1000);
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
})();
