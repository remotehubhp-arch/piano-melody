window.PAGES = window.PAGES || {};

PAGES.dashboard = {
  title: () => t('page.overview'),
  state: { month: '' },

  render() {
    const T = today();
    const ym = this.state.month || T.slice(0, 7);
    const prevYM = addMonthsYM(ym, -1);
    const ymLabel = monthLabel(ym);
    const s = scoped('students'), rps = scoped('receipts'), pays = scoped('payments'), reps = scoped('reports');
    const branches = scoped('branches');
    const active = s.filter(x => x.status === 'active').length;
    const paidFull = s.filter(x => debtOf(x) <= 0).length;
    const debtTotal = s.reduce((a, x) => a + debtOf(x), 0);
    const monthRevenue = pays.filter(p => p.paidAt && p.paidAt.slice(0, 7) === ym).reduce((a, p) => a + p.amount, 0);
    const prevRevenue = pays.filter(p => p.paidAt && p.paidAt.slice(0, 7) === prevYM).reduce((a, p) => a + p.amount, 0);
    const newStudents = s.filter(x => (x.createdAt || x.startDate || '').slice(0, 7) === ym).length;
    const revDelta = prevRevenue > 0 ? Math.round(((monthRevenue - prevRevenue) / prevRevenue) * 100) : null;
    const revFoot = revDelta === null ? `Tháng trước ${fmtMoney(prevRevenue)}` : `${revDelta >= 0 ? '▲' : '▼'} ${Math.abs(revDelta)}% so tháng trước`;
    const dueSoon = rps.filter(r => r.total - r.paid > 0 && daysBetween(T, r.renewalDate) >= 0 && daysBetween(T, r.renewalDate) <= dueSoonDays());

    const fmtDay = new Date(T + 'T00:00:00').toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });

    const statCards = [
      { label: t('stat.active'), icon: 'users', tint: 'tint-blue', value: active, foot: `+${newStudents} mới ${ymLabel} · ${s.filter(x => x.status === 'paused').length} tạm nghỉ`, bar: s.length ? Math.round(active / s.length * 100) : 0, color: '#2563EB' },
      { label: `${t('stat.revenue')} ${ymLabel}`, icon: 'wallet', tint: 'tint-green', value: fmtMoney(monthRevenue), foot: revFoot, footCls: revDelta !== null && revDelta < 0 ? 'up' : 'down', bar: 73, color: '#16A34A' },
      { label: t('stat.paid'), icon: 'checkCircle', tint: 'tint-cyan', value: `${paidFull} / ${s.length}`, foot: 'Khoá còn hạn, không nợ', bar: s.length ? Math.round(paidFull / s.length * 100) : 0, color: '#0891B2' },
      { label: t('stat.debt'), icon: 'receipt', tint: 'tint-red', value: fmtMoney(debtTotal), foot: `${s.filter(x => debtOf(x) > 0).length} học viên chưa đóng đủ`, bar: 46, color: '#EF4444' },
      { label: t('stat.due'), icon: 'hourglass', tint: 'tint-orange', value: `${dueSoon.length} học viên`, foot: `Dự kiến ${fmtMoney(dueSoon.reduce((a, r) => a + (r.total - r.paid), 0))} · ${dueSoonDays()} ngày hết hạn`, bar: 38, color: '#F59E0B' }
    ];

    const branchCards = branches.map(b => {
      const ids = new Set(s.filter(x => x.branchId === b.id).map(x => x.id));
      const rev = pays.filter(p => ids.has(p.studentId) && p.paidAt && p.paidAt.slice(0, 7) === ym).reduce((a, p) => a + p.amount, 0);
      const due = rps.filter(r => ids.has(r.studentId) && r.total - r.paid > 0 && daysBetween(T, r.renewalDate) <= dueSoonDays()).length;
      const debt = s.filter(x => x.branchId === b.id).reduce((a, x) => a + debtOf(x), 0);
      return `<div class="branch-card" style="--accent:${b.color}">
        <div class="branch-name">${icon('pin')} ${h(b.name)}</div>
        <div class="branch-stats">
          <div><span>Học viên</span><strong>${s.filter(x => x.branchId === b.id).length}</strong></div>
          <div><span>Doanh thu</span><strong>${rev ? fmtMoney(rev, true) : '0'}</strong></div>
          <div><span>Đến hạn</span><strong>${due}</strong></div>
          <div><span>Còn nợ</span><strong class="debt">${fmtMoney(debt, true)}</strong></div>
        </div>
      </div>`;
    }).join('');

    const months = [-5, -4, -3, -2, -1, 0].map(d => { const k = addMonthsYM(ym, d); return { key: k, label: monthLabel(k) }; });
    const chartData = months.map(m => ({
      label: m.label,
      values: branches.map(b => pays.filter(p => p.paidAt && p.paidAt.startsWith(m.key) && studentById(p.studentId)?.branchId === b.id).reduce((a, p) => a + p.amount, 0))
    }));
    const donutData = branches.map(b => ({ label: b.name, value: s.filter(x => x.branchId === b.id && x.status === 'active').length, color: b.color }));

    const dueList = rps.filter(r => r.total - r.paid > 0)
      .sort((a, b) => a.renewalDate.localeCompare(b.renewalDate)).slice(0, 5);
    const reportList = reps.filter(r => daysBetween(T, r.dueDate) < 0).sort((a, b) => a.dueDate.localeCompare(b.dueDate)).slice(0, 5);
    const activities = [
      ...pays.map(p => ({ icon: 'wallet', tint: 'tint-green', text: `${h(p.note || 'Thu học phí')}: ${h(studentById(p.studentId)?.name || '')}`, sub: `${h(branchName(studentById(p.studentId)?.branchId))} · ${fmtMoney(p.amount)} · ${fmtDate(p.paidAt)}`, time: p.paidAt || '' })),
      ...reps.map(r => ({ icon: 'award', tint: 'tint-blue', text: `Báo cáo học tập: ${h(studentById(r.studentId)?.name || '')}`, sub: `Đánh giá ${r.rating}/5 · ${fmtDate(r.reportDate)}`, time: r.reportDate || '' }))
    ].sort((a, b) => b.time.localeCompare(a.time)).slice(0, 5);

    return `
      <div class="page-head">
        <div><h1>Xin chào, ${h(APP.user?.displayName || '')}</h1>
          <p>${fmtDay} · ${active} học viên đang học tại ${branches.length} cơ sở</p></div>
        <div class="page-actions">
          <button class="btn btn-outline btn-sm" data-month-nav="-1">${icon('chevronLeft')}</button>
          <span class="chip chip-slate">Tháng ${Number(ym.slice(5))}/${ym.slice(0, 4)}</span>
          <button class="btn btn-outline btn-sm" data-month-nav="1">${icon('chevronRight')}</button>
        </div>
      </div>

      <div class="stat-grid">${statCards.map(c => `
        <div class="stat-card">
          <div class="stat-top"><span class="stat-label">${icon(c.icon, c.tint)} ${c.label}</span></div>
          <div class="stat-value ${c.value.length > 10 ? 'sm' : ''}">${c.value}</div>
          <div class="stat-foot ${c.footCls || ''}">${c.foot}</div>
          <div class="stat-bar"><span style="width:${c.bar}%;background:${c.color}"></span></div>
        </div>`).join('')}
      </div>

      <div class="branch-grid">${branchCards}</div>

      <div class="grid-2">
        <div class="card">
          <div class="card-head"><h2>${icon('chart')} Doanh thu 6 tháng theo cơ sở</h2></div>
          <div class="card-body">
            <div class="chart-wrap">${stackedBars(chartData, branches.map(b => ({ name: b.name, color: b.color })))}</div>
            <div class="legend" style="margin-top:10px">${branches.map(b => `<span class="legend-item"><i class="legend-dot" style="background:${b.color}"></i>${h(b.name)}</span>`).join('')}</div>
          </div>
        </div>
        <div class="card">
          <div class="card-head"><h2>${icon('pie')} Học viên đang học theo cơ sở</h2></div>
          <div class="card-body">
            <div class="donut-layout">
              <div class="chart-wrap">${donut(donutData, 'Tổng', active)}</div>
              <div class="donut-legend">${donutData.map(d => `<span class="legend-item"><i class="legend-dot" style="background:${d.color}"></i>${h(d.label)} <strong style="margin-left:auto;color:#0f172a">${d.value}</strong></span>`).join('')}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="grid-3">
        <div class="card"><div class="card-head"><h2>${icon('hourglass')} Sắp phải đóng học phí</h2><button class="link" data-go="fees">Xem tất cả</button></div>
          <div class="card-body tight"><div class="mini-list">${dueList.map(r => {
            const st = studentById(r.studentId);
            return `<div class="mini-item"><span class="icon-box tint-red">${icon('alert')}</span>
              <div class="t"><strong>${h(st?.name || '')} (${h(st?.nickname || '')})</strong><span>${h(branchName(st?.branchId))} · hết hạn ${fmtDate(r.renewalDate)}</span></div>
              <span class="v">${fmtMoney(r.total - r.paid)}</span></div>`;
          }).join('')}</div></div></div>

        <div class="card"><div class="card-head"><h2>${icon('calendarCheck')} Đến hạn báo cáo học tập</h2><button class="link" data-go="results">Xem tất cả</button></div>
          <div class="card-body tight"><div class="mini-list">${reportList.map(r => {
            const st = studentById(r.studentId);
            return `<div class="mini-item"><span class="icon-box tint-purple">${icon('award')}</span>
              <div class="t"><strong>Quá hạn báo cáo: ${h(st?.name || '')}</strong><span>${h(branchName(st?.branchId))} · quá ${Math.abs(daysBetween(T, r.dueDate))} ngày · hạn ${fmtDate(r.dueDate)}</span></div></div>`;
          }).join('')}</div></div></div>

        <div class="card"><div class="card-head"><h2>${icon('clock')} Hoạt động gần đây</h2><button class="link" data-go="students">Xem tất cả</button></div>
          <div class="card-body tight"><div class="mini-list">${activities.map(a => `
            <div class="mini-item"><span class="icon-box ${a.tint}">${icon(a.icon)}</span>
              <div class="t"><strong>${a.text}</strong><span>${a.sub}</span></div></div>`).join('')}</div></div></div>
      </div>`;
  },

  mount(root) {
    $$('[data-go]', root).forEach(b => b.addEventListener('click', () => APP.navigate(b.dataset.go)));
    $$('[data-month-nav]', root).forEach(b => b.addEventListener('click', () => {
      const cur = this.state.month || today().slice(0, 7);
      this.state.month = addMonthsYM(cur, Number(b.dataset.monthNav) || 0);
      APP.rerender();
    }));
  }
};
