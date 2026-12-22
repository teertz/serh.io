/* serh.io — two small pieces of motion. The page reads the same without this file. */
(function () {
  'use strict';

  var root = document.documentElement;
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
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
        s.style.setProperty('--n', n++);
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
