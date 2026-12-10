const GLYPHS = [
  '0', '1', 'X', 'A', 'F', '◈', '◇', '△', '◎', '⊕', '⊗', '≡', '/', '+',
];

export function initTheme() {
  const toggles = document.querySelectorAll('.theme-toggle');
  const metaTheme = document.querySelector('meta[name="theme-color"]');

  function applyTheme(next) {
    document.documentElement.dataset.theme = next;
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      /* ignore storage restrictions */
    }
    if (metaTheme) metaTheme.content = next === 'light' ? '#f2f2f2' : '#111111';
    toggles.forEach(btn => btn.setAttribute('aria-label', next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'));
    window.dispatchEvent(new CustomEvent('themechange', { detail: next }));
  }

  const current = document.documentElement.dataset.theme || 'dark';
  applyTheme(current);

  toggles.forEach(btn => {
    btn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  });
}

export function initNavigation() {
  const menuBtn = document.querySelector('.nav-toggle');
  const mobileNav = document.querySelector('#mobile-nav');
  const desktopLinks = [...document.querySelectorAll('.rail-nav a[href^="#"]')];
  const mobileLinks = [...document.querySelectorAll('#mobile-nav a[href^="#"]')];
  const sections = [...document.querySelectorAll('main > section[id]')];
  const scrollIndicator = document.querySelector('.scroll-indicator');

  function setMenu(open) {
    if (!menuBtn || !mobileNav) return;
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.dataset.open = String(open);
    mobileNav.dataset.visible = String(open);
    mobileNav.setAttribute('aria-hidden', String(!open));
    mobileNav.inert = !open;
    document.querySelectorAll('main, .mast, .site-footer, body > .theme-toggle, .skip').forEach(el => { el.inert = open; });
    if (open) mobileLinks[0]?.focus({ preventScroll: true });
    document.body.style.overflow = open ? 'hidden' : '';
  }

  menuBtn?.addEventListener('click', () => {
    const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
    setMenu(!isOpen);
  });

  mobileNav?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      setMenu(false);
      const target = link.hash && document.getElementById(link.hash.slice(1));
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
      } else {
        menuBtn?.focus();
      }
    });
  });
  window.matchMedia('(max-width: 768px)').addEventListener('change', () => setMenu(false));

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menuBtn?.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuBtn.focus();
    }
  });

  let ticking = false;
  function updateScrollState() {
    ticking = false;
    const active = sections
      .filter(section => section.getBoundingClientRect().top < window.innerHeight * 0.45)
      .at(-1);

    [...desktopLinks, ...mobileLinks].forEach(link => {
      if (link.getAttribute('href') === '#' + active?.id) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });

    if (scrollIndicator) {
      scrollIndicator.dataset.hidden = String(window.scrollY > window.innerHeight * 0.25);
    }
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        requestAnimationFrame(updateScrollState);
        ticking = true;
      }
    },
    { passive: true }
  );
  window.addEventListener('hashchange', () => requestAnimationFrame(updateScrollState));
  window.addEventListener('load', () => requestAnimationFrame(updateScrollState));
  updateScrollState();
}

export function initRevealAndDecoder(motion) {
  const decoders = [...document.querySelectorAll('[data-decoder]')];
  const frames = new Map();

  function settle(el) {
    cancelAnimationFrame(frames.get(el));
    frames.delete(el);
    el.querySelector('.decoder-content').textContent = el.dataset.text;
  }

  function play(el) {
    if (motion.matches || frames.has(el)) return;
    const content = el.querySelector('.decoder-content');
    const letters = [...el.dataset.text];
    const duration = Math.min(2200, 1050 + letters.length * 48);
    const start = performance.now();
    const glyphs = document.createElement('span');
    glyphs.className = 'decoder-glyph';
    const prefix = document.createTextNode('');
    content.replaceChildren(prefix, glyphs);
    function step(time) {
      const progress = Math.max(0, (time - start) / duration);
      if (progress >= 1 || motion.matches) {
        settle(el);
        return;
      }
      const count = Math.floor((1 - (1 - progress) ** 1.4) * letters.length);
      prefix.data = letters.slice(0, count).join('');
      glyphs.textContent = letters.slice(count).map((ch, i) =>
        ch === ' ' ? ch : GLYPHS[(Math.floor(time / 105) + i * 7) % GLYPHS.length]
      ).join('');
      frames.set(el, requestAnimationFrame(step));
    }
    step(start);
  }

  const revealItems = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (target.hasAttribute('data-reveal')) {
          target.dataset.visible = String(isIntersecting);
        } else if (isIntersecting) {
          play(target);
        } else {
          settle(target);
        }
      }
    }, { rootMargin: '0px 0px -4% 0px' });
    [...revealItems, ...decoders].forEach(el => observer.observe(el));
  } else {
    revealItems.forEach(el => { el.dataset.visible = 'true'; });
  }

  const scope = el => el?.closest?.('article:has([data-decoder]), section');
  document.addEventListener('focusin', event => {
    const section = scope(event.target);
    if (section && section !== scope(event.relatedTarget)) {
      const heading = section.querySelector('[data-decoder]');
      if (heading) play(heading);
    }
  });
  motion.addEventListener('change', () => decoders.forEach(settle));
}

export function initSkillQuery() {
  const readout = document.querySelector('#skill-readout');
  const chips = document.querySelectorAll('.skill-chip[data-note]');
  if (!readout || !chips.length) return;

  const defaultText = readout.textContent;

  chips.forEach(chip => {
    const show = () => {
      chips.forEach(c => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      readout.textContent = `${chip.textContent.trim()} — ${chip.dataset.note}`;
    };
    chip.addEventListener('mouseenter', show);
    chip.addEventListener('focus', show);
    chip.addEventListener('click', show);
  });

  const grid = document.querySelector('.skills-grid');
  grid?.addEventListener('mouseleave', () => {
    chips.forEach(c => c.classList.remove('is-active'));
    readout.textContent = defaultText;
  });
}

export function initContactAndCopy() {
  const copyBtn = document.querySelector('.copy-email');
  const copyStatus = document.querySelector('.copy-status');
  copyBtn?.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    if (!email) return;
    try {
      await navigator.clipboard.writeText(email);
      if (copyStatus) copyStatus.textContent = 'Copied to clipboard';
    } catch {
      if (copyStatus) copyStatus.textContent = email;
    }
    setTimeout(() => {
      if (copyStatus) copyStatus.textContent = 'Copy';
    }, 2200);
  });

  const form = document.querySelector('#contact-form');
  form?.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    const name = String(fields.get('name') || '').trim();
    const email = String(fields.get('email') || '').trim();
    const message = String(fields.get('message') || '').trim();
    const subject = 'Portfolio enquiry from ' + name;
    const body = `${message}\n\n${name}\n${email}`;
    window.location.href = `${form.action}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const note = form.querySelector('.form-note');
    if (note) {
      note.textContent = 'Opening your email app — or copy prasannakumar.param@gmail.com directly.';
    }
  });
}
