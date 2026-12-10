'use strict';
/* AKOSH MARKET — admin panel. Barcha ruxsatlar SERVERDA tekshiriladi (/api/admin/* faqat admin roli uchun). */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => Number(n || 0).toLocaleString('ru-RU').replace(/ /g, ' ') + ' so‘m';
const STATUS = { new: 'Yangi', confirmed: 'Tasdiqlandi', preparing: 'Tayyorlanmoqda', shipped: 'Jo‘natildi', on_the_way: 'Yo‘lda', delivered: 'Yetkazildi', cancelled: 'Bekor qilindi' };
let ME = null, CATS = [];

async function api(method, url, body) {
  const opt = { method, headers: {}, credentials: 'same-origin' };
  if (body === undefined && method !== 'GET' && method !== 'DELETE') body = {};
  if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  const r = await fetch(url, opt); const d = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(d.error || 'Xatolik'); e.status = r.status; throw e; } return d;
}
function toast(m, t = '') { const e = document.createElement('div'); e.className = 'toast ' + t; e.textContent = m; $('#toasts').append(e); setTimeout(() => e.remove(), 3200); }
function modal(html, cls = '') { $('#modal-root').innerHTML = `<div class="modal-bg"><div class="modal ${cls}" role="dialog" aria-modal="true">${html}</div></div>`; const bg = $('.modal-bg'); bg.addEventListener('click', e => { if (e.target === bg) closeModal(); }); }
const closeModal = () => { $('#modal-root').innerHTML = ''; };
const pill = (s) => `<span class="pill ${s}">${STATUS[s] || s}</span>`;

/* ---------- kirish ---------- */
function loginView(msg) {
  $('#root').innerHTML = `<form class="card auth" id="lf" novalidate><div class="logo" style="color:var(--p);margin-bottom:10px"><i style="background:var(--p);color:#fff">A</i><div>AKOSH<small>ADMIN</small></div></div>
    <h1>Admin kirish</h1>${msg ? `<div class="err" role="alert">${esc(msg)}</div>` : ''}<div id="le"></div>
    <div class="fg"><label for="lp">Telefon</label><input class="inp" id="lp" inputmode="tel" autocomplete="username"></div>
    <div class="fg"><label for="lw">Parol</label><input class="inp" id="lw" type="password" autocomplete="current-password"></div><button class="btn block">Kirish</button></form>`;
  $('#lf').addEventListener('submit', async e => {
    e.preventDefault();
    try { const d = await api('POST', '/api/auth/login', { phone: $('#lp').value, password: $('#lw').value }); if (d.user.role !== 'admin') { await api('POST', '/api/auth/logout', {}); throw new Error('Bu akkauntda admin huquqi yo‘q'); } boot(); }
    catch (er) { $('#le').innerHTML = `<div class="err" role="alert">${esc(er.message)}</div>`; }
  });
}

/* ---------- qobiq ---------- */
const NAV = [['dash', '📊', 'Boshqaruv paneli'], ['products', '📦', 'Mahsulotlar'], ['orders', '🧾', 'Buyurtmalar'], ['customers', '👥', 'Mijozlar'], ['reviews', '⭐', 'Sharhlar'], ['categories', '🗂', 'Kategoriyalar'], ['banners', '🖼', 'Bannerlar'], ['settings', '⚙', 'Sozlamalar']];
function shell() {
  $('#root').innerHTML = `<div class="al"><aside id="side"><div class="logo"><i>A</i><div>AKOSH<small>ADMIN</small></div></div>
    ${NAV.map(([k, i, l]) => `<a href="#${k}" data-k="${k}">${i} ${l}</a>`).join('')}<div style="flex:1"></div><a href="/" target="_blank" rel="noopener">🛍 Do‘konni ochish</a><button id="lo">↪ Chiqish (${esc(ME.name)})</button></aside>
    <main><div class="mob-top"><button id="burger" aria-label="Menyu">☰</button><b>AKOSH ADMIN</b></div><div id="view"></div></main></div>`;
  $('#lo').onclick = async () => { await api('POST', '/api/auth/logout', {}); loginView(); };
  $('#burger').onclick = () => $('#side').classList.toggle('on');
}
const view = () => $('#view');
async function router() {
  const k = (location.hash.slice(1) || 'dash'); $$('#side a[data-k]').forEach(a => a.classList.toggle('on', a.dataset.k === k)); $('#side')?.classList.remove('on');
  view().innerHTML = '<div class="skel"></div>';
  try { await (V[k] || V.dash)(); } catch (e) { if (e.status === 401 || e.status === 403) return loginView(e.message); view().innerHTML = `<div class="card empty"><h2>Xatolik</h2><p>${esc(e.message)}</p></div>`; }
}

