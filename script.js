/* ==========================================================================
   Rahim Web Studio — Interactive Behaviors & Motion Engine
   ========================================================================== */

(() => {
  'use strict';

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  // ---------- Toast Utility ----------
  const toastEl = $('#toast');
  let toastTimer = null;
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  // ---------- Theme & First-Open Boot Loader (1% -> 100%) ----------
  const htmlEl = document.documentElement;
  const bootLoader = $('#bootLoader');
  const bootPercent = $('#bootPercent');
  const bootBarFill = $('#bootBarFill');
  const bootStage = $('#bootStage');
  const bootRingProgress = $('#bootRingProgress');
  const RING_CIRCUMFERENCE = 2 * Math.PI * 88;

  if (bootRingProgress) {
    bootRingProgress.style.strokeDasharray = `${RING_CIRCUMFERENCE}`;
    bootRingProgress.style.strokeDashoffset = `${RING_CIRCUMFERENCE * 0.99}`;
  }

  function finishBootLoader() {
    if (!bootLoader) return;
    try {
      sessionStorage.setItem('rws_boot_seen', '1');
    } catch (e) {}
    bootLoader.classList.add('is-exiting');
    htmlEl.classList.remove('is-booting');
    setTimeout(() => {
      htmlEl.classList.add('boot-done');
      bootLoader.setAttribute('hidden', '');
      bootLoader.setAttribute('aria-hidden', 'true');
    }, 560);
  }

  if (bootLoader && !htmlEl.classList.contains('boot-done')) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduced ? 320 : 1650;
    const startTime = performance.now();
    let completed = false;

    const completeOnce = () => {
      if (completed) return;
      completed = true;
      if (bootPercent) bootPercent.textContent = '100%';
      if (bootBarFill) bootBarFill.style.transform = 'scaleX(1)';
      if (bootRingProgress) bootRingProgress.style.strokeDashoffset = '0';
      if (bootStage) bootStage.textContent = 'Welcome';
      setTimeout(finishBootLoader, reduced ? 80 : 240);
    };

    const tickBoot = (now) => {
      if (completed) return;
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Smooth ease-in-out curve for luxury pacing from 1% to 100%
      const eased = t < 0.5
        ? 4 * t * t * t
        : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const pctFloat = 1 + eased * 99;
      const pct = Math.max(1, Math.min(100, Math.round(pctFloat)));

      if (bootPercent) bootPercent.textContent = `${pct}%`;
      if (bootBarFill) bootBarFill.style.transform = `scaleX(${(pctFloat / 100).toFixed(4)})`;
      if (bootRingProgress) {
        const offset = RING_CIRCUMFERENCE * (1 - pctFloat / 100);
        bootRingProgress.style.strokeDashoffset = `${offset.toFixed(2)}`;
      }
      if (bootStage) {
        if (pct < 35) bootStage.textContent = 'Curating Studio';
        else if (pct < 75) bootStage.textContent = 'Refining Motion';
        else if (pct < 100) bootStage.textContent = 'Almost Ready';
        else bootStage.textContent = 'Welcome';
      }

      if (t < 1) {
        requestAnimationFrame(tickBoot);
      } else {
        completeOnce();
      }
    };

    requestAnimationFrame(tickBoot);
    // Safety fallback if background tab throttles rAF
    setTimeout(completeOnce, duration + 900);
  } else if (bootLoader) {
    bootLoader.setAttribute('hidden', '');
    bootLoader.setAttribute('aria-hidden', 'true');
  }

  // ---------- Theme Toggle ----------
  const themeToggle = $('#themeToggle');
  const savedTheme = localStorage.getItem('rws_theme');
  if (savedTheme === 'light' || savedTheme === 'dark') {
    htmlEl.setAttribute('data-theme', savedTheme);
  }

  function toggleTheme() {
    const current = htmlEl.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    htmlEl.setAttribute('data-theme', next);
    localStorage.setItem('rws_theme', next);
    showToast(`Switched to ${next === 'dark' ? 'Obsidian Dark' : 'Ivory Light'} mode`);
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', toggleTheme);
  }

  // ---------- Live Studio Clock ----------
  const studioClock = $('#studioClock');
  function updateClock() {
    if (!studioClock) return;
    const now = new Date();
    const formatted = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    studioClock.textContent = `Studio · ${formatted}`;
  }
  updateClock();
  setInterval(updateClock, 30000);

  const yearNow = $('#yearNow');
  if (yearNow) yearNow.textContent = new Date().getFullYear();

  // ---------- Mobile Menu ----------
  const mobileBtn = $('#mobileMenuBtn');
  const mobileDrawer = $('#mobileDrawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', () => {
      const open = !mobileDrawer.hasAttribute('hidden');
      if (open) {
        mobileDrawer.setAttribute('hidden', '');
        mobileBtn.setAttribute('aria-expanded', 'false');
      } else {
        mobileDrawer.removeAttribute('hidden');
        mobileBtn.setAttribute('aria-expanded', 'true');
      }
    });
    $$('.mobile-link', mobileDrawer).forEach(link => {
      link.addEventListener('click', () => {
        mobileDrawer.setAttribute('hidden', '');
        mobileBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ---------- Scroll Progress, Native Smooth Anchor Nav & Active Section ----------
  const scrollBar = $('#scrollProgress');
  const navSlider = $('#navSlider');
  const navSliderPill = $('#navSliderPill');
  const navSlideLeft = $('#navSlideLeft');
  const navSlideRight = $('#navSlideRight');
  const navLinks = $$('.nav-link');
  const sections = ['work', 'about', 'services', 'estimator', 'contact']
    .map(id => document.getElementById(id))
    .filter(Boolean);

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lastActiveId = null;

  function getMaxScroll() {
    return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  function smoothScrollTo(target) {
    let destY = 0;
    if (typeof target === 'number') {
      destY = target;
    } else if (target && typeof target.getBoundingClientRect === 'function') {
      const rect = target.getBoundingClientRect();
      const offset = target.id === 'top' ? 0 : 72;
      destY = rect.top + window.scrollY - offset;
    }
    destY = Math.max(0, Math.min(getMaxScroll(), destY));
    window.scrollTo({ top: destY, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }

  // Intercept all #anchor links for clean offset scrolling
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]');
    if (!link || link.dataset.dragBlocked === '1') return;
    const href = link.getAttribute('href');
    if (!href || href === '#') return;
    const targetEl = document.querySelector(href);
    if (targetEl) {
      e.preventDefault();
      smoothScrollTo(targetEl);
    }
  });

  // ---------- Draggable Horizontal Header Nav Slider ----------
  let isDraggingNav = false;

  function moveNavPill(activeEl, centerInTrack = true) {
    if (!navSlider || !navSliderPill) return;
    if (!activeEl) {
      navSliderPill.style.opacity = '0';
      return;
    }
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    navSliderPill.style.opacity = '1';
    navSliderPill.style.width = `${width}px`;
    navSliderPill.style.transform = `translate3d(${left}px, 0, 0)`;

    if (centerInTrack && !isDraggingNav) {
      const targetLeft = left - (navSlider.clientWidth - width) / 2;
      navSlider.scrollTo({
        left: Math.max(0, Math.min(navSlider.scrollWidth - navSlider.clientWidth, targetLeft)),
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });
    }
  }

  if (navSlider) {
    let startX = 0;
    let startScrollLeft = 0;
    let movedDist = 0;
    let lastX = 0;
    let navVelocity = 0;
    let inertiaRaf = null;

    function runNavInertia() {
      if (Math.abs(navVelocity) < 0.4) {
        inertiaRaf = null;
        return;
      }
      navSlider.scrollLeft -= navVelocity;
      navVelocity *= 0.92;
      inertiaRaf = requestAnimationFrame(runNavInertia);
    }

    navSlider.addEventListener('dragstart', e => e.preventDefault());

    navSlider.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      cancelAnimationFrame(inertiaRaf);
      isDraggingNav = true;
      startX = e.clientX;
      lastX = e.clientX;
      startScrollLeft = navSlider.scrollLeft;
      movedDist = 0;
      navVelocity = 0;
      navSlider.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', e => {
      if (!isDraggingNav) return;
      const dx = e.clientX - startX;
      movedDist = Math.max(movedDist, Math.abs(dx));
      navVelocity = e.clientX - lastX;
      lastX = e.clientX;
      navSlider.scrollLeft = startScrollLeft - dx;
    });

    function endNavDrag() {
      if (!isDraggingNav) return;
      isDraggingNav = false;
      navSlider.classList.remove('is-dragging');
      if (movedDist > 6) {
        navLinks.forEach(a => {
          a.dataset.dragBlocked = '1';
          setTimeout(() => delete a.dataset.dragBlocked, 80);
        });
        inertiaRaf = requestAnimationFrame(runNavInertia);
      }
    }

    window.addEventListener('pointerup', endNavDrag);
    window.addEventListener('pointercancel', endNavDrag);

    // Block native click if dragged
    navLinks.forEach(link => {
      link.addEventListener('click', e => {
        if (link.dataset.dragBlocked === '1') {
          e.preventDefault();
          e.stopImmediatePropagation();
        }
      });
    });

    // Horizontal wheel sliding when hovering header slider
    navSlider.addEventListener('wheel', e => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        navSlider.scrollLeft += e.deltaY * 0.75;
      }
    }, { passive: false });

    navSlideLeft?.addEventListener('click', () => {
      navSlider.scrollBy({ left: -140, behavior: 'smooth' });
    });
    navSlideRight?.addEventListener('click', () => {
      navSlider.scrollBy({ left: 140, behavior: 'smooth' });
    });
    window.addEventListener('resize', () => {
      const currentActive = navLinks.find(a => a.classList.contains('active'));
      moveNavPill(currentActive, false);
    });
  }

  function onScroll() {
    const scrollTop = window.scrollY;
    const docH = getMaxScroll();
    const pct = docH > 0 ? Math.min(100, (scrollTop / docH) * 100) : 0;
    if (scrollBar) scrollBar.style.width = `${pct}%`;

    let activeId = '';
    for (const sec of sections) {
      if (scrollTop >= sec.offsetTop - 160) activeId = sec.id;
    }
    if (activeId !== lastActiveId) {
      lastActiveId = activeId;
      let activeLink = null;
      navLinks.forEach(a => {
        const isMatch = a.getAttribute('href') === `#${activeId}`;
        a.classList.toggle('active', isMatch);
        if (isMatch) activeLink = a;
      });
      moveNavPill(activeLink, true);
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // ---------- Custom Cursor & Magnetic Buttons ----------
  const cursorGlow = $('#cursorGlow');
  const cursorRing = $('#cursorRing');
  const cursorDot = $('#cursorDot');
  const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;

  if (!isTouch && cursorGlow && cursorRing && cursorDot) {
    htmlEl.classList.add('custom-cursor-active');

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let cursorVisible = false;

    const interactiveSel = 'a, button, [role="button"], [role="tab"], .project-card, input[type="range"], label';
    const textSel = 'input:not([type="range"]), textarea';

    function updateCursorLoop() {
      ringX += (targetX - ringX) * 0.2;
      ringY += (targetY - ringY) * 0.2;
      cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      cursorGlow.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;
      requestAnimationFrame(updateCursorLoop);
    }
    requestAnimationFrame(updateCursorLoop);

    window.addEventListener('mousemove', e => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!cursorVisible) {
        ringX = targetX;
        ringY = targetY;
        cursorVisible = true;
      }
      cursorGlow.style.opacity = '1';
      cursorRing.style.opacity = '1';
      cursorDot.style.opacity = '1';
      cursorDot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;

      const isText = Boolean(e.target.closest(textSel));
      const isNavGrab = Boolean(e.target.closest('#navSlider'));
      const isHover = !isText && !isNavGrab && Boolean(e.target.closest(interactiveSel));
      cursorRing.classList.toggle('is-text', isText);
      cursorDot.classList.toggle('is-text', isText);
      cursorRing.classList.toggle('is-grab', isNavGrab);
      cursorRing.classList.toggle('is-hover', isHover);
      cursorDot.classList.toggle('is-hover', isHover || isNavGrab);
    }, { passive: true });

    window.addEventListener('mousedown', () => cursorRing.classList.add('is-down'));
    window.addEventListener('mouseup', () => cursorRing.classList.remove('is-down'));

    document.addEventListener('mouseleave', () => {
      cursorGlow.style.opacity = '0';
      cursorRing.style.opacity = '0';
      cursorDot.style.opacity = '0';
      cursorVisible = false;
    });

    $$('[data-magnetic]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.22;
        el.style.transform = `translate(${x}px, ${y}px)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = '';
      });
    });
  }

  // ---------- Hero 3D Tilt Card ----------
  const tiltCard = $('#heroTiltCard');
  if (tiltCard && !isTouch) {
    tiltCard.addEventListener('mousemove', e => {
      const r = tiltCard.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * 9;
      const ry = (px - 0.5) * 11;
      tiltCard.style.setProperty('--mx', `${px * 100}%`);
      tiltCard.style.setProperty('--my', `${py * 100}%`);
      tiltCard.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg)`;
    });
    tiltCard.addEventListener('mouseleave', () => {
      tiltCard.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg)';
    });
  }

  // ---------- Services Lightweight 3D Corner-Tilt Cards ----------
  if (!isTouch && !prefersReducedMotion) {
    $$('.service-card').forEach(card => {
      let targetRx = 0;
      let targetRy = 0;
      let curRx = 0;
      let curRy = 0;
      let tiltRaf = null;
      let lastTick = 0;
      let isHovering = false;

      function animateCardTilt(now) {
        if (!lastTick) lastTick = now;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTick) / 1000));
        lastTick = now;
        const ease = 1 - Math.exp(-15 * dt);

        curRx += (targetRx - curRx) * ease;
        curRy += (targetRy - curRy) * ease;
        const dropY = isHovering ? 2 : 0;
        card.style.transform = `perspective(900px) translate3d(0, ${dropY}px, 0) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;

        if (isHovering || Math.abs(targetRx - curRx) > 0.04 || Math.abs(targetRy - curRy) > 0.04) {
          tiltRaf = requestAnimationFrame(animateCardTilt);
        } else {
          card.classList.remove('is-tilting');
          card.style.transform = '';
          tiltRaf = null;
          lastTick = 0;
        }
      }

      card.addEventListener('mouseenter', () => {
        isHovering = true;
        card.classList.add('is-tilting');
        if (!tiltRaf) {
          lastTick = 0;
          tiltRaf = requestAnimationFrame(animateCardTilt);
        }
      });

      card.addEventListener('mousemove', e => {
        const r = card.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        const py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
        // Gentle, lightweight ±5deg corner press
        targetRx = (0.5 - py) * 10;
        targetRy = (px - 0.5) * 10;
      }, { passive: true });

      card.addEventListener('mouseleave', () => {
        isHovering = false;
        targetRx = 0;
        targetRy = 0;
        if (!tiltRaf) {
          lastTick = 0;
          tiltRaf = requestAnimationFrame(animateCardTilt);
        }
      });
    });
  }

  const pulseDemoBtn = $('#pulseDemoBtn');
  if (pulseDemoBtn) {
    pulseDemoBtn.addEventListener('click', () => {
      smoothScrollTo(document.getElementById('about'));
      showToast('Jumping to Rahim’s 2-Year Craft & Stack');
    });
  }

  // ---------- Hero Interactive Constellation Canvas ----------
  const canvas = $('#heroCanvas');
  if (canvas && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const ctx = canvas.getContext('2d');
    let width = 0;
    let height = 0;
    let particles = [];
    const mouse = { x: -9999, y: -9999 };

    function resizeCanvas() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(54, Math.max(24, Math.floor(width / 26)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.42,
        vy: (Math.random() - 0.5) * 0.42,
        r: Math.random() * 1.8 + 0.8
      }));
    }

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    canvas.parentElement?.addEventListener('mousemove', e => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
    }, { passive: true });

    function drawCanvas() {
      ctx.clearRect(0, 0, width, height);
      const isLight = htmlEl.getAttribute('data-theme') === 'light';
      const dotColor = isLight ? 'rgba(124, 58, 237, 0.45)' : 'rgba(167, 139, 250, 0.55)';
      const lineBase = isLight ? '124, 58, 237' : '139, 92, 246';

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > width) p.vx *= -1;
        if (p.y < 0 || p.y > height) p.vy *= -1;

        const dxm = mouse.x - p.x;
        const dym = mouse.y - p.y;
        const distM = Math.hypot(dxm, dym);
        if (distM < 130 && distM > 0) {
          p.x -= (dxm / distM) * 0.6;
          p.y -= (dym / distM) * 0.6;
        }

        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < 125) {
            ctx.strokeStyle = `rgba(${lineBase}, ${(1 - dist / 125) * 0.16})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(drawCanvas);
    }
    requestAnimationFrame(drawCanvas);
  }

  // ---------- Scroll Reveal & Animated Counters ----------
  const revealEls = $$('.reveal');
  const counterEls = $$('[data-count]');
  let countersStarted = false;

  function animateCounters() {
    if (countersStarted) return;
    countersStarted = true;
    counterEls.forEach(el => {
      const target = Number(el.dataset.count || 0);
      const start = performance.now();
      const duration = 1100;
      function tick(now) {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(target * eased);
        if (progress < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          if (entry.target.classList.contains('hero-metrics')) animateCounters();
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    revealEls.forEach(el => observer.observe(el));
  } else {
    revealEls.forEach(el => el.classList.add('is-visible'));
    animateCounters();
  }

  // ---------- Portfolio Filters & Case Study Modal ----------
  const filterBtns = $$('.filter-btn');
  const projectCards = $$('.project-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      filterBtns.forEach(b => {
        b.classList.toggle('active', b === btn);
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });
      projectCards.forEach(card => {
        const cats = (card.dataset.category || '').split(' ');
        const match = filter === 'all' || cats.includes(filter);
        card.classList.toggle('is-hidden', !match);
      });
    });
  });

  const PROJECT_DATA = {
    pulsefin: {
      title: 'PulseFin Analytics',
      category: 'WEB APP · SAAS DASHBOARD',
      year: '2026',
      image: 'assets/project-pulse.jpg',
      lead: 'A dark-mode financial command center designed for clarity under high data density.',
      challenge: 'Legacy fintech dashboards overwhelm users with cluttered tables and sluggish chart updates.',
      solution: 'Structured a modular bento grid with clear hierarchy, instant filter transitions, and high-contrast metric callouts.',
      metrics: [
        { value: '99/100', label: 'Lighthouse Speed' },
        { value: '<50ms', label: 'Filter Response' },
        { value: '+38%', label: 'Task Completion' }
      ],
      tags: ['UI Architecture', 'Bento Grid', 'Interactive Charts', 'Dark Mode']
    },
    atelier: {
      title: 'Atelier Nord Storefront',
      category: 'BRAND & EDITORIAL · E-COMMERCE',
      year: '2026',
      image: 'assets/project-atelier.jpg',
      lead: 'Minimalist architectural & luxury e-commerce concept driven by warm editorial contrast.',
      challenge: 'Standard online stores look templated and fail to communicate luxury craftsmanship.',
      solution: 'Paired serif editorial headlines with generous negative space, crisp bronze accents, and tactile hover states.',
      metrics: [
        { value: '1.1s', label: 'First Paint' },
        { value: '100%', label: 'Mobile Polish' },
        { value: '3.2x', label: 'Session Depth' }
      ],
      tags: ['Editorial Typography', 'Storefront UX', 'Responsive Grid', 'Motion']
    },
    synthlab: {
      title: 'SynthLab Workspace',
      category: 'INTERACTIVE 3D · DEVELOPER TOOL',
      year: '2025',
      image: 'assets/project-synth.jpg',
      lead: 'Next-gen AI creative workspace UI showcasing node workflows and crisp developer chrome.',
      challenge: 'Making complex AI node pipelines feel intuitive and inviting to new developers.',
      solution: 'Designed a calm midnight-glass workspace with glowing node pathways, keyboard-first actions, and clean telemetry.',
      metrics: [
        { value: '120Hz', label: 'Fluid Motion' },
        { value: '0', label: 'Heavy Frameworks' },
        { value: '4.9/5', label: 'UX Clarity' }
      ],
      tags: ['Canvas 2D', 'Developer UX', 'Glassmorphism', 'Keyboard Nav']
    },
    kinetix: {
      title: 'Kinetix UI Kit',
      category: 'DESIGN SYSTEM · MICRO-INTERACTIONS',
      year: '2025',
      image: 'assets/hero-visual.jpg',
      lead: 'Rahim Web Studio’s internal token and motion toolkit for shipping bespoke sites fast.',
      challenge: 'Maintaining consistent polish, spacing, and accessible motion across multiple client launches.',
      solution: 'Built a zero-dependency CSS variable and JS helper system powering modals, magnetic buttons, and adaptive themes.',
      metrics: [
        { value: '14KB', label: 'Total Core Size' },
        { value: '100%', label: 'Keyboard A11y' },
        { value: '2 Yrs', label: 'Refined Craft' }
      ],
      tags: ['Design Tokens', 'Vanilla JS', 'A11y', 'Theme Engine']
    }
  };

  const modal = $('#projectModal');
  const modalClose = $('#modalClose');

  function openProjectModal(key) {
    const data = PROJECT_DATA[key];
    if (!data || !modal) return;
    $('#modalImg').src = data.image;
    $('#modalImg').alt = data.title;
    $('#modalCategory').textContent = data.category;
    $('#modalYear').textContent = data.year;
    $('#modalTitle').textContent = data.title;
    $('#modalLead').textContent = data.lead;
    $('#modalChallenge').textContent = data.challenge;
    $('#modalSolution').textContent = data.solution;

    $('#modalMetrics').innerHTML = data.metrics.map(m => `
      <div class="modal-metric-box">
        <strong>${m.value}</strong>
        <span>${m.label}</span>
      </div>
    `).join('');

    $('#modalTags').innerHTML = data.tags.map(t => `<span>${t}</span>`).join('');
    modal.removeAttribute('hidden');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function closeProjectModal() {
    if (!modal) return;
    modal.setAttribute('hidden', '');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  projectCards.forEach(card => {
    card.addEventListener('click', () => openProjectModal(card.dataset.project));
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openProjectModal(card.dataset.project);
      }
    });
  });

  modalClose?.addEventListener('click', closeProjectModal);
  modal?.addEventListener('click', e => {
    if (e.target === modal) closeProjectModal();
  });
  $('#modalInquireBtn')?.addEventListener('click', () => {
    const title = $('#modalTitle').textContent;
    closeProjectModal();
    const pt = $('#projectType');
    if (pt) pt.value = `Similar to ${title}`;
  });

  // ---------- 2-Year Journey Interactive Tabs ----------
  const STAGES = {
    year1: {
      title: 'Foundations & Pixel Precision (Age 14)',
      desc: 'Mastered semantic HTML5, modern CSS Grid/Flexbox, responsive typography, and turning raw ideas into crisp, clean landing pages.',
      tags: ['HTML5 Semantics', 'CSS Grid', 'Responsive UI']
    },
    year2: {
      title: 'Interactive Engineering & Systems (Age 15)',
      desc: 'Leveled up into JavaScript ES6+, interactive DOM state, Canvas animations, dark/light design tokens, and performance optimization.',
      tags: ['JavaScript ES6+', 'Motion Design', 'Design Tokens']
    },
    now: {
      title: 'Rahim Web Studio Today (Age 16)',
      desc: 'Combining 2 years of hands-on practice with sharp editorial taste to build fast, interactive, studio-grade websites for modern brands.',
      tags: ['Full Studio Builds', 'UX Strategy', '99+ Performance']
    }
  };

  $$('.timeline-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const stage = STAGES[tab.dataset.stage];
      if (!stage) return;
      $$('.timeline-tab').forEach(t => {
        t.classList.toggle('active', t === tab);
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      $('#stageTitle').textContent = stage.title;
      $('#stageDesc').textContent = stage.desc;
      $('#stageTags').innerHTML = stage.tags.map(t => `<span>${t}</span>`).join('');
    });
  });

  // ---------- Interactive Skill Matrix ----------
  const SKILLS = {
    engineering: [
      { name: 'HTML5 & Semantic Accessibility', pct: 96 },
      { name: 'Modern CSS, Grid & Responsive Systems', pct: 95 },
      { name: 'JavaScript (ES6+) & Interactive DOM', pct: 90 },
      { name: 'Performance & Animation Tuning', pct: 92 }
    ],
    design: [
      { name: 'UI Architecture & Visual Hierarchy', pct: 94 },
      { name: 'Editorial Typography & Spacing', pct: 93 },
      { name: 'Micro-Interactions & Motion Craft', pct: 91 },
      { name: 'Brand Consistency & Prototyping', pct: 88 }
    ]
  };

  function renderSkills(mode) {
    const container = $('#skillBars');
    if (!container) return;
    const list = SKILLS[mode] || SKILLS.engineering;
    container.innerHTML = list.map(s => `
      <div class="skill-row">
        <div class="skill-row-head">
          <span>${s.name}</span>
          <span class="mono-tag">${s.pct}%</span>
        </div>
        <div class="skill-track">
          <div class="skill-fill" data-pct="${s.pct}"></div>
        </div>
      </div>
    `).join('');
    requestAnimationFrame(() => {
      $$('.skill-fill', container).forEach(bar => {
        bar.style.width = `${bar.dataset.pct}%`;
      });
    });
  }
  renderSkills('engineering');

  $$('.skill-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.skill-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
      renderSkills(btn.dataset.skillmode);
    });
  });

  // ---------- Interactive Project Scope Estimator ----------
  const estState = {
    type: 'Portfolio / Personal Brand',
    base: 350,
    baseDays: 5,
    pages: 3,
    motion: 'Interactive Studio',
    motionDays: 2,
    mult: 1.2
  };

  function updateEstimator() {
    const pageCost = (estState.pages - 1) * 75;
    const rawMin = Math.round((estState.base + pageCost) * estState.mult / 10) * 10;
    const rawMax = Math.round(rawMin * 1.25 / 10) * 10;
    const days = estState.baseDays + Math.ceil(estState.pages * 0.7) + estState.motionDays;

    $('#estPagesVal').textContent = `${estState.pages} ${estState.pages === 1 ? 'Page' : 'Pages'}`;
    $('#estPrice').textContent = `$${rawMin} – $${rawMax}`;
    $('#estTimeline').textContent = `~${days} Days`;
    $('#estSummaryText').textContent =
      `${estState.pages}-page ${estState.type} featuring ${estState.motion} motion, mobile-first breakpoints, and clean source delivery.`;
  }

  $$('#estType .est-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('#estType .est-chip').forEach(b => b.classList.toggle('active', b === btn));
      estState.type = btn.dataset.val;
      estState.base = Number(btn.dataset.base);
      estState.baseDays = Number(btn.dataset.days);
      updateEstimator();
    });
  });

  $$('#estMotion .est-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('#estMotion .est-chip').forEach(b => b.classList.toggle('active', b === btn));
      estState.motion = btn.dataset.val;
      estState.motionDays = Number(btn.dataset.days);
      estState.mult = Number(btn.dataset.mult);
      updateEstimator();
    });
  });

  const estPagesSlider = $('#estPages');
  estPagesSlider?.addEventListener('input', () => {
    estState.pages = Number(estPagesSlider.value);
    updateEstimator();
  });
  updateEstimator();

  $('#attachScopeBtn')?.addEventListener('click', () => {
    const pt = $('#projectType');
    const msg = $('#projectMessage');
    if (pt) pt.value = `${estState.type} (${estState.pages} pages · ${estState.motion})`;
    if (msg) {
      msg.value = `Hi Rahim! I configured a scope on Rahim Web Studio:\n- Type: ${estState.type}\n- Pages: ${estState.pages}\n- Motion: ${estState.motion}\n- Estimated Range: ${$('#estPrice').textContent} (${$('#estTimeline').textContent})\n\nHere is a bit more about my project: `;
    }
    smoothScrollTo(document.getElementById('contact'));
    showToast('Scope attached to your inquiry form');
    setTimeout(() => msg?.focus(), 450);
  });

  // ---------- FAQ Accordion ----------
  $$('.faq-item').forEach(item => {
    const q = $('.faq-q', item);
    const a = $('.faq-a', item);
    q?.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      $$('.faq-item').forEach(other => {
        other.classList.remove('open');
        $('.faq-q', other)?.setAttribute('aria-expanded', 'false');
        const oa = $('.faq-a', other);
        if (oa) oa.style.maxHeight = null;
      });
      if (!isOpen) {
        item.classList.add('open');
        q.setAttribute('aria-expanded', 'true');
        if (a) a.style.maxHeight = `${a.scrollHeight}px`;
      }
    });
  });

  // ---------- Copy Email & Contact Form ----------
  function copyStudioEmail() {
    const email = $('#studioEmail')?.textContent || 'ar1864406@gmail.com';
    navigator.clipboard?.writeText(email).then(() => {
      showToast(`Copied ${email}`);
    }).catch(() => {
      showToast(email);
    });
  }
  $('#copyEmailBtn')?.addEventListener('click', copyStudioEmail);

  const WHATSAPP_NUMBER = '923161668423';
  const contactForm = $('#contactForm');
  const formStatus = $('#formStatus');
  contactForm?.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#clientName').value.trim();
    const email = $('#clientEmail').value.trim();
    const projectType = $('#projectType')?.value.trim() || '';
    const msg = $('#projectMessage').value.trim();

    if (!name || !email || !email.includes('@') || !msg) {
      if (formStatus) formStatus.textContent = 'Please complete your name, valid email, and message.';
      showToast('Please fill in all required fields');
      return;
    }

    const lines = [
      'Hello Rahim! New project inquiry from Rahim Web Studio:',
      `Name: ${name}`,
      `Email: ${email}`
    ];
    if (projectType) lines.push(`Project Focus: ${projectType}`);
    lines.push(`Message: ${msg}`);

    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`;

    const waLink = document.createElement('a');
    waLink.href = whatsappUrl;
    waLink.target = '_blank';
    waLink.rel = 'noopener noreferrer';
    document.body.appendChild(waLink);
    waLink.click();
    waLink.remove();

    if (formStatus) {
      formStatus.textContent = `Opening WhatsApp for ${name}… `;
      const directLink = document.createElement('a');
      directLink.href = whatsappUrl;
      directLink.target = '_blank';
      directLink.rel = 'noopener noreferrer';
      directLink.className = 'form-status-link';
      directLink.textContent = 'Open WhatsApp ↗';
      formStatus.appendChild(directLink);
    }

    showToast('Opening WhatsApp with your inquiry ✦');
    contactForm.reset();
  });

  // ---------- Command Palette (Ctrl+K / Cmd+K) ----------
  const cmdPalette = $('#cmdPalette');
  const cmdInput = $('#cmdInput');
  const cmdItems = $$('#cmdList li');

  function openCmd() {
    if (!cmdPalette) return;
    cmdPalette.removeAttribute('hidden');
    cmdPalette.setAttribute('aria-hidden', 'false');
    if (cmdInput) {
      cmdInput.value = '';
      filterCmd('');
      setTimeout(() => cmdInput.focus(), 40);
    }
  }

  function closeCmd() {
    if (!cmdPalette) return;
    cmdPalette.setAttribute('hidden', '');
    cmdPalette.setAttribute('aria-hidden', 'true');
  }

  function filterCmd(query) {
    const q = query.trim().toLowerCase();
    cmdItems.forEach(li => {
      li.style.display = li.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  }

  $('#cmdTrigger')?.addEventListener('click', openCmd);
  $('#cmdClose')?.addEventListener('click', closeCmd);
  cmdPalette?.addEventListener('click', e => {
    if (e.target === cmdPalette) closeCmd();
  });
  cmdInput?.addEventListener('input', () => filterCmd(cmdInput.value));

  cmdItems.forEach(li => {
    const btn = $('button', li);
    btn?.addEventListener('click', () => {
      const action = btn.dataset.action || '';
      closeCmd();
      if (action.startsWith('goto:')) {
        const target = document.querySelector(action.slice(5));
        if (target) smoothScrollTo(target);
      } else if (action === 'theme') {
        toggleTheme();
      } else if (action === 'copy-email') {
        copyStudioEmail();
      } else if (action === 'instagram') {
        window.open('https://www.instagram.com/rahimwebstudio/', '_blank', 'noopener,noreferrer');
      }
    });
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (cmdPalette?.hasAttribute('hidden')) openCmd();
      else closeCmd();
    } else if (e.key === 'Escape') {
      closeProjectModal();
      closeCmd();
    }
  });
})();
