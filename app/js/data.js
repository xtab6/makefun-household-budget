// Lumbung — data layer.
// One job: hold the household's seed data, load/save it in localStorage,
// and answer the small questions the views ask (totals per month, per
// category, bills due, goal progress). No DOM work lives here.

export const STORE_KEY = 'lumbung-budget-v1';

// Categories in display order, each with its chart colour.
export const CATEGORIES = [
  { id: 'pemasukan', name: 'Pemasukan', color: '#2e7d4f' },
  { id: 'belanja', name: 'Belanja Harian', color: '#e8a13a' },
  { id: 'tagihan', name: 'Tagihan & Utilitas', color: '#3f6fb5' },
  { id: 'transportasi', name: 'Transportasi', color: '#7a5fb0' },
  { id: 'pendidikan', name: 'Pendidikan', color: '#c25e7a' },
  { id: 'kesehatan', name: 'Kesehatan', color: '#3aa79a' },
  { id: 'hiburan', name: 'Hiburan', color: '#d97b2f' },
  { id: 'makan-luar', name: 'Makan di Luar', color: '#8a6d3b' },
  { id: 'lainnya', name: 'Lainnya', color: '#8a94a6' },
];

export const EXPENSE_CATEGORIES = CATEGORIES.filter((c) => c.id !== 'pemasukan');

export function categoryName(id) {
  const found = CATEGORIES.find((c) => c.id === id);
  return found ? found.name : id;
}

export function categoryColor(id) {
  const found = CATEGORIES.find((c) => c.id === id);
  return found ? found.color : '#8a94a6';
}

// Seed: Keluarga Mahendra, November 2026. A two-income household in
// Yogyakarta: Andi (karyawan) and Sari (katering rumahan), two children.
function seedTransactions() {
  const t = (id, date, desc, cat, type, amount) => ({ id, date, desc, cat, type, amount });
  return [
    t('t01', '2026-11-01', 'Gaji Andi (karyawan)', 'pemasukan', 'in', 12500000),
    t('t02', '2026-11-02', 'Belanja pasar minggu 1', 'belanja', 'out', 486000),
    t('t03', '2026-11-03', 'Bensin motor', 'transportasi', 'out', 120000),
    t('t04', '2026-11-03', 'Katering Sari — pesanan arisan', 'pemasukan', 'in', 1650000),
    t('t05', '2026-11-04', 'Listrik PLN', 'tagihan', 'out', 642000),
    t('t06', '2026-11-05', 'SPP sekolah Nadia', 'pendidikan', 'out', 1200000),
    t('t07', '2026-11-06', 'Makan di luar — warung soto', 'makan-luar', 'out', 185000),
    t('t08', '2026-11-07', 'Belanja bulanan supermarket', 'belanja', 'out', 892000),
    t('t09', '2026-11-08', 'Langganan streaming', 'hiburan', 'out', 149000),
    t('t10', '2026-11-09', 'Pulsa & kuota keluarga', 'tagihan', 'out', 300000),
    t('t11', '2026-11-10', 'Internet rumah', 'tagihan', 'out', 389000),
    t('t12', '2026-11-11', 'Apotek — vitamin & obat', 'kesehatan', 'out', 175000),
    t('t13', '2026-11-12', 'Transportasi online', 'transportasi', 'out', 96000),
    t('t14', '2026-11-13', 'Jajan anak sekolah', 'lainnya', 'out', 125000),
    t('t15', '2026-11-14', 'Makan malam keluarga', 'makan-luar', 'out', 342000),
    t('t16', '2026-11-15', 'Air PDAM', 'tagihan', 'out', 185000),
    t('t17', '2026-11-15', 'Katering Sari — pesanan kantor', 'pemasukan', 'in', 1100000),
    t('t18', '2026-11-16', 'Belanja pasar minggu 2', 'belanja', 'out', 412000),
    t('t19', '2026-11-17', 'Bensin motor', 'transportasi', 'out', 118000),
    t('t20', '2026-11-18', 'Iuran RT/RW', 'lainnya', 'out', 150000),
    t('t21', '2026-11-19', 'Kursus renang Bimo', 'pendidikan', 'out', 350000),
    t('t22', '2026-11-20', 'Bioskop keluarga', 'hiburan', 'out', 268000),
    t('t23', '2026-11-21', 'Peralatan dapur — panci baru', 'belanja', 'out', 425000),
    t('t24', '2026-11-22', 'Laundry kiloan', 'lainnya', 'out', 180000),
    t('t25', '2026-11-23', 'Makan di luar — ayam geprek', 'makan-luar', 'out', 156000),
    t('t26', '2026-11-24', 'Belanja pasar minggu 3', 'belanja', 'out', 398000),
    t('t27', '2026-11-25', 'Bensin motor', 'transportasi', 'out', 122000),
    t('t28', '2026-11-26', 'Sedekah & donasi', 'lainnya', 'out', 200000),
  ];
}