const V = {};
V.dash = async () => {
  const s = await api('GET', '/api/admin/stats'); const mx = Math.max(...s.series.map(x => x.sales), 1);
  view().innerHTML = `<h1>Boshqaruv paneli</h1><div class="kpis">
    <div class="kpi hl"><small>Umumiy tushum (bekor qilinmagan)</small><b>${money(s.revenue)}</b></div><div class="kpi"><small>Yetkazilgan buyurtmalar summasi</small><b>${money(s.delivered_revenue)}</b></div>
    <div class="kpi"><small>Buyurtmalar</small><b>${s.orders}</b><small>${s.new_orders} ta yangi</small></div><div class="kpi"><small>Mahsulotlar</small><b>${s.products}</b></div>
    <div class="kpi"><small>Mijozlar</small><b>${s.customers}</b></div><div class="kpi"><small>Moderatsiya kutayotgan sharhlar</small><b>${s.pending_reviews}</b></div></div>
  <div class="card" style="margin-bottom:18px"><h3 style="margin:0">Savdo — so‘nggi 14 kun</h3><div class="bar-chart" role="img" aria-label="Kunlik savdo grafigi">${s.series.map(d => `<div title="${esc(d.date)}: ${money(d.sales)} (${d.orders} ta)"><i style="height:${Math.max(d.sales / mx * 100, 1)}%"></i><span>${d.date.slice(8)}</span></div>`).join('')}</div></div>
  <div class="two-col"><div><h3>So‘nggi buyurtmalar</h3><div class="scroll"><table class="tbl"><tr><th>№</th><th>Mijoz</th><th>Summa</th><th>Holat</th></tr>${s.recent.map(o => `<tr><td><a href="#orders" style="color:var(--p);font-weight:700">${esc(o.number)}</a></td><td>${esc(o.name)}</td><td>${money(o.total)}</td><td>${pill(o.status)}</td></tr>`).join('') || '<tr><td colspan=4 class="muted">Buyurtmalar yo‘q</td></tr>'}</table></div></div>
  <div><h3>Zaxirasi kam mahsulotlar</h3><div class="scroll"><table class="tbl"><tr><th>Mahsulot</th><th>Qoldiq</th></tr>${s.low_stock.map(p => `<tr><td>${esc(p.title)}</td><td><b style="color:${p.stock ? 'var(--org)' : 'var(--red)'}">${p.stock}</b></td></tr>`).join('') || '<tr><td colspan=2 class="muted">Hammasi yetarli</td></tr>'}</table></div></div></div>`;
};

