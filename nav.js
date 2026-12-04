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
   After a step everything is ignored for 350 ms (the rest of that swipe, including its uneven start),
   then the trackpad's momentum (a stream of shrinking scroll events) is ignored too.
   A new swipe counts when: the scrolling paused for 450 ms (long enough to cover the short gap some
   browsers leave between a swipe and its momentum), or the momentum had faded below half its peak
   and jumped back above half (fingers swiping again while it was still coasting). */
window.bpWheel = function (onStep) {
  let locked = false, acc = 0, t = 0, at = 0, peak = 0, low = Infinity;
  addEventListener('wheel', (e) => {
    e.preventDefault();
    const k = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;   // lines / pages -> pixels (Firefox + mouse)
    const d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * k, m = Math.abs(d), now = performance.now();
    if (now - t > 450) { locked = false; acc = 0; }
    t = now;
    if (locked) {
      if (now - at < 350) { peak = Math.max(peak, m); return; }
      low = Math.min(low, m);
      if (!(low < peak * .5 && m >= peak * .5)) return;
      locked = false; acc = 0;
    }
    acc += d;
    if (Math.abs(acc) > 40) { onStep(acc > 0 ? 1 : -1); locked = true; at = now; peak = m; low = Infinity; acc = 0; }
  }, { passive: false });
};

/* Shareable links: an item's name as it appears in the URL, e.g. 'STOMP (VOL 1)' -> 'stomp-vol-1' */
window.bpSlug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
/* index of the item the URL points at: #stomp-vol-1 (its name), or an old #2 (its number); -1 if none */
window.bpFind = (list, nameOf) => {
  const h = decodeURIComponent(location.hash.slice(1));
  const i = list.findIndex(x => window.bpSlug(nameOf(x)) === h);
  if (i >= 0) return i;
  return /^\d+$/.test(h) && +h >= 1 && +h <= list.length ? +h - 1 : -1;
};

/* Content edited on admin.html lives in the Google Sheet. bpContent(['RELEASES'], draw) swaps it in for the
   data/*.js version, then calls draw. Repeat visits draw at once from the copy saved last time and refresh it for
   next time; first visits wait for the sheet (max 3.5s). No sheet / nothing saved yet = the data/*.js files. */
window.bpContent = (keys, draw) => {
  const EP = window.ORDER_ENDPOINT;
  const use = (c) => {
    keys.forEach(k => {
      if (c && Array.isArray(c[k]) && c[k].length) window[k] = c[k];
      window[k] = (window[k] || []).filter(x => x && !x.hide);   // "Hidden" on the admin page (or hide: true in the file)
    });
    draw();
  };
  if (!EP) return draw();
  let saved = null; try { saved = JSON.parse(localStorage.getItem('bp-content')); } catch (e) {}
  const get = fetch(EP + (EP.indexOf('?') < 0 ? '?' : '&') + 'action=content').then(r => r.json())
    .then(j => { if (!j || !j.ok || !j.content) return null; try { localStorage.setItem('bp-content', JSON.stringify(j.content)); } catch (e) {} return j.content; })
    .catch(() => null);
  if (saved) return use(saved);
  Promise.race([get, new Promise(r => setTimeout(r, 3500))]).then(use);
};

/* Skeleton loading: photo frames shimmer (CSS in style.css) until their picture arrives.
   'load' doesn't bubble, so listen in the capture phase; sweep() catches pictures that were already there. */
(() => {
  const done = (img) => { if (img.parentElement) img.parentElement.classList.add('loaded'); };
  const on = (e) => { if (e.target.tagName === 'IMG') done(e.target); };
  document.addEventListener('load', on, true); document.addEventListener('error', on, true);
  const sweep = () => document.querySelectorAll('img').forEach(i => { if (i.complete) done(i); });
  sweep(); addEventListener('DOMContentLoaded', sweep); addEventListener('load', sweep);
})();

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
