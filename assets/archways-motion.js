/* Gough Archways Motion Edition: demand-driven 60fps damped LERP scroll choreography,
   magnetic spring arches, GPU marquee with scroll-velocity playback boost, pinned 4-division
   curtain stage with hover lock, scroll-scrubbed statement, expanding Sydney pavilion cinema,
   and 3D studio hardcover tilt. Zero idle CPU loops. */
(() => {
  const body = document.body;
  if (!body.classList.contains('td-motion-ed')) return;
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---- 1. Pinned 4-division architectural curtain stage (hover + focus + scroll) ---- */
  const divList = $('.mo-divs__list');
  const divRows = $$('.mo-div');
  const plates = $$('.mo-plate');
  const stageBar = $('.mo-stage__bar');
  const stageCount = $('.mo-stage__count');
  const stageLabel = $('.mo-stage__label');
  const stageMeta = $('.mo-stage__meta');
  const DIV_META = [
    {num: '01 / 04', label: 'Real Estate', color: '#21759B'},
    {num: '02 / 04', label: 'Property', color: '#B7D2E8'},
    {num: '03 / 04', label: 'Construction', color: '#1E9BD7'},
    {num: '04 / 04', label: 'Development', color: '#0B6FB8'},
  ];
  let activeDiv = 0;
  let pointerInsideDivs = false;
  let hoverLockUntil = 0;

  const setActiveDiv = idx => {
    if (idx === activeDiv || idx < 0 || idx >= divRows.length) return;
    const prevIdx = activeDiv;
    activeDiv = idx;
    divRows.forEach((r, i) => r.classList.toggle('is-active', i === idx));
    plates.forEach((pl, i) => {
      pl.classList.remove('is-prev', 'is-active');
      if (i === prevIdx) pl.classList.add('is-prev');
      if (i === idx) {
        void pl.offsetWidth;
        pl.classList.add('is-active');
      }
    });
    const m = DIV_META[idx];
    if (stageMeta) stageMeta.style.setProperty('--stage-div', m.color);
    if (stageCount) stageCount.textContent = m.num;
    if (stageLabel) stageLabel.textContent = m.label;
    if (stageBar) stageBar.style.width = (36 + idx * 14) + 'px';
  };

  if (divList) {
    divList.addEventListener('mouseenter', () => { pointerInsideDivs = true; });
    divList.addEventListener('mouseleave', () => { pointerInsideDivs = false; });
  }
  divRows.forEach((row, i) => {
    row.addEventListener('mouseenter', () => {
      hoverLockUntil = performance.now() + 1400;
      setActiveDiv(i);
    });
    row.addEventListener('focusin', () => {
      hoverLockUntil = performance.now() + 1400;
      setActiveDiv(i);
    });
  });

  /* ---- 2. Consultant shuffle curtain wipe ---- */
  const photoBox = $('.td-photo');
  const shuffleBtn = $('[data-shuffle]');
  if (shuffleBtn && photoBox && !prefersReduced) {
    shuffleBtn.addEventListener('click', () => {
      photoBox.classList.remove('is-wiping');
      void photoBox.offsetWidth;
      photoBox.classList.add('is-wiping');
      setTimeout(() => photoBox.classList.remove('is-wiping'), 760);
    });
  }

  if (prefersReduced) return;

  /* ---- 3. Magnetic spring arches + 3D studio hardcover tilt (fine pointer) ---- */
  const finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
  if (finePointer) {
    $$('[data-mag]').forEach(el => {
      el.addEventListener('mousemove', e => {
        const r = el.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        el.style.setProperty('--mx', (dx * 8).toFixed(1) + 'px');
        el.style.setProperty('--my', (dy * 6).toFixed(1) + 'px');
        el.style.setProperty('--ix', (dx * 5).toFixed(1) + 'px');
        el.style.setProperty('--iy', (dy * 4).toFixed(1) + 'px');
      });
      el.addEventListener('mouseleave', () => {
        el.style.setProperty('--mx', '0px');
        el.style.setProperty('--my', '0px');
        el.style.setProperty('--ix', '0px');
        el.style.setProperty('--iy', '0px');
      });
    });

    const tiltCard = $('.mo-tilt');
    if (tiltCard) {
      tiltCard.addEventListener('mousemove', e => {
        const r = tiltCard.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        tiltCard.style.setProperty('--rx', ((0.5 - py) * 9).toFixed(2) + 'deg');
        tiltCard.style.setProperty('--ry', ((px - 0.5) * 9).toFixed(2) + 'deg');
        tiltCard.style.setProperty('--sx', ((px - 0.5) * 55).toFixed(1) + '%');
        tiltCard.style.setProperty('--sy', ((py - 0.5) * 55).toFixed(1) + '%');
      });
      tiltCard.addEventListener('mouseleave', () => {
        tiltCard.style.setProperty('--rx', '0deg');
        tiltCard.style.setProperty('--ry', '0deg');
      });
    }
  }

  /* ---- 4. Demand-driven 60fps damped LERP kinetic scroll engine (zero idle loop) ---- */
  const marqueeTrack = $('.mo-marquee__track');
  const heroEl = $('.td-hero');
  const heroCopy = $('.td-copy');
  const heroImg = $('.td-photo img');
  const scrubText = $('.mo-scrub-text');
  const scrubWords = $$('.mo-scrub-text .mo-word');
  const cinemaWrap = $('.mo-cinema');
  const cinemaFrame = $('.mo-cinema__frame');
  const cinemaImg = $('.mo-cinema__img');
  const proofStage = $('.mo-proof__stage');
  const proofTrack = $('.mo-rev-reel__track');
  const proofStats = $$('.mo-proof .mo-stat');
  let proofCounted = false;

  // Rotate starting review order slightly on every load so visitors immediately see fresh states & voices
  if (proofTrack) {
    const offsetSec = -Math.floor(Math.random() * 52);
    proofTrack.style.animationDelay = offsetSec + 's';
  }

  const runProofCount = () => {
    if (proofCounted || !proofStats.length) return;
    proofCounted = true;
    const t0 = performance.now(), dur = 520;
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      proofStats.forEach(el => {
        const target = parseInt(el.dataset.countTo || '0', 10);
        const suffix = el.dataset.suffix || '';
        const val = Math.max(1, Math.round(target * eased));
        el.textContent = (p >= 1 ? target : val) + suffix;
      });
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ('IntersectionObserver' in window) {
    if (cinemaWrap) {
      new IntersectionObserver(entries => {
        entries.forEach(e => cinemaWrap.classList.toggle('is-inview', e.isIntersecting));
      }, {threshold: 0.05}).observe(cinemaWrap);
    }
    if (proofStage) {
      new IntersectionObserver(entries => {
        entries.forEach(e => {
          proofStage.classList.toggle('is-inview', e.isIntersecting);
          if (e.isIntersecting) runProofCount();
        });
      }, {threshold: 0.05}).observe(proofStage);
    }
  }
  const leadImg = $('.home-insights .article-card--lead .article-card__image img');

  let targetY = window.scrollY || 0;
  let curY = targetY;
  let raf = 0;
  let scrollEngaged = false;

  const setMarqueeRate = rate => {
    if (!marqueeTrack || !marqueeTrack.getAnimations) return;
    marqueeTrack.getAnimations().forEach(a => { a.playbackRate = rate; });
  };

  const applyFrame = () => {
    raf = 0;
    const vh = window.innerHeight || 900;
    const vw = window.innerWidth || 1440;
    const diff = targetY - curY;
    curY += diff * 0.14;
    if (Math.abs(diff) < 0.35) curY = targetY;
    const vel = Math.min(35, Math.abs(diff));

    // Velocity-reactive GPU marquee boost (eases back cleanly to 1.0x when idle)
    setMarqueeRate(1 + vel * 0.08);

    // Multi-plane hero parallax
    if (heroEl && heroImg && vw > 960) {
      const hr = heroEl.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, -hr.top / Math.max(1, hr.height)));
      heroImg.style.setProperty('--hero-py', (prog * 44).toFixed(1) + 'px');
      heroImg.style.setProperty('--hero-sc', (1 + prog * 0.085).toFixed(4));
      if (heroCopy) heroCopy.style.setProperty('--hero-cy', (-prog * 22).toFixed(1) + 'px');
    }

    // Scroll-driven active division sync (yields cleanly to hover/focus)
    if (scrollEngaged && vw > 960 && !pointerInsideDivs && performance.now() > hoverLockUntil && divRows.length) {
      const targetLine = vh * 0.44;
      let bestIdx = -1, bestDist = Infinity;
      divRows.forEach((row, i) => {
        const r = row.getBoundingClientRect();
        if (r.bottom > vh * 0.12 && r.top < vh * 0.85) {
          const d = Math.abs((r.top + r.height * 0.45) - targetLine);
          if (d < bestDist) { bestDist = d; bestIdx = i; }
        }
      });
      if (bestIdx !== -1) setActiveDiv(bestIdx);
    }

    // Scroll-scrubbed word-by-word contrast illumination
    if (scrollEngaged && scrubText && scrubWords.length) {
      const sr = scrubText.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (vh * 0.86 - sr.top) / Math.max(1, vh * 0.56)));
      const litCount = Math.round(prog * scrubWords.length);
      scrubWords.forEach((w, i) => w.classList.toggle('is-lit', i < litCount));
    }

    // Expanding widescreen Sydney pavilion cinema frame
    if (cinemaFrame && vw > 680) {
      const cr = cinemaFrame.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (vh * 0.96 - cr.top) / Math.max(1, vh * 0.72)));
      cinemaFrame.style.setProperty('--cin-inset', (6.5 * (1 - prog)).toFixed(2) + '%');
      cinemaFrame.style.setProperty('--cin-rad', (12 * (1 - prog)).toFixed(1) + 'px');
      if (cinemaImg) {
        const mid = (cr.top + cr.height * 0.5 - vh * 0.5) / Math.max(1, vh);
        cinemaImg.style.setProperty('--cin-py', Math.max(-24, Math.min(24, -mid * 40)).toFixed(1) + 'px');
      }
    }

    // Deep inside-frame parallax on Insights lead atrium
    if (leadImg) {
      const ir = leadImg.parentElement.getBoundingClientRect();
      const mid = (ir.top + ir.height * 0.5 - vh * 0.5) / Math.max(1, vh);
      leadImg.style.setProperty('--ins-py', Math.max(-22, Math.min(22, -mid * 36)).toFixed(1) + 'px');
    }

    if (Math.abs(targetY - curY) >= 0.35) {
      raf = requestAnimationFrame(applyFrame);
    } else {
      setMarqueeRate(1);
    }
  };

  const kick = () => {
    targetY = window.scrollY || 0;
    if (targetY > 4) scrollEngaged = true;
    if (!raf) raf = requestAnimationFrame(applyFrame);
  };

  addEventListener('scroll', kick, {passive: true});
  addEventListener('resize', kick, {passive: true});
})();
