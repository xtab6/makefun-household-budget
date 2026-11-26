// Lumbung — app.
// One job: wire the pages together. Hash routing, event delegation for
// every button and form, and the month/filter UI state. All data changes
// go through data.js and re-render the current page.

import {
  loadState, saveState, resetState, newId, monthLabel,
} from './data.js';
import { VIEWS, NAV } from './views.js';

let state = loadState();

// UI state that is not saved: current route, filters, search text.
const ui = {
  route: 'dashboard',
  filterCat: 'semua',
  filterType: 'semua',
  search: '',
};

const app = document.getElementById('app');
const nav = document.getElementById('main-nav');

function routeFromHash() {
  const hash = location.hash.replace(/^#\/?/, '').split('?')[0];
  return VIEWS[hash] ? hash : 'dashboard';
}

function renderNav() {
  nav.innerHTML = NAV.map(([key, label, href]) =>
    '<a href="' + href + '" class="nav-link' + (ui.route === key ? ' active' : '') + '"' +
    (ui.route === key ? ' aria-current="page"' : '') + '>' + label + '</a>').join('');
}

function render() {
  ui.route = routeFromHash();
  renderNav();
  app.innerHTML = VIEWS[ui.route](state, ui);
  const title = NAV.find(([k]) => k === ui.route);
  document.title = 'Lumbung — ' + (title ? title[1] : 'Dasbor') + ' · Anggaran Rumah Tangga';
  window.scrollTo(0, 0);
}

function rerender() {
  saveState(state);
  render();
}

function toast(msg) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('p');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2600);
}

function readForm(form) {
  const out = {};
  for (const el of form.elements) {
    if (el.name) out[el.name] = el.value.trim();
  }
  return out;
}

