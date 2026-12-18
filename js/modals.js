/* Hệ thống modal dùng chung */
let activeModal = null;
let pendingSize = ''; // modalHead truyền size sang openModal

function openModal(html, onMount, opts = {}) {
  closeModal();
  const size = opts.size || pendingSize;
  pendingSize = '';
  const back = document.createElement('div');
  back.className = 'backdrop' + (opts.drawer ? ' drawer-backdrop' : '');
  back.innerHTML = `<div class="modal ${size}${opts.drawer ? ' drawer' : ''}" role="dialog" aria-modal="true">${html}</div>`;
  document.body.appendChild(back);
  activeModal = back;
  back.addEventListener('mousedown', e => { if (e.target === back) closeModal(); });
  $$('[data-close]', back).forEach(b => b.addEventListener('click', closeModal));
  if (onMount) onMount(back.querySelector('.modal'));
  return back;
}
/* Form/d modal nhiều nội dung: panel phải, full chiều cao */
function openDrawer(html, onMount) { return openModal(html, onMount, { drawer: true }); }
function closeModal() { if (activeModal) { activeModal.remove(); activeModal = null; } }
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

function modalHead(title, iconName = 'plus', size = '') {
  pendingSize = size;
  return `<div class="modal-head"><h2>${icon(iconName)} ${title}</h2><button class="icon-btn" data-close aria-label="Đóng">${icon('close')}</button></div>`;
}

/* ---------- Đăng ký học viên ---------- */
function studentFormModal(student, onDone) {
  if (isTeacher()) { toast('Giáo viên không có quyền đăng ký / sửa học viên', 'error'); return; }
  const isEdit = !!student;
  const branches = scoped('branches');
  const teachers = scoped('teachers');
  const s = student || {
    name: '', nickname: '', phone: '09xxxxxxxxx', parentName: '', branchId: branches[0]?.id || '',
    teacherId: '', courseMonths: 3, startDate: today(), fee: 2300000, discount: 0, paid: 0,
    method: 'Chuyển khoản', paidDate: today(), note: '', status: 'active'
  };
  const feeFor = m => (store.table('packages').find(p => p.months === m)?.price || 0);
  const end = addDays(addMonths(s.startDate, s.courseMonths), -1);
  const renewal = addMonths(s.startDate, s.courseMonths);

  const html = `${modalHead(isEdit ? 'Sửa thông tin học viên' : 'Đăng ký học viên mới', isEdit ? 'edit' : 'users')}
    <div class="modal-body">
      <div class="form-section-title">${icon('users')} Thông tin học viên</div>
      <div class="form-grid">
        <div class="field"><label>Tên học viên *</label><input class="input" id="f-name" value="${h(s.name)}" placeholder="Nguyễn Minh Anh"></div>
        <div class="field"><label>Tên ở nhà</label><input class="input" id="f-nick" value="${h(s.nickname)}" placeholder="Miu"></div>
        <div class="field"><label>Số điện thoại (phụ huynh) *</label><input class="input" id="f-phone" value="${h(s.phone)}"></div>
        <div class="field"><label>Tên phụ huynh</label><input class="input" id="f-parent" value="${h(s.parentName)}" placeholder="Chị Thu Hà"></div>
        <div class="field"><label>Cơ sở *</label><select class="select" id="f-branch">${branches.map(b => `<option value="${b.id}" ${b.id === s.branchId ? 'selected' : ''}>${h(b.name)}</option>`).join('')}</select></div>
        <div class="field"><label>Giáo viên phụ trách</label><select class="select" id="f-teacher"><option value="">Không bắt buộc</option>${teachers.map(t => `<option value="${t.id}" ${t.id === s.teacherId ? 'selected' : ''}>${h(t.name)}</option>`).join('')}</select></div>
        <div class="field span-3"><label>Ghi chú học viên</label><input class="input" id="f-note" value="${h(s.note)}"></div>
      </div>
      <div class="form-section-title" style="margin-top:22px">${icon('book')} Khoá đăng ký</div>
      <div class="duration-grid" id="f-months">${store.table('packages').map(p => `
        <button type="button" class="duration-item ${p.months === s.courseMonths ? 'active' : ''}" data-m="${p.months}">
          <strong>${p.months} th</strong><span>${p.price >= 1e6 ? (p.price / 1e6).toFixed(1).replace('.', ',').replace(',0', '') + 'tr' : (p.price / 1000).toFixed(0) + 'k'}</span></button>`).join('')}</div>
      <div class="form-grid" style="margin-top:16px">
        <div class="field"><label>Ngày bắt đầu *</label><input type="date" class="input" id="f-start" value="${s.startDate}"></div>
        <div class="field"><label>Ngày kết thúc (tự tính)</label><input class="input" id="f-end" value="${fmtDate(end)}" readonly></div>
        <div class="field"><label>Ngày tái đóng học phí</label><input class="input" id="f-renew" value="${fmtDate(renewal)}" readonly></div>
        <div class="field"><label>Học phí gói</label><input class="input" id="f-fee" value="${s.fee}" type="number"></div>
        <div class="field"><label>Giảm giá</label><input class="input" id="f-disc" value="${s.discount}" type="number"></div>
        <div class="field"><label>Thu ngay</label><input class="input" id="f-paid" value="${s.paid}" type="number"></div>
        <div class="field"><label>Hình thức</label><select class="select" id="f-method"><option ${s.method === 'Chuyển khoản' ? 'selected' : ''}>Chuyển khoản</option><option ${s.method === 'Tiền mặt' ? 'selected' : ''}>Tiền mặt</option></select></div>
        <div class="field"><label>Ngày thu</label><input type="date" class="input" id="f-paiddate" value="${s.paidDate || today()}"></div>
      </div>
      <div class="summary-box">
        <div class="summary-row"><span>Học phí gói <span id="sum-months">${s.courseMonths} tháng</span></span><strong id="sum-fee">${fmtMoney(s.fee)}</strong></div>
        <div class="summary-row"><span>Giảm giá</span><strong id="sum-disc">− ${fmtMoney(s.discount)}</strong></div>
        <div class="summary-row"><span>Phải thu</span><strong id="sum-due">${fmtMoney(s.fee - s.discount)}</strong></div>
        <div class="summary-row"><span>Thu ngay</span><strong id="sum-paid">${fmtMoney(s.paid)}</strong></div>
        <div class="summary-row total"><span>Còn nợ</span><strong class="danger" id="sum-debt">${fmtMoney(Math.max(0, s.fee - s.discount - s.paid))}</strong></div>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>${t('common.cancel')}</button>
      <button class="btn btn-primary" id="f-save">${icon('check')} ${isEdit ? 'Lưu thay đổi' : 'Đăng ký & xem phiếu'}</button></div>`;

  openDrawer(html, modal => {
    let months = s.courseMonths;
    const refresh = () => {
      const start = $('#f-start', modal).value || today();
      const end = addDays(addMonths(start, months), -1), renewal = addMonths(start, months);
      $('#f-end', modal).value = fmtDate(end);
      $('#f-renew', modal).value = fmtDate(renewal);
      const fee = Number($('#f-fee', modal).value) || 0, disc = Number($('#f-disc', modal).value) || 0, paid = Number($('#f-paid', modal).value) || 0;
      $('#sum-months', modal).textContent = months + ' tháng';
      $('#sum-fee', modal).textContent = fmtMoney(fee);
      $('#sum-disc', modal).textContent = '− ' + fmtMoney(disc);
      $('#sum-due', modal).textContent = fmtMoney(Math.max(0, fee - disc));
      $('#sum-paid', modal).textContent = fmtMoney(paid);
      $('#sum-debt', modal).textContent = fmtMoney(Math.max(0, fee - disc - paid));
    };
    $$('.duration-item', modal).forEach(b => b.addEventListener('click', () => {
      months = Number(b.dataset.m);
      $$('.duration-item', modal).forEach(x => x.classList.toggle('active', x === b));
      $('#f-fee', modal).value = feeFor(months);
      refresh();
    }));
    ['f-start', 'f-fee', 'f-disc', 'f-paid'].forEach(id => $('#' + id, modal).addEventListener('input', refresh));
    $('#f-save', modal).addEventListener('click', () => {
      const name = $('#f-name', modal).value.trim();
      if (!name) { toast('Vui lòng nhập tên học viên', 'error'); return; }
      const branchId = $('#f-branch', modal).value;
      if (!branchId) { toast('Vui lòng chọn hoặc tạo cơ sở trước', 'error'); return; }
      const start = $('#f-start', modal).value || today();
      const rec = {
        name, nickname: $('#f-nick', modal).value.trim(), phone: $('#f-phone', modal).value.trim(),
        parentName: $('#f-parent', modal).value.trim(), branchId,
        teacherId: $('#f-teacher', modal).value, courseMonths: months, startDate: start,
        endDate: addDays(addMonths(start, months), -1), renewalDate: addMonths(start, months),
        fee: Math.max(0, Number($('#f-fee', modal).value) || 0),
        discount: Math.max(0, Number($('#f-disc', modal).value) || 0),
        paid: Math.max(0, Number($('#f-paid', modal).value) || 0), method: $('#f-method', modal).value,
        paidDate: $('#f-paiddate', modal).value, note: $('#f-note', modal).value.trim(),
        status: s.status || 'active'
      };
      let id, createdReceiptId = null;
      if (isEdit) {
        store.update('students', s.id, rec); id = s.id;
        const latestR = receiptByStudent(s.id);
        if (latestR) store.update('receipts', latestR.id, { total: Math.max(0, rec.fee - rec.discount), paid: rec.paid, months, renewalDate: rec.renewalDate, branchId: rec.branchId });
        const current = latestEnrollmentOf(id);
        if (current) store.update('enrollments', current.id, {
          months, startDate: rec.startDate, endDate: rec.endDate, renewalDate: rec.renewalDate,
          fee: rec.fee, discount: rec.discount, paid: rec.paid, status: rec.status
        });
      } else {
        rec.id = uid('s');
        rec.code = nextCode('students', 'HV');
        rec.createdAt = start;
        const row = store.insert('students', rec); id = row.id;
        const receipt = store.insert('receipts', { id: uid('p'), code: nextCode('receipts', 'P'), studentId: id, issueDate: start, renewalDate: rec.renewalDate, total: Math.max(0, rec.fee - rec.discount), paid: rec.paid, months, branchId: rec.branchId, note: '' });
        createdReceiptId = receipt.id;
        store.insert('enrollments', {
          id: uid('en'), studentId: id, code: rec.code + '-1', months, startDate: rec.startDate,
          endDate: rec.endDate, renewalDate: rec.renewalDate, fee: rec.fee, discount: rec.discount,
          paid: rec.paid, status: rec.status, note: '', createdAt: start
        });
        if (rec.paid > 0) store.insert('payments', { id: uid('pay'), studentId: id, receiptId: receipt.id, amount: rec.paid, method: rec.method, paidAt: rec.paidDate, note: 'Thu khi đăng ký' });
      }
      closeModal();
      toast(isEdit ? 'Đã lưu thay đổi' : 'Đã đăng ký học viên');
      if (onDone) onDone(id);
      if (!isEdit && createdReceiptId) receiptModal(createdReceiptId);
    });
  });
}

