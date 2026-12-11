/* البيانات: التخزين + البيانات التجريبية */
const KEY = 'khayt-shop-v1';
const CATS = ['رجالي', 'حريمي', 'أطفالي', 'إكسسوارات'];
const TYPES = { tshirt: 'تيشيرت', shirt: 'قميص', pants: 'بنطلون', dress: 'فستان', jacket: 'جاكيت', bag: 'شنطة / إكسسوار' };
const COLORS = { 'أسود': '#222222', 'أبيض': '#f7f7f4', 'كحلي': '#24356b', 'أحمر': '#c13b45', 'بيج': '#d8c3a0', 'زيتي': '#67754a', 'رمادي': '#9aa0aa', 'وردي': '#e39ab0' };

const iso = d => { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

function seed() {
  let r = 7; const rnd = n => (r = (r * 48271) % 2147483647) % n;
  const mk = (id, name, cat, type, cost, price, colors, sizes) => ({
    id, sku: 'KH-' + (100 + +id.slice(1)), name, cat, type, cost, price,
    variants: colors.flatMap(c => sizes.map(s => ({ color: c, size: s, qty: rnd(11) + 1 })))
  });
  const S = ['S', 'M', 'L', 'XL'];
  const products = [
    mk('p1', 'تيشيرت قطن سادة', 'رجالي', 'tshirt', 120, 220, ['أسود', 'أبيض', 'كحلي'], S),
    mk('p2', 'قميص أكسفورد', 'رجالي', 'shirt', 230, 420, ['أبيض', 'كحلي'], S),
    mk('p3', 'بنطلون جينز سليم', 'رجالي', 'pants', 300, 550, ['كحلي', 'أسود'], ['30', '32', '34', '36']),
    mk('p4', 'جاكيت شتوي مبطن', 'رجالي', 'jacket', 620, 1100, ['زيتي', 'أسود'], ['M', 'L', 'XL']),
    mk('p5', 'فستان صيفي', 'حريمي', 'dress', 340, 650, ['أحمر', 'بيج', 'أسود'], ['S', 'M', 'L']),
    mk('p6', 'بلوزة شيفون', 'حريمي', 'shirt', 180, 340, ['وردي', 'أبيض'], ['S', 'M', 'L']),
    mk('p7', 'بنطلون واسع', 'حريمي', 'pants', 240, 450, ['بيج', 'أسود'], ['S', 'M', 'L']),
    mk('p8', 'تيشيرت أطفال', 'أطفالي', 'tshirt', 70, 140, ['أحمر', 'رمادي'], ['4', '6', '8', '10']),
    mk('p9', 'فستان بناتي', 'أطفالي', 'dress', 190, 360, ['وردي', 'أبيض'], ['4', '6', '8']),
    mk('p10', 'شنطة يد جلد', 'إكسسوارات', 'bag', 260, 520, ['أسود', 'بيج'], ['مقاس واحد'])
  ];
  products[3].variants[0].qty = 0; products[1].variants[2].qty = 2;

  const customers = ['أحمد سمير', 'منى عادل', 'كريم حسن', 'سارة محمود', 'ياسمين طارق', 'محمد فؤاد']
    .map((name, i) => ({ id: 'c' + i, name, phone: '0100000000' + i, points: 0 }));
  const employees = [
    { id: 'e1', name: 'مصطفى', role: 'مدير', salary: 9000, phone: '01100000001' },
    { id: 'e2', name: 'هبة', role: 'كاشير', salary: 6000, phone: '01100000002' },
    { id: 'e3', name: 'عمرو', role: 'بائع', salary: 5500, phone: '01100000003' }
  ];
  const suppliers = [
    { id: 's1', name: 'مصنع النيل للنسيج', phone: '01200000001', balance: 12500 },
    { id: 's2', name: 'العتبة للجملة', phone: '01200000002', balance: 4300 }
  ];

  const invoices = []; let no = 1000;
  for (let day = 29; day >= 0; day--) {
    for (let k = rnd(4) + 1; k > 0; k--) {
      const items = [];
      for (let j = rnd(3) + 1; j > 0; j--) {
        const p = products[rnd(products.length)], v = p.variants[rnd(p.variants.length)];
        items.push({ pid: p.id, name: p.name, cat: p.cat, color: v.color, size: v.size, qty: rnd(2) + 1, price: p.price, cost: p.cost });
      }
      const total = items.reduce((s, i) => s + i.qty * i.price, 0);
      const c = rnd(3) ? customers[rnd(customers.length)] : null;
      if (c) c.points += Math.floor(total / 100);
      invoices.push({ id: 'i' + no, no: ++no, date: daysAgo(day), items, discount: 0, tax: 0, total,
        pay: ['كاش', 'كاش', 'فيزا', 'محفظة'][rnd(4)], customer: c ? c.id : '', employee: employees[rnd(3)].id, returned: false });
    }
  }
  const expenses = [
    { id: 'x1', date: daysAgo(20), cat: 'إيجار', note: 'إيجار المحل', amount: 7000 },
    { id: 'x2', date: daysAgo(12), cat: 'كهرباء ومياه', note: 'فاتورة الكهرباء', amount: 950 },
    { id: 'x3', date: daysAgo(4), cat: 'دعاية', note: 'إعلانات', amount: 1200 }
  ];
  return { settings: { shop: 'محل خيط للملابس', phone: '01000000000', address: 'شارع التحرير، القاهرة', tax: 0, low: 3, theme: '' },
    cashier: 'e2', nextNo: no + 1, products, customers, employees, suppliers, invoices, expenses, moves: [] };
}

function emptyDb() {
  const d = seed();
  return { ...d, nextNo: 1001, products: [], customers: [], suppliers: [], invoices: [], expenses: [], moves: [] };
}

function validDb(d) {
  return d && d.settings && ['products', 'customers', 'employees', 'suppliers', 'invoices', 'expenses', 'moves'].every(k => Array.isArray(d[k]));
}

function loadDb() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (validDb(d)) return d; } catch (e) { /* التخزين غير متاح */ }
  return seed();
}