function downloadCsv() {
  const rows = [['tanggal', 'keterangan', 'kategori', 'jenis', 'jumlah']];
  for (const t of state.transactions) {
    rows.push([t.date, '"' + t.desc.replace(/"/g, '""') + '"', t.cat, t.type, String(t.amount)]);
  }
  const csv = rows.map((r) => r.join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lumbung-transaksi-' + state.month + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast('CSV ' + state.transactions.length + ' transaksi diunduh.');
}

// --- Actions (event delegation: one listener for the whole page) -----------

document.addEventListener('click', (ev) => {
  const btn = ev.target.closest('[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;

  if (action === 'month-prev' || action === 'month-next') {
    state.month = btn.dataset.month;
    rerender();
    return;
  }
  if (action === 'export-csv') {
    downloadCsv();
    return;
  }
  if (action === 'reset-data') {
    if (window.confirm('Kembalikan semua data ke contoh awal November 2026? Perubahan Anda akan hilang.')) {
      state = resetState();
      ui.search = '';
      ui.filterCat = 'semua';
      ui.filterType = 'semua';
      render();
      toast('Data contoh dimuat ulang.');
    }
    return;
  }
  if (action === 'tx-delete') {
    const t = state.transactions.find((x) => x.id === btn.dataset.id);
    if (t && window.confirm('Hapus transaksi "' + t.desc + '" (' + t.amount.toLocaleString('id-ID') + ')?')) {
      state.transactions = state.transactions.filter((x) => x.id !== btn.dataset.id);
      rerender();
      toast('Transaksi dihapus.');
    }
    return;
  }
  if (action === 'tx-edit') {
    const t = state.transactions.find((x) => x.id === btn.dataset.id);
    if (!t) return;
    const amount = window.prompt('Jumlah baru untuk "' + t.desc + '" (Rp):', String(t.amount));
    if (amount === null) return;
    const n = Math.round(Number(amount));
    if (!Number.isFinite(n) || n <= 0) {
      toast('Jumlah tidak valid — tidak ada yang diubah.');
      return;
    }
    t.amount = n;
    rerender();
    toast('Transaksi diubah menjadi Rp ' + n.toLocaleString('id-ID') + '.');
    return;
  }
  if (action === 'bill-pay' || action === 'bill-unpay') {
    const b = state.bills.find((x) => x.id === btn.dataset.id);
    if (!b) return;
    if (action === 'bill-pay') {
      b.paid = true;
      b.paidOn = state.month + '-26';
      toast('“' + b.name + '” ditandai lunas.');
    } else {
      b.paid = false;
      b.paidOn = null;
      toast('“' + b.name + '” dikembalikan ke belum lunas.');
    }
    rerender();
    return;
  }
  if (action === 'goal-delete') {
    const g = state.goals.find((x) => x.id === btn.dataset.id);
    if (g && window.confirm('Hapus tujuan "' + g.name + '"? Dana yang terkumpul tidak dikembalikan ke saldo.')) {
      state.goals = state.goals.filter((x) => x.id !== btn.dataset.id);
      rerender();
      toast('Tujuan dihapus.');
    }
  }
});

document.addEventListener('submit', (ev) => {
  const form = ev.target;
  if (!form.dataset || !form.dataset.form) return;
  ev.preventDefault();
  const kind = form.dataset.form;
  const v = readForm(form);

  if (kind === 'tx') {
    const amount = Math.round(Number(v.amount));
    if (!v.date || !v.desc || !Number.isFinite(amount) || amount <= 0) {
      toast('Lengkapi tanggal, keterangan, dan jumlah yang valid.');
      return;
    }
    state.transactions.push({
      id: newId('t', state), date: v.date, desc: v.desc,
      cat: v.cat, type: v.type, amount,
    });
    rerender();
    toast('Transaksi "' + v.desc + '" disimpan.');
    return;
  }
  if (kind === 'budget') {
    const amount = Math.round(Number(v.amount));
    if (!Number.isFinite(amount) || amount < 0) {
      toast('Anggaran tidak valid.');
      return;
    }
    state.budgets[form.dataset.cat] = amount;
    rerender();
    toast('Anggaran diperbarui.');
    return;
  }
  if (kind === 'bill') {
    const amount = Math.round(Number(v.amount));
    if (!v.name || !v.due || !Number.isFinite(amount) || amount <= 0) {
      toast('Lengkapi nama, jumlah, dan jatuh tempo.');
      return;
    }
    state.bills.push({
      id: newId('b', state), name: v.name, amount, due: v.due, paid: false, paidOn: null,
    });
    rerender();
    toast('Tagihan "' + v.name + '" ditambahkan.');
    return;
  }
  if (kind === 'goal') {
    const target = Math.round(Number(v.target));
    if (!v.name || !Number.isFinite(target) || target <= 0) {
      toast('Lengkapi nama dan target yang valid.');
      return;
    }
    state.goals.push({
      id: newId('g', state), name: v.name, saved: 0, target, note: v.note || 'Tujuan baru keluarga',
    });
    rerender();
    toast('Tujuan "' + v.name + '" dibuat.');
    return;
  }
  if (kind === 'goal-fund') {
    const amount = Math.round(Number(v.amount));
    const g = state.goals.find((x) => x.id === form.dataset.id);
    if (!g || !Number.isFinite(amount) || amount <= 0) {
      toast('Masukkan jumlah dana yang valid.');
      return;
    }
    g.saved += amount;
    rerender();
    toast('Rp ' + amount.toLocaleString('id-ID') + ' ditambahkan ke ' + g.name + '.');
  }
});

// Filters on the transactions page re-render on input, not on submit.
document.addEventListener('input', (ev) => {
  const el = ev.target;
  if (el.id === 'tx-search') {
    ui.search = el.value;
    const pos = el.selectionStart;
    render();
    const again = document.getElementById('tx-search');
    if (again) {
      again.focus();
      again.setSelectionRange(pos, pos);
    }
  }
});

document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (el.id === 'tx-cat') {
    ui.filterCat = el.value;
    render();
  }
  if (el.id === 'tx-type') {
    ui.filterType = el.value;
    render();
  }
});

window.addEventListener('hashchange', render);

// First paint.
document.getElementById('year').textContent = '2026';
render();
