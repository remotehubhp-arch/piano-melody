/* Cổng phụ huynh (Mục 9): link riêng theo học viên, chỉ đọc, hết hạn/thu hồi được.
   Chế độ API: dữ liệu chỉ qua Worker GET /api/parent/:token (không cần đăng nhập quản trị).
   Chế độ local demo: đọc từ store local theo token — khi triển khai thật phải dùng Worker. */

function randomToken() {
  try {
    const bytes = new Uint8Array(24);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    return uid('tok').replace('tok_', '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
}
function parentPortalUrl(token) {
  return location.origin + location.pathname + '#/parent/' + encodeURIComponent(token);
}
function activeParentLink(studentId) {
  const T = today();
  return store.table('parentLinks')
    .filter(x => String(x.studentId) === String(studentId) && !x.revoked && (x.expiresAt || '9999-12-31') >= T)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))[0] || null;
}
function parentLinkExpired(link) { return !link || link.revoked || (link.expiresAt || '') < today(); }

function createParentLink(studentId, days = 30) {
  const s = studentById(studentId); if (!s) return null;
  store.data.parentLinks.forEach(x => {
    if (String(x.studentId) === String(studentId) && !x.revoked) x.revoked = true;
  });
  const link = {
    id: uid('pl'), studentId, token: randomToken(),
    createdAt: new Date().toISOString(), expiresAt: addDays(today(), Math.max(1, Number(days) || 30)),
    revoked: false, lastViewedAt: null, viewCount: 0
  };
  store.data.parentLinks.push(link);
  store.save();
  return link;
}
function revokeParentLink(linkId) {
  const link = store.find('parentLinks', x => x.id === linkId); if (!link) return;
  store.update('parentLinks', linkId, { revoked: true });
}

/* payload dạng dùng chung cho cả bản local lẫn Worker */
function buildParentPayloadLocal(link) {
  const s = studentById(link.studentId); if (!s) return null;
  const schedules = store.table('schedules').filter(sc => {
    const ids = Array.isArray(sc.studentIds) ? sc.studentIds.map(String) : [];
    return ids.includes(String(s.id)) || (!ids.length && sc.teacherId === s.teacherId);
  });
  const dayNames = { 2: 'Thứ 2', 3: 'Thứ 3', 4: 'Thứ 4', 5: 'Thứ 5', 6: 'Thứ 6', 7: 'Thứ 7', 8: 'Chủ nhật' };
  return {
    center: store.data.settings.centerName || 'Piano Melody',
    phone: store.data.settings.phone || '',
    thankYou: store.data.settings.thankYou || '',
    linkExpiresAt: link.expiresAt,
    student: {
      code: s.code, name: s.name, nickname: s.nickname, status: s.status,
      startDate: s.startDate, endDate: s.endDate, renewalDate: s.renewalDate,
      courseMonths: s.courseMonths, parentName: s.parentName || '',
      branchName: branchName(s.branchId), teacherName: teacherName(s.teacherId),
      fee: s.fee, discount: s.discount, paid: s.paid
    },
    schedules: schedules.map(sc => ({
      dayLabel: dayNames[sc.day] || ('Thứ ' + sc.day), shift: sc.shift,
      start: sc.start, end: sc.end, branchName: branchName(sc.branchId), teacherName: teacherName(sc.teacherId)
    })),
    reports: reportsOf(s.id)
      .sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''))
      .map(r => ({
        id: r.id, rating: r.rating, note: r.note, videoUrl: safeUrl(r.videoUrl),
        reportDate: r.reportDate, parentViewedAt: r.parentViewedAt || null
      }))
  };
}

