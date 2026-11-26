// Lumbung — views.
// One job: turn state into HTML for each page. Every page is a pure
// function of (state, ui) so the router can re-render after any action.
// All buttons and forms carry data-action attributes; app.js owns the
// behaviour, this file owns the markup.

import {
  CATEGORIES, EXPENSE_CATEGORIES, categoryName, categoryColor,
  monthTransactions, monthTotals, spentByCategory, unpaidBills,
  unpaidBillsTotal, goalsTotal, rupiah, shortRupiah, monthLabel,
  dateLabel, prevMonth, nextMonth, clampMonth, escapeHtml,
} from './data.js';
import { donutChart, barsChart, progressBar } from './charts.js';

function monthNav(month) {
  const prev = clampMonth(prevMonth(month));
  const next = nextMonth(month);
  const isCurrent = month === '2026-11';
  return '<div class="month-nav">'
    + '<button class="btn btn-ghost" data-action="month-prev" data-month="' + prev + '" aria-label="Bulan sebelumnya">&larr; ' + monthLabel(prev) + '</button>'
    + '<h2>' + monthLabel(month) + (isCurrent ? ' <span class="tag">Bulan berjalan</span>' : '') + '</h2>'
    + '<button class="btn btn-ghost" data-action="month-next" data-month="' + next + '" aria-label="Bulan berikutnya">' + monthLabel(next) + ' &rarr;</button>'
    + '</div>';
}

function statCard(label, value, sub, tone) {
  return '<article class="stat stat-' + tone + '"><p class="stat-label">' + label + '</p>'
    + '<p class="stat-value">' + value + '</p><p class="stat-sub">' + sub + '</p></article>';
}

function txRow(t, withActions) {
  const sign = t.type === 'in' ? '+' : '−';
  const cls = t.type === 'in' ? 'amt-in' : 'amt-out';
  const actions = withActions
    ? '<td class="row-actions"><button class="btn btn-mini" data-action="tx-edit" data-id="' + t.id + '">Ubah</button> '
      + '<button class="btn btn-mini btn-danger" data-action="tx-delete" data-id="' + t.id + '">Hapus</button></td>'
    : '';
  return '<tr><td>' + dateLabel(t.date) + '</td><td>' + escapeHtml(t.desc) + '</td>'
    + '<td><span class="chip" style="--chip:' + categoryColor(t.cat) + '">' + categoryName(t.cat) + '</span></td>'
    + '<td class="amt ' + cls + '">' + sign + ' ' + rupiah(t.amount) + '</td>' + actions + '</tr>';
}

function txTable(rows, withActions) {
  if (!rows.length) return '<p class="empty">Belum ada transaksi yang cocok. Tambah satu lewat formulir di bawah.</p>';
  return '<div class="table-wrap"><table class="tx-table"><thead><tr><th>Tanggal</th><th>Keterangan</th><th>Kategori</th><th class="amt">Jumlah</th>'
    + (withActions ? '<th>Aksi</th>' : '') + '</tr></thead><tbody>'
    + rows.map((t) => txRow(t, withActions)).join('') + '</tbody></table></div>';
}

// --- Dashboard ---------------------------------------------------------------

