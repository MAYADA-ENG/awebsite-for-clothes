/* صفحات المنصة */
const SHAPES = {
  tshirt: 'M35 15 L45 10 Q50 18 55 10 L65 15 L85 30 L75 45 L67 40 V90 H33 V40 L25 45 L15 30Z',
  shirt: 'M35 12 L45 8 L50 20 L55 8 L65 12 L80 25 L88 75 L76 77 L68 40 V92 H32 V40 L24 77 L12 75 L20 25Z',
  pants: 'M30 8 H70 L76 94 H57 L50 40 L43 94 H24Z',
  dress: 'M38 8 L45 8 Q50 18 55 8 L62 8 L60 38 L80 92 H20 L40 38Z',
  jacket: 'M34 12 L46 8 L50 30 L54 8 L66 12 L84 28 L90 80 L75 83 L70 45 V90 H30 V45 L25 83 L10 80 L16 28Z',
  bag: 'M36 38 Q36 12 50 12 Q64 12 64 38 H58 Q58 19 50 19 Q42 19 42 38Z M22 38 H78 L84 88 H16Z'
};
const art = (type, color) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${SHAPES[type] || SHAPES.tshirt}" fill="${COLORS[color] || '#888'}" stroke="#7b839c" stroke-width="1.2"/></svg>`;
const dot = c => `<span class="dot" style="background:${COLORS[c] || '#888'}"></span>${esc(c)}`;
const table = (heads, rows, empty = 'لا توجد بيانات بعد') => rows.length
  ? `<div class="table-wrap"><table><thead><tr>${heads.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`
  : `<p class="empty">${empty}</p>`;
const tags = list => `<div class="tags">${list.map(([l, v]) => `<div class="tag"><small>${l}</small><strong>${v}</strong></div>`).join('')}</div>`;
const btn = (act, id, text, cls = 'ghost') => `<button class="btn sm ${cls}" data-act="${act}" data-id="${esc(id)}">${text}</button>`;
const valid = () => db.invoices.filter(i => !i.returned);
const since = (list, from) => list.filter(x => x.date >= from);
const netSales = i => i.total - i.tax;
const profit = i => netSales(i) - sum(i.items, x => x.cost * x.qty);
const custName = id => byId(db.customers, id)?.name || 'عميل نقدي';
const empName = id => byId(db.employees, id)?.name || '—';
const qtyOf = p => sum(p.variants, v => v.qty);