function parentErrorHtml(message) {
  return `<div class="card" style="max-width:560px;margin:60px auto"><div class="card-body" style="text-align:center;padding:36px 24px">
    <div style="font-size:34px;color:#dc2626">${icon('alert')}</div>
    <h2 style="margin:10px 0 6px;font-size:18px;font-weight:700">Liên kết không còn hiệu lực</h2>
    <p class="muted" style="font-size:13px">${h(message)}</p>
    <p class="muted" style="font-size:12px">Vui lòng liên hệ trung tâm để được cấp lại liên kết tra cứu mới.</p>
  </div></div>`;
}

function renderParentPayload(payload, token) {
  const root = $('#parent-root'); if (!root) return;
  const st = payload.student;
  const net = Math.max(0, Number(st.fee || 0) - Number(st.discount || 0));
  const debt = Math.max(0, net - Number(st.paid || 0));
  const levels = { 5: '5 sao – Xuất sắc', 4: '4 sao – Tốt', 3: '3 sao – Khá', 2: '2 sao – Cần cố gắng', 1: '1 sao – Chưa đạt' };
  root.innerHTML = `
  <div style="max-width:880px;margin:0 auto;padding:22px 16px 60px">
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
      <img src="assets/logo.svg" alt="Piano Melody" style="width:44px;height:44px">
      <div><strong style="font-size:17px;font-weight:700">${h(payload.center)}</strong><div class="muted" style="font-size:12px">Trang tra cứu cho phụ huynh · Link hết hạn ${h(fmtDate(payload.linkExpiresAt))}</div></div>
    </div>
    <div class="card" style="margin-bottom:14px"><div class="card-body">
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap">
        <span class="student-avatar" style="width:52px;height:52px;font-size:17px;${avatarStyle(st.name)}">${h(initials(st.name))}</span>
        <div style="flex:1;min-width:200px"><strong style="font-size:16px">${h(st.name)}</strong> <span class="muted" style="font-size:12px">${h(st.code)}${st.nickname ? ' · ' + h(st.nickname) : ''}</span>
          <div class="muted" style="font-size:12px">${h(st.branchName)} · Giáo viên ${h(st.teacherName)}</div></div>
        <span class="chip ${st.status === 'active' ? 'chip-green' : st.status === 'paused' ? 'chip-purple' : 'chip-slate'}">${st.status === 'active' ? 'Đang học' : st.status === 'paused' ? 'Tạm nghỉ' : 'Đã nghỉ'}</span>
      </div>
      <div class="kv-row"><span>Khoá hiện tại</span><strong>${h(st.courseMonths)} tháng · ${h(fmtDate(st.startDate))} – ${h(fmtDate(st.endDate))}</strong></div>
      <div class="kv-row"><span>Ngày tái đóng phí</span><strong>${h(fmtDate(st.renewalDate))}${debt > 0 ? ' · còn nợ ' + h(fmtMoney(debt)) : ' · đã đóng đủ khoá này'}</strong></div>
    </div></div>

    <div class="card" style="margin-bottom:14px"><div class="card-head"><h2>${icon('calendar')} Lịch học cố định</h2></div>
      <div class="card-body tight">${(payload.schedules || []).length ? (payload.schedules || []).map(sc =>
        `<div class="mini-item"><span class="icon-box tint-blue">${icon('calendar')}</span><div class="t"><strong>${h(sc.dayLabel)} · ${h(sc.start)}–${h(sc.end)}</strong><span>${h(sc.shift || '')} · ${h(sc.branchName)} · ${h(sc.teacherName)}</span></div></div>`).join('')
        : '<p class="muted" style="font-size:12.5px;margin:8px 0">Trung tâm chưa xếp lịch cố định cho học viên này. Vui lòng liên hệ trung tâm.</p>'}</div></div>

    <div class="card" style="margin-bottom:14px"><div class="card-head"><h2>${icon('wallet')} Học phí</h2></div>
      <div class="card-body"><div class="summary-box" style="margin:0">
        <div class="summary-row"><span>Phí khoá (sau giảm)</span><strong>${h(fmtMoney(net))}</strong></div>
        <div class="summary-row"><span>Đã đóng</span><strong>${h(fmtMoney(st.paid))}</strong></div>
        <div class="summary-row total"><span>Còn lại</span><strong class="${debt > 0 ? 'danger' : ''}">${h(fmtMoney(debt))}</strong></div>
      </div>${debt > 0 ? '<p class="muted" style="font-size:12px">Quý phụ huynh vui lòng đóng phần còn lại trước ngày tái đóng ' + h(fmtDate(st.renewalDate)) + '.</p>' : ''}</div></div>

    <div class="card"><div class="card-head"><h2>${icon('award')} Báo cáo học tập (${(payload.reports || []).length})</h2></div>
      <div class="card-body tight">${(payload.reports || []).length ? (payload.reports || []).map(r =>
        `<div style="border-bottom:1px solid #f1f5f9;padding:12px 0">
          <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><strong style="font-size:13px">${h(fmtDate(r.reportDate))}</strong>
            <span class="stars" style="color:#f59e0b">${'★'.repeat(r.rating)}<span class="off">${'☆'.repeat(Math.max(0, 5 - r.rating))}</span></span>
            <span class="muted" style="font-size:11.5px">${h(levels[r.rating] || '')}</span>
            ${r.parentViewedAt ? `<span class="chip chip-green">${icon('check')} Phụ huynh đã xem ${h(fmtDate(String(r.parentViewedAt).slice(0, 10)))}</span>` : `<button class="btn btn-outline btn-sm" data-parent-view="${r.id}">${icon('eye')} Xác nhận đã xem</button>`}
          </div>
          <p style="font-size:12.5px;margin:6px 0 4px">${h(r.note || '—')}</p>
          ${r.videoUrl ? `<a href="${h(r.videoUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:12px;color:#dc2626">${icon('video')} Xem video đàn của con</a>` : '<span class="muted" style="font-size:11.5px">Chưa có video đính kèm</span>'}
        </div>`).join('')
        : '<p class="muted" style="font-size:12.5px;margin:8px 0">Chưa có báo cáo học tập nào.</p>'}
        ${payload.thankYou ? `<p class="muted" style="font-size:12px;margin:14px 0 0">${h(payload.thankYou)}${payload.phone ? ' · Liên hệ: ' + h(payload.phone) : ''}</p>` : ''}
      </div></div>
  </div>`;
  $$('[data-parent-view]', root).forEach(btn => btn.onclick = async () => {
    const reportId = btn.dataset.parentView;
    btn.disabled = true; btn.textContent = 'Đang lưu…';
    try {
      if (window.API_BASE) {
        const res = await fetch(window.API_BASE + '/api/parent/' + encodeURIComponent(token) + '/view', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reportId })
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(out.error || 'Không lưu được xác nhận');
      } else {
        store.update('reports', reportId, { parentViewedAt: new Date().toISOString() });
      }
      renderParentPortal(token);
    } catch (e) {
      toast(e.message || 'Không lưu được xác nhận đã xem', 'error');
      btn.disabled = false; btn.textContent = 'Xác nhận đã xem';
    }
  });
}

