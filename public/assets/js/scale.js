/* serh.io — 614 million products as points, one for every 1,000 (10,000 on phones).
   The points are computed on the graphics card from their number alone, so there is no data to load.
   Scrolling turns a loose cloud into ordered shelves, flies through them, and lights the matches. */
(function () {
  'use strict';

  var stage = document.querySelector('.scale');
  if (!stage || !window.IntersectionObserver) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var canvas = stage.querySelector('canvas');
  var legend = stage.querySelector('.legend');
  var small = window.matchMedia('(max-width: 820px)').matches || (navigator.deviceMemory || 8) <= 4;
  var per = small ? 10000 : 1000;
  var gl, prog, u = {}, ready = false, visible = false, running = false;
  var shown = 0, mx = 0, my = 0, tx = 0, ty = 0, slow = 0, last = 0;

  var VERT = '#version 300 es\n' + [
    'precision highp float; precision highp int;',
    'uniform float t, aspect, px, big; uniform vec2 m;',
    'out vec4 c;',
    'uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }',
    'vec3 rnd(uint a, uint b){ return vec3(pcg(uvec3(a,b,a^b)))*(1.0/4294967295.0); }',
    'const float DEEP=62.0;',
    'void main(){',
    '  uint id=uint(gl_VertexID); vec3 r=rnd(id,7u), q=rnd(id,91u);',
    '  float cam=t*30.0;',
    /* a loose cloud, slowly turning */
    '  float a=r.x*6.2832+t*1.3*(0.4+q.x), R=0.8+pow(r.y,0.55)*17.0;',
    '  vec3 cloud=vec3(cos(a)*R, (q.y-0.5)*(3.0+R*0.75), 0.0); cloud.z=-mod(r.z*DEEP-cam,DEEP);',
    /* the same points on shelves: rack, level, box */
    '  float rack=floor(q.x*8.0)-3.5, level=floor(q.y*8.0), box=floor(r.z*88.0);',
    '  uint bid=uint((rack+3.5)*8.0+level)*88u+uint(box); vec3 b=rnd(bid,501u);',
    '  vec3 shelf=vec3(rack*3.1+(q.z-0.5)*0.62, (level-3.3)*0.86+r.y*(0.2+b.x*0.44), 0.0);',
    '  shelf.z=-mod((box+0.12+r.x*0.72)*DEEP/88.0-cam,DEEP);',
    '  float e=smoothstep(0.0,1.0,clamp((t-0.12-b.y*0.24)/0.22,0.0,1.0));',
    '  vec3 p=mix(cloud,shelf,e);',
    '  p.x-=m.x*0.55; p.y+=m.y*0.35-0.1;',
    '  float yaw=m.x*0.05; p.xz=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*p.xz;',
    '  float d=max(-p.z,0.05), f=1.25;',
    '  gl_Position=vec4(p.x*f/aspect*(aspect<1.0?1.5:1.0), p.y*f+d*0.34, d*0.5-0.1, d);',
    '  float hit=step(b.z,0.014), found=smoothstep(0.68,0.86,t);',
    '  float fog=smoothstep(DEEP,DEEP*0.45,d)*smoothstep(0.2,1.6,d);',
    '  float s=px*big*(1.0+hit*found*0.9)*7.5/d;',
    '  gl_PointSize=clamp(s,1.0,px*3.4);',
    '  float dim=min(1.0,s);',
    '  vec3 ice=mix(vec3(0.36,0.52,0.92),vec3(0.86,0.91,1.0),q.z);',
    '  vec3 col=mix(ice*mix(1.0,0.42,found), vec3(1.0,0.80,0.50)*1.25, hit*found);',
    '  c=vec4(col, fog*dim*mix(0.62,0.95,hit*found));',
    '}'
  ].join('\n');
  var FRAG = '#version 300 es\nprecision mediump float; in vec4 c; out vec4 o; void main(){ o=vec4(c.rgb*c.a, 1.0); }';

  function shader(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function label() {
    legend.textContent = 'Each point here stands for ' + per.toLocaleString('en') + ' products.';
    legend.hidden = false;
  }
  function start() {
    /* The buffer is kept because drawing stops when nothing moves; Safari would blank it. */
    gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    if (!gl) return false;
    prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    ['t', 'aspect', 'px', 'big', 'm'].forEach(function (k) { u[k] = gl.getUniformLocation(prog, k); });
    gl.bindVertexArray(gl.createVertexArray());
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.clearColor(5 / 255, 14 / 255, 36 / 255, 1);
    size(); label();
    return true;
  }
  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, small ? 2 : 1.5);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(u.aspect, canvas.width / canvas.height);
    gl.uniform1f(u.px, dpr);
    gl.uniform1f(u.big, per > 1000 ? 1.9 : 1);
  }
  function progress() {
    var r = stage.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
  }
  function draw() {
    gl.uniform1f(u.t, shown); gl.uniform2f(u.m, mx, my);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.POINTS, 0, 614000000 / per);
    canvas.style.opacity = 1;                  /* hidden until there is something to show */
    stage.style.setProperty('--found', Math.min(1, Math.max(0, (shown - .66) / .14)).toFixed(3));
  }
  /* Draws only while something moves, and only while the stage is on screen. */
  function frame(now) {
    if (!visible) { running = false; return; }
    var goal = progress();
    shown += (goal - shown) * .14; mx += (tx - mx) * .07; my += (ty - my) * .07;
    draw();
    /* A graphics card that can't keep up gets ten times fewer points. */
    if (last && per === 1000) {
      slow = now - last > 120 ? slow + 5 : now - last > 34 ? slow + 1 : Math.max(0, slow - .5);
      if (slow > 14) { per = 10000; size(); label(); }
    }
    last = now;
    if (Math.abs(goal - shown) > .0004 || Math.abs(tx - mx) + Math.abs(ty - my) > .003) requestAnimationFrame(frame);
    else { running = false; last = 0; }
  }
  function wake() {
    if (ready && visible && !running) { running = true; last = 0; requestAnimationFrame(frame); }
  }

  var probe = document.createElement('canvas');
  if (!probe.getContext('webgl2')) return;
  stage.classList.add('live');

  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible && !ready) {
      try { ready = start(); } catch (e) { ready = false; }
      if (!ready) { stage.classList.remove('live'); return; }
      shown = progress();
    }
    wake();
  }, { rootMargin: '30% 0px' }).observe(stage);

  window.addEventListener('scroll', wake, { passive: true });
  window.addEventListener('resize', function () { if (ready) { size(); wake(); } });
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ready = false; });
  canvas.addEventListener('webglcontextrestored', function () { ready = start(); wake(); });
  stage.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    tx = e.clientX / window.innerWidth * 2 - 1; ty = e.clientY / window.innerHeight * 2 - 1; wake();
  }, { passive: true });
})();