/* ---------- Giao dịch học phí: sửa / hủy / tính lại ---------- */
function findReceiptForPayment(payment) {
  if (!payment) return null;
  if (payment.receiptId) {
    const byId = store.find('receipts', r => r.id === payment.receiptId);
    if (byId) return byId;
  }
  const list = receiptsOf(payment.studentId);
  if (!list.length) return null;
  const paidAt = payment.paidAt || '';
  return list.find(r => paidAt >= (r.issueDate || '') && paidAt <= (r.renewalDate || ''))
    || list.find(r => (r.issueDate || '') <= paidAt)
    || list[0];
}
function enrollmentForReceipt(receipt) {
  if (!receipt) return null;
  const ens = enrollmentsOf(receipt.studentId);
  return ens.find(e => e.startDate === receipt.issueDate && e.renewalDate === receipt.renewalDate)
    || ens.filter(e => (e.startDate || '') <= (receipt.issueDate || '')).sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))[0]
    || ens.sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''))[0];
}
function applyPaymentDelta(student, receipt, delta, paidAt, method) {
  if (!student || !receipt || !delta) return 0;
  const before = Math.max(0, Number(receipt.paid) || 0);
  const after = Math.max(0, Math.min(Math.max(0, Number(receipt.total) || 0), before + delta));
  const applied = after - before;
  if (!applied) return 0;
  store.update('receipts', receipt.id, { paid: after });
  const en = enrollmentForReceipt(receipt);
  if (en) {
    const enAfter = Math.max(0, Math.min(netFee(en), (Number(en.paid) || 0) + applied));
    store.update('enrollments', en.id, { paid: enAfter });
    const latest = latestEnrollmentOf(student.id);
    if (latest && latest.id === en.id) {
      const patch = { paid: enAfter };
      if (applied > 0) { patch.paidDate = paidAt || today(); patch.method = method || student.method; }
      store.update('students', student.id, patch);
    }
  }
  return applied;
}
function paymentEditModal(paymentId) {
  if (isTeacher()) { toast('Giáo viên không có quyền sửa giao dịch', 'error'); return; }
  const p = store.find('payments', x => x.id === paymentId); if (!p) return;
  const s = studentById(p.studentId);
  const receipts = receiptsOf(p.studentId);
  const currentReceipt = findReceiptForPayment(p);
  const html = `${modalHead('Sửa giao dịch thu', 'wallet', 'sm')}
    <div class="modal-body">
      <p class="muted" style="font-size:12.5px;margin-top:0">${h(s?.name || '')} · Phiếu hiện tại: <strong>${h(currentReceipt?.code || '—')}</strong></p>
      <div class="form-grid two">
        <div class="field"><label>Phiếu thu</label><select class="select" id="pe-receipt">${receipts.map(r => `<option value="${r.id}" ${r.id === currentReceipt?.id ? 'selected' : ''}>${h(r.code)} · ${fmtDate(r.issueDate)} · còn ${fmtMoney(Math.max(0, r.total - r.paid))}</option>`).join('') || '<option value="">Chưa có phiếu</option>'}</select></div>
        <div class="field"><label>Số tiền (₫)</label><input class="input" type="number" min="0" id="pe-amount" value="${Number(p.amount) || 0}"></div>
        <div class="field"><label>Hình thức</label><select class="select" id="pe-method"><option ${p.method === 'Chuyển khoản' ? 'selected' : ''}>Chuyển khoản</option><option ${p.method === 'Tiền mặt' ? 'selected' : ''}>Tiền mặt</option></select></div>
        <div class="field"><label>Ngày thu</label><input class="input" type="date" id="pe-date" value="${h(p.paidAt || today())}"></div>
        <div class="field span-2"><label>Ghi chú</label><input class="input" id="pe-note" value="${h(p.note || '')}"></div>
      </div>
      <div class="paper-tip" style="margin-top:14px">${icon('info')} Lưu thay đổi sẽ tính lại số đã thu/còn nợ của phiếu, khoá học và học viên.</div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button>
      <button class="btn btn-primary" id="pe-save">${icon('check')} Lưu giao dịch</button></div>`;
  openModal(html, modal => {
    $('#pe-save', modal).onclick = () => {
      const newReceipt = store.find('receipts', r => r.id === $('#pe-receipt', modal).value) || currentReceipt;
      const newAmount = Math.max(0, Number($('#pe-amount', modal).value) || 0);
      const newPaidAt = $('#pe-date', modal).value || today();
      const newMethod = $('#pe-method', modal).value;
      if (!s || !newReceipt) { toast('Chưa có phiếu thu để tính lại', 'error'); return; }
      if (newAmount <= 0) { toast('Số tiền phải lớn hơn 0', 'error'); return; }
      const oldAmount = Number(p.amount) || 0;
      if (currentReceipt && newReceipt.id === currentReceipt.id) {
        const maxAllowed = Math.max(0, (Number(currentReceipt.total) || 0) - (Number(currentReceipt.paid) || 0) + oldAmount);
        if (newAmount > maxAllowed) { toast('Số tiền vượt quá tổng phiếu', 'error'); return; }
        applyPaymentDelta(s, currentReceipt, newAmount - oldAmount, newPaidAt, newMethod);
      } else {
        if (newAmount > Math.max(0, (Number(newReceipt.total) || 0) - (Number(newReceipt.paid) || 0))) { toast('Số tiền vượt quá số còn nợ của phiếu mới', 'error'); return; }
        if (currentReceipt) applyPaymentDelta(s, currentReceipt, -oldAmount, newPaidAt, newMethod);
        applyPaymentDelta(s, newReceipt, newAmount, newPaidAt, newMethod);
      }
      store.update('payments', p.id, { receiptId: newReceipt.id, amount: newAmount, method: newMethod, paidAt: newPaidAt, note: $('#pe-note', modal).value.trim() });
      closeModal(); toast('Đã cập nhật giao dịch'); studentDetailModal(s.id);
    };
  });
}
function deletePayment(paymentId) {
  if (isTeacher()) { toast('Giáo viên không có quyền hủy giao dịch', 'error'); return; }
  const p = store.find('payments', x => x.id === paymentId); if (!p) return;
  const s = studentById(p.studentId);
  confirmModal('Hủy giao dịch ' + fmtMoney(p.amount) + '? Số đã thu sẽ được tính lại.', () => {
    const receipt = findReceiptForPayment(p);
    if (s && receipt) applyPaymentDelta(s, receipt, -Number(p.amount || 0), p.paidAt, p.method);
    store.remove('payments', p.id);
    toast('Đã hủy giao dịch');
    if (s) studentDetailModal(s.id); else APP.rerender();
  });
}
function deleteStudent(studentId) {
  if (isTeacher()) { toast('Giáo viên không có quyền xóa học viên', 'error'); return; }
  const s = studentById(studentId); if (!s) return;
  confirmModal('Xóa học viên ' + s.name + ' và toàn bộ khoá, phiếu, giao dịch, báo cáo, điểm danh buổi học liên quan?', () => {
    store.data.students = store.data.students.filter(x => x.id !== studentId);
    store.data.enrollments = store.table('enrollments').filter(x => x.studentId !== studentId);
    store.data.receipts = store.table('receipts').filter(x => x.studentId !== studentId);
    store.data.payments = store.table('payments').filter(x => x.studentId !== studentId);
    store.data.reports = store.table('reports').filter(x => x.studentId !== studentId);
    store.data.sessionLogs = store.table('sessionLogs').filter(x => x.studentId !== studentId);
    store.data.parentLinks = store.table('parentLinks').filter(x => x.studentId !== studentId);
    store.data.notifications = store.table('notifications').filter(x => x.studentId !== studentId);
    store.data.schedules = store.table('schedules').map(sc => ({ ...sc, studentIds: (sc.studentIds || []).filter(id => id !== studentId) }));
    store.save();
    closeModal(); toast('Đã xóa học viên');
    if (APP.current === 'students') APP.rerender(); else APP.navigate('students');
  });
}