export function viewDashboard(state, ui) {
  const month = state.month;
  const totals = monthTotals(state, month);
  const spent = spentByCategory(state, month);
  const unpaid = unpaidBills(state);
  const donutParts = EXPENSE_CATEGORIES
    .map((c) => ({ label: c.name, value: spent[c.id], color: c.color }))
    .filter((p) => p.value > 0)
    .sort((a, b) => b.value - a.value);
  const topCat = donutParts[0];
  const history = state.history.map((h) => ({
    label: monthLabel(h.month).split(' ')[0].slice(0, 3),
    income: h.income, expense: h.expense,
  }));
  history.push({ label: 'Nov', income: totals.income, expense: totals.expense });
  const recent = monthTransactions(state, month)
    .slice()
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6);
  const savingRate = totals.income > 0 ? Math.round((totals.left / totals.income) * 100) : 0;

  const txCount = monthTransactions(state, month).length;
  return monthNav(month)
    + '<section class="stats">'
    + statCard('Pemasukan', rupiah(totals.income), 'Gaji + katering Sari', 'in')
    + statCard('Pengeluaran', rupiah(totals.expense), txCount + ' transaksi bulan ini', 'out')
    + statCard('Sisa', rupiah(totals.left), savingRate + '% dari pemasukan ditabung', 'left')
    + statCard('Tagihan belum lunas', rupiah(unpaidBillsTotal(state)), unpaid.length + ' tagihan menunggu', 'bill')
    + '</section>'
    + '<section class="grid-2">'
    + '<article class="card"><h3>Pengeluaran per kategori</h3>'
    + donutChart(donutParts)
    + '<ul class="legend-list">' + donutParts.map((p) => '<li><span class="swatch" style="background:' + p.color + '"></span>' + p.label + ' <strong>' + rupiah(p.value) + '</strong></li>').join('') + '</ul>'
    + (topCat ? '<p class="note">Kategori terbesar bulan ini: <strong>' + topCat.label + '</strong> — ' + rupiah(topCat.value) + '.</p>' : '')
    + '</article>'
    + '<article class="card"><h3>Enam bulan terakhir</h3>'
    + barsChart(history)
    + '<p class="note">November masih berjalan: pemasukan sudah masuk penuh, pengeluaran dihitung sampai 26 November.</p>'
    + '<p><a class="btn" href="#/laporan">Lihat laporan lengkap &rarr;</a></p>'
    + '</article></section>'
    + '<section class="grid-2">'
    + '<article class="card"><h3>Tagihan yang menunggu</h3>'
    + (unpaid.length
      ? '<ul class="bill-list">' + unpaid.map((b) => '<li><div><strong>' + escapeHtml(b.name) + '</strong><br><span class="muted">Jatuh tempo ' + dateLabel(b.due) + '</span></div><strong>' + rupiah(b.amount) + '</strong></li>').join('') + '</ul>'
      : '<p class="empty">Semua tagihan bulan ini sudah lunas. 🎉</p>')
    + '<p><a class="btn" href="#/tagihan">Kelola tagihan &rarr;</a></p></article>'
    + '<article class="card"><h3>Tujuan menabung</h3>'
    + '<ul class="goal-list">' + state.goals.slice(0, 3).map((g) => {
      const pct = Math.round((g.saved / g.target) * 100);
      return '<li><div class="goal-head"><strong>' + escapeHtml(g.name) + '</strong><span>' + pct + '%</span></div>'
        + progressBar(pct, pct >= 75 ? 'good' : 'mid')
        + '<p class="muted">' + rupiah(g.saved) + ' dari ' + rupiah(g.target) + '</p></li>';
    }).join('') + '</ul>'
    + '<p>Total terkumpul di semua tujuan: <strong>' + rupiah(goalsTotal(state)) + '</strong></p>'
    + '<p><a class="btn" href="#/tujuan">Lihat semua tujuan &rarr;</a></p></article>'
    + '</section>'
    + '<section class="card"><h3>Transaksi terbaru</h3>'
    + txTable(recent, false)
    + '<p><a class="btn" href="#/transaksi">Semua transaksi &rarr;</a></p></section>';
}

// --- Transactions ------------------------------------------------------------

