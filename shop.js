/* Merch + cart. The cart lives in the browser (localStorage) so it survives page changes. */
(() => {
  const start = (ITEMS) => {
  const byId = Object.fromEntries(ITEMS.map(i => [i.id, i]));
  let mem = {};
  const load = () => { try { return JSON.parse(localStorage.getItem('bp-cart')) || {}; } catch (e) { return mem; } };
  const save = (c) => { mem = c; try { localStorage.setItem('bp-cart', JSON.stringify(c)); } catch (e) {} badge(); };
  const idOf = (k) => k.split('|')[0], sizeOf = (k) => k.split('|')[1] || '';
  const clean = (c) => { Object.keys(c).forEach(k => { if (!byId[idOf(k)] || c[k] < 1) delete c[k]; }); return c; };
  const count = () => Object.values(clean(load())).reduce((a, b) => a + b, 0);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  function badge() { const b = document.getElementById('cart-badge'); if (!b) return; const n = count(); b.textContent = n; b.hidden = !n; }
  badge();
  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = el('div', 'toast'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = ''; t.append(el('span', '', msg + '  ')); const a = el('a', '', 'VIEW CART →'); a.href = 'cart.html'; t.appendChild(a);
    t.classList.add('show'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 2600);
  }
  const addToCart = (it, size) => { const c = clean(load()), k = size ? it.id + '|' + size : it.id; c[k] = (c[k] || 0) + 1; save(c); toast('ADDED' + (size ? ' (' + size + ')' : '') + ' · ' + it.title.split(' ').slice(0, 4).join(' ')); };

  /* ---- merch page ---- */
  const grid = document.getElementById('grid');
  if (grid) ITEMS.forEach(it => {
    const li = el('li', 'prod' + (it.soldOut ? ' is-out' : ''));
    const pic = el('div', 'prod__pic'); const im = el('img'); im.src = it.img; im.alt = it.title; im.loading = 'lazy'; im.draggable = false; pic.appendChild(im);
    if (it.soldOut) pic.appendChild(el('span', 'prod__sold', 'SOLD OUT'));
    const needSize = !!(it.sizes && it.sizes.length);
    const b = el('button', 'prod__btn', needSize ? 'CHOOSE SIZE' : 'ADD TO CART'); b.type = 'button';
    if (it.soldOut) { b.textContent = 'SOLD OUT'; b.disabled = true; b.setAttribute('aria-label', it.title + ' - sold out'); }
    else if (needSize) b.addEventListener('click', () => { location.href = 'product.html?id=' + encodeURIComponent(it.id); });
    else b.addEventListener('click', () => {
      addToCart(it);
      b.textContent = 'ADDED'; b.classList.add('ok'); clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = 'ADD TO CART'; b.classList.remove('ok'); }, 1100);
    });
    const href = 'product.html?id=' + encodeURIComponent(it.id);
    const pa = el('a', 'prod__link'); pa.href = href; pa.setAttribute('aria-label', it.title + ' - view details'); pa.appendChild(pic);
    const ta = el('a', 'prod__link'); ta.href = href; ta.appendChild(el('h2', 'prod__title', it.title));
    li.append(pa, ta, el('p', 'prod__price', it.price + ' TND'), b);
    grid.appendChild(li);
  });

  /* ---- product page ---- */
  const pr = document.getElementById('product');
  if (pr) {
    const it = byId[new URLSearchParams(location.search).get('id')];
    if (!it) { pr.append(el('p', 'cart__empty', 'ITEM NOT FOUND')); const a = el('a', 'prod__btn cart__go', 'BACK TO MERCH'); a.href = 'merch.html'; pr.appendChild(a); }
    else {
      document.title = it.title + ' · Bedroom';
      const back = el('a', 'pp__back', '< BACK TO MERCH'); back.href = 'merch.html';
      const pic = el('div', 'pp__pic'); const im = el('img'); im.src = it.img; im.alt = it.title; im.draggable = false; pic.appendChild(im);
      if (it.soldOut) pic.appendChild(el('span', 'prod__sold', 'SOLD OUT'));
      const info = el('div', 'pp__info');
      info.append(el('h1', 'pp__title', it.title), el('p', 'pp__price', it.price + ' TND'));
      if (it.desc) info.appendChild(el('p', 'pp__desc', it.desc));
      if (it.details && it.details.length) { const ul = el('ul', 'pp__list'); it.details.forEach(t => ul.appendChild(el('li', '', t))); info.appendChild(ul); }
      let size = '';
      if (it.sizes && it.sizes.length && !it.soldOut) {
        const sw = el('div', 'pp__sizes'); sw.setAttribute('role', 'radiogroup'); sw.setAttribute('aria-label', 'Size');
        it.sizes.forEach(z => { const sb = el('button', 'pp__size', z); sb.type = 'button'; sb.setAttribute('role', 'radio'); sb.setAttribute('aria-checked', 'false');
          sb.addEventListener('click', () => { size = z; sw.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === sb))); b.textContent = 'ADD TO CART'; sw.classList.remove('need'); }); sw.appendChild(sb); });
        info.appendChild(sw);
      }
      const needSize = !!(it.sizes && it.sizes.length);
      const b = el('button', 'prod__btn pp__add', it.soldOut ? 'SOLD OUT' : needSize ? 'CHOOSE A SIZE' : 'ADD TO CART'); b.type = 'button';
      if (it.soldOut) b.disabled = true;
      else b.addEventListener('click', () => {
        if (needSize && !size) { const sw = info.querySelector('.pp__sizes'); sw.classList.remove('need'); void sw.offsetWidth; sw.classList.add('need'); return; }
        addToCart(it, size);
        b.textContent = 'ADDED'; b.classList.add('ok'); clearTimeout(b._t); b._t = setTimeout(() => { b.textContent = 'ADD TO CART'; b.classList.remove('ok'); }, 1100);
      });
      info.appendChild(b);
      const wrap = el('div', 'pp'); wrap.append(pic, info); pr.append(back, wrap);
    }
  }

  /* ---- cart page ---- */
  const root = document.getElementById('cart');
  if (root) {
    const render = () => {
      const c = clean(load()), ids = Object.keys(c); root.textContent = '';
      if (!ids.length) {
        root.append(el('p', 'cart__empty', 'YOUR CART IS EMPTY'));
        const a = el('a', 'prod__btn cart__go', 'GO TO MERCH'); a.href = 'merch.html'; root.appendChild(a); return;
      }
      const ul = el('ul', 'cart__list'); let total = 0;
      ids.forEach(id => {
        const it = byId[idOf(id)], q = c[id], sz = sizeOf(id); total += it.price * q;
        const li = el('li', 'cart__row');
        const im = el('img'); im.src = it.img; im.alt = ''; 
        const info = el('div', 'cart__info'); info.append(el('h2', '', it.title), el('p', '', (sz ? 'SIZE ' + sz + '  ·  ' : '') + it.price + ' TND'));
        const qty = el('div', 'cart__qty');
        const mk = (t, d, lab) => { const b = el('button', '', t); b.type = 'button'; b.setAttribute('aria-label', lab); b.addEventListener('click', () => { const n = clean(load()); n[id] = (n[id] || 0) + d; save(clean(n)); render(); }); return b; };
        qty.append(mk('−', -1, 'Remove one'), el('span', '', q), mk('+', 1, 'Add one'));
        const sum = el('p', 'cart__sum', (it.price * q) + ' TND');
        const rm = el('button', 'cart__rm', 'REMOVE'); rm.type = 'button'; rm.addEventListener('click', () => { const n = clean(load()); delete n[id]; save(n); render(); });
        li.append(im, info, qty, sum, rm); ul.appendChild(li);
      });
      const foot = el('div', 'cart__foot');
      foot.append(el('p', 'cart__total', 'TOTAL  ' + total + ' TND'));
      const lines = () => ids.map(id => `${c[id]} x ${byId[idOf(id)].title}${sizeOf(id) ? ' - size ' + sizeOf(id) : ''} (${byId[idOf(id)].price * c[id]} TND)`);
      const orderText = () => 'BEDROOM ORDER\n' + lines().join('\n') + '\nTOTAL: ' + total + ' TND';
      const instaOrder = (msg) => {
        try { navigator.clipboard.writeText(orderText()); } catch (e) {}
        window.open(window.ORDER_LINK || 'https://www.instagram.com/bedroom.recordings/', '_blank', 'noopener');
        if (msg) msg.textContent = 'Your order is copied - paste it in the message we just opened.';
      };
      if (!window.ORDER_ENDPOINT) {            // no sheet connected: old behaviour
        const go = el('button', 'prod__btn cart__go', 'PLACE ORDER'); go.type = 'button';
        const note = el('p', 'cart__note', 'Delivery and payment are arranged with us directly after you place the order.'); note.setAttribute('aria-live', 'polite');
        go.addEventListener('click', () => instaOrder(note));
        foot.append(go, note); root.append(ul, foot); return;
      }
      const form = el('form', 'cart__form'); form.noValidate = false; form.autocomplete = 'on';
      const field = (label, name, type, req, ac, extra) => { const l = el('label', 'cart__field'); l.append(el('span', '', label + (req ? ' *' : '')));
        const i = el(type === 'textarea' ? 'textarea' : 'input'); i.name = name; if (type !== 'textarea') i.type = type; i.required = !!req; if (ac) i.autocomplete = ac; if (type === 'textarea') i.rows = 3; if (extra) Object.assign(i, extra); l.appendChild(i); return l; };
      const trap = el('input'); trap.type = 'text'; trap.name = 'website'; trap.tabIndex = -1; trap.autocomplete = 'off'; trap.className = 'cart__trap'; trap.setAttribute('aria-hidden', 'true');
      form.append(
        field('NAME', 'name', 'text', true, 'name', { maxLength: 100 }),
        field('PHONE / WHATSAPP', 'phone', 'tel', true, 'tel', { maxLength: 40 }),
        field('INSTAGRAM (OPTIONAL)', 'instagram', 'text', false, 'off', { maxLength: 60 }),
        field('ADDRESS / CITY', 'address', 'textarea', true, 'street-address', { maxLength: 400 }),
        field('NOTES (OPTIONAL)', 'notes', 'textarea', false, 'off', { maxLength: 600 }),
        trap);
      const go = el('button', 'prod__btn cart__go', 'PLACE ORDER'); go.type = 'submit';
      const note = el('p', 'cart__note', 'We only use these details to arrange your order. Payment and delivery are agreed with you directly.'); note.setAttribute('aria-live', 'polite');
      form.append(go, note);
      form.addEventListener('submit', (ev) => {
        ev.preventDefault(); if (go.disabled) return;
        const f = new FormData(form), orderId = 'BP-' + Date.now().toString(36).toUpperCase().slice(-5) + Math.floor(Math.random() * 36).toString(36).toUpperCase();
        const payload = { orderId, name: f.get('name'), phone: f.get('phone'), instagram: f.get('instagram'), address: f.get('address'), notes: f.get('notes'), website: f.get('website'),
          items: ids.map(id => ({ id: idOf(id), title: byId[idOf(id)].title, size: sizeOf(id), qty: c[id], price: byId[idOf(id)].price * c[id] })), total };
        go.disabled = true; go.textContent = 'SENDING...'; note.textContent = '';
        fetch(window.ORDER_ENDPOINT, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) })
          .then(() => {
            const keep = orderText(); save({});
            root.textContent = ''; const done = el('div', 'cart__done');
            done.append(el('p', 'cart__empty', 'ORDER SENT'), el('p', 'cart__ref', 'ORDER ' + orderId),
              el('p', 'cart__note cart__note--c', 'Thank you ' + String(payload.name).split(' ')[0] + '! We will contact you on ' + payload.phone + ' to arrange payment and delivery.'));
            const a = el('a', 'prod__btn cart__go', 'BACK TO MERCH'); a.href = 'merch.html'; done.appendChild(a); root.appendChild(done); window.scrollTo(0, 0);
          })
          .catch(() => {
            go.disabled = false; go.textContent = 'TRY AGAIN';
            note.textContent = 'Could not send the order (no connection?). Try again, or send it to us on Instagram instead.';
            const alt = el('button', 'cart__rm', 'SEND ON INSTAGRAM INSTEAD'); alt.type = 'button'; alt.addEventListener('click', () => instaOrder(note)); note.after(alt);
          });
      });
      foot.append(form); root.append(ul, foot);
    };
    render();
  }
  };

  /* The catalog (items, prices, photos) lives in the Merch tab of the Google Sheet and is edited from admin.html.
     If the sheet can't be reached, or has no items yet, the list in data/merch.js is used instead. */
  const fallback = () => { try { const c = JSON.parse(localStorage.getItem('bp-catalog')); if (Array.isArray(c) && c.length) return c; } catch (e) {} return window.MERCH; };
  if (!window.ORDER_ENDPOINT) { start(window.MERCH); return; }
  const get = fetch(window.ORDER_ENDPOINT + (window.ORDER_ENDPOINT.indexOf('?') < 0 ? '?' : '&') + 'action=catalog').then(r => r.json()).then(j => (j && j.ok && Array.isArray(j.items) && j.items.length) ? j.items : null).catch(() => null);
  const remember = (list) => { if (list) try { localStorage.setItem('bp-catalog', JSON.stringify(list)); } catch (e) {} return list; };
  // Repeat visits: show the saved catalog at once and refresh it for next time (the sheet re-checks prices on order anyway).
  if (fallback() !== window.MERCH) { start(window.MERCH = fallback()); get.then(remember); return; }
  const wait = new Promise(r => setTimeout(() => r(null), 3500));
  Promise.race([get, wait]).then(list => {
    if (remember(list)) { window.MERCH = list; start(list); }
    else start(fallback());
  });
})();
