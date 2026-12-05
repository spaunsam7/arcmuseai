/* ArcMuse site behavior: smooth scroll, reveals, work tabs, viewer, 3D hero loader. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var header = document.querySelector('.site-header');
  var hasGsap = !!(window.gsap && window.ScrollTrigger);
  var lenis = null;

  /* ---------- Smooth scrolling (Lenis + ScrollTrigger) ---------- */
  if (hasGsap) window.gsap.registerPlugin(window.ScrollTrigger);

  if (!reduceMotion && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
      window.gsap.ticker.lagSmoothing(0);
    } else {
      var loop = function (t) { lenis.raf(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }

  function scrollToTarget(el) {
    var offset = -(header ? header.offsetHeight : 0) - 8;
    if (lenis) {
      // Lenis already honors each section's CSS scroll-margin-top, so no extra offset here.
      lenis.scrollTo(el.id === 'top' ? 0 : el, { duration: 1.1 });
    } else {
      var y = el.id === 'top' ? 0 : el.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top: y, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  function setNav(open) {
    if (!toggle || !nav) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    nav.classList.toggle('is-open', open);
  }
  if (toggle) {
    toggle.addEventListener('click', function () {
      setNav(toggle.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setNav(false); toggle.focus(); }
    });
  }

  /* ---------- In-page links ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    var target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    setNav(false);
    scrollToTarget(target);
    if (history.pushState) history.pushState(null, '', id === '#top' ? location.pathname : id);
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
  });

  /* ---------- Header border on scroll ---------- */
  var onScroll = function () {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Section reveals ---------- */
  if (hasGsap && !reduceMotion) {
    var gsap = window.gsap;

    // Services: each color block paints in from the left as it scrolls in, like a roller across a wall.
    document.querySelectorAll('.dishes .dish').forEach(function (dish) {
      gsap.from(dish, {
        clipPath: 'inset(0 100% 0 0 round 30px)',
        duration: 0.9,
        ease: 'power3.inOut',
        scrollTrigger: { trigger: dish, start: 'top 85%', once: true },
        clearProps: 'clipPath'
      });
      gsap.from(dish.querySelector('.dish-ill'), {
        y: 30, opacity: 0, rotate: -8, duration: 0.8, ease: 'back.out(1.6)', delay: 0.35,
        scrollTrigger: { trigger: dish, start: 'top 85%', once: true },
        clearProps: 'opacity,transform'
      });
    });

    // Hero: the pasted posts drop onto the wall once, after load.
    gsap.from('.hero .paste', { y: -40, opacity: 0, duration: 0.8, ease: 'back.out(1.7)', stagger: 0.12, delay: 0.3, clearProps: 'opacity' });

    // Studio wall: posts land one after another.
    gsap.from('.studio-wall .paste', {
      y: 40, opacity: 0, duration: 0.7, ease: 'back.out(1.5)', stagger: 0.1,
      scrollTrigger: { trigger: '.studio-wall', start: 'top 80%', once: true },
      clearProps: 'opacity,transform'
    });

    document.querySelectorAll('.reveal').forEach(function (el) {
      gsap.from(el, {
        y: 32, opacity: 0, duration: 0.8, ease: 'power2.out',
        scrollTrigger: { trigger: el, start: 'top 86%', once: true },
        clearProps: 'opacity,transform'
      });
    });

    document.querySelectorAll('.reveal-group').forEach(function (group) {
      gsap.from(group.children, {
        y: 32, opacity: 0, duration: 0.75, ease: 'power2.out', stagger: 0.08,
        scrollTrigger: { trigger: group, start: 'top 86%', once: true },
        clearProps: 'opacity,transform'
      });
    });
  }

  /* ---------- Work tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabs [role="tab"]'));
  function selectTab(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.setAttribute('tabindex', on ? '0' : '-1');
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      if (panel) panel.hidden = !on;
    });
    if (focus) tab.focus();
    var panel = document.getElementById(tab.getAttribute('aria-controls'));
    if (panel && hasGsap && !reduceMotion) {
      window.gsap.fromTo(panel.querySelectorAll('.tiles > li'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power2.out', stagger: 0.04, clearProps: 'opacity,transform' });
    }
    if (hasGsap) window.ScrollTrigger.refresh();
  }
  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { selectTab(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); selectTab(next, true); }
    });
  });

  /* ---------- Work viewer ---------- */
  var viewer = document.getElementById('viewer');
  if (viewer && typeof viewer.showModal === 'function') {
    var media = viewer.querySelector('.viewer-media');
    var vTitle = viewer.querySelector('#viewer-title');
    var vSub = viewer.querySelector('.viewer-sub');
    var vDesc = viewer.querySelector('.viewer-desc');
    var vLink = viewer.querySelector('.viewer-link');
    var lastTrigger = null;

    // A campaign opens as a sideways gallery: feed graphics, carousel slides, then Stories.
    var arrow = function (dir) {
      return '<svg viewBox="0 0 18 18" aria-hidden="true"><path d="' + (dir < 0 ? 'M11 3L5 9l6 6' : 'M7 3l6 6-6 6') + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    };
    var buildGallery = function (d) {
      var strip = document.createElement('div');
      strip.className = 'gallery';
      strip.tabIndex = 0;
      strip.setAttribute('role', 'region');
      strip.setAttribute('aria-label', d.title + ' campaign images');
      (d.gallery || '').split('|').forEach(function (entry, i) {
        var p = entry.split('::');
        var img = document.createElement('img');
        img.src = p[0];
        img.alt = p[1] || '';
        if (p[2]) img.width = +p[2];
        if (p[3]) img.height = +p[3];
        img.loading = i < 3 ? 'eager' : 'lazy';
        img.decoding = 'async';
        strip.appendChild(img);
      });
      return strip;
    };
    var stepGallery = function (strip, dir) {
      var imgs = strip.querySelectorAll('img');
      var center = strip.scrollLeft + strip.clientWidth / 2;
      var target = null;
      for (var i = 0; i < imgs.length; i++) {
        var mid = imgs[i].offsetLeft + imgs[i].offsetWidth / 2;
        if (dir > 0 && mid > center + 4) { target = imgs[i]; break; }
        if (dir < 0 && mid < center - 4) target = imgs[i];
      }
      if (target) strip.scrollTo({ left: target.offsetLeft + target.offsetWidth / 2 - strip.clientWidth / 2, behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    var addGalleryButtons = function (strip) {
      [-1, 1].forEach(function (dir) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'gallery-btn ' + (dir < 0 ? 'prev' : 'next');
        b.setAttribute('aria-label', dir < 0 ? 'Previous image' : 'Next image');
        b.innerHTML = arrow(dir);
        b.addEventListener('click', function () { stepGallery(strip, dir); });
        media.appendChild(b);
      });
      var sync = function () {
        var prev = media.querySelector('.gallery-btn.prev'), next = media.querySelector('.gallery-btn.next');
        if (prev) prev.disabled = strip.scrollLeft < 8;
        if (next) next.disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 8;
      };
      strip.addEventListener('scroll', sync, { passive: true });
      setTimeout(sync, 50);
    };
    viewer.addEventListener('keydown', function (e) {
      var strip = media.querySelector('.gallery');
      if (!strip) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); stepGallery(strip, 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); stepGallery(strip, -1); }
    });

    var open = function (btn) {
      var d = btn.dataset;
      media.innerHTML = '';
      media.className = 'viewer-media';
      var node;
      if (d.kind === 'yt' || d.kind === 'vm') {
        node = document.createElement('iframe');
        node.src = d.kind === 'yt'
          ? 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(d.src) + '?autoplay=1&rel=0'
          : 'https://player.vimeo.com/video/' + encodeURIComponent(d.src) + '?autoplay=1';
        node.title = d.title;
        node.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
        node.allowFullscreen = true;
        media.classList.add('is-video');
      } else if (d.kind === 'video') {
        node = document.createElement('video');
        node.src = d.src;
        node.controls = true;
        node.autoplay = true;
        node.playsInline = true;
        media.classList.add('is-video');
      } else if (d.kind === 'gallery') {
        node = buildGallery(d);
        media.classList.add('is-gallery');
      } else {
        node = document.createElement('img');
        node.src = d.src;
        node.alt = d.title;
        media.classList.add('is-image');
      }
      media.appendChild(node);
      if (d.kind === 'gallery') addGalleryButtons(node);
      vTitle.textContent = d.title || '';
      vSub.textContent = d.sub || '';
      vDesc.textContent = d.desc || '';
      vDesc.hidden = !d.desc;
      if (d.link) {
        vLink.href = d.link;
        vLink.textContent = d.linkLabel || 'Open';
        vLink.hidden = false;
      } else {
        vLink.hidden = true;
      }
      lastTrigger = btn;
      if (lenis) lenis.stop();
      viewer.showModal();
    };

    var close = function () {
      if (viewer.open) viewer.close();
    };

    viewer.addEventListener('close', function () {
      media.innerHTML = '';
      if (lenis) lenis.start();
      if (lastTrigger) lastTrigger.focus();
    });
    viewer.querySelector('.viewer-close').addEventListener('click', close);
    viewer.addEventListener('click', function (e) { if (e.target === viewer) close(); });
    document.querySelectorAll('.tile').forEach(function (btn) {
      btn.addEventListener('click', function () { open(btn); });
    });
  }

  /* ---------- Footer year ---------- */
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------- The wall: spray paint ---------- */
  var wall = document.querySelector('.wall');
  var canvas = wall && wall.querySelector('.spray');
  if (wall && canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var color = getComputedStyle(document.documentElement).getPropertyValue('--pink').trim() || '#F50157';
    var resolveColor = function (v) {
      var m = /var\((--[\w-]+)\)/.exec(v);
      return m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]).trim() : v;
    };
    var size = function () {
      var w = wall.clientWidth, h = wall.clientHeight;
      if (!w || !h) return;
      var old = null;
      if (canvas.width) { old = document.createElement('canvas'); old.width = canvas.width; old.height = canvas.height; old.getContext('2d').drawImage(canvas, 0, 0); }
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (old) ctx.drawImage(old, 0, 0, old.width / dpr, old.height / dpr);
    };
    // The canvas is sized lazily: on first use, then whenever the wall resizes.
    var sized = false;
    var ensure = function () { if (!sized) { sized = true; size(); new ResizeObserver(size).observe(wall); } };
    wall.addEventListener('pointerenter', ensure, { once: true });
    wall.addEventListener('touchstart', ensure, { once: true, passive: true });

    var radius = function () { return wall.clientWidth < 700 ? 16 : 22; };
    var puff = function (x, y, r, density) {
      ctx.fillStyle = color;
      for (var i = 0; i < density; i++) {
        var a = Math.random() * Math.PI * 2;
        var d = r * Math.sqrt(-2 * Math.log(Math.random() + 1e-6)) / 2.2;
        if (d > r * 1.6) continue;
        ctx.globalAlpha = d < r * .55 ? .55 : .22;
        var s = Math.random() * 1.6 + .5;
        ctx.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, s, s);
      }
      ctx.globalAlpha = 1;
    };
    // paint runs down when the can is held still
    var drips = [];
    var dripTick = function () {
      if (!drips.length) return;
      ctx.strokeStyle = color;
      drips.forEach(function (d) {
        if (d.len >= d.max) return;
        ctx.globalAlpha = .9; ctx.strokeStyle = d.c; ctx.lineWidth = d.w; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(d.x, d.y + d.len); d.len += Math.max(.4, (d.max - d.len) * .05); ctx.lineTo(d.x, d.y + d.len); ctx.stroke();
      });
      ctx.globalAlpha = 1;
      drips = drips.filter(function (d) { return d.len < d.max; });
      if (drips.length) requestAnimationFrame(dripTick);
    };
    var addDrip = function (x, y) {
      var start = drips.length === 0;
      drips.push({ x: x + (Math.random() - .5) * radius(), y: y + radius() * .4, len: 0, max: 30 + Math.random() * 70, w: 2.5 + Math.random() * 2.5, c: color });
      if (start) requestAnimationFrame(dripTick);
    };

    var down = false, last = null, still = 0, lastT = 0;
    var pos = function (e) { var r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    var stroke = function (p) {
      if (!last) { puff(p.x, p.y, radius(), 60); last = p; return; }
      var dx = p.x - last.x, dy = p.y - last.y, dist = Math.hypot(dx, dy), steps = Math.max(1, Math.ceil(dist / 4));
      for (var i = 1; i <= steps; i++) puff(last.x + dx * i / steps, last.y + dy * i / steps, radius(), 22);
      last = p;
    };
    canvas.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      ensure(); down = true; last = null; still = 0; lastT = performance.now();
      canvas.setPointerCapture(e.pointerId); stroke(pos(e)); hideTip(true);
      if (!hold) hold = setInterval(holdTick, 60);
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!down) return;
      var p = pos(e), now = performance.now();
      if (last && Math.hypot(p.x - last.x, p.y - last.y) < 3) { still += now - lastT; if (still > 380) { addDrip(p.x, p.y); still = 0; } } else still = 0;
      lastT = now; stroke(p);
    });
    var hold = null;
    var holdTick = function () {   // a held can keeps spraying and starts to drip
      if (!down || !last) { clearInterval(hold); hold = null; return; }
      puff(last.x, last.y, radius(), 26);
      still += 60; if (still > 420) { addDrip(last.x, last.y); still = 0; }
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { canvas.addEventListener(ev, function () { down = false; last = null; }); });

    // tools
    var cans = Array.prototype.slice.call(wall.querySelectorAll('.can'));
    cans.forEach(function (b) {
      b.addEventListener('click', function () {
        cans.forEach(function (c) { c.setAttribute('aria-pressed', c === b ? 'true' : 'false'); });
        color = resolveColor(b.style.getPropertyValue('--can').trim());
      });
    });
    var clearBtn = wall.querySelector('.spray-clear');
    if (clearBtn) clearBtn.addEventListener('click', function () { ctx.clearRect(0, 0, canvas.width, canvas.height); drips = []; });
    var toggle = wall.querySelector('.spray-toggle');
    if (toggle) toggle.addEventListener('click', function () {
      var on = toggle.getAttribute('aria-pressed') !== 'true';
      toggle.setAttribute('aria-pressed', on ? 'true' : 'false');
      toggle.textContent = on ? 'Done spraying' : 'Spray';
      wall.classList.toggle('is-spraying', on);
      if (lenis) { if (on) lenis.stop(); else lenis.start(); }
    });

    // a quick tag sprayed on load shows the wall is live
    var tip = document.createElement('div');
    tip.className = 'spray-tip'; tip.setAttribute('aria-hidden', 'true');
    tip.textContent = window.matchMedia('(hover: hover)').matches ? 'Your turn. Drag anywhere to spray.' : 'Your turn. Tap Spray and drag.';
    wall.appendChild(tip);
    var hideTip = function (now) { tip.classList.remove('is-on'); if (now) tip.remove(); };
    var demo = function () {
      ensure();
      var piece = wall.querySelector('.piece-wrap');
      if (!piece) return;
      var wr = wall.getBoundingClientRect(), pr = piece.getBoundingClientRect();
      var x0 = pr.left - wr.left + pr.width * .16, x1 = pr.left - wr.left + pr.width * .82;
      var y = pr.top - wr.top + pr.height * .9;
      if (wall.clientWidth < 920) y = pr.top - wr.top + pr.height * .96;
      var t0 = performance.now(), dur = 1100, prev = null;
      var saved = color; color = resolveColor('var(--yellow)');
      var step = function (now) {
        var k = Math.min(1, (now - t0) / dur);
        var x = x0 + (x1 - x0) * k;
        var yy = y + Math.sin(k * Math.PI * 2.2) * 14 - k * 10;
        var p = { x: x, y: yy };
        if (prev) {
          var n = Math.ceil(Math.hypot(p.x - prev.x, p.y - prev.y) / 4);
          for (var i = 1; i <= n; i++) puff(prev.x + (p.x - prev.x) * i / n, prev.y + (p.y - prev.y) * i / n, radius() * .8, 20);
        }
        prev = p;
        if (k < 1) requestAnimationFrame(step);
        else {
          addDrip(p.x, p.y); color = saved;
          var tools = wall.querySelector('.spray-tools').getBoundingClientRect();
          var room = wr.right - tools.right;
          if (room > 300) { tip.style.left = (tools.right - wr.left + 14) + 'px'; tip.style.top = (tools.top - wr.top + 8) + 'px'; }
          else { tip.style.left = Math.max(12, tools.left - wr.left) + 'px'; tip.style.top = (tools.bottom - wr.top + 10) + 'px'; }
          tip.classList.add('is-on');
          setTimeout(function () { hideTip(false); }, 4200);
        }
      };
      requestAnimationFrame(step);
    };
    if (!reduceMotion) {
      var started = false;
      var go = function () {
        if (started) return; started = true;
        setTimeout(function () {
          if ('requestIdleCallback' in window) window.requestIdleCallback(demo, { timeout: 1500 }); else demo();
        }, 2600);
      };
      if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
    }
  }

  /* ---------- Stickers: peel and move them around the wall ---------- */
  document.querySelectorAll('[data-drag]').forEach(function (el) {
    var sx = 0, sy = 0, tx = 0, ty = 0, dragging = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;   // on phones the stickers stay put so the page scrolls normally
      dragging = true; el.classList.add('is-dragging'); el.setPointerCapture(e.pointerId);
      sx = e.clientX - tx; sy = e.clientY - ty; e.preventDefault();
    });
    el.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      tx = e.clientX - sx; ty = e.clientY - sy;
      el.style.setProperty('--tx', tx + 'px'); el.style.setProperty('--ty', ty + 'px');
    });
    var end = function () { dragging = false; el.classList.remove('is-dragging'); };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  });

  /* ---------- Request form: every plan button opens it, and it goes out by email ---------- */
  var start = document.getElementById('start');
  if (start && typeof start.showModal === 'function') {
    var form = document.getElementById('start-form');
    var done = start.querySelector('.start-done');
    var planSel = document.getElementById('f-plan');
    var errorEl = form.querySelector('.form-error');
    var TO = 'sam@arcmuseai.com';
    var PLAN = { 'all-in': 0, 'all-in-pro': 1, 'video-animation': 2, 'design-graphics': 3, 'one-off': 4 };
    var opener = null;
    var openForm = function (plan, trigger) {
      opener = trigger || null;
      form.hidden = false; done.hidden = true; errorEl.hidden = true;
      if (plan in PLAN) planSel.selectedIndex = PLAN[plan];
      if (lenis) lenis.stop();
      start.showModal();
      setTimeout(function () { document.getElementById('f-name').focus(); }, 30);
    };
    document.querySelectorAll('[data-plan]').forEach(function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openForm(b.getAttribute('data-plan'), b); });
    });
    start.querySelector('.start-close').addEventListener('click', function () { start.close(); });
    start.addEventListener('click', function (e) { if (e.target === start) start.close(); });
    start.addEventListener('close', function () { if (lenis) lenis.start(); if (opener) opener.focus(); });
    form.addEventListener('input', function (e) {
      if (e.target.getAttribute('aria-invalid') === 'true') e.target.setAttribute('aria-invalid', 'false');
      errorEl.hidden = true;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.elements.name, email = form.elements.email;
      var okName = name.value.trim().length > 1, okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      name.setAttribute('aria-invalid', okName ? 'false' : 'true');
      email.setAttribute('aria-invalid', okEmail ? 'false' : 'true');
      if (!okName || !okEmail) { errorEl.hidden = false; (okName ? email : name).focus(); return; }
      errorEl.hidden = true;
      var data = {
        plan: planSel.value, name: name.value.trim(), email: email.value.trim(),
        company: form.elements.company.value.trim(), message: form.elements.message.value.trim()
      };
      var endpoint = form.getAttribute('data-endpoint');
      var showDone = function (msg) {
        if (msg) done.querySelector('.start-done-msg').textContent = msg;
        form.hidden = true; done.hidden = false;
      };
      if (endpoint) {
        fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(data) })
          .then(function (r) { if (!r.ok) throw new Error('send failed'); showDone('Request sent. We will reply by email with next steps and your payment link.'); })
          .catch(function () { mail(data); showDone(); });
      } else { mail(data); showDone(); }
    });
    var mail = function (d) {
      var subject = 'ArcMuse request: ' + d.plan;
      var body = 'Plan: ' + d.plan + '\nName: ' + d.name + '\nEmail: ' + d.email + (d.company ? '\nBusiness: ' + d.company : '') + '\n\nWhat I need:\n' + (d.message || '');
      window.location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
    };
  }
})();