function seedState() {
  return {
    household: { name: 'Keluarga Mahendra', city: 'Yogyakarta', members: 4 },
    month: '2026-11',
    transactions: seedTransactions(),
    budgets: {
      belanja: 2500000,
      tagihan: 1850000,
      transportasi: 900000,
      pendidikan: 1600000,
      kesehatan: 500000,
      hiburan: 500000,
      'makan-luar': 900000,
      lainnya: 700000,
    },
    bills: [
      { id: 'b1', name: 'Listrik PLN', amount: 642000, due: '2026-11-20', paid: true, paidOn: '2026-11-04' },
      { id: 'b2', name: 'Air PDAM', amount: 185000, due: '2026-11-15', paid: true, paidOn: '2026-11-15' },
      { id: 'b3', name: 'Internet rumah', amount: 389000, due: '2026-11-10', paid: true, paidOn: '2026-11-10' },
      { id: 'b4', name: 'BPJS Kesehatan', amount: 350000, due: '2026-12-05', paid: false, paidOn: null },
      { id: 'b5', name: 'SPP sekolah Nadia', amount: 1200000, due: '2026-11-05', paid: true, paidOn: '2026-11-05' },
      { id: 'b6', name: 'Iuran RT/RW', amount: 150000, due: '2026-11-28', paid: false, paidOn: null },
      { id: 'b7', name: 'Langganan streaming', amount: 149000, due: '2026-11-12', paid: true, paidOn: '2026-11-08' },
      { id: 'b8', name: 'Asuransi keluarga', amount: 525000, due: '2026-11-25', paid: false, paidOn: null },
    ],
    goals: [
      { id: 'g1', name: 'Dana darurat', saved: 12400000, target: 20000000, note: 'Enam bulan pengeluaran pokok' },
      { id: 'g2', name: 'Liburan ke Yogyakarta', saved: 3850000, target: 6500000, note: 'Berangkat Desember, naik kereta' },
      { id: 'g3', name: 'DP motor baru', saved: 2100000, target: 8000000, note: 'Ganti motor lama yang sering mogok' },
      { id: 'g4', name: 'Pendidikan anak', saved: 9750000, target: 30000000, note: 'Tabungan jangka panjang Nadia & Bimo' },
    ],
    // Closed months, for the six-month trend chart. November is live
    // and always computed from the transactions above.
    history: [
      { month: '2026-06', income: 14800000, expense: 9120000 },
      { month: '2026-07', income: 15050000, expense: 8640000 },
      { month: '2026-08', income: 14900000, expense: 9480000 },
      { month: '2026-09', income: 15250000, expense: 8910000 },
      { month: '2026-10', income: 15250000, expense: 9230000 },
    ],
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.transactions)) return parsed;
    }
  } catch (err) {
    // A corrupt store falls back to the seed rather than a blank page.
  }
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

export function saveState(state) {
  localStorage.setItem(STORE_KEY, JSON.stringify(state));
}

export function resetState() {
  const fresh = seedState();
  saveState(fresh);
  return fresh;
}

export function newId(prefix, state) {
  const n = state.transactions.length + state.bills.length + state.goals.length + 1;
  return prefix + Date.now().toString(36) + n.toString(36);
}

// --- Derived figures -------------------------------------------------------

export function monthOf(dateStr) {
  return dateStr.slice(0, 7);
}

export function monthTransactions(state, month) {
  return state.transactions.filter((t) => monthOf(t.date) === month);
}

export function monthTotals(state, month) {
  let income = 0;
  let expense = 0;
  for (const t of monthTransactions(state, month)) {
    if (t.type === 'in') income += t.amount;
    else expense += t.amount;
  }
  return { income, expense, left: income - expense };
}

export function spentByCategory(state, month) {
  const spent = {};
  for (const c of EXPENSE_CATEGORIES) spent[c.id] = 0;
  for (const t of monthTransactions(state, month)) {
    if (t.type === 'out' && spent[t.cat] !== undefined) spent[t.cat] += t.amount;
  }
  return spent;
}

export function unpaidBills(state) {
  return state.bills.filter((b) => !b.paid);
}

export function unpaidBillsTotal(state) {
  return unpaidBills(state).reduce((sum, b) => sum + b.amount, 0);
}

export function goalsTotal(state) {
  return state.goals.reduce((sum, g) => sum + g.saved, 0);
}

// --- Formatting ------------------------------------------------------------

export function rupiah(n) {
  return 'Rp ' + Number(n || 0).toLocaleString('id-ID');
}

export function shortRupiah(n) {
  if (n >= 1000000) return 'Rp ' + (n / 1000000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' jt';
  if (n >= 1000) return 'Rp ' + Math.round(n / 1000) + ' rb';
  return rupiah(n);
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

export function monthLabel(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  return MONTH_NAMES[m - 1] + ' ' + y;
}

export function dateLabel(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return d + ' ' + MONTH_NAMES[m - 1] + ' ' + y;
}

export function prevMonth(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

export function nextMonth(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  const d = new Date(y, m, 1);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
}

export function clampMonth(monthStr) {
  // The household's books start in June 2026; never page before that.
  return monthStr < '2026-06' ? '2026-06' : monthStr;
}

export function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
