(() => {
  const body = document.body;
  const rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize);

  /* ---------- Intro splash: stays until you click, then slides up ---------- */
  const splash = document.getElementById('splash');
  const enter = () => {
    if (!splash || splash.classList.contains('leaving')) return;
    body.classList.add('intro-done');
    splash.classList.add('leaving');
    setTimeout(() => splash.remove(), 1100);
  };
  if (splash && (!location.hash || location.hash === '#home')) {
    splash.addEventListener('click', enter);
    splash.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enter(); } });
    splash.focus({ preventScroll: true });
  } else {                       // deep link (e.g. #skills): go straight to the site
    if (splash) splash.remove();
    body.classList.add('intro-done');
  }

  /* ---------- Routing + "drop down" tab switching ---------- */
  const views = [...document.querySelectorAll('.view')];
  const names = views.map(v => v.id);
  const nav = document.querySelector('.nav');
  const navLinks = [...nav.querySelectorAll('a')];
  const ind = nav.querySelector('.nav-ind');
  const pagerLinks = [...document.querySelectorAll('.pager a')];
  const order = ['home', 'about', 'skills', 'projects'];
  let current = null;

  function setInd(name, animate) {
    const link = navLinks.find(a => a.dataset.nav === name);
    if (!link) { ind.classList.remove('on'); return; }
    const place = () => {
      ind.style.setProperty('--ix', link.offsetLeft + 'px');
      ind.style.setProperty('--iw', link.offsetWidth + 'px');
    };
    if (!ind.classList.contains('on') || !animate) {      // first appearance / resize: no glide
      ind.classList.add('no-anim'); place(); void ind.offsetWidth; ind.classList.remove('no-anim');
      ind.classList.add('on');
    } else {                                              // glide + squish
      place();
      ind.classList.remove('stretch'); void ind.offsetWidth; ind.classList.add('stretch');
    }
  }

  function show(name) {
    if (!names.includes(name)) name = 'home';
    const next = document.getElementById(name);
    if (next !== current) {
      const goingUp = current && order.indexOf(name) < order.indexOf(current.id);
      next.classList.toggle('up', !!goingUp);
      if (current) {
        const prev = current;
        prev.classList.toggle('up', !!goingUp);
        prev.classList.remove('active');
        prev.classList.add('leaving');                    // old page falls away
        setTimeout(() => prev.classList.remove('leaving'), 520);
      }
      next.classList.remove('leaving');
      next.classList.add('active');                       // new page drops in
      current = next;
    }
    navLinks.forEach(a => a.dataset.nav === name ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    pagerLinks.forEach(a => a.classList.toggle('active', a.dataset.nav === name));
    setInd(name, true);
    document.title = (name === 'home' ? '' : name[0].toUpperCase() + name.slice(1) + ' — ') + 'Yrboi Ericc';
  }
  const route = () => show(location.hash.slice(1) || 'home');
  window.addEventListener('hashchange', route);
  route();
  const replaceInd = () => current && setInd(current.id, false);
  window.addEventListener('resize', replaceInd);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(replaceInd);

  /* ---------- Scroll / swipe / keys move between sections ---------- */
  const wide = window.matchMedia('(min-width: 861px)');
  let lockUntil = 0, lastWheel = 0;
  function step(d, force) {
    if ((!wide.matches && !force) || !body.classList.contains('intro-done') || !current) return;
    const now = Date.now();
    if (now < lockUntil) return;
    const n = order.indexOf(current.id) + d;
    if (n < 0 || n >= order.length) return;
    lockUntil = now + 900;
    location.hash = '#' + order[n];
  }
  window.addEventListener('wheel', e => {
    const t = performance.now();
    const fresh = t - lastWheel > 140;          // one section per scroll gesture (ignores trackpad inertia)
    lastWheel = t;
    if (fresh && Math.abs(e.deltaY) >= 4) step(e.deltaY > 0 ? 1 : -1);
  }, { passive: true });
  window.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'PageDown') step(1);
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') step(-1);
  });
  let touchX = null, touchY = null;
  window.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; }, { passive: true });
  window.addEventListener('touchend', e => {
    if (touchY == null) return;
    const dx = touchX - e.changedTouches[0].clientX, dy = touchY - e.changedTouches[0].clientY;
    if (wide.matches) { if (Math.abs(dy) > 60) step(dy > 0 ? 1 : -1); }                      // swipe up/down
    else if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx > 0 ? 1 : -1, true); // phones: swipe left/right
    touchX = touchY = null;
  }, { passive: true });

  /* ---------- Grid spotlight (follows the cursor) ---------- */
  const grids = [...document.querySelectorAll('.grid')];
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;               // touch would leave the glow stuck on screen
    grids.forEach(g => {
      const r = g.getBoundingClientRect();
      g.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      g.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  }, { passive: true });

  /* ---------- Skill cards: hover / focus on desktop, tap on touch ---------- */
  const cards = [...document.querySelectorAll('.skill')];
  const canHover = window.matchMedia('(hover: hover)').matches;
  const setOpen = (card, open) => { card.classList.toggle('open', open); card.setAttribute('aria-expanded', String(open)); };
  cards.forEach(card => {
    if (canHover) {
      card.addEventListener('mouseenter', () => setOpen(card, true));
      card.addEventListener('mouseleave', () => setOpen(card, false));
      card.addEventListener('focus', () => setOpen(card, true));
      card.addEventListener('blur', () => setOpen(card, false));
    } else {
      card.addEventListener('click', () => {
        const willOpen = !card.classList.contains('open');
        cards.forEach(c => setOpen(c, false));
        setOpen(card, willOpen);
      });
    }
  });

  /* ---------- Projects: simple drop-down ---------- */
  const btn = document.getElementById('discover');
  const wrap = document.getElementById('projects-wrap');
  const list = document.getElementById('project-list');
  btn.addEventListener('click', () => {
    const open = !wrap.classList.contains('open');
    wrap.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    list.inert = !open;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && wrap.classList.contains('open')) btn.click(); });
  document.addEventListener('click', e => { if (wrap.classList.contains('open') && !wrap.contains(e.target)) btn.click(); });

})();
