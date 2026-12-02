/* Admin page: log in, then add / remove / edit merch. The password is checked by the Google Apps Script (never stored in this site). */
(() => {
  const EP = window.ORDER_ENDPOINT, app = document.getElementById('app');
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const field = (label, input) => { const w = el('div'); const l = el('label', '', label); w.append(l, input); return w; };
  let token = ''; try { token = sessionStorage.getItem('bp-admin') || ''; } catch (e) {}
  let items = [], dirty = false;

  const api = (body) => fetch(EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ token }, body)) })
    .then(r => r.json()).catch(() => ({ ok: false, error: 'Could not reach the server. Check your connection.' }));

  /* ---------- login ---------- */
  function showLogin(msg) {
    app.textContent = ''; token = ''; try { sessionStorage.removeItem('bp-admin'); } catch (e) {}
    const f = el('form', 'login'); f.autocomplete = 'on';
    const u = el('input'); u.type = 'text'; u.name = 'username'; u.autocomplete = 'username'; u.autocapitalize = 'off'; u.spellcheck = false; u.required = true;
    const p = el('input'); p.type = 'password'; p.name = 'password'; p.autocomplete = 'current-password'; p.required = true;
    const err = el('p', 'err', msg || ''); err.setAttribute('role', 'alert');
    const go = el('button', 'btn', 'Log in'); go.type = 'submit';
    f.append(el('h1', '', 'Bedroom admin'), field('Username', u), field('Password', p), err, go);
    if (!EP) err.textContent = 'The order sheet is not connected yet (ORDER_ENDPOINT in data/merch.js is empty).';
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault(); if (!EP) return; go.disabled = true; go.textContent = 'Checking...'; err.textContent = '';
      const r = await api({ action: 'login', user: u.value, pass: p.value });
      p.value = '';
      if (r.ok) { token = r.token; try { sessionStorage.setItem('bp-admin', token); } catch (e) {} loadEditor(); }
      else { go.disabled = false; go.textContent = 'Log in'; err.textContent = r.error || 'Login failed.'; }
    });
    app.appendChild(f); u.focus();
  }

  /* ---------- editor ---------- */
  async function loadEditor() {
    app.textContent = ''; app.appendChild(el('p', 'note', 'Loading...')).style.padding = '30px';
    const r = await api({ action: 'catalog' });
    if (!r.ok) { return showLogin(r.error === 'auth' ? 'Session expired - please log in again.' : r.error); }
    let seeded = false;
    items = r.items;
    if (!items.length) { items = JSON.parse(JSON.stringify(window.MERCH || [])); seeded = true; }
    dirty = seeded; render(seeded);
  }

  const mark = () => { dirty = true; saveBtn.disabled = false; status('Unsaved changes', ''); };
  let saveBtn, msgEl;
  const status = (t, cls) => { if (msgEl) { msgEl.textContent = t; msgEl.className = 'msg ' + (cls || ''); } };

  function card(it, i) {
    const c = el('div', 'card' + (it.soldOut ? ' is-out' : ''));
    const pic = el('div', 'pic'); const setPic = () => { if (it.img) { pic.className = 'pic'; pic.style.backgroundImage = 'url("' + it.img.replace(/"/g, '%22') + '")'; pic.textContent = ''; } else { pic.className = 'pic pic--none'; pic.style.backgroundImage = ''; pic.textContent = 'NO PHOTO'; } };
    setPic();
    const left = el('div'); left.append(pic);
    const file = el('input'); file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp'; file.hidden = true;
    const pick = el('button', 'btn btn--ghost btn--sm', 'Change photo'); pick.type = 'button'; pick.style.marginTop = '8px';
    pick.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files[0]; if (!f) return; pick.disabled = true; pick.textContent = 'Uploading...';
      try {
        const bmp = await createImageBitmap(f), k = Math.min(1, 1100 / Math.max(bmp.width, bmp.height));
        const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
        cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
        const url = cv.toDataURL('image/webp', .86), mime = url.slice(5, url.indexOf(';')), data = url.split(',')[1];   // webp keeps transparent backgrounds (Safari falls back to png)
        const r = await api({ action: 'upload', name: it.title || 'photo', mime, data });
        if (r.ok) { it.img = r.url; imgIn.value = r.url; setPic(); mark(); } else { alert(r.error === 'auth' ? 'Session expired - log in again.' : (r.error || 'Upload failed.')); }
      } catch (e) { alert('Could not read that photo.'); }
      pick.disabled = false; pick.textContent = 'Change photo'; file.value = '';
    });
    left.append(pick, file);

    const title = el('input'); title.type = 'text'; title.value = it.title || ''; title.maxLength = 160; title.addEventListener('input', () => { it.title = title.value; mark(); });
    const price = el('input'); price.type = 'number'; price.min = 0; price.step = 1; price.inputMode = 'numeric'; price.value = it.price; price.addEventListener('input', () => { it.price = Number(price.value) || 0; mark(); });
    const sizes = el('input'); sizes.type = 'text'; sizes.value = (it.sizes || []).join(', '); sizes.placeholder = 'e.g. S, M, L, XL  (leave empty if one size)'; sizes.addEventListener('input', () => { it.sizes = sizes.value.split(',').map(x => x.trim()).filter(Boolean); mark(); });
    const imgIn = el('input'); imgIn.type = 'text'; imgIn.value = it.img || ''; imgIn.placeholder = 'assets/merch/photo.webp or https://...'; imgIn.addEventListener('input', () => { it.img = imgIn.value.trim(); setPic(); mark(); });
    const desc = el('textarea'); desc.value = it.desc === 'Description coming soon.' ? '' : (it.desc || ''); desc.placeholder = 'Description (shown on the item page)'; desc.addEventListener('input', () => { it.desc = desc.value; mark(); });
    const det = el('textarea'); det.value = (it.details || []).filter(x => x !== 'Details coming soon').join('\n'); det.placeholder = 'One detail per line, e.g. 100% cotton'; det.addEventListener('input', () => { it.details = det.value.split('\n').map(x => x.trim()).filter(Boolean); mark(); });
    const out = el('input'); out.type = 'checkbox'; out.checked = !!it.soldOut; out.addEventListener('change', () => { it.soldOut = out.checked; c.classList.toggle('is-out', out.checked); mark(); });
    const outL = el('label', 'chk'); outL.append(out, document.createTextNode('Sold out'));

    const up = el('button', 'btn btn--ghost btn--sm', '↑'); up.type = 'button'; up.title = 'Move up'; up.disabled = i === 0;
    const dn = el('button', 'btn btn--ghost btn--sm', '↓'); dn.type = 'button'; dn.title = 'Move down'; dn.disabled = i === items.length - 1;
    const del = el('button', 'btn btn--del btn--sm', 'Remove'); del.type = 'button';
    up.addEventListener('click', () => { items.splice(i - 1, 0, items.splice(i, 1)[0]); mark(); renderList(); });
    dn.addEventListener('click', () => { items.splice(i + 1, 0, items.splice(i, 1)[0]); mark(); renderList(); });
    del.addEventListener('click', () => { if (confirm('Remove "' + (it.title || 'this item') + '" from the shop?\n(It only disappears for good once you press Save.)')) { items.splice(i, 1); mark(); renderList(); } });
    const actions = el('div', 'row full'); actions.append(outL, up, dn, del); actions.firstChild.style.marginRight = 'auto';

    const fields = el('div', 'fields');
    const pf = field('Title', title), pr = field('Price (TND)', price), sz = field('Sizes', sizes), im = field('Photo link', imgIn), dd = field('Description', desc), dt = field('Details', det);
    sz.className = 'full'; im.className = 'full'; dd.className = 'full'; dt.className = 'full';
    fields.append(pf, pr, sz, im, dd, dt, actions);
    c.append(left, fields); return c;
  }

  let list;
  function renderList() {
    list.textContent = '';
    if (!items.length) list.appendChild(el('p', 'note', 'No items. Press "Add item" to create one.'));
    items.forEach((it, i) => list.appendChild(card(it, i)));
  }

  function render(seeded) {
    app.textContent = '';
    const w = el('div', 'wrap');
    const top = el('div', 'top'); const lo = el('button', 'btn btn--ghost btn--sm', 'Log out'); lo.type = 'button';
    lo.addEventListener('click', async () => { if (dirty && !confirm('You have unsaved changes. Log out anyway?')) return; await api({ action: 'logout' }); dirty = false; showLogin(); });
    top.append(el('h1', '', 'Merch'), lo);
    w.append(top, el('p', 'note', 'Edit prices, photos and sizes, add new items, or remove old ones. Nothing changes on the shop until you press Save. Changes go live within a few seconds.'));
    if (seeded) w.append(el('p', 'banner', 'The shop list in the sheet is still empty, so these are the items currently on the website. Press Save once to move them into the sheet - after that, this page controls the shop.'));
    list = el('div'); w.append(list);
    const add = el('button', 'btn btn--ghost', '+ Add item'); add.type = 'button';
    add.addEventListener('click', () => { items.push({ id: '', title: 'NEW ITEM', price: 0, img: '', sizes: [], desc: '', details: [] }); mark(); renderList(); list.lastChild.scrollIntoView({ behavior: 'smooth', block: 'center' }); list.lastChild.querySelector('input[type=text]').select(); });
    w.append(add);
    const bar = el('div', 'bar'); msgEl = el('span', 'msg', seeded ? 'Not saved yet' : 'All saved'); saveBtn = el('button', 'btn', 'Save'); saveBtn.type = 'button'; saveBtn.disabled = !seeded;
    saveBtn.addEventListener('click', async () => {
      if (items.some(x => !String(x.title || '').trim())) { status('Every item needs a title.', 'bad'); return; }
      saveBtn.disabled = true; status('Saving...', '');
      const r = await api({ action: 'save', items });
      if (r.ok) { items = r.items; dirty = false; status('Saved. The shop is updated.', 'ok'); renderList(); }
      else if (r.error === 'auth') { dirty = false; showLogin('Session expired - please log in again, then re-do your last edit.'); }
      else { saveBtn.disabled = false; status(r.error || 'Could not save.', 'bad'); }
    });
    bar.append(msgEl, saveBtn); w.append(bar); app.append(w); renderList();
  }

  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  token ? loadEditor() : showLogin();
})();
