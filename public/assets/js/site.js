/* serh.io — the sky over Tallinn and the page's motion. The page reads the same without this file. */
(function () {
  'use strict';

  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 0. The sky: coloured by the height of the sun over Tallinn at this moment. */
  var LAT = 59.437, LON = 24.745, RAD = Math.PI / 180;
  function sunHeight(date) {
    var d = date.getTime() / 86400000 + 2440587.5 - 2451545;
    var g = (357.529 + 0.98560028 * d) * RAD;
    var q = 280.459 + 0.98564736 * d;
    var l = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD;
    var e = 23.439 * RAD;
    var ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l));
    var dec = Math.asin(Math.sin(e) * Math.sin(l));
    var gmst = (18.697374558 + 24.06570982441908 * d) * 15 * RAD;
    var h = gmst + LON * RAD - ra;
    return Math.asin(Math.sin(LAT * RAD) * Math.sin(dec) + Math.cos(LAT * RAD) * Math.cos(dec) * Math.cos(h)) / RAD;
  }
  /* sun height, sky top, horizon, far layer, middle layer, night 0-1.
     The horizon stays dark enough for the pale name to read on it. */
  var SKIES = [
    [-14, [5, 14, 36], [36, 71, 139], [29, 62, 124], [19, 48, 95], 1],
    [-5, [18, 40, 98], [164, 104, 142], [84, 78, 140], [42, 58, 116], .75],
    [1, [36, 80, 156], [172, 118, 124], [96, 104, 160], [48, 78, 142], .2],
    [12, [40, 94, 172], [84, 134, 204], [66, 112, 184], [44, 82, 148], 0]
  ];
  function paintSky(alt, hour) {
    var i = 0;
    while (i < SKIES.length - 2 && alt > SKIES[i + 1][0]) i++;
    var a = SKIES[i], b = SKIES[i + 1];
    var t = Math.min(1, Math.max(0, (alt - a[0]) / (b[0] - a[0])));
    ['--sky-top', '--sky-low', '--far', '--mid'].forEach(function (name, k) {
      root.style.setProperty(name, 'rgb(' + a[k + 1].map(function (v, j) {
        return Math.round(v + (b[k + 1][j] - v) * t);
      }).join(' ') + ')');
    });
    var night = a[5] + (b[5] - a[5]) * t;
    root.style.setProperty('--night', night.toFixed(2));
    /* Most windows go dark while the city sleeps. */
    root.style.setProperty('--evening', hour >= 1 && hour < 6 ? 0 : night.toFixed(2));
  }
  var clock = document.querySelector('.clock'), local = document.querySelector('.local');
  function tick() {
    var now = new Date(), time;
    try {
      time = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Tallinn', hour: '2-digit', minute: '2-digit' }).format(now);
    } catch (e) { return; }
    paintSky(sunHeight(now), parseInt(time, 10));
    if (clock) { clock.textContent = time + ' in Tallinn'; clock.hidden = false; }
    if (local) { local.textContent = 'It\u2019s ' + time + ' in Tallinn now.'; local.hidden = false; }
  }
  tick();
  setInterval(tick, 30000);
  window.serhSky = paintSky;

  if (calm) return;
  root.classList.add('js');

  /* 1. The name: split into letters that gain weight under the pointer. */
  var name = document.querySelector('.hero h1');
  var letters = [];
  if (name) {
    name.setAttribute('aria-label', name.textContent.replace(/\s+/g, ' ').trim());
    var n = 0;
    name.querySelectorAll('.ln').forEach(function (line) {
      var text = line.textContent;
      line.textContent = '';
      line.setAttribute('aria-hidden', 'true');
      text.split('').forEach(function (c) {
        var s = document.createElement('span');
        s.className = 'ch';
        s.textContent = c;
        s.style.setProperty('--n', n);
        /* the first line floats higher than the second, so they never collide */
        s.style.setProperty('--z', [.95, 1.3, 1.05, 1.45, 1, 1.25, .3, .7, .2, .6, .4, .75, .25][n % 13]);
        n++;
        line.appendChild(s);
        letters.push(s);
      });
    });
  }

  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine && letters.length) {
    /* Weights come from the stylesheet: --kin-rest, --kin-far, --kin-near. */
    var cs = getComputedStyle(name);
    var num = function (prop, fallback) {
      var v = parseFloat(cs.getPropertyValue(prop));
      return isNaN(v) ? fallback : v;
    };
    var REST = num('--kin-rest', 680), FAR = num('--kin-far', 600), NEAR = num('--kin-near', 800);
    var px = 0, py = 0, queued = false;
    var stage = document.querySelector('.top');

    var paint = function () {
      queued = false;
      var reach = Math.max(220, window.innerWidth * 0.2);
      var centres = letters.map(function (l) {
        var r = l.getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      });
      letters.forEach(function (l, i) {
        var d = Math.hypot(centres[i][0] - px, centres[i][1] - py);
        var near = Math.max(0, 1 - d / reach);
        l.style.fontWeight = Math.round(FAR + (NEAR - FAR) * near * near);
      });
    };

    stage.addEventListener('pointermove', function (e) {
      px = e.clientX; py = e.clientY;
      if (!queued) { queued = true; requestAnimationFrame(paint); }
    });
    stage.addEventListener('pointerleave', function () {
      letters.forEach(function (l) { l.style.fontWeight = REST; });
    });
  }

  /* The layers lean with the pointer, near ones more than far ones. */
  if (fine) {
    var tx = 0, ty = 0, cx = 0, cy = 0, leaning = false;
    var lean = function () {
      cx += (tx - cx) * .09; cy += (ty - cy) * .09;
      root.style.setProperty('--mx', cx.toFixed(3));
      root.style.setProperty('--my', cy.toFixed(3));
      leaning = Math.abs(tx - cx) + Math.abs(ty - cy) > .004;
      if (leaning) requestAnimationFrame(lean);
    };
    window.addEventListener('pointermove', function (e) {
      if (!e.target.closest || !e.target.closest('.top, .close')) return;
      tx = e.clientX / window.innerWidth * 2 - 1;
      ty = e.clientY / window.innerHeight * 2 - 1;
      if (!leaning) { leaning = true; requestAnimationFrame(lean); }
    }, { passive: true });
  }

  /* 2. The statement: words light up as the reader scrolls through them. */
  var statement = document.querySelector('.statement');
  if (statement) {
    var count = 0;
    var split = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span');
            w.className = 'w';
            w.textContent = part;
            w.style.setProperty('--i', count++);
            frag.appendChild(w);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          split(child);
        }
      });
    };
    split(statement);

    var ticking = false;
    var read = function () {
      ticking = false;
      var r = statement.getBoundingClientRect();
      var vh = window.innerHeight;
      var start = vh * 0.82;                 /* first word lights when the top reaches here */
      var span = r.height + vh * 0.32;       /* last word lights well before it leaves */
      var t = Math.min(1, Math.max(0, (start - r.top) / span));
      statement.style.setProperty('--p', (t * (count + 1)).toFixed(2));
    };
    var onScroll = function () {
      if (!ticking) { ticking = true; requestAnimationFrame(read); }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    read();
  }
})();
