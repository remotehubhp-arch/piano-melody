/* Biểu đồ SVG nhẹ, không phụ thuộc thư viện */
function stackedBars(data, series) {
  const W = 620, H = 260, L = 46, R = 8, T = 12, B = 42;
  const plotW = W - L - R, plotH = H - T - B;
  const totals = data.map(d => d.values.reduce((a, b) => a + b, 0));
  const max = Math.max(...totals, 1);
  const step = Math.pow(10, Math.floor(Math.log10(max / 4))) * (max / 4 / Math.pow(10, Math.floor(Math.log10(max / 4))) > 5 ? 10 : 5);
  const yMax = Math.ceil(max / step) * step;
  const fmtAxis = v => v >= 1e6 ? (v / 1e6).toFixed(0) + ' tr' : v >= 1e3 ? (v / 1e3).toFixed(0) + 'k' : String(v);
  let svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Biểu đồ doanh thu">`;
  for (let i = 0; i <= 4; i++) {
    const v = yMax * i / 4, y = T + plotH - (v / yMax) * plotH;
    svg += `<line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="#eef2f7" stroke-width="1"/>`;
    svg += `<text x="${L - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#94a3b8" font-family="Be Vietnam Pro">${fmtAxis(v)}</text>`;
  }
  const groupW = plotW / data.length, barW = Math.min(38, groupW * .5);
  data.forEach((d, gi) => {
    const cx = L + groupW * gi + groupW / 2;
    let acc = 0;
    d.values.forEach((v, si) => {
      if (!v) return;
      const hh = (v / yMax) * plotH;
      const y = T + plotH - ((acc + v) / yMax) * plotH;
      acc += v;
      svg += `<rect x="${cx - barW/2}" y="${y}" width="${barW}" height="${hh}" fill="${series[si].color}" rx="${si === d.values.filter(Boolean).length - 1 ? 4 : 0}"/>`;
      if (hh > 22) svg += `<text x="${cx}" y="${y + hh/2 + 4}" text-anchor="middle" font-size="9.5" fill="#fff" font-weight="600" font-family="Be Vietnam Pro">${fmtAxis(v)}</text>`;
    });
    svg += `<text x="${cx}" y="${H - 18}" text-anchor="middle" font-size="10.5" fill="#64748b" font-family="Be Vietnam Pro">${d.label}</text>`;
  });
  svg += '</svg>';
  return svg;
}

function donut(data, centerLabel, centerValue) {
  const size = 200, cx = 100, cy = 100, r = 66, sw = 26;
  const total = data.reduce((a, d) => a + d.value, 0) || 1;
  let offset = 0;
  let svg = `<svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Biểu đồ tròn">`;
  svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#f1f5f9" stroke-width="${sw}"/>`;
  data.forEach(d => {
    const len = (d.value / total) * 2 * Math.PI * r;
    svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${d.color}" stroke-width="${sw}"
      stroke-dasharray="${len - 2} ${2 * Math.PI * r - len + 2}" stroke-dashoffset="${-offset}"
      transform="rotate(-90 ${cx} ${cy})" stroke-linecap="butt"/>`;
    offset += len;
  });
  svg += `<text x="${cx}" y="${cy - 4}" text-anchor="middle" font-size="11" fill="#94a3b8" font-family="Be Vietnam Pro">${centerLabel}</text>`;
  svg += `<text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="22" font-weight="700" fill="#0f172a" font-family="Be Vietnam Pro">${centerValue}</text>`;
  svg += '</svg>';
  return svg;
}