export function viewTransactions(state, ui) {
  const month = state.month;
  let rows = monthTransactions(state, month).slice().sort((a, b) => (a.date < b.date ? 1 : -1));
  if (ui.filterCat && ui.filterCat !== 'semua') rows = rows.filter((t) => t.cat === ui.filterCat);
  if (ui.filterType && ui.filterType !== 'semua') rows = rows.filter((t) => t.type === ui.filterType);
  if (ui.search) {
    const q = ui.search.toLowerCase();
    rows = rows.filter((t) => t.desc.toLowerCase().includes(q));
  }
  const totals = monthTotals(state, month);
  const catOptions = ['<option value="semua">Semua kategori</option>']
    .concat(CATEGORIES.map((c) => '<option value="' + c.id + '"' + (ui.filterCat === c.id ? ' selected' : '') + '>' + c.name + '</option>')).join('');

  return monthNav(month)
    + '<section class="card"><h3>Tambah transaksi</h3>'
    + '<form id="tx-form" class="form-grid" data-form="tx">'
    + '<label>Tanggal<input type="date" name="date" value="2026-11-26" required></label>'
    + '<label>Keterangan<input type="text" name="desc" placeholder="cth. Belanja pasar" maxlength="80" required></label>'
    + '<label>Kategori<select name="cat">' + EXPENSE_CATEGORIES.map((c) => '<option value="' + c.id + '">' + c.name + '</option>').join('') + '<option value="pemasukan">Pemasukan</option></select></label>'
    + '<label>Jenis<select name="type"><option value="out">Pengeluaran</option><option value="in">Pemasukan</option></select></label>'
    + '<label>Jumlah (Rp)<input type="number" name="amount" min="1000" placeholder="150000" required></label>'
    + '<div class="form-actions"><button class="btn btn-primary" type="submit">Simpan transaksi</button></div>'
    + '</form><p class="note">Transaksi tersimpan di peramban ini (localStorage) dan ikut mengubah dashboard, anggaran, dan laporan.</p></section>'
    + '<section class="card"><h3>Daftar transaksi — ' + rows.length + ' baris</h3>'
    + '<div class="filters"><label>Cari <input type="search" id="tx-search" placeholder="Cari keterangan…" value="' + escapeHtml(ui.search || '') + '"></label>'
    + '<label>Kategori <select id="tx-cat">' + catOptions + '</select></label>'
    + '<label>Jenis <select id="tx-type"><option value="semua">Semua</option><option value="in"' + (ui.filterType === 'in' ? ' selected' : '') + '>Pemasukan</option><option value="out"' + (ui.filterType === 'out' ? ' selected' : '') + '>Pengeluaran</option></select></label>'
    + '<button class="btn btn-ghost" data-action="export-csv">Unduh CSV</button></div>'
    + txTable(rows, true)
    + '<p class="totals-line">Pemasukan <strong class="amt-in">' + rupiah(totals.income) + '</strong> · Pengeluaran <strong class="amt-out">' + rupiah(totals.expense) + '</strong> · Sisa <strong>' + rupiah(totals.left) + '</strong></p>'
    + '</section>';
}

// --- Budgets -----------------------------------------------------------------

export function viewBudgets(state, ui) {
  const month = state.month;
  const spent = spentByCategory(state, month);
  const totals = monthTotals(state, month);
  const totalBudget = Object.values(state.budgets).reduce((s, v) => s + v, 0);
  const rows = EXPENSE_CATEGORIES.map((c) => {
    const budget = state.budgets[c.id] || 0;
    const used = spent[c.id] || 0;
    const pct = budget > 0 ? (used / budget) * 100 : 0;
    const over = used > budget;
    return '<article class="budget-row"><div class="budget-head"><div><strong>' + c.name + '</strong><br>'
      + '<span class="muted">' + rupiah(used) + ' dari ' + rupiah(budget) + '</span></div>'
      + '<span class="' + (over ? 'over' : 'ok') + '">' + (over ? 'Lewat ' + rupiah(used - budget) : Math.round(pct) + '% terpakai') + '</span></div>'
      + progressBar(pct, over ? 'bad' : pct >= 85 ? 'warn' : 'good')
      + '<form class="budget-edit" data-form="budget" data-cat="' + c.id + '">'
      + '<label>Ubah anggaran <input type="number" name="amount" min="0" value="' + budget + '" aria-label="Anggaran ' + c.name + '"></label>'
      + '<button class="btn btn-mini" type="submit">Simpan</button></form></article>';
  }).join('');

  return monthNav(month)
    + '<section class="card"><h3>Anggaran ' + monthLabel(month) + '</h3>'
    + '<p>Total anggaran belanja: <strong>' + rupiah(totalBudget) + '</strong> dari pemasukan <strong>' + rupiah(totals.income) + '</strong>. '
    + 'Satu kategori sudah lewat batas — kurangi belanja minggu terakhir atau geser anggarannya.</p>'
    + '<div class="budget-grid">' + rows + '</div></section>'
    + '<section class="card"><h3>Cara keluarga ini menganggarkan</h3>'
    + '<p>Setiap awal bulan Andi dan Sari duduk bersama, menetapkan batas tiap kategori dari gaji dan katering, lalu mencatat setiap pengeluaran di halaman Transaksi. Kalau satu kategori lewat, mereka tidak menambah anggaran diam-diam — mereka memangkas kategori lain atau menunda belanja. Uang sisa otomatis masuk ke Dana Darurat di halaman Tujuan.</p></section>';
}

