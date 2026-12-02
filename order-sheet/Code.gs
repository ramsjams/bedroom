/* Bedroom - order sheet.  Paste this into Extensions > Apps Script of the Google Sheet that should collect orders.
   Every order placed on the website becomes a new row. See SETUP.md. */

const SHEET_NAME   = 'Orders';
const NTFY_TOPIC = '';            // optional: phone push via the free ntfy app - put a long random topic name here, e.g. 'bedroom-orders-x7k2q9'
const NOTIFY_EMAIL = '';          // optional: put an email here to get a message for every new order
const HEADERS = ['Time', 'Order #', 'Name', 'Phone / WhatsApp', 'Instagram', 'Address / city', 'Notes', 'Items', 'Total (TND)', 'Status'];
const STATUSES = ['New', 'Contacted', 'Paid', 'Shipped', 'Done', 'Cancelled'];

// ---- merch catalog + admin page ----
// The admin username/password are NOT in this file. Set them in: Project Settings (gear icon) > Script properties
//   ADMIN_USER = your username      ADMIN_PASS = your password
const MERCH_SHEET = 'Merch';
const MERCH_HEADERS = ['id', 'title', 'price (TND)', 'photo', 'sizes (comma separated)', 'sold out (yes/blank)', 'description', 'details (one per line)'];
const SESSION_SECONDS = 6 * 60 * 60;   // stay logged in for 6 hours (Apps Script maximum)
const MAX_FAILS = 8;                   // wrong passwords before login is paused for 15 minutes

// stops a customer's text from being read as a formula, and keeps it a sane length
const clean = (v, max) => {
  let s = String(v == null ? '' : v).trim().slice(0, max || 300);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
};

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action) return reply(admin_(d));
    if (d.website) return reply({ ok: true });                       // hidden spam-trap field was filled in: ignore
    if (!d.name || !d.phone || !d.items || !d.items.length) return reply({ ok: false, error: 'missing fields' });

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sh.getLastRow() === 0) {
      sh.appendRow(HEADERS);
      sh.setFrozenRows(1);
      sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#f2b705');
      sh.getRange(2, HEADERS.length, 1000, 1).setDataValidation(
        SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).build());
      sh.setColumnWidth(8, 360); sh.setColumnWidth(6, 240); sh.setColumnWidth(7, 240);
    }

    // prices come from the Merch sheet, not from the browser, so nobody can edit a price on their side
    const cat = {}; readCatalog_().forEach(it => { cat[it.id] = it; });
    let total = 0;
    const lines = d.items.slice(0, 40).map(i => {
      const qty = Math.max(1, Math.min(99, Math.floor(Number(i.qty)) || 1));
      const ref = i.id && cat[String(i.id)];
      const line = ref ? ref.price * qty : (Number(i.price) || 0);
      total += line;
      return qty + ' x ' + clean(ref ? ref.title : i.title, 120) + (i.size ? ' (size ' + clean(i.size, 10) + ')' : '') + ' - ' + line + ' TND';
    });
    const items = lines.join('\n');
    d.total = Object.keys(cat).length ? total : (Number(d.total) || total);

    sh.appendRow([new Date(), clean(d.orderId, 30), clean(d.name, 100), clean(d.phone, 40), clean(d.instagram, 60),
                  clean(d.address, 400), clean(d.notes, 600), items, Number(d.total) || 0, 'New']);
    sh.getRange(sh.getLastRow(), 8).setWrap(true);

    if (NOTIFY_EMAIL) {
      MailApp.sendEmail(NOTIFY_EMAIL, 'New Bedroom order ' + clean(d.orderId, 30),
        'From: ' + clean(d.name, 100) + ' / ' + clean(d.phone, 40) + '\n\n' + items + '\n\nTotal: ' + (Number(d.total) || 0) + ' TND');
    }
    if (NTFY_TOPIC) {
      try {
        UrlFetchApp.fetch('https://ntfy.sh/' + NTFY_TOPIC, {
          method: 'post',
          headers: { Title: 'New Bedroom order ' + clean(d.orderId, 30), Priority: 'high' },
          payload: clean(d.name, 100) + ' - ' + (Number(d.total) || 0) + ' TND\n' + items
        });
      } catch (e2) {}
    }
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// opening the web-app link in a browser just shows that it works
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'catalog') return reply({ ok: true, items: readCatalog_() });
  return reply({ ok: true, info: 'Bedroom order sheet is running' });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}


