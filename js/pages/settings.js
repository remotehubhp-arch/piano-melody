window.PAGES = window.PAGES || {};

PAGES.settings = {
  title: () => t('page.settings'),
  section: 'info',

  nav() {
    return [
      ['info', 'Thông tin trung tâm', 'Tên, logo, liên hệ', 'briefcase'],
      ['bank', 'Tài khoản nhận học phí', 'Mã QR trên phiếu', 'creditCard'],
      ['pricing', 'Bảng giá & nhắc nhở', 'Gói 1–12 tháng, cảnh báo', 'gift'],
      ['report', 'Phiếu báo cáo', 'Mục chấm sao, chu kỳ báo cáo', 'award'],
      ['branches', 'Cơ sở', 'Thêm, sửa, xóa cơ sở', 'pin'],
      ['reminders', 'Nhắc tự động', 'Gửi Zalo · lịch sử nhắc', 'bell'],
      ['data', 'Sao lưu & dữ liệu', 'Backup · khôi phục · nhập CSV', 'download'],
      ['lang', 'Ngôn ngữ & định dạng', 'VI / EN, tiền tệ, ngày', 'globe']
    ];
  },

  panel() {
    const s = store.data.settings, sec = this.section;
    if (sec === 'info') return `<div class="card settings-panel"><div class="card-head"><h2>${icon('briefcase')} Thông tin trung tâm</h2><button class="btn btn-primary btn-sm" data-save="info">${icon('check')} Lưu cài đặt</button></div>
      <div class="card-body"><div class="form-grid">
        <div class="field"><label>Tên trên sidebar (ngắn)</label><input class="input" id="set-short" value="${h(s.shortName)}"></div>
        <div class="field"><label>Tên trung tâm (trên phiếu)</label><input class="input" id="set-center" value="${h(s.centerName)}"></div>
        <div class="field"><label>Khẩu hiệu</label><input class="input" id="set-slogan" value="${h(s.slogan)}"></div>
        <div class="field"><label>Điện thoại</label><input class="input" id="set-phone" value="${h(s.phone)}"></div>
        <div class="field span-2"><label>Địa chỉ</label><input class="input" id="set-address" value="${h(s.address)}"></div>
        <div class="field"><label>Logo (link ảnh hoặc link chia sẻ Google Drive)</label><input class="input" id="set-logo" value="${h(s.logoUrl)}"></div>
        <div class="field"><label>Biểu tượng tab trình duyệt (link ảnh PNG)</label><input class="input" id="set-favicon" value="${h(s.faviconUrl)}"></div>
        <div class="field"><label>Tải logo lên R2 (ảnh/PDF, tối đa 10MB)</label><input class="input" type="file" id="set-logo-file" accept="image/*,application/pdf">${uploadProgressHtml('set-logo-progress')}</div>
        <div class="field"><label>Tải favicon lên R2 (ảnh PNG)</label><input class="input" type="file" id="set-favicon-file" accept="image/*">${uploadProgressHtml('set-favicon-progress')}</div>
        <div class="field span-2"><label>Lời cảm ơn cuối phiếu</label><input class="input" id="set-thank" value="${h(s.thankYou)}"></div>
      </div><p class="muted" style="font-size:11.5px;margin-top:14px">Logo và favicon mặc định dùng bộ nhận diện Piano Melody. Tải file lên R2 sẽ điền link vào ô tương ứng — nhấn “Lưu cài đặt” để áp dụng từ lần mở app kế tiếp. ${window.API_BASE ? '' : 'Upload R2 chỉ dùng được khi app chạy với Worker (API_BASE).'}</p></div></div>`;

    if (sec === 'bank') return `<div class="card settings-panel"><div class="card-head"><h2>${icon('creditCard')} Tài khoản nhận học phí</h2><button class="btn btn-primary btn-sm" data-save="bank">${icon('check')} Lưu cài đặt</button></div>
      <div class="card-body"><div class="form-grid">
        <div class="field"><label>Ngân hàng</label><input class="input" id="set-bank" value="${h(s.bankName)}"></div>
        <div class="field"><label>Số tài khoản</label><input class="input" id="set-acc" value="${h(s.bankAccount)}"></div>
        <div class="field"><label>Chủ tài khoản</label><input class="input" id="set-holder" value="${h(s.bankHolder)}"></div>
      </div><div class="paper-tip" style="margin-top:16px">${icon('qr')} Mã QR VietQR trên phiếu ghi danh được tạo theo số tiền còn nợ với thông tin tài khoản này.</div></div></div>`;

    if (sec === 'pricing') return `<div class="card settings-panel"><div class="card-head"><h2>${icon('gift')} Bảng giá & nhắc nhở</h2><button class="btn btn-primary btn-sm" data-save="pricing">${icon('check')} Lưu cài đặt</button></div>
      <div class="card-body"><div class="table-scroll"><table class="data" style="min-width:0"><thead><tr><th>Số tháng</th><th>Học phí</th><th>Đơn giá/tháng</th></tr></thead><tbody>
        ${store.table('packages').map(p => `<tr><td><strong>${p.months} tháng</strong></td><td><input class="input" style="max-width:160px" id="pkg-${p.months}" value="${p.price}" type="number"></td><td class="muted">${fmtMoney(Math.round(p.price / p.months))}</td></tr>`).join('')}
      </tbody></table></div>
      <div class="form-grid two" style="margin-top:16px"><div class="field"><label>Cảnh báo học viên sắp hết hạn (ngày)</label><input class="input" id="set-alert" type="number" value="${s.alertDays}"></div>
      <div class="field"><label>Chu kỳ báo cáo phụ huynh (ngày)</label><input class="input" id="set-cycle" type="number" value="${s.reportDays}"></div></div></div></div>`;

    if (sec === 'report') return `<div class="card settings-panel"><div class="card-head"><h2>${icon('award')} Phiếu báo cáo</h2><button class="btn btn-primary btn-sm" data-save="report">${icon('check')} Lưu cài đặt</button></div>
      <div class="card-body"><div class="form-grid">
        <div class="field"><label>Chu kỳ báo cáo (ngày)</label><input class="input" id="set-cycle2" type="number" value="${s.reportDays}"></div>
        <div class="field"><label>Thang đánh giá</label><input class="input" value="5 sao – Xuất sắc · 4 – Tốt · 3 – Khá · 2 – Cần cố gắng · 1 – Chưa đạt" readonly></div>
        <div class="field span-2"><label>Link thư mục video mặc định</label><input class="input" id="set-folder" value="${h(s.reportFolder || 'https://drive.google.com/drive/folders/xxxxxxx')}"></div>
        <div class="field span-2"><label>Lời cảm ơn trên phiếu báo cáo</label><input class="input" id="set-thank2" value="${h(s.thankYou)}"></div>
      </div></div></div>`;

    if (sec === 'branches') return `<div class="card settings-panel"><div class="card-head"><h2>${icon('pin')} Cơ sở</h2><button class="btn btn-primary btn-sm" data-add-branch>${icon('plus')} Thêm cơ sở</button></div>
      <div class="card-body"><div class="table-scroll"><table class="data" style="min-width:0"><thead><tr><th>Cơ sở</th><th>Màu nhận diện</th><th>Học viên</th><th></th></tr></thead><tbody>
        ${store.table('branches').map(b => `<tr><td><strong>${h(b.name)}</strong></td><td><span class="chip" style="background:${b.color}1a;color:${b.color}"><i class="legend-dot" style="background:${b.color}"></i>${b.color}</span></td>
          <td>${store.table('students').filter(x => x.branchId === b.id).length}</td>
          <td><button class="icon-btn" data-edit-branch="${b.id}">${icon('edit')}</button><button class="icon-btn" data-del-branch="${b.id}">${icon('trash')}</button></td></tr>`).join('')}
      </tbody></table></div></div></div>`;

    if (sec === 'reminders') return `<div class="card settings-panel"><div class="card-head"><h2>${icon('bell')} Nhắc tự động & lịch sử gửi</h2><button class="btn btn-primary btn-sm" data-save="reminders">${icon('check')} Lưu cài đặt</button></div>
      <div class="card-body"><div class="form-grid">
        <div class="field"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="set-rem-fee" ${s.reminderFeeEnabled !== false ? 'checked' : ''}> Nhắc học phí đến hạn/quá hạn</label><p class="muted" style="font-size:11.5px;margin:4px 0 0">Dùng mốc cảnh báo ${h(s.alertDays)} ngày ở mục Bảng giá & nhắc nhở.</p></div>
        <div class="field"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="set-rem-report" ${s.reminderReportEnabled !== false ? 'checked' : ''}> Nhắc báo cáo học tập</label><p class="muted" style="font-size:11.5px;margin:4px 0 0">Nhắc khi quá hạn hoặc đến hạn trong 7 ngày, theo chu kỳ ${h(s.reportDays)} ngày.</p></div>
        <div class="field span-2"><label>Webhook Zalo OA (để trống = sao chép nội dung để dán Zalo)</label><input class="input" id="set-zalo-hook" value="${h(s.zaloWebhookUrl || '')}" placeholder="https://..."></div>
      </div>
      <div style="display:flex;gap:9px;flex-wrap:wrap;margin-top:16px"><button class="btn btn-primary" data-open-reminders>${icon('send')} Mở trung tâm nhắc</button></div>
      <div class="summary-box" style="margin-top:16px"><div class="summary-row"><span>Đã ghi nhận lượt nhắc</span><strong>${store.table('notifications').length} lượt</strong></div>
      <div class="summary-row"><span>Chống trùng</span><strong>Mỗi nhắc chỉ gửi 1 lần/ngày/học viên/loại</strong></div></div>
      <div class="paper-tip" style="margin-top:14px">${icon('info')} Push thông báo PWA cho người dùng nội bộ sẽ bổ sung khi triển khai trên HTTPS thật; hiện tại nhắc được gửi qua webhook Zalo hoặc sao chép nội dung dán Zalo, mọi lượt đều có lịch sử.</div></div></div>`;

    if (sec === 'data') return `<div class="card settings-panel"><div class="card-head"><h2>${icon('download')} Sao lưu & dữ liệu</h2></div>
      <div class="card-body">
        <div class="summary-box" style="margin-top:0"><div class="summary-row"><span>Dữ liệu hiện tại</span><strong>${store.table('students').length} học viên · ${store.table('receipts').length} phiếu · ${store.table('payments').length} giao dịch</strong></div>
        <div class="summary-row"><span>Ngày sao lưu gần nhất (thiết bị này)</span><strong>${h(localStorage.getItem('piano_last_backup') || 'Chưa có')}</strong></div></div>
        <div class="paper-section-title">${icon('download')} Sao lưu toàn bộ dữ liệu (JSON)</div>
        <div style="display:flex;gap:9px;flex-wrap:wrap"><button class="btn btn-primary" id="data-export-backup">${icon('download')} Xuất file sao lưu</button></div>
        <div class="paper-section-title">${icon('upload')} Khôi phục từ file sao lưu</div>
        <div class="field"><label>Chọn file .json đã sao lưu</label><input class="input" type="file" id="data-restore-file" accept="application/json,.json"></div>
        <div class="paper-tip">${icon('info')} Khôi phục sẽ thay toàn bộ dữ liệu hiện tại. Tài khoản đang đăng nhập sẽ được giữ lại nếu file sao lưu không chứa tài khoản đó.</div>
        <div class="paper-section-title">${icon('users')} Nhập học viên từ CSV</div>
        <div style="display:flex;gap:9px;flex-wrap:wrap;margin-bottom:12px"><button class="btn btn-outline" id="data-template">${icon('download')} Tải CSV mẫu</button></div>
        <div class="field"><label>Chọn file .csv</label><input class="input" type="file" id="data-import-file" accept=".csv,text/csv"></div>
        <p class="muted" style="font-size:12px;margin:0">File nhập sẽ được xem trước: dòng hợp lệ mới được tạo học viên, khoá học, phiếu ghi danh và giao dịch thu ban đầu (nếu có).</p>
      </div></div>`;

    return `<div class="card settings-panel"><div class="card-head"><h2>${icon('globe')} Ngôn ngữ & định dạng</h2><button class="btn btn-primary btn-sm" data-save="lang">${icon('check')} Lưu cài đặt</button></div>
      <div class="card-body"><div class="form-grid">
        <div class="field"><label>Ngôn ngữ giao diện</label><select class="select" id="set-lang"><option value="vi" ${currentLang === 'vi' ? 'selected' : ''}>Tiếng Việt</option><option value="en" ${currentLang === 'en' ? 'selected' : ''}>English</option></select></div>
        <div class="field"><label>Định dạng ngày</label><select class="select" id="set-date"><option value="dd/mm/yyyy" ${s.dateFormat !== 'mm/dd/yyyy' ? 'selected' : ''}>dd/mm/yyyy</option><option value="mm/dd/yyyy" ${s.dateFormat === 'mm/dd/yyyy' ? 'selected' : ''}>mm/dd/yyyy</option></select></div>
        <div class="field"><label>Tiền tệ</label><select class="select" id="set-cur"><option value="VND" ${s.currency !== 'USD' ? 'selected' : ''}>VND (₫)</option><option value="USD" ${s.currency === 'USD' ? 'selected' : ''}>USD ($)</option></select></div>
      </div><div class="paper-tip" style="margin-top:16px">${icon('info')} Giao diện dùng font Be Vietnam Pro với các mức đậm 400/500/600/700. Không dùng 800 cho chữ thường để chấm chữ "i" không dính thân chữ.</div></div></div>`;
  },

  render() {
    return `<div class="page-head"><div><h1>Cài đặt</h1><p>Điều chỉnh thông tin trung tâm, bảng giá, phiếu báo cáo và định dạng hiển thị.</p></div></div>
      <div class="settings-layout"><div class="card" style="padding:10px"><div class="settings-nav">${this.nav().map(([k, l, sub, ico]) => `<button class="${this.section === k ? 'active' : ''}" data-section="${k}">${icon(ico)}<span>${l}<small>${sub}</small></span></button>`).join('')}</div></div>
      <div id="settings-panel">${this.panel()}</div></div>`;
  },

  mount(root) {
    const self = this;
    $$('[data-section]', root).forEach(b => b.onclick = () => { self.section = b.dataset.section; APP.rerender(); });
    const val = id => $(id, root)?.value;
    $$('[data-save]', root).forEach(b => b.onclick = () => {
      const kind = b.dataset.save, s = store.data.settings;
      if (kind === 'info') {
        const logoUrl = safeUrl(val('#set-logo'), true) || 'assets/logo.svg';
        const faviconUrl = safeUrl(val('#set-favicon'), true) || 'assets/favicon.svg';
        Object.assign(s, { shortName: val('#set-short'), centerName: val('#set-center'), slogan: val('#set-slogan'), phone: val('#set-phone'), address: val('#set-address'), logoUrl, faviconUrl, thankYou: val('#set-thank') });
      }
      if (kind === 'bank') Object.assign(s, { bankName: val('#set-bank'), bankAccount: val('#set-acc'), bankHolder: val('#set-holder') });
      if (kind === 'pricing') {
        store.table('packages').forEach(p => { p.price = Number(val('#pkg-' + p.months)) || p.price; });
        s.alertDays = Number(val('#set-alert')) || 9; s.reportDays = Number(val('#set-cycle')) || 30;
      }
      if (kind === 'report') {
        const folderRaw = val('#set-folder').trim();
        const folderSafe = folderRaw ? safeUrl(folderRaw) : '';
        if (folderRaw && !folderSafe) { toast('Link thư mục phải bắt đầu bằng http:// hoặc https://', 'error'); return; }
        s.reportDays = Number(val('#set-cycle2')) || 30; s.reportFolder = folderSafe; s.thankYou = val('#set-thank2');
      }
      if (kind === 'lang') { setLang(val('#set-lang')); s.dateFormat = val('#set-date'); s.currency = val('#set-cur'); }
      if (kind === 'reminders') {
        const hookRaw = (val('#set-zalo-hook') || '').trim();
        const hookSafe = hookRaw ? safeUrl(hookRaw) : '';
        if (hookRaw && !hookSafe) { toast('Webhook Zalo phải bắt đầu bằng http:// hoặc https://', 'error'); return; }
        s.reminderFeeEnabled = !!$('#set-rem-fee', root)?.checked;
        s.reminderReportEnabled = !!$('#set-rem-report', root)?.checked;
        s.zaloWebhookUrl = hookSafe;
      }
      store.save(); toast('Đã lưu cài đặt'); APP.rerender();
    });
    const bindR2Upload = (inputId, targetId, progressId) => {
      const input = $(inputId, root); if (!input) return;
      input.addEventListener('change', async e => {
        const file = e.target.files?.[0]; if (!file) return;
        try {
          const out = await uploadToR2(file, pct => bindUploadProgress(root, progressId, pct));
          if (out.url) { const t = $(targetId, root); if (t) t.value = out.url; toast('Đã tải lên R2 — nhấn Lưu cài đặt để áp dụng'); }
          else toast('Đã tải lên R2 nhưng Worker chưa cấu hình R2_PUBLIC_BASE — chưa có link công khai', 'error');
        } catch (err) { /* toast đã hiện trong uploadToR2 */ }
        finally { e.target.value = ''; }
      });
    };
    bindR2Upload('#set-logo-file', '#set-logo', 'set-logo-progress');
    bindR2Upload('#set-favicon-file', '#set-favicon', 'set-favicon-progress');

    const branchModal = b => {
      const isEdit = !!b;
      const html = `${modalHead(isEdit ? 'Sửa cơ sở' : 'Thêm cơ sở', 'pin', 'sm')}<div class="modal-body"><div class="field"><label>Tên cơ sở</label><input class="input" id="br-name" value="${h(b?.name || '')}"></div>
        <div class="field"><label>Màu nhận diện</label><input class="input" type="color" id="br-color" value="${b?.color || '#2563EB'}"></div></div>
        <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button><button class="btn btn-primary" id="br-save">${icon('check')} Lưu</button></div>`;
      openModal(html, m => {
        $('#br-save', m).onclick = () => {
          const name = $('#br-name', m).value.trim(); if (!name) return;
          if (isEdit) store.update('branches', b.id, { name, color: $('#br-color', m).value });
          else store.insert('branches', { id: uid('br'), name, color: $('#br-color', m).value });
          closeModal(); toast('Đã lưu cơ sở'); APP.rerender();
        };
      });
    };
    $('[data-add-branch]', root)?.addEventListener('click', () => branchModal(null));
    $$('[data-edit-branch]', root).forEach(x => x.onclick = () => branchModal(store.find('branches', b => b.id === x.dataset.editBranch)));
    $$('[data-del-branch]', root).forEach(x => x.onclick = () => {
      const id = x.dataset.delBranch;
      const inUse = store.table('students').some(s => s.branchId === id) || store.table('teachers').some(t => t.branchId === id) || store.table('schedules').some(sc => sc.branchId === id);
      if (inUse) { toast('Cơ sở đang có học viên, giáo viên hoặc lịch dạy — hãy chuyển trước khi xóa', 'error'); return; }
      confirmModal('Xóa cơ sở này?', () => { store.remove('branches', id); toast('Đã xóa cơ sở'); APP.rerender(); });
    });

    $('[data-open-reminders]', root)?.addEventListener('click', () => remindersModal());

    /* Sao lưu / khôi phục / nhập CSV */
    const backupBtn = $('#data-export-backup', root);
    if (backupBtn) backupBtn.onclick = () => {
      const stamp = today().replace(/-/g, '');
      const payload = JSON.stringify({ app: 'piano-melody', exportedAt: new Date().toISOString(), data: store.data }, null, 2);
      downloadText('piano-melody-backup-' + stamp + '.json', payload, 'application/json;charset=utf-8');
      try { localStorage.setItem('piano_last_backup', fmtDate(today()) + ' ' + new Date().toLocaleTimeString('vi-VN')); } catch (e) {}
      toast('Đã xuất file sao lưu JSON');
      setTimeout(() => APP.rerender(), 300);
    };
    const templateBtn = $('#data-template', root);
    if (templateBtn) templateBtn.onclick = () => {
      const csv = '\uFEFF' + [
        'name,nickname,phone,parentName,branch,teacher,months,startDate,fee,discount,paid,method,note',
        'Nguyễn Minh Anh,Miu,09xxxxxxxxx,Chị Thu Hà,Cơ sở Hoàng Điệu,Cô Lan Anh,3,17/12/2026,2300000,0,0,Chuyển khoản,',
        'Trần Bảo An,Bin,09xxxxxxxxx,Anh Linh,Cơ sở Thái Phiên,Cô Thu Hà,1,17/12/2026,800000,0,800000,Tiền mặt,Thu đủ khi ghi danh'
      ].join('\r\n');
      downloadText('mau-nhap-hoc-vien.csv', csv, 'text/csv;charset=utf-8');
      toast('Đã tải CSV mẫu');
    };
    const restoreInput = $('#data-restore-file', root);
    if (restoreInput) restoreInput.addEventListener('change', async e => {
      const file = e.target.files?.[0]; if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const incoming = parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
        const required = ['users', 'branches', 'teachers', 'students', 'receipts', 'payments'];
        const missing = required.filter(k => !Array.isArray(incoming[k]));
        if (missing.length) { toast('File sao lưu thiếu bảng: ' + missing.join(', '), 'error'); return; }
        confirmModal('Khôi phục dữ liệu từ file này? Toàn bộ dữ liệu hiện tại sẽ được thay thế.', () => {
          const currentRecord = store.find('users', u => u.id === APP.user?.id);
          const currentSession = APP.user ? { ...APP.user } : null;
          store.data = normalizeStoreData(incoming);
          if (currentRecord && !store.data.users.some(u => u.id === currentRecord.id)) store.data.users.push({ ...currentRecord });
          store.save();
          const restoredSelf = store.find('users', u => u.id === currentSession?.id);
          if (restoredSelf) APP.setSession({ id: restoredSelf.id, username: restoredSelf.username, displayName: restoredSelf.displayName, role: restoredSelf.role, teacherId: restoredSelf.teacherId || null, branches: restoredSelf.branches || [] });
          APP.renderShell(); APP.rerender();
          toast('Đã khôi phục dữ liệu từ file sao lưu');
        });
      } catch (err) {
        console.warn(err);
        toast('Không đọc được file JSON sao lưu', 'error');
      } finally { e.target.value = ''; }
    });
    const importInput = $('#data-import-file', root);
    if (importInput) importInput.addEventListener('change', async e => {
      const file = e.target.files?.[0]; if (!file) return;
      try {
        const text = await file.text();
        const rows = parseStudentCsv(text);
        if (!rows.length) { toast('File CSV không có dòng học viên hợp lệ để xem trước', 'error'); return; }
        openImportPreview(rows);
      } catch (err) {
        console.warn(err);
        toast('Không đọc được file CSV', 'error');
      } finally { e.target.value = ''; }
    });
  }
};

