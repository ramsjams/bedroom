/* Navigation sets. The navbar changes with the section you're in:
   productions (default) / records / media. HOME is always the centre item.
   Each entry: key (also the PNG name in assets/nav/), label (alt text), href.
   Pages that don't exist yet point to "#name" – change them when you add the page. */
window.BP_NAV = {
  productions: [
    { key: 'contact',  label: 'Contact',  href: 'contact.html' },
    { key: 'merch',    label: 'Merch',    href: 'merch.html' },
    { key: 'home',     label: 'Home',     href: 'index.html' },
    { key: 'about',    label: 'About',    href: 'about.html' },
    { key: 'team',     label: 'Team',     href: 'productions.html' },
  ],
  records: [
    { key: 'merch',    label: 'Merch',    href: 'merch.html' },
    { key: 'shows',    label: 'Shows',    href: 'shows.html' },
    { key: 'home',     label: 'Home',     href: 'index.html#records' },
    { key: 'releases', label: 'Releases', href: 'releases.html' },
    { key: 'artists',  label: 'Artists',  href: 'artists.html' },
  ],
  shop: [
    { key: 'home',     label: 'Home',     href: 'index.html' },
    { key: 'merch',    label: 'Merch',    href: 'merch.html' },
    { key: 'cart',     label: 'Cart',     href: 'cart.html' },
  ],
  media: [   /* Blogs and Team are hidden until those pages exist */
    { key: 'merch',    label: 'Merch',    href: 'merch.html' },
    { key: 'home',     label: 'Home',     href: 'index.html#media' },
    { key: 'contact',  label: 'Contact',  href: 'contact.html' },
  ],
};

/* Trackpad / mouse wheel -> one step per swipe. onStep(+1 | -1).
   After a step, the trackpad's momentum (a stream of shrinking scroll events) is ignored.
   A new swipe still counts when: the scrolling paused (200 ms), or the events had faded
   and suddenly got stronger again (fingers swiping during the momentum). */
window.bpWheel = function (onStep) {
  let locked = false, acc = 0, t = 0, peak = 0, low = Infinity;
  addEventListener('wheel', (e) => {
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, m = Math.abs(d), now = performance.now();
    if (now - t > 200) { locked = false; acc = 0; }
    t = now;
    if (locked) {
      if (low === Infinity && m >= peak) { peak = m; return; }     // same swipe, still speeding up
      low = Math.min(low, m);
      if (!(low < peak * .5 && m > low * 2 + 6)) return;           // still fading momentum
      locked = false; acc = 0;
    }
    acc += d;
    if (Math.abs(acc) > 30) { onStep(acc > 0 ? 1 : -1); locked = true; peak = m; low = Infinity; acc = 0; }
  }, { passive: false });
};

/* fills <nav> with a set; `current` = key of the page you're on (gets the underline) */
window.bpNav = function (nav, set, current) {
  nav.textContent = ''; nav.dataset.n = window.BP_NAV[set].length;
  const home = window.BP_NAV[set].findIndex(it => it.key === 'home');
  window.BP_NAV[set].forEach((it, i) => {
    const a = document.createElement('a');
    a.style.setProperty('--i', Math.abs(i - home));
    a.className = 'nav__link'; a.href = it.href; a.dataset.key = it.key;
    if (it.key === current) a.setAttribute('aria-current', 'page');
    const img = document.createElement('img'); img.src = `assets/nav/${it.key}.png`; img.alt = it.label;
    a.appendChild(img); nav.appendChild(a);
    if (it.key === 'cart') { const b = document.createElement('span'); b.className = 'nav__badge'; b.id = 'cart-badge'; b.hidden = true; a.appendChild(b); }
  });
};
