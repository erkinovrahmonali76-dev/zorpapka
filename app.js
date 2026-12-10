'use strict';
/* AKOSH MARKET — mijozlar ilovasi (hash-router SPA). Barcha ma'lumotlar serverdan olinadi. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => Number(n || 0).toLocaleString('ru-RU').replace(/ /g, ' ') + ' so‘m';
const STATUS = { new: 'Yangi', confirmed: 'Tasdiqlandi', preparing: 'Tayyorlanmoqda', shipped: 'Jo‘natildi', on_the_way: 'Yo‘lda', delivered: 'Yetkazildi', cancelled: 'Bekor qilindi' };
const FLOW = ['new', 'confirmed', 'preparing', 'shipped', 'on_the_way', 'delivered'];
const FLOW_ICON = ['🆕', '✅', '📦', '🚚', '🛵', '🎉'];
const S = { me: null, counts: { cart: 0, favorites: 0 }, settings: {}, favs: new Set(), cats: [] };

async function api(method, url, body) {
  const opt = { method, headers: {}, credentials: 'same-origin' };
  if (body === undefined && method !== 'GET' && method !== 'DELETE') body = {};
  if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  let r; try { r = await fetch(url, opt); } catch { throw new Error('Tarmoq xatosi. Internetni tekshiring.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || 'Xatolik yuz berdi'); e.status = r.status; throw e; }
  return d;
}
function toast(msg, type = '') { const t = document.createElement('div'); t.className = 'toast ' + type; t.textContent = msg; $('#toasts').append(t); setTimeout(() => t.remove(), 3200); }
function modal(html, cls = '') {
  const root = $('#modal-root'); root.innerHTML = `<div class="modal-bg" data-act="close-modal"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`;
  const bg = $('.modal-bg'); bg.addEventListener('click', e => { if (e.target === bg) closeModal(); });
}
const closeModal = () => { $('#modal-root').innerHTML = ''; };
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); $('#mega')?.classList.remove('on'); } });
const stars = (r) => { const f = Math.round(r); return `<span class="star" aria-label="${r} / 5">${'★'.repeat(f)}${'☆'.repeat(5 - f)}</span>`; };
const rq = () => { const [p, q] = (location.hash.slice(1) || '/').split('?'); return { path: p, q: Object.fromEntries(new URLSearchParams(q || '')) }; };
const go = (h) => { location.hash = h; };
const nextUrl = () => encodeURIComponent(location.hash.slice(1) || '/');
function requireLogin() { if (S.me) return true; toast('Avval tizimga kiring', 'er'); go('#/login?next=' + nextUrl()); return false; }

async function loadMe() {
  const d = await api('GET', '/api/me'); S.me = d.user; S.counts = d.counts; S.settings = d.settings;
  S.favs = new Set(S.me ? (await api('GET', '/api/favorites/ids')).ids : []);
}
function setCounts(c) { if (c.cart !== undefined) S.counts.cart = c.cart; if (c.favorites !== undefined) S.counts.favorites = c.favorites; paintBadges(); }
function paintBadges() {
  $$('[data-badge=cart]').forEach(e => { e.textContent = S.counts.cart; e.hidden = !S.counts.cart; });
  $$('[data-badge=fav]').forEach(e => { e.textContent = S.counts.favorites; e.hidden = !S.counts.favorites; });
}

/* ---------- umumiy qobiq ---------- */
function renderShell() {
  const name = esc(S.settings.store_name || 'AKOSH MARKET');
  $('#hdr').innerHTML = `<div class="hdr-in">
    <a class="logo" href="#/" aria-label="${name} — bosh sahifa"><i>A</i><div>AKOSH<small>MARKET</small></div></a>
    <button class="cat-btn" data-act="mega" aria-haspopup="true" aria-expanded="false">☰ <span>Katalog</span></button>
    <form class="search" id="sform" role="search" autocomplete="off"><label class="sr" for="q">Qidiruv</label>
      <input id="q" type="search" placeholder="Mahsulot, brend yoki kategoriya qidiring…" maxlength="60"><button class="go" aria-label="Qidirish">🔍</button><div class="sugg" id="sugg"></div></form>
    <div class="hicons">
      <a class="hic" href="#/profile"><b>👤</b><span>${S.me ? esc(S.me.name.split(' ')[0]) : 'Kirish'}</span></a>
      <a class="hic" href="#/favorites"><b>♡</b><span>Sevimlilar</span><i class="badge" data-badge="fav" hidden></i></a>
      <a class="hic" href="#/cart"><b>🛒</b><span>Savat</span><i class="badge" data-badge="cart" hidden></i></a>
    </div></div>
    <div class="mega" id="mega"><div class="mega-in">${S.cats.map(c => `<a href="#/category/${esc(c.slug)}"><span>${esc(c.icon)}</span>${esc(c.name)}</a>`).join('')}</div></div>
    <div class="catstrip"><div>${S.cats.map(c => `<a href="#/category/${esc(c.slug)}">${esc(c.icon)} ${esc(c.name)}</a>`).join('')}</div></div>`;
  $('#ftr').innerHTML = `<div class="ft"><div><div class="logo" style="margin-bottom:10px"><i>A</i><div>AKOSH<small>MARKET</small></div></div>
    <p>Ishonchli onlayn bozor. Qulay narxlar, tez yetkazib berish.</p></div>
    <div><h4>Xaridorlarga</h4><a href="#/catalog">Katalog</a><a href="#/orders">Buyurtmalarim</a><a href="#/favorites">Sevimlilar</a></div>
    <div><h4>Hisob</h4><a href="#/profile">Profil</a><a href="#/recent">Ko‘rilganlar</a><a href="#/cart">Savat</a></div>
    <div><h4>Aloqa</h4><span>${esc(S.settings.phone || '')}</span><br><span>${esc(S.settings.email || '')}</span><br><span>${esc(S.settings.address || '')}</span></div></div>
    <div class="copy">© ${new Date().getFullYear()} ${name}. Barcha huquqlar himoyalangan.</div>`;
  paintBadges(); bindSearch();
}
function paintNav() {
  const h = rq().path; const on = (p) => (p === '/' ? h === '/' : h.startsWith(p)) ? 'on' : '';
  $('#bnav').innerHTML = `<a class="${on('/')}" href="#/"><b>🏠</b>Bosh sahifa</a><a class="${on('/catalog')}" href="#/catalog"><b>🔎</b>Katalog</a>
    <a class="${on('/favorites')}" href="#/favorites"><b>♡</b>Sevimlilar<i class="badge" data-badge="fav" hidden></i></a>
    <a class="${on('/cart')}" href="#/cart"><b>🛒</b>Savat<i class="badge" data-badge="cart" hidden></i></a>
    <a class="${on('/profile')}" href="#/profile"><b>👤</b>Profil</a>`; paintBadges();
}
function bindSearch() {
  const inp = $('#q'), box = $('#sugg'); let t;
  const q0 = rq(); if (q0.path === '/search') inp.value = q0.q.q || '';
  inp.addEventListener('input', () => {
    clearTimeout(t); const v = inp.value.trim(); if (!v) { box.classList.remove('on'); return; }
    t = setTimeout(async () => {
      try {
        const d = await api('GET', '/api/suggest?q=' + encodeURIComponent(v)); if (inp.value.trim() !== v) return;
        const html = (d.categories.length ? '<div class="h">Kategoriyalar</div>' + d.categories.map(c => `<a href="#/category/${esc(c.slug)}">${esc(c.icon)} ${esc(c.name)}</a>`).join('') : '') +
          (d.products.length ? '<div class="h">Mahsulotlar</div>' + d.products.map(p => `<a href="#/product/${p.id}"><span>${esc(p.title)}</span><b>${money(p.price)}</b></a>`).join('') : '');
        box.innerHTML = html || '<div class="h" style="padding:14px 16px">Hech narsa topilmadi</div>'; box.classList.add('on');
      } catch { }
    }, 200);
  });
  $('#sform').addEventListener('submit', e => { e.preventDefault(); const v = inp.value.trim(); if (v) { box.classList.remove('on'); go('#/search?q=' + encodeURIComponent(v)); } });
  document.addEventListener('click', e => { if (!e.target.closest('.search')) box.classList.remove('on'); });
  box.addEventListener('click', () => box.classList.remove('on'));
}

