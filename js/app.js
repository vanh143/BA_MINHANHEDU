/* ==========================================================================
   APP BOOTSTRAP & ROUTER (MULTI-PAGE): Điều hướng giữa các trang pages/*.html,
   nạp layout dùng chung, phân quyền theo vai trò & gắn sự kiện toàn cục
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  const { ME, DEFAULT_ME, ROLE_CODE, ROLE_LABEL, NAV_ITEMS } = CRM.cfg;
  const { $, ini, pageUrl } = CRM.utils;
  const { closeLayer, ask, clearInline, toast, getView, getLayer } = CRM.ui;

  const getCurrentPage = () => document.body?.dataset?.page || 'customers';

  function defaultModuleForRole(r) {
    return r === 'A' ? 'accounts' : r === 'G' ? 'test' : 'customers';
  }

  function canModule(m) {
    const r = CRM.store.S.role;
    if (['C', 'Q'].includes(r)) return !['accounts', 'config'].includes(m);
    if (r === 'G') return ['overview', 'test'].includes(m);
    return ['overview', 'accounts', 'config'].includes(m);
  }

  function head() {
    const { store } = CRM;
    const S = store.S;
    const mCur = ME[S.role];
    if (!mCur) return;

    if ($('uAv')) $('uAv').textContent = mCur[0];
    if ($('uName')) $('uName').textContent = mCur[1];
    if ($('uRole')) $('uRole').textContent = mCur[2];
    if ($('sAv')) $('sAv').textContent = mCur[0];
    if ($('sName')) $('sName').textContent = mCur[1];
    if ($('sRole')) $('sRole').textContent = mCur[2];
    if ($('umAv')) $('umAv').textContent = mCur[0];
    if ($('umName')) $('umName').textContent = mCur[1];
    if ($('umRole')) $('umRole').textContent = mCur[2];
    if ($('umId')) $('umId').textContent = store.auth.currentUser ? store.auth.currentUser.id : 'Phiên làm việc';

    const logoText = document.querySelector('.logo b');
    if (logoText) logoText.textContent = store.config.centre;

    const activeMod = S.module || getCurrentPage();
    document.querySelectorAll('.menu [data-module]').forEach((el) => {
      const mod = el.dataset.module;
      el.style.display = mod === 'public' || canModule(mod) ? '' : 'none';
      el.classList.toggle('act', mod === activeMod);
    });

    ['C', 'Q', 'G', 'A'].forEach((r) => $('r' + r)?.classList.toggle('on', S.role === r));

    const crumb = $('crumb');
    if (!crumb) return;
    if (activeMod === 'customers') {
      const labels = {
        list: 'Danh sách hồ sơ',
        add: 'Thêm hồ sơ',
        detail: 'Chi tiết hồ sơ',
        edit: 'Chỉnh sửa hồ sơ',
      };
      crumb.innerHTML = 'Quản lý khách hàng / <b>' + (labels[S.view] || '') + '</b>';
    } else if (activeMod === 'studentTest') {
      crumb.innerHTML = 'Minh Anh / <b>Cổng kiểm tra đầu vào</b>';
    } else {
      const navLabel = NAV_ITEMS.find((a) => a[0] === activeMod)?.[1] || '';
      crumb.innerHTML = 'Minh Anh / <b>' + navLabel + '</b>';
    }
  }

  function render() {
    const { store, modules } = CRM;
    store.refreshCold();
    const mod = store.S.module || getCurrentPage();

    if (mod === 'customers' && modules.customers && canModule('customers')) {
      modules.customers.render();
    } else {
      head();
      const pages = {
        overview: modules.overview?.render,
        consult: modules.consult?.render,
        test: modules.testing?.render,
        students: modules.students?.render,
        accounts: modules.accounts?.render,
        config: modules.systemConfig?.render,
        public: modules.publicRegister?.render,
      };
      pages[mod]?.();
    }
    store.persist();
  }

  function syncCustomerUrl() {
    if (getCurrentPage() !== 'customers') return;
    const S = CRM.store.S;
    const params = {};
    if (S.view && S.view !== 'list') params.view = S.view;
    if (S.id && (S.view === 'detail' || S.view === 'edit')) params.id = S.id;
    if (S.dtab && S.view === 'detail' && S.dtab !== 'info') params.dtab = S.dtab;
    if (S.tab && S.view === 'list' && S.tab !== 'all') params.tab = S.tab;
    try {
      history.replaceState(null, '', pageUrl('customers', params));
    } catch {}
  }

  function go(v, extra = {}) {
    const { store } = CRM;
    if (getCurrentPage() !== 'customers') {
      store.persist();
      location.href = pageUrl('customers', {
        view: v !== 'list' ? v : '',
        id: extra.id || '',
        dtab: extra.dtab && extra.dtab !== 'info' ? extra.dtab : '',
        tab: extra.tab && extra.tab !== 'all' ? extra.tab : '',
      });
      return;
    }
    Object.assign(store.S, { module: 'customers', view: v }, extra);
    closeLayer();
    syncCustomerUrl();
    render();
    store.persist();
    scrollTo(0, 0);
  }

  function nav(m, params = {}) {
    const { store } = CRM;
    if (m !== 'public' && !canModule(m)) return;
    if (document.querySelector('#frm') && !store.auth.allowLeave) {
      ask('Rời biểu mẫu? Dữ liệu chưa lưu sẽ bị mất.', () => {
        store.auth.allowLeave = true;
        nav(m, params);
        store.auth.allowLeave = false;
      });
      return;
    }
    closeLayer();
    store.persist();
    if (getCurrentPage() === m && !Object.keys(params).length) {
      store.S.module = m;
      store.S.view = 'list';
      if (m === 'customers') store.S.tab = 'all';
      document.querySelector('.app')?.classList.remove('open');
      syncCustomerUrl();
      render();
      scrollTo(0, 0);
      return;
    }
    location.href = pageUrl(m, params);
  }

  function roleSet(r) {
    const { store } = CRM;
    if (document.querySelector('#frm') && !store.auth.allowLeave) {
      ask('Rời biểu mẫu chưa lưu?', () => {
        store.auth.allowLeave = true;
        roleSet(r);
        store.auth.allowLeave = false;
      });
      return;
    }
    Object.keys(DEFAULT_ME).forEach((k) => (ME[k] = [...DEFAULT_ME[k]]));
    const cur = store.auth.currentUser;
    if (cur && ROLE_CODE[cur.role] === r) {
      ME[r] = [ini(cur.name), cur.name, ROLE_LABEL[r] || cur.role];
    }
    closeLayer();
    store.S.role = r;
    store.saveViewRole(r);
    store.S.tab = 'all';
    store.S.view = 'list';
    store.persist();

    const curPage = getCurrentPage();
    if (curPage === 'public' || canModule(curPage)) {
      store.S.module = curPage;
      syncCustomerUrl();
      render();
    } else {
      location.href = pageUrl(defaultModuleForRole(r));
    }
  }

  CRM.router = {
    canModule,
    head,
    render,
    go,
    nav,
    roleSet,
  };

  /* --- Gắn sự kiện toàn cục trên các trang có App Shell --- */
  function bindGlobalEvents() {
    const { store, modules } = CRM;
    const V = getView();
    const L = getLayer();
    const app = document.querySelector('.app');
    const mq = matchMedia('(max-width:760px)');

    if ($('tg')) {
      $('tg').onclick = () => {
        if (mq.matches) {
          app.classList.toggle('open');
          $('tg').setAttribute('aria-expanded', app.classList.contains('open'));
        } else {
          app.classList.toggle('mini');
          $('tg').setAttribute('aria-expanded', !app.classList.contains('mini'));
        }
      };
    }
    if ($('scrim')) {
      $('scrim').onclick = () => app?.classList.remove('open');
    }

    document.querySelectorAll('.menu [data-module]').forEach((el) => {
      el.onclick = () => nav(el.dataset.module);
      el.onkeydown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          nav(el.dataset.module);
        }
      };
    });

    ['C', 'Q', 'G', 'A'].forEach((code) => {
      const btn = $('r' + code);
      if (btn) btn.onclick = () => roleSet(code);
    });

    if (V && modules.customers) {
      V.addEventListener('click', (e) => {
        const t = e.target.closest('[data-tab],[data-sort],[data-pg],[data-open],[data-edit],[data-peek],[data-recv],[data-opentv]');
        if (!t) return;
        const d = t.dataset;
        if (d.tab) {
          Object.assign(store.S, { tab: d.tab, page: 1, q: '' });
          syncCustomerUrl();
          head();
          modules.customers.vList();
        } else if (d.sort) {
          store.S.sort = [d.sort, store.S.sort[0] === d.sort ? -store.S.sort[1] : 1];
          modules.customers.drawTable();
        } else if (d.pg) {
          store.S.page = +d.pg;
          modules.customers.drawTable();
        } else if (d.open) {
          go('detail', { id: d.open, dtab: 'info' });
        } else if (d.opentv) {
          go('detail', { id: d.opentv, dtab: 'tv' });
        } else if (d.edit) {
          go('edit', { id: d.edit });
        } else if (d.peek) {
          modules.customers.peek(d.peek);
        } else if (d.recv) {
          modules.customers.receive(d.recv);
        }
      });
    }

    if (L) {
      L.addEventListener('input', clearInline);
      L.addEventListener('change', clearInline);
    }
    if (V) {
      V.addEventListener('input', clearInline);
    }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const c = $('confirmLayer');
        if (c) {
          e.preventDefault();
          c.querySelector('[data-no]')?.click();
          return;
        }
        if (L && L.innerHTML) {
          e.preventDefault();
          const b = L.querySelector('#mC');
          if (b) b.click();
          else closeLayer();
        }
      }
    });

    modules.auth?.bindAuthEvents();
  }

  /* --- Khởi chạy ứng dụng theo từng trang --- */
  async function init() {
    const { store, modules, layout } = CRM;
    const page = getCurrentPage();

    store.loadStorage();
    store.seedAdmin();
    store.refreshCold();
    store.persist();

    // 1. Trang cổng gốc index.html -> điều hướng tới đúng trang con
    if (page === 'index') {
      if (location.hash.startsWith('#test=')) {
        location.replace(pageUrl('studentTest', {}, location.hash.slice(1)));
        return;
      }
      const active = modules.auth.getActiveSession();
      if (active) {
        modules.auth.applyLoggedUser(active.account, true);
        location.replace(pageUrl(defaultModuleForRole(store.S.role)));
      } else {
        location.replace(pageUrl('login'));
      }
      return;
    }

    // 2. Trang đăng nhập pages/login.html
    if (page === 'login') {
      const active = modules.auth.getActiveSession();
      if (active) {
        modules.auth.applyLoggedUser(active.account, true);
        location.replace(pageUrl(defaultModuleForRole(store.S.role)));
        return;
      }
      const savedBanner = store.popLoginBanner();
      modules.auth.openLogin(savedBanner?.banner || null, savedBanner?.prefillUser || '');
      const flash = store.popFlashToast();
      if (flash) toast(flash);
      return;
    }

    // 3. Trang cổng làm bài kiểm tra đầu vào cho học sinh pages/student-test.html
    if (page === 'studentTest') {
      if (layout) await layout.mountShell();
      const active = modules.auth.getActiveSession();
      if (active) modules.auth.applyLoggedUser(active.account, true);
      store.S.module = 'studentTest';
      bindGlobalEvents();
      const handleHash = () => {
        if (!modules.testing.hashRoute()) {
          head();
          getView().innerHTML =
            '<div class="card empty">Link kiểm tra đầu vào không hợp lệ hoặc thiếu mã bài.<br><br><button class="btn p" id="backHome">Về hệ thống</button></div>';
          $('backHome').onclick = () => {
            location.href = active ? pageUrl('test') : pageUrl('login');
          };
        }
      };
      window.addEventListener('hashchange', handleHash);
      handleHash();
      return;
    }

    // 4. Các trang nghiệp vụ bên trong hệ thống
    const active = modules.auth.getActiveSession();
    if (!active && page !== 'public') {
      location.replace(pageUrl('login'));
      return;
    }

    if (layout) await layout.mountShell();

    if (active) {
      modules.auth.applyLoggedUser(active.account, true);
    }

    // Kiểm tra quyền truy cập trang hiện tại
    if (page !== 'public' && !canModule(page)) {
      location.replace(pageUrl(defaultModuleForRole(store.S.role)));
      return;
    }

    store.S.module = page;

    // Khôi phục query params trên trang customers.html
    if (page === 'customers') {
      const qs = new URLSearchParams(location.search);
      const qView = qs.get('view');
      const qId = qs.get('id');
      const qDtab = qs.get('dtab');
      const qTab = qs.get('tab');
      if (qView && ['list', 'add', 'edit', 'detail'].includes(qView)) store.S.view = qView;
      if (qId) store.S.id = qId;
      if (qDtab) store.S.dtab = qDtab;
      if (qTab && ['all', 'online'].includes(qTab)) store.S.tab = qTab;
    }

    bindGlobalEvents();

    // Khôi phục sub-page cấu hình khung điểm trên config.html nếu có ?sub=level
    if (page === 'config' && new URLSearchParams(location.search).get('sub') === 'level') {
      head();
      modules.systemConfig.levelConfigPage();
    } else {
      render();
    }

    const flash = store.popFlashToast();
    if (flash) toast(flash);
  }

  init();
})();