/* ---- mahsulotlar ---- */
V.products = async () => {
  CATS = (await api('GET', '/api/admin/categories')).items;
  const draw = async (q = '') => {
    const { items } = await api('GET', '/api/admin/products?q=' + encodeURIComponent(q));
    $('#ptb').innerHTML = items.map(p => `<tr><td><img src="${esc(p.image || '')}" alt=""></td><td><b>${esc(p.title)}</b><div class="muted" style="font-size:12px">${esc(p.brand || '')} · ${esc(p.category_name || '—')}</div></td>
      <td>${money(p.price)}${p.old_price > p.price ? `<div class="muted" style="font-size:12px"><s>${money(p.old_price)}</s> −${p.discount}%</div>` : ''}</td><td><b style="color:${p.stock < 6 ? 'var(--red)' : 'inherit'}">${p.stock}</b></td><td>${p.sold}</td><td>${p.active ? '<span class="pill delivered">Faol</span>' : '<span class="pill cancelled">Yashirin</span>'}</td>
      <td style="white-space:nowrap"><button class="btn sm sec" data-edit="${p.id}">Tahrirlash</button> <button class="btn sm ghost" data-del="${p.id}" style="color:var(--red)">O‘chirish</button></td></tr>`).join('') || '<tr><td colspan=7 class="muted">Mahsulot topilmadi</td></tr>';
  };
  view().innerHTML = `<h1>Mahsulotlar</h1><div class="tools"><input class="inp" id="pq" placeholder="Nomi yoki brend bo‘yicha qidirish" aria-label="Qidirish"><button class="btn" id="padd">+ Mahsulot qo‘shish</button></div>
    <div class="scroll"><table class="tbl"><tr><th></th><th>Nomi</th><th>Narx</th><th>Zaxira</th><th>Sotilgan</th><th>Holat</th><th></th></tr><tbody id="ptb"></tbody></table></div>`;
  await draw(); let t; $('#pq').oninput = e => { clearTimeout(t); t = setTimeout(() => draw(e.target.value), 250); };
  $('#padd').onclick = () => productForm(null, () => draw($('#pq').value));
  $('#ptb').onclick = async e => {
    const ed = e.target.closest('[data-edit]'), dl = e.target.closest('[data-del]');
    if (ed) productForm(+ed.dataset.edit, () => draw($('#pq').value));
    if (dl && confirm('Mahsulotni o‘chirasizmi? (Buyurtmalarda qatnashgan bo‘lsa, yashiriladi)')) { const r = await api('DELETE', '/api/admin/products/' + dl.dataset.del); toast(r.archived ? 'Buyurtmalar tarixi saqlanishi uchun yashirildi' : 'O‘chirildi', 'ok'); draw($('#pq').value); }
  };
};
async function productForm(id, done) {
  const p = id ? await api('GET', '/api/admin/products/' + id) : { title: '', brand: '', category_id: CATS[0]?.id, description: '', price: '', old_price: '', stock: 0, colors: [], sizes: [], specs: {}, images: [], active: 1 };
  let images = [...p.images];
  modal(`<h3 style="margin-top:0">${id ? 'Mahsulotni tahrirlash' : 'Yangi mahsulot'}</h3><div id="perr"></div>
  <div class="fg"><label for="f-t">Nomi *</label><input class="inp" id="f-t" value="${esc(p.title)}" maxlength="160"></div>
  <div class="two-col"><div class="fg"><label for="f-b">Brend</label><input class="inp" id="f-b" value="${esc(p.brand)}"></div><div class="fg"><label for="f-c">Kategoriya</label><select id="f-c">${CATS.map(c => `<option value="${c.id}" ${c.id === p.category_id ? 'selected' : ''}>${esc(c.icon)} ${esc(c.name)}</option>`).join('')}</select></div></div>
  <div class="three-col"><div class="fg"><label for="f-p">Narx (so‘m) *</label><input class="inp" id="f-p" type="number" min="1" value="${esc(p.price)}"></div><div class="fg"><label for="f-o">Eski narx (chegirma uchun)</label><input class="inp" id="f-o" type="number" min="0" value="${esc(p.old_price || '')}"></div>
    <div class="fg"><label for="f-s">Zaxira (dona) *</label><input class="inp" id="f-s" type="number" min="0" value="${esc(p.stock)}"></div></div>
  <div class="two-col"><div class="fg"><label for="f-col">Ranglar (vergul bilan)</label><input class="inp" id="f-col" value="${esc(p.colors.join(', '))}" placeholder="Qora, Oq"></div><div class="fg"><label for="f-sz">O‘lchamlar (vergul bilan)</label><input class="inp" id="f-sz" value="${esc(p.sizes.join(', '))}" placeholder="S, M, L"></div></div>
  <div class="fg"><label for="f-sp">Xususiyatlar (har qatorda "Nomi: qiymat")</label><textarea class="inp" id="f-sp">${esc(Object.entries(p.specs).map(([k, v]) => k + ': ' + v).join('\n'))}</textarea></div>
  <div class="fg"><label for="f-d">Tavsif</label><textarea class="inp" id="f-d">${esc(p.description)}</textarea></div>
  <div class="fg"><label>Rasmlar (birinchisi asosiy; old, orqa, yon, detal ko‘rinishlarini yuklang)</label><div class="imgs-ed" id="ied"></div><input type="file" id="f-f" accept="image/png,image/jpeg,image/webp" multiple></div>
  <label class="sw"><input type="checkbox" id="f-a" ${p.active ? 'checked' : ''}> Do‘konda ko‘rsatilsin</label>
  <div style="display:flex;gap:10px;margin-top:16px"><button class="btn" id="f-save">Saqlash</button><button class="btn ghost" id="f-x">Bekor qilish</button></div>`, 'wide');
  const paint = () => { $('#ied').innerHTML = images.map((u, i) => `<div><img src="${esc(u)}" alt=""><button data-rm="${i}" aria-label="Rasmni olib tashlash">✕</button></div>`).join('') || '<span class="muted">Rasm yo‘q</span>'; };
  paint(); $('#ied').onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { images.splice(+b.dataset.rm, 1); paint(); } };
  $('#f-x').onclick = closeModal;
  $('#f-f').onchange = async e => {
    for (const f of [...e.target.files]) {
      if (images.length >= 8) { toast('Eng ko‘pi bilan 8 ta rasm', 'er'); break; }
      if (f.size > 2 * 1024 * 1024) { toast(f.name + ' 2 MB dan katta', 'er'); continue; }
      const data = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(f); });
      try { images.push((await api('POST', '/api/admin/upload', { data })).url); paint(); } catch (er) { toast(er.message, 'er'); }
    }
  };
  $('#f-save').onclick = async () => {
    const specs = {}; $('#f-sp').value.split('\n').forEach(l => { const i = l.indexOf(':'); if (i > 0) specs[l.slice(0, i).trim()] = l.slice(i + 1).trim(); });
    if (!images.length) { $('#perr').innerHTML = '<div class="err">Kamida bitta rasm yuklang</div>'; return; }
    const body = { title: $('#f-t').value, brand: $('#f-b').value, category_id: +$('#f-c').value, price: $('#f-p').value, old_price: $('#f-o').value || null, stock: $('#f-s').value, colors: $('#f-col').value, sizes: $('#f-sz').value, specs, description: $('#f-d').value, images, active: $('#f-a').checked ? 1 : 0 };
    try { await api(id ? 'PUT' : 'POST', '/api/admin/products' + (id ? '/' + id : ''), body); closeModal(); toast('Saqlandi', 'ok'); done(); }
    catch (er) { $('#perr').innerHTML = `<div class="err" role="alert">${esc(er.message)}</div>`; }
  };
}

