/* Admin page: log in, then edit merch, releases, artists, shows and the audio / visual team pages. The password is checked by the Google Apps Script (never stored in this site). */
(() => {
  const EP = window.ORDER_ENDPOINT, app = document.getElementById('app');
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  let uid = 0;
  const field = (label, input) => {
    const w = el('div'), l = el('label', '', label);
    const t = input.matches('input, textarea') ? input : input.querySelector('input[type=text], textarea');
    if (t) { t.id = t.id || 'f' + (++uid); l.htmlFor = t.id; }
    w.append(l, input); return w;
  };
  let token = ''; try { token = sessionStorage.getItem('bp-admin') || ''; } catch (e) {}
  let items = [], dirty = false;

  const api = (body) => fetch(EP, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ token }, body)) })
    .then(r => r.json()).catch(() => ({ ok: false, error: 'Could not reach the server. Check your connection.' }));

  // shrinks a photo to max 1100px and uploads it to Google Drive -> { url, w, h } (or null after telling the user why)
  async function upload(f, name) {
    try {
      const bmp = await createImageBitmap(f), k = Math.min(1, 1100 / Math.max(bmp.width, bmp.height));
      const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
      cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
      const url = cv.toDataURL('image/webp', .86), mime = url.slice(5, url.indexOf(';')), data = url.split(',')[1];   // webp keeps transparent backgrounds (Safari falls back to png)
      const r = await api({ action: 'upload', name: name || 'photo', mime, data });
      if (r.ok) return { url: r.url, w: cv.width, h: cv.height };
      alert(r.error === 'auth' ? 'Session expired - log in again.' : (r.error || 'Upload failed.'));
    } catch (e) { alert('Could not read that photo.'); }
    return null;
  }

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
    const [r, c] = await Promise.all([api({ action: 'catalog' }), api({ action: 'content' })]);
    if (!r.ok) { return showLogin(r.error === 'auth' ? 'Session expired - please log in again.' : r.error); }
    content = c.ok ? c.content : {};
    contentErr = c.ok ? '' : c.error === 'unknown action' ? 'The script in your Google Sheet is out of date, so this section can\'t be saved yet. Paste the new order-sheet/Code.gs into Apps Script and deploy a new version (SETUP.md, step 8).' : (c.error || 'Could not load the saved content.');
    Object.keys(content).forEach(k => learn(content[k], k));
    merchSeeded = false;
    items = r.items;
    if (!items.length) { items = clone(window.MERCH || []); merchSeeded = true; }
    open(TABS.some(t => t.id === location.hash.slice(1)) ? location.hash.slice(1) : 'merch', true);
  }

  /* ---------- tabs ---------- */
  const TABS = [
    { id: 'merch', label: 'Merch' },
    { id: 'releases', label: 'Releases', keys: ['RELEASES'] },
    { id: 'artists', label: 'Artists', keys: ['ARTISTS'] },
    { id: 'shows', label: 'Shows', keys: ['SHOWS'] },
    { id: 'audio', label: 'Audio team', keys: ['AUDIO_TILES', 'AUDIO_LISTS'] },
    { id: 'visual', label: 'Visual team', keys: ['VISUAL_TEAM'] },
  ];
  const PART = { AUDIO_TILES: 'Portfolio tiles', AUDIO_LISTS: 'Lists under the tiles' };
  let content = {}, contentErr = '', merchSeeded = false;
  const clone = (x) => JSON.parse(JSON.stringify(x));

  function open(id, force) {
    if (!force && dirty && !confirm('You have unsaved changes on this tab. Leave without saving?')) return;
    dirty = false; history.replaceState(null, '', '#' + id);
    const t = TABS.find(x => x.id === id);
    t.keys ? renderContent(t) : render(merchSeeded);
  }

  // page frame: title, log out, tabs. Returns the column to fill.
  function frame(t) {
    app.textContent = '';
    const w = el('div', 'wrap');
    const top = el('div', 'top'); const lo = el('button', 'btn btn--ghost btn--sm', 'Log out'); lo.type = 'button';
    lo.addEventListener('click', async () => { if (dirty && !confirm('You have unsaved changes. Log out anyway?')) return; await api({ action: 'logout' }); dirty = false; showLogin(); });
    top.append(el('h1', '', t.label), lo);
    const nav = el('nav', 'tabs'); nav.setAttribute('aria-label', 'Sections');
    TABS.forEach(x => { const b = el('button', 'tab', x.label); b.type = 'button'; if (x.id === t.id) b.setAttribute('aria-current', 'page'); b.addEventListener('click', () => open(x.id)); nav.append(b); });
    w.append(top, nav); app.append(w); return w;
  }

  /* ---------- releases / artists / shows / audio / visual ----------
     One editor for all of them: it draws fields from the data itself (text, yes/no, numbers, photos, lists inside lists).
     SHAPE remembers every field seen at each place (e.g. 'RELEASES.links' -> spotify, apple, deezer, youtube)
     so new items get all the fields and a release without a Deezer link still shows an empty Deezer box. */
  const SHAPE = {};
  const blank = (v) => Array.isArray(v) ? [] : typeof v === 'object' && v ? {} : typeof v === 'number' ? 0 : typeof v === 'boolean' ? false : '';
  function learn(v, path) {
    if (Array.isArray(v)) return v.forEach(x => learn(x, path));
    if (!v || typeof v !== 'object') { if (!(path in SHAPE)) SHAPE[path] = blank(v); return; }
    const s = SHAPE[path] = SHAPE[path] && typeof SHAPE[path] === 'object' ? SHAPE[path] : {};
    Object.keys(v).forEach(k => { if (k !== 'hide' && !(k in s)) s[k] = blank(v[k]); learn(v[k], path + '.' + k); });
  }
  TABS.forEach(t => (t.keys || []).forEach(k => learn(window[k] || [], k)));
  const fresh = (path) => {                          // a new empty item for the list at `path`
    const s = SHAPE[path]; if (!s || typeof s !== 'object') return '';
    const o = {}; Object.keys(s).forEach(k => { if (typeof s[k] !== 'boolean') o[k] = s[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) ? fresh(path + '.' + k) : blank(s[k]); });
    return o;
  };

  const LABEL = { t: 'Title', href: 'Link', img: 'Photo', photo: 'Photo', photos: 'Photos', w: 'Photo width (px)', h: 'Photo height (px)', cat: 'Category', kind: 'Small label', pos: 'Photo crop, e.g. 50% 50%', bio: 'Bio', start: 'Show this one first when the page opens', video: 'Video (shows a play icon)', slug: 'Link name (site.com/visual.html#this)', label: 'Name on the photo', heading: 'Heading (optional)', groups: 'Artists', items: 'Tracks', tiles: 'Tiles', sections: 'Sections', links: 'Links', type: 'Tag, e.g. EP (optional)', artist: 'Artist', title: 'Title', name: 'Name', text: 'Text', spotify: 'Spotify', apple: 'Apple Music', deezer: 'Deezer', youtube: 'YouTube', instagram: 'Instagram' };
  const label = (k) => LABEL[k] || k;
  const IMG = /^(img|photo|photos|cover)$/;
  const nameOf = (it) => it.artist && it.title ? it.artist + ' – ' + it.title : (it.title || it.name || it.heading || it.artist || it.t || it.text || (Array.isArray(it.tiles) ? 'Section without a heading · ' + it.tiles.length + ' tiles' : '(no title)'));
  const thumbOf = (it) => it.img || it.photo || (Array.isArray(it.photos) && it.photos[0]) || '';

  // a text box (with photo preview + upload when it holds a picture). parent/key = where the value lives.
  function textField(parent, key, name, photoKey, redraw) {
    const v = parent[key] == null ? '' : String(parent[key]);
    const long = key === 'bio' || key === 'desc' || v.length > 90;
    const inp = el(long ? 'textarea' : 'input'); if (!long) inp.type = 'text'; inp.value = v;
    let setPic = () => {};
    inp.addEventListener('input', () => { parent[key] = inp.value; setPic(); mark(); });
    if (!photoKey) return inp;
    const box = el('div', 'imgrow'), pic = el('img', 'thumb'); pic.alt = '';
    setPic = () => { const u = inp.value.trim(); pic.hidden = !u; if (u) pic.src = u; };
    const file = el('input'); file.type = 'file'; file.accept = 'image/jpeg,image/png,image/webp'; file.hidden = true;
    const pick = el('button', 'btn btn--ghost btn--sm', 'Upload'); pick.type = 'button'; pick.addEventListener('click', () => file.click());
    file.addEventListener('change', async () => {
      const f = file.files[0]; if (!f) return; pick.disabled = true; pick.textContent = 'Uploading...';
      const r = await upload(f, name());
      if (r) {
        parent[key] = inp.value = r.url; setPic();
        mark();
        if (!Array.isArray(parent) && ('w' in parent || 'h' in parent)) { parent.w = r.w; parent.h = r.h; if (redraw) redraw(); }   // tiles use the size to lay out columns
      }
      pick.disabled = false; pick.textContent = 'Upload'; file.value = '';
    });
    box.append(pic, inp, pick, file); setPic(); return box;
  }

  // every field of one object
  function fields(obj, path, name, redraw) {
    const f = el('div', 'fields fields--auto');
    const shape = SHAPE[path] && typeof SHAPE[path] === 'object' ? SHAPE[path] : {};
    const keys = Object.keys(shape).concat(Object.keys(obj).filter(k => !(k in shape) && k !== 'hide'));
    keys.forEach(k => {
      const ex = k in obj ? obj[k] : shape[k], p = path + '.' + k;
      let input;
      if (typeof ex === 'boolean') {
        const c = el('input'); c.type = 'checkbox'; c.checked = !!obj[k];
        c.addEventListener('change', () => { if (c.checked) obj[k] = true; else delete obj[k]; mark(); });
        const l = el('label', 'chk full'); l.append(c, document.createTextNode(label(k))); f.append(l); return;
      }
      if (typeof ex === 'number') {
        input = el('input'); input.type = 'number'; input.min = 0; input.value = obj[k] == null ? '' : obj[k];
        input.addEventListener('input', () => { obj[k] = Number(input.value) || 0; mark(); });
        const w = field(label(k), input); f.append(w); return;
      }
      if (Array.isArray(ex)) {
        if (!Array.isArray(obj[k])) obj[k] = [];
        const w = el('div', 'full sub'); w.append(el('label', '', label(k)));
        w.append(typeof SHAPE[p] === 'object' ? itemList(obj[k], p) : strings(obj[k], p, IMG.test(k), name)); f.append(w); return;
      }
      if (ex && typeof ex === 'object') {
        if (!obj[k] || typeof obj[k] !== 'object') obj[k] = {};
        const w = el('div', 'full sub'); w.append(el('label', '', label(k)), fields(obj[k], p, name, redraw)); f.append(w); return;
      }
      input = textField(obj, k, name, IMG.test(k), redraw);
      const w = field(label(k), input); if (input.tagName !== 'INPUT') w.className = 'full'; f.append(w);
    });
    return f;
  }

  // a list of plain values, e.g. a show's photos
  function strings(arr, path, photos, name) {
    const box = el('div');
    const draw = () => {
      box.textContent = '';
      arr.forEach((v, i) => {
        const row = el('div', 'row strrow'), x = el('button', 'btn btn--del btn--sm', 'Remove'); x.type = 'button';
        x.addEventListener('click', () => { arr.splice(i, 1); mark(); draw(); });
        row.append(textField(arr, i, name, photos), x); box.append(row);
      });
      const add = el('button', 'btn btn--ghost btn--sm', photos ? '+ Add photo' : '+ Add'); add.type = 'button';
      add.addEventListener('click', () => { arr.push(''); mark(); draw(); }); box.append(add);
    };
    draw(); return box;
  }

  // a list of items (releases, artists, tiles, tracks...): each one folds open, can move up/down, hide or be removed
  function itemList(arr, path) {
    const box = el('div', 'list');
    const draw = (openAt) => {
      box.textContent = '';
      arr.forEach((it, i) => {
        const d = el('details', 'item' + (it.hide ? ' is-hidden' : '')); d.open = i === openAt;
        const s = el('summary'), th = el('img', 'thumb thumb--sm'), nm = el('span', '', nameOf(it)), tag = el('span', 'tag', 'HIDDEN');
        th.alt = ''; const setSum = () => { nm.textContent = nameOf(it); const u = thumbOf(it); th.hidden = !u; if (u) th.src = u; tag.hidden = !it.hide; };
        setSum(); s.append(th, nm, tag); d.append(s);
        d.addEventListener('input', setSum);
        const hid = el('input'); hid.type = 'checkbox'; hid.checked = !!it.hide;
        hid.addEventListener('change', () => { if (hid.checked) it.hide = true; else delete it.hide; d.classList.toggle('is-hidden', hid.checked); setSum(); mark(); });
        const hl = el('label', 'chk'); hl.append(hid, document.createTextNode('Hidden'));
        const up = el('button', 'btn btn--ghost btn--sm', '↑'); up.type = 'button'; up.title = 'Move up'; up.disabled = i === 0;
        const dn = el('button', 'btn btn--ghost btn--sm', '↓'); dn.type = 'button'; dn.title = 'Move down'; dn.disabled = i === arr.length - 1;
        const del = el('button', 'btn btn--del btn--sm', 'Remove'); del.type = 'button';
        up.addEventListener('click', () => { arr.splice(i - 1, 0, arr.splice(i, 1)[0]); mark(); draw(i - 1); });
        dn.addEventListener('click', () => { arr.splice(i + 1, 0, arr.splice(i, 1)[0]); mark(); draw(i + 1); });
        del.addEventListener('click', () => { if (confirm('Remove "' + nameOf(it) + '"?\n(Tick "Hidden" instead to keep it for later. Nothing is deleted until you press Save.)')) { arr.splice(i, 1); mark(); draw(); } });
        const acts = el('div', 'row'); acts.append(hl, up, dn, del); hl.style.marginRight = 'auto';
        const body = el('div', 'item__body'); body.append(acts, fields(it, path, () => nameOf(it), () => draw(i))); d.append(body);
        box.append(d);
      });
      const add = el('button', 'btn btn--ghost btn--sm', '+ Add'); add.type = 'button';
      add.addEventListener('click', () => { arr.push(fresh(path)); mark(); draw(arr.length - 1); box.lastChild.previousSibling.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
      box.append(add);
    };
    draw(); return box;
  }

  function renderContent(t) {
    const w = frame(t), data = {}; let seeded = false;
    t.keys.forEach(k => { const s = content[k]; if (!(s && s.length)) seeded = true; data[k] = clone(s && s.length ? s : window[k] || []); });
    w.append(el('p', 'note', 'Click an item to open it. Tick "Hidden" to take something off the site without deleting it. Nothing changes on the site until you press Save.'));
    if (contentErr) w.append(el('p', 'banner', contentErr));
    else if (seeded) w.append(el('p', 'banner', 'This section isn\'t in the sheet yet, so these are the items from the website files. Press Save once to move them into the sheet - after that, this page controls this section.'));
    t.keys.forEach(k => { if (t.keys.length > 1) w.append(el('h2', '', PART[k])); w.append(itemList(data[k], k)); });
    const bar = el('div', 'bar'); msgEl = el('span', 'msg', seeded ? 'Not saved yet' : 'All saved'); saveBtn = el('button', 'btn', 'Save'); saveBtn.type = 'button'; saveBtn.disabled = !seeded || !!contentErr;
    dirty = false;   // only real edits warn before leaving, not "still from the files"
    saveBtn.addEventListener('click', async () => {
      saveBtn.disabled = true; status('Saving...', '');
      for (const k of t.keys) {
        const r = await api({ action: 'saveContent', key: k, data: data[k] });
        if (r.error === 'auth') { dirty = false; return showLogin('Session expired - please log in again, then re-do your last edit.'); }
        if (!r.ok) { saveBtn.disabled = false; return status(r.error || 'Could not save.', 'bad'); }
        content = r.content;
      }
      try { localStorage.setItem('bp-content', JSON.stringify(content)); } catch (e) {}   // so this browser shows the change straight away
      dirty = false; status('Saved. The site is updated.', 'ok');
    });
    bar.append(msgEl, saveBtn); w.append(bar);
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
      const r = await upload(f, it.title);
      if (r) { it.img = r.url; imgIn.value = r.url; setPic(); mark(); }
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
    const w = frame(TABS[0]); dirty = false;
    w.append(el('p', 'note', 'Edit prices, photos and sizes, add new items, or remove old ones. Nothing changes on the shop until you press Save. Changes go live within a few seconds.'));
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
      if (r.ok) { items = r.items; dirty = false; merchSeeded = false; status('Saved. The shop is updated.', 'ok'); renderList(); }
      else if (r.error === 'auth') { dirty = false; showLogin('Session expired - please log in again, then re-do your last edit.'); }
      else { saveBtn.disabled = false; status(r.error || 'Could not save.', 'bad'); }
    });
    bar.append(msgEl, saveBtn); w.append(bar); renderList();
  }

  window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  token ? loadEditor() : showLogin();
})();