async function renderParentPortal(token) {
  const root = $('#parent-root'); if (!root) return;
  root.innerHTML = '<p class="muted" style="text-align:center;margin-top:80px;font-size:13px">Đang tải thông tin…</p>';
  try {
    if (window.API_BASE) {
      const res = await fetch(window.API_BASE + '/api/parent/' + encodeURIComponent(token));
      const out = await res.json().catch(() => ({}));
      if (!res.ok) { root.innerHTML = parentErrorHtml(out.error || 'Liên kết hết hạn hoặc đã bị thu hồi.'); return; }
      renderParentPayload(out, token);
      return;
    }
    const link = store.table('parentLinks').find(x => x.token === token);
    if (!link || parentLinkExpired(link)) { root.innerHTML = parentErrorHtml('Liên kết hết hạn hoặc đã bị thu hồi.'); return; }
    store.update('parentLinks', link.id, { lastViewedAt: new Date().toISOString(), viewCount: Number(link.viewCount || 0) + 1 });
    const payload = buildParentPayloadLocal(store.find('parentLinks', x => x.id === link.id) || link);
    if (!payload) { root.innerHTML = parentErrorHtml('Không tìm thấy học viên của liên kết này.'); return; }
    renderParentPayload(payload, token);
  } catch (e) {
    root.innerHTML = parentErrorHtml('Không kết nối được tới máy chủ. Vui lòng thử lại sau.');
  }
}