function dayChart(days) {
  const data = [];
  for (let d = days - 1; d >= 0; d--) { const k = daysAgo(d); data.push([k.slice(8) + '/' + k.slice(5, 7), sum(valid().filter(i => i.date === k), i => i.total)]); }
  const W = 700, H = 210, max = Math.max(1, ...data.map(d => d[1])), w = W / data.length;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="المبيعات اليومية" direction="ltr">${data.map(([l, v], i) => {
    const h = v / max * 165, x = i * w;
    return `<rect x="${x + w * .18}" y="${185 - h}" width="${w * .64}" height="${h}" rx="3"><title>${l}: ${money(v)}</title></rect>
      ${data.length <= 10 || i % 5 === 0 ? `<text x="${x + w / 2}" y="203" text-anchor="middle">${l}</text>` : ''}
      ${data.length <= 10 && v ? `<text x="${x + w / 2}" y="${178 - h}" text-anchor="middle">${num(v)}</text>` : ''}`;
  }).join('')}</svg>`;
}
function hbars(obj, fmt = money) {
  const e = Object.entries(obj).sort((a, b) => b[1] - a[1]), max = e.length ? e[0][1] : 1;
  return e.length ? e.map(([k, v]) => `<div class="hbar"><div><span>${esc(k)}</span><b>${fmt(v)}</b></div><i style="width:${v / max * 100}%"></i></div>`).join('') : '<p class="empty">لا توجد مبيعات في هذه الفترة</p>';
}
const group = (list, key, val) => list.reduce((o, x) => (o[key(x)] = (o[key(x)] || 0) + val(x), o), {});

/* ===== لوحة التحكم ===== */
PAGES.home = { title: 'لوحة التحكم', render() {
  const today = valid().filter(i => i.date === daysAgo(0)), month = since(valid(), daysAgo(29));
  const low = lowItems().slice(0, 6), top = group(month.flatMap(i => i.items), x => x.name, x => x.qty);
  return tags([['مبيعات النهارده', money(sum(today, i => i.total))], ['فواتير النهارده', today.length], ['مبيعات آخر 30 يوم', money(sum(month, i => i.total))], ['ربح البضاعة (30 يوم)', money(sum(month, profit))], ['أصناف قربت تخلص', lowItems().length]])
    + `<div class="grid g3"><section class="panel"><h2>مبيعات آخر 7 أيام</h2>${dayChart(7)}</section>
    <section class="panel"><h2>الأكثر مبيعًا (قطع)</h2>${hbars(Object.fromEntries(Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 5)), v => v)}</section></div>
    <div class="grid g2"><section class="panel"><h2>آخر الفواتير</h2>${table(['رقم', 'العميل', 'الإجمالي', ''], db.invoices.slice(-6).reverse().map(i => `<tr><td>#${i.no}</td><td>${esc(custName(i.customer))}</td><td>${money(i.total)}</td><td>${btn('invoice', i.id, 'عرض')}</td></tr>`))}</section>
    <section class="panel"><h2>محتاجة تزويد</h2>${table(['المنتج', 'اللون', 'المقاس', 'المتبقي'], low.map(({ p, v }) => `<tr><td>${esc(p.name)}</td><td>${dot(v.color)}</td><td>${esc(v.size)}</td><td class="bad">${v.qty}</td></tr>`), 'المخزون كله تمام')}</section></div>`;
} };

/* ===== نقطة البيع ===== */
let cart = [], posFilter = { q: '', cat: '' }, sale = { discount: 0, pay: 'كاش', customer: '' };
const cartTotals = () => {
  const sub = sum(cart, l => l.qty * byId(db.products, l.pid).price);
  const discount = Math.min(sub, Math.max(0, +sale.discount || 0));
  const tax = num((sub - discount) * db.settings.tax / 100);
  return { sub, discount, tax, total: num(sub - discount + tax) };
};
function productGrid() {
  const q = posFilter.q.trim().toLowerCase();
  const list = db.products.filter(p => (!posFilter.cat || p.cat === posFilter.cat) && (p.name + p.sku).toLowerCase().includes(q));
  return list.map(p => `<button class="prod" data-act="pick" data-id="${p.id}">${art(p.type, p.variants[0]?.color)}<b>${esc(p.name)}</b><span>${money(p.price)}</span><br><small class="${qtyOf(p) ? 'muted' : 'bad'}">${qtyOf(p) ? qtyOf(p) + ' قطعة' : 'نفد'}</small></button>`).join('') || '<p class="empty">مفيش منتج بالاسم ده</p>';
}
function cartHtml() {
  cart = cart.filter(l => byId(db.products, l.pid)?.variants[l.vi]);
  return `<h2>الفاتورة الحالية</h2>${cart.map((l, k) => { const p = byId(db.products, l.pid), v = p.variants[l.vi];
    return `<div class="line"><div class="info"><b>${esc(p.name)}</b><br><small class="muted">${esc(v.color)} / ${esc(v.size)} × ${money(p.price)}</small></div>
    <input type="number" min="1" max="${v.qty}" value="${l.qty}" data-line="${k}" aria-label="الكمية">${btn('unline', k, 'حذف', 'danger')}</div>`; }).join('') || '<p class="empty">اضغط على منتج عشان تضيفه</p>'}
  <div class="form" style="margin:10px 0">
    <label>العميل<select data-sale="customer"><option value="">عميل نقدي</option>${db.customers.map(c => `<option value="${c.id}" ${sale.customer === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label>طريقة الدفع<select data-sale="pay">${['كاش', 'فيزا', 'محفظة'].map(x => `<option ${sale.pay === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label class="full">الخصم بالجنيه<input type="number" min="0" data-sale="discount" value="${sale.discount}"></label></div>
  <div id="totals">${totalsHtml()}</div>
  <button class="btn gold block" data-act="checkout" ${cart.length ? '' : 'disabled'}>إتمام البيع</button>`;
}
function totalsHtml() {
  const t = cartTotals();
  return `<div class="totals"><span>المجموع</span><span>${money(t.sub)}</span></div>
  <div class="totals"><span>الخصم</span><span>${money(t.discount)}</span></div>
  <div class="totals"><span>الضريبة (${db.settings.tax}%)</span><span>${money(t.tax)}</span></div>
  <div class="totals big"><span>المطلوب</span><span>${money(t.total)}</span></div>`;
}
const drawCart = () => { $('#cart').innerHTML = cartHtml(); };
PAGES.pos = { title: 'نقطة البيع', render() {
  return `<div class="pos"><div><div class="bar"><input class="grow" id="posQ" placeholder="ابحث بالاسم أو الكود" value="${esc(posFilter.q)}" aria-label="بحث">
    <select id="posCat" aria-label="القسم"><option value="">كل الأقسام</option>${CATS.map(c => `<option ${posFilter.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
    <div class="products" id="grid">${productGrid()}</div></div><aside class="panel cart" id="cart">${cartHtml()}</aside></div>`;
}, after() {
  $('#posQ').oninput = e => { posFilter.q = e.target.value; $('#grid').innerHTML = productGrid(); };
  $('#posCat').onchange = e => { posFilter.cat = e.target.value; $('#grid').innerHTML = productGrid(); };
} };
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.line !== undefined) {
    const l = cart[t.dataset.line], max = byId(db.products, l.pid).variants[l.vi].qty;
    l.qty = Math.max(1, Math.min(max, Math.floor(+t.value) || 1)); t.value = l.qty; $('#totals').innerHTML = totalsHtml();
  } else if (t.dataset.sale) { sale[t.dataset.sale] = t.value; $('#totals').innerHTML = totalsHtml(); }
});
ACT.pick = id => {
  const p = byId(db.products, id);
  openModal(p.name, `<p class="muted">اختار اللون والمقاس</p>${table(['اللون', 'المقاس', 'المتاح', ''], p.variants.map((v, i) => `<tr><td>${dot(v.color)}</td><td>${esc(v.size)}</td><td>${v.qty}</td><td>${v.qty ? btn('add', p.id + ':' + i, 'إضافة', 'gold') : '<span class="bad">نفد</span>'}</td></tr>`))}`);
};
ACT.add = key => {
  const [pid, vi] = key.split(':'), v = byId(db.products, pid).variants[vi];
  const l = cart.find(x => x.pid === pid && x.vi === +vi);
  if (l && l.qty >= v.qty) return toast('الكمية المتاحة خلصت');
  l ? l.qty++ : cart.push({ pid, vi: +vi, qty: 1 });
  closeModal(); drawCart(); toast('اتضافت للفاتورة');
};
ACT.unline = k => { cart.splice(+k, 1); drawCart(); };
ACT.checkout = () => {
  if (!cart.length) return;
  const t = cartTotals();
  const items = cart.map(l => { const p = byId(db.products, l.pid), v = p.variants[l.vi]; v.qty -= l.qty;
    return { pid: p.id, name: p.name, cat: p.cat, color: v.color, size: v.size, qty: l.qty, price: p.price, cost: p.cost }; });
  const inv = { id: uid(), no: db.nextNo++, date: daysAgo(0), items, discount: t.discount, tax: t.tax, total: t.total, pay: sale.pay, customer: sale.customer, employee: db.cashier, returned: false };
  db.invoices.push(inv);
  const c = byId(db.customers, sale.customer); if (c) c.points += Math.floor(t.total / 100);
  cart = []; sale = { discount: 0, pay: 'كاش', customer: '' }; save(); render(); ACT.invoice(inv.id);
};

