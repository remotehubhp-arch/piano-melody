/* Nhắc tự động đa kênh (Mục 12).
   Kênh gửi: webhook Zalo OA nếu Cài đặt có zaloWebhookUrl; chưa cấu hình thì sao chép
   nội dung để dán vào Zalo thủ công và ghi trạng thái "copied".
   Mọi lần gửi đều ghi vào bảng notifications để xem lại và chống trùng trong ngày. */

function reminderCandidates() {
  const T = today();
  const st = settings();
  const out = [];
  const students = scoped('students');

  if (!isTeacher() && st.reminderFeeEnabled !== false) {
    scoped('receipts')
      .filter(r => r.total - r.paid > 0 && daysBetween(T, r.renewalDate) <= dueSoonDays())
      .sort((a, b) => (a.renewalDate || '').localeCompare(b.renewalDate || ''))
      .forEach(r => {
        const s = studentById(r.studentId);
        if (!s || s.status === 'expired') return;
        const d = daysBetween(T, r.renewalDate);
        const type = d < 0 ? 'fee_overdue' : 'fee_due';
        const debt = r.total - r.paid;
        const link = activeParentLink(s.id);
        const message = `Kính gửi quý phụ huynh ${s.parentName || ''},\n`
          + `Piano Melody nhắc học phí của học viên ${s.name} (${s.code}): `
          + (d < 0 ? `đã quá hạn ${Math.abs(d)} ngày (hạn ${fmtDate(r.renewalDate)})` : `sẽ đến hạn sau ${d} ngày (ngày ${fmtDate(r.renewalDate)})`)
          + ` · Còn phải đóng ${fmtMoney(debt)}.\n`
          + `Ngân hàng: ${st.bankName || ''} · Số tài khoản: ${st.bankAccount || ''} · Chủ tài khoản: ${st.bankHolder || ''}.\n`
          + (link ? `Xem thông tin học phí & lịch học: ${parentPortalUrl(link.token)}` : 'Vui lòng liên hệ trung tâm để được hỗ trợ.');
        out.push({
          type, studentId: s.id, studentName: s.name, branchName: branchName(s.branchId),
          title: d < 0 ? `Học phí quá hạn ${Math.abs(d)} ngày · ${s.name}` : `Học phí đến hạn sau ${d} ngày · ${s.name}`,
          detail: `${fmtDate(r.renewalDate)} · Còn nợ ${fmtMoney(debt)}`,
          message, dedupeKey: `${type}|${s.id}|${r.renewalDate}`
        });
      });
  }

  if (st.reminderReportEnabled !== false) {
    students.filter(s => s.status === 'active').forEach(s => {
      const reps = reportsOf(s.id).sort((a, b) => (b.reportDate || '').localeCompare(a.reportDate || ''));
      const latest = reps[0];
      const due = latest ? latest.dueDate : addDays(s.startDate || today(), reportCycleDays());
      if (!due) return;
      const d = daysBetween(T, due);
      if (d >= 0 && d > 7) return; // chỉ nhắc khi quá hạn hoặc đến hạn trong 7 ngày
      const type = d < 0 ? 'report_overdue' : 'report_due';
      const message = `Kính gửi quý phụ huynh ${s.parentName || ''},\n`
        + `Piano Melody xin gửi đến quý phụ huynh vòng báo cáo học tập tiếp theo của học viên ${s.name} (${s.code}). `
        + (d < 0 ? `Báo cáo kỳ này đã quá hạn ${Math.abs(d)} ngày — trung tâm sẽ gửi sớm nhất.` : `Báo cáo kỳ tới hạn vào ${fmtDate(due)}.`);
      out.push({
        type, studentId: s.id, studentName: s.name, branchName: branchName(s.branchId),
        title: d < 0 ? `Báo cáo quá hạn ${Math.abs(d)} ngày · ${s.name}` : `Báo cáo đến hạn sau ${d} ngày · ${s.name}`,
        detail: `Hạn báo cáo ${fmtDate(due)} · Giáo viên ${teacherName(s.teacherId)}`,
        message, dedupeKey: `${type}|${s.id}|${due}`
      });
    });
  }
  return out;
}

function reminderSentToday(dedupeKey) {
  const T = today();
  return store.table('notifications').some(n =>
    n.dedupeKey === dedupeKey && String(n.sentAt || '').slice(0, 10) === T && ['sent', 'copied'].includes(n.status));
}