/* ---------- Chi tiết học viên ---------- */
function studentDetailModal(id) {
  const s = studentById(id); if (!s) return;
  const r = receiptByStudent(id), reps = reportsOf(id);
  const ens = enrollmentsOf(id).sort((a, b) => b.startDate.localeCompare(a.startDate));
  const st = statusOf(s);
  const html = `${modalHead('Hồ sơ học viên', 'user', 'sm')}
    <div class="modal-body">
      <div class="paper-head" style="border-bottom-color:#e6ebf2;margin-bottom:14px">
        <div class="student-avatar" style="width:46px;height:46px;font-size:15px;${avatarStyle(s.name)}">${h(initials(s.name))}</div>
        <div class="t"><strong style="font-size:16px">${h(s.name)}</strong><small>${h(s.code)} · ${h(branchName(s.branchId))}</small></div>
        <div><span class="chip ${st.chip}">${icon(st.icon)} ${st.label}</span></div>
      </div>
      <div class="kv-row"><span>Tên ở nhà</span><strong>${h(s.nickname || '—')}</strong></div>
      <div class="kv-row"><span>Số điện thoại</span><strong>${h(s.phone)}</strong></div>
      <div class="kv-row"><span>Phụ huynh</span><strong>${h(s.parentName || '—')}</strong></div>
      <div class="kv-row"><span>Giáo viên phụ trách</span><strong>${h(teacherName(s.teacherId))}</strong></div>
      <div class="kv-row"><span>Ngày ghi danh</span><strong>${fmtDate(s.startDate)}</strong></div>
      <div class="kv-row"><span>Khoá hiện tại</span><strong>${s.courseMonths} tháng · ${fmtDate(s.startDate)} – ${fmtDate(s.endDate)}</strong></div>
      <div class="kv-row"><span>Ngày tái đóng học phí</span><strong>${fmtDate(s.renewalDate)} · còn ${Math.max(0, daysBetween(today(), s.renewalDate))} ngày</strong></div>
      <div class="kv-row"><span>Ghi chú</span><strong>${h(s.note || '—')}</strong></div>
      ${isTeacher() ? '' : `<div class="summary-box" style="margin-top:14px">
        <div class="summary-row"><span>Học phí gói</span><strong>${fmtMoney(s.fee)}</strong></div>
        ${Number(s.discount) > 0 ? `<div class="summary-row"><span>Giảm giá</span><strong>− ${fmtMoney(s.discount)}</strong></div>` : ''}
        <div class="summary-row"><span>Phải thu</span><strong>${fmtMoney(netFee(s))}</strong></div>
        <div class="summary-row"><span>Đã thu</span><strong>${fmtMoney(s.paid)}</strong></div>
        <div class="summary-row total"><span>Còn nợ</span><strong class="danger">${fmtMoney(debtOf(s))}</strong></div>
      </div>`}
      ${isTeacher() ? '' : `<div class="paper-section-title">${icon('wallet')} Lịch sử giao dịch (${paymentsOf(id).length})</div>
      ${paymentsOf(id).sort((a, b) => (b.paidAt || '').localeCompare(a.paidAt || '')).map(p => {
        const rec = findReceiptForPayment(p);
        return `<div class="mini-item"><span class="icon-box tint-green">${icon('wallet')}</span>
          <div class="t"><strong>${fmtMoney(p.amount)}</strong><span>${fmtDate(p.paidAt)} · ${h(p.method || '')}${rec ? ' · ' + h(rec.code) : ''}${p.note ? ' · ' + h(p.note) : ''}</span></div>
          <button class="icon-btn" data-edit-payment="${p.id}" title="Sửa giao dịch">${icon('edit')}</button>
          <button class="icon-btn" data-del-payment="${p.id}" title="Hủy giao dịch" style="color:#dc2626">${icon('trash')}</button></div>`;
      }).join('') || '<p class="muted">Chưa có giao dịch thu tiền.</p>'}`}
      ${isTeacher() ? '' : (() => { const pl = activeParentLink(id); return `<div class="paper-section-title">${icon('qr')} Liên kết tra cứu phụ huynh</div>
      <div class="mini-item"><span class="icon-box tint-blue">${icon('qr')}</span><div class="t"><strong>${pl ? 'Link đang hiệu lực đến ' + fmtDate(pl.expiresAt) : 'Chưa có link đang hiệu lực'}</strong><span>${pl ? (pl.lastViewedAt ? 'Phụ huynh xem lần cuối ' + fmtDate(String(pl.lastViewedAt).slice(0, 10)) + ' · ' : '') + (Number(pl.viewCount) || 0) + ' lượt xem' : 'Tạo link để phụ huynh xem lịch, học phí, báo cáo'}</span></div>
      <button class="btn btn-outline btn-sm" id="d-parent">${icon('qr')} Quản lý link</button></div>`; })()}
      <div class="paper-section-title">${icon('layers')} Lịch sử khoá học (${ens.length})</div>
      ${ens.map((e, idx) => `<div class="mini-item"><span class="icon-box ${idx === 0 ? 'tint-blue' : 'tint-slate'}">${icon('book')}</span>
        <div class="t"><strong>${e.months} tháng · ${fmtDate(e.startDate)} – ${fmtDate(e.endDate)}</strong><span>${h(e.code)} · tái đóng ${fmtDate(e.renewalDate)} · ${fmtMoney(e.fee - e.discount)}</span></div>
        ${idx === 0 ? '<span class="chip chip-blue">Hiện tại</span>' : ''}</div>`).join('') || '<p class="muted">Chưa có khoá học.</p>'}
      <div class="paper-section-title">${icon('award')} Kết quả học tập (${reps.length})</div>
      ${reps.length ? reps.map(p => `<div class="mini-item"><span class="icon-box tint-purple">${icon('award')}</span><div class="t"><strong>${'★'.repeat(p.rating)}<span class="muted">${'☆'.repeat(5 - p.rating)}</span></strong><span>${fmtDate(p.reportDate)} · ${h(teacherName(p.teacherId))}${p.parentViewedAt ? ' · Phụ huynh đã xem ' + fmtDate(String(p.parentViewedAt).slice(0, 10)) : ''}</span></div><button class="btn btn-ghost btn-sm" data-report="${p.id}">Xem</button></div>`).join('') : '<p class="muted">Chưa có báo cáo.</p>'}
    </div>
    <div class="modal-foot">
      ${isTeacher() ? '' : `<button class="btn btn-danger" id="d-delete" style="margin-right:auto">${icon('trash')} Xóa học viên</button>`}
      <button class="btn btn-outline" data-close>Đóng</button>
      ${isTeacher() ? '' : `<button class="btn btn-outline" id="d-edit">${icon('edit')} Sửa</button>`}
      <button class="btn btn-outline" id="d-report">${icon('plus')} Thêm báo cáo</button>
      ${isTeacher() ? '' : `<button class="btn btn-outline" id="d-pause">${icon(s.status === 'paused' ? 'play' : 'pause')} ${s.status === 'paused' ? 'Kết thúc bảo lưu' : 'Tạm nghỉ / Bảo lưu'}</button>
      <button class="btn btn-primary" id="d-renew">${icon('refresh')} Gia hạn khoá mới</button>`}
    </div>`;
  openDrawer(html, modal => {
    $$('[data-report]', modal).forEach(b => b.addEventListener('click', () => reportCardModal(b.dataset.report)));
    $$('[data-edit-payment]', modal).forEach(b => b.addEventListener('click', () => paymentEditModal(b.dataset.editPayment)));
    $$('[data-del-payment]', modal).forEach(b => b.addEventListener('click', () => deletePayment(b.dataset.delPayment)));
    $('#d-parent', modal)?.addEventListener('click', () => parentLinkModal(id));
    $('#d-delete', modal)?.addEventListener('click', () => deleteStudent(id));
    $('#d-edit', modal)?.addEventListener('click', () => studentFormModal(s, id => studentDetailModal(id)));
    $('#d-report', modal).addEventListener('click', () => reportFormModal(null, id));
    $('#d-pause', modal)?.addEventListener('click', () => pauseModal(s.id));
    $('#d-renew', modal)?.addEventListener('click', () => renewModal(s.id));
  });
}