/* ===== الفواتير ===== */
ACT.invoice = id => {
  const i = byId(db.invoices, id), s = db.settings;
  openModal('فاتورة #' + i.no, `<div class="receipt"><h3>${esc(s.shop)}</h3><p class="muted">${esc(s.address)}<br>${esc(s.phone)}</p>
    <p>${i.date} — ${esc(custName(i.customer))}</p>${table(['الصنف', 'ك', 'السعر'], i.items.map(x => `<tr><td>${esc(x.name)} (${esc(x.color)} ${esc(x.size)})</td><td>${x.qty}</td><td>${money(x.qty * x.price)}</td></tr>`))}
    <div class="totals"><span>الخصم</span><span>${money(i.discount)}</span></div><div class="totals"><span>الضريبة</span><span>${money(i.tax)}</span></div>
    <div class="totals big"><span>الإجمالي</span><span>${money(i.total)}</span></div><p>${i.pay} — البائع: ${esc(empName(i.employee))}</p>${i.returned ? '<p class="bad">فاتورة مرتجعة</p>' : '<p>شكرًا لزيارتكم</p>'}</div>
    <div class="bar" style="margin-top:14px;justify-content:center">${framed ? '' : '<button class="btn" data-act="print">طباعة</button>'}${i.returned ? '' : btn('ret', i.id, 'إرجاع الفاتورة', 'danger')}</div>`);
};
ACT.print = () => window.print();
ACT.ret = id => confirmBox('إرجاع الفاتورة بالكامل ورجوع القطع للمخزون؟', () => {
  const i = byId(db.invoices, id); i.returned = true;
  i.items.forEach(x => { const v = byId(db.products, x.pid)?.variants.find(v => v.color === x.color && v.size === x.size); if (v) v.qty += x.qty; });
  const c = byId(db.customers, i.customer); if (c) c.points = Math.max(0, c.points - Math.floor(i.total / 100));
  toast('تم الإرجاع');
});
let invFilter = { q: '', from: '' };
const invTable = () => table(['رقم', 'التاريخ', 'العميل', 'البائع', 'الدفع', 'الإجمالي', 'الحالة', ''],
  db.invoices.filter(i => (!invFilter.from || i.date >= invFilter.from) && (i.no + custName(i.customer)).includes(invFilter.q)).reverse()
    .map(i => `<tr><td>#${i.no}</td><td>${i.date}</td><td>${esc(custName(i.customer))}</td><td>${esc(empName(i.employee))}</td><td>${i.pay}</td><td>${money(i.total)}</td><td class="${i.returned ? 'bad' : 'ok'}">${i.returned ? 'مرتجع' : 'مدفوعة'}</td><td>${btn('invoice', i.id, 'عرض')}</td></tr>`), 'مفيش فواتير مطابقة');
