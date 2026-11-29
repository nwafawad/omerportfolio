(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const hasGsap = typeof window.gsap !== 'undefined';
  const lateStart = root.classList.contains('ready'); // safety timeout already revealed content

  /* ---------------- Theme toggle (dark default, light from photo palette) ---------------- */
  const themeListeners = [];
  const themeBtn = $('#themeToggle');
  const themeMeta = $('meta[name="theme-color"]');
  const applyTheme = (light) => {
    if (light) root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
    if (themeMeta) themeMeta.setAttribute('content', light ? '#FBF6EA' : '#0A0F1A');
    if (themeBtn) {
      themeBtn.setAttribute('aria-pressed', String(light));
      themeBtn.setAttribute('title', light ? 'Switch to dark theme' : 'Switch to light theme');
    }
    themeListeners.forEach((fn) => fn(light));
  };
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const light = root.getAttribute('data-theme') !== 'light';
      try { localStorage.setItem('theme', light ? 'light' : 'dark'); } catch (e) { /* storage blocked */ }
      applyTheme(light);
    });
    applyTheme(root.getAttribute('data-theme') === 'light');
  }

  /* ---------------- Pause / resume ambient motion (WCAG 2.2.2) ---------------- */
  const motionListeners = [];
  let motionPaused = false;
  try { motionPaused = localStorage.getItem('motion') === 'paused'; } catch (e) { /* storage blocked */ }
  const motionBtn = $('#motionToggle');
  const applyMotion = (init = false) => {
    root.classList.toggle('motion-paused', motionPaused);
    if (motionBtn) {
      motionBtn.setAttribute('aria-pressed', String(motionPaused));
      motionBtn.setAttribute('title', motionPaused ? 'Resume animations' : 'Pause animations');
    }
    const svg = $('.lab-diagram');
    if (svg && svg.pauseAnimations) {
      if (motionPaused || reduceMotion) svg.pauseAnimations(); else svg.unpauseAnimations();
    }
    if (!init) motionListeners.forEach((fn) => fn(motionPaused));
  };
  if (motionBtn) {
    motionBtn.addEventListener('click', () => {
      motionPaused = !motionPaused;
      try { localStorage.setItem('motion', motionPaused ? 'paused' : 'playing'); } catch (e) { /* storage blocked */ }
      applyMotion();
    });
  }

  /* ---------------- Smooth scroll (Lenis) ---------------- */
  let lenis = null;
  if (!reduceMotion && typeof window.Lenis !== 'undefined') {
    lenis = new window.Lenis({ duration: 1.1, easing: (t) => 1 - Math.pow(1 - t, 4), smoothWheel: true });
    if (hasGsap && window.ScrollTrigger) {
      lenis.on('scroll', window.ScrollTrigger.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  const scrollToTarget = (hash) => {
    const target = hash === '#top' ? 0 : $(hash);
    if (target === null) return;
    if (lenis) lenis.scrollTo(target, { offset: hash === '#top' ? 0 : -72 });
    else if (target === 0) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    else target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  /* ---------------- Nav: scrolled state, progress, active link ---------------- */
  const nav = $('#nav');
  const bar = $('.scroll-progress span');
  const onScroll = () => {
    const y = window.scrollY;
    nav.classList.toggle('is-scrolled', y > 24);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const navLinks = $$('#navLinks a');
  const sections = navLinks.map((a) => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('is-active', a.getAttribute('href') === `#${e.target.id}`));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => spy.observe(s));

  /* ---------------- Mobile menu ---------------- */
  const burger = $('#burger');
  const menu = $('#mobileMenu');
  const behindMenu = [$('#main'), $('.footer')].filter(Boolean);
  const setMenu = (open, returnFocus = false) => {
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) {
      menu.hidden = false;
      behindMenu.forEach((el) => { el.inert = true; });
      document.body.style.overflow = 'hidden';
      if (lenis) lenis.stop();
      if (hasGsap && !reduceMotion) {
        gsap.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: .3 });
        gsap.fromTo($$('li, .btn', menu), { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .5, stagger: .05, ease: 'power3.out' });
      }
      const first = $('a', menu);
      if (first) first.focus({ preventScroll: true });
    } else {
      menu.hidden = true;
      behindMenu.forEach((el) => { el.inert = false; });
      document.body.style.overflow = '';
      if (lenis) lenis.start();
      if (returnFocus) burger.focus();
    }
  };
  burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true', true));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false, true); });
  window.matchMedia('(min-width: 921px)').addEventListener('change', (e) => { if (e.matches && !menu.hidden) setMenu(false); });

  /* Anchor links (smooth + close menu) */
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const hash = a.getAttribute('href');
      if (hash.length < 2) return;
      e.preventDefault();
      if (!menu.hidden) setMenu(false);
      scrollToTarget(hash);
      if (hash !== '#top') history.replaceState(null, '', hash);
    });
  });

  /* ---------------- Typing effect ---------------- */
  const typed = $('#typed');
  const roles = ['Cybersecurity Analyst', 'Aspiring SOC Analyst', 'Software Engineer', 'Blue Team Defender'];
  if (!reduceMotion && typed) {
    let r = 0, i = roles[0].length, deleting = true, timer = null;
    const schedule = (ms) => { clearTimeout(timer); timer = setTimeout(tick, ms); };
    function tick() {
      if (motionPaused) return;
      const word = roles[r];
      if (deleting) {
        i--;
        typed.textContent = word.slice(0, i);
        if (i === 0) { deleting = false; r = (r + 1) % roles.length; }
        schedule(38);
      } else {
        i++;
        typed.textContent = word.slice(0, i);
        if (i === word.length) { deleting = true; schedule(2200); }
        else schedule(70);
      }
    }
    motionListeners.push((paused) => {
      if (paused) {
        clearTimeout(timer);
        typed.textContent = roles[r];
        i = roles[r].length;
        deleting = true;
      } else {
        schedule(2200);
      }
    });
    schedule(3200);
  }

  /* ---------------- Hero network canvas ---------------- */
  const canvas = $('#netCanvas');
  if (canvas && !reduceMotion) {
    const ctx = canvas.getContext('2d');
    let w, h, dpr, nodes = [], running = true, visible = true;
    const mouse = { x: -9999, y: -9999 };
    const accent = () => getComputedStyle(root).getPropertyValue('--accent').trim() || '#22D3EE';
    const hexToRgb = (hex) => {
      const m = hex.replace('#', '').match(/.{2}/g);
      return m ? m.map((x) => parseInt(x, 16)).join(',') : '34,211,238';
    };
    let rgb = hexToRgb(accent());
    themeListeners.push(() => { rgb = hexToRgb(accent()); if (motionPaused) start(); });
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(60, Math.round((w * h) / 22000));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25,
        r: Math.random() * 1.6 + .8,
      }));
    };
    let looping = false;
    // One loop at a time; when motion is paused, paint a single still frame and stop.
    const draw = () => {
      if (!running || !visible) { looping = false; return; }
      const moving = !motionPaused;
      ctx.clearRect(0, 0, w, h);
      const link = 140;
      for (let a = 0; a < nodes.length; a++) {
        const n = nodes[a];
        const dmx = n.x - mouse.x, dmy = n.y - mouse.y;
        const dm = Math.hypot(dmx, dmy);
        if (moving) {
          n.x += n.vx; n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
          if (dm < 160) { n.x += dmx / dm * .6; n.y += dmy / dm * .6; }
        }
        for (let b = a + 1; b < nodes.length; b++) {
          const m = nodes[b];
          const d = Math.hypot(n.x - m.x, n.y - m.y);
          if (d < link) {
            ctx.strokeStyle = `rgba(${rgb},${(1 - d / link) * .22})`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(m.x, m.y); ctx.stroke();
          }
        }
        const near = moving && dm < 160;
        ctx.fillStyle = `rgba(${rgb},${near ? .9 : .5})`;
        ctx.beginPath(); ctx.arc(n.x, n.y, near ? n.r + 1 : n.r, 0, Math.PI * 2); ctx.fill();
      }
      if (moving) requestAnimationFrame(draw); else looping = false;
    };
    const start = () => { if (!looping) { looping = true; requestAnimationFrame(draw); } };
    resize();
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { resize(); start(); }, 150); });
    canvas.parentElement.addEventListener('pointermove', (e) => {
      const b = canvas.getBoundingClientRect();
      mouse.x = e.clientX - b.left; mouse.y = e.clientY - b.top;
    });
    canvas.parentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }).observe(canvas);
    document.addEventListener('visibilitychange', () => { running = !document.hidden; if (running) start(); });
    motionListeners.push(() => start());
    start();
  }

  /* ---------------- Counters ---------------- */
  const runCounter = (el) => {
    const end = Number(el.dataset.count), suffix = el.dataset.suffix || '';
    if (reduceMotion || !hasGsap) { el.textContent = end + suffix; return; }
    const o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = Math.round(o.v) + suffix; } });
  };
  const counterObs = new IntersectionObserver((entries, obs) => {
    entries.forEach((e) => { if (e.isIntersecting) { runCounter(e.target); obs.unobserve(e.target); } });
  }, { threshold: .6 });
  $$('[data-count]').forEach((el) => counterObs.observe(el));

  /* ---------------- GSAP: intro, reveals, timeline ---------------- */
  if (hasGsap && !reduceMotion) {
    gsap.registerPlugin(window.ScrollTrigger);

    // Hero intro
    if (!lateStart) {
      gsap.set('.hero-word', { y: 0, yPercent: 110 });
      gsap.set('.hero-anim', { opacity: 0, y: 18 });
      gsap.set('.hero-photo', { opacity: 0, scale: .92, rotate: -2 });
    }
    gsap.set('.reveal', { opacity: 0, y: 28 });
    root.classList.add('ready');

    if (!lateStart) {
      gsap.timeline({ defaults: { ease: 'power3.out' }, delay: .15 })
        .to('.hero .eyebrow', { opacity: 1, y: 0, duration: .6 })
        .to('.hero-word', { yPercent: 0, duration: 1, stagger: .12, ease: 'power4.out' }, '-=.35')
        .to('.hero-photo', { opacity: 1, scale: 1, rotate: 0, duration: 1.1 }, 0.05)
        .to('.hero-anim:not(.eyebrow)', { opacity: 1, y: 0, duration: .7, stagger: .1 }, '-=.8');
    }

    // Scroll reveals
    ScrollTrigger.batch('.reveal', {
      start: 'top 88%',
      once: true,
      onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: .9, stagger: .08, ease: 'power3.out', overwrite: true }),
    });

    // Timeline line draw + dots
    const tlLine = $('.timeline__line span');
    if (tlLine) {
      gsap.fromTo(tlLine, { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: '#timeline', start: 'top 70%', end: 'bottom 60%', scrub: .6 },
      });
      $$('.tl-item').forEach((item) => {
        ScrollTrigger.create({
          trigger: item, start: 'top 62%',
          onEnter: () => {
            item.classList.add('is-reached');
            gsap.fromTo($('.tl-dot', item), { scale: 1.6 }, { scale: 1, duration: .6, ease: 'back.out(3)' });
          },
          onLeaveBack: () => item.classList.remove('is-reached'),
        });
      });
    }

    // Subtle parallax on the hero photo
    gsap.to('.hero__photo', { yPercent: -8, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  } else {
    root.classList.add('ready');
    $$('.tl-item').forEach((i) => i.classList.add('is-reached'));
    const svg = $('.lab-diagram');
    if (svg && reduceMotion && svg.pauseAnimations) svg.pauseAnimations();
  }

  /* ---------------- Card spotlight + tilt ---------------- */
  if (finePointer && !reduceMotion) {
    $$('.skill-card, .project').forEach((card) => {
      const tilt = card.classList.contains('project');
      card.addEventListener('pointermove', (e) => {
        const b = card.getBoundingClientRect();
        const x = e.clientX - b.left, y = e.clientY - b.top;
        card.style.setProperty('--mx', `${x}px`);
        card.style.setProperty('--my', `${y}px`);
        if (tilt && hasGsap) {
          const rx = ((y / b.height) - .5) * -6;
          const ry = ((x / b.width) - .5) * 6;
          gsap.to(card, { rotateX: rx, rotateY: ry, transformPerspective: 1000, duration: .5, ease: 'power2.out' });
        }
      });
      if (tilt && hasGsap) {
        card.addEventListener('pointerleave', () => gsap.to(card, { rotateX: 0, rotateY: 0, duration: .7, ease: 'power3.out' }));
      }
    });

    // Magnetic buttons
    if (hasGsap) {
      $$('.magnetic').forEach((btn) => {
        btn.addEventListener('pointermove', (e) => {
          const b = btn.getBoundingClientRect();
          gsap.to(btn, { x: (e.clientX - b.left - b.width / 2) * .25, y: (e.clientY - b.top - b.height / 2) * .35, duration: .4, ease: 'power3.out' });
        });
        btn.addEventListener('pointerleave', () => gsap.to(btn, { x: 0, y: 0, duration: .6, ease: 'elastic.out(1, .4)' }));
      });
    }
  }

  /* ---------------- Project filters ---------------- */
  const filterWrap = $('.filters');
  const indicator = $('.filters__indicator');
  const tabs = $$('.filters button');
  const cards = $$('#projectGrid .project');
  const moveIndicator = (btn) => {
    indicator.style.width = `${btn.offsetWidth}px`;
    indicator.style.height = `${btn.offsetHeight}px`;
    indicator.style.transform = `translate(${btn.offsetLeft}px, ${btn.offsetTop}px)`;
  };
  const filterStatus = $('#filterStatus');
  const applyFilter = (btn) => {
    const f = btn.dataset.filter;
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t === btn)));
    moveIndicator(btn);
    const show = cards.filter((c) => f === 'all' || c.dataset.cat === f);
    cards.forEach((c) => c.classList.toggle('is-hidden', !show.includes(c)));
    if (filterStatus) {
      const noun = show.length === 1 ? 'project' : 'projects';
      filterStatus.textContent = f === 'all'
        ? `Showing all ${show.length} projects`
        : `Showing ${show.length} ${btn.textContent.trim().toLowerCase()} ${noun}`;
    }
    if (hasGsap && !reduceMotion) {
      gsap.fromTo(show, { opacity: 0, y: 20, scale: .98 }, { opacity: 1, y: 0, scale: 1, duration: .5, stagger: .06, ease: 'power3.out', overwrite: true });
    } else {
      show.forEach((c) => { c.style.opacity = 1; c.style.transform = 'none'; });
    }
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  };
  tabs.forEach((t) => t.addEventListener('click', () => applyFilter(t)));
  const initIndicator = () => {
    const active = tabs.find((t) => t.getAttribute('aria-pressed') === 'true');
    if (!active || !filterWrap) return;
    moveIndicator(active);
    filterWrap.classList.add('has-indicator');
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(initIndicator);
  initIndicator();
  window.addEventListener('resize', initIndicator);

  /* ---------------- Project details modal ---------------- */
  const gh = 'https://github.com/omer-mohammed-sec/';
  const details = {
    wazuh: {
      tag: 'Security · home lab',
      title: 'Wazuh SIEM Security Monitoring Lab',
      intro: 'A self-built virtual security lab to study SIEM architecture and security monitoring end to end, from endpoint telemetry to alerts on a dashboard.',
      points: [
        'Designed and configured a multi-VM lab on Oracle VirtualBox (Kali Linux + Ubuntu Server).',
        'Deployed and worked with Wazuh 4.14.8 security monitoring services on Linux servers.',
        'Configured server networking, SSH access and firewall rules across the lab machines.',
        'Diagnosed and resolved infrastructure and connectivity issues in the virtual environment.',
      ],
      stack: ['Wazuh 4.14.8', 'Kali Linux', 'Ubuntu Server', 'Oracle VirtualBox', 'SSH', 'Firewall'],
      note: 'Screenshots of the Wazuh dashboard, alerts and agents are coming soon.',
      links: [],
    },
    ewa: {
      tag: 'Software · university project, UNILAK',
      title: 'Agaseke Heritage Market (EWA)',
      intro: 'A full-stack e-commerce platform that connects Rwandan handicraft artisans and weavers’ cooperatives with buyers, built as a decoupled Next.js frontend and Express REST API.',
      points: [
        'Product search and filtering, persistent shopping cart with 18% VAT calculation.',
        'Checkout flow with a simulated Mobile Money payment step.',
        'Order processing as an atomic multi-table database transaction that rolls back on failure, protecting order and stock integrity.',
        'Admin analytics dashboard (revenue, orders by province, sales by category) and a text-similarity product recommender.',
        'Database, API and web app containerised with Docker Compose; GitHub Actions pipeline for linting and builds.',
      ],
      stack: ['Next.js 16', 'React 19', 'Express', 'Prisma', 'PostgreSQL', 'Docker Compose', 'GitHub Actions', 'Vercel'],
      gallery: [
        ['home', 'Home page'], ['products', 'Product catalog with filters'],
        ['product-detail', 'Product detail and add to cart'], ['dashboard', 'Admin management portal'],
      ],
      links: [['Live demo', 'https://ewa-final-project.vercel.app'],['GitHub', gh + 'ewa-final-project']],
    },
    router: {
      tag: 'Testing · group project (Group 7)',
      title: 'Payment Router: Automated Software Testing',
      intro: 'Tested a Python payment-routing module that falls back from a primary to a backup gateway, with retries and duplicate-transaction protection.',
      points: [
        'Unit and integration tests for input validation, API-key checks, idempotency, retry and failover behaviour.',
        'Integration tests against a real SQLite database.',
        'Staged CI workflow (unit → integration → coverage gate) on Python 3.10 and 3.11.',
        'Reached 90% test coverage, collaborating with the team through GitHub.',
      ],
      stack: ['Python', 'Pytest', 'pytest-cov', 'SQLite', 'GitHub Actions'],
      links: [['GitHub', gh + 'Group-_-7']],
    },
    dispatcher: {
      tag: 'Testing · Software Verification & Validation',
      title: 'Financial Notification Dispatcher Verification',
      intro: 'Implementation and verification suite for a service that sends financial SMS notifications through primary and backup telecom gateways.',
      points: [
        'E.164 phone-number validation (+ prefix followed by 2–15 digits).',
        'Idempotency: returns ALREADY_SENT when a message was already delivered.',
        'Up to 2 primary-gateway retries on transient errors, then backup failover (SENT_BACKUP).',
        'Terminal failures persisted as FAILED and surfaced as errors.',
        'Mocked in-memory unit tests plus real SQLite integration tests, run in GitHub Actions.',
      ],
      stack: ['Python', 'Pytest', 'unittest.mock', 'SQLite', 'GitHub Actions'],
      links: [['GitHub', gh + 'Automated-Verification-of-a-Financial-Notification-Dispatcher']],
    },
  };

  const modal = $('#projectModal');
  const modalContent = $('#modalContent');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const openModal = (id) => {
    const d = details[id];
    if (!d || !modal.showModal) return;
    modalContent.innerHTML = `
      <p class="tag">${esc(d.tag)}</p>
      <h3 id="modalTitle">${esc(d.title)}</h3>
      <p>${esc(d.intro)}</p>
      <h4>What I did</h4>
      <ul class="project__points">${d.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
      <h4>Stack</h4>
      <ul class="pills">${d.stack.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
      ${d.gallery ? `<div class="gallery">${d.gallery.map(([f, c]) => `
        <figure><picture><source srcset="assets/ewa/${f}.webp" type="image/webp"><img src="assets/ewa/${f}.png" alt="${esc(c)}" loading="lazy" width="1440" height="900"></picture><figcaption>${esc(c)}</figcaption></figure>`).join('')}</div>` : ''}
      ${d.note ? `<p class="note" style="margin-top:20px">${esc(d.note)}</p>` : ''}
      ${d.links.length ? `<div class="project__links">${d.links.map(([l, u]) => `<a class="link-btn link-btn--accent" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(l)} for ${esc(d.title)} (opens in new tab)">${esc(l)} <span aria-hidden="true">↗</span></a>`).join('')}</div>` : ''}
    `;
    modal.showModal();
    if (lenis) lenis.stop();
    $('.modal__inner', modal).scrollTop = 0;
  };
  const closeModal = () => modal.close();
  modal.addEventListener('close', () => { if (lenis) lenis.start(); });
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => openModal(b.dataset.open)));

  /* ---------------- Copy email ---------------- */
  const toast = $('#toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-on'), 2200);
  };
  $('#copyEmail').addEventListener('click', async () => {
    const email = 'omermohmed809@gmail.com';
    try { await navigator.clipboard.writeText(email); showToast('Email copied ✓'); }
    catch (e) { showToast(email); }
  });

  applyMotion(true);
})();
