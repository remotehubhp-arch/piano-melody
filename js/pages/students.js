window.PAGES = window.PAGES || {};

PAGES.students = {
  title: () => t('page.students'),
  state: { branch: 'all', status: 'all', fee: 'all', teacher: '', q: '', page: 1 },
  pageSize: 12,

  filtered() {
    const st = this.state, T = today();
    return scoped('students').filter(s => {
      if (st.branch !== 'all' && s.branchId !== st.branch) return false;
      if (st.status !== 'all' && s.status !== st.status) return false;
      if (st.teacher && s.teacherId !== st.teacher) return false;
      const debt = debtOf(s);
      if (st.fee === 'debt' && debt <= 0) return false;
      if (st.fee === 'soon' && !(debt > 0 && daysBetween(T, s.renewalDate) <= dueSoonDays() && daysBetween(T, s.renewalDate) >= 0)) return false;
      if (st.fee === 'expired' && !(daysBetween(T, s.renewalDate) < 0)) return false;
      if (st.q) {
        const q = st.q.toLowerCase();
        if (![s.name, s.nickname, s.phone, s.code].some(v => (v || '').toLowerCase().includes(q))) return false;
      }
      return true;
    }).sort((a, b) => {
      const order = { active: 0, paused: 1, expired: 2 };
      return (order[a.status] - order[b.status]) || a.renewalDate.localeCompare(b.renewalDate);
    });
  },

  feeChip(s) {
    const T = today(), left = daysBetween(T, s.renewalDate), debt = debtOf(s);
    if (s.status === 'paused') return '<span class="chip chip-purple">' + icon('pause') + ' Bảo lưu</span>';
    if (left < 0) return '<span class="chip chip-red">' + icon('alert') + ' Hết hạn</span>';
    if (debt <= 0) return '<span class="chip chip-green">' + icon('checkCircle') + ' Còn hạn</span>';
    if (left <= dueSoonDays()) return '<span class="chip chip-orange">' + icon('hourglass') + ' Sắp hết hạn</span>';
    return '<span class="chip chip-green">' + icon('checkCircle') + ' Còn hạn</span>';
  },

  rows(list) {
    if (!list.length) return `<tr><td colspan="9"><div class="empty">${icon('search')}<div>Không tìm thấy học viên phù hợp.</div></div></td></tr>`;
    return list.map(s => {
      const st = statusOf(s), days = daysBetween(today(), s.renewalDate);
      const debt = debtOf(s);
      return `<tr data-student="${s.id}" style="cursor:pointer">
        <td><div class="cell-main"><span class="student-avatar" style="${avatarStyle(s.name)}">${h(initials(s.name))}</span>
          <div><strong>${h(s.name)}</strong><div class="cell-sub">${h(s.nickname)} · ${h(s.code)}</div></div></div></td>
        <td class="cell-mono">${h(s.phone)}</td>
        <td>${branchChip(s.branchId)}<div class="cell-sub">${h(teacherName(s.teacherId))}</div></td>
        <td><strong>${s.courseMonths} tháng</strong><div class="cell-sub">${fmtDate(s.startDate)} – ${fmtDate(s.endDate)}</div></td>
        <td class="cell-mono"><strong style="color:${days < 0 ? '#dc2626' : 'inherit'}">${days < 0 ? 'quá ' + Math.abs(days) + ' ngày' : days + ' ngày'}</strong><div class="cell-sub">${fmtDate(s.renewalDate)}</div></td>
        <td>${this.feeChip(s)}</td>
        <td class="cell-mono"><strong>${debt > 0 ? fmtMoney(debt) : '—'}</strong></td>
        <td><span class="chip ${st.chip}">${icon(st.icon)} ${st.label}</span></td>
        <td><button class="icon-btn" data-more="${s.id}" aria-label="Thêm">${icon('more')}</button></td>
      </tr>`;
    }).join('');
  },

  render() {
    const all = scoped('students');
    const st = this.state;
    const branches = scoped('branches');
    return `
      <div class="page-head">
        <div><h1>Học viên</h1><p>${all.filter(x => x.status === 'active').length} đang học · ${all.filter(x => x.status === 'paused').length} tạm nghỉ · ${all.filter(x => x.status === 'expired').length} đã nghỉ</p></div>
        <div class="page-actions">
          <button class="btn btn-outline" data-export="excel">${icon('download')}<span class="label">${t('common.excel')}</span></button>
          <button class="btn btn-outline" data-export="pdf">${icon('print')}<span class="label">${t('common.pdf')}</span></button>
          ${isTeacher() ? '' : `<button class="btn btn-primary" data-register>${icon('plus')}<span class="label">${t('common.register')}</span></button>`}
        </div>
      </div>

      <div class="chip-tabs">
        <button class="chip-tab ${st.branch === 'all' ? 'active' : ''}" data-branch="all">${t('common.all')} <span class="count">${all.length}</span></button>
        ${branches.map(b => `<button class="chip-tab ${st.branch === b.id ? 'active' : ''}" data-branch="${b.id}"><i class="legend-dot" style="background:${b.color}"></i>${h(b.name)} <span class="count">${all.filter(x => x.branchId === b.id).length}</span></button>`).join('')}
      </div>

      <div class="filter-row">
        <div class="search-box">${icon('search')}<input class="input" id="s-q" value="${h(st.q)}" placeholder="${t('common.search')}"></div>
        <select class="select filter-select" id="s-status"><option value="all">Trạng thái học</option><option value="active" ${st.status === 'active' ? 'selected' : ''}>Đang học</option><option value="paused" ${st.status === 'paused' ? 'selected' : ''}>Tạm nghỉ</option><option value="expired" ${st.status === 'expired' ? 'selected' : ''}>Đã nghỉ</option></select>
        <select class="select filter-select" id="s-fee"><option value="all">Tình trạng học phí</option><option value="debt" ${st.fee === 'debt' ? 'selected' : ''}>Còn nợ</option><option value="soon" ${st.fee === 'soon' ? 'selected' : ''}>Sắp hết hạn</option><option value="expired" ${st.fee === 'expired' ? 'selected' : ''}>Hết hạn</option></select>
        <select class="select filter-select" id="s-teacher"><option value="">${t('common.teacher')}</option>${scoped('teachers').map(x => `<option value="${x.id}" ${st.teacher === x.id ? 'selected' : ''}>${h(x.name)}</option>`).join('')}</select>
      </div>

      <div class="card table-card">
        <div class="table-scroll"><table class="data">
          <thead><tr><th>Học viên</th><th>Số điện thoại</th><th>Cơ sở · Giáo viên</th><th>Khoá hiện tại</th><th>Còn lại · Tái đóng</th><th>Học phí</th><th>Còn nợ</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody id="s-rows">${this.rows(this.filtered())}</tbody>
        </table></div>
        <div class="pagination"><span id="s-count"></span>
          <div class="pager" id="s-pager"></div></div>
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
      $('#s-rows', root).innerHTML = self.rows(slice);
      $('#s-count', root).textContent = list.length ? `Hiển thị ${start + 1}–${start + slice.length} / ${list.length} học viên` : '0 học viên';
      $('#s-pager', root).innerHTML = Array.from({ length: totalPages }, (_, i) => i + 1)
        .map(p => `<button data-page="${p}" class="${p === self.state.page ? 'active' : ''}">${p}</button>`).join('');
      $$('[data-page]', root).forEach(b => b.onclick = () => { self.state.page = Number(b.dataset.page); update(); });
      $$('[data-student]', root).forEach(tr => tr.addEventListener('click', e => {
        if (e.target.closest('[data-more]')) return;
        studentDetailModal(tr.dataset.student);
      }));
      $$('[data-more]', root).forEach(b => b.addEventListener('click', e => { e.stopPropagation(); studentDetailModal(b.dataset.more); }));
    };
    $$('[data-branch]', root).forEach(b => b.addEventListener('click', () => { self.state.branch = b.dataset.branch; self.state.page = 1; APP.rerender(); }));
    const q = $('#s-q', root);
    q.addEventListener('input', debounce(() => { self.state.q = q.value; self.state.page = 1; update(); }, 160));
    $('#s-status', root).onchange = e => { self.state.status = e.target.value; self.state.page = 1; update(); };
    $('#s-fee', root).onchange = e => { self.state.fee = e.target.value; self.state.page = 1; update(); };
    $('#s-teacher', root).onchange = e => { self.state.teacher = e.target.value; self.state.page = 1; update(); };
    const registerBtn = $('[data-register]', root);
    if (registerBtn) registerBtn.onclick = () => studentFormModal(null, () => APP.rerender());
    $('[data-export="excel"]', root).onclick = () => exportExcel('hoc-vien', ['Mã','Học viên','Tên ở nhà','Điện thoại','Cơ sở','Giáo viên','Khoá','Bắt đầu','Kết thúc','Tái đóng','Học phí','Còn nợ','Trạng thái'],
      self.filtered().map(s => [s.code, s.name, s.nickname, s.phone, branchName(s.branchId), teacherName(s.teacherId), s.courseMonths + ' tháng', fmtDate(s.startDate), fmtDate(s.endDate), fmtDate(s.renewalDate), netFee(s), debtOf(s), statusOf(s).label]));
    $('[data-export="pdf"]', root).onclick = () => exportPdfTable('Danh sách học viên', ['Học viên','Cơ sở','Khoá','Tái đóng','Còn nợ'],
      self.filtered().map(s => [s.name, branchName(s.branchId), s.courseMonths + ' tháng', fmtDate(s.renewalDate), fmtMoney(debtOf(s))]));
    update();
  }
};