/* ============================ merch catalog ============================ */
const txt_ = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 300);
const safeImg_ = (v) => { v = txt_(v, 400); return /^(assets\/[\w\-\/.]+|https:\/\/[^\s"'<>]+)$/.test(v) ? v : ''; };
const slug_ = (v) => txt_(v, 40).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

function merchSheet_(create) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(MERCH_SHEET);
  if (!sh && create) {
    sh = ss.insertSheet(MERCH_SHEET);
    sh.appendRow(MERCH_HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, MERCH_HEADERS.length).setFontWeight('bold').setBackground('#f2b705');
  }
  return sh;
}

function readCatalog_() {
  const sh = merchSheet_(false);
  if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, MERCH_HEADERS.length).getValues().filter(r => r[0]).map(r => {
    const it = { id: String(r[0]), title: String(r[1]), price: Number(r[2]) || 0, img: String(r[3]) };
    const sizes = String(r[4]).split(',').map(x => x.trim()).filter(Boolean);
    if (sizes.length) it.sizes = sizes;
    if (String(r[5]).trim()) it.soldOut = true;
    it.desc = String(r[6]) || 'Description coming soon.';
    const det = String(r[7]).split('\n').map(x => x.trim()).filter(Boolean);
    it.details = det.length ? det : ['Details coming soon'];
    return it;
  });
}

function writeCatalog_(list) {
  const sh = merchSheet_(true), seen = {};
  const rows = [];
  list.slice(0, 80).forEach(it => {
    const title = txt_(it.title, 160); if (!title) return;
    let id = slug_(it.id) || slug_(title) || 'item', base = id, n = 2;
    while (seen[id]) id = base + '-' + n++;
    seen[id] = 1;
    const sizes = (Array.isArray(it.sizes) ? it.sizes : String(it.sizes || '').split(',')).map(x => txt_(x, 10)).filter(Boolean).slice(0, 12).join(', ');
    const det = (Array.isArray(it.details) ? it.details : String(it.details || '').split('\n')).map(x => txt_(x, 160)).filter(Boolean).slice(0, 12).join('\n');
    rows.push([id, title, Math.max(0, Math.min(100000, Number(it.price) || 0)), safeImg_(it.img), sizes, it.soldOut ? 'yes' : '', txt_(it.desc, 1200), det]);
  });
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, MERCH_HEADERS.length).clearContent();
  if (rows.length) {
    const r = sh.getRange(2, 1, rows.length, MERCH_HEADERS.length);
    r.setNumberFormat('@');                                   // plain text: nothing typed here can turn into a formula
    sh.getRange(2, 3, rows.length, 1).setNumberFormat('0');
    r.setValues(rows);
  }
  return rows.length;
}

/* ============================ admin login ============================ */
function same_(a, b) {                                         // compares without stopping at the first wrong character
  a = String(a); b = String(b);
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

function admin_(d) {
  const cache = CacheService.getScriptCache();
  if (d.action === 'login') {
    const props = PropertiesService.getScriptProperties(), u = props.getProperty('ADMIN_USER'), p = props.getProperty('ADMIN_PASS');
    if (!u || !p) return { ok: false, error: 'Admin login is not set up yet (see SETUP.md, step 7).' };
    if (Number(cache.get('fails') || 0) >= MAX_FAILS) return { ok: false, error: 'Too many wrong attempts. Try again in 15 minutes.' };
    const okU = same_(d.user, u), okP = same_(d.pass, p);
    if (!(okU && okP)) {
      cache.put('fails', String(Number(cache.get('fails') || 0) + 1), 900);
      Utilities.sleep(900);
      return { ok: false, error: 'Wrong username or password.' };
    }
    cache.remove('fails');
    const token = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
    cache.put('tok_' + token, '1', SESSION_SECONDS);
    return { ok: true, token: token };
  }
  if (!d.token || !cache.get('tok_' + d.token)) return { ok: false, error: 'auth' };   // every action below needs a valid session
  if (d.action === 'logout') { cache.remove('tok_' + d.token); return { ok: true }; }
  if (d.action === 'catalog') return { ok: true, items: readCatalog_() };
  if (d.action === 'save') {
    if (!Array.isArray(d.items)) return { ok: false, error: 'bad data' };
    return { ok: true, saved: writeCatalog_(d.items), items: readCatalog_() };
  }
  if (d.action === 'upload') {
    const mime = String(d.mime);
    if (!/^image\/(jpeg|png|webp)$/.test(mime) || !d.data || d.data.length > 3500000) return { ok: false, error: 'Use a JPG, PNG or WebP photo under ~2 MB.' };
    const name = (slug_(d.name) || 'photo') + '-' + Date.now() + '.' + (mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg');
    const it = DriveApp.getFoldersByName('Bedroom merch photos');
    const folder = it.hasNext() ? it.next() : DriveApp.createFolder('Bedroom merch photos');
    const file = folder.createFile(Utilities.newBlob(Utilities.base64Decode(d.data), mime, name));
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    return { ok: true, url: 'https://lh3.googleusercontent.com/d/' + file.getId() + '=w1100' };
  }
  return { ok: false, error: 'unknown action' };
}