function parseCsvText(text) {
  const rows = [];
  let row = [], cell = '', inQuotes = false;
  const s = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < s.length; i++) {
    const ch = s[i], next = s[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => String(c).trim() !== ''));
}
function csvKey(v) { return stripAccents(v || '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function parseFlexibleDate(v) {
  const s = String(v || '').trim();
  if (!s) return '';
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return s;
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  m = s.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  return '';
}
function parseMoneyInput(v) {
  const digits = String(v || '').replace(/[^0-9]/g, '');
  return digits ? Number(digits) : 0;
}
function resolveBranch(value) {
  const raw = String(value || '').trim();
  const branches = store.table('branches');
  if (!raw) return branches[0] || null;
  return branches.find(b => b.id === raw)
    || branches.find(b => csvKey(b.name) === csvKey(raw))
    || branches.find(b => csvKey(b.name).includes(csvKey(raw)) && csvKey(raw));
}
function resolveTeacher(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const teachers = store.table('teachers');
  return teachers.find(t => t.id === raw)
    || teachers.find(t => csvKey(t.name) === csvKey(raw))
    || teachers.find(t => csvKey(t.name).includes(csvKey(raw)) && csvKey(raw));
}
function parseStudentCsv(text) {
  const grid = parseCsvText(text);
  if (grid.length < 2) return [];
  const headers = grid[0].map(csvKey);
  const aliases = {
    name: ['name', 'tenhocvien', 'hocvien', 'hoten'],
    nickname: ['nickname', 'tenonha'],
    phone: ['phone', 'sodienthoai', 'dienthoai', 'sdt'],
    parentName: ['parentname', 'tenphuhuynh', 'phuhuynh'],
    branch: ['branch', 'branchid', 'branchname', 'coso'],
    teacher: ['teacher', 'teacherid', 'teachername', 'giaovien'],
    months: ['months', 'sothang', 'khoa', 'goi'],
    startDate: ['startdate', 'ngaybatdau', 'batdau'],
    fee: ['fee', 'hocphi', 'hphi'],
    discount: ['discount', 'giamgia'],
    paid: ['paid', 'dathu', 'dathanhtoan', 'thungay'],
    method: ['method', 'hinhthuc'],
    note: ['note', 'ghichu']
  };
  const col = {};
  for (const [field, keys] of Object.entries(aliases)) {
    const idx = headers.findIndex(hd => keys.includes(hd));
    if (idx >= 0) col[field] = idx;
  }
  const get = (row, field) => col[field] !== undefined ? String(row[col[field]] || '').trim() : '';
  return grid.slice(1).map((row, i) => {
    const errors = [];
    const name = get(row, 'name');
    if (!name) errors.push('Thiếu tên học viên');
    const branch = resolveBranch(get(row, 'branch'));
    if (!branch) errors.push('Không tìm thấy cơ sở');
    const teacherRaw = get(row, 'teacher');
    const teacher = teacherRaw ? resolveTeacher(teacherRaw) : null;
    if (teacherRaw && !teacher) errors.push('Không tìm thấy giáo viên');
    const months = Number(get(row, 'months')) || 3;
    if (!store.table('packages').some(p => p.months === months)) errors.push('Khoá phải từ 1–12 tháng theo bảng giá');
    const startDate = parseFlexibleDate(get(row, 'startDate')) || today();
    if (get(row, 'startDate') && !parseFlexibleDate(get(row, 'startDate'))) errors.push('Ngày bắt đầu sai định dạng (dd/mm/yyyy)');
    const pkg = store.table('packages').find(p => p.months === months);
    const fee = get(row, 'fee') ? parseMoneyInput(get(row, 'fee')) : (pkg?.price || 0);
    const discount = Math.max(0, parseMoneyInput(get(row, 'discount')));
    const paid = Math.max(0, parseMoneyInput(get(row, 'paid')));
    if (paid > Math.max(0, fee - discount)) errors.push('Số đã thu vượt quá phải thu sau giảm giá');
    const renewalDate = addMonths(startDate, months);
    return {
      _row: i + 2, errors,
      rec: {
        name, nickname: get(row, 'nickname'), phone: get(row, 'phone') || '09xxxxxxxxx', parentName: get(row, 'parentName'),
        branchId: branch?.id || '', teacherId: teacher?.id || '', courseMonths: months, startDate,
        endDate: addDays(renewalDate, -1), renewalDate, fee, discount, paid,
        method: get(row, 'method') || 'Chuyển khoản', paidDate: paid > 0 ? startDate : null, note: get(row, 'note'), status: 'active'
      }
    };
  });
}
function openImportPreview(rows) {
  const valid = rows.filter(r => !r.errors.length);
  const html = `${modalHead('Xem trước nhập học viên từ CSV', 'users')}
    <div class="modal-body">
      <div class="paper-tip" style="margin:0 0 14px">${icon('info')} Tìm thấy ${valid.length} dòng hợp lệ / ${rows.length} dòng. Chỉ các dòng hợp lệ mới được nhập.</div>
      <div class="table-scroll" style="max-height:420px;overflow:auto"><table class="data" style="min-width:640px">
        <thead><tr><th>Dòng</th><th>Học viên</th><th>Cơ sở</th><th>Khoá</th><th>Phải thu</th><th>Trạng thái</th></tr></thead>
        <tbody>${rows.map(r => `<tr><td>${r._row}</td><td><strong>${h(r.rec.name || '—')}</strong><div class="cell-sub">${h(r.rec.nickname || '')} · ${h(r.rec.phone || '')}</div></td>
          <td>${r.rec.branchId ? branchChip(r.rec.branchId) : '—'}</td><td>${r.rec.courseMonths} tháng<div class="cell-sub">${fmtDate(r.rec.startDate)}</div></td>
          <td>${fmtMoney(Math.max(0, r.rec.fee - r.rec.discount))}</td>
          <td>${r.errors.length ? `<span class="chip chip-red">${icon('alert')} ${h(r.errors.join('; '))}</span>` : `<span class="chip chip-green">${icon('checkCircle')} Hợp lệ</span>`}</td></tr>`).join('')}</tbody>
      </table></div>
    </div>
    <div class="modal-foot"><button class="btn btn-outline" data-close>Huỷ</button>
      <button class="btn btn-primary" id="imp-save" ${valid.length ? '' : 'disabled'}>${icon('check')} Nhập ${valid.length} học viên</button></div>`;
  openDrawer(html, modal => {
    $('#imp-save', modal).onclick = () => {
      let created = 0;
      for (const r of valid) {
        const rec = { ...r.rec, id: uid('s'), code: nextCode('students', 'HV'), createdAt: r.rec.startDate };
        const student = store.insert('students', rec);
        const receipt = store.insert('receipts', { id: uid('p'), code: nextCode('receipts', 'P'), studentId: student.id, issueDate: rec.startDate, renewalDate: rec.renewalDate, total: Math.max(0, rec.fee - rec.discount), paid: rec.paid, months: rec.courseMonths, branchId: rec.branchId, note: '' });
        store.insert('enrollments', { id: uid('en'), studentId: student.id, code: rec.code + '-1', months: rec.courseMonths, startDate: rec.startDate, endDate: rec.endDate, renewalDate: rec.renewalDate, fee: rec.fee, discount: rec.discount, paid: rec.paid, status: 'active', note: rec.note || '', createdAt: rec.startDate });
        if (rec.paid > 0) store.insert('payments', { id: uid('pay'), studentId: student.id, receiptId: receipt.id, amount: rec.paid, method: rec.method, paidAt: rec.paidDate || rec.startDate, note: 'Thu khi nhập CSV' });
        created++;
      }
      closeModal(); toast('Đã nhập ' + created + ' học viên từ CSV'); APP.rerender();
    };
  });
}
