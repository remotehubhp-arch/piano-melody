window.PAGES = window.PAGES || {};

PAGES.results = {
  title: () => t('page.results'),
  state: { tab: 'countdown', q: '', branch: '', status: 'all', page: 1 },
  pageSize: 12,

  baseList() {
    const reps = scoped('reports');
    if (this.state.tab === 'history') return reps;
    const latestByStudent = new Map();
    for (const r of reps) {
      const prev = latestByStudent.get(r.studentId);
      if (!prev || (r.reportDate || '').localeCompare(prev.reportDate || '') > 0) {
        latestByStudent.set(r.studentId, r);
      }
    }
    return Array.from(latestByStudent.values());
  },

  filtered() {
    const st = this.state, T = today();
    return this.baseList().filter(r => {
      const s = studentById(r.studentId);
      if (st.branch && s?.branchId !== st.branch) return false;
      if (st.q && ![s?.name, s?.nickname, r.note].some(v => (v || '').toLowerCase().includes(st.q.toLowerCase()))) return false;
      const overdue = daysBetween(T, r.dueDate) < 0;
      if (st.status === 'overdue' && !overdue) return false;
      if (st.status === 'unsent' && r.sentAt) return false;
      if (st.status === 'sent' && !r.sentAt) return false;
      return true;
    }).sort((a, b) => st.tab === 'history' ? b.reportDate.localeCompare(a.reportDate) : a.dueDate.localeCompare(b.dueDate));
  },

  rows(list) {
    if (!list.length) return `<tr><td colspan="8"><div class="empty">${icon('award')}<div>Chưa có báo cáo phù hợp.</div></div></td></tr>`;
    const T = today();
    const cycle = reportCycleDays();
    return list.map(r => {
      const s = studentById(r.studentId), left = daysBetween(T, r.dueDate), overdue = left < 0;
      const latest = reportsOf(s?.id).sort((a, b) => b.reportDate.localeCompare(a.reportDate))[0];
      const videoHref = safeUrl(r.videoUrl);
      const pct = overdue ? 100 : Math.min(100, Math.max(8, Math.round(((cycle - left) / cycle) * 100)));
      return `<tr>
        <td><div class="cell-main"><span class="student-avatar" style="${avatarStyle(s?.name || '')}">${h(initials(s?.name || ''))}</span><div><strong>${h(s?.name || '')}</strong><div class="cell-sub">${h(s?.nickname || '')} · ${h(s?.code || '')}</div></div></div></td>
        <td>${branchChip(s?.branchId)}<div class="cell-sub">${h(teacherName(r.teacherId))}</div></td>
        <td>${latest ? `<span class="stars">${'★'.repeat(latest.rating)}<span class="off">${'☆'.repeat(5-latest.rating)}</span></span><div class="cell-sub">${fmtDate(latest.reportDate)} · ${h(teacherName(latest.teacherId))}</div>` : '<span class="muted">Chưa có</span>'}</td>
        <td style="min-width:170px"><div style="height:5px;background:#f1f5f9;border-radius:9px;overflow:hidden;margin-bottom:5px"><span style="display:block;height:100%;width:${pct}%;background:${overdue ? '#ef4444' : left <= 7 ? '#f59e0b' : '#16a34a'}"></span></div>
          <strong style="color:${overdue ? '#dc2626' : left <= 7 ? '#d97706' : '#16a34a'}">${overdue ? 'quá ' + Math.abs(left) + ' ngày' : 'còn ' + left + ' ngày'}</strong><div class="cell-sub">Hạn ${fmtDate(r.dueDate)}</div></td>
        <td>${reportsOf(s?.id).length}</td>
        <td>${videoHref ? `<a href="${h(videoHref)}" target="_blank" rel="noopener noreferrer" class="chip chip-red">${icon('video')} Xem video</a>` : '<span class="muted">—</span>'}</td>
        <td><span class="chip ${overdue ? 'chip-red' : r.sentAt ? 'chip-green' : 'chip-orange'}">${icon(overdue ? 'alert' : r.sentAt ? 'check' : 'send')} ${overdue ? 'Quá hạn báo cáo' : r.sentAt ? 'Đã gửi phụ huynh' : 'Chưa gửi'}</span></td>
        <td style="white-space:nowrap"><button class="icon-btn" data-add="${s?.id || ''}" title="Thêm báo cáo">${icon('plus')}</button><button class="icon-btn" data-open="${r.id}" title="Xem phiếu">${icon('receipt')}</button></td>
      </tr>`;
    }).join('');
  },

  render() {
    const reps = scoped('reports'), T = today();
    const overdue = reps.filter(r => daysBetween(T, r.dueDate) < 0).length;
    const soon = reps.filter(r => { const d = daysBetween(T, r.dueDate); return d >= 0 && d <= 7; }).length;
    const inMonth = reps.filter(r => { const d = daysBetween(T, r.dueDate); return d >= 0 && d <= reportCycleDays(); }).length;
    const unsent = reps.filter(r => !r.sentAt).length;
    const st = this.state;
    const cards = [
      { label: 'Quá hạn báo cáo', icon: 'alert', tint: 'tint-red', value: overdue, foot: 'học viên chưa được báo cáo đúng hạn', bar: 60, color: '#ef4444' },
      { label: 'Sắp đến hạn', icon: 'hourglass', tint: 'tint-orange', value: soon, foot: 'còn ≤ 7 ngày', bar: 40, color: '#f59e0b' },
      { label: `Báo cáo trong ${reportCycleDays()} ngày`, icon: 'checkCircle', tint: 'tint-green', value: inMonth, foot: `${scoped('students').filter(x => x.status === 'active').length} học viên còn hạn`, bar: 68, color: '#16a34a' },
      { label: 'Chưa gửi phụ huynh', icon: 'send', tint: 'tint-cyan', value: unsent, foot: 'báo cáo đã viết nhưng chưa gửi', bar: 52, color: '#0891b2' }
    ];
    return `
      <div class="page-head"><div><h1>Kết quả học tập</h1><p>Mỗi học viên đang học cần báo cáo tình hình học tập với phụ huynh sau mỗi ${reportCycleDays()} ngày.</p></div>
        <div class="page-actions"><button class="btn btn-outline" data-export="excel">${icon('download')}<span class="label">${t('common.excel')}</span></button><button class="btn btn-outline" data-export="pdf">${icon('print')}<span class="label">${t('common.pdf')}</span></button><button class="btn btn-primary" data-add-report>${icon('plus')}<span class="label">Thêm báo cáo</span></button></div></div>
      <div class="stat-grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">${cards.map(c => `<div class="stat-card"><div class="stat-top"><span class="stat-label">${icon(c.icon, c.tint)} ${c.label}</span></div><div class="stat-value">${c.value}</div><div class="stat-foot">${c.foot}</div><div class="stat-bar"><span style="width:${c.bar}%;background:${c.color}"></span></div></div>`).join('')}</div>
      <div class="card data-card">
        <div class="card-head" style="border-bottom:0;padding-bottom:0">
          <div class="tabs"><button class="tab ${st.tab === 'countdown' ? 'active' : ''}" data-tab="countdown">Đếm ngược báo cáo</button><button class="tab ${st.tab === 'history' ? 'active' : ''}" data-tab="history">Lịch sử báo cáo</button></div>
        </div>
        <div class="card-body tight">
          <div class="filter-row" style="margin-bottom:0">
            <div class="search-box">${icon('search')}<input class="input" id="rs-q" value="${h(st.q)}" placeholder="Tìm học viên, nhận xét..."></div>
            <select class="select filter-select" id="rs-branch"><option value="">${t('common.branch')}</option>${scoped('branches').map(b => `<option value="${b.id}" ${st.branch === b.id ? 'selected' : ''}>${h(b.name)}</option>`).join('')}</select>
            <select class="select filter-select" id="rs-status"><option value="all">Trạng thái báo cáo</option><option value="overdue" ${st.status === 'overdue' ? 'selected' : ''}>Quá hạn</option><option value="unsent" ${st.status === 'unsent' ? 'selected' : ''}>Chưa gửi</option><option value="sent" ${st.status === 'sent' ? 'selected' : ''}>Đã gửi</option></select>
          </div>
        </div>
        <div class="table-scroll"><table class="data"><thead><tr><th>Học viên</th><th>Cơ sở · Giáo viên</th><th>Báo cáo gần nhất</th><th>Đếm ngược báo cáo</th><th>Số báo cáo</th><th>Video</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody id="rs-rows">${this.rows(this.filtered())}</tbody></table></div>
        <div class="pagination"><span id="rs-count"></span><div class="pager" id="rs-pager"></div></div>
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
      $('#rs-rows', root).innerHTML = self.rows(slice);
      $('#rs-count', root).textContent = list.length ? `Hiển thị ${start + 1}–${start + slice.length} / ${list.length} báo cáo` : '0 báo cáo';
      $('#rs-pager', root).innerHTML = Array.from({ length: totalPages }, (_, i) => i + 1)
        .map(p => `<button data-page="${p}" class="${p === self.state.page ? 'active' : ''}">${p}</button>`).join('');
      $$('[data-page]', root).forEach(b => b.onclick = () => { self.state.page = Number(b.dataset.page); update(); });
      $$('[data-open]', root).forEach(b => b.onclick = () => reportCardModal(b.dataset.open));
      $$('[data-add]', root).forEach(b => b.onclick = () => { if (b.dataset.add) reportFormModal(null, b.dataset.add); });
    };
    $$('[data-tab]', root).forEach(b => b.onclick = () => { self.state.tab = b.dataset.tab; self.state.page = 1; APP.rerender(); });
    const q = $('#rs-q', root); q.addEventListener('input', debounce(() => { self.state.q = q.value; self.state.page = 1; update(); }, 160));
    $('#rs-branch', root).onchange = e => { self.state.branch = e.target.value; self.state.page = 1; update(); };
    $('#rs-status', root).onchange = e => { self.state.status = e.target.value; self.state.page = 1; update(); };
    $('[data-add-report]', root).onclick = () => pickStudentModal(id => reportFormModal(null, id));
    $('[data-export="excel"]', root).onclick = () => exportExcel('ket-qua-hoc-tap', ['Học viên','Cơ sở','Giáo viên','Đánh giá','Ngày báo cáo','Hạn','Trạng thái'],
      self.filtered().map(r => [studentById(r.studentId)?.name, branchName(studentById(r.studentId)?.branchId), teacherName(r.teacherId), r.rating + '/5', fmtDate(r.reportDate), fmtDate(r.dueDate), r.sentAt ? 'Đã gửi' : 'Chưa gửi']));
    $('[data-export="pdf"]', root).onclick = () => exportPdfTable('Kết quả học tập', ['Học viên','Cơ sở','Đánh giá','Hạn báo cáo'],
      self.filtered().map(r => [studentById(r.studentId)?.name, branchName(studentById(r.studentId)?.branchId), r.rating + '/5', fmtDate(r.dueDate)]));
    update();
  }
};

function pickStudentModal(onPick) {
  const html = `${modalHead('Chọn học viên', 'users', 'sm')}
    <div class="modal-body"><div class="search-box" style="margin-bottom:12px">${icon('search')}<input class="input" id="ps-q" placeholder="Tìm học viên..."></div>
      <div id="ps-list" style="max-height:380px;overflow:auto">${pickRows('')}</div></div>`;
  openModal(html, modal => {
    const q = $('#ps-q', modal);
    q.addEventListener('input', () => { $('#ps-list', modal).innerHTML = pickRows(q.value); bind(); });
    const bind = () => $$('[data-pick]', modal).forEach(b => b.onclick = () => { closeModal(); onPick(b.dataset.pick); });
    bind();
  });
  function pickRows(q) {
    const list = scoped('students').filter(s => !q || s.name.toLowerCase().includes(q.toLowerCase()) || s.nickname.toLowerCase().includes(q.toLowerCase()));
    return list.map(s => `<button class="mini-item" data-pick="${s.id}" style="width:100%;background:none;border:0;border-bottom:1px solid #f1f5f9;text-align:left;cursor:pointer">
      <span class="student-avatar" style="${avatarStyle(s.name)}">${h(initials(s.name))}</span><div class="t"><strong>${h(s.name)}</strong><span>${h(s.code)} · ${h(branchName(s.branchId))}</span></div>${icon('chevronRight')}</button>`).join('') || '<p class="muted">Không có học viên.</p>';
  }
}