/* ---------- Gia hạn khoá (chặn trùng thời gian) ---------- */
function renewModal(studentId) {
  if (isTeacher()) { toast('Giáo viên không có quyền gia hạn khoá', 'error'); return; }
  const s = studentById(studentId); if (!s) return;
  const ens = enrollmentsOf(studentId).sort((a, b) => b.startDate.localeCompare(a.startDate));
  const startDate = s.renewalDate; // luôn bắt đầu đúng ngày tái đóng
  const months = s.courseMonths;
  const feeFor = m => store.table('packages').find(p => p.months === m)?.price || 0;
  const html = `${modalHead('Gia hạn khoá mới', 'refresh')}
    <div class="modal-body">
      <div class="paper-tip" style="margin:0 0 16px">${icon('info')} Khoá mới bắt đầu đúng ngày tái đóng <strong>${fmtDate(startDate)}</strong>. Hệ thống sẽ chặn nếu thời gian bị trùng với khoá đã học.</div>
      <div class="form-grid">
        <div class="field"><label>Ngày bắt đầu</label><input class="input" value="${fmtDate(startDate)}" readonly></div>
        <div class="field"><label>Số tháng</label><select class="select" id="rn-months">${store.table('packages').map(p => `<option value="${p.months}" ${p.months === months ? 'selected' : ''}>${p.months} tháng · ${fmtMoney(p.price)}</option>`).join('')}</select></div>
        <div class="field"><label>Hình thức</label><select class="select" id="rn-method"><option ${s.method === 'Chuyển khoản' ? 'selected' : ''}>Chuyển khoản</option><option ${s.method === 'Tiền mặt' ? 'selected' : ''}>Tiền mặt</option></select></div>
        <div class="field"><label>Ngày kết thúc (tự tính)</label><input class="input" id="rn-end" value="${fmtDate(addDays(addMonths(startDate, months), -1))}" readonly></div>
        <div class="field"><label>Ngày tái đóng mới</label><input class="input" id="rn-renew" value="${fmtDate(addMonths(startDate, months))}" readonly></div>
        <div class="field"><label>Ngày thu</label><input class="input" type="date" id="rn-paiddate" value="${today()}"></div>
        <div class="field"><label>Học phí gói</label><input class="input" type="number" id="rn-fee" value="${feeFor(months)}"></div>
        <div class="field"><label>Giảm giá</label><input class="input" type="number" id="rn-disc" value="0"></div>
        <div class="field"><label>Thu ngay</label><input class="input" type="number" id="rn-paid" value="0"></div>
      </div>
      <div class="field" style="margin-top:14px"><label>Ghi chú khoá mới</label><input class="input" id="rn-note" placeholder="Gia hạn tháng tiếp theo"></div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button>
      <button class="btn btn-primary" id="rn-save">${icon('check')} Gia hạn & xem phiếu</button></div>`;
  openModal(html, modal => {
    $('#rn-months', modal).onchange = e => {
      const m = Number(e.target.value);
      $('#rn-fee', modal).value = feeFor(m);
      $('#rn-end', modal).value = fmtDate(addDays(addMonths(startDate, m), -1));
      $('#rn-renew', modal).value = fmtDate(addMonths(startDate, m));
    };
    $('#rn-save', modal).onclick = () => {
      const m = Number($('#rn-months', modal).value);
      const overlap = ens.find(e => startDate <= e.endDate);
      if (overlap) { toast('Trùng thời gian với khoá ' + overlap.code, 'error'); return; }
      const fee = Number($('#rn-fee', modal).value) || 0, disc = Number($('#rn-disc', modal).value) || 0, paid = Number($('#rn-paid', modal).value) || 0;
      const newEnd = addDays(addMonths(startDate, m), -1), newRenew = addMonths(startDate, m);
      let seq = ens.length + 1;
      while (ens.some(e => e.code === s.code + '-' + seq)) seq++;
      const en = store.insert('enrollments', {
        id: uid('en'), studentId, code: s.code + '-' + seq, months: m,
        startDate, endDate: newEnd, renewalDate: newRenew, fee, discount: disc, paid,
        status: 'active', note: $('#rn-note', modal).value.trim(), createdAt: today()
      });
      store.update('students', studentId, {
        courseMonths: m, startDate, endDate: newEnd, renewalDate: newRenew,
        fee, discount: disc, paid, status: 'active', method: $('#rn-method', modal).value,
        paidDate: $('#rn-paiddate', modal).value,
        note: $('#rn-note', modal).value.trim() || s.note
      });
      const receipt = store.insert('receipts', {
        id: uid('p'), code: nextCode('receipts', 'P'),
        studentId, issueDate: startDate, renewalDate: newRenew, total: Math.max(0, fee - disc), paid,
        months: m, branchId: s.branchId, note: 'Gia hạn khoá'
      });
      if (paid > 0) store.insert('payments', {
        id: uid('pay'), studentId, receiptId: receipt.id, amount: paid, method: $('#rn-method', modal).value,
        paidAt: $('#rn-paiddate', modal).value, note: 'Thu khi gia hạn'
      });
      closeModal(); toast('Đã gia hạn khoá từ ' + fmtDate(startDate)); APP.rerender();
      receiptModal(receipt.id);
      return en;
    };
  });
}

/* ---------- Tạm nghỉ / bảo lưu ---------- */
function pauseModal(studentId) {
  if (isTeacher()) { toast('Giáo viên không có quyền bảo lưu khoá', 'error'); return; }
  const s = studentById(studentId); if (!s) return;
  const current = enrollmentsOf(studentId).sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
  if (s.status === 'paused') {
    confirmModal('Kết thúc bảo lưu và cho học viên tiếp tục học?', () => {
      store.update('students', studentId, { status: 'active' });
      if (current) store.update('enrollments', current.id, { status: 'active' });
      toast('Đã kết thúc bảo lưu'); APP.rerender();
    });
    return;
  }
  const html = `${modalHead('Tạm nghỉ / Bảo lưu', 'pause', 'sm')}
    <div class="modal-body">
      <div class="paper-tip" style="margin:0 0 16px">${icon('info')} Khoá hiện tại kết thúc ${fmtDate(s.endDate)}. Số ngày nghỉ sẽ được cộng vào ngày kết thúc và ngày tái đóng.</div>
      <div class="form-grid two">
        <div class="field"><label>Số ngày nghỉ</label><input class="input" type="number" id="ps-days" value="30" min="1"></div>
        <div class="field"><label>Lý do (tuỳ chọn)</label><input class="input" id="ps-reason" placeholder="Gia đình đi xa"></div>
      </div>
      <div class="summary-box"><div class="summary-row"><span>Ngày kết thúc mới</span><strong id="ps-end">—</strong></div>
        <div class="summary-row"><span>Ngày tái đóng mới</span><strong id="ps-renew">—</strong></div></div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button>
      <button class="btn btn-primary" id="ps-save">${icon('check')} Xác nhận bảo lưu</button></div>`;
  openModal(html, modal => {
    const refresh = () => {
      const d = Number($('#ps-days', modal).value) || 0;
      $('#ps-end', modal).textContent = fmtDate(addDays(s.endDate, d));
      $('#ps-renew', modal).textContent = fmtDate(addDays(s.renewalDate, d));
    };
    $('#ps-days', modal).addEventListener('input', refresh); refresh();
    $('#ps-save', modal).onclick = () => {
      const d = Number($('#ps-days', modal).value) || 0;
      if (d < 1) { toast('Số ngày nghỉ phải lớn hơn 0', 'error'); return; }
      const reason = $('#ps-reason', modal).value.trim();
      const note = (s.note ? s.note + '. ' : '') + `Bảo lưu ${d} ngày${reason ? ' · ' + reason : ''}`;
      const baseEndDate = current?.endDate || s.endDate;
      const baseRenewalDate = current?.renewalDate || s.renewalDate;
      const newEndDate = addDays(baseEndDate, d);
      const newRenewalDate = addDays(baseRenewalDate, d);
      store.update('students', studentId, { status: 'paused', endDate: newEndDate, renewalDate: newRenewalDate, note });
      if (current) store.update('enrollments', current.id, { status: 'paused', endDate: newEndDate, renewalDate: newRenewalDate, note });
      closeModal(); toast(`Đã bảo lưu ${d} ngày`); APP.rerender();
    };
  });
}

/* ---------- Phiếu ghi danh ---------- */
function receiptModal(id) {
  const r = store.find('receipts', x => x.id === id); if (!r) return;
  const s = studentById(r.studentId), st = store.data.settings;
  const debt = r.total - r.paid;
  const qrAmount = debt > 0 ? debt : r.total;
  const qrPayload = vietQrPayload({ bankName: st.bankName, account: st.bankAccount, amount: qrAmount, content: r.code, holder: st.bankHolder });
  const html = `${modalHead('Phiếu ghi danh', 'receipt', 'lg')}
    <div class="modal-body">
      <div class="paper-layout" style="display:grid;grid-template-columns:1fr 260px;gap:22px">
        <div class="paper-modal" id="paper">
          <div class="paper-head"><img src="${h(safeUrl(st.logoUrl, true) || 'assets/logo.svg')}" alt="logo"><div class="t"><strong>${h(st.centerName)}</strong><small>${h(st.address)}</small></div>
            <div class="phone">${icon('phone')} ${h(st.phone)}</div></div>
          <div class="paper-title">PHIẾU GHI DANH HỌC VIÊN</div>
          <div class="paper-subtitle">Mã phiếu ${h(r.code)} · ${fmtDate(r.issueDate)}</div>
          <div style="text-align:center"><span class="paper-status">${debt > 0 ? 'CHỜ THANH TOÁN' : 'ĐÃ THANH TOÁN'}</span></div>
          <div class="paper-section-title">HỌC VIÊN</div>
          ${[['Tên học viên', s.name], ['Tên ở nhà', s.nickname], ['Mã học viên', s.code], ['Phụ huynh', s.parentName], ['Số điện thoại', s.phone], ['Cơ sở', branchName(s.branchId)], ['Giáo viên', teacherName(s.teacherId)]].map(([k, v]) => `<div class="kv-row"><span>${k}</span><strong>${h(v || '—')}</strong></div>`).join('')}
          <div class="paper-section-title">KHOÁ HỌC PIANO</div>
          ${[['Khoá đăng ký', r.months + ' tháng'], ['Ngày bắt đầu', fmtDate(s.startDate)], ['Ngày kết thúc', fmtDate(s.endDate)], ['Ngày tái đóng học phí', fmtDate(r.renewalDate)], ['Học phí gói', fmtMoney(r.total)]].map(([k, v]) => `<div class="kv-row"><span>${k}</span><strong>${v}</strong></div>`).join('')}
          <div style="display:flex;align-items:center;gap:16px;margin-top:18px">
            <div class="qr-box">${qrSvg(qrPayload)}</div>
            <div style="font-size:12px"><strong>Quét mã VietQR</strong><div class="muted">Số tiền: ${fmtMoney(qrAmount)}</div><div class="muted">${h(st.bankName)} · ${h(st.bankAccount)}</div></div>
          </div>
          <p style="text-align:center;font-size:11.5px;color:#94a3b8;margin-top:20px">${h(st.thankYou)}</p>
        </div>
        <div>
          <div class="paper-actions">
            <button class="btn btn-primary" id="r-pdf">${icon('download')} Tải file PDF</button>
            <button class="btn btn-primary" id="r-zalo">${icon('send')} Gửi Zalo phụ huynh</button>
            <button class="btn btn-outline" id="r-img">${icon('image')} Sao chép ảnh (dán vào Zalo)</button>
            <button class="btn btn-outline" id="r-text">${icon('copy')} Sao chép nội dung chữ</button>
            <button class="btn btn-outline" id="r-print">${icon('print')} In phiếu</button>
            <div class="paper-tip">${icon('qr')} Phiếu có mã QR VietQR đúng số tiền còn nợ.</div>
          </div>
        </div>
      </div>
    </div>`;
  openDrawer(html, modal => {
    const text = `PHIẾU GHI DANH HỌC VIÊN\n${st.centerName}\nHọc viên: ${s.name}\nKhoá: ${r.months} tháng (${fmtDate(s.startDate)} – ${fmtDate(s.endDate)})\nTổng: ${fmtMoney(r.total)} · Còn nợ: ${fmtMoney(debt)}`;
    $('#r-pdf', modal).onclick = async () => {
      try { await downloadElementPdf($('#paper', modal), 'phieu-ghi-danh-' + r.code); }
      catch (e) { console.warn(e); printPaper($('#paper', modal).innerHTML, st.centerName); }
    };
    $('#r-print', modal).onclick = () => window.print();
    $('#r-zalo', modal).onclick = async () => { await copyElementImage($('#paper', modal), text, 'phieu-ghi-danh-' + r.code + '.png'); };
    $('#r-text', modal).onclick = () => { copyText(text); toast('Đã sao chép nội dung chữ'); };
    $('#r-img', modal).onclick = async () => { await copyElementImage($('#paper', modal), text, 'phieu-ghi-danh-' + r.code + '.png'); };
  });
}