// --- Bills -------------------------------------------------------------------

export function viewBills(state, ui) {
  const sorted = state.bills.slice().sort((a, b) => (a.due < b.due ? -1 : 1));
  const unpaid = unpaidBills(state);
  const paid = state.bills.filter((b) => b.paid);
  const row = (b) => '<tr><td><strong>' + escapeHtml(b.name) + '</strong></td><td>' + rupiah(b.amount) + '</td>'
    + '<td>' + dateLabel(b.due) + '</td>'
    + '<td>' + (b.paid
      ? '<span class="ok">Lunas ' + dateLabel(b.paidOn) + '</span>'
      : '<span class="over">Belum lunas</span>') + '</td>'
    + '<td>' + (b.paid
      ? '<button class="btn btn-mini btn-ghost" data-action="bill-unpay" data-id="' + b.id + '">Batalkan lunas</button>'
      : '<button class="btn btn-mini btn-primary" data-action="bill-pay" data-id="' + b.id + '">Tandai lunas</button>') + '</td></tr>';
  return '<section class="card"><h3>Tagihan rutin</h3>'
    + '<p><strong>' + unpaid.length + ' tagihan belum lunas</strong> senilai <strong>' + rupiah(unpaidBillsTotal(state)) + '</strong>. '
    + paid.length + ' tagihan sudah lunas bulan ini.</p>'
    + '<div class="table-wrap"><table class="tx-table"><thead><tr><th>Tagihan</th><th class="amt">Jumlah</th><th>Jatuh tempo</th><th>Status</th><th>Aksi</th></tr></thead>'
    + '<tbody>' + sorted.map(row).join('') + '</tbody></table></div></section>'
    + '<section class="card"><h3>Tambah tagihan rutin</h3>'
    + '<form class="form-grid" data-form="bill">'
    + '<label>Nama tagihan<input type="text" name="name" placeholder="cth. Langganan air galon" maxlength="60" required></label>'
    + '<label>Jumlah (Rp)<input type="number" name="amount" min="1000" placeholder="75000" required></label>'
    + '<label>Jatuh tempo<input type="date" name="due" value="2026-12-10" required></label>'
    + '<div class="form-actions"><button class="btn btn-primary" type="submit">Simpan tagihan</button></div>'
    + '</form></section>';
}

// --- Goals -------------------------------------------------------------------

export function viewGoals(state, ui) {
  const cards = state.goals.map((g) => {
    const pct = Math.round((g.saved / g.target) * 100);
    const remaining = g.target - g.saved;
    return '<article class="card goal-card"><h3>' + escapeHtml(g.name) + '</h3>'
      + '<p class="muted">' + escapeHtml(g.note) + '</p>'
      + '<p class="goal-numbers"><strong>' + rupiah(g.saved) + '</strong> dari ' + rupiah(g.target) + '</p>'
      + progressBar(pct, pct >= 75 ? 'good' : pct >= 40 ? 'mid' : 'warn')
      + '<p>' + pct + '% tercapai · kurang <strong>' + rupiah(remaining) + '</strong></p>'
      + '<form class="goal-add" data-form="goal-fund" data-id="' + g.id + '">'
      + '<label>Tambah dana (Rp)<input type="number" name="amount" min="1000" placeholder="100000" required></label>'
      + '<button class="btn btn-primary" type="submit">Tambah</button></form>'
      + '<button class="btn btn-mini btn-danger" data-action="goal-delete" data-id="' + g.id + '">Hapus tujuan</button>'
      + '</article>';
  }).join('');
  return '<section class="card"><h3>Tujuan menabung</h3>'
    + '<p>Total terkumpul: <strong>' + rupiah(goalsTotal(state)) + '</strong> di ' + state.goals.length + ' tujuan. Dana yang ditambahkan di sini dicatat sebagai tabungan bulan berjalan.</p>'
    + '<div class="goal-grid">' + cards + '</div></section>'
    + '<section class="card"><h3>Buat tujuan baru</h3>'
    + '<form class="form-grid" data-form="goal">'
    + '<label>Nama tujuan<input type="text" name="name" placeholder="cth. Renovasi dapur" maxlength="60" required></label>'
    + '<label>Target (Rp)<input type="number" name="target" min="10000" placeholder="5000000" required></label>'
    + '<label>Catatan<input type="text" name="note" placeholder="Kenapa tujuan ini penting?" maxlength="120"></label>'
    + '<div class="form-actions"><button class="btn btn-primary" type="submit">Buat tujuan</button></div>'
    + '</form></section>';
}

