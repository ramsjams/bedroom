# Send website orders to a Google Sheet

Takes about 5 minutes. No coding needed.

1. Go to **sheets.google.com** and create a new blank sheet. Name it e.g. "Bedroom orders".
2. In the sheet: **Extensions → Apps Script**. Delete what is there and paste the whole of `Code.gs` (in this folder). Click the save icon.
   - Optional: put your email in `NOTIFY_EMAIL` at the top to get an email for each order.
3. Click **Deploy → New deployment**. Click the gear next to "Select type" and choose **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and approve the permissions (Google will warn that the app is unverified: **Advanced → Go to ... (unsafe)** - it's your own script).
4. Copy the **Web app URL** (starts with `https://script.google.com/macros/s/...`).
5. Open `data/merch.js` in the website folder and paste it here:
   `window.ORDER_ENDPOINT = 'https://script.google.com/macros/s/....../exec';`
6. Re-upload the site to Netlify. Place a test order on the site: a new row appears in the "Orders" tab.

Notes
- If you edit `Code.gs` later: **Deploy → Manage deployments → pencil icon → Version: New version → Deploy**. The URL stays the same.
- Each row has a **Status** dropdown (New, Contacted, Paid, Shipped, Done, Cancelled) for you to fill in.
- Only you can open the sheet. Anyone can *send* an order to the web-app link, but nobody can read the sheet through it.
- Customers give their name, phone and address, so keep the sheet private and don't share it widely.
- Until a URL is pasted in step 5, the cart keeps working the old way (order text copied, Instagram opens).

---

## Admin page (edit merch, releases, artists, shows and the team pages)

Open `yoursite.netlify.app/admin.html`. It is not linked anywhere on the site and is hidden from Google.

7. **Set your login in Apps Script (not in the website files).** In the Apps Script editor click the gear icon (**Project Settings**), scroll to **Script properties → Add script property**, and add two:
   - `ADMIN_USER` = your username
   - `ADMIN_PASS` = your password
8. Re-deploy after pasting the new `Code.gs`: **Deploy → Manage deployments → pencil → Version: New version → Deploy**. Google will ask for extra permission (Drive, for photo uploads) - allow it.
9. Re-upload the site to Netlify, open `/admin.html`, log in. The first time, press **Save** once to move the current items into a new **Merch** tab of your sheet. From then on the admin page controls the shop.

### Releases, artists, shows, audio team, visual team

The admin page has a tab for each. Click an item to open it; you can edit text and links, upload photos, move items up/down, add, remove, or tick **Hidden** to take something off the site without deleting it.

- The first time you open a tab it shows what's in the website files (`data/releases.js` etc.). Press **Save** once to move that section into a new **Content** tab of your sheet. From then on the admin page controls it and the `data/*.js` file for that section is only a backup (used if the sheet can't be reached).
- Changes show on the site straight away for new visitors. Someone who visited before sees the change on their next visit.
- Needs the new `Code.gs` deployed (step 8). Until then those tabs show a message and can't save.

How it stays safe
- The password is only checked by Google's server (Apps Script) and lives in Script properties. It is not in any file on the website, so nobody can find it by viewing the page source.
- 8 wrong attempts pause login for 15 minutes. A login lasts 6 hours.
- Prices are re-checked from the sheet when an order arrives, so a customer cannot change a price in their browser.
- You can also edit the **Merch** tab in the sheet directly.