/* ---------- komponentlar ---------- */
function card(p) {
  const fav = S.favs.has(p.id);
  return `<article class="pc"><a href="#/product/${p.id}" aria-label="${esc(p.title)}"><div class="im"><img loading="lazy" src="${esc(p.image || '')}" alt="${esc(p.title)}"></div></a>
    ${p.discount ? `<span class="disc">-${p.discount}%</span>` : ''}${p.stock < 1 ? '<span class="out-tag">Tugagan</span>' : ''}
    <button class="fav ${fav ? 'on' : ''}" data-act="fav" data-id="${p.id}" aria-label="Sevimlilarga qo‘shish" aria-pressed="${fav}">${fav ? '♥' : '♡'}</button>
    <div class="bd"><a class="tt" href="#/product/${p.id}">${esc(p.title)}</a>
    <div class="rt">${p.reviews ? `${stars(p.rating)} <b>${p.rating}</b> (${p.reviews})` : 'Baholanmagan'}</div>
    <div class="pr"><b>${money(p.price)}</b>${p.old_price > p.price ? `<s>${money(p.old_price)}</s>` : ''}</div>
    <button class="add" data-act="quick-add" data-id="${p.id}" data-opt="${p.has_options}" ${p.stock < 1 ? 'disabled' : ''}>${p.stock < 1 ? 'Omborda yo‘q' : '🛒 Savatga'}</button></div></article>`;
}
const section = (title, items, link) => items.length ? `<div class="sec-h"><h2>${title}</h2>${link ? `<a href="${link}">Hammasi →</a>` : ''}</div><div class="row">${items.map(card).join('')}</div>` : '';
const loading = () => { $('#app').innerHTML = '<div class="grid">' + '<div class="skel"></div>'.repeat(8) + '</div>'; };
const emptyBox = (ic, title, text, btn = '<a class="btn" href="#/catalog">Xaridni boshlash</a>') => `<div class="empty card"><div class="ic">${ic}</div><h2>${title}</h2><p class="muted">${text}</p>${btn}</div>`;
const errBox = (e) => `<div class="empty card"><div class="ic">⚠️</div><h2>Xatolik</h2><p class="muted">${esc(e.message)}</p><button class="btn" data-act="reload">Qayta urinish</button></div>`;

/* ---------- sahifalar ---------- */
const pages = {};
let heroTimer, cdTimer;

pages['/'] = async () => {
  const d = await api('GET', '/api/home'); const rec = S.me ? (await api('GET', '/api/recent')).items : [];
  $('#app').innerHTML = `<div class="hero" id="hero"><div class="slides">${d.banners.map(b => `<div class="slide" style="background:linear-gradient(110deg,${esc(b.color1)},${esc(b.color2)})">
      <div><h2>${esc(b.title)}</h2><p>${esc(b.subtitle)}</p><a class="btn" href="${esc(b.link)}">Ko‘rish</a></div><div class="em" aria-hidden="true">${esc(b.emoji)}</div></div>`).join('')}</div>
    ${d.banners.length > 1 ? `<button class="arw l" data-act="hero-prev" aria-label="Oldingi">‹</button><button class="arw r" data-act="hero-next" aria-label="Keyingi">›</button>
    <div class="dots">${d.banners.map((_, i) => `<button data-act="hero-go" data-i="${i}" aria-label="${i + 1}-slayd"></button>`).join('')}</div>` : ''}</div>
    <div class="cats">${d.categories.map(c => `<a class="cat" href="#/category/${esc(c.slug)}"><span>${esc(c.icon)}</span>${esc(c.name)}</a>`).join('')}</div>
    ${d.flash.length ? `<div class="flash"><div class="sec-h"><h2>⚡ Chegirmalar</h2><div class="cd" aria-label="Bugun tugaguniga qolgan vaqt">Bugun tugaydi: <b id="h">00</b>:<b id="m">00</b>:<b id="s">00</b></div><a href="#/catalog?sort=discount&discount=10">Hammasi →</a></div>
      <div class="row">${d.flash.map(card).join('')}</div></div>` : ''}
    ${section('🔥 Eng ko‘p sotilganlar', d.best, '#/catalog?sort=popular')}
    ${section('🆕 Yangi mahsulotlar', d.newest, '#/catalog?sort=newest')}
    ${section('⭐ Tavsiya etamiz', d.recommended, '#/catalog?sort=rating')}
    ${section('🕘 Yaqinda ko‘rganlaringiz', rec, '#/recent')}`;
  startHero(); startCountdown();
};
function startHero() {
  clearInterval(heroTimer); const h = $('#hero'); if (!h) return; const n = $$('.slide', h).length; let i = 0;
  const show = (k) => { i = (k + n) % n; $('.slides', h).style.transform = `translateX(-${i * 100}%)`; $$('.dots button', h).forEach((b, j) => b.classList.toggle('on', j === i)); };
  h._show = show; h._i = () => i; show(0); if (n > 1) heroTimer = setInterval(() => show(i + 1), 5000);
}
function startCountdown() {
  clearInterval(cdTimer); const tick = () => { const el = $('#h'); if (!el) return clearInterval(cdTimer); const end = new Date(); end.setHours(24, 0, 0, 0);
    const d = Math.max(0, end - new Date()); const p = (x) => String(Math.floor(x)).padStart(2, '0'); el.textContent = p(d / 36e5); $('#m').textContent = p(d / 6e4 % 60); $('#s').textContent = p(d / 1e3 % 60); };
  tick(); cdTimer = setInterval(tick, 1000);
}

