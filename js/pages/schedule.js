window.PAGES = window.PAGES || {};

PAGES.schedule = {
  title: () => t('page.schedule'),
  state: { tab: 'week', q: '', branch: '', teacher: '', shift: '' },

  filtered() {
    const st = this.state;
    return scoped('schedules').filter(sc => {
      const t = store.find('teachers', x => x.id === sc.teacherId);
      if (st.branch && sc.branchId !== st.branch) return false;
      if (st.teacher && sc.teacherId !== st.teacher) return false;
      if (st.shift && sc.shift !== st.shift) return false;
      if (st.q && !t?.name.toLowerCase().includes(st.q.toLowerCase())) return false;
      return true;
    });
  },

  slot(sc) {
    const t = store.find('teachers', x => x.id === sc.teacherId);
    const studentCount = studentsForSchedule(sc).length;
    return `<div class="slot" data-slot="${sc.id}" style="cursor:pointer;--accent:${t?.color || '#94a3b8'};background:${(t?.color || '#eee')}55">
      <span class="time">${h(sc.start)}–${h(sc.end)}</span><span class="who">${h(t?.name || '')}</span>
      <span class="place">${icon('pin')} ${h(branchName(sc.branchId))}</span>
      <span class="place">${icon('users')} ${studentCount ? studentCount + ' học viên' : 'Chưa gắn học viên'}</span></div>`;
  },

  weekDays() {
    const T = today();
    const d = parseISO(T);
    const dow = d.getDay(); // 0=CN, 1=T2..6=T7
    const mondayOffset = dow === 0 ? -6 : 1 - dow;
    const names = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
    return names.map((label, i) => {
      const iso = addDays(T, mondayOffset + i);
      return [i + 2, label, fmtDate(iso, { short: true }), iso === T];
    });
  },

  render() {
    const st = this.state, list = this.filtered();
    const days = this.weekDays();
    const shifts = [['sáng','Sáng','< 12:00','sun'],['chiều','Chiều','12–17h','briefcase'],['tối','Tối','≥ 17:00','moon']];
    const totalHours = Math.round(list.reduce((a, s) => a + slotDurationHours(s), 0) * 10) / 10;
    const week = `<div class="table-scroll"><div class="schedule-grid">
      <div></div>${days.map(d => `<div class="sched-head ${d[3] ? 'today' : ''}">${d[1]}<small>${d[2]}</small></div>`).join('')}
      ${shifts.map(([key, label, range, ico]) => `
        <div class="sched-shift">${icon(ico)} ${label}<small>${range}</small></div>
        ${days.map(d => `<div class="sched-cell">${list.filter(s => s.day === d[0] && s.shift === key).map(s => this.slot(s)).join('')}</div>`).join('')}`).join('')}
    </div></div>`;

    const teacherView = `<div class="branch-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">${scoped('teachers').map(t => {
      const slots = list.filter(s => s.teacherId === t.id);
      const tHours = Math.round(slots.reduce((a, s) => a + slotDurationHours(s), 0) * 10) / 10;
      const monthlyCa = monthlyScheduleOccurrences(slots, today().slice(0, 7));
      const linkedUser = store.table('users').find(u => u.teacherId === t.id);
      const studentCount = scoped('students').filter(s => s.teacherId === t.id).length;
      return `<div class="card" style="padding:16px"><div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
        <span class="student-avatar" style="background:${t.color};color:#475569;width:38px;height:38px;font-size:13px">${h(initials(t.name.replace(/^(Cô|Thầy)\s*/, '')))}</span>
        <div><strong style="font-size:13.5px">${h(t.name)}</strong><div class="cell-sub">${h(branchName(t.branchId))} · ${fmtMoney(t.unitPrice)}/ca</div></div></div>
        <div class="summary-box" style="margin:0"><div class="summary-row"><span>Số ca / tuần</span><strong>${slots.length}</strong></div>
        <div class="summary-row"><span>Học viên phụ trách</span><strong>${studentCount}</strong></div>
        <div class="summary-row"><span>Giờ dạy</span><strong>${tHours} giờ</strong></div>
        <div class="summary-row total"><span>Ước tính lương tháng</span><strong>${fmtMoney(monthlyCa * t.unitPrice)}</strong></div></div>
        ${isTeacher() ? '' : `<div style="display:flex;gap:7px;flex-wrap:wrap;margin-top:12px">
          <button class="btn btn-outline btn-sm" data-edit-teacher="${t.id}">${icon('edit')} Sửa</button>
          ${isAdmin() ? (linkedUser ? `<span class="chip chip-green">${icon('checkCircle')} ${h(linkedUser.username)}</span>` : `<button class="btn btn-outline btn-sm" data-create-account="${t.id}">${icon('user')} Tạo tài khoản</button>`) : ''}
          <button class="btn btn-ghost btn-sm" style="color:#dc2626" data-del-teacher="${t.id}">${icon('trash')} Xóa</button>
        </div>`}</div>`;
    }).join('')}</div>`;

    return `
      <div class="page-head"><div><h1>Lịch giáo viên</h1><p>${list.length} ca / tuần · ${scoped('teachers').length} giáo viên · ${totalHours} giờ dạy</p></div>
        <div class="page-actions"><button class="btn btn-outline" data-attendance>${icon('calendarCheck')}<span class="label">Điểm danh</span></button><button class="btn btn-outline" data-export="excel">${icon('download')}<span class="label">${t('common.excel')}</span></button><button class="btn btn-outline" data-export="pdf">${icon('print')}<span class="label">${t('common.pdf')}</span></button>${st.tab === 'teacher' && !isTeacher() ? `<button class="btn btn-primary" data-add-teacher>${icon('plus')}<span class="label">Thêm giáo viên</span></button>` : isTeacher() ? '' : `<button class="btn btn-primary" data-add>${icon('plus')}<span class="label">Thêm ca dạy</span></button>`}</div></div>
      <div class="card data-card">
        <div class="card-head" style="border-bottom:0;padding-bottom:0"><div class="tabs">
          <button class="tab ${st.tab === 'week' ? 'active' : ''}" data-tab="week">Lịch tuần</button>
          <button class="tab ${st.tab === 'teacher' ? 'active' : ''}" data-tab="teacher">Giáo viên</button></div></div>
        <div class="card-body tight"><div class="filter-row" style="margin-bottom:0">
          <div class="search-box">${icon('search')}<input class="input" id="sc-q" value="${h(st.q)}" placeholder="Tìm giáo viên..."></div>
          <select class="select filter-select" id="sc-branch"><option value="">${t('common.branch')}</option>${scoped('branches').map(b => `<option value="${b.id}" ${st.branch === b.id ? 'selected' : ''}>${h(b.name)}</option>`).join('')}</select>
          <select class="select filter-select" id="sc-teacher"><option value="">${t('common.teacher')}</option>${scoped('teachers').map(x => `<option value="${x.id}" ${st.teacher === x.id ? 'selected' : ''}>${h(x.name)}</option>`).join('')}</select>
          <select class="select filter-select" id="sc-shift"><option value="">Buổi</option><option value="sáng" ${st.shift === 'sáng' ? 'selected' : ''}>Sáng</option><option value="chiều" ${st.shift === 'chiều' ? 'selected' : ''}>Chiều</option><option value="tối" ${st.shift === 'tối' ? 'selected' : ''}>Tối</option></select>
        </div></div>
        <div class="card-body scroll-body">${st.tab === 'week' ? week : teacherView}</div>
      </div>`;
  },

  mount(root) {
    const self = this;
    $$('[data-tab]', root).forEach(b => b.onclick = () => { self.state.tab = b.dataset.tab; APP.rerender(); });
    const q = $('#sc-q', root); q.addEventListener('input', debounce(() => { self.state.q = q.value; APP.rerender(); }, 200));
    ['branch', 'teacher', 'shift'].forEach(k => { const el = $('#sc-' + k, root); if (el) el.onchange = () => { self.state[k] = el.value; APP.rerender(); }; });
    const attendanceBtn = $('[data-attendance]', root);
    if (attendanceBtn) attendanceBtn.onclick = () => sessionAttendanceModal(today());
    const addBtn = $('[data-add]', root);
    if (addBtn) addBtn.onclick = () => slotModal(null);
    const addTeacherBtn = $('[data-add-teacher]', root);
    if (addTeacherBtn) addTeacherBtn.onclick = () => teacherModal(null);
    $$('[data-edit-teacher]', root).forEach(b => b.onclick = () => teacherModal(store.find('teachers', x => x.id === b.dataset.editTeacher)));
    $$('[data-del-teacher]', root).forEach(b => b.onclick = () => deleteTeacher(b.dataset.delTeacher));
    $$('[data-create-account]', root).forEach(b => b.onclick = () => userModal(null, { teacherId: b.dataset.createAccount }));
    $$('[data-slot]', root).forEach(el => el.onclick = () => { if (!isTeacher()) slotModal(store.find('schedules', x => x.id === el.dataset.slot)); });
    $('[data-export="excel"]', root).onclick = () => exportExcel('lich-giao-vien', ['Ngày','Buổi','Giờ','Giáo viên','Cơ sở'],
      self.filtered().map(s => [[2,'T2','T3','T4','T5','T6','T7','CN'][s.day - 2], s.shift, s.start + '-' + s.end, teacherName(s.teacherId), branchName(s.branchId)]));
    $('[data-export="pdf"]', root).onclick = () => exportPdfTable('Lịch làm việc giáo viên', ['Ngày','Buổi','Giờ','Giáo viên','Cơ sở'],
      self.filtered().map(s => [[2,'T2','T3','T4','T5','T6','T7','CN'][s.day - 2], s.shift, s.start + '-' + s.end, teacherName(s.teacherId), branchName(s.branchId)]));
  }
};

