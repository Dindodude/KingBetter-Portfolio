(() => {
  const menu = document.querySelector('.menu-button');
  const nav = document.getElementById('primary-nav');
  const navLinks = [...nav.querySelectorAll('a')];
  const sections = navLinks.map(a => document.querySelector(a.hash));
  const bar = document.querySelector('.progress');
  function toggleMenu(open) {
    nav.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  menu.addEventListener('click', () => {
    const opening = !nav.classList.contains('open');
    toggleMenu(opening);
    if (opening) navLinks[0].focus({ preventScroll: true });
  });
  document.addEventListener('click', e => {
    if (!menu.contains(e.target) && nav.classList.contains('open')) toggleMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      toggleMenu(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.masthead') && nav.classList.contains('open')) toggleMenu(false);
  });
  window.matchMedia('(max-width:900px)').addEventListener('change', () => toggleMenu(false));

  let pending = false;
  function update() {
    const range = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    bar.style.transform = 'scaleX(' + Math.max(0, Math.min(1, scrollY / range)) + ')';
    let active = 0;
    sections.forEach((el, i) => {
      if (el.getBoundingClientRect().top <= window.innerHeight * .32) active = i;
    });
    navLinks.forEach((link,i) => {
      if (i === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
    pending = false;
  }
  function requestUpdate() {
    if (!pending) requestAnimationFrame(update);
    pending = true;
  }
  addEventListener('scroll', requestUpdate, {passive:true});
  addEventListener('resize', requestUpdate);
  addEventListener('load', requestUpdate);
  if (window.ResizeObserver) new ResizeObserver(requestUpdate).observe(document.body);
  update();

  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const reveal = new IntersectionObserver(entries => {
      for (const item of entries) if (item.isIntersecting) {
        item.target.classList.add('revealed');
        reveal.unobserve(item.target);
      }
    },{rootMargin:'0px 0px 5% 0px'});
    document.querySelectorAll('.section-head,.services-inner,.about-inner,.contact-inner').forEach(el => {
      if (el.getBoundingClientRect().top > window.innerHeight) {
        el.classList.add('will-reveal');
        reveal.observe(el);
      }
    });
  }

  const copy = document.getElementById('copy-invite');
  const message = document.querySelector('.copy-message');
  let reset;
  copy.addEventListener('click', async () => {
    const invite = document.getElementById('invitation').href;
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(invite);
      message.textContent = 'Invite copied';
      reset = setTimeout(() => message.textContent = '', 2400);
    } catch {
      message.textContent = invite;
      const selection = window.getSelection();
      selection.selectAllChildren(message);
    }
  });
})();

// Distribute the points deterministically so the artwork stays still between page loads.
(() => {
  const backdrop = document.querySelector('.stars');
  const hero = document.querySelector('.hero');
  const objects = document.querySelector('.icon-scene');
  const fragment = document.createDocumentFragment();
  let state = 101;
  function random() {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  }
  for (let n=0;n<146;n++) {
    const point = document.createElement('i');
    const size = n%14 ? random()*1.35+.5 : 2.5;
    point.style.cssText = 'top:'+random()*90+'%;left:'+random()*100+'%;width:'+size+'px;height:'+size+'px;opacity:'+(random()*.6+.18);
    if (!(n%14)) point.className='glint';
    fragment.appendChild(point);
  }
  backdrop.appendChild(fragment);
  const interactive = matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
  function shift(x,y) {
    objects.style.setProperty('--mx', x+'px');
    objects.style.setProperty('--my', y+'px');
  }
  hero.addEventListener('pointermove', event => {
    if (!interactive.matches) return;
    const rect=hero.getBoundingClientRect();
    shift(26*((event.clientX-rect.left)/rect.width - .5),20*((event.clientY-rect.top)/rect.height-.5));
  },{passive:true});
  hero.addEventListener('pointerleave',()=>shift(0,0));
  interactive.addEventListener('change',()=>shift(0,0));
})();