async function catalogPage(base) {
  const { q } = rq(); const params = new URLSearchParams({ ...(base.category ? { category: base.category } : {}), ...(q.q ? { q: q.q } : {}) });
  ['brand', 'min', 'max', 'rating', 'discount', 'instock', 'sort', 'page'].forEach(k => { if (q[k]) params.set(k, q[k]); });
  const [res, brands] = await Promise.all([api('GET', '/api/products?' + params), api('GET', '/api/brands')]);
  const cat = S.cats.find(c => c.slug === base.category); const sel = new Set((q.brand || '').split(',').filter(Boolean));
  const title = base.title || (cat ? `${cat.icon} ${cat.name}` : 'Katalog');
  const setQ = (k, v) => { const nq = { ...q }; if (v === '' || v == null) delete nq[k]; else nq[k] = v; if (k !== 'page') delete nq.page; return '#' + rq().path + '?' + new URLSearchParams(nq); };
  $('#app').innerHTML = `<div class="crumbs"><a href="#/">Bosh sahifa</a> › ${esc(title)}</div>
  <div class="cat-layout"><aside class="filters" id="filters" aria-label="Filtrlar"><div style="display:flex;justify-content:space-between"><b>Filtrlar</b><button class="btn sm sec fbtn" data-act="close-filters">Yopish</button></div>
    <h4>Brend</h4>${brands.items.map(b => `<label><input type="checkbox" data-f="brand" value="${esc(b)}" ${sel.has(b) ? 'checked' : ''}> ${esc(b)}</label>`).join('')}
    <h4>Narx (so‘m)</h4><div class="fin"><input class="inp" id="fmin" type="number" min="0" placeholder="dan" value="${esc(q.min || '')}" aria-label="Minimal narx"><input class="inp" id="fmax" type="number" min="0" placeholder="gacha" value="${esc(q.max || '')}" aria-label="Maksimal narx"></div>
    <h4>Reyting</h4>${[['', 'Barchasi'], ['4', '4★ va yuqori'], ['3', '3★ va yuqori']].map(([v, l]) => `<label><input type="radio" name="fr" data-f="rating" value="${v}" ${(q.rating || '') === v ? 'checked' : ''}> ${l}</label>`).join('')}
    <h4>Chegirma</h4>${[['', 'Barchasi'], ['10', '10% dan ko‘p'], ['25', '25% dan ko‘p']].map(([v, l]) => `<label><input type="radio" name="fd" data-f="discount" value="${v}" ${(q.discount || '') === v ? 'checked' : ''}> ${l}</label>`).join('')}
    <h4>Mavjudlik</h4><label><input type="checkbox" data-f="instock" ${q.instock === '1' ? 'checked' : ''}> Faqat mavjudlari</label>
    <div style="display:grid;gap:8px;margin-top:16px"><button class="btn block" data-act="apply-filters">Qo‘llash</button><a class="btn sec block" href="#${rq().path}${q.q ? '?q=' + encodeURIComponent(q.q) : ''}">Tozalash</a></div></aside>
  <section><div class="toolbar"><div><h1 style="margin:0;font-size:24px">${esc(title)}</h1><span class="muted">${res.total} ta mahsulot</span></div>
    <div style="display:flex;gap:8px"><button class="btn sec sm fbtn" data-act="open-filters">⚙ Filtr</button><label class="sr" for="sort">Saralash</label>
    <select id="sort" data-act="sort">${[['popular', 'Ommabop'], ['price_asc', 'Arzonroq'], ['price_desc', 'Qimmatroq'], ['newest', 'Yangi'], ['rating', 'Reyting'], ['discount', 'Chegirma']].map(([v, l]) => `<option value="${v}" ${(q.sort || 'popular') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>
    ${res.items.length ? `<div class="grid">${res.items.map(card).join('')}</div>` : emptyBox('🔍', 'Hech narsa topilmadi', 'Filtrlarni o‘zgartirib yoki boshqa so‘z bilan qidirib ko‘ring.', '<a class="btn" href="#/catalog">Barcha mahsulotlar</a>')}
    ${res.pages > 1 ? `<div class="pager">${Array.from({ length: res.pages }, (_, i) => `<a href="${setQ('page', i + 1)}"><button class="${res.page === i + 1 ? 'on' : ''}">${i + 1}</button></a>`).join('')}</div>` : ''}</section></div>`;
  $('#sort').addEventListener('change', e => go(setQ('sort', e.target.value)));
  $('#app')._apply = () => {
    const nq = { ...q }; delete nq.page;
    const b = $$('[data-f=brand]:checked').map(x => x.value).join(','); b ? nq.brand = b : delete nq.brand;
    const mn = $('#fmin').value, mx = $('#fmax').value; mn ? nq.min = mn : delete nq.min; mx ? nq.max = mx : delete nq.max;
    const r = $('[data-f=rating]:checked')?.value; r ? nq.rating = r : delete nq.rating; const dc = $('[data-f=discount]:checked')?.value; dc ? nq.discount = dc : delete nq.discount;
    $('[data-f=instock]').checked ? nq.instock = '1' : delete nq.instock; go('#' + rq().path + '?' + new URLSearchParams(nq));
  };
}
pages['/catalog'] = () => catalogPage({});
pages['/search'] = () => catalogPage({ title: 'Qidiruv: ' + (rq().q.q || '') });
pages['/category/:slug'] = (p) => catalogPage({ category: p.slug });

pages['/product/:id'] = async (p) => {
  const d = await api('GET', '/api/products/' + p.id); document.title = d.title + ' — AKOSH MARKET';
  const rec = S.me ? (await api('GET', '/api/recent')).items.filter(x => x.id !== d.id) : [];
  const st = { color: d.colors[0] || '', size: d.sizes.length === 1 ? d.sizes[0] : '', qty: 1, img: 0 };
  const lowStock = d.stock > 0 && d.stock <= 5;
  $('#app').innerHTML = `<div class="crumbs"><a href="#/">Bosh sahifa</a> › <a href="#/category/${esc(d.category_slug)}">${esc(d.category_name || 'Katalog')}</a> › ${esc(d.title)}</div>
  <div class="pd"><div class="gal"><div class="thumbs">${d.images.map((u, i) => `<button class="${i ? '' : 'on'}" data-act="thumb" data-i="${i}" aria-label="${i + 1}-rasm"><img src="${esc(u)}" alt=""></button>`).join('')}</div>
    <div class="main-im" id="mainim" data-act="lightbox"><img id="mainimg" src="${esc(d.images[0] || '')}" alt="${esc(d.title)}">${d.discount ? `<span class="disc" style="font-size:15px">-${d.discount}%</span>` : ''}<span class="zoom-hint">🔍 Kattalashtirish</span></div></div>
  <div><h1>${esc(d.title)}</h1><div class="meta"><span>${stars(d.rating)} <b>${d.rating || '—'}</b></span><a href="#" data-act="to-reviews">${d.reviews} ta sharh</a><span>${d.sold} ta sotilgan</span>${d.brand ? `<span>Brend: <b>${esc(d.brand)}</b></span>` : ''}</div>
    <div class="price-box"><span class="now">${money(d.price)}</span>${d.old_price > d.price ? `<s>${money(d.old_price)}</s><span class="pc-off">-${d.discount}%</span>` : ''}</div>
    ${d.colors.length ? `<div class="opt"><h4>Rang: <span id="colname">${esc(st.color)}</span></h4><div class="chips">${d.colors.map((c, i) => `<button class="chip ${i ? '' : 'on'}" data-act="pick" data-k="color" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>` : ''}
    ${d.sizes.length ? `<div class="opt"><h4>O‘lcham</h4><div class="chips">${d.sizes.map(c => `<button class="chip ${st.size === c ? 'on' : ''}" data-act="pick" data-k="size" data-v="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>` : ''}
    <p>${d.stock < 1 ? '<span class="stock-no">Omborda yo‘q</span>' : lowStock ? `<span class="stock-low">Oz qoldi: ${d.stock} dona</span>` : '<span class="stock-ok">✔ Mavjud</span>'}</p>
    <div class="buy"><div class="qty" role="group" aria-label="Miqdor"><button data-act="pqty" data-d="-1" aria-label="Kamaytirish">−</button><span id="pq">1</span><button data-act="pqty" data-d="1" aria-label="Ko‘paytirish">+</button></div>
      <button class="btn" data-act="add-main" ${d.stock < 1 ? 'disabled' : ''}>🛒 Savatga qo‘shish</button><button class="btn sec" data-act="fav" data-id="${d.id}" id="favmain">${d.favorite ? '♥ Sevimlilarda' : '♡ Sevimli'}</button><button class="btn out" data-act="share" aria-label="Havolani ulashish">🔗</button></div>
    <div class="info-list"><div><span>🚚</span><div><b>Yetkazib berish</b><br>${S.settings.free_delivery_from ? `${money(S.settings.free_delivery_from)} dan yuqori buyurtmalarga bepul. Aks holda ${money(S.settings.delivery_fee)}.` : ''}</div></div>
    <div><span>🏬</span><div><b>Olib ketish</b><br>Buyurtmani o‘zingiz olib ketishingiz mumkin (bepul).</div></div><div><span>💵</span><div><b>To‘lov</b><br>Hozircha naqd pul bilan to‘lov.</div></div></div></div></div>
  <div class="tabs" role="tablist"><button class="on" data-act="tab" data-t="desc">Tavsif</button><button data-act="tab" data-t="spec">Xususiyatlar</button><button data-act="tab" data-t="rev" id="revtab">Sharhlar (${d.reviews})</button></div>
  <div id="tabbody" class="card"></div>
  ${section('O‘xshash mahsulotlar', d.similar)}${section('Yaqinda ko‘rganlaringiz', rec, '#/recent')}`;
  const app = $('#app'); app._pd = { d, st };
  const body = $('#tabbody');
  app._tab = async (t) => {
    $$('.tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    if (t === 'desc') body.innerHTML = `<p style="white-space:pre-wrap;margin:0">${esc(d.description || 'Tavsif kiritilmagan.')}</p>`;
    else if (t === 'spec') body.innerHTML = Object.keys(d.specs).length ? `<table class="spec">${Object.entries(d.specs).map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table>` : '<p class="muted">Xususiyatlar kiritilmagan.</p>';
    else await renderReviews(d, 'newest');
  };
  const startTab = S.openTab || 'desc'; S.openTab = null; app._tab(startTab);
  const mi = $('#mainim');
  mi.addEventListener('mousemove', e => { if (matchMedia('(hover:hover)').matches) { const r = mi.getBoundingClientRect(); mi.classList.add('zm'); $('#mainimg').style.transformOrigin = `${(e.clientX - r.left) / r.width * 100}% ${(e.clientY - r.top) / r.height * 100}%`; } });
  mi.addEventListener('mouseleave', () => mi.classList.remove('zm'));
};
async function renderReviews(d, sort) {
  const body = $('#tabbody'); body.innerHTML = '<div class="skel" style="min-height:120px"></div>';
  const { items } = await api('GET', `/api/products/${d.id}/reviews?sort=${sort}`); const tot = Object.values(d.distribution).reduce((a, b) => a + b, 0);
  body.innerHTML = `<div class="rv-top"><div class="big-rt"><b>${d.rating || '—'}</b>${stars(d.rating)}<div class="muted">${tot} ta sharh</div></div>
    <div class="dist">${[5, 4, 3, 2, 1].map(n => `<div><span>${n} ★</span><span class="bar"><i style="width:${tot ? d.distribution[n] / tot * 100 : 0}%"></i></span><span>${d.distribution[n]}</span></div>`).join('')}</div></div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin:22px 0 4px;flex-wrap:wrap;gap:10px"><h3 style="margin:0">Xaridorlar sharhlari</h3>
    <div style="display:flex;gap:8px"><select id="rsort" aria-label="Sharhlarni saralash" style="width:auto"><option value="newest">Eng yangi</option><option value="high">Yuqori baho</option><option value="low">Past baho</option><option value="helpful">Foydali</option></select>
    <button class="btn sm" data-act="write-review" ${d.can_review ? '' : 'disabled'}>${d.can_review ? '✍ Sharh yozish' : 'Sharh yozilgan'}</button></div></div>
    ${items.length ? items.map(r => `<div class="rv"><div class="who"><span class="avt">${esc(r.name[0])}</span><b>${esc(r.name)}</b>${stars(r.rating)}${r.verified ? '<span class="ver">✔ Tasdiqlangan xarid</span>' : ''}<span class="muted">${esc(r.created_at.slice(0, 10))}</span></div>
      <p style="margin:4px 0;white-space:pre-wrap">${esc(r.text)}</p>${r.images.length ? `<div class="rv-imgs">${r.images.map(u => `<img src="${esc(u)}" alt="Sharh rasmi" data-act="lb" data-src="${esc(u)}">`).join('')}</div>` : ''}
      <button class="helpful ${r.voted ? 'on' : ''}" data-act="helpful" data-id="${r.id}">👍 Foydali (${r.helpful})</button></div>`).join('') : '<p class="muted" style="margin-top:16px">Hozircha sharhlar yo‘q. Birinchi bo‘ling!</p>'}`;
  $('#rsort').value = sort; $('#rsort').addEventListener('change', e => renderReviews(d, e.target.value));
}

pages['/cart'] = async () => {
  if (!S.me) { $('#app').innerHTML = emptyBox('🛒', 'Savatni ko‘rish uchun kiring', 'Tizimga kirgach savatingiz barcha qurilmalarda saqlanadi.', `<a class="btn" href="#/login?next=${encodeURIComponent('/cart')}">Kirish</a>`); return; }
  paintCart(await api('GET', '/api/cart'));
};
function paintCart(c) {
  setCounts({ cart: c.count }); if (rq().path !== '/cart') return;
  const act = c.items.filter(i => !i.saved), sv = c.items.filter(i => i.saved);
  if (!act.length && !sv.length) { $('#app').innerHTML = emptyBox('🛒', 'Savat bo‘sh', 'Hali hech narsa qo‘shmadingiz. Katalogdan o‘zingizga yoqqanini tanlang!', '<a class="btn" href="#/catalog">Xaridni davom ettirish</a>'); return; }
  const allSel = act.length && act.every(i => i.selected);
  const row = (i) => `<div class="ci">${i.saved ? '<span></span>' : `<input type="checkbox" data-act="csel" data-id="${i.id}" ${i.selected ? 'checked' : ''} aria-label="Tanlash">`}
    <a href="#/product/${i.product_id}"><img src="${esc(i.image || '')}" alt=""></a>
    <div><a class="tt" href="#/product/${i.product_id}">${esc(i.title)}</a><div class="muted" style="font-size:13px">${[i.color, i.size].filter(Boolean).map(esc).join(' · ')}</div>
      ${i.stock < 1 ? '<div class="stock-no">Omborda yo‘q</div>' : i.qty > i.stock ? `<div class="stock-low">Faqat ${i.stock} dona bor</div>` : ''}
      <div class="acts"><button data-act="csave" data-id="${i.id}" data-v="${i.saved ? 0 : 1}">${i.saved ? '↩ Savatga qaytarish' : '🔖 Keyinga qoldirish'}</button><button data-act="cdel" data-id="${i.id}">🗑 O‘chirish</button></div></div>
    <div class="rt"><div class="qty"><button data-act="cqty" data-id="${i.id}" data-q="${i.qty - 1}" ${i.qty <= 1 ? 'disabled' : ''} aria-label="Kamaytirish">−</button><span>${i.qty}</span><button data-act="cqty" data-id="${i.id}" data-q="${i.qty + 1}" ${i.qty >= i.stock ? 'disabled' : ''} aria-label="Ko‘paytirish">+</button></div>
      <div><b>${money(i.price * i.qty)}</b>${i.old_price > i.price ? `<s class="muted">${money(i.old_price * i.qty)}</s>` : ''}</div></div></div>`;
  const nsel = act.filter(i => i.selected).length;
  $('#app').innerHTML = `<h1 style="margin-top:0">Savat <span class="muted" style="font-size:16px">(${c.count} ta mahsulot)</span></h1><div class="two"><div>
    ${act.length ? `<div class="card"><label style="display:flex;gap:10px;align-items:center;font-weight:700;padding-bottom:8px;border-bottom:1px solid var(--line)"><input type="checkbox" data-act="call" ${allSel ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--p)"> Hammasini tanlash</label>${act.map(row).join('')}</div>` : emptyBox('🛒', 'Savatda mahsulot yo‘q', 'Saqlab qo‘yilganlarni savatga qaytaring.')}
    ${sv.length ? `<h3>Keyinga qoldirilganlar</h3><div class="card">${sv.map(row).join('')}</div>` : ''}</div>
    <aside class="card sum"><h3 style="margin-top:0">Buyurtma</h3><div class="ln"><span>Tanlangan (${nsel})</span><b>${money(c.subtotal + c.savings)}</b></div>
    ${c.savings ? `<div class="ln"><span>Chegirma</span><b class="green">−${money(c.savings)}</b></div>` : ''}
    <div class="ln"><span>Yetkazib berish</span><b>${nsel ? (c.delivery_fee ? money(c.delivery_fee) : '<span class="green">Bepul</span>') : '—'}</b></div>
    ${nsel && c.delivery_fee ? `<div class="muted" style="font-size:13px">Yana ${money(c.free_delivery_from - c.subtotal)} lik xarid qilsangiz yetkazish bepul</div>` : ''}
    <div class="ln tot"><span>Jami</span><span>${money(c.total)}</span></div>
    <a class="btn block" style="margin-top:14px;${nsel ? '' : 'pointer-events:none;opacity:.5'}" href="#/checkout">Rasmiylashtirish</a><a class="btn sec block" style="margin-top:8px" href="#/catalog">Xaridni davom ettirish</a></aside></div>`;
}

pages['/checkout'] = async () => {
  if (!requireLogin()) return;
  const [c, ad] = await Promise.all([api('GET', '/api/cart'), api('GET', '/api/addresses')]);
  const items = c.items.filter(i => i.selected && !i.saved);
  if (!items.length) { $('#app').innerHTML = emptyBox('🛒', 'Tanlangan mahsulot yo‘q', 'Avval savatdan mahsulotlarni tanlang.', '<a class="btn" href="#/cart">Savatga qaytish</a>'); return; }
  const s = S.settings; const A0 = ad.items[0] || {};
  $('#app').innerHTML = `<h1 style="margin-top:0">Buyurtmani rasmiylashtirish</h1><div class="two"><form id="cof" class="card" novalidate><div id="cerr"></div>
    <h3 class="st"><i>1</i>Siz haqingizda</h3><div class="fgrid"><div class="fg"><label for="cn">Ism-familiya</label><input class="inp" id="cn" required value="${esc(S.me.name)}" autocomplete="name"></div>
      <div class="fg"><label for="cp">Telefon</label><input class="inp" id="cp" required inputmode="tel" value="${esc(S.me.phone)}" autocomplete="tel"></div></div>
    <h3 class="st"><i>2</i>Yetkazib berish usuli</h3>
    <label class="opt-card on"><input type="radio" name="dm" value="courier" checked><div><div class="t">🚚 Kuryer orqali</div><small>${s.free_delivery_from ? `${money(s.free_delivery_from)} dan yuqori — bepul, aks holda ${money(s.delivery_fee)}` : ''}</small></div></label>
    ${s.pickup_enabled ? '<label class="opt-card"><input type="radio" name="dm" value="pickup"><div><div class="t">🏬 O‘zim olib ketaman</div><small>Bepul</small></div></label>' : ''}
    <div id="addrbox"><h3 class="st"><i>3</i>Manzil</h3>${ad.items.length ? `<div class="fg"><label for="sa">Saqlangan manzil</label><select id="sa"><option value="">— Yangisini kiritish —</option>${ad.items.map(a => `<option value="${a.id}" data-c="${esc(a.city)}" data-d="${esc(a.district)}" data-a="${esc(a.address)}">${esc(a.title)}: ${esc(a.city)}, ${esc(a.address)}</option>`).join('')}</select></div>` : ''}
      <div class="fgrid"><div class="fg"><label for="cc">Shahar / viloyat</label><input class="inp" id="cc" value="${esc(A0.city || '')}"></div><div class="fg"><label for="cd">Tuman</label><input class="inp" id="cd" value="${esc(A0.district || '')}"></div></div>
      <div class="fg"><label for="ca">Ko‘cha, uy, xonadon</label><input class="inp" id="ca" value="${esc(A0.address || '')}"></div></div>
    <div class="fg"><label for="cnote">Kuryer uchun izoh (ixtiyoriy)</label><input class="inp" id="cnote" maxlength="300"></div>
    <h3 class="st"><i>4</i>To‘lov usuli</h3>
    <label class="opt-card ${s.cod_enabled ? 'on' : 'dis'}"><input type="radio" name="pm" value="cod" checked ${s.cod_enabled ? '' : 'disabled'}><div><div class="t">💵 Yetkazilganda naqd</div><small>Buyurtmani olganingizda to‘laysiz</small></div></label>
    <label class="opt-card dis"><input type="radio" name="pm" value="click" disabled><div><div class="t">Click</div><small>To‘lov tizimi hali ulanmagan</small></div><span class="soon">Tez orada</span></label>
    <label class="opt-card dis"><input type="radio" name="pm" value="payme" disabled><div><div class="t">Payme</div><small>To‘lov tizimi hali ulanmagan</small></div><span class="soon">Tez orada</span></label>
    <button class="btn block" style="margin-top:10px;padding:15px" id="cbtn">Buyurtmani tasdiqlash</button></form>
    <aside class="card sum"><h3 style="margin-top:0">Buyurtmangiz</h3>${items.map(i => `<div class="ln" style="gap:10px"><span>${esc(i.title)} <span class="muted">×${i.qty}</span></span><b style="white-space:nowrap">${money(i.price * i.qty)}</b></div>`).join('')}
    <div class="ln"><span>Mahsulotlar</span><b>${money(c.subtotal)}</b></div><div class="ln"><span>Yetkazib berish</span><b id="dfee">${c.delivery_fee ? money(c.delivery_fee) : 'Bepul'}</b></div><div class="ln tot"><span>Jami</span><span id="gtot">${money(c.total)}</span></div>
    <p class="muted" style="font-size:12px">Yakuniy narx server tomonidan hisoblanadi.</p></aside></div>`;
  const upd = () => { const pick = $('[name=dm]:checked').value === 'pickup'; $('#addrbox').style.display = pick ? 'none' : ''; $$('[name=dm]').forEach(r => r.closest('.opt-card').classList.toggle('on', r.checked));
    const fee = pick ? 0 : c.delivery_fee; $('#dfee').textContent = fee ? money(fee) : 'Bepul'; $('#gtot').textContent = money(c.subtotal + fee); };
  $$('[name=dm]').forEach(r => r.addEventListener('change', upd));
  $('#sa')?.addEventListener('change', e => { const o = e.target.selectedOptions[0]; if (o.value) { $('#cc').value = o.dataset.c; $('#cd').value = o.dataset.d; $('#ca').value = o.dataset.a; } });
  $('#cof').addEventListener('submit', async e => {
    e.preventDefault(); const btn = $('#cbtn'); btn.disabled = true; btn.textContent = 'Yuborilmoqda…'; $('#cerr').innerHTML = '';
    try {
      const r = await api('POST', '/api/checkout', { name: $('#cn').value, phone: $('#cp').value, delivery_method: $('[name=dm]:checked').value, city: $('#cc').value, district: $('#cd').value, address: $('#ca').value, note: $('#cnote').value, payment_method: 'cod' });
      setCounts({ cart: (await api('GET', '/api/cart')).count }); go('#/order/' + r.id + '?new=1');
    } catch (er) { $('#cerr').innerHTML = `<div class="err" role="alert">${esc(er.message)}</div>`; btn.disabled = false; btn.textContent = 'Buyurtmani tasdiqlash'; scrollTo({ top: 0, behavior: 'smooth' }); }
  });
};

pages['/order/:id'] = async (p) => {
  if (!requireLogin()) return;
  const o = await api('GET', '/api/orders/' + p.id); const isNew = rq().q.new === '1';
  const idx = FLOW.indexOf(o.status); const cancelled = o.status === 'cancelled';
  const ev = (s) => o.events.find(e => e.status === s);
  $('#app').innerHTML = `${isNew ? `<div class="card" style="text-align:center;background:linear-gradient(120deg,#7b2ff7,#a855f7);color:#fff;margin-bottom:16px"><div style="font-size:56px">🎉</div><h1 style="margin:4px 0">Buyurtmangiz qabul qilindi!</h1><p>Buyurtma raqami: <b style="font-size:20px">${esc(o.number)}</b>. Tez orada operator siz bilan bog‘lanadi.</p></div>` : ''}
  <div class="crumbs"><a href="#/orders">Buyurtmalarim</a> › ${esc(o.number)}</div>
  <div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px"><h2 style="margin:0">Buyurtma ${esc(o.number)}</h2><span class="pill ${o.status}">${STATUS[o.status]}</span></div>
    <div class="muted">${esc(o.created_at)}</div>
    ${cancelled ? '<div class="cancelled-box">❌ Buyurtma bekor qilingan</div>' : `<div class="track"><div class="fill" style="width:${idx / (FLOW.length - 1) * 90}%"></div>${FLOW.map((s, i) => `<div class="stp ${i <= idx ? 'done' : ''} ${i === idx ? 'cur' : ''}"><i>${FLOW_ICON[i]}</i>${STATUS[s]}${ev(s) ? `<div style="font-size:10px">${esc(ev(s).created_at.slice(5, 16))}</div>` : ''}</div>`).join('')}</div>`}</div>
  <div class="two" style="margin-top:16px"><div class="card"><h3 style="margin-top:0">Mahsulotlar</h3>${o.items.map(i => `<div class="ci" style="grid-template-columns:70px 1fr auto"><img src="${esc(i.image || '')}" alt="" style="width:70px;height:70px"><div><div class="tt">${esc(i.title)}</div><div class="muted" style="font-size:13px">${[i.color, i.size].filter(Boolean).map(esc).join(' · ')} ×${i.qty}</div></div><b>${money(i.price * i.qty)}</b></div>`).join('')}</div>
    <aside class="card"><h3 style="margin-top:0">Ma’lumotlar</h3><p style="margin:0 0 10px"><b>${esc(o.name)}</b><br>${esc(o.phone)}</p>
    <p style="margin:0 0 10px">${o.delivery_method === 'pickup' ? '🏬 O‘zi olib ketadi' : `🚚 ${esc([o.city, o.district, o.address].filter(Boolean).join(', '))}`}</p><p style="margin:0 0 10px">💵 Naqd pul · ${o.payment_status === 'paid' ? '<span class="green">To‘langan</span>' : 'To‘lanmagan'}</p>
    <div class="ln" style="display:flex;justify-content:space-between"><span>Mahsulotlar</span><b>${money(o.subtotal)}</b></div><div style="display:flex;justify-content:space-between"><span>Yetkazib berish</span><b>${o.delivery_fee ? money(o.delivery_fee) : 'Bepul'}</b></div>
    <div style="display:flex;justify-content:space-between;font-size:20px;font-weight:800;margin-top:8px"><span>Jami</span><span>${money(o.total)}</span></div>
    ${['new', 'confirmed'].includes(o.status) ? `<button class="btn red block" style="margin-top:14px" data-act="cancel-order" data-id="${o.id}">Buyurtmani bekor qilish</button>` : ''}
    ${o.status === 'delivered' ? '<p class="muted" style="font-size:13px">Mahsulot sahifasida sharh qoldirishingiz mumkin.</p>' : ''}</aside></div>`;
};
pages['/orders'] = async () => {
  if (!requireLogin()) return; const { items } = await api('GET', '/api/orders');
  $('#app').innerHTML = `<h1 style="margin-top:0">Buyurtmalarim</h1>` + (items.length ? items.map(o => `<a class="card ord" href="#/order/${o.id}"><div><b>${esc(o.number)}</b><div class="muted">${esc(o.created_at)}</div><span class="pill ${o.status}">${STATUS[o.status]}</span></div>
    <div class="th">${o.items.slice(0, 4).map(i => `<img src="${esc(i.image || '')}" alt="">`).join('')}</div><b style="font-size:18px">${money(o.total)}</b></a>`).join('') : emptyBox('📦', 'Buyurtmalar yo‘q', 'Siz hali buyurtma bermagansiz.'));
};

pages['/favorites'] = async () => {
  if (!S.me) { $('#app').innerHTML = emptyBox('♡', 'Sevimlilarni ko‘rish uchun kiring', 'Yoqqan mahsulotlaringiz shu yerda saqlanadi.', `<a class="btn" href="#/login?next=${encodeURIComponent('/favorites')}">Kirish</a>`); return; }
  const { items } = await api('GET', '/api/favorites');
  $('#app').innerHTML = `<h1 style="margin-top:0">Sevimlilar</h1>` + (items.length ? `<div class="grid">${items.map(card).join('')}</div>` : emptyBox('♡', 'Sevimlilar bo‘sh', 'Mahsulot kartochkasidagi ♡ tugmasini bosing.'));
};
pages['/recent'] = async () => {
  if (!S.me) { $('#app').innerHTML = emptyBox('🕘', 'Kirish kerak', 'Ko‘rilgan mahsulotlar hisobingizda saqlanadi.', `<a class="btn" href="#/login?next=${encodeURIComponent('/recent')}">Kirish</a>`); return; }
  const { items } = await api('GET', '/api/recent');
  $('#app').innerHTML = `<h1 style="margin-top:0">Yaqinda ko‘rilganlar</h1>` + (items.length ? `<div class="grid">${items.map(card).join('')}</div>` : emptyBox('🕘', 'Hali hech narsa ko‘rmadingiz', 'Mahsulotlarni ko‘rib chiqing — ular shu yerda paydo bo‘ladi.'));
};

function authPage(kind) {
  if (S.me) { go('#/profile'); return; }
  const reg = kind === 'register'; const next = rq().q.next || '/';
  $('#app').innerHTML = `<form class="card auth" id="af" novalidate><h1>${reg ? 'Ro‘yxatdan o‘tish' : 'Kirish'}</h1><div id="aerr"></div>
    ${reg ? '<div class="fg"><label for="an">Ism-familiya</label><input class="inp" id="an" autocomplete="name" required></div>' : ''}
    <div class="fg"><label for="ap">Telefon raqam</label><input class="inp" id="ap" inputmode="tel" placeholder="+998 90 123 45 67" autocomplete="tel" required></div>
    <div class="fg"><label for="apw">Parol${reg ? ' (kamida 8 belgi)' : ''}</label><input class="inp" id="apw" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" required></div>
    <button class="btn block" id="abtn">${reg ? 'Ro‘yxatdan o‘tish' : 'Kirish'}</button>
    <p class="muted" style="text-align:center">${reg ? 'Akkauntingiz bormi? <a style="color:var(--p);font-weight:700" href="#/login?next=' + encodeURIComponent(next) + '">Kirish</a>' : 'Akkaunt yo‘qmi? <a style="color:var(--p);font-weight:700" href="#/register?next=' + encodeURIComponent(next) + '">Ro‘yxatdan o‘tish</a>'}</p></form>`;
  $('#af').addEventListener('submit', async e => {
    e.preventDefault(); const b = $('#abtn'); b.disabled = true;
    try { await api('POST', '/api/auth/' + kind, { name: $('#an')?.value, phone: $('#ap').value, password: $('#apw').value }); await loadMe(); renderShell(); paintNav(); toast('Xush kelibsiz!', 'ok'); go('#' + (next.startsWith('/') ? next : '/')); }
    catch (er) { $('#aerr').innerHTML = `<div class="err" role="alert">${esc(er.message)}</div>`; b.disabled = false; }
  });
}
pages['/login'] = () => authPage('login');
pages['/register'] = () => authPage('register');

pages['/profile'] = async () => {
  if (!S.me) { go('#/login?next=' + encodeURIComponent('/profile')); return; }
  const tab = rq().q.tab || 'info'; const ad = await api('GET', '/api/addresses');
  const nav = [['info', '👤 Ma’lumotlarim'], ['addr', '📍 Manzillar'], ['pw', '🔒 Parolni o‘zgartirish']];
  let content = '';
  if (tab === 'info') content = `<form id="pf" class="card"><h2 style="margin-top:0">Shaxsiy ma’lumotlar</h2><div id="perr"></div><div class="fg"><label for="pn">Ism-familiya</label><input class="inp" id="pn" value="${esc(S.me.name)}"></div>
    <div class="fg"><label for="pph">Telefon</label><input class="inp" id="pph" value="${esc(S.me.phone)}" disabled></div><div class="fg"><label for="pe">Email</label><input class="inp" id="pe" type="email" value="${esc(S.me.email || '')}"></div><button class="btn">Saqlash</button></form>`;
  if (tab === 'addr') content = `<div class="card"><h2 style="margin-top:0">Saqlangan manzillar</h2>${ad.items.length ? ad.items.map(a => `<div class="ord" style="border-bottom:1px solid var(--line);padding-bottom:10px"><div><b>${esc(a.title)}</b><div class="muted">${esc([a.city, a.district, a.address].filter(Boolean).join(', '))}</div></div><button class="btn sm sec" data-act="deladdr" data-id="${a.id}">O‘chirish</button></div>`).join('') : '<p class="muted">Manzillar yo‘q.</p>'}
    <h3>Yangi manzil</h3><form id="af2"><div id="perr"></div><div class="fgrid"><div class="fg"><label for="at">Nomi</label><input class="inp" id="at" placeholder="Uy / Ish" value="Uy"></div><div class="fg"><label for="ac">Shahar</label><input class="inp" id="ac" required></div></div>
    <div class="fgrid"><div class="fg"><label for="ad">Tuman</label><input class="inp" id="ad"></div><div class="fg"><label for="aa">Manzil</label><input class="inp" id="aa" required></div></div><button class="btn">Qo‘shish</button></form></div>`;
  if (tab === 'pw') content = `<form id="pwf" class="card"><h2 style="margin-top:0">Parolni o‘zgartirish</h2><div id="perr"></div><div class="fg"><label for="o1">Joriy parol</label><input class="inp" id="o1" type="password" autocomplete="current-password"></div>
    <div class="fg"><label for="n1">Yangi parol (kamida 8 belgi)</label><input class="inp" id="n1" type="password" autocomplete="new-password"></div><button class="btn">O‘zgartirish</button></form>`;
  $('#app').innerHTML = `<h1 style="margin-top:0">Profil</h1><div class="side-tabs"><nav>${nav.map(([k, l]) => `<a class="${tab === k ? 'on' : ''}" href="#/profile?tab=${k}">${l}</a>`).join('')}
    <a href="#/orders">📦 Buyurtmalarim</a><a href="#/favorites">♡ Sevimlilar</a><a href="#/recent">🕘 Ko‘rilganlar</a>${S.me.role === 'admin' ? '<a href="/admin">🛠 Admin panel</a>' : ''}<button data-act="logout" style="color:var(--red)">↪ Chiqish</button></nav><div>${content}</div></div>`;
  const showErr = (m, ok) => { $('#perr').innerHTML = `<div class="${ok ? 'toast ok' : 'err'}" role="alert" style="${ok ? 'margin-bottom:12px' : ''}">${esc(m)}</div>`; };
  $('#pf')?.addEventListener('submit', async e => { e.preventDefault(); try { await api('PUT', '/api/me', { name: $('#pn').value, email: $('#pe').value }); await loadMe(); renderShell(); showErr('Saqlandi', true); } catch (er) { showErr(er.message); } });
  $('#af2')?.addEventListener('submit', async e => { e.preventDefault(); try { await api('POST', '/api/addresses', { title: $('#at').value, city: $('#ac').value, district: $('#ad').value, address: $('#aa').value }); toast('Manzil qo‘shildi', 'ok'); route(); } catch (er) { showErr(er.message); } });
  $('#pwf')?.addEventListener('submit', async e => { e.preventDefault(); try { await api('POST', '/api/me/password', { old_password: $('#o1').value, new_password: $('#n1').value }); showErr('Parol o‘zgartirildi', true); $('#pwf').reset(); } catch (er) { showErr(er.message); } });
};
pages['/404'] = () => { $('#app').innerHTML = emptyBox('🧭', 'Sahifa topilmadi', 'Bunday sahifa mavjud emas.', '<a class="btn" href="#/">Bosh sahifaga</a>'); };

/* ---------- router ---------- */
async function route() {
  clearInterval(heroTimer); closeModal(); $('#mega')?.classList.remove('on'); document.title = 'AKOSH MARKET — Online do‘kon';
  const { path } = rq(); let handler, params = {};
  for (const k of Object.keys(pages)) { const re = new RegExp('^' + k.replace(/:(\w+)/g, '(?<$1>[^/]+)') + '$'); const m = re.exec(path); if (m) { handler = pages[k]; params = m.groups || {}; break; } }
  paintNav(); loading();
  try { await (handler || pages['/404'])(params); } catch (e) { if (e.status === 401) { await loadMe(); renderShell(); go('#/login?next=' + nextUrl()); } else $('#app').innerHTML = errBox(e); }
  paintBadges(); scrollTo(0, 0); $('#app').focus({ preventScroll: true });
}

/* ---------- hodisalar ---------- */
async function toggleFav(id, btn) {
  if (!requireLogin()) return;
  try {
    const r = await api('POST', '/api/favorites/' + id); r.favorite ? S.favs.add(id) : S.favs.delete(id); setCounts({ favorites: r.count });
    $$(`[data-act=fav][data-id="${id}"]`).forEach(b => { b.classList.toggle('on', r.favorite); b.setAttribute('aria-pressed', r.favorite); if (b.classList.contains('fav')) b.textContent = r.favorite ? '♥' : '♡'; else b.textContent = r.favorite ? '♥ Sevimlilarda' : '♡ Sevimli'; });
    toast(r.favorite ? 'Sevimlilarga qo‘shildi' : 'Sevimlilardan olib tashlandi'); if (rq().path === '/favorites') route();
  } catch (e) { toast(e.message, 'er'); }
}
async function addToCart(body) {
  if (!requireLogin()) return false;
  try { const c = await api('POST', '/api/cart', body); setCounts({ cart: c.count }); toast('Savatga qo‘shildi ✔', 'ok'); return true; } catch (e) { toast(e.message, 'er'); return false; }
}
function lightbox(src) { modal(`<img src="${esc(src)}" alt="">`, 'lightbox'); const m = $('.modal'); m.style.cssText = 'background:none;padding:0;max-width:none;width:auto'; }
function reviewForm(d) {
  let rating = 0; let imgs = [];
  modal(`<h3 style="margin-top:0">Sharh yozish</h3><div id="rerr"></div><div class="stars-in" role="radiogroup" aria-label="Baho">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-st="${n}" aria-label="${n} yulduz">★</button>`).join('')}</div>
    <div class="fg" style="margin-top:12px"><label for="rt">Fikringiz (yaxshi yoki yomon)</label><textarea class="inp" id="rt" maxlength="2000"></textarea></div>
    <div class="fg"><label for="rf">Rasmlar (3 tagacha, har biri 2 MB gacha)</label><input id="rf" type="file" accept="image/png,image/jpeg,image/webp" multiple></div><div class="rv-imgs" id="rprev"></div>
    <div style="display:flex;gap:10px"><button class="btn" id="rsend">Yuborish</button><button class="btn ghost" data-act="close-modal">Bekor qilish</button></div>`);
  $$('[data-st]').forEach(b => b.addEventListener('click', () => { rating = +b.dataset.st; $$('[data-st]').forEach(x => x.classList.toggle('on', +x.dataset.st <= rating)); }));
  $('#rf').addEventListener('change', async e => {
    imgs = []; const files = [...e.target.files].slice(0, 3);
    for (const f of files) { if (f.size > 2 * 1024 * 1024) { toast(f.name + ' 2 MB dan katta', 'er'); continue; } imgs.push(await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); })); }
    $('#rprev').innerHTML = imgs.map(u => `<img src="${u}" alt="">`).join('');
  });
  $('#rsend').addEventListener('click', async () => {
    if (!rating) { $('#rerr').innerHTML = '<div class="err">Bahoni tanlang</div>'; return; }
    try { const r = await api('POST', `/api/products/${d.id}/reviews`, { rating, text: $('#rt').value, images: imgs }); closeModal(); toast(r.verified ? 'Sharh qo‘shildi (tasdiqlangan xarid)' : 'Sharh qo‘shildi', 'ok'); S.openTab = 'rev'; route(); }
    catch (e) { $('#rerr').innerHTML = `<div class="err" role="alert">${esc(e.message)}</div>`; }
  });
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-act]'); if (!t) return; const a = t.dataset.act; const app = $('#app'); const id = t.dataset.id;
  if (['fav', 'quick-add', 'to-reviews', 'share'].includes(a) || t.tagName === 'BUTTON') e.preventDefault();
  switch (a) {
    case 'mega': { const m = $('#mega'); m.classList.toggle('on'); t.setAttribute('aria-expanded', m.classList.contains('on')); break; }
    case 'close-modal': if (t.tagName === 'BUTTON') closeModal(); break;
    case 'reload': route(); break;
    case 'logout': await api('POST', '/api/auth/logout', {}); S.me = null; S.favs = new Set(); S.counts = { cart: 0, favorites: 0 }; renderShell(); toast('Tizimdan chiqdingiz'); go('#/'); break;
    case 'fav': toggleFav(+id, t); break;
    case 'quick-add': {
      if (t.dataset.opt === '1') { toast('Rang/o‘lchamni tanlash uchun mahsulot sahifasiga o‘tamiz'); go('#/product/' + id); } else addToCart({ product_id: +id, qty: 1 }); break; }
    case 'hero-prev': $('#hero')._show($('#hero')._i() - 1); break;
    case 'hero-next': $('#hero')._show($('#hero')._i() + 1); break;
    case 'hero-go': $('#hero')._show(+t.dataset.i); break;
    case 'open-filters': $('#filters').classList.add('on'); break;
    case 'close-filters': $('#filters').classList.remove('on'); break;
    case 'apply-filters': app._apply(); break;
    case 'thumb': { const { d } = app._pd; $$('.thumbs button').forEach(b => b.classList.toggle('on', b === t)); $('#mainimg').src = d.images[+t.dataset.i]; app._pd.st.img = +t.dataset.i; break; }
    case 'lightbox': lightbox($('#mainimg').src); break;
    case 'lb': lightbox(t.dataset.src); break;
    case 'pick': { const { st } = app._pd; st[t.dataset.k] = t.dataset.v; $$(`[data-act=pick][data-k=${t.dataset.k}]`).forEach(b => b.classList.toggle('on', b === t)); if (t.dataset.k === 'color') $('#colname').textContent = t.dataset.v; break; }
    case 'pqty': { const { d, st } = app._pd; st.qty = Math.min(Math.max(1, st.qty + +t.dataset.d), Math.max(d.stock, 1)); $('#pq').textContent = st.qty; break; }
    case 'add-main': { const { d, st } = app._pd; if (d.sizes.length && !st.size) { toast('O‘lchamni tanlang', 'er'); return; } await addToCart({ product_id: d.id, qty: st.qty, color: st.color, size: st.size }); break; }
    case 'share': { const url = location.href; try { if (navigator.share) await navigator.share({ title: app._pd.d.title, url }); else { await navigator.clipboard.writeText(url); toast('Havola nusxalandi ✔', 'ok'); } } catch { } break; }
    case 'tab': app._tab(t.dataset.t); break;
    case 'to-reviews': $('#revtab').click(); $('#tabbody').scrollIntoView({ behavior: 'smooth' }); break;
    case 'write-review': if (requireLogin()) reviewForm(app._pd.d); break;
    case 'helpful': if (!requireLogin()) return; try { const r = await api('POST', `/api/reviews/${id}/helpful`, {}); t.classList.toggle('on', r.voted); t.textContent = `👍 Foydali (${r.helpful})`; } catch (er) { toast(er.message, 'er'); } break;
    case 'csel': case 'call': case 'cqty': case 'csave': case 'cdel': {
      try {
        let c;
        if (a === 'csel') c = await api('PUT', '/api/cart/' + id, { selected: t.checked });
        else if (a === 'call') c = await api('POST', '/api/cart/select-all', { selected: t.checked });
        else if (a === 'cqty') c = await api('PUT', '/api/cart/' + id, { qty: +t.dataset.q });
        else if (a === 'csave') c = await api('PUT', '/api/cart/' + id, { saved: t.dataset.v === '1' });
        else if (confirm('Mahsulotni savatdan o‘chirasizmi?')) c = await api('DELETE', '/api/cart/' + id);
        if (c) paintCart(c);
      } catch (er) { toast(er.message, 'er'); route(); } break; }
    case 'cancel-order': if (confirm('Buyurtmani bekor qilishni tasdiqlaysizmi?')) { try { await api('POST', `/api/orders/${id}/cancel`, {}); toast('Buyurtma bekor qilindi', 'ok'); route(); } catch (er) { toast(er.message, 'er'); } } break;
    case 'deladdr': if (confirm('Manzilni o‘chirasizmi?')) { await api('DELETE', '/api/addresses/' + id); route(); } break;
  }
});

window.addEventListener('hashchange', route);
(async function init() {
  try { await loadMe(); S.cats = (await api('GET', '/api/home')).categories; } catch (e) { $('#app').innerHTML = errBox(e); return; }
  renderShell(); route();
  if ('serviceWorker' in navigator) { /* PWA: 2-bosqichda */ }
})();
