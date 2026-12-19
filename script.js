/* Paper & Ink · minimal — interactions */
{
  // Edit these to make the site yours.
  const CONFIG = {
    timeZone: 'Asia/Kolkata',
    email: 'adarshshahi1009@gmail.com',
  };

  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ── Split the name into letters for the intro ── */
  let n = 0;
  $$('h1 .w').forEach(w => {
    const target = w.querySelector('em') || w;
    const chars = [...target.textContent];
    target.textContent = '';
    chars.forEach(ch => {
      const s = document.createElement('span');
      s.className = 'c';
      s.textContent = ch;
      s.style.setProperty('--i', n++);
      target.appendChild(s);
    });
  });

  /* ── Light / dark toggle ──
     The site keeps its own choice in data-mode, so a host page that sets
     data-theme on <html> (like a preview window) can't undo the toggle. */
  const themeBtn = $('#theme');
  const sysDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => {
    if (root.dataset.mode) return root.dataset.mode === 'dark';
    if (root.dataset.theme === 'dark' || root.dataset.theme === 'light') return root.dataset.theme === 'dark';
    return sysDark.matches;
  };
  const syncLabel = () => themeBtn.setAttribute('aria-label', isDark() ? 'Switch to light mode' : 'Switch to dark mode');
  syncLabel();
  new MutationObserver(syncLabel).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-mode'] });
  sysDark.addEventListener?.('change', syncLabel);

  themeBtn.addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    const apply = () => {
      root.dataset.mode = next;
      try { localStorage.setItem('mode', next); } catch (e) {}
    };
    if (!document.startViewTransition || reduce) { apply(); return; }
    const r = themeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    try {
      const vt = document.startViewTransition(apply);
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
          { duration: 750, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
    } catch (e) { apply(); }
  });

  /* ── Nav: solid after scrolling, hides on the way down ── */
  const nav = $('#nav');
  const menu = $('#menu');
  const menuBtn = $('#menuBtn');
  let lastY = scrollY, menuOpen = false;
  const onScroll = () => {
    const y = scrollY;
    nav.classList.toggle('solid', y > 20 || menuOpen);
    nav.classList.toggle('hide', !menuOpen && y > lastY && y > 240);
    lastY = y;
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ── Mobile menu ── */
  const setMenu = open => {
    menuOpen = open;
    menu.hidden = !open;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? 'Close' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
    onScroll();
  };
  menuBtn.addEventListener('click', () => setMenu(!menuOpen));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && menuOpen) setMenu(false); });

  /* ── Highlight the nav link for the section in view ── */
  const links = $$('.nav nav a');
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('main section[id]').forEach(s => spy.observe(s));

  /* ── Scroll reveal ── */
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); reveal.unobserve(en.target); }
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });
  $$('.rv').forEach(el => {
    const sib = [...el.parentElement.children].filter(c => c.classList.contains('rv'));
    el.style.setProperty('--d', Math.min(sib.indexOf(el), 4) * 0.08 + 's');
    reveal.observe(el);
  });

  /* ── Local time & year ── */
  const clock = $('#clock');
  const tick = () => {
    try {
      clock.textContent = new Intl.DateTimeFormat('en', {
        hour: 'numeric', minute: '2-digit', timeZone: CONFIG.timeZone,
      }).format(new Date()).toLowerCase();
    } catch (e) {
      clock.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    }
  };
  tick();
  setInterval(tick, 20000);
  $('#yr').textContent = new Date().getFullYear();

  /* ── Copy email ── */
  const copyBtn = $('#copy');
  copyBtn.addEventListener('click', () => {
    const done = text => { copyBtn.textContent = text; setTimeout(() => { copyBtn.textContent = 'Copy'; }, 2000); };
    if (!navigator.clipboard) { done('Select it above'); return; }
    navigator.clipboard.writeText(CONFIG.email).then(() => done('Copied'), () => done('Select it above'));
  });

  /* ── Pointer niceties (desktop only) ── */
  if (fine && !reduce) {
    // hero shapes drift apart from their outlines as the mouse moves
    const art = $('#art');
    const layers = $$('.lay', art);
    addEventListener('pointermove', e => {
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      layers.forEach(l => {
        const d = +l.dataset.depth;
        l.style.transform = `translate(${nx * d}px, ${ny * d}px)`;
      });
    }, { passive: true });

    // project preview that follows the pointer
    const pv = $('.pv');
    const pvT = $('.pv-t');
    let mx = 0, my = 0, px = 0, py = 0, on = false;
    addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
    $$('.row').forEach(row => {
      row.addEventListener('pointerenter', e => {
        if (innerWidth < 900) return;
        pvT.textContent = row.dataset.t;
        pv.style.setProperty('--c', getComputedStyle(row).getPropertyValue('--c'));
        if (!on) { px = e.clientX + 40; py = e.clientY - 100; }
        pv.classList.add('show');
        on = true;
      });
      row.addEventListener('pointerleave', () => { pv.classList.remove('show'); on = false; });
    });

    // magnetic primary button
    $$('.mag').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.2}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      el.addEventListener('pointerleave', () => { el.style.transform = ''; });
    });

    const loop = () => {
      const tx = mx + 40, ty = my - 100;
      const vx = tx - px;
      px += vx * 0.12; py += (ty - py) * 0.12;
      const tilt = Math.max(-8, Math.min(8, vx * 0.05));
      pv.style.transform = `translate3d(${px}px, ${py}px, 0) rotate(${tilt}deg)`;
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
