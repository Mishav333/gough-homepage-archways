/* Gough homepage: Archways full homepage + rotating person, locked doors, looking/hiring journeys. */
(() => {
  const PEOPLE = window.GOUGH_PEOPLE || [], JOBS = window.GOUGH_JOBS || [];
  const body = document.body, qs = new URLSearchParams(location.search);
  if (!body.classList.contains('td') || !PEOPLE.length) return;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const first = n => n.split(' ')[0];
  const DIVS = [
    {name:'Real Estate', accent:'#21759B', hint:'Property management, sales, strata, leasing'},
    {name:'Property', accent:'#B7D2E8', hint:'Commercial, retail, facilities, funds'},
    {name:'Construction', accent:'#1E9BD7', hint:'Project, site, contracts, engineering'},
    {name:'Development', accent:'#0B6FB8', hint:'Development, planning, architecture, design'}];
  const EG = {'Real Estate':'Senior Property Manager', Property:'Facilities Manager', Construction:'Site Manager', Development:'Development Manager'};
  const STATES = ['NSW','VIC','QLD','WA','SA','ACT'];
  const STATE_NAMES = {NSW:'New South Wales',VIC:'Victoria',QLD:'Queensland',WA:'Western Australia',SA:'South Australia',ACT:'Canberra'};

  /* ---- version: arch (default), a, b, c, d ---- */
  const requested = qs.get('v');
  const v = ['arch', 'a', 'b', 'c', 'd'].includes(requested) ? requested : 'arch';
  body.classList.remove('td-arch', 'td-a', 'td-b', 'td-c', 'td-d');
  body.classList.add('td-' + v);

  /* ---- pick a different person every load ---- */
  let person;
  const pin = qs.get('p'), last = (() => { try { return localStorage.getItem('gough-hero-last'); } catch { return null; } })();
  person = PEOPLE.find(p => p.slug === pin);
  if (!person) { const pool = PEOPLE.filter(p => p.slug !== last); person = pool[Math.floor(Math.random() * pool.length)]; }
  try { localStorage.setItem('gough-hero-last', person.slug); } catch {}

  const tagHTML = (p, root = '') =>
    `<a class="td-tag" style="--div:${p.accent}" href="${root}${p.profile}"><b>${esc(p.name)}</b><small>${esc(p.division)}, ${esc(p.state)}</small></a>`;

  const photo = $('.td-photo'), heroImg = $('.td-photo img');
  // put the face on a target point of the frame (tx, ty = 0..1), clamped so the photo always covers
  const focus = (img, p, tx, ty) => {
    const box = img.parentElement.getBoundingClientRect(); if (!box.width || !box.height) return;
    const s = Math.max(box.width / p.w, box.height / p.h), rw = p.w * s, rh = p.h * s;
    const x = Math.min(0, Math.max(box.width - rw, tx * box.width - p.fx / 100 * rw));
    // headroom rule: keep hair safely inside top edge while avoiding chin clipping in wide tablet/mobile crops
    const wide = box.width / box.height > 1.5;
    const fh = p.fsize / 100 * rw;
    const cy = wide
      ? Math.max(0.28 * box.height, 0.06 * box.height + 0.92 * fh)
      : Math.max(ty * box.height, 0.10 * box.height + 1.25 * fh);
    const y = Math.min(0, Math.max(box.height - rh, cy - p.fy / 100 * rh));
    img.style.objectPosition = `${Math.round(x)}px ${Math.round(y)}px`;
  };
  const heroTarget = () => [0.5, 0.34];
  const place = (img, p) => {
    img.src = p.img;
    img.width = p.w;
    img.height = p.h;
    img.alt = `${p.name}, ${p.division}, ${p.state}`;
    focus(img, p, ...heroTarget());
  };

  /* legacy c and d only: one real consultant per division (Archways keeps consultant rotation in the hero only) */
  const divCards = (v === 'c' || v === 'd') ? $$('.td-div') : [];
  const divPeople = new Map();
  const fillDivs = () => divCards.forEach(card => {
    const inDiv = PEOPLE.filter(p => p.division === card.dataset.div && p.slug !== person.slug);
    const idx = pin ? 0 : Math.floor(Math.random() * inDiv.length);
    const p = inDiv[idx] || PEOPLE.find(x => x.division === card.dataset.div);
    if (!p) return;
    divPeople.set(card, p);
    const img = $('.td-div__photo img', card);
    img.src = p.img;
    img.width = p.w;
    img.height = p.h;
    img.alt = `${p.name}, ${p.division}, ${p.state}`;
    const go = () => focus(img, p, 0.5, 0.33);
    img.complete ? go() : img.addEventListener('load', go, {once: true});
    $('[data-who]', card).innerHTML = `Talk to <a href="${p.profile}">${esc(p.name)}</a>, ${esc(p.state)}`;
  });

  addEventListener('resize', () => {
    focus(heroImg, person, ...heroTarget());
    divPeople.forEach((p, card) => focus($('.td-div__photo img', card), p, 0.5, 0.33));
  });

  const showPerson = p => {
    heroImg.classList.remove('is-in');
    const pre = new Image(); pre.src = p.img;
    const go = () => { place(heroImg, p); heroImg.classList.add('is-in'); };
    pre.decode ? pre.decode().then(go, go) : (pre.onload = go);
    $('.td-tag', photo)?.remove();
    photo.insertAdjacentHTML('beforeend', tagHTML(p));
  };
  showPerson(person);
  fillDivs();

  /* ---- door counts ---- */
  $$('[data-count="jobs"]').forEach(el => el.textContent = JOBS.length);

  /* ---- lock the doors to the screen once the hero doors scroll away ---- */
  const dock = $('.td-dock'), heroDoors = $('.td-copy .td-doors');
  const setDock = on => {
    dock.classList.toggle('is-on', on);
    dock.toggleAttribute('inert', !on);
    dock.setAttribute('aria-hidden', String(!on));
  };
  if ('IntersectionObserver' in window) {
    const targets = v === 'c' ? $$('.td-copy .td-door') : [heroDoors], ratio = new Map();
    const updateDock = () => {
      const minR = Math.min(...targets.map(t => ratio.get(t) ?? 1));
      // Never trigger at initial y=0 on mobile or laptop; show only once scrolled past the hero doors
      const on = window.scrollY > 120 && minR < 0.35;
      setDock(on);
    };
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => ratio.set(e.target, e.intersectionRatio));
      updateDock();
    }, {threshold: [0, 0.2, 0.35, 0.7, 1]});
    targets.forEach(t => io.observe(t));
    addEventListener('scroll', updateDock, {passive: true});
  } else setDock(true);

  /* ---- journey sheet ---- */
  const sheet = $('.td-sheet'), main = $('.td-sheet__main'), side = $('.td-sheet__side');
  let state = {}, opener = null;
  const COPY = {
    looking: {mode:'I’m looking', q1:'What kind of work do you do?', s1:'Pick your area. You’ll deal with a consultant who works in it every day.',
              q2:'Where do you want to work?', s2:'We’ll show you roles near you and who to talk to.'},
    hiring:  {mode:'I’m hiring', q1:'Who do you need to hire?', s1:'Pick the area. Your brief goes to a consultant who recruits for it every day.',
              q2:'Where is the role based?', s2:'We’ll match you with the consultant who knows that market.'}};

  const matchPerson = (div, st) => {
    const inDiv = PEOPLE.filter(p => p.division === div);
    const exact = st ? inDiv.filter(p => p.state === st) : [];
    const pool = exact.length ? exact : inDiv.length ? inDiv : PEOPLE;
    return {person: pool[Math.floor(Math.random() * pool.length)], exact: exact.length > 0};
  };
  const setSide = p => {
    side.innerHTML = `<img src="${p.img}" alt="" width="${p.w}" height="${p.h}" style="object-position:${p.fx}% ${Math.max(0, p.fy - 6)}%">${tagHTML(p)}`;
  };
  const steps = n => `<div class="td-steps" aria-hidden="true">${[1,2,3].map(i => `<span class="${i <= n ? 'on' : ''}"></span>`).join('')}</div>`;

  const render = () => {
    const c = COPY[state.mode];
    $('.td-sheet__mode').innerHTML = `<i></i>${c.mode}`;
    let h = '';
    if (state.step === 1) {
      h = `${steps(1)}<h2 class="td-q" tabindex="-1">${c.q1}</h2><p class="td-qsub">${c.s1}</p><ul class="td-choices">` +
        DIVS.map(d => {
          const n = JOBS.filter(j => j.division === d.name).length;
          const extra = state.mode === 'looking' ? (n ? ` (${n} open job${n > 1 ? 's' : ''})` : '') : '';
          return `<li><button class="td-choice" style="--div:${d.accent}" data-div="${d.name}"><b>${d.name}</b><small>${d.hint}${extra}</small></button></li>`;
        }).join('') + `</ul>`;
    } else if (state.step === 2) {
      h = `${steps(2)}<h2 class="td-q" tabindex="-1">${c.q2}</h2><p class="td-qsub">${c.s2}</p><ul class="td-choices td-choices--states">` +
        STATES.map(s => {
          const n = JOBS.filter(j => j.division === state.div && j.state === s).length;
          const extra = state.mode === 'looking' && n ? `${n} open job${n > 1 ? 's' : ''}` : STATE_NAMES[s];
          return `<li><button class="td-choice" data-state="${s}"><b>${s}</b><small>${extra}</small></button></li>`;
        }).join('') + `</ul><button class="td-back" data-back>Back</button>`;
    } else {
      const p = state.person, fn = esc(first(p.name));
      const where = STATE_NAMES[state.st] || state.st;
      const role = p.title.includes(p.division) ? `${p.title}, ${p.state}` : `${p.title}, ${p.division}, ${p.state}`;
      const matchCopy = state.exactMatch
        ? (state.mode === 'looking' ? `${fn} works with ${esc(state.div)} people in ${esc(where)} every day.` : `${fn} recruits ${esc(state.div)} roles in ${esc(where)} every day.`)
        : `${fn} covers ${esc(state.div)} from our ${esc(p.state)} office and handles ${esc(where)} enquiries.`;
      const intro = `<a class="td-match" style="--div:${p.accent}" href="${p.profile}"><img src="${p.img}" alt="" width="96" height="112" style="object-position:${p.fx}% ${Math.max(0, p.fy - 6)}%"><div><b>${esc(p.name)}</b><small>${esc(role)}</small>` +
        `<p>${matchCopy}</p></div></a>`;
      if (state.mode === 'looking') {
        const list = JOBS.filter(j => j.division === state.div && j.state === state.st);
        const any = JOBS.filter(j => j.division === state.div);
        const show = (list.length ? list : any).slice(0, 4);
        h = `${steps(3)}<h2 class="td-q" tabindex="-1">${list.length ? `${list.length} ${esc(state.div)} job${list.length > 1 ? 's' : ''} in ${esc(where)}` : `Talk to ${fn} first`}</h2>` +
          `<p class="td-qsub">${list.length ? `Here are the latest. Many roles are filled before they’re advertised, so send ${fn} your CV too.` : `There’s nothing advertised in ${esc(where)} right now. Many roles are filled before they’re advertised, so send ${fn} your CV.`}</p>` +
          intro + (show.length ? `<p class="td-listhead">${list.length ? `Latest ${show.length} of ${list.length}` : `Latest ${esc(state.div)} roles in other states`}</p><ul class="td-jobs">${show.map(j => `<li><a href="${j.href}"><strong>${esc(j.title)}</strong><em>${esc(j.salary)}</em><span>${esc(j.loc)}</span></a></li>`).join('')}</ul>` : '') +
          `<div class="td-actions"><a class="btn btn--primary" href="candidates/#send-your-cv">Send ${fn} your CV</a><a class="btn btn--outline" href="jobs/?area=${state.div.toLowerCase().replace(/\s+/g, '-')}${list.length ? '&location=' + state.st : ''}">See all ${list.length ? esc(state.div) + ' jobs in ' + esc(state.st) : esc(state.div) + ' jobs'}</a></div>` +
          `<button class="td-back" data-back>Back</button>`;
      } else {
        h = `${steps(3)}<h2 class="td-q" tabindex="-1">Tell ${fn} about the role</h2><p class="td-qsub">A few details are enough. ${fn} will call you back to talk it through.</p>` + intro +
          `<form class="td-form" data-td-form><label>Your name<input name="name" autocomplete="name" required></label><label>Company<input name="company" autocomplete="organization"></label>` +
          `<label>Phone<input name="phone" type="tel" autocomplete="tel" required></label><label>Role you need<input name="role" placeholder="e.g. ${EG[state.div]}"></label>` +
          `<label class="full">Anything else<textarea name="notes" placeholder="Timing, salary range, anything ${fn} should know"></textarea></label>` +
          `<div class="td-actions full"><button class="btn btn--primary" type="submit">Send to ${fn}</button><a class="btn btn--outline" href="employers/#register-a-vacancy">Full vacancy form</a></div></form>` +
          `<p class="td-note">Design preview. Nothing is sent.</p><button class="td-back" data-back>Back</button>`;
      }
    }
    $('.td-sheet__body').innerHTML = h;
    main.scrollTop = 0;
    const heading = $('.td-q', main);
    if (heading && !sheet.hidden) {
      heading.focus({preventScroll: true});
      requestAnimationFrame(() => heading.focus({preventScroll: true}));
    }
  };

  const focusables = () => $$(
    'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
    sheet
  ).filter(el => el.offsetParent !== null && !el.closest('[aria-hidden="true"]'));

  const open = (mode, from) => {
    opener = from; state = {mode, step:1}; setSide(person);
    sheet.hidden = false;
    render();
    requestAnimationFrame(() => {
      sheet.classList.add('is-open');
      $('.td-q', main)?.focus({preventScroll: true});
    });
    body.classList.add('td-lock'); history.pushState({td:1}, '', '#' + mode);
  };
  const close = (fromPop) => {
    sheet.classList.remove('is-open'); body.classList.remove('td-lock');
    setTimeout(() => { sheet.hidden = true; }, 260);
    if (!fromPop && location.hash) history.back();
    opener?.focus();
  };
  $$('[data-door]').forEach(b => b.addEventListener('click', () => open(b.dataset.door, b)));
  sheet.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t) return;
    if (t.matches('.td-close')) return close();
    if (t.dataset.back !== undefined) { state.step--; render(); return; }
    if (t.dataset.div) { state.div = t.dataset.div; state.step = 2; const m = matchPerson(state.div); setSide(m.person); render(); return; }
    if (t.dataset.state) { state.st = t.dataset.state; const m = matchPerson(state.div, state.st); state.person = m.person; state.exactMatch = m.exact; setSide(state.person); state.step = 3; render(); }
  });
  sheet.addEventListener('submit', e => {
    if (!e.target.matches('[data-td-form]')) return;
    e.preventDefault(); e.stopPropagation();
    const n = $('.td-sent', sheet) || Object.assign(document.createElement('p'), {className:'td-sent'});
    n.textContent = `Design preview: in the live site this goes straight to ${first(state.person.name)}. Nothing was sent.`;
    e.target.after(n);
  }, true);
  document.addEventListener('keydown', e => {
    if (sheet.hidden || !sheet.classList.contains('is-open')) return;
    if (e.key === 'Escape') { close(); return; }
    if (e.key === 'Tab') {
      const items = focusables();
      if (!items.length) return;
      const firstEl = items[0], lastEl = items[items.length - 1];
      if (!sheet.contains(document.activeElement)) {
        e.preventDefault(); firstEl.focus();
      } else if (e.shiftKey && (document.activeElement === firstEl || document.activeElement === $('.td-q', main))) {
        e.preventDefault(); lastEl.focus();
      } else if (!e.shiftKey && document.activeElement === lastEl) {
        e.preventDefault(); firstEl.focus();
      }
    }
  });
  addEventListener('popstate', () => { if (sheet.classList.contains('is-open')) close(true); });
  if (location.hash === '#looking' || location.hash === '#hiring') {
    const initialMode = location.hash.slice(1);
    history.replaceState(null, '', location.pathname + location.search);
    open(initialMode, null);
  }

  /* ---- review controls: switch version + shuffle person ---- */
  const bar = $('.preview-note');
  if (bar) {
    const u = k => { const x = new URLSearchParams(location.search); if (k === 'arch') x.delete('v'); else x.set('v', k); x.delete('p'); const q = x.toString(); return q ? '?' + q : './'; };
    const tabs = [['arch', 'Archways'], ['a', 'Version A'], ['b', 'Version B']];
    const hasAi = !!$('.review-help .ai__launcher');
    const isMotion = body.classList.contains('td-motion-ed');
    const isNavyBar = body.classList.contains('td-navy-bar');
    const switchHtml = isMotion
      ? `<a href="index.html" data-bar-link="navy" aria-current="${isNavyBar}">Navy bar</a><a href="white-bar.html" data-bar-link="white" aria-current="${!isNavyBar}">White bar</a>`
      : tabs.map(([k, lbl]) => `<a href="${u(k)}" aria-current="${v === k}">${lbl}</a>`).join('');
    bar.insertAdjacentHTML('beforeend', `<span class="td-review">${switchHtml}<button type="button" data-shuffle>Next consultant</button></span>`);
    const syncBarLinks = () => {
      if (!isMotion || !person) return;
      $$('[data-bar-link]', bar).forEach(a => {
        const base = a.dataset.barLink === 'navy' ? 'index.html' : 'white-bar.html';
        a.href = `${base}?p=${encodeURIComponent(person.slug)}`;
      });
    };
    syncBarLinks();
    $('[data-shuffle]', bar).addEventListener('click', () => {
      const pool = PEOPLE.filter(p => p.slug !== person.slug); person = pool[Math.floor(Math.random() * pool.length)];
      try { localStorage.setItem('gough-hero-last', person.slug); } catch {}
      showPerson(person); fillDivs(); syncBarLinks();
    });
    const aiBtn = $('[data-open-ai]', bar);
    if (aiBtn) aiBtn.addEventListener('click', () => $('.review-help .ai__launcher')?.click());
  }

  /* ---- kinetic choreography (Archways only, respects prefers-reduced-motion) ---- */
  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (v === 'arch' && !prefersReduced) {
    const header = $('.site-header');
    const heroEl = $('.td-hero');
    const reportCover = $('.home-report .cover');
    const leadImg = $('.home-insights .article-card--lead .article-card__image img');
    const revealEls = $$('.td-divs, .home-intro, .home-proof');
    const statEls = $$('.home-proof .stats dt');
    let armed = false, counted = false, raf = 0;

    const animateStats = () => {
      if (counted || !statEls.length) return;
      counted = true;
      const items = statEls.map(el => {
        const raw = el.textContent.trim();
        const m = raw.match(/^(\d+)(.*)$/);
        return m ? {el, target: parseInt(m[1], 10), suffix: m[2]} : null;
      }).filter(Boolean);
      const t0 = performance.now(), dur = 480;
      const step = now => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        items.forEach(({el, target, suffix}) => {
          const val = Math.max(1, Math.round(target * eased));
          el.textContent = (p >= 1 ? target : val) + suffix;
        });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    let revealIO = null;
    const armScrollReveals = () => {
      if (armed) return;
      armed = true;
      body.classList.add('td-motion');
      const vh = window.innerHeight || 900;
      revealEls.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.92) el.classList.add('is-seen');
      });
      if ('IntersectionObserver' in window) {
        revealIO = new IntersectionObserver(entries => {
          entries.forEach(e => {
            if (!e.isIntersecting) return;
            e.target.classList.add('is-seen');
            if (e.target.classList.contains('home-proof')) animateStats();
            revealIO.unobserve(e.target);
          });
        }, {threshold: 0.14, rootMargin: '0px 0px -6% 0px'});
        revealEls.forEach(el => {
          if (!el.classList.contains('is-seen')) revealIO.observe(el);
          else if (el.classList.contains('home-proof')) animateStats();
        });
      } else {
        revealEls.forEach(el => el.classList.add('is-seen'));
      }
    };

    const updateKinetic = () => {
      raf = 0;
      const sy = window.scrollY || 0;
      const vh = window.innerHeight || 900;
      const maxS = Math.max(1, document.documentElement.scrollHeight - vh);
      if (header) header.style.setProperty('--scroll-p', Math.min(1, Math.max(0, sy / maxS)).toFixed(4));
      if (sy > 4) armScrollReveals();

      if (!body.classList.contains('td-motion-ed')) {
        if (heroEl && heroImg && window.innerWidth > 960) {
          const hr = heroEl.getBoundingClientRect();
          const prog = Math.min(1, Math.max(0, -hr.top / Math.max(1, hr.height)));
          heroImg.style.setProperty('--hero-py', (prog * 26).toFixed(1) + 'px');
        } else if (heroImg) {
          heroImg.style.setProperty('--hero-py', '0px');
        }

        if (leadImg) {
          const ir = leadImg.parentElement.getBoundingClientRect();
          const mid = (ir.top + ir.height * 0.5 - vh * 0.5) / Math.max(1, vh);
          const py = Math.max(-14, Math.min(14, -mid * 24));
          leadImg.style.setProperty('--ins-py', py.toFixed(1) + 'px');
        }
      }

      if (reportCover && window.innerWidth > 680) {
        const rr = reportCover.getBoundingClientRect();
        const mid = (rr.top + rr.height * 0.5 - vh * 0.5) / Math.max(1, vh);
        const py = Math.max(-14, Math.min(14, mid * 24));
        reportCover.style.setProperty('--rep-py', py.toFixed(1) + 'px');
      }
    };

    const onScroll = () => { if (!raf) raf = requestAnimationFrame(updateKinetic); };
    addEventListener('scroll', onScroll, {passive: true});
    addEventListener('resize', onScroll, {passive: true});
    updateKinetic();
  }
})();