PAGES.invoices = { title: 'الفواتير', render() {
  return `<div class="bar"><input class="grow" id="invQ" placeholder="رقم الفاتورة أو اسم العميل" value="${esc(invFilter.q)}" aria-label="بحث"><label>من تاريخ <input type="date" id="invFrom" value="${invFilter.from}"></label></div><section class="panel" id="invList">${invTable()}</section>`;
}, after() {
  $('#invQ').oninput = e => { invFilter.q = e.target.value; $('#invList').innerHTML = invTable(); };
  $('#invFrom').onchange = e => { invFilter.from = e.target.value; $('#invList').innerHTML = invTable(); };
} };

/* ===== المنتجات ===== */
let prodQ = '';
const prodTable = () => table(['الكود', 'المنتج', 'القسم', 'التكلفة', 'سعر البيع', 'الكمية', ''],
  db.products.filter(p => (p.name + p.sku + p.cat).toLowerCase().includes(prodQ.toLowerCase()))
    .map(p => `<tr><td>${esc(p.sku)}</td><td>${esc(p.name)}</td><td>${p.cat}</td><td>${money(p.cost)}</td><td>${money(p.price)}</td><td class="${qtyOf(p) ? '' : 'bad'}">${qtyOf(p)}</td><td>${btn('editProd', p.id, 'تعديل')} ${btn('delProd', p.id, 'حذف', 'danger')}</td></tr>`), 'مفيش منتجات. اضغط «منتج جديد» وضيف أول صنف.');