// --- Reports -----------------------------------------------------------------

export function viewReport(state, ui) {
  const month = state.month;
  const totals = monthTotals(state, month);
  const spent = spentByCategory(state, month);
  const history = state.history.map((h) => ({
    label: monthLabel(h.month).split(' ')[0].slice(0, 3),
    income: h.income, expense: h.expense,
  }));
  history.push({ label: 'Nov', income: totals.income, expense: totals.expense });
  const sorted = EXPENSE_CATEGORIES
    .map((c) => ({ name: c.name, spent: spent[c.id] || 0, budget: state.budgets[c.id] || 0, color: c.color }))
    .sort((a, b) => b.spent - a.spent);
  const biggest = sorted[0];
  const savingRate = totals.income > 0 ? Math.round((totals.left / totals.income) * 100) : 0;
  const prev = monthTotals(state, prevMonth(month));
  const delta = totals.expense - prev.expense;

  return monthNav(month)
    + '<section class="stats">'
    + statCard('Pemasukan', rupiah(totals.income), 'Bulan ' + monthLabel(month), 'in')
    + statCard('Pengeluaran', rupiah(totals.expense), (delta <= 0 ? 'Turun ' : 'Naik ') + rupiah(Math.abs(delta)) + ' dari bulan lalu', 'out')
    + statCard('Sisa', rupiah(totals.left), savingRate + '% tingkat tabungan', 'left')
    + statCard('Pengeluaran terbesar', biggest.name, rupiah(biggest.spent) + ' · ' + Math.round((biggest.spent / Math.max(1, totals.expense)) * 100) + '% dari total', 'bill')
    + '</section>'
    + '<section class="grid-2"><article class="card"><h3>Tren enam bulan</h3>' + barsChart(history) + '</article>'
    + '<article class="card"><h3>Rincian per kategori</h3>'
    + '<ul class="report-list">' + sorted.map((r) => '<li><span class="swatch" style="background:' + r.color + '"></span><span class="report-name">' + r.name + '</span><span>' + rupiah(r.spent) + '</span><span class="muted">/ ' + rupiah(r.budget) + '</span></li>').join('') + '</ul>'
    + '<p><button class="btn" data-action="export-csv">Unduh laporan CSV</button> <a class="btn" href="#/transaksi">Lihat transaksi &rarr;</a></p>'
    + '</article></section>'
    + '<section class="card"><h3>Catatan bulan ini</h3>'
    + '<p>Belanja Harian melewati anggaran ' + rupiah((spent.belanja || 0) - (state.budgets.belanja || 0)) + ' karena panci baru dibeli lebih awal dari rencana — keluarga memutuskan menunda makan di luar dua kali minggu depan untuk menutupnya. Pendidikan hampir penuh karena SPP dan kursus renang Bimo jatuh di bulan yang sama. Tingkat tabungan ' + savingRate + '% masih di atas target keluarga sebesar 20%.</p>'
    + '<p><button class="btn btn-danger" data-action="reset-data">Kembalikan data contoh</button> <span class="muted">Menghapus semua perubahan dan memuat ulang data awal November 2026.</span></p></section>';
}

export const VIEWS = {
  dashboard: viewDashboard,
  transaksi: viewTransactions,
  anggaran: viewBudgets,
  tagihan: viewBills,
  tujuan: viewGoals,
  laporan: viewReport,
};

export const NAV = [
  ['dashboard', 'Dasbor', '#/'],
  ['transaksi', 'Transaksi', '#/transaksi'],
  ['anggaran', 'Anggaran', '#/anggaran'],
  ['tagihan', 'Tagihan', '#/tagihan'],
  ['tujuan', 'Tujuan', '#/tujuan'],
  ['laporan', 'Laporan', '#/laporan'],
];
