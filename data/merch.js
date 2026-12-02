/* =====================================================================
   MERCH – edit this file. Items with sizes: [...] get a size picker (edit the list to match what you really have). Each item can have desc (a paragraph) and details (a list of short lines) for its own page (product.html). price is in TND. soldOut: true greys the item out.
   ORDER_LINK = where the "Place order" button on the cart page sends people
   (an Instagram DM, WhatsApp link, Google Form…). Leave '' to use the Bedroom Records Instagram.
   ===================================================================== */
const M = 'assets/merch/';
window.ORDER_LINK = '';
/* ORDER_ENDPOINT = the Google Sheet web-app link that collects orders (see order-sheet/SETUP.md). Leave '' until it is set up. */
window.ORDER_ENDPOINT = window.ORDER_ENDPOINT || 'https://script.google.com/macros/s/AKfycbx3AGH7ucjrcqwlHKkf4aDzuYqb4SVZ2cxcTZZcISsaC3zTVXtGmhEoaUNSJrni-wQ/exec';
window.MERCH = [
  { id: 'stickers',  title: 'BEDROOM STICKERS 10PC PACK',                 price: 15,  img: M + 'sticker-pack.webp', desc: 'Description coming soon.', details: ['Details coming soon'] },
  { id: 'hoodie', sizes: ['S','M','L','XL'],    title: 'I LOVE BEDROOM - BLACK HOODIE',              price: 70,  img: M + 'hoodie.webp', desc: 'Description coming soon.', details: ['Details coming soon'] },
  { id: 'calour', sizes: ['S','M','L','XL'],    title: 'RAMSJAMSSS LIMITED EDITION CALOUR T-SHIRT',  price: 60,  img: M + 'calour-tee.webp', soldOut: true, desc: 'Description coming soon.', details: ['Details coming soon'] },
  { id: 'stomp-cd',  title: 'STOMP DOUBLE VOLUME MIXTAPE CD',             price: 50,  img: M + 'stomp-cd.webp', desc: 'Description coming soon.', details: ['Details coming soon'] },
  { id: 'stomp-tee', sizes: ['S','M','L','XL'], title: 'RAMSJAMSSS X FICHIER CACHÉ STOMP T-SHIRT', price: 80,  img: M + 'stomp-tee.webp', desc: 'Description coming soon.', details: ['Details coming soon'] },
  { id: 'stations',  title: 'KVMPA STATIONS VINYL',                       price: 70,  img: M + 'stations-vinyl.webp', desc: 'Description coming soon.', details: ['Details coming soon'] },
  { id: 'jeans', sizes: ['28','30','32','34','36'],     title: 'KVMPA BEAUTIFULTRUSH X HAMZA SELLMY JEANS LIMITED EDITION', price: 150, img: M + 'jeans.webp', desc: 'Description coming soon.', details: ['Details coming soon'] },
  { id: 'reset-cd',  title: 'DOPEMAN FACTORY RESET CD',                   price: 50,  img: M + 'factory-reset-cd.webp', desc: 'Description coming soon.', details: ['Details coming soon'] },
];
