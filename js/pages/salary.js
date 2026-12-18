window.PAGES = window.PAGES || {};

PAGES.salary = {
  title: () => isTeacher() ? 'Lương của tôi' : t('page.salary'),
  state: { month: '', q: '', status: 'all' },

  curMonth() { return this.state.month || today().slice(0, 7); },

  teacherRows() {
    const ym = this.curMonth();
    const curYM = today().slice(0, 7);
    const schedules = scoped('schedules');
    const attendance = scoped('attendance');
    const sessionLogs = scoped('sessionLogs').filter(x => (x.date || '').slice(0, 7) === ym);
    return scoped('teachers').map(t => {
      const slots = schedules.filter(s => s.teacherId === t.id);
      const sc = slots.length;
      const at = attendance.find(a => a.teacherId === t.id && (a.month || curYM) === ym) || { off: 0, extra: 0, bonus: 0, deduction: 0, paid: false };
      const scheduledMonthly = monthlyScheduleOccurrences(slots, ym);
      // Buổi đã điểm danh: ca có ít nhất 1 học viên Có mặt/Dạy bù = thực dạy; nghỉ hết = không tính.
      // Buổi chưa điểm danh vẫn tính theo lịch (tránh mất lương giữa tháng khi mới điểm danh vài ngày).
      const logsByKey = new Map();
      sessionLogs.filter(x => x.teacherId === t.id).forEach(x => {
        const k = x.scheduleId + '|' + x.date;
        if (!logsByKey.has(k)) logsByKey.set(k, []);
        logsByKey.get(k).push(x.status);
      });
      let actualMonthly = 0, markedMonthly = 0;
      slots.forEach(sc => datesInMonth(ym, sc.day).forEach(d => {
        const sts = logsByKey.get(sc.id + '|' + d);
        if (!sts) return;
        markedMonthly++;
        if (sts.some(s => s === 'present' || s === 'makeup')) actualMonthly++;
      }));
      const useActual = markedMonthly > 0;
      const baseCa = scheduledMonthly - (markedMonthly - actualMonthly);
      const total = Math.max(0, baseCa + Number(at.extra || 0) - Number(at.off || 0));
      const avgHours = sc ? slots.reduce((sum, s) => sum + slotDurationHours(s), 0) / sc : 1.5;
      const amount = total * t.unitPrice + Number(at.bonus || 0) - Number(at.deduction || 0);
      return { t, sc, at, total, baseCa, scheduledMonthly, actualMonthly, markedMonthly, useActual, hours: Math.round(total * avgHours * 10) / 10, amount };
    });
  },

  filteredRows() {
    const st = this.state;
    const q = st.q.toLowerCase();
    return this.teacherRows().filter(r => {
      if (q && !r.t.name.toLowerCase().includes(q)) return false;
      if (st.status === 'paid' && !r.at.paid) return false;
      if (st.status === 'unpaid' && r.at.paid) return false;
      return true;
    });
  },

  footHtml(rows) {
    const totalCa = rows.reduce((a, r) => a + r.total, 0);
    const totalHours = Math.round(rows.reduce((a, r) => a + r.hours, 0) * 10) / 10;
    const totalAmount = rows.reduce((a, r) => a + r.amount, 0);
    return `<tr style="background:#f8fafc;font-weight:700"><td style="padding:12px 14px">Tổng</td><td style="padding:12px 14px">${rows.reduce((a,r)=>a+r.baseCa,0)} · −${rows.reduce((a,r)=>a+r.at.off,0)} · +${rows.reduce((a,r)=>a+r.at.extra,0)}</td><td style="padding:12px 14px">${totalCa}</td><td style="padding:12px 14px">${totalHours}</td><td style="padding:12px 14px">—</td><td style="padding:12px 14px">${fmtMoney(rows.reduce((a,r)=>a+r.at.bonus,0))}</td><td style="padding:12px 14px">${fmtMoney(rows.reduce((a,r)=>a+r.at.deduction,0))}</td><td style="padding:12px 14px">${fmtMoney(totalAmount)}</td><td colspan="2"></td></tr>`;
  },

  render() {
    const ym = this.curMonth();
    const ymLbl = monthLabel(ym);
    const allRows = this.teacherRows();
    const rows = this.filteredRows();
    const totalAmount = allRows.reduce((a, r) => a + r.amount, 0);
    const paidAmount = allRows.filter(r => r.at.paid).reduce((a, r) => a + r.amount, 0);
    const totalCa = allRows.reduce((a, r) => a + r.total, 0);
    const totalHours = Math.round(allRows.reduce((a, r) => a + r.hours, 0) * 10) / 10;
    const st = this.state;
    const cards = [
      { label: `Tổng lương ${ymLbl}`, icon: 'wallet', tint: 'tint-blue', value: fmtMoney(totalAmount), foot: `${allRows.length} giáo viên`, bar: 100, color: '#2563EB' },
      { label: 'Đã trả', icon: 'checkCircle', tint: 'tint-green', value: fmtMoney(paidAmount), foot: `${allRows.filter(r => r.at.paid).length} giáo viên đã nhận lương`, bar: paidAmount / (totalAmount || 1) * 100, color: '#16A34A' },
      { label: 'Còn phải trả', icon: 'alert', tint: 'tint-red', value: fmtMoney(totalAmount - paidAmount), foot: `${allRows.filter(r => !r.at.paid).length} giáo viên chưa trả`, bar: (totalAmount - paidAmount) / (totalAmount || 1) * 100, color: '#EF4444' },
      { label: 'Tổng ca dạy', icon: 'calendar', tint: 'tint-purple', value: totalCa, foot: `${totalHours} giờ dạy`, bar: 70, color: '#7C3AED' }
    ];
    return `
      <div class="page-head"><div><h1>${isTeacher() ? 'Lương của tôi' : 'Lương & chấm công giáo viên'}</h1><p>${isTeacher() ? 'Phiếu lương cá nhân theo số ca của bạn. Quản lý cơ sở sẽ xác nhận chấm công và chi trả.' : 'Lương = số buổi trong tháng × đơn giá / ca + thưởng − khấu trừ. Buổi đã điểm danh tính theo thực tế (có mặt/dạy bù mới tính); buổi chưa điểm danh tạm tính theo lịch tuần của tháng.'}</p></div>
        <div class="page-actions">
          <button class="btn btn-outline btn-sm" data-sa-month="-1">${icon('chevronLeft')}</button><span class="chip chip-slate">Tháng ${Number(ym.slice(5))}/${ym.slice(0, 4)}</span><button class="btn btn-outline btn-sm" data-sa-month="1">${icon('chevronRight')}</button>
          <button class="btn btn-outline" data-export="excel">${icon('download')}<span class="label">${t('common.excel')}</span></button>
          <button class="btn btn-outline" data-export="pdf">${icon('print')}<span class="label">${t('common.pdf')}</span></button>
        </div></div>
      <div class="stat-grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">${cards.map(c => `<div class="stat-card"><div class="stat-top"><span class="stat-label">${icon(c.icon, c.tint)} ${c.label}</span></div><div class="stat-value sm">${c.value}</div><div class="stat-foot">${c.foot}</div><div class="stat-bar"><span style="width:${c.bar}%;background:${c.color}"></span></div></div>`).join('')}</div>
      <div class="card data-card"><div class="card-body tight"><div class="filter-row" style="margin-bottom:0">
        <div class="search-box">${icon('search')}<input class="input" id="sa-q" value="${h(st.q)}" placeholder="Tìm giáo viên..."></div>
        <select class="select filter-select" id="sa-status"><option value="all">Trạng thái</option><option value="unpaid" ${st.status === 'unpaid' ? 'selected' : ''}>Chưa trả</option><option value="paid" ${st.status === 'paid' ? 'selected' : ''}>Đã trả</option></select></div></div>
        <div class="table-scroll"><table class="data"><thead><tr><th>Giáo viên</th><th>Lịch · Nghỉ · Thêm</th><th>Tổng ca</th><th>Giờ dạy</th><th>Đơn giá</th><th>Thưởng</th><th>Khấu trừ</th><th>Thành tiền</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody id="sa-rows">${this.rows(rows)}</tbody>
          <tfoot id="sa-foot">${this.footHtml(rows)}</tfoot>
        </table></div>
        <div class="pagination"><span id="sa-count">Hiển thị 1–${rows.length} / ${allRows.length} giáo viên</span></div></div>`;
  },

  rows(list) {
    if (!list.length) return `<tr><td colspan="10"><div class="empty">${icon('users')}<div>Không có giáo viên.</div></div></td></tr>`;
    return list.map(r => `<tr>
      <td><div class="cell-main"><span class="student-avatar" style="background:${r.t.color};color:#475569">${h(initials(r.t.name.replace(/^(Cô|Thầy)\s*/, '')))}</span>
        <div><strong>${h(r.t.name)}</strong><div class="cell-sub">${h(r.t.phone)}</div></div></div></td>
      <td class="cell-mono">${r.baseCa} <span class="muted">(${r.useActual ? 'lịch ' + r.scheduledMonthly + ' · điểm danh ' + r.actualMonthly + '/' + r.markedMonthly + ' buổi' : 'theo lịch ' + r.scheduledMonthly})</span> <span class="muted">·</span> <span style="color:#dc2626">−${r.at.off}</span> <span class="muted">·</span> <span style="color:#16a34a">+${r.at.extra}</span></td>
      <td><strong>${r.total}</strong></td><td>${r.hours}</td><td class="cell-mono">${fmtMoney(r.t.unitPrice)}</td>
      <td class="cell-mono">${r.at.bonus ? fmtMoney(r.at.bonus) : '—'}</td><td class="cell-mono">${r.at.deduction ? fmtMoney(r.at.deduction) : '—'}</td>
      <td class="cell-mono"><strong>${fmtMoney(r.amount)}</strong></td>
      <td><span class="chip ${r.at.paid ? 'chip-green' : 'chip-orange'}">${icon(r.at.paid ? 'check' : 'hourglass')} ${r.at.paid ? 'Đã trả' : 'Chưa trả'}</span></td>
      <td style="white-space:nowrap">${isTeacher() ? '<span class="chip chip-slate">' + icon('eye') + ' Chỉ xem</span>' : `<button class="btn btn-outline btn-sm" data-att="${r.t.id}">${icon('calendarCheck')} Chấm công</button>
        <button class="icon-btn" data-paid="${r.t.id}" title="Đánh dấu đã trả">${icon('checkCircle')}</button>`}</td>
    </tr>`).join('');
  },

  mount(root) {
    const self = this;
    const ym = self.curMonth();
    const curYM = today().slice(0, 7);
    const update = () => {
      const list = self.filteredRows();
      $('#sa-rows', root).innerHTML = self.rows(list);
      $('#sa-foot', root).innerHTML = self.footHtml(list);
      $('#sa-count', root).textContent = `Hiển thị ${list.length ? 1 : 0}–${list.length} / ${self.teacherRows().length} giáo viên`;
      bind();
    };
    const q = $('#sa-q', root);
    q.addEventListener('input', debounce(() => { self.state.q = q.value; update(); }, 160));
    $('#sa-status', root).onchange = e => { self.state.status = e.target.value; update(); };
    $$('[data-sa-month]', root).forEach(b => b.onclick = () => {
      self.state.month = addMonthsYM(ym, Number(b.dataset.saMonth) || 0);
      APP.rerender();
    });
    const bind = () => {
      $$('[data-att]', root).forEach(b => b.onclick = () => attendanceModal(b.dataset.att, ym));
      $$('[data-paid]', root).forEach(b => b.onclick = () => {
        const a = store.table('attendance').find(x => x.teacherId === b.dataset.paid && (x.month || curYM) === ym);
        if (a) store.update('attendance', a.id, { paid: !a.paid });
        else store.insert('attendance', { id: uid('a'), teacherId: b.dataset.paid, month: ym, paid: true, off: 0, extra: 0, bonus: 0, deduction: 0 });
        toast('Đã cập nhật trạng thái lương'); APP.rerender();
      });
    };
    bind();
    $('[data-export="excel"]', root).onclick = () => exportExcel('luong-giao-vien-' + ym, ['Giáo viên','Tổng ca','Giờ dạy','Đơn giá','Thưởng','Khấu trừ','Thành tiền','Trạng thái'],
      self.filteredRows().map(r => [r.t.name, r.total, r.hours, r.t.unitPrice, r.at.bonus, r.at.deduction, r.amount, r.at.paid ? 'Đã trả' : 'Chưa trả']));
    $('[data-export="pdf"]', root).onclick = () => exportPdfTable(`Bảng lương giáo viên · Tháng ${Number(ym.slice(5))}/${ym.slice(0, 4)}`, ['Giáo viên','Tổng ca','Giờ dạy','Thành tiền'],
      self.filteredRows().map(r => [r.t.name, r.total, r.hours, fmtMoney(r.amount)]));
  }
};