/* Modal tạo/thu hồi link phụ huynh (mở từ hồ sơ học viên) */
function parentLinkModal(studentId) {
  if (isTeacher()) { toast('Giáo viên không tạo liên kết phụ huynh', 'error'); return; }
  const s = studentById(studentId); if (!s) return;
  const active = activeParentLink(studentId);
  const url = active ? parentPortalUrl(active.token) : '';
  const html = `${modalHead('Liên kết tra cứu cho phụ huynh', 'qr', 'sm')}
    <div class="modal-body">
      <p class="muted" style="font-size:12.5px;margin-top:0">Học viên <strong>${h(s.name)} (${h(s.code)})</strong>. Phụ huynh mở link sẽ xem lịch học, học phí và báo cáo/video — chỉ đọc, không đăng nhập quản trị. Tạo link mới sẽ thu hồi link cũ.</p>
      ${active ? `<div class="field"><label>Link hiện tại · hết hạn ${h(fmtDate(active.expiresAt))}${active.lastViewedAt ? ' · xem lần cuối ' + h(fmtDate(String(active.lastViewedAt).slice(0, 10))) : ''} · ${Number(active.viewCount) || 0} lượt xem</label>
        <input class="input" id="pl-url" value="${h(url)}" readonly></div>
        <div style="display:flex;gap:14px;align-items:flex-start;margin-top:10px"><div class="qr-box" style="width:92px;height:92px;flex:none">${qrSvg(url)}</div>
        <p class="muted" style="font-size:11.5px;margin:0">Quét mã hoặc sao chép link để gửi qua Zalo cho phụ huynh.</p></div>`
      : '<p class="muted" style="font-size:12.5px">Chưa có liên kết đang hiệu lực cho học viên này.</p>'}
      <div class="field" style="margin-top:14px"><label>Hạn link mới</label>
        <select class="select" id="pl-days"><option value="7">7 ngày</option><option value="30" selected>30 ngày</option><option value="90">90 ngày</option><option value="365">365 ngày</option></select></div>
    </div>
    <div class="modal-foot">
      ${active ? `<button class="btn btn-danger" id="pl-revoke" style="margin-right:auto">${icon('trash')} Thu hồi link</button>` : ''}
      <button class="btn btn-outline" data-close>Đóng</button>
      ${active ? `<button class="btn btn-outline" id="pl-copy">${icon('copy')} Sao chép link</button>` : ''}
      <button class="btn btn-primary" id="pl-create">${icon('plus')} Tạo link mới</button>
    </div>`;
  openModal(html, modal => {
    $('#pl-create', modal).onclick = () => {
      const link = createParentLink(studentId, Number($('#pl-days', modal).value) || 30);
      closeModal();
      toast('Đã tạo link phụ huynh · hết hạn ' + fmtDate(link.expiresAt));
      parentLinkModal(studentId);
    };
    $('#pl-copy', modal)?.addEventListener('click', () => { copyText($('#pl-url', modal).value); toast('Đã sao chép link phụ huynh'); });
    $('#pl-revoke', modal)?.addEventListener('click', () => {
      confirmModal('Thu hồi liên kết phụ huynh của ' + s.name + '? Phụ huynh sẽ không mở được link cũ nữa.', () => {
        revokeParentLink(active.id); closeModal(); toast('Đã thu hồi link phụ huynh');
      });
    });
  });
}