/* ---- buyurtmalar ---- */
V.orders = async () => {
  view().innerHTML = `<h1>Buyurtmalar</h1><div class="tools"><input class="inp" id="oq" placeholder="Raqam, ism yoki telefon" aria-label="Qidirish"><select id="os" aria-label="Holat bo‘yicha filtr"><option value="">Barcha holatlar</option>${Object.entries(STATUS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    <div class="scroll"><table class="tbl"><tr><th>№</th><th>Sana</th><th>Mijoz</th><th>Summa</th><th>To‘lov</th><th>Holat</th><th></th></tr><tbody id="otb"></tbody></table></div>`;
  const draw = async () => {
    const { items } = await api('GET', `/api/admin/orders?q=${encodeURIComponent($('#oq').value)}&status=${$('#os').value}`);
    $('#otb').innerHTML = items.map(o => `<tr><td><b>${esc(o.number)}</b></td><td>${esc(o.created_at.slice(0, 16))}</td><td>${esc(o.name)}<div class="muted" style="font-size:12px">${esc(o.phone)}</div></td><td>${money(o.total)}</td><td>${o.payment_status === 'paid' ? '<span class="green">To‘langan</span>' : 'Kutilmoqda'}</td><td>${pill(o.status)}</td><td><button class="btn sm sec" data-o="${o.id}">Ochish</button></td></tr>`).join('') || '<tr><td colspan=7 class="muted">Buyurtma topilmadi</td></tr>';
  };
  await draw(); let t; $('#oq').oninput = () => { clearTimeout(t); t = setTimeout(draw, 250); }; $('#os').onchange = draw;
  $('#otb').onclick = e => { const b = e.target.closest('[data-o]'); if (b) orderModal(+b.dataset.o, draw); };
};
async function orderModal(id, done) {
  const o = await api('GET', '/api/admin/orders/' + id); const locked = ['cancelled', 'delivered'].includes(o.status);
  modal(`<h3 style="margin-top:0">Buyurtma ${esc(o.number)} ${pill(o.status)}</h3><div id="perr"></div>
    <p><b>${esc(o.name)}</b> · ${esc(o.phone)}<br>${o.delivery_method === 'pickup' ? '🏬 Olib ketish' : '🚚 ' + esc([o.city, o.district, o.address].filter(Boolean).join(', '))}${o.note ? `<br><i>Izoh: ${esc(o.note)}</i>` : ''}</p>
    <table class="tbl">${o.items.map(i => `<tr><td><img src="${esc(i.image || '')}" alt=""></td><td>${esc(i.title)}<div class="muted" style="font-size:12px">${[i.color, i.size].filter(Boolean).map(esc).join(' · ')}</div></td><td>×${i.qty}</td><td>${money(i.price * i.qty)}</td></tr>`).join('')}</table>
    <p style="text-align:right">Yetkazib berish: ${money(o.delivery_fee)}<br><b style="font-size:20px">Jami: ${money(o.total)}</b></p>
    ${locked ? '<p class="muted">Bu holatni o‘zgartirib bo‘lmaydi.</p>' : `<div class="fg"><label for="ns">Holatni o‘zgartirish</label><select id="ns">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${v}</option>`).join('')}</select></div><button class="btn" id="nsb">Saqlash</button> `}
    <button class="btn ghost" id="oc">Yopish</button><details style="margin-top:12px"><summary>Holatlar tarixi</summary>${o.events.map(e => `<div class="muted">${esc(e.created_at)} — ${STATUS[e.status]}</div>`).join('')}</details>`, 'wide');
  $('#oc').onclick = closeModal;
  $('#nsb')?.addEventListener('click', async () => {
    const st = $('#ns').value; if (st === 'cancelled' && !confirm('Buyurtmani bekor qilsangiz mahsulotlar omborga qaytadi. Davom etasizmi?')) return;
    try { await api('PUT', `/api/admin/orders/${id}/status`, { status: st }); closeModal(); toast('Holat yangilandi', 'ok'); done(); } catch (er) { $('#perr').innerHTML = `<div class="err">${esc(er.message)}</div>`; }
  });
}

/* ---- mijozlar ---- */
V.customers = async () => {
  view().innerHTML = `<h1>Mijozlar</h1><div class="tools"><input class="inp" id="cq" placeholder="Ism yoki telefon" aria-label="Qidirish"></div><div class="scroll"><table class="tbl"><tr><th>Ism</th><th>Telefon</th><th>Ro‘yxatdan o‘tgan</th><th>Buyurtmalar</th><th>Xaridlar</th><th></th></tr><tbody id="ctb"></tbody></table></div>`;
  const draw = async () => { const { items } = await api('GET', '/api/admin/customers?q=' + encodeURIComponent($('#cq').value));
    $('#ctb').innerHTML = items.map(c => `<tr><td><b>${esc(c.name)}</b></td><td>${esc(c.phone)}</td><td>${esc(c.created_at.slice(0, 10))}</td><td>${c.orders}</td><td>${money(c.spent)}</td><td><button class="btn sm sec" data-c="${c.id}" data-n="${esc(c.name)}">Buyurtmalari</button></td></tr>`).join('') || '<tr><td colspan=6 class="muted">Mijoz topilmadi</td></tr>'; };
  await draw(); let t; $('#cq').oninput = () => { clearTimeout(t); t = setTimeout(draw, 250); };
  $('#ctb').onclick = async e => { const b = e.target.closest('[data-c]'); if (!b) return; const { items } = await api('GET', `/api/admin/customers/${b.dataset.c}/orders`);
    modal(`<h3 style="margin-top:0">${esc(b.dataset.n)} — buyurtmalar</h3><table class="tbl">${items.map(o => `<tr><td>${esc(o.number)}</td><td>${esc(o.created_at.slice(0, 10))}</td><td>${money(o.total)}</td><td>${pill(o.status)}</td></tr>`).join('') || '<tr><td class="muted">Buyurtmalar yo‘q</td></tr>'}</table><button class="btn ghost" id="cx">Yopish</button>`); $('#cx').onclick = closeModal; };
};

/* ---- sharhlar ---- */
V.reviews = async () => {
  view().innerHTML = `<h1>Sharhlar</h1><div class="tools"><select id="rs" aria-label="Holat"><option value="">Barchasi</option><option value="pending">Kutilmoqda</option><option value="approved">Tasdiqlangan</option><option value="rejected">Rad etilgan</option></select></div><div id="rl"></div>`;
  const draw = async () => { const { items } = await api('GET', '/api/admin/reviews?status=' + $('#rs').value);
    $('#rl').innerHTML = items.map(r => `<div class="card" style="margin-bottom:10px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><b>${esc(r.user_name)}</b> · <span class="star">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</span> ${r.verified ? '<span class="ver">✔ Tasdiqlangan xarid</span>' : ''}<div class="muted">${esc(r.product_title)} · ${esc(r.created_at.slice(0, 10))}</div></div>
      <span class="pill ${r.status === 'approved' ? 'delivered' : r.status === 'rejected' ? 'cancelled' : ''}">${{ approved: 'Tasdiqlangan', rejected: 'Rad etilgan', pending: 'Kutilmoqda' }[r.status]}</span></div>
      <p style="white-space:pre-wrap">${esc(r.text)}</p>${r.images.length ? `<div class="rv-imgs">${r.images.map(u => `<img src="${esc(u)}" alt="">`).join('')}</div>` : ''}
      <button class="btn sm" data-s="approved" data-id="${r.id}">Tasdiqlash</button> <button class="btn sm sec" data-s="rejected" data-id="${r.id}">Rad etish</button> <button class="btn sm ghost" data-rdel="${r.id}" style="color:var(--red)">O‘chirish</button></div>`).join('') || '<div class="card muted">Sharhlar yo‘q</div>'; };
  await draw(); $('#rs').onchange = draw;
  $('#rl').onclick = async e => { const b = e.target.closest('[data-s]'), d = e.target.closest('[data-rdel]');
    if (b) { await api('PUT', '/api/admin/reviews/' + b.dataset.id, { status: b.dataset.s }); toast('Yangilandi', 'ok'); draw(); }
    if (d && confirm('Sharhni butunlay o‘chirasizmi?')) { await api('DELETE', '/api/admin/reviews/' + d.dataset.rdel); draw(); } };
};

/* ---- kategoriyalar ---- */
V.categories = async () => {
  const draw = async () => { const { items } = await api('GET', '/api/admin/categories'); CATS = items;
    $('#cgb').innerHTML = items.map(c => `<tr><td style="font-size:24px">${esc(c.icon)}</td><td><b>${esc(c.name)}</b><div class="muted" style="font-size:12px">/${esc(c.slug)}</div></td><td>${c.products}</td><td>${c.sort}</td><td><button class="btn sm sec" data-e="${c.id}">Tahrirlash</button> <button class="btn sm ghost" data-d="${c.id}" data-n="${esc(c.name)}" data-p="${c.products}" style="color:var(--red)">O‘chirish</button></td></tr>`).join(''); };
  view().innerHTML = `<h1>Kategoriyalar</h1><div class="tools"><button class="btn" id="cadd">+ Kategoriya</button></div><div class="scroll"><table class="tbl"><tr><th></th><th>Nomi</th><th>Mahsulotlar</th><th>Tartib</th><th></th></tr><tbody id="cgb"></tbody></table></div>`;
  await draw();
  const form = (c) => { modal(`<h3 style="margin-top:0">${c ? 'Kategoriyani tahrirlash' : 'Yangi kategoriya'}</h3><div id="perr"></div><div class="fg"><label for="k-n">Nomi</label><input class="inp" id="k-n" value="${esc(c?.name || '')}"></div>
    <div class="two-col"><div class="fg"><label for="k-i">Belgi (emoji)</label><input class="inp" id="k-i" value="${esc(c?.icon || '🛍️')}" maxlength="8"></div><div class="fg"><label for="k-s">Tartib raqami</label><input class="inp" id="k-s" type="number" value="${c?.sort || 0}"></div></div>
    <button class="btn" id="k-ok">Saqlash</button> <button class="btn ghost" id="k-x">Bekor qilish</button>`); $('#k-x').onclick = closeModal;
    $('#k-ok').onclick = async () => { try { await api(c ? 'PUT' : 'POST', '/api/admin/categories' + (c ? '/' + c.id : ''), { name: $('#k-n').value, icon: $('#k-i').value, sort: $('#k-s').value }); closeModal(); toast('Saqlandi', 'ok'); draw(); } catch (er) { $('#perr').innerHTML = `<div class="err">${esc(er.message)}</div>`; } }; };
  $('#cadd').onclick = () => form(null);
  $('#cgb').onclick = async e => { const ed = e.target.closest('[data-e]'), dl = e.target.closest('[data-d]');
    if (ed) form(CATS.find(c => c.id === +ed.dataset.e));
    if (dl && confirm(`"${dl.dataset.n}" kategoriyasi o‘chirilsinmi?${+dl.dataset.p ? ` ${dl.dataset.p} ta mahsulot kategoriyasiz qoladi.` : ''}`)) { await api('DELETE', '/api/admin/categories/' + dl.dataset.d); toast('O‘chirildi', 'ok'); draw(); } };
};

/* ---- bannerlar ---- */
V.banners = async () => {
  let items = [];
  const draw = async () => { items = (await api('GET', '/api/admin/banners')).items;
    $('#bnl').innerHTML = items.map(b => `<div class="card" style="margin-bottom:10px;display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div style="width:150px;height:70px;border-radius:12px;background:linear-gradient(110deg,${esc(b.color1)},${esc(b.color2)});display:grid;place-items:center;font-size:34px">${esc(b.emoji)}</div>
      <div style="flex:1;min-width:160px"><b>${esc(b.title)}</b><div class="muted">${esc(b.subtitle)}</div><div class="muted" style="font-size:12px">${esc(b.link)}</div></div>${b.active ? '<span class="pill delivered">Faol</span>' : '<span class="pill cancelled">O‘chiq</span>'}
      <button class="btn sm sec" data-e="${b.id}">Tahrirlash</button><button class="btn sm ghost" data-d="${b.id}" style="color:var(--red)">O‘chirish</button></div>`).join('') || '<div class="card muted">Bannerlar yo‘q</div>'; };
  view().innerHTML = `<h1>Bannerlar</h1><div class="tools"><button class="btn" id="badd">+ Banner</button></div><div id="bnl"></div>`; await draw();
  const form = (b) => { modal(`<h3 style="margin-top:0">${b ? 'Bannerni tahrirlash' : 'Yangi banner'}</h3><div id="perr"></div><div class="fg"><label for="b-t">Sarlavha</label><input class="inp" id="b-t" value="${esc(b?.title || '')}" maxlength="80"></div>
    <div class="fg"><label for="b-s">Qo‘shimcha matn</label><input class="inp" id="b-s" value="${esc(b?.subtitle || '')}" maxlength="120"></div>
    <div class="fg"><label for="b-l">Havola (masalan: #/category/elektronika)</label><input class="inp" id="b-l" value="${esc(b?.link || '#/catalog')}"></div>
    <div class="three-col"><div class="fg"><label for="b-1">1-rang</label><input class="inp" id="b-1" type="color" value="${esc(b?.color1 || '#7b2ff7')}"></div><div class="fg"><label for="b-2">2-rang</label><input class="inp" id="b-2" type="color" value="${esc(b?.color2 || '#b44cff')}"></div><div class="fg"><label for="b-e">Emoji</label><input class="inp" id="b-e" value="${esc(b?.emoji || '🎁')}" maxlength="8"></div></div>
    <div class="two-col"><div class="fg"><label for="b-o">Tartib</label><input class="inp" id="b-o" type="number" value="${b?.sort || 0}"></div><label class="sw" style="margin-top:28px"><input type="checkbox" id="b-a" ${!b || b.active ? 'checked' : ''}> Faol</label></div>
    <button class="btn" id="b-ok">Saqlash</button> <button class="btn ghost" id="b-x">Bekor qilish</button>`); $('#b-x').onclick = closeModal;
    $('#b-ok').onclick = async () => { try { await api(b ? 'PUT' : 'POST', '/api/admin/banners' + (b ? '/' + b.id : ''), { title: $('#b-t').value, subtitle: $('#b-s').value, link: $('#b-l').value, color1: $('#b-1').value, color2: $('#b-2').value, emoji: $('#b-e').value, sort: $('#b-o').value, active: $('#b-a').checked ? 1 : 0 }); closeModal(); toast('Saqlandi', 'ok'); draw(); } catch (er) { $('#perr').innerHTML = `<div class="err">${esc(er.message)}</div>`; } }; };
  $('#badd').onclick = () => form(null);
  $('#bnl').onclick = async e => { const ed = e.target.closest('[data-e]'), dl = e.target.closest('[data-d]'); if (ed) form(items.find(b => b.id === +ed.dataset.e)); if (dl && confirm('Bannerni o‘chirasizmi?')) { await api('DELETE', '/api/admin/banners/' + dl.dataset.d); draw(); } };
};

/* ---- sozlamalar ---- */
V.settings = async () => {
  const s = await api('GET', '/api/admin/settings');
  view().innerHTML = `<h1>Sozlamalar</h1><form class="card" id="sf" style="max-width:720px"><div id="perr"></div><h3 style="margin-top:0">Do‘kon</h3>
    <div class="fg"><label for="s-n">Do‘kon nomi</label><input class="inp" id="s-n" value="${esc(s.store_name)}"></div>
    <div class="two-col"><div class="fg"><label for="s-p">Telefon</label><input class="inp" id="s-p" value="${esc(s.phone)}"></div><div class="fg"><label for="s-e">Email</label><input class="inp" id="s-e" value="${esc(s.email)}"></div></div>
    <div class="fg"><label for="s-a">Manzil</label><input class="inp" id="s-a" value="${esc(s.address)}"></div>
    <h3>Yetkazib berish</h3><div class="two-col"><div class="fg"><label for="s-f">Yetkazish narxi (so‘m)</label><input class="inp" id="s-f" type="number" min="0" value="${s.delivery_fee}"></div><div class="fg"><label for="s-ff">Bepul yetkazish chegarasi (so‘m)</label><input class="inp" id="s-ff" type="number" min="0" value="${s.free_delivery_from}"></div></div>
    <label class="sw"><input type="checkbox" id="s-pk" ${s.pickup_enabled ? 'checked' : ''}> Olib ketish (pickup) yoqilgan</label>
    <h3>To‘lov usullari</h3><label class="sw"><input type="checkbox" id="s-cod" ${s.cod_enabled ? 'checked' : ''}> Yetkazilganda naqd to‘lov</label>
    <p class="muted">Click va Payme: provayder bilan shartnoma va API kalitlari kerak. Hozircha ular o‘chirilgan va mijozlarga "Tez orada" deb ko‘rsatiladi.</p>
    <button class="btn">Saqlash</button></form>`;
  $('#sf').onsubmit = async e => { e.preventDefault(); try { await api('PUT', '/api/admin/settings', { store_name: $('#s-n').value, phone: $('#s-p').value, email: $('#s-e').value, address: $('#s-a').value, delivery_fee: $('#s-f').value, free_delivery_from: $('#s-ff').value, pickup_enabled: $('#s-pk').checked, cod_enabled: $('#s-cod').checked }); toast('Saqlandi', 'ok'); } catch (er) { $('#perr').innerHTML = `<div class="err">${esc(er.message)}</div>`; } };
};

async function boot() {
  const d = await api('GET', '/api/me').catch(() => ({ user: null }));
  if (!d.user) return loginView();
  if (d.user.role !== 'admin') return loginView('Bu sahifa faqat administratorlar uchun. Admin akkaunti bilan kiring.');
  ME = d.user; shell(); router();
}
window.addEventListener('hashchange', () => { if (ME) router(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
boot();
