/* الأساسيات: أدوات مشتركة، التنقل، النوافذ */
let db = loadDb();
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Math.round(n * 100) / 100;
const money = n => num(n).toLocaleString('en-US') + ' ج.م';
const byId = (list, id) => list.find(x => x.id === id);
const sum = (list, f) => list.reduce((s, x) => s + f(x), 0);
/* داخل إطار العرض: الطباعة والتحميل غير مسموحين */
const framed = window.self !== window.top;

let storageWarned = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch (e) { if (!storageWarned) { storageWarned = true; toast('المتصفح لا يسمح بالحفظ، التعديلات ستضيع عند إغلاق الصفحة'); } }
}

let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

/* النوافذ المنبثقة */
let onSubmit = null;
function openModal(title, html, submit) {
  $('#mTitle').textContent = title; $('#mBody').innerHTML = html; $('#modal').hidden = false; onSubmit = submit || null;
  const f = $('#mBody input, #mBody select'); if (f) f.focus();
}
function closeModal() { $('#modal').hidden = true; $('#mBody').innerHTML = ''; onSubmit = null; }
function confirmBox(msg, yes) {
  openModal('تأكيد', `<form id="mForm"><p>${esc(msg)}</p><div class="bar" style="margin-top:14px"><button class="btn danger">نعم، نفّذ</button><button type="button" class="btn ghost" data-act="close">إلغاء</button></div></form>`, () => { yes(); });
}
/* نموذج عام: fields = [الاسم, العنوان, النوع, القيمة, الخيارات] */
function formModal(title, fields, submit) {
  const html = fields.map(([name, label, type = 'text', value = '', opts]) => {
    const control = type === 'select'
      ? `<select name="${name}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`
      : `<input name="${name}" type="${type}" value="${esc(value)}" ${type === 'number' ? 'min="0" step="any"' : ''} required>`;
    return `<label>${label}${control}</label>`;
  }).join('');
  openModal(title, `<form id="mForm" class="form">${html}<button class="btn gold full">حفظ</button></form>`, submit);
}

/* التنقل */
const PAGES = {}; // كل صفحة: { title, render(), after?() }
const ORDER = ['home', 'pos', 'products', 'stock', 'invoices', 'customers', 'suppliers', 'staff', 'expenses', 'reports', 'prefs'];
const current = () => { const h = location.hash.slice(1); return ORDER.includes(h) ? h : 'home'; };
const lowItems = () => db.products.flatMap(p => p.variants.map((v, i) => ({ p, v, i }))).filter(x => x.v.qty <= db.settings.low);

function render() {
  const id = current(), page = PAGES[id], low = lowItems().length;
  $('#nav').innerHTML = ORDER.map(k => `<a href="#${k}" ${k === id ? 'aria-current="page"' : ''}>${PAGES[k].title}${k === 'stock' && low ? `<span class="badge">${low}</span>` : ''}</a>`).join('');
  $('#title').textContent = page.title;
  $('#shopName').textContent = db.settings.shop;
  $('#cashier').innerHTML = db.employees.map(e => `<option value="${e.id}" ${e.id === db.cashier ? 'selected' : ''}>${esc(e.name)}</option>`).join('');
  document.documentElement.dataset.theme = db.settings.theme;
  $('#view').innerHTML = page.render();
  if (page.after) page.after();
}

/* الأحداث: كل زر فيه data-act */
const ACT = { close: closeModal };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset.id, b);
  if (e.target.id === 'modal' || e.target.closest('#nav a') || e.target.id === 'scrim') { closeModal(); $('#side').classList.remove('open'); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  if (e.target.id !== 'mForm' || !onSubmit) return;
  const data = Object.fromEntries(new FormData(e.target));
  if (onSubmit(data) !== false) { closeModal(); save(); render(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeModal(); $('#side').classList.remove('open'); } });
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
$('#menuBtn').onclick = () => $('#side').classList.add('open');
$('#cashier').onchange = e => { db.cashier = e.target.value; save(); };
$('#themeBtn').onclick = () => {
  const dark = db.settings.theme ? db.settings.theme === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches;
  db.settings.theme = dark ? 'light' : 'dark'; save(); document.documentElement.dataset.theme = db.settings.theme;
};