function slotModal(sc) {
  if (isTeacher()) { toast('Giáo viên chỉ xem lịch dạy của mình', 'error'); return; }
  const isEdit = !!sc;
  const html = `${modalHead(isEdit ? 'Sửa ca dạy' : 'Thêm ca dạy', 'calendar', 'sm')}<div class="modal-body"><div class="form-grid two">
    <div class="field"><label>Giáo viên</label><select class="select" id="sl-t">${scoped('teachers').map(t => `<option value="${t.id}" ${sc?.teacherId === t.id ? 'selected' : ''}>${h(t.name)}</option>`).join('')}</select></div>
    <div class="field"><label>Cơ sở</label><select class="select" id="sl-b">${scoped('branches').map(b => `<option value="${b.id}" ${sc?.branchId === b.id ? 'selected' : ''}>${h(b.name)}</option>`).join('')}</select></div>
    <div class="field"><label>Ngày trong tuần</label><select class="select" id="sl-d">${[2,3,4,5,6,7,8].map(d => `<option value="${d}" ${sc?.day === d ? 'selected' : ''}>${['','','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','Chủ nhật'][d]}</option>`).join('')}</select></div>
    <div class="field"><label>Buổi</label><select class="select" id="sl-s"><option value="sáng" ${sc?.shift === 'sáng' ? 'selected' : ''}>Sáng</option><option value="chiều" ${sc?.shift === 'chiều' ? 'selected' : ''}>Chiều</option><option value="tối" ${sc?.shift === 'tối' ? 'selected' : ''}>Tối</option></select></div>
    <div class="field"><label>Bắt đầu (HH:MM)</label><input class="input" id="sl-a" type="time" value="${h(sc?.start || '08:00')}"></div>
    <div class="field"><label>Kết thúc (HH:MM)</label><input class="input" id="sl-e" type="time" value="${h(sc?.end || '09:30')}"></div>
    <div class="field span-2"><label>Học viên trong ca</label><div id="sl-students" style="display:flex;flex-direction:column;gap:7px;max-height:190px;overflow:auto;border:1px solid #e6ebf2;border-radius:10px;padding:10px;background:#f8fafc"></div><p class="muted" style="font-size:11px;margin:6px 0 0">Danh sách lọc theo cơ sở của ca; học viên đã gắn trước đó vẫn được giữ để bỏ chọn.</p></div>
  </div></div><div class="modal-foot">
    ${isEdit ? `<button class="btn btn-danger" id="sl-del" style="margin-right:auto">${icon('trash')} Xóa ca</button>` : ''}
    <button class="btn btn-outline" data-close>Huỷ</button><button class="btn btn-primary" id="sl-save">${icon('check')} ${isEdit ? 'Lưu' : 'Thêm'}</button></div>`;
  openModal(html, modal => {
    const selected = new Set(sc?.studentIds || []);
    const renderStudents = () => {
      $$('.sl-student', modal).forEach(cb => { if (cb.checked) selected.add(cb.value); else selected.delete(cb.value); });
      const branch = $('#sl-b', modal).value, teacher = $('#sl-t', modal).value;
      let list = scoped('students').filter(s => s.branchId === branch);
      if (!list.length) list = scoped('students').filter(s => s.teacherId === teacher);
      if (!list.length) list = scoped('students');
      const selectedStudents = [...selected].map(studentById).filter(Boolean).filter(s => !list.some(x => x.id === s.id));
      list = [...selectedStudents, ...list];
      $('#sl-students', modal).innerHTML = list.length ? list.map(s => `<label style="display:flex;gap:8px;align-items:center;font-size:12.5px;cursor:pointer"><input type="checkbox" class="sl-student" value="${s.id}" ${selected.has(s.id) ? 'checked' : ''}><span><strong>${h(s.name)}</strong> · ${h(s.nickname || '')} · ${h(branchName(s.branchId))}</span></label>`).join('') : '<p class="muted" style="margin:0;font-size:12px">Chưa có học viên trong phạm vi này.</p>';
    };
    ['sl-t', 'sl-b'].forEach(id => $('#' + id, modal).addEventListener('change', renderStudents));
    renderStudents();
    $('#sl-save', modal).onclick = () => {
      const start = $('#sl-a', modal).value.trim(), end = $('#sl-e', modal).value.trim();
      const m1 = timeToMinutes(start), m2 = timeToMinutes(end);
      if (!Number.isFinite(m1) || !Number.isFinite(m2) || m2 <= m1) { toast('Giờ kết thúc phải sau giờ bắt đầu', 'error'); return; }
      const rec = { teacherId: $('#sl-t', modal).value, branchId: $('#sl-b', modal).value, day: Number($('#sl-d', modal).value), shift: $('#sl-s', modal).value, start, end, studentIds: $$('.sl-student:checked', modal).map(cb => cb.value) };
      if (!rec.teacherId || !rec.branchId) { toast('Thiếu thông tin giáo viên hoặc cơ sở', 'error'); return; }
      if (isEdit) store.update('schedules', sc.id, rec);
      else store.insert('schedules', { id: uid('sc'), ...rec });
      closeModal(); toast(isEdit ? 'Đã cập nhật ca dạy' : 'Đã thêm ca dạy'); APP.rerender();
    };
    $('#sl-del', modal)?.addEventListener('click', () => {
      confirmModal('Xóa ca dạy này?', () => { store.remove('schedules', sc.id); toast('Đã xóa ca dạy'); APP.rerender(); });
    });
  });
}
