window.PAGES = window.PAGES || {};

PAGES.users = {
  title: () => t('page.users'),
  render() {
    const users = store.table('users');
    return `
      <div class="page-head"><div><h1>Người dùng</h1><p>Quản trị viên thấy toàn bộ. Quản lý cơ sở chỉ thấy học viên, học phí, lịch của cơ sở được giao, không xem lương. Giáo viên chỉ thấy lớp, lịch dạy, báo cáo và lương của mình.</p></div>
        <div class="page-actions"><button class="btn btn-primary" data-add>${icon('plus')}<span class="label">Thêm người dùng</span></button></div></div>
      <div class="card data-card"><div class="card-body tight"><div class="filter-row" style="margin-bottom:0"><div class="search-box">${icon('search')}<input class="input" id="u-q" placeholder="Tìm người dùng..."></div></div></div>
        <div class="table-scroll"><table class="data"><thead><tr><th>Người dùng</th><th>Tài khoản</th><th>Vai trò</th><th>Phạm vi</th><th>Điện thoại</th><th>Trạng thái</th><th></th></tr></thead>
          <tbody id="u-rows">${this.rows(users)}</tbody></table></div>
        <div class="pagination"><span>Hiển thị 1–${users.length} / ${users.length} người dùng</span></div></div>`;
  },
  rows(users) {
    if (!users.length) return `<tr><td colspan="7"><div class="empty">${icon('users')}<div>Không có người dùng.</div></div></td></tr>`;
    return users.map(u => `<tr>
      <td><div class="cell-main"><span class="student-avatar" style="background:#dbeafe;color:#1d4ed8">${h(initials(u.displayName))}</span>
        <div><strong>${h(u.displayName)}</strong><div class="cell-sub">${h(u.createdAt)}</div></div></div></td>
      <td class="cell-mono"><strong>${h(u.username)}</strong></td>
      <td><span class="chip ${u.role === 'admin' ? 'chip-purple' : u.role === 'teacher' ? 'chip-green' : 'chip-blue'}">${icon(u.role === 'admin' ? 'shield' : u.role === 'teacher' ? 'award' : 'briefcase')} ${roleLabel(u.role)}</span></td>
      <td>${u.role === 'admin' ? '<span class="muted">Tất cả</span>' : u.role === 'teacher' ? `<strong>${h(teacherName(u.teacherId))}</strong>${u.teacherId ? `<div class="cell-sub">${h(branchName(store.find('teachers', t => t.id === u.teacherId)?.branchId))}</div>` : ''}` : (u.branches || []).map(b => branchChip(b)).join(' ')}</td>
      <td class="cell-mono">${h(u.phone || '—')}</td>
      <td><span class="chip chip-green">${icon('checkCircle')} Hoạt động</span></td>
      <td style="white-space:nowrap"><button class="icon-btn" data-edit="${u.id}">${icon('edit')}</button>
        ${u.username === 'admin' ? '' : `<button class="icon-btn" data-del="${u.id}">${icon('trash')}</button>`}</td>
    </tr>`).join('');
  },
  mount(root) {
    const self = this;
    $('[data-add]', root).onclick = () => userModal(null);
    const q = $('#u-q', root);
    q.addEventListener('input', debounce(() => {
      const v = q.value.toLowerCase();
      $('#u-rows', root).innerHTML = self.rows(store.table('users').filter(u => [u.displayName, u.username, teacherName(u.teacherId), roleLabel(u.role)].some(x => (x || '').toLowerCase().includes(v))));
      bind();
    }, 160));
    const bind = () => {
      $$('[data-edit]', root).forEach(b => b.onclick = () => userModal(store.find('users', u => u.id === b.dataset.edit)));
      $$('[data-del]', root).forEach(b => b.onclick = () => confirmModal('Xóa người dùng này?', () => { store.remove('users', b.dataset.del); toast('Đã xóa người dùng'); APP.rerender(); }));
    };
    bind();
  }
};