PAGES.products = { title: 'المنتجات', render() {
  return `<div class="bar"><input class="grow" id="prodQ" placeholder="ابحث بالاسم أو الكود أو القسم" value="${esc(prodQ)}" aria-label="بحث"><button class="btn gold" data-act="editProd" data-id="">منتج جديد</button></div><section class="panel" id="prodList">${prodTable()}</section>`;
}, after() { $('#prodQ').oninput = e => { prodQ = e.target.value; $('#prodList').innerHTML = prodTable(); }; } };
ACT.editProd = id => {
  const p = byId(db.products, id);
  const colors = p ? [...new Set(p.variants.map(v => v.color))] : ['أسود'];
  const sizes = p ? [...new Set(p.variants.map(v => v.size))] : ['S', 'M', 'L'];
  openModal(p ? 'تعديل منتج' : 'منتج جديد', `<form id="mForm" class="form">
    <label class="full">اسم المنتج<input name="name" required value="${esc(p?.name)}"></label>
    <label>القسم<select name="cat">${CATS.map(c => `<option ${p?.cat === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label>الشكل<select name="type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${p?.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
    <label>سعر التكلفة<input name="cost" type="number" min="0" step="any" required value="${p?.cost ?? ''}"></label>
    <label>سعر البيع<input name="price" type="number" min="0" step="any" required value="${p?.price ?? ''}"></label>
    <label class="full">المقاسات (افصل بفاصلة)<input name="sizes" required value="${esc(sizes.join('، '))}"></label>
    <label class="full">الألوان<select name="colors" multiple size="5">${Object.keys(COLORS).map(c => `<option ${colors.includes(c) ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
    <label class="full">الكمية لكل لون ومقاس جديد<input name="qty" type="number" min="0" value="${p ? 0 : 5}" required></label>
    <button class="btn gold full">حفظ المنتج</button></form>`, data => {
    const cs = [...document.querySelector('#mForm [name=colors]').selectedOptions].map(o => o.value);
    const ss = [...new Set(data.sizes.split(/[,،]/).map(s => s.trim()).filter(Boolean))];
    if (!cs.length || !ss.length) { toast('اختار لون ومقاس واحد على الأقل'); return false; }
    const variants = cs.flatMap(color => ss.map(size => p?.variants.find(v => v.color === color && v.size === size) || { color, size, qty: Math.floor(+data.qty) }));
    const rec = { name: data.name.trim(), cat: data.cat, type: data.type, cost: +data.cost, price: +data.price, variants };
    cart = [];
    if (p) Object.assign(p, rec); else db.products.push({ id: uid(), sku: 'KH-' + uid().slice(-5).toUpperCase(), ...rec });
    toast('اتحفظ المنتج');
  });
};
ACT.delProd = id => confirmBox('حذف المنتج؟ الفواتير القديمة هتفضل زي ما هي.', () => { db.products = db.products.filter(p => p.id !== id); cart = []; toast('اتحذف المنتج'); });

/* ===== المخزون ===== */
let lowOnly = true;
PAGES.stock = { title: 'المخزون', render() {
  const all = db.products.flatMap(p => p.variants.map((v, i) => ({ p, v, i })));
  const list = lowOnly ? lowItems() : all;
  return tags([['إجمالي القطع', sum(all, x => x.v.qty)], ['قيمة المخزون بالتكلفة', money(sum(all, x => x.v.qty * x.p.cost))], ['قيمته بسعر البيع', money(sum(all, x => x.v.qty * x.p.price))]])
    + `<div class="bar"><button class="btn ${lowOnly ? '' : 'ghost'}" data-act="lowOnly" data-id="1">الناقص بس</button><button class="btn ${lowOnly ? 'ghost' : ''}" data-act="lowOnly" data-id="">كل المخزون</button></div>
    <section class="panel">${table(['المنتج', 'اللون', 'المقاس', 'الكمية', ''], list.map(({ p, v, i }) => `<tr><td>${esc(p.name)}</td><td>${dot(v.color)}</td><td>${esc(v.size)}</td><td class="${v.qty <= db.settings.low ? 'bad' : ''}">${v.qty}</td><td>${btn('restock', p.id + ':' + i, 'إضافة كمية')}</td></tr>`), 'المخزون كله تمام')}</section>
    <section class="panel" style="margin-top:16px"><h2>سجل التوريد</h2>${table(['التاريخ', 'المنتج', 'الكمية', 'المورد', 'التكلفة'], db.moves.slice(-10).reverse().map(m => `<tr><td>${m.date}</td><td>${esc(m.name)}</td><td>+${m.qty}</td><td>${esc(byId(db.suppliers, m.sid)?.name || '—')}</td><td>${money(m.cost)}</td></tr>`), 'لسه مفيش توريدات مسجلة')}</section>`;
} };
ACT.lowOnly = v => { lowOnly = !!v; render(); };
ACT.restock = key => {
  const [pid, i] = key.split(':'), p = byId(db.products, pid), v = p.variants[i];
  formModal(`توريد: ${p.name} (${v.color} ${v.size})`, [['qty', 'الكمية', 'number', 10], ['sid', 'المورد', 'select', '', [['', 'بدون مورد'], ...db.suppliers.map(s => [s.id, s.name])]], ['credit', 'الدفع', 'select', 'cash', [['cash', 'مدفوع'], ['later', 'آجل على حساب المورد']]]], d => {
    const qty = Math.floor(+d.qty);
    if (qty < 1) { toast('اكتب كمية أكبر من صفر'); return false; }
    if (d.credit === 'later' && !d.sid) { toast('اختار المورد للشراء الآجل'); return false; }
    v.qty += qty; if (d.credit === 'later') byId(db.suppliers, d.sid).balance += qty * p.cost;
    db.moves.push({ date: daysAgo(0), name: `${p.name} (${v.color} ${v.size})`, qty, sid: d.sid, cost: qty * p.cost });
    toast('اتضافت الكمية');
  });
};

/* ===== العملاء / الموردين / الموظفين ===== */
const del = (key, id, msg) => confirmBox(msg, () => { db[key] = db[key].filter(x => x.id !== id); toast('تم الحذف'); });
function person(key, id, title, fields) {
  const r = byId(db[key], id);
  formModal(r ? 'تعديل ' + title : 'إضافة ' + title, fields.map(([n, l, t = 'text', opts]) => [n, l, t, r ? r[n] : (t === 'number' ? 0 : ''), opts]), d => {
    fields.forEach(([n, , t]) => { if (t === 'number') d[n] = +d[n]; });
    if (r) Object.assign(r, d); else db[key].push({ id: uid(), points: 0, ...d });
    toast('تم الحفظ');
  });
}
const addBar = (act, text) => `<div class="bar"><button class="btn gold" data-act="${act}" data-id="">${text}</button></div>`;
PAGES.customers = { title: 'العملاء', render() {
  return addBar('editCust', 'عميل جديد') + `<section class="panel">${table(['الاسم', 'الموبايل', 'عدد الفواتير', 'إجمالي مشترياته', 'النقاط', ''], db.customers.map(c => { const inv = valid().filter(i => i.customer === c.id);
    return `<tr><td>${esc(c.name)}</td><td dir="ltr">${esc(c.phone)}</td><td>${inv.length}</td><td>${money(sum(inv, i => i.total))}</td><td>${c.points}</td><td>${btn('editCust', c.id, 'تعديل')} ${btn('delCust', c.id, 'حذف', 'danger')}</td></tr>`; }))}</section>`;
} };
ACT.editCust = id => person('customers', id, 'عميل', [['name', 'الاسم'], ['phone', 'الموبايل', 'tel']]);
ACT.delCust = id => del('customers', id, 'حذف العميل؟');

PAGES.suppliers = { title: 'الموردين', render() {
  return tags([['إجمالي المستحق للموردين', money(sum(db.suppliers, s => s.balance))]]) + addBar('editSup', 'مورد جديد') + `<section class="panel">${table(['المورد', 'الموبايل', 'المستحق له', ''], db.suppliers.map(s => `<tr><td>${esc(s.name)}</td><td dir="ltr">${esc(s.phone)}</td><td class="${s.balance ? 'bad' : 'ok'}">${money(s.balance)}</td><td>${s.balance ? btn('paySup', s.id, 'سداد', 'gold') : ''} ${btn('editSup', s.id, 'تعديل')} ${btn('delSup', s.id, 'حذف', 'danger')}</td></tr>`))}</section>`;
} };
ACT.editSup = id => person('suppliers', id, 'مورد', [['name', 'اسم المورد'], ['phone', 'الموبايل', 'tel'], ['balance', 'المستحق له', 'number']]);
ACT.delSup = id => del('suppliers', id, 'حذف المورد؟');
ACT.paySup = id => { const s = byId(db.suppliers, id);
  formModal('سداد: ' + s.name, [['amount', 'المبلغ', 'number', s.balance]], d => {
    const a = +d.amount; if (a <= 0 || a > s.balance) { toast('المبلغ لازم يكون بين 1 و ' + s.balance); return false; }
    s.balance = num(s.balance - a); toast('اتسجل السداد');
  }); };

PAGES.staff = { title: 'الموظفين', render() {
  const month = since(valid(), daysAgo(29));
  return addBar('editEmp', 'موظف جديد') + `<section class="panel">${table(['الاسم', 'الوظيفة', 'الموبايل', 'المرتب', 'مبيعاته (30 يوم)', ''], db.employees.map(e => `<tr><td>${esc(e.name)}</td><td>${esc(e.role)}</td><td dir="ltr">${esc(e.phone)}</td><td>${money(e.salary)}</td><td>${money(sum(month.filter(i => i.employee === e.id), i => i.total))}</td><td>${btn('editEmp', e.id, 'تعديل')} ${btn('delEmp', e.id, 'حذف', 'danger')}</td></tr>`))}</section>`;
} };
ACT.editEmp = id => person('employees', id, 'موظف', [['name', 'الاسم'], ['role', 'الوظيفة', 'select', [['مدير', 'مدير'], ['كاشير', 'كاشير'], ['بائع', 'بائع']]], ['phone', 'الموبايل', 'tel'], ['salary', 'المرتب', 'number']]);
ACT.delEmp = id => { if (db.employees.length < 2) return toast('لازم يفضل موظف واحد على الأقل');
  confirmBox('حذف الموظف؟', () => { db.employees = db.employees.filter(e => e.id !== id); if (db.cashier === id) db.cashier = db.employees[0].id; }); };

/* ===== المصروفات ===== */
const EXP = ['إيجار', 'كهرباء ومياه', 'مرتبات', 'دعاية', 'نقل', 'أخرى'];
PAGES.expenses = { title: 'المصروفات', render() {
  return tags([['مصروفات آخر 30 يوم', money(sum(since(db.expenses, daysAgo(29)), x => x.amount))]]) + addBar('addExp', 'مصروف جديد') + `<section class="panel">${table(['التاريخ', 'البند', 'البيان', 'المبلغ', ''], [...db.expenses].sort((a, b) => b.date.localeCompare(a.date)).map(x => `<tr><td>${x.date}</td><td>${esc(x.cat)}</td><td>${esc(x.note)}</td><td>${money(x.amount)}</td><td>${btn('delExp', x.id, 'حذف', 'danger')}</td></tr>`))}</section>`;
} };
ACT.addExp = () => formModal('مصروف جديد', [['date', 'التاريخ', 'date', daysAgo(0)], ['cat', 'البند', 'select', EXP[0], EXP.map(c => [c, c])], ['note', 'البيان'], ['amount', 'المبلغ', 'number']], d => { db.expenses.push({ ...d, id: uid(), amount: +d.amount }); toast('اتسجل المصروف'); });
ACT.delExp = id => del('expenses', id, 'حذف المصروف؟');

/* ===== التقارير ===== */
let period = 30;
function reportData() {
  const from = daysAgo(period - 1), inv = since(valid(), from), exp = since(db.expenses, from);
  const sales = sum(inv, netSales), cost = sum(inv, i => sum(i.items, x => x.cost * x.qty)), spent = sum(exp, x => x.amount);
  return { inv, rows: [['صافي المبيعات (بدون ضريبة)', sales], ['تكلفة البضاعة المباعة', cost], ['مجمل الربح', sales - cost], ['المصروفات', spent], ['صافي الربح', sales - cost - spent]] };
}
PAGES.reports = { title: 'التقارير', render() {
  const { inv, rows } = reportData(), items = inv.flatMap(i => i.items);
  return `<div class="bar">${[[1, 'النهارده'], [7, '7 أيام'], [30, '30 يوم'], [365, 'سنة']].map(([n, t]) => `<button class="btn ${period === n ? '' : 'ghost'}" data-act="period" data-id="${n}">${t}</button>`).join('')}<button class="btn ghost" data-act="csv">نسخ التقرير لإكسل</button></div>`
    + tags(rows.map(([l, v]) => [l, `<span class="${v < 0 ? 'bad' : ''}">${money(v)}</span>`]))
    + `<section class="panel" style="margin-bottom:16px"><h2>المبيعات اليومية (آخر 30 يوم)</h2>${dayChart(30)}</section>
    <div class="grid g2"><section class="panel"><h2>حسب القسم (قبل الخصم)</h2>${hbars(group(items, x => x.cat, x => x.qty * x.price))}</section><section class="panel"><h2>حسب طريقة الدفع</h2>${hbars(group(inv, i => i.pay, i => i.total))}</section></div>`;
} };
ACT.period = n => { period = +n; render(); };
function copyText(text, done) {
  const fallback = () => openModal('انسخ النص', `<textarea rows="12" readonly>${esc(text)}</textarea>`);
  navigator.clipboard ? navigator.clipboard.writeText(text).then(() => toast(done), fallback) : fallback();
}
ACT.csv = () => copyText(reportData().rows.map(([l, v]) => l + '\t' + num(v)).join('\n'), 'اتنسخ، الصقه في إكسل');

/* ===== الإعدادات ===== */
PAGES.prefs = { title: 'الإعدادات', render() {
  const s = db.settings;
  return `<div class="grid g2"><section class="panel"><h2>بيانات المحل</h2><form id="setForm" class="form">
    <label class="full">اسم المحل<input name="shop" required value="${esc(s.shop)}"></label><label>الموبايل<input name="phone" value="${esc(s.phone)}"></label><label>العنوان<input name="address" value="${esc(s.address)}"></label>
    <label>الضريبة %<input name="tax" type="number" min="0" max="100" step="any" value="${s.tax}"></label><label>حد تنبيه المخزون<input name="low" type="number" min="0" value="${s.low}"></label>
    <button class="btn gold full">حفظ الإعدادات</button></form></section>
    <section class="panel"><h2>النسخ الاحتياطي</h2><p class="muted">البيانات محفوظة في المتصفح ده بس. خد نسخة كل فترة.</p>
    <div class="bar"><button class="btn" data-act="backup">نسخ البيانات</button>${framed ? '' : '<button class="btn" data-act="download">تحميل ملف</button>'}</div>
    <label>استرجاع من ملف <input type="file" id="restore" accept=".json,.txt"></label>
    <h3 style="margin-top:18px">بداية جديدة</h3><div class="bar"><button class="btn danger" data-act="wipe">مسح البيانات التجريبية</button><button class="btn ghost" data-act="demo">رجوع البيانات التجريبية</button></div></section></div>`;
}, after() {
  $('#setForm').onsubmit = e => { const d = Object.fromEntries(new FormData(e.target)); d.tax = Math.min(100, Math.max(0, +d.tax)); d.low = Math.max(0, +d.low); Object.assign(db.settings, d); save(); render(); toast('اتحفظت الإعدادات'); };
  $('#restore').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => {
    let d; try { d = JSON.parse(t); } catch (err) { d = null; }
    if (!validDb(d) || !d.employees.length) return toast('الملف ده مش نسخة احتياطية صحيحة');
    confirmBox('استبدال كل البيانات الحالية بالنسخة دي؟', () => { db = d; cart = []; toast('تم الاسترجاع'); });
  }); };
} };
ACT.backup = () => copyText(JSON.stringify(db), 'اتنسخت، احفظها في ملف json');
ACT.download = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(db)], { type: 'application/json' })); a.download = 'backup-' + daysAgo(0) + '.json'; a.click(); URL.revokeObjectURL(a.href); };
const reset = (make, msg) => () => confirmBox(msg, () => { const s = db.settings; db = make(); db.settings = s; cart = []; sale.customer = ''; toast('تم'); });
ACT.wipe = reset(emptyDb, 'مسح كل المنتجات والفواتير والعملاء والموردين والمصروفات؟');
ACT.demo = reset(seed, 'استبدال بياناتك الحالية بالبيانات التجريبية؟');

render();
