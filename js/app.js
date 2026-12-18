/* Piano Melody — điều phối ứng dụng, định tuyến và đăng nhập */
const ROUTES = ['overview', 'students', 'fees', 'results', 'schedule', 'salary', 'users', 'settings', 'guide'];
const ADMIN_ONLY_ROUTES = ['salary', 'users', 'settings'];
const NAV = [
  { key: 'overview', icon: 'home', label: 'nav.overview', badge: '' },
  { key: 'students', icon: 'users', label: 'nav.students', badgeKey: 'students' },
  { key: 'fees', icon: 'wallet', label: 'nav.fees', badgeKey: 'fees', badgeCls: 'red' },
  { key: 'results', icon: 'award', label: 'nav.results', badgeKey: 'results', badgeCls: 'purple' },
  { key: 'schedule', icon: 'calendar', label: 'nav.schedule' },
  { key: 'salary', icon: 'briefcase', label: 'nav.salary' }
];
const ADMIN_NAV = [
  { key: 'users', icon: 'shield', label: 'nav.users', adminOnly: true },
  { key: 'settings', icon: 'settings', label: 'nav.settings', adminOnly: true },
  { key: 'guide', icon: 'help', label: 'nav.guide', badge: 'Mới', badgeCls: 'new' }
];

const APP = {
  current: 'overview',
  user: null,

  async init() {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    store.load();
    getLang();
    this.user = this.session();
    this.bindLogin();
    if (this.tryParentRoute()) {
      window.addEventListener('hashchange', () => { if (!this.tryParentRoute()) this.routeFromHash(); });
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
      return;
    }
    if (this.user && API_BASE && this.token()) {
      try { await store.loadRemote(this.token()); } catch (e) {
        if (String(e.message).includes('401')) { this.setSession(null); this.setToken(''); }
      }
    }
    if (this.user) this.showApp(); else this.showLogin();
    window.addEventListener('hashchange', () => { if (!this.tryParentRoute()) this.routeFromHash(); });
    window.addEventListener('load', () => window.scrollTo(0, 0));
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); window.deferredPrompt = e; });
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  },

  token() { try { return localStorage.getItem('piano_token') || ''; } catch (e) { return ''; } },
  setToken(tok) { try { if (tok) localStorage.setItem('piano_token', tok); else localStorage.removeItem('piano_token'); } catch (e) {} },
  session() {
    try { return JSON.parse(localStorage.getItem('piano_session') || 'null'); } catch (e) { return null; }
  },
  setSession(u) {
    if (u) localStorage.setItem('piano_session', JSON.stringify(u)); else localStorage.removeItem('piano_session');
    this.user = u;
  },

  bindLogin() {
    const form = $('#login-form');
    if (!form) return;
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const u = $('#login-user').value.trim(), p = $('#login-pass').value;
      const err = $('#login-error');
      if (API_BASE) {
        try {
          const res = await fetch(API_BASE + '/api/login', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: u, password: p })
          });
          const out = await res.json();
          if (!res.ok) { err.textContent = out.error || 'Tài khoản hoặc mật khẩu không đúng.'; return; }
          err.textContent = '';
          this.setToken(out.token || '');
          this.setSession(out.user);
          if (out.token) await store.loadRemote(out.token);
          this.showApp();
          toast('Chào mừng, ' + out.user.displayName);
        } catch (ex) {
          err.textContent = 'Không kết nối được máy chủ.';
        }
        return;
      }
      const found = store.table('users').find(x => x.username === u && x.password === p && x.status === 'active');
      if (!found) { err.textContent = 'Tài khoản hoặc mật khẩu không đúng.'; return; }
      err.textContent = '';
      this.setSession({ id: found.id, username: found.username, displayName: found.displayName, role: found.role, teacherId: found.teacherId || null, branches: found.branches });
      this.showApp();
      toast('Chào mừng, ' + found.displayName);
    });
    $('#login-toggle').addEventListener('click', () => {
      const el = $('#login-pass'), btn = $('#login-toggle');
      const show = el.type === 'password';
      el.type = show ? 'text' : 'password';
      btn.innerHTML = icon(show ? 'eyeOff' : 'eye');
      btn.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    });
  },

  /* Route công khai #/parent/:token — cổng phụ huynh, không cần đăng nhập quản trị */
  tryParentRoute() {
    const m = (location.hash || '').match(/^#\/parent\/([^/?#]+)/);
    if (!m) return false;
    $('#login-page').hidden = true;
    $('#app').hidden = true;
    const page = $('#parent-page'); if (page) page.hidden = false;
    document.title = 'Piano Melody · Tra cứu học tập cho phụ huynh';
    renderParentPortal(decodeURIComponent(m[1]));
    return true;
  },

  showLogin() { $('#login-page').hidden = false; $('#app').hidden = true; const p = $('#parent-page'); if (p) p.hidden = true; },
  showApp() {
    $('#login-page').hidden = true; $('#app').hidden = false; const p = $('#parent-page'); if (p) p.hidden = true;
    this.renderShell();
    this.routeFromHash();
  },

  badgeCounts() {
    const T = today();
    const studentsCount = scoped('students').filter(x => x.status === 'active').length;
    const feesCount = isTeacher() ? 0 : scoped('receipts').filter(r => r.total - r.paid > 0 && daysBetween(T, r.renewalDate) <= dueSoonDays()).length;
    const overdueReports = scoped('reports').filter(r => daysBetween(T, r.dueDate) < 0).length;
    const unsentReports = scoped('reports').filter(r => !r.sentAt).length;
    return {
      students: studentsCount || '',
      fees: feesCount || '',
      results: (overdueReports + unsentReports) || '',
      bell: feesCount + overdueReports
    };
  },

  renderShell() {
    const u = this.user;
    const admin = isAdmin();
    const counts = this.badgeCounts();
    const navItems = NAV.filter(n => canAccessRoute(n.key));
    const adminItems = ADMIN_NAV.filter(n => canAccessRoute(n.key));
    $('#sidebar-nav').innerHTML = `<div class="nav-label">${h(t('nav.overview')) === 'Tổng quan' ? 'Chức năng' : 'Workspace'}</div>` + navItems.map(n => this.navItem(n, counts)).join('') +
      `<div class="nav-label">${admin ? t('nav.admin') : 'Hỗ trợ'}</div>` + adminItems.map(n => this.navItem(n, counts)).join('');
    $('#brand-name').textContent = store.data.settings.shortName;
    $('#brand-slogan').textContent = store.data.settings.slogan;
    $('#side-center').textContent = store.data.settings.centerName;
    $('#side-branches').textContent = `${scoped('branches').length} cơ sở · ${scoped('students').filter(x => x.status === 'active').length} học viên đang học`;
    $('#user-name').textContent = u.displayName;
    $('#user-role').textContent = roleLabel(u.role);
    $('#avatar').textContent = initials(u.displayName);
    $('#um-avatar').textContent = initials(u.displayName);
    $('#um-name').textContent = u.displayName;
    $('#um-role').textContent = roleLabel(u.role);
    $$('[data-admin-only]').forEach(el => { el.hidden = !admin; });
    const registerBtn = $('#top-register');
    if (registerBtn) registerBtn.hidden = isTeacher();
    const bellDot = $('#bell-dot');
    if (bellDot) { bellDot.textContent = counts.bell; bellDot.hidden = counts.bell === 0; }
    $('#bottom-nav').innerHTML = this.bottomItems();
    document.title = 'Piano Melody · Quản lý lớp học';
  },

  navItem(n, counts = {}) {
    const val = n.badgeKey ? counts[n.badgeKey] : n.badge;
    const badge = val ? `<span class="nav-badge ${n.badgeCls || ''}">${val}</span>` : '';
    return `<button class="nav-item ${this.current === n.key ? 'active' : ''}" data-route="${n.key}">${icon(n.icon)}<span class="nav-text">${t(n.label)}</span>${badge}</button>`;
  },
  bottomItems() {
    const teacher = isTeacher();
    const items = [['overview', 'home', 'Tổng quan'], ['students', 'users', 'Học viên']];
    let html = items.map(([k, i, l]) => `<button data-route="${k}" class="${this.current === k ? 'active' : ''}">${icon(i)}<span>${l}</span></button>`).join('');
    html += teacher
      ? `<button data-route="schedule" class="${this.current === 'schedule' ? 'active' : ''}">${icon('calendar')}<span>Lịch dạy</span></button>`
      : `<button id="bottom-add" class="fab">${icon('plus')}</button>`;
    html += [[teacher ? 'salary' : 'fees', teacher ? 'briefcase' : 'wallet', teacher ? 'Lương' : 'Học phí'], ['more', 'layers', 'Thêm']]
      .map(([k, i, l]) => `<button data-route="${k === 'more' ? 'results' : k}" class="${this.current === k || (k === 'more' && this.current === 'results') ? 'active' : ''}">${icon(i)}<span>${l}</span></button>`).join('');
    return html;
  },

  bindShell() {
    if (this._bound) return;
    this._bound = true;
    document.addEventListener('click', e => {
      const nav = e.target.closest('[data-route]');
      if (nav) { this.navigate(nav.dataset.route); $('#sidebar')?.classList.remove('open'); return; }
      if (e.target.closest('#bottom-add')) { studentFormModal(null, () => this.rerender()); return; }
      if (e.target.closest('#menu-btn')) { $('#sidebar').classList.toggle('open'); return; }
      if (e.target.closest('#lang-vi')) { setLang('vi'); this.renderShell(); this.rerender(); return; }
      if (e.target.closest('#lang-en')) { setLang('en'); this.renderShell(); this.rerender(); return; }
      if (e.target.closest('#refresh-btn')) {
        if (API_BASE && this.token()) {
          store.loadRemote(this.token()).then(() => { this.rerender(); toast('Đã đồng bộ dữ liệu mới nhất'); }).catch(() => { this.rerender(); toast('Dữ liệu đã được làm mới'); });
        } else { this.rerender(); toast('Dữ liệu đã được làm mới'); }
        return;
      }
      if (e.target.closest('#bell-btn')) { notificationsModal(); return; }
      if (e.target.closest('#user-chip')) { this.toggleUserMenu(true); return; }
      const menuAction = e.target.closest('[data-action]');
      if (menuAction) { this.handleUserAction(menuAction.dataset.action); return; }
      if (!e.target.closest('#user-menu-wrap')) this.toggleUserMenu(false);
      if (e.target.closest('#top-register')) { studentFormModal(null, () => this.rerender()); return; }
    });
    const userWrap = $('#user-menu-wrap');
    userWrap?.addEventListener('mouseenter', () => this.toggleUserMenu(true));
    userWrap?.addEventListener('mouseleave', () => {
      clearTimeout(this._menuTimer);
      this._menuTimer = setTimeout(() => this.toggleUserMenu(false), 450); // hover bridge
    });
    document.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#global-q')?.focus(); }
      if (e.key === 'Escape') this.toggleUserMenu(false);
    });
    $('#global-q')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        PAGES.students.state.q = e.target.value;
        this.navigate('students');
        setTimeout(() => { const el = $('#s-q'); if (el) { el.value = PAGES.students.state.q; el.focus(); } }, 40);
      }
    });
  },

  toggleUserMenu(state) {
    const wrap = $('#user-menu-wrap'); if (!wrap) return;
    clearTimeout(this._menuTimer);
    const open = state === undefined ? !wrap.classList.contains('open') : !!state;
    wrap.classList.toggle('open', open);
    $('#user-chip')?.setAttribute('aria-expanded', String(open));
  },

  handleUserAction(action) {
    this.toggleUserMenu(false);
    if (action === 'logout') confirmModal('Đăng xuất khỏi Piano Melody?', () => {
      const tok = this.token();
      if (API_BASE && tok) fetch(API_BASE + '/api/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + tok } }).catch(() => {});
      this.setToken('');
      this.setSession(null); this.showLogin(); location.hash = '';
    });
    if (action === 'profile') profileModal();
    if (action === 'password') passwordModal();
    if (action === 'settings') this.navigate('settings');
  },

  routeFromHash() {
    let r = (location.hash || '').replace(/^#\/?/, '').split('/')[0];
    if (!ROUTES.includes(r)) r = 'overview';
    if (!this.user) { this.showLogin(); return; }
    if (!canAccessRoute(r)) {
      r = 'overview';
      location.hash = '#/overview';
      toast(isTeacher() ? 'Giáo viên chỉ xem được lớp, lịch dạy, báo cáo và lương của mình' : 'Chỉ quản trị viên mới có quyền truy cập mục này', 'error');
      return;
    }
    this.current = r;
    const pp = $('#parent-page'); if (pp) pp.hidden = true;
    $('#app').hidden = false; $('#login-page').hidden = true;
    this.renderPage();
  },

  navigate(route) {
    if (!ROUTES.includes(route)) route = 'overview';
    if (!canAccessRoute(route)) {
      toast(isTeacher() ? 'Giáo viên chỉ xem được lớp, lịch dạy, báo cáo và lương của mình' : 'Chỉ quản trị viên mới có quyền truy cập mục này', 'error');
      return;
    }
    if (location.hash === '#/' + route) this.routeFromHash();
    else location.hash = '#/' + route;
  },

  renderPage() {
    this.bindShell();
    this.renderShell();
    const page = PAGES[this.current] || PAGES.dashboard;
    $('#view').innerHTML = page.render();
    $('#topbar-title').textContent = page.title();
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.route === this.current));
    $$('#bottom-nav [data-route]').forEach(b => b.classList.toggle('active', b.dataset.route === this.current));
    $$('.lang-btn').forEach(b => b.classList.toggle('active', b.id === 'lang-' + currentLang));
    if (page.mount) page.mount($('#view'));
    $('#view')?.scrollTo(0, 0);
    window.scrollTo(0, 0);
  },
  rerender() { if (this.user && !$('#app').hidden) this.renderPage(); }
};

document.addEventListener('DOMContentLoaded', () => APP.init());
