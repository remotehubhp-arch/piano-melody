window.PAGES = window.PAGES || {};

PAGES.fees = {
  title: () => t('page.fees'),
  state: { tab: 'all', q: '', branch: '', period: 'all', payState: 'all', dueState: 'all', page: 1 },
  pageSize: 12,

  filtered() {
    const st = this.state, T = today(), curYM = T.slice(0, 7);
    return scoped('receipts').filter(r => {
      const s = studentById(r.studentId);
      if (st.branch && r.branchId !== st.branch) return false;
      if (st.period === 'month' && !(r.issueDate || '').startsWith(curYM)) return false;
      if (st.q && ![s?.name, s?.nickname, r.code].some(v => (v || '').toLowerCase().includes(st.q.toLowerCase()))) return false;
      const debt = r.total - r.paid;
      const left = daysBetween(T, r.renewalDate);
      if (st.tab === 'debt' && debt <= 0) return false;
      if (st.tab === 'soon' && !(debt > 0 && left >= 0 && left <= dueSoonDays())) return false;
      if (st.tab === 'expired' && !(debt > 0 && left < 0)) return false;
      if (st.payState === 'unpaid' && r.paid > 0) return false;
      if (st.payState === 'partial' && !(r.paid > 0 && debt > 0)) return false;
      if (st.payState === 'paid' && debt > 0) return false;
      if (st.dueState === 'soon' && !(left >= 0 && left <= dueSoonDays())) return false;
      if (st.dueState === 'expired' && !(left < 0)) return false;
      return true;
    });
  },

  rows(list) {
    if (!list.length) return `<tr><td colspan="8"><div class="empty">${icon('receipt')}<div>Không có phiếu phù hợp.</div></div></td></tr>`;
    return list.map(r => {
      const s = studentById(r.studentId), fs = feeStateOf(r);
      const paidPct = r.total ? Math.round(r.paid / r.total * 100) : 0;
      return `<tr data-receipt="${r.id}" style="cursor:pointer">
        <td><strong>${h(s?.name || '')} (${h(s?.nickname || '')})</strong><div class="cell-sub">${h(r.code)} · ${h(s?.phone || '')}</div></td>
        <td>${branchChip(r.branchId)}</td>
        <td><strong>${r.months} tháng</strong></td>
        <td class="cell-mono">${fmtDate(r.issueDate)} – ${fmtDate(r.renewalDate)}<div class="cell-sub">Tái đóng ${fmtDate(r.renewalDate)}</div></td>
        <td class="cell-mono"><strong>${fmtMoney(r.total)}</strong><div class="cell-sub">${r.paid > 0 ? 'Đã thu ' + fmtMoney(r.paid) : 'Chưa thu'}</div></td>
        <td class="cell-mono"><strong style="color:#dc2626">${r.total - r.paid > 0 ? fmtMoney(r.total - r.paid) : '—'}</strong></td>
        <td><span class="chip ${fs.chip}">${icon(fs.icon)} ${fs.label}</span><div class="cell-sub">${paidPct}% đã thu</div></td>
        <td style="white-space:nowrap"><button class="icon-btn" data-pay="${r.id}" title="Ghi nhận thu">${icon('wallet')}</button><button class="icon-btn" data-receipt-open="${r.id}" title="Xem phiếu">${icon('receipt')}</button><button class="icon-btn" data-more="${r.id}">${icon('more')}</button></td>
      </tr>`;
    }).join('');
  },

  render() {
    const rps = scoped('receipts'), T = today();
    const total = rps.reduce((a, r) => a + r.total, 0);
    const paid = rps.reduce((a, r) => a + r.paid, 0);
    const debt = total - paid;
    const monthPaid = scoped('payments').filter(p => p.paidAt.startsWith(T.slice(0, 7))).reduce((a, p) => a + p.amount, 0);
    const st = this.state;
    const tabs = [
      ['all', 'Tất cả', rps.length], ['debt', 'Còn nợ', rps.filter(r => r.total - r.paid > 0).length],
      ['soon', 'Sắp hết hạn', rps.filter(r => r.total - r.paid > 0 && daysBetween(T, r.renewalDate) <= dueSoonDays() && daysBetween(T, r.renewalDate) >= 0).length],
      ['expired', 'Hết hạn chưa gia hạn', rps.filter(r => r.total - r.paid > 0 && daysBetween(T, r.renewalDate) < 0).length]
    ];
    const cards = [
      { label: 'Phải thu', icon: 'receipt', tint: 'tint-blue', value: fmtMoney(total), foot: `${rps.length} phiếu ghi danh`, bar: 100, color: '#2563EB' },
      { label: 'Đã thu', icon: 'checkCircle', tint: 'tint-green', value: fmtMoney(paid), foot: `Đạt ${total ? Math.round(paid / total * 100) : 0}%`, bar: total ? paid / total * 100 : 0, color: '#16A34A' },
      { label: 'Còn nợ', icon: 'alert', tint: 'tint-red', value: fmtMoney(debt), foot: `${rps.filter(r => r.total - r.paid > 0).length} phiếu chưa thu đủ`, bar: 34, color: '#EF4444' },
      { label: 'Thực thu tháng này', icon: 'wallet', tint: 'tint-cyan', value: fmtMoney(monthPaid), foot: `Tháng ${Number(T.slice(5, 7))}/${T.slice(0, 4)}`, bar: 62, color: '#0891B2' }
    ];
    return `
      <div class="page-head"><div><h1>Học phí & phiếu ghi danh</h1><p>Mỗi phiếu là 1 khoá học của học viên. Thu tiền, in phiếu PDF, gửi Zalo phụ huynh.</p></div>
        <div class="page-actions"><button class="btn btn-outline" data-export="excel">${icon('download')}<span class="label">${t('common.excel')}</span></button><button class="btn btn-outline" data-export="pdf">${icon('print')}<span class="label">${t('common.pdf')}</span></button></div></div>
      <div class="stat-grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">${cards.map(c => `<div class="stat-card">
        <div class="stat-top"><span class="stat-label">${icon(c.icon, c.tint)} ${c.label}</span></div>
        <div class="stat-value sm">${c.value}</div><div class="stat-foot">${c.foot}</div>
        <div class="stat-bar"><span style="width:${c.bar}%;background:${c.color}"></span></div></div>`).join('')}</div>
      <div class="chip-tabs">${tabs.map(([k, l, n]) => `<button class="chip-tab ${st.tab === k ? 'active' : ''}" data-tab="${k}">${k === 'debt' ? '<i class="legend-dot" style="background:#ef4444"></i>' : k === 'soon' ? '<i class="legend-dot" style="background:#f59e0b"></i>' : k === 'expired' ? '<i class="legend-dot" style="background:#7c3aed"></i>' : ''}${l} <span class="count">${n}</span></button>`).join('')}</div>
      <div class="filter-row">
        <select class="select filter-select" id="f-period"><option value="all" ${st.period === 'all' ? 'selected' : ''}>Tất cả thời gian</option><option value="month" ${st.period === 'month' ? 'selected' : ''}>Tháng ${Number(T.slice(5, 7))}/${T.slice(0, 4)}</option></select>
        <div class="search-box">${icon('search')}<input class="input" id="f-q" value="${h(st.q)}" placeholder="Tìm học viên, mã phiếu..."></div>
        <select class="select filter-select" id="f-branch"><option value="">${t('common.branch')}</option>${scoped('branches').map(b => `<option value="${b.id}" ${st.branch === b.id ? 'selected' : ''}>${h(b.name)}</option>`).join('')}</select>
        <select class="select filter-select" id="f-paystate"><option value="all">Thanh toán</option><option value="unpaid" ${st.payState === 'unpaid' ? 'selected' : ''}>Chưa đóng</option><option value="partial" ${st.payState === 'partial' ? 'selected' : ''}>Đóng một phần</option><option value="paid" ${st.payState === 'paid' ? 'selected' : ''}>Đã đóng đủ</option></select>
        <select class="select filter-select" id="f-duestate"><option value="all">Hạn khoá học</option><option value="soon" ${st.dueState === 'soon' ? 'selected' : ''}>Sắp hết hạn</option><option value="expired" ${st.dueState === 'expired' ? 'selected' : ''}>Đã hết hạn</option></select>
      </div>
      <div class="card table-card"><div class="table-scroll"><table class="data">
        <thead><tr><th>Học viên · Mã phiếu</th><th>Cơ sở</th><th>Khoá</th><th>Thời gian · Tái đóng</th><th>Phải thu · Đã thu</th><th>Còn nợ</th><th>Thanh toán · Hạn</th><th></th></tr></thead>
        <tbody id="f-rows">${this.rows(this.filtered())}</tbody></table></div>
        <div class="pagination"><span id="f-count"></span><div class="pager" id="f-pager"></div></div>
      </div>`;
  },

  mount(root) {
    const self = this;
    const update = () => {
      const list = self.filtered();
      const totalPages = Math.max(1, Math.ceil(list.length / self.pageSize));
      self.state.page = Math.min(Math.max(1, self.state.page), totalPages);
      const start = (self.state.page - 1) * self.pageSize;
      const slice = list.slice(start, start + self.pageSize);
      $('#f-rows', root).innerHTML = self.rows(slice);
      $('#f-count', root).textContent = list.length ? `Hiển thị ${start + 1}–${start + slice.length} / ${list.length} phiếu` : '0 phiếu';
      $('#f-pager', root).innerHTML = Array.from({ length: totalPages }, (_, i) => i + 1)
        .map(p => `<button data-page="${p}" class="${p === self.state.page ? 'active' : ''}">${p}</button>`).join('');
      $$('[data-page]', root).forEach(b => b.onclick = () => { self.state.page = Number(b.dataset.page); update(); });
      $$('[data-receipt], [data-receipt-open]', root).forEach(b => b.addEventListener('click', e => {
        if (e.target.closest('[data-pay], [data-more]')) return;
        receiptModal(b.dataset.receipt || b.dataset.receiptOpen);
      }));
      $$('[data-pay]', root).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); paymentModal(b.dataset.pay); }));
      $$('[data-more]', root).forEach(b => b.addEventListener('click', e => {
        e.stopPropagation();
        const rec = store.find('receipts', x => x.id === b.dataset.more);
        if (rec) studentDetailModal(rec.studentId);
      }));
    };
    $$('[data-tab]', root).forEach(b => b.onclick = () => { self.state.tab = b.dataset.tab; self.state.page = 1; APP.rerender(); });
    const q = $('#f-q', root);
    q.addEventListener('input', debounce(() => { self.state.q = q.value; self.state.page = 1; update(); }, 160));
    $('#f-branch', root).onchange = e => { self.state.branch = e.target.value; self.state.page = 1; update(); };
    $('#f-period', root).onchange = e => { self.state.period = e.target.value; self.state.page = 1; update(); };
    $('#f-paystate', root).onchange = e => { self.state.payState = e.target.value; self.state.page = 1; update(); };
    $('#f-duestate', root).onchange = e => { self.state.dueState = e.target.value; self.state.page = 1; update(); };
    $('[data-export="excel"]', root).onclick = () => exportExcel('hoc-phi', ['Mã phiếu','Học viên','Cơ sở','Khoá','Phải thu','Đã thu','Còn nợ','Hạn'],
      self.filtered().map(r => [r.code, studentById(r.studentId)?.name, branchName(r.branchId), r.months + ' tháng', r.total, r.paid, r.total - r.paid, fmtDate(r.renewalDate)]));
    $('[data-export="pdf"]', root).onclick = () => exportPdfTable('Danh sách học phí', ['Học viên','Mã phiếu','Cơ sở','Phải thu','Còn nợ'],
      self.filtered().map(r => [studentById(r.studentId)?.name, r.code, branchName(r.branchId), fmtMoney(r.total), fmtMoney(r.total - r.paid)]));
    update();
  }
};

