// Lumbung — charts.
// One job: turn numbers into inline SVG (donut + grouped bars). No
// library, no canvas, no network — the markup is plain SVG the page
// already owns, so screenshots show the real charts.

export function donutChart(parts, size = 220) {
  // parts: [{ label, value, color }]. Slices with value 0 are skipped.
  const total = parts.reduce((s, p) => s + p.value, 0);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 14;
  const hole = r * 0.62;
  if (total <= 0) {
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" class="chart-svg" role="img" aria-label="Belum ada pengeluaran">'
      + '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#e7e0cf" stroke-width="26"/>'
      + '<text x="' + cx + '" y="' + cy + '" text-anchor="middle" class="chart-empty">Belum ada data</text></svg>';
  }
  let offset = -Math.PI / 2;
  let slices = '';
  for (const p of parts) {
    if (p.value <= 0) continue;
    const frac = p.value / total;
    const a0 = offset;
    const a1 = offset + frac * Math.PI * 2;
    const large = frac > 0.5 ? 1 : 0;
    const x0 = cx + r * Math.cos(a0);
    const y0 = cy + r * Math.sin(a0);
    const x1 = cx + r * Math.cos(a1);
    const y1 = cy + r * Math.sin(a1);
    const ix0 = cx + hole * Math.cos(a0);
    const iy0 = cy + hole * Math.sin(a0);
    const ix1 = cx + hole * Math.cos(a1);
    const iy1 = cy + hole * Math.sin(a1);
    slices += '<path d="M ' + x0.toFixed(1) + ' ' + y0.toFixed(1)
      + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x1.toFixed(1) + ' ' + y1.toFixed(1)
      + ' L ' + ix1.toFixed(1) + ' ' + iy1.toFixed(1)
      + ' A ' + hole + ' ' + hole + ' 0 ' + large + ' 0 ' + ix0.toFixed(1) + ' ' + iy0.toFixed(1)
      + ' Z" fill="' + p.color + '"><title>' + p.label + ': ' + Math.round(frac * 100) + '%</title></path>';
    offset = a1;
  }
  const pct = Math.round((parts[0] && parts[0].value / total) * 100 || 0);
  return '<svg viewBox="0 0 ' + size + ' ' + size + '" class="chart-svg" role="img" aria-label="Donat pengeluaran per kategori">'
    + slices
    + '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" class="chart-center-big">' + pct + '%</text>'
    + '<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" class="chart-center-small">kategori terbesar</text></svg>';
}

export function barsChart(months, width = 640, height = 260) {
  // months: [{ label, income, expense }]. Two bars per month.
  const max = Math.max(1, ...months.flatMap((m) => [m.income, m.expense]));
  const padL = 8;
  const padB = 28;
  const padT = 12;
  const plotH = height - padT - padB;
  const slot = (width - padL * 2) / months.length;
  const barW = Math.min(26, slot * 0.28);
  let bars = '';
  let labels = '';
  months.forEach((m, i) => {
    const x0 = padL + i * slot + slot / 2;
    const hIn = (m.income / max) * plotH;
    const hOut = (m.expense / max) * plotH;
    const yBase = padT + plotH;
    bars += '<rect x="' + (x0 - barW - 3).toFixed(1) + '" y="' + (yBase - hIn).toFixed(1)
      + '" width="' + barW + '" height="' + hIn.toFixed(1) + '" rx="3" fill="#2e7d4f">'
      + '<title>' + m.label + ' pemasukan Rp ' + m.income.toLocaleString('id-ID') + '</title></rect>';
    bars += '<rect x="' + (x0 + 3).toFixed(1) + '" y="' + (yBase - hOut).toFixed(1)
      + '" width="' + barW + '" height="' + hOut.toFixed(1) + '" rx="3" fill="#c25e7a">'
      + '<title>' + m.label + ' pengeluaran Rp ' + m.expense.toLocaleString('id-ID') + '</title></rect>';
    labels += '<text x="' + x0.toFixed(1) + '" y="' + (height - 8) + '" text-anchor="middle" class="chart-axis">' + m.label + '</text>';
  });
  return '<svg viewBox="0 0 ' + width + ' ' + height + '" class="chart-svg chart-bars" role="img" aria-label="Pemasukan dan pengeluaran enam bulan terakhir">'
    + '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (width - padL) + '" y2="' + (padT + plotH) + '" stroke="#d8d0bd" stroke-width="1"/>'
    + bars + labels + '</svg>'
    + '<p class="chart-legend"><span class="swatch swatch-in"></span> Pemasukan &nbsp; <span class="swatch swatch-out"></span> Pengeluaran</p>';
}

export function progressBar(pct, tone) {
  const safe = Math.max(0, Math.min(100, pct));
  return '<div class="bar" role="progressbar" aria-valuenow="' + Math.round(safe) + '" aria-valuemin="0" aria-valuemax="100">'
    + '<div class="bar-fill bar-' + tone + '" style="width:' + safe.toFixed(1) + '%"></div></div>';
}