function copyText(text) { if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {}); }

function printPaper(inner, title) {
  const w = window.open('', '_blank', 'width=900,height=1000');
  if (!w) { toast('Trình duyệt chặn cửa sổ in', 'error'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><base href="${h(location.href)}"><title>${h(title)}</title>
    <link rel="stylesheet" href="css/fonts.css"><link rel="stylesheet" href="css/styles.css">
    <style>body{background:#fff;padding:20px}.paper-modal{box-shadow:none}.paper-layout{display:block!important}</style></head>
    <body>${inner}<script>window.onload=()=>window.print()<\/script></body></html>`);
  w.document.close();
}

/* ---------- Báo cáo học tập ---------- */
function reportFormModal(report, studentId) {
  const isEdit = !!report;
  const s = report ? studentById(report.studentId) : studentById(studentId);
  if (isTeacher() && (!s || s.teacherId !== APP.user.teacherId)) { toast('Giáo viên chỉ viết báo cáo cho học viên của mình', 'error'); return; }
  const html = `${modalHead(isEdit ? 'Sửa báo cáo' : 'Thêm báo cáo học tập', 'award', 'sm')}
    <div class="modal-body">
      <div class="field"><label>Học viên</label><input class="input" value="${h(s?.name || '')}" readonly></div>
      <div class="field"><label>Mức đánh giá</label><select class="select" id="rp-rating">
        ${[['5','5 sao – Xuất sắc'],['4','4 sao – Tốt'],['3','3 sao – Khá'],['2','2 sao – Cần cố gắng'],['1','1 sao – Chưa đạt']].map(([v,l]) => `<option value="${v}" ${report?.rating == v ? 'selected' : ''}>${l}</option>`).join('')}
      </select></div>
      <div class="field"><label>Nhận xét của giáo viên</label><textarea class="textarea" id="rp-note" placeholder="Đọc nốt tốt, chăm luyện tập ở nhà.">${h(report?.note || '')}</textarea></div>
      <div class="field"><label>Link video đàn</label><input class="input" id="rp-video" value="${h(report?.videoUrl || '')}" placeholder="https://youtu.be/..."></div>
      <div class="field"><label>hoặc tải video/ảnh đàn lên R2 (tối đa 10MB)</label><input type="file" class="input" id="rp-file" accept="image/*,video/*,application/pdf"><div id="rp-file-name" class="muted" style="font-size:11px;margin-top:4px">${window.API_BASE ? 'File sẽ được tải lên Cloudflare R2 và điền link vào ô trên.' : 'Upload R2 chỉ dùng được khi app chạy với Worker (API_BASE).'}</div>${uploadProgressHtml('rp-upload-progress')}</div>
      <div class="field"><label>Ngày báo cáo</label><input type="date" class="input" id="rp-date" value="${report?.reportDate || today()}"></div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button><button class="btn btn-primary" id="rp-save">${icon('check')} Lưu báo cáo</button></div>`;
  openDrawer(html, modal => {
    let uploading = false;
    $('#rp-file', modal)?.addEventListener('change', async e => {
      const file = e.target.files?.[0]; if (!file) return;
      uploading = true;
      $('#rp-file-name', modal).textContent = file.name + ' · ' + (file.size / 1024 / 1024).toFixed(2) + 'MB';
      try {
        const out = await uploadToR2(file, pct => bindUploadProgress(modal, 'rp-upload-progress', pct));
        if (out.url) { $('#rp-video', modal).value = out.url; toast('Đã tải lên R2 và điền link video'); }
        else toast('Đã tải lên R2 nhưng Worker chưa cấu hình R2_PUBLIC_BASE — chưa có link công khai', 'error');
      } catch (err) { /* toast đã hiện trong uploadToR2 */ }
      finally { uploading = false; e.target.value = ''; }
    });
    $('#rp-save', modal).onclick = () => {
      if (uploading) { toast('Đang tải file lên R2 — chờ tải xong rồi lưu', 'error'); return; }
      const rawVideo = $('#rp-video', modal).value.trim();
      const videoUrl = rawVideo ? safeUrl(rawVideo) : '';
      if (rawVideo && !videoUrl) { toast('Link video phải bắt đầu bằng http:// hoặc https://', 'error'); return; }
      const rec = { rating: Number($('#rp-rating', modal).value), note: $('#rp-note', modal).value.trim(), videoUrl, reportDate: $('#rp-date', modal).value || today(), dueDate: addDays($('#rp-date', modal).value || today(), reportCycleDays()) };
      if (isEdit) store.update('reports', report.id, rec);
      else store.insert('reports', { id: uid('r'), studentId: s.id, teacherId: isTeacher() ? APP.user.teacherId : s.teacherId, sentAt: null, createdAt: rec.reportDate, ...rec });
      closeModal(); toast('Đã lưu báo cáo'); APP.rerender();
    };
  });
}

function reportCardModal(id) {
  const r = store.find('reports', x => x.id === id); if (!r) return;
  const s = studentById(r.studentId), st = store.data.settings;
  const levels = [[5,'5 sao – Xuất sắc','Hoàn thành tốt'],[4,'4 sao – Tốt','Đạt yêu cầu, có tiến bộ rõ rệt.'],[3,'3 sao – Khá','Cần cố gắng thêm ở một số mặt.'],[2,'2 sao – Cần cố gắng','Đạt mức cơ bản, cần luyện tập nhiều hơn.'],[1,'1 sao – Chưa đạt','Chưa hoàn thành yêu cầu, cần hỗ trợ thêm.']];
  const folderUrl = safeUrl(st.reportFolder) || 'https://drive.google.com/drive/folders/xxxxxxx';
  const videoHref = safeUrl(r.videoUrl);
  const currentLevel = levels.find(l => l[0] === r.rating) || levels[0];
  const html = `${modalHead('Phiếu báo cáo tình hình học tập', 'award')}
    <div class="modal-body">
      <div class="report-card">
        <div class="report-top">
          <div class="student-avatar" style="width:52px;height:52px;font-size:17px;${avatarStyle(s?.name || '')}">${h(initials(s?.name || ''))}</div>
          <div class="who"><strong>${h(s?.name || '')}</strong><span>${h(s?.code || '')} · ${h(branchName(s?.branchId))} · ${icon('phone')} ${h(s?.phone || '')}</span></div>
          <div class="report-meta">
            <div>${icon('book')}<span>Lớp</span><strong>Piano Cơ Bản</strong></div>
            <div>${icon('user')}<span>Giáo viên</span><strong>${h(teacherName(r.teacherId))}</strong></div>
            <div>${icon('calendar')}<span>Thời gian học</span><strong>${fmtDate(s?.startDate)} – ${fmtDate(s?.endDate)}</strong></div>
          </div>
        </div>
        <div class="folder-link">${icon('folder')} Link thư mục học tập: <a href="${h(folderUrl)}" target="_blank" rel="noopener noreferrer"><span>${h(folderUrl)}</span></a></div>
        <div class="paper-section-title">${icon('chart')} Tổng kết tình hình học tập</div>
        <table class="grade"><thead><tr><th>Nội dung đánh giá</th><th>Mức đánh giá</th><th>Ghi chú giáo viên</th></tr></thead><tbody>
          <tr><td><strong>Kết quả chung (${fmtDate(r.reportDate)})</strong></td><td class="stars">${'★'.repeat(r.rating)}<span class="off">${'☆'.repeat(5-r.rating)}</span></td><td>${h(r.note || '—')}</td></tr>
        </tbody></table>
        <div class="scale-grid">
          <div><div class="paper-section-title">Thang đánh giá</div>${levels.map(([v,l,d]) => `<div class="scale-row ${v === r.rating ? 'good' : ''}"><span class="stars">${'★'.repeat(v)}<span class="off">${'☆'.repeat(5-v)}</span></span><div><strong>${l}</strong><small>${d}</small></div></div>`).join('')}</div>
          <div><div class="paper-section-title">Nhận xét thêm</div>
            <div class="summary-box"><div style="font-size:12.5px">Đánh giá chung: <span class="stars">${'★'.repeat(r.rating)}<span class="off">${'☆'.repeat(5-r.rating)}</span></span> <span class="chip chip-green">${currentLevel[1]}</span></div>
            <p style="font-size:12.5px;margin:10px 0">${h(r.note)}</p><div class="muted" style="font-size:11.5px">— ${h(teacherName(r.teacherId))} —</div>
            <div style="display:flex;gap:12px;align-items:center;margin-top:12px"><div class="qr-box" style="width:86px;height:86px">${qrSvg(videoHref || r.id)}</div>
            <div style="font-size:11.5px">${videoHref ? `<a href="${h(videoHref)}" target="_blank" rel="noopener noreferrer" style="color:#dc2626">${icon('video')} Xem video</a>` : '<span class="muted">Chưa có video</span>'}<div class="muted">Video đàn của học viên</div></div></div></div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-top:18px;font-size:11px;color:#94a3b8">
          <span>${icon('music')} ${h(st.thankYou)}</span><span>Ngày báo cáo: ${fmtDate(r.reportDate)}<br>Giáo viên: ${h(teacherName(r.teacherId))}</span></div>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Đóng</button>
      <button class="btn btn-outline" id="rp-mark">${icon('check')} Đánh dấu đã gửi</button>
      <button class="btn btn-outline" id="rp-zalo">${icon('send')} Gửi Zalo & đánh dấu</button>
      <button class="btn btn-primary" id="rp-pdf">${icon('download')} Tải file PDF</button></div>`;
  openDrawer(html, modal => {
    const shareText = `BÁO CÁO HỌC TẬP PIANO\n${st.centerName}\nHọc viên: ${s?.name || ''} (${s?.code || ''})\nNgày báo cáo: ${fmtDate(r.reportDate)}\nĐánh giá: ${currentLevel[1]}\nNhận xét: ${r.note || '—'}${videoHref ? '\nVideo: ' + videoHref : ''}`;
    $('#rp-pdf', modal).onclick = async () => {
      try { await downloadElementPdf($('.report-card', modal), 'bao-cao-' + r.id); }
      catch (e) { console.warn(e); printPaper($('.report-card', modal).innerHTML, 'Phiếu báo cáo học tập'); }
    };
    $('#rp-mark', modal).onclick = () => { store.update('reports', r.id, { sentAt: today() }); closeModal(); toast('Đã đánh dấu đã gửi phụ huynh'); APP.rerender(); };
    $('#rp-zalo', modal).onclick = () => { copyText(shareText); store.update('reports', r.id, { sentAt: today() }); closeModal(); toast('Đã sao chép báo cáo để gửi Zalo & đánh dấu đã gửi'); APP.rerender(); };
  });
}

/* ---------- Giáo viên (CRUD) ---------- */
function teacherModal(teacher) {
  if (isTeacher()) { toast('Giáo viên không có quyền quản lý danh mục giáo viên', 'error'); return; }
  const isEdit = !!teacher;
  const branches = scoped('branches');
  const html = `${modalHead(isEdit ? 'Sửa giáo viên' : 'Thêm giáo viên', 'award', 'sm')}
    <div class="modal-body">
      <div class="form-grid two">
        <div class="field"><label>Họ tên giáo viên *</label><input class="input" id="tc-name" value="${h(teacher?.name || '')}" placeholder="Cô Lan Anh"></div>
        <div class="field"><label>Số điện thoại</label><input class="input" id="tc-phone" value="${h(teacher?.phone || '')}" placeholder="09xxxxxxxxx"></div>
        <div class="field"><label>Cơ sở chính *</label><select class="select" id="tc-branch">${branches.map(b => `<option value="${b.id}" ${teacher?.branchId === b.id ? 'selected' : ''}>${h(b.name)}</option>`).join('') || '<option value="">Chưa có cơ sở</option>'}</select></div>
        <div class="field"><label>Đơn giá / ca (₫)</label><input class="input" type="number" min="0" id="tc-price" value="${teacher?.unitPrice || 120000}"></div>
        <div class="field span-2"><label>Màu hiển thị trên lịch</label><input class="input" type="color" id="tc-color" value="${h(teacher?.color || '#BAE6FD')}"></div>
      </div>
      ${isEdit ? '<p class="muted" style="font-size:12px;margin:14px 0 0">Đổi cơ sở chính sẽ không tự chuyển học viên/ca đã xếp — hãy kiểm tra lại sau khi lưu.</p>' : ''}
    </div>
    <div class="modal-foot">
      ${isEdit ? `<button class="btn btn-danger" id="tc-del" style="margin-right:auto">${icon('trash')} Xóa giáo viên</button>` : ''}
      <button class="btn btn-outline" data-close>Huỷ</button>
      <button class="btn btn-primary" id="tc-save">${icon('check')} ${isEdit ? 'Lưu thay đổi' : 'Thêm giáo viên'}</button>
    </div>`;
  openModal(html, modal => {
    $('#tc-save', modal).onclick = () => {
      const name = $('#tc-name', modal).value.trim();
      const branchId = $('#tc-branch', modal).value;
      const unitPrice = Math.max(0, Number($('#tc-price', modal).value) || 0);
      if (!name) { toast('Vui lòng nhập họ tên giáo viên', 'error'); return; }
      if (!branchId) { toast('Vui lòng chọn cơ sở chính', 'error'); return; }
      const rec = { name, phone: $('#tc-phone', modal).value.trim(), branchId, unitPrice, color: $('#tc-color', modal).value || '#BAE6FD' };
      if (isEdit) store.update('teachers', teacher.id, rec);
      else store.insert('teachers', { id: uid('t'), ...rec });
      closeModal(); toast(isEdit ? 'Đã lưu giáo viên' : 'Đã thêm giáo viên'); APP.rerender();
    };
    $('#tc-del', modal)?.addEventListener('click', () => deleteTeacher(teacher.id));
  });
}

function deleteTeacher(teacherId) {
  if (isTeacher()) { toast('Giáo viên không có quyền xóa giáo viên', 'error'); return; }
  const t = store.find('teachers', x => x.id === teacherId); if (!t) return;
  const hasStudents = store.table('students').some(s => s.teacherId === teacherId);
  const hasSchedules = store.table('schedules').some(s => s.teacherId === teacherId);
  const hasReports = store.table('reports').some(r => r.teacherId === teacherId);
  const hasAttendance = store.table('attendance').some(a => a.teacherId === teacherId);
  const hasSessionLogs = store.table('sessionLogs').some(x => x.teacherId === teacherId);
  const linkedUser = store.table('users').find(u => u.teacherId === teacherId);
  if (linkedUser) { toast('Giáo viên đã gắn với tài khoản ' + linkedUser.username + ' — hãy xóa/vô hiệu tài khoản trước', 'error'); return; }
  if (hasStudents || hasSchedules || hasReports || hasAttendance || hasSessionLogs) { toast('Giáo viên đang có học viên/ca dạy/báo cáo/chấm công/điểm danh buổi học — hãy chuyển dữ liệu trước khi xóa', 'error'); return; }
  confirmModal('Xóa giáo viên ' + t.name + '?', () => { store.remove('teachers', teacherId); closeModal(); toast('Đã xóa giáo viên'); APP.rerender(); });
}

/* ---------- Điểm danh buổi học ---------- */
function sessionAttendanceModal(date = today()) {
  const html = `${modalHead('Điểm danh buổi học', 'calendarCheck')}
    <div class="modal-body">
      <div class="field" style="max-width:220px"><label>Ngày điểm danh</label><input class="input" type="date" id="sa-session-date" value="${h(date)}"></div>
      <div id="sa-session-body"></div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Đóng</button>
      <button class="btn btn-primary" id="sa-session-save">${icon('check')} Lưu điểm danh</button></div>`;
  openDrawer(html, modal => {
    const statusOptions = [['present','Có mặt'],['excused','Nghỉ có phép'],['unexcused','Nghỉ không phép'],['makeup','Dạy bù']];
    const render = () => {
      const d = $('#sa-session-date', modal).value || today();
      const dow = parseISO(d).getDay();
      const schedDay = dow === 0 ? 8 : dow + 1;
      const slots = scoped('schedules').filter(sc => sc.day === schedDay).sort((a, b) => (a.start || '').localeCompare(b.start || ''));
      $('#sa-session-body', modal).innerHTML = slots.length ? slots.map(sc => {
        const students = studentsForSchedule(sc);
        return `<div class="card" style="margin-bottom:14px">
          <div class="card-head"><h2>${icon('calendar')} ${h(sc.start)}–${h(sc.end)} · ${h(teacherName(sc.teacherId))}</h2><span class="chip chip-slate">${h(branchName(sc.branchId))} · ${students.length} học viên</span></div>
          <div class="card-body tight">${students.length ? students.map(s => {
            const log = store.table('sessionLogs').find(x => x.scheduleId === sc.id && x.date === d && x.studentId === s.id);
            return `<div class="mini-item">
              <span class="student-avatar" style="${avatarStyle(s.name)}">${h(initials(s.name))}</span>
              <div class="t"><strong>${h(s.name)}</strong><span>${h(s.code)} · ${h(s.nickname || '')}</span></div>
              <select class="select sa-status" style="width:150px" data-schedule="${sc.id}" data-student="${s.id}">
                ${statusOptions.map(([v, l]) => `<option value="${v}" ${(log?.status || 'present') === v ? 'selected' : ''}>${l}</option>`).join('')}
              </select>
              <input class="input sa-note" style="width:170px" placeholder="Ghi chú buổi học" value="${h(log?.note || '')}" data-schedule="${sc.id}" data-student="${s.id}">
            </div>`;
          }).join('') : '<p class="muted" style="margin:8px 0">Ca này chưa gắn học viên và giáo viên chưa có học viên phụ trách trong phạm vi đội.</p>'}</div></div>`;
      }).join('') : '<div class="empty">' + icon('calendar') + '<div>Không có ca dạy nào trong ngày đã chọn.</div></div>';
    };
    $('#sa-session-date', modal).addEventListener('change', render);
    render();
    $('#sa-session-save', modal).onclick = () => {
      const d = $('#sa-session-date', modal).value || today();
      let count = 0;
      $$('.sa-status', modal).forEach(sel => {
        const sc = store.find('schedules', x => x.id === sel.dataset.schedule);
        if (!sc) return;
        const studentId = sel.dataset.student;
        const noteInput = $$('.sa-note', modal).find(x => x.dataset.schedule === sel.dataset.schedule && x.dataset.student === studentId);
        const id = sc.id + '-' + d + '-' + studentId;
        const exist = store.table('sessionLogs').find(x => x.id === id);
        const rec = {
          id, scheduleId: sc.id, teacherId: sc.teacherId, branchId: sc.branchId, date: d,
          start: sc.start, end: sc.end, studentId, status: sel.value,
          note: noteInput?.value.trim() || '', createdBy: APP.user?.id || '', updatedAt: new Date().toISOString()
        };
        if (exist) store.update('sessionLogs', exist.id, rec);
        else store.insert('sessionLogs', { ...rec, createdAt: new Date().toISOString() });
        count++;
      });
      closeModal(); toast('Đã lưu điểm danh ' + count + ' học viên'); APP.rerender();
    };
  });
}

/* ---------- Chấm công ---------- */
function attendanceModal(teacherId, month = today().slice(0, 7)) {
  if (isTeacher()) { toast('Giáo viên chỉ xem lương của mình, không sửa chấm công', 'error'); return; }
  const a = store.table('attendance').find(x => x.teacherId === teacherId && (x.month || month) === month) || { off: 0, extra: 0, bonus: 0, deduction: 0 };
  const t = store.find('teachers', x => x.id === teacherId); if (!t) return;
  const monthSlots = store.table('schedules').filter(sc => sc.teacherId === teacherId);
  const scheduledMonthly = monthlyScheduleOccurrences(monthSlots, month);
  const monthLogs = store.table('sessionLogs').filter(x => x.teacherId === teacherId && (x.date || '').slice(0, 7) === month);
  const taughtMonthly = new Set(monthLogs.filter(x => ['present', 'makeup'].includes(x.status)).map(x => x.scheduleId + '|' + x.date)).size;
  const markedMonthly = new Set(monthLogs.map(x => x.scheduleId + '|' + x.date)).size;
  const html = `${modalHead('Chấm công · ' + t.name, 'calendarCheck', 'sm')}
    <div class="modal-body">
      <p class="muted" style="font-size:12.5px">Tháng ${Number(month.slice(5))}/${month.slice(0, 4)} · Đơn giá ${fmtMoney(t.unitPrice)}/ca<br>
      ${monthLogs.length ? 'Đã điểm danh <strong>' + taughtMonthly + '/' + markedMonthly + ' buổi thực dạy</strong> (Có mặt/Dạy bù mới tính lương); các buổi chưa điểm danh vẫn tính theo lịch ' + scheduledMonthly + ' buổi/tháng.' : 'Chưa điểm danh buổi học — lương đang tạm tính theo lịch: <strong>' + scheduledMonthly + ' buổi/tháng</strong>.'} Ca nghỉ/ca thêm bên dưới là điều chỉnh thủ công trên số nền này.</p>
      <div class="form-grid two">
        <div class="field"><label>Ca nghỉ</label><input class="input" id="at-off" type="number" min="0" value="${a.off}"></div>
        <div class="field"><label>Ca dạy thêm</label><input class="input" id="at-extra" type="number" min="0" value="${a.extra}"></div>
        <div class="field"><label>Thưởng</label><input class="input" id="at-bonus" type="number" min="0" value="${a.bonus}"></div>
        <div class="field"><label>Khấu trừ</label><input class="input" id="at-ded" type="number" min="0" value="${a.deduction}"></div>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button><button class="btn btn-primary" id="at-save">${icon('check')} Lưu chấm công</button></div>`;
  openModal(html, modal => {
    $('#at-save', modal).onclick = () => {
      const rec = {
        off: Math.max(0, Number($('#at-off', modal).value) || 0),
        extra: Math.max(0, Number($('#at-extra', modal).value) || 0),
        bonus: Math.max(0, Number($('#at-bonus', modal).value) || 0),
        deduction: Math.max(0, Number($('#at-ded', modal).value) || 0)
      };
      const exist = store.table('attendance').find(x => x.teacherId === teacherId && (x.month || month) === month);
      if (exist) store.update('attendance', exist.id, rec);
      else store.insert('attendance', { id: uid('a'), teacherId, month, paid: false, ...rec });
      closeModal(); toast('Đã lưu chấm công'); APP.rerender();
    };
  });
}

/* ---------- Người dùng ---------- */
function userModal(user, preset = {}) {
  const isEdit = !!user;
  const presetTeacherId = !isEdit && preset.teacherId ? preset.teacherId : '';
  const html = `${modalHead(isEdit ? 'Sửa người dùng' : 'Thêm người dùng', 'users', 'sm')}
    <div class="modal-body">
      <div class="form-grid two">
        <div class="field"><label>Tên hiển thị *</label><input class="input" id="u-name" value="${h(user?.displayName || (presetTeacherId ? teacherName(presetTeacherId) : ''))}"></div>
        <div class="field"><label>Tài khoản *</label><input class="input" id="u-user" value="${h(user?.username || '')}"></div>
        <div class="field"><label>${isEdit ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu *'}</label><input class="input" id="u-pass" type="password" autocomplete="new-password" placeholder="${isEdit ? '••••••' : 'Tối thiểu 6 ký tự'}"></div>
        <div class="field"><label>Vai trò</label><select class="select" id="u-role"><option value="admin" ${user?.role === 'admin' ? 'selected' : ''}>Quản trị viên</option><option value="manager" ${(!user && !presetTeacherId) || user?.role === 'manager' ? 'selected' : ''}>Quản lý cơ sở</option><option value="teacher" ${user?.role === 'teacher' || presetTeacherId ? 'selected' : ''}>Giáo viên</option></select></div>
        <div class="field" id="u-teacher-field" ${(user?.role === 'teacher' || presetTeacherId) ? '' : 'hidden'}><label>Giáo viên *</label><select class="select" id="u-teacher"><option value="">— Chọn giáo viên —</option>${store.table('teachers').map(t => `<option value="${t.id}" ${(user?.teacherId === t.id || presetTeacherId === t.id) ? 'selected' : ''}>${h(t.name)} · ${h(branchName(t.branchId))}</option>`).join('')}</select></div>
        <div class="field span-2" id="u-branches-field" ${(user?.role === 'teacher' || presetTeacherId) ? 'hidden' : ''}><label>Cơ sở quản lý</label><div style="display:flex;gap:12px;flex-wrap:wrap">${store.table('branches').map(b => `<label style="display:flex;gap:5px;align-items:center;font-size:12px"><input type="checkbox" class="u-branch" value="${b.id}" ${user?.branches?.includes(b.id) ? 'checked' : ''}>${h(b.name)}</label>`).join('')}</div></div>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button><button class="btn btn-primary" id="u-save">${icon('check')} Lưu</button></div>`;
  openModal(html, modal => {
    const roleSel = $('#u-role', modal), teacherSel = $('#u-teacher', modal);
    const syncRoleFields = () => {
      const teacherRole = roleSel.value === 'teacher';
      $('#u-teacher-field', modal).hidden = !teacherRole;
      $('#u-branches-field', modal).hidden = teacherRole;
      if (teacherRole && teacherSel.value) {
        const t = store.find('teachers', x => x.id === teacherSel.value);
        if (t && !$('#u-name', modal).value.trim()) $('#u-name', modal).value = t.name;
      }
    };
    roleSel.addEventListener('change', syncRoleFields);
    teacherSel.addEventListener('change', () => {
      const t = store.find('teachers', x => x.id === teacherSel.value);
      if (t) $('#u-name', modal).value = t.name;
    });
    syncRoleFields();
    $('#u-save', modal).onclick = () => {
      let displayName = $('#u-name', modal).value.trim();
      const username = $('#u-user', modal).value.trim();
      const password = $('#u-pass', modal).value;
      const role = roleSel.value;
      const teacherId = role === 'teacher' ? teacherSel.value : null;
      if (role === 'teacher') {
        if (!teacherId) { toast('Vui lòng chọn giáo viên cho tài khoản này', 'error'); return; }
        const linked = store.find('users', x => x.teacherId === teacherId && x.id !== user?.id);
        if (linked) { toast('Giáo viên này đã có tài khoản đăng nhập', 'error'); return; }
        if (!displayName) displayName = teacherName(teacherId);
      }
      if (!displayName || !username) { toast('Vui lòng nhập tên hiển thị và tài khoản', 'error'); return; }
      const dup = store.table('users').find(x => x.username === username && x.id !== user?.id);
      if (dup) { toast('Tên tài khoản đã tồn tại', 'error'); return; }
      if (!isEdit && password.length < 6) { toast('Mật khẩu phải từ 6 ký tự', 'error'); return; }
      if (isEdit && password && password.length < 6) { toast('Mật khẩu mới phải từ 6 ký tự', 'error'); return; }
      const teacher = teacherId ? store.find('teachers', x => x.id === teacherId) : null;
      const rec = {
        displayName, username,
        role, teacherId,
        branches: role === 'admin' ? [] : role === 'teacher' ? (teacher?.branchId ? [teacher.branchId] : []) : $$('.u-branch:checked', modal).map(x => x.value),
        phone: teacher?.phone || user?.phone || '', status: 'active'
      };
      if (password) rec.password = password;
      if (isEdit) {
        store.update('users', user.id, rec);
        if (APP.user?.id === user.id) {
          APP.setSession({ ...APP.user, displayName: rec.displayName, username: rec.username, role: rec.role, teacherId: rec.teacherId, branches: rec.branches });
          APP.renderShell();
        }
      } else {
        store.insert('users', { id: uid('u'), createdAt: new Date().toISOString(), ...rec });
      }
      closeModal(); toast('Đã lưu người dùng'); APP.rerender();
    };
  });
}

/* ---------- Menu người dùng ---------- */
function profileModal() {
  const u = APP.user;
  const roleText = roleLabel(u.role);
  const html = `${modalHead('Thông tin tài khoản', 'user', 'sm')}
    <div class="modal-body">
      <div class="paper-head" style="border-bottom-color:#e6ebf2">
        <span class="avatar" style="width:48px;height:48px;font-size:15px">${h(initials(u.displayName))}</span>
        <div class="t"><strong style="font-size:15px">${h(u.displayName)}</strong><small>${h(u.username)}</small></div>
        <span class="chip ${u.role === 'admin' ? 'chip-purple' : u.role === 'teacher' ? 'chip-green' : 'chip-blue'}">${roleText}</span>
      </div>
      <div class="kv-row"><span>Tài khoản</span><strong>${h(u.username)}</strong></div>
      <div class="kv-row"><span>Vai trò</span><strong>${roleText}</strong></div>
      <div class="kv-row"><span>${u.role === 'teacher' ? 'Giáo viên' : 'Cơ sở quản lý'}</span><strong>${u.role === 'admin' ? 'Tất cả' : u.role === 'teacher' ? `${h(teacherName(u.teacherId))} · ${h(branchName(store.find('teachers', t => t.id === u.teacherId)?.branchId))}` : ((u.branches || []).map(branchName).join(', ') || '—')}</strong></div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Đóng</button>
      <button class="btn btn-primary" id="pf-pass">${icon('lock')} Đổi mật khẩu</button></div>`;
  openModal(html, m => { $('#pf-pass', m).onclick = () => passwordModal(); });
}

function passwordModal() {
  const u = store.find('users', x => x.id === APP.user.id);
  const html = `${modalHead('Đổi mật khẩu', 'lock', 'sm')}
    <div class="modal-body">
      <div class="field"><label>Mật khẩu hiện tại</label><input class="input" id="pw-old" type="password" autocomplete="current-password"></div>
      <div class="field"><label>Mật khẩu mới</label><input class="input" id="pw-new" type="password" autocomplete="new-password"></div>
      <div class="field"><label>Xác nhận mật khẩu mới</label><input class="input" id="pw-confirm" type="password" autocomplete="new-password"></div>
      <p class="muted" style="font-size:11.5px;margin:0">Mật khẩu mới tối thiểu 6 ký tự.</p>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button>
      <button class="btn btn-primary" id="pw-save">${icon('check')} Lưu mật khẩu</button></div>`;
  openModal(html, m => {
    $('#pw-save', m).onclick = async () => {
      const oldValue = $('#pw-old', m).value, newValue = $('#pw-new', m).value, confirmValue = $('#pw-confirm', m).value;
      if (newValue.length < 6) { toast('Mật khẩu mới phải từ 6 ký tự', 'error'); return; }
      if (newValue !== confirmValue) { toast('Xác nhận mật khẩu không khớp', 'error'); return; }
      if (API_BASE && APP.token?.()) {
        try {
          const res = await fetch(API_BASE + '/api/password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + APP.token() },
            body: JSON.stringify({ oldPassword: oldValue, newPassword: newValue })
          });
          const out = await res.json();
          if (!res.ok) { toast(out.error || 'Đổi mật khẩu thất bại', 'error'); return; }
          closeModal(); toast('Đã đổi mật khẩu'); return;
        } catch (e) { toast('Không kết nối được máy chủ', 'error'); return; }
      }
      if (!u || oldValue !== u.password) { toast('Mật khẩu hiện tại không đúng', 'error'); return; }
      store.update('users', u.id, { password: newValue });
      closeModal(); toast('Đã đổi mật khẩu');
    };
  });
}

function notificationsModal() {
  const T = today();
  const dueSoon = scoped('receipts').filter(r => r.total - r.paid > 0 && daysBetween(T, r.renewalDate) <= dueSoonDays())
    .sort((a, b) => a.renewalDate.localeCompare(b.renewalDate));
  const overdueReps = scoped('reports').filter(r => daysBetween(T, r.dueDate) < 0)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const html = `${modalHead('Thông báo cần xử lý', 'bell', 'sm')}
    <div class="modal-body">
      <div class="paper-section-title" style="margin-top:0">${icon('wallet')} Học phí đến hạn / quá hạn (${dueSoon.length})</div>
      <div class="mini-list">${dueSoon.slice(0, 8).map(r => {
        const s = studentById(r.studentId), d = daysBetween(T, r.renewalDate);
        return `<div class="mini-item" style="cursor:pointer" data-open-receipt="${r.id}"><span class="icon-box ${d < 0 ? 'tint-red' : 'tint-orange'}">${icon('alert')}</span>
          <div class="t"><strong>${h(s?.name || '')}</strong><span>${d < 0 ? 'Quá hạn ' + Math.abs(d) + ' ngày' : 'Còn ' + d + ' ngày'} · ${fmtDate(r.renewalDate)}</span></div>
          <span class="v">${fmtMoney(r.total - r.paid)}</span></div>`;
      }).join('') || '<p class="muted">Không có phiếu đến hạn.</p>'}</div>
      <div class="paper-section-title">${icon('award')} Báo cáo học tập quá hạn (${overdueReps.length})</div>
      <div class="mini-list">${overdueReps.slice(0, 8).map(r => {
        const s = studentById(r.studentId);
        return `<div class="mini-item" style="cursor:pointer" data-open-report="${r.id}"><span class="icon-box tint-purple">${icon('award')}</span>
          <div class="t"><strong>${h(s?.name || '')}</strong><span>Quá ${Math.abs(daysBetween(T, r.dueDate))} ngày · hạn ${fmtDate(r.dueDate)}</span></div></div>`;
      }).join('') || '<p class="muted">Không có báo cáo quá hạn.</p>'}</div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Đóng</button>
      <button class="btn btn-outline" id="nt-reminders">${icon('send')} Gửi nhắc tự động</button>
      <button class="btn btn-primary" id="nt-fees">Xem học phí</button></div>`;
  openDrawer(html, m => {
    $$('[data-open-receipt]', m).forEach(el => el.onclick = () => receiptModal(el.dataset.openReceipt));
    $$('[data-open-report]', m).forEach(el => el.onclick = () => reportCardModal(el.dataset.openReport));
    $('#nt-reminders', m).onclick = () => remindersModal();
    $('#nt-fees', m).onclick = () => { closeModal(); APP.navigate('fees'); };
  });
}

function confirmModal(message, onOk) {
  const html = `${modalHead('Xác nhận', 'alert', 'xs')}<div class="modal-body"><p>${h(message)}</p></div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button><button class="btn btn-danger" id="cf-ok">Xác nhận</button></div>`;
  openModal(html, modal => { $('#cf-ok', modal).onclick = () => { closeModal(); onOk(); }; });
}

/* ---------- Xuất dữ liệu ---------- */
function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}
function exportExcel(filename, headers, rows) {
  const csv = [headers, ...rows].map(r => r.map(csvCell).join(',')).join('\r\n');
  downloadText(filename + '.csv', '\uFEFF' + csv, 'text/csv;charset=utf-8');
  toast('Đã xuất file Excel (' + filename + '.csv)');
}
function exportPdfTable(title, headers, rows) {
  const w = window.open('', '_blank', 'width=1100,height=900');
  if (!w) { toast('Trình duyệt chặn cửa sổ in', 'error'); return; }
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><base href="${h(location.href)}"><title>${h(title)}</title>
    <link rel="stylesheet" href="css/fonts.css"><style>
    body{font-family:'Be Vietnam Pro',sans-serif;padding:24px;color:#0f172a;font-size:12px}
    h1{font-size:18px;font-weight:700;margin:0 0 4px}table{width:100%;border-collapse:collapse;margin-top:16px}
    th{background:#f1f5f9;text-align:left;padding:8px;font-size:10px;text-transform:uppercase}
    td{padding:8px;border-bottom:1px solid #e2e8f0}</style></head><body>
    <h1>${h(title)}</h1><p>Piano Melody · ${fmtDate(today())}</p>
    <table><thead><tr>${headers.map(x => `<th>${h(x)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r => `<tr>${r.map(v => `<td>${h(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <script>window.onload=()=>window.print()<\/script></body></html>`);
  w.document.close();
}