function paymentModal(id) {
  if (isTeacher()) { toast('Giáo viên không có quyền thu học phí', 'error'); return; }
  const r = store.find('receipts', x => x.id === id); if (!r) return;
  const s = studentById(r.studentId);
  const html = `${modalHead('Ghi nhận thu học phí', 'wallet', 'sm')}
    <div class="modal-body">
      <p style="font-size:12.5px;color:#475569">${h(s.name)} · ${h(r.code)} · Còn nợ <strong style="color:#dc2626">${fmtMoney(r.total - r.paid)}</strong></p>
      <div class="form-grid two">
        <div class="field"><label>Số tiền thu</label><input class="input" id="pm-amount" type="number" value="${r.total - r.paid}"></div>
        <div class="field"><label>Hình thức</label><select class="select" id="pm-method"><option>Chuyển khoản</option><option>Tiền mặt</option></select></div>
        <div class="field"><label>Ngày thu</label><input class="input" type="date" id="pm-date" value="${today()}"></div>
        <div class="field"><label>Ghi chú</label><input class="input" id="pm-note" placeholder="Thu đợt 2"></div>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button><button class="btn btn-primary" id="pm-save">${icon('check')} Ghi nhận</button></div>`;
  openModal(html, modal => {
    $('#pm-save', modal).onclick = () => {
      const amount = Number($('#pm-amount', modal).value) || 0;
      if (amount <= 0) { toast('Số tiền không hợp lệ', 'error'); return; }
      if (amount > Math.max(0, r.total - r.paid)) { toast('Số tiền vượt quá số còn nợ của phiếu', 'error'); return; }
      const newPaid = Math.min(r.total, r.paid + amount);
      const paidAt = $('#pm-date', modal).value || today();
      const method = $('#pm-method', modal).value;
      store.update('receipts', r.id, { paid: newPaid });
      if (s) {
        store.update('students', s.id, { paid: Math.min(netFee(s), Number(s.paid || 0) + amount), paidDate: paidAt, method });
        const en = latestEnrollmentOf(s.id);
        if (en) store.update('enrollments', en.id, { paid: Math.min(netFee(en), Number(en.paid || 0) + amount) });
      }
      store.insert('payments', { id: uid('pay'), studentId: r.studentId, receiptId: r.id, amount, method, paidAt, note: $('#pm-note', modal).value.trim() || 'Thu học phí' });
      closeModal(); toast('Đã ghi nhận thu ' + fmtMoney(amount)); APP.rerender();
    };
  });
}