async function sendReminder(candidate) {
  const st = settings();
  const webhook = safeUrl(st.zaloWebhookUrl);
  let status = 'copied', channel = 'zalo_copy';
  if (webhook) {
    channel = 'zalo_webhook';
    try {
      const res = await fetch(webhook, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: candidate.type, studentId: candidate.studentId, studentName: candidate.studentName, content: candidate.message })
      });
      status = res.ok ? 'sent' : 'failed';
    } catch (e) { status = 'failed'; }
  } else {
    copyText(candidate.message);
  }
  const rec = {
    id: uid('nt'), type: candidate.type, studentId: candidate.studentId, studentName: candidate.studentName,
    branchName: candidate.branchName, channel, status, message: candidate.message,
    dedupeKey: candidate.dedupeKey, sentAt: new Date().toISOString(), createdBy: APP.user?.id || ''
  };
  store.insert('notifications', rec);
  if (status === 'failed') toast('Gửi webhook Zalo thất bại — đã ghi vào lịch sử', 'error');
  else if (status === 'copied') toast('Đã sao chép nội dung — dán vào Zalo để gửi cho phụ huynh');
  else toast('Đã gửi nhắc qua Zalo webhook');
  return rec;
}

function reminderTypeLabel(type) {
  return {
    fee_due: 'Học phí đến hạn', fee_overdue: 'Học phí quá hạn',
    report_due: 'Báo cáo sắp đến hạn', report_overdue: 'Báo cáo quá hạn'
  }[type] || type;
}

function remindersModal() {
  const candidates = reminderCandidates();
  const history = scoped('notifications').slice().sort((a, b) => (b.sentAt || '').localeCompare(a.sentAt || ''));
  const webhook = safeUrl(settings().zaloWebhookUrl);
  const html = `${modalHead('Nhắc tự động & lịch sử gửi', 'bell')}
    <div class="modal-body">
      <div class="paper-tip" style="margin:0 0 14px">${icon('info')} ${webhook
        ? 'Kênh gửi: <strong>webhook Zalo</strong> đã cấu hình trong Cài đặt → Nhắc tự động.'
        : 'Chưa cấu hình webhook Zalo: hệ thống sẽ <strong>sao chép nội dung</strong> để dán vào Zalo và ghi nhận đã gửi trong ngày (chống nhắc trùng).'} Nhắc học phí dùng mốc ${dueSoonDays()} ngày từ Cài đặt; nhắc báo cáo theo chu kỳ ${reportCycleDays()} ngày.</div>
      <div class="paper-section-title" style="margin-top:0">${icon('alert')} Cần gửi nhắc (${candidates.length})</div>
      <div class="mini-list">${candidates.length ? candidates.map((c, i) => {
        const sent = reminderSentToday(c.dedupeKey);
        return `<div class="mini-item" style="align-items:flex-start">
          <span class="icon-box ${c.type.includes('overdue') ? 'tint-red' : 'tint-orange'}">${icon(c.type.startsWith('fee') ? 'wallet' : 'award')}</span>
          <div class="t"><strong>${h(c.title)}</strong><span>${h(reminderTypeLabel(c.type))} · ${h(c.detail)} · ${h(c.branchName)}</span>
            <span style="white-space:normal">${h(c.message.split('\n')[1] || '')}</span></div>
          ${sent ? `<span class="chip chip-green">${icon('check')} Đã gửi hôm nay</span>`
            : `<button class="btn btn-primary btn-sm" data-send-reminder="${i}">${icon('send')} Gửi nhắc</button>`}
        </div>`;
      }).join('') : '<p class="muted" style="font-size:12.5px">Không có nhắc nào đến hạn trong phạm vi của bạn.</p>'}</div>

      <div class="paper-section-title">${icon('clock')} Lịch sử gửi (${history.length})</div>
      <div class="mini-list">${history.length ? history.slice(0, 30).map(n =>
        `<div class="mini-item"><span class="icon-box tint-slate">${icon('bell')}</span>
          <div class="t"><strong>${h(n.studentName || studentById(n.studentId)?.name || '—')} · ${h(reminderTypeLabel(n.type))}</strong>
          <span>${h(fmtDate(String(n.sentAt || '').slice(0, 10)))} · ${h(n.channel === 'zalo_webhook' ? 'Webhook Zalo' : 'Sao chép Zalo')} · người gửi ${h(store.find('users', u => u.id === n.createdBy)?.displayName || 'hệ thống')}</span></div>
          <span class="chip ${n.status === 'sent' ? 'chip-green' : n.status === 'failed' ? 'chip-red' : 'chip-blue'}">${n.status === 'sent' ? 'Đã gửi' : n.status === 'failed' ? 'Thất bại' : 'Đã sao chép'}</span>
        </div>`).join('')
        : '<p class="muted" style="font-size:12.5px">Chưa có lượt gửi nhắc nào.</p>'}</div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Đóng</button></div>`;
  openDrawer(html, modal => {
    $$('[data-send-reminder]', modal).forEach(btn => btn.onclick = async () => {
      const candidate = candidates[Number(btn.dataset.sendReminder)];
      if (!candidate) return;
      btn.disabled = true; btn.textContent = 'Đang gửi…';
      await sendReminder(candidate);
      remindersModal();
    });
  });
}
