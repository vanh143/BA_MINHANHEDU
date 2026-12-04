/* ==========================================================================
   MODULE AUTH: Đăng nhập, phiên làm việc, kích hoạt, quên mật khẩu,
                hồ sơ cá nhân, đổi mật khẩu và đăng xuất
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { CS, ME, DEFAULT_ME, ROLE_CODE, ROLE_LABEL, STORAGE_KEYS, ICONS } = CRM.cfg;
  const { $, pick, esc, fdt, now, uid, ini, nameValid, pwChecks, pwScore, pageUrl } = CRM.utils;
  const { field, input, alertHtml, toast, modal, closeLayer, errors, cancelDirty } = CRM.ui;

  let loginTimers = [];

  function clearLoginTimers() {
    loginTimers.forEach((t) => clearInterval(t));
    loginTimers = [];
  }

  function setAppLocked(locked) {
    const app = document.querySelector('.app');
    if (!app) return;
    if (locked) {
      app.setAttribute('aria-hidden', 'true');
      app.inert = true;
    } else {
      app.removeAttribute('aria-hidden');
      app.inert = false;
    }
  }

  function closeUserMenu() {
    const um = $('userMenu');
    const ud = $('uDrop');
    const ub = $('uMenuBtn');
    if (!um || !ud || !ub) return;
    um.classList.remove('open');
    ud.hidden = true;
    ub.setAttribute('aria-expanded', 'false');
  }

  function toggleUserMenu() {
    const um = $('userMenu');
    const ud = $('uDrop');
    const ub = $('uMenuBtn');
    if (!um || !ud || !ub) return;
    const open = ud.hidden;
    um.classList.toggle('open', open);
    ud.hidden = !open;
    ub.setAttribute('aria-expanded', String(open));
    if (open) $('uProfile')?.focus();
  }

  function getEffectiveAccount() {
    const { store } = CRM;
    const cur = store.auth.currentUser;
    if (cur && ROLE_CODE[cur.role] === store.S.role) return cur;
    const fallbackId = { C: 'mai.tt', Q: 'linh.nn', G: 'gv.demo', A: 'admin.demo' }[store.S.role];
    return store.accounts.find((a) => a.id === fallbackId) || cur || store.accounts[0];
  }

  function bindPwToggle(btn, inp) {
    if (!btn || !inp) return;
    btn.onclick = () => {
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      btn.innerHTML = show ? ICONS.EYE_ON : ICONS.EYE_OFF;
      btn.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
      btn.setAttribute('aria-pressed', String(show));
      inp.focus();
    };
  }

  function bindCaps(inp, el) {
    if (!inp || !el) return;
    const check = (e) => {
      if (typeof e.getModifierState === 'function') el.hidden = !e.getModifierState('CapsLock');
    };
    inp.addEventListener('keydown', check);
    inp.addEventListener('keyup', check);
    inp.addEventListener('blur', () => {
      el.hidden = true;
    });
  }

  /* --- Session --- */
  function getActiveSession() {
    const { store } = CRM;
    let raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEYS.AUTH_SESSION) || sessionStorage.getItem(STORAGE_KEYS.AUTH_SESSION);
    } catch {}
    if (!raw) return null;
    try {
      const s = JSON.parse(raw);
      if (!s?.id) return null;
      const acc = store.accounts.find((a) => a.id === s.id);
      if (!acc || acc.state !== 'Hoạt động' || !ROLE_CODE[acc.role]) return null;
      store.auth.currentToken = s.token || null;
      return { session: s, account: acc };
    } catch {
      return null;
    }
  }

  function clearActiveSession() {
    const { store } = CRM;
    store.auth.currentUser = null;
    store.auth.currentToken = null;
    store.saveViewRole(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
      sessionStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
    } catch {}
  }

  function saveActiveSession(acc, remember) {
    const { store } = CRM;
    store.auth.currentToken = uid('tok');
    const payload = JSON.stringify({
      id: acc.id,
      role: acc.role,
      token: store.auth.currentToken,
      at: now(),
      remember: !!remember,
    });
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
      sessionStorage.removeItem(STORAGE_KEYS.AUTH_SESSION);
      (remember ? localStorage : sessionStorage).setItem(STORAGE_KEYS.AUTH_SESSION, payload);
      if (remember) localStorage.setItem(STORAGE_KEYS.AUTH_REMEMBER, acc.id);
      else localStorage.removeItem(STORAGE_KEYS.AUTH_REMEMBER);
    } catch {}
  }

  function applyLoggedUser(acc, preserveViewRole = false) {
    const { store } = CRM;
    store.auth.currentUser = acc;
    setAppLocked(false);
    const accCode = ROLE_CODE[acc.role];
    const savedRole = preserveViewRole ? store.getViewRole() : null;
    const code = savedRole || accCode;
    Object.keys(DEFAULT_ME).forEach((k) => (ME[k] = [...DEFAULT_ME[k]]));
    if (accCode) ME[accCode] = [ini(acc.name), acc.name, ROLE_LABEL[accCode] || acc.role];
    store.S.role = code;
    store.saveViewRole(code);
    store.S.tab = 'all';
    store.S.view = 'list';
    store.S.module = code === 'A' ? 'accounts' : code === 'G' ? 'test' : 'customers';
  }

  function redirectToLogin(banner = null, prefillUser = '', flashMsg = '') {
    const { store } = CRM;
    if (banner || prefillUser) store.setLoginBanner(banner, prefillUser);
    if (flashMsg) store.setFlashToast(flashMsg);
    if (document.body?.dataset?.page === 'login') {
      openLogin(banner, prefillUser);
      if (flashMsg) toast(flashMsg);
    } else {
      location.href = pageUrl('login');
    }
  }

  /* --- Modal: Thông tin cá nhân --- */
  function openProfileModal() {
    const { store } = CRM;
    const L = CRM.ui.getLayer();
    closeUserMenu();
    const acc = getEffectiveAccount();
    if (!acc) return;
    const roleCode = ROLE_CODE[acc.role] || store.S.role;
    modal(`<h3>Thông tin cá nhân</h3>
      <div class="prof-banner">
        <div class="av lg" id="pfAv">${esc(ini(acc.name))}</div>
        <div class="prof-banner-tx">
          <b id="pfHeadName">${esc(acc.name)}</b>
          <div class="mut">
            <span class="tag t3">${esc(acc.role)}</span>
            <span class="tag ${acc.state === 'Hoạt động' ? 't5' : 't4'}">${esc(acc.state)}</span>
            <span>@${esc(acc.id)}</span>
          </div>
        </div>
      </div>
      <div class="stack">
        <div class="sec">Thông tin tài khoản</div>
        <div class="g2">
          ${field('pfId', 'Tên đăng nhập', false, input('pfId', acc.id, 'text', 50, 'disabled'))}
          ${field('pfRole', 'Vai trò chính', false, input('pfRole', acc.role, 'text', 50, 'disabled'))}
          ${field('pfExtra', 'Quyền bổ sung', false, input('pfExtra', acc.extra?.length ? acc.extra.join(', ') : 'Không có', 'text', 150, 'disabled'))}
          ${field('pfCreated', 'Ngày tạo tài khoản', false, input('pfCreated', fdt(acc.created), 'text', 50, 'disabled'))}
        </div>
        <div class="sec">Thông tin liên hệ cá nhân</div>
        <div class="g2">
          ${field('pfName', 'Họ và tên', true, input('pfName', acc.name, 'text', 100, 'placeholder="Nhập họ và tên"'))}
          ${field('pfEmail', 'Email', true, input('pfEmail', acc.email || '', 'email', 150, 'placeholder="example@minhanh.edu.vn"'))}
        </div>
        ${field('pfPhone', 'Số điện thoại', false, input('pfPhone', acc.phone || '', 'tel', 10, 'inputmode="numeric" placeholder="VD: 0912345678"'), '10 chữ số, bắt đầu bằng số 0.')}
      </div>
      <div class="row modal-foot">
        <button type="button" class="btn" id="pfGoPw">🔒 Đổi mật khẩu</button>
        <div class="sp"></div>
        <button type="button" class="btn" id="mC">Đóng</button>
        <button type="button" class="btn p" id="mS">Lưu thay đổi</button>
      </div>`);
    L.querySelector('.modal').style.width = '620px';

    $('mC').onclick = cancelDirty(L);
    $('pfGoPw').onclick = () => cancelDirty(L, openChangePasswordModal)();
    $('pfName').addEventListener('input', () => {
      const v = pick('pfName');
      $('pfHeadName').textContent = v || acc.name;
      $('pfAv').textContent = ini(v || acc.name);
    });

    $('mS').onclick = () => {
      const name = pick('pfName');
      const email = pick('pfEmail');
      const phone = pick('pfPhone');
      const ok = errors({
        pfName: !name
          ? 'Vui lòng nhập họ và tên.'
          : !nameValid(name)
          ? 'Họ và tên từ 2–100 ký tự, không chứa số hoặc ký tự đặc biệt.'
          : '',
        pfEmail: !email
          ? 'Vui lòng nhập email.'
          : !/^\S+@\S+\.\S+$/.test(email)
          ? 'Email không đúng định dạng.'
          : store.accounts.some((b) => b !== acc && b.email && b.email.toLowerCase() === email.toLowerCase())
          ? 'Email đã được sử dụng cho tài khoản khác.'
          : '',
        pfPhone: phone && !/^0\d{9}$/.test(phone) ? 'Số điện thoại gồm 10 chữ số bắt đầu bằng 0.' : '',
      });
      if (!ok) return;
      if (name === acc.name && email === (acc.email || '') && phone === (acc.phone || '')) {
        closeLayer();
        toast('Không có thay đổi nào cần lưu');
        return;
      }
      const oldName = acc.name;
      const before = JSON.stringify({ name: acc.name, email: acc.email || '', phone: acc.phone || '' });
      acc.name = name;
      acc.email = email;
      acc.phone = phone;
      if (acc.role === 'CSKH') {
        const idx = CS.indexOf(oldName);
        if (idx >= 0) CS[idx] = name;
        else if (!CS.includes(name)) CS.push(name);
      }
      if (ME[roleCode]) ME[roleCode] = [ini(acc.name), acc.name, ROLE_LABEL[roleCode] || acc.role];
      store.adminLog.unshift({
        at: now(),
        by: acc.name,
        action: 'Cập nhật thông tin cá nhân',
        id: acc.id,
        name: acc.name,
        before,
        after: JSON.stringify({ name, email, phone }),
      });
      store.persist();
      closeLayer();
      CRM.router.head();
      toast('Cập nhật thông tin cá nhân thành công');
    };
  }

  /* --- Modal: Đổi mật khẩu (11 bước, AC 1-2 & Wireframe) --- */
  function openChangePasswordModal() {
    const { store } = CRM;
    const L = CRM.ui.getLayer();
    closeUserMenu();
    const acc = getEffectiveAccount();
    if (!acc) return;
    modal(`<div class="pw-modal">
      <h3>Đổi mật khẩu</h3>
      <p class="sub" style="margin-bottom:14px">Tài khoản: <b>${esc(acc.id)}</b> · ${esc(acc.name)}</p>
      <div id="cpBanner"></div>
      <form id="cpForm" novalidate>
        <div class="lfield">
          <label for="cpOld">Mật khẩu hiện tại <i>*</i></label>
          <div class="linput" id="cpOldW">${ICONS.LOCK}<input id="cpOld" type="password" autocomplete="current-password" maxlength="128" placeholder="Nhập mật khẩu đang sử dụng"><button type="button" class="leye" id="cpOldE" aria-label="Hiện mật khẩu" aria-pressed="false">${ICONS.EYE_OFF}</button></div>
          <div class="lerr" id="e_cpOld" role="alert"></div>
        </div>
        <div class="lfield">
          <label for="cpNew">Mật khẩu mới <i>*</i></label>
          <div class="linput" id="cpNewW">${ICONS.LOCK}<input id="cpNew" type="password" autocomplete="new-password" maxlength="128" placeholder="Nhập mật khẩu mới (tối thiểu 8 ký tự)"><button type="button" class="leye" id="cpNewE" aria-label="Hiện mật khẩu" aria-pressed="false">${ICONS.EYE_OFF}</button></div>
          <div class="lcaps" id="cpCaps" hidden>⚠ Phím Caps Lock đang bật</div>
          <div class="lpw-meter">
            <div class="lpw-bars" id="cpBars"><i></i><i></i><i></i></div>
            <div class="lpw-rules">
              <span id="cprLen">• Tối thiểu 8 ký tự (bắt buộc)</span>
              <span id="cprCase">• Nên gồm chữ hoa và chữ thường</span>
              <span id="cprNum">• Nên có ít nhất 1 chữ số</span>
            </div>
          </div>
          <div class="lerr" id="e_cpNew" role="alert"></div>
        </div>
        <div class="lfield">
          <label for="cpConf">Xác nhận mật khẩu mới <i>*</i></label>
          <div class="linput" id="cpConfW">${ICONS.LOCK}<input id="cpConf" type="password" autocomplete="new-password" maxlength="128" placeholder="Nhập lại mật khẩu mới để xác nhận"><button type="button" class="leye" id="cpConfE" aria-label="Hiện mật khẩu" aria-pressed="false">${ICONS.EYE_OFF}</button></div>
          <div class="lerr" id="e_cpConf" role="alert"></div>
        </div>
        <div class="row modal-foot">
          <div class="sp"></div>
          <button type="button" class="btn" id="mC">Hủy</button>
          <button type="submit" class="btn p" id="mS">Lưu thay đổi</button>
        </div>
      </form>
    </div>`);
    L.querySelector('.modal').style.width = '480px';

    const oldI = $('cpOld');
    const newI = $('cpNew');
    const confI = $('cpConf');
    const caps = $('cpCaps');
    bindPwToggle($('cpOldE'), oldI);
    bindPwToggle($('cpNewE'), newI);
    bindPwToggle($('cpConfE'), confI);
    bindCaps(oldI, caps);
    bindCaps(newI, caps);
    bindCaps(confI, caps);
    $('mC').onclick = cancelDirty(L);

    const updStrength = () => {
      const c = pwChecks(newI.value);
      const sc = pwScore(newI.value);
      $('cpBars').className = 'lpw-bars' + (sc ? ' s' + sc : '');
      $('cprLen').className = c.len ? 'ok' : '';
      $('cprLen').textContent = (c.len ? '✓ ' : '• ') + 'Tối thiểu 8 ký tự (bắt buộc)';
      $('cprCase').className = c.case ? 'ok' : '';
      $('cprCase').textContent = (c.case ? '✓ ' : '• ') + 'Nên gồm chữ hoa và chữ thường';
      $('cprNum').className = c.num ? 'ok' : '';
      $('cprNum').textContent = (c.num ? '✓ ' : '• ') + 'Nên có ít nhất 1 chữ số';
    };

    const clr = (id) => {
      $(id + 'W')?.classList.remove('bad');
      const e = $('e_' + id);
      if (e) e.textContent = '';
      $('cpBanner').innerHTML = '';
    };
    oldI.addEventListener('input', () => clr('cpOld'));
    newI.addEventListener('input', () => {
      updStrength();
      clr('cpNew');
    });
    confI.addEventListener('input', () => clr('cpConf'));

    $('cpForm').onsubmit = (e) => {
      e.preventDefault();
      const curPw = acc.password || '12345678';
      const vOld = oldI.value;
      const vNew = newI.value;
      const vConf = confI.value;
      let eOld = '';
      let eNew = '';
      let eConf = '';

      /* Bước 5-6: Kiểm tra dữ liệu đầu vào */
      if (!vOld) eOld = 'Vui lòng nhập mật khẩu hiện tại.';
      if (!vNew) eNew = 'Vui lòng nhập mật khẩu mới.';
      else if (vNew.length < 8) eNew = 'Mật khẩu mới phải có tối thiểu 8 ký tự.';
      if (!vConf) eConf = 'Vui lòng xác nhận mật khẩu mới.';
      else if (vConf !== vNew) eConf = 'Xác nhận mật khẩu mới không khớp.';

      $('e_cpOld').textContent = eOld;
      $('cpOldW').classList.toggle('bad', !!eOld);
      $('e_cpNew').textContent = eNew;
      $('cpNewW').classList.toggle('bad', !!eNew);
      $('e_cpConf').textContent = eConf;
      $('cpConfW').classList.toggle('bad', !!eConf);
      if (eOld || eNew || eConf) {
        (eOld ? oldI : eNew ? newI : confI).focus();
        return;
      }

      /* Bước 7-8: Xác thực mật khẩu hiện tại -> nếu sai hiển thị Toast lỗi */
      if (vOld !== curPw) {
        const msg = 'Mật khẩu hiện tại không chính xác.';
        $('e_cpOld').textContent = msg;
        $('cpOldW').classList.add('bad');
        toast(msg, 'err');
        oldI.select();
        oldI.focus();
        return;
      }

      /* Kiểm tra mật khẩu mới không trùng mật khẩu hiện tại */
      if (vNew === curPw) {
        const msg = 'Mật khẩu mới không được trùng với mật khẩu hiện tại.';
        $('e_cpNew').textContent = msg;
        $('cpNewW').classList.add('bad');
        toast(msg, 'err');
        newI.focus();
        return;
      }

      /* Bước 9-11: Cập nhật mật khẩu mới & hiển thị Toast thành công */
      acc.password = vNew;
      store.adminLog.unshift({
        at: now(),
        by: acc.name,
        action: 'Đổi mật khẩu cá nhân',
        id: acc.id,
        name: acc.name,
        before: '',
        after: 'Đã cập nhật mật khẩu',
      });
      store.persist();
      closeLayer();
      toast('Đổi mật khẩu thành công.', 'ok');
    };
    setTimeout(() => oldI.focus(), 40);
  }

  /* --- Quy trình Đăng xuất --- */
  function confirmLogout() {
    if (document.querySelector('.login')) return;
    const { store } = CRM;
    const L = CRM.ui.getLayer();
    closeUserMenu();
    const prevFocus = document.activeElement;
    modal(`<div class="logout-dlg-head">
        <div class="logout-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 16l-4-4 4-4"/><path d="M6 12h10"/></svg></div>
        <h3>Xác nhận đăng xuất</h3>
      </div>
      <p class="logout-msg">Bạn có chắc chắn muốn đăng xuất?</p>
      <p class="logout-sub">Phiên đăng nhập hiện tại sẽ bị hủy để đảm bảo bảo mật và ngăn truy cập trái phép.</p>
      <div class="row modal-foot"><div class="sp"></div><button type="button" class="btn" id="mNo">Hủy</button><button type="button" class="btn p" id="mYes">Đồng ý</button></div>`);
    const dlg = L.querySelector('.modal');
    if (dlg) {
      dlg.setAttribute('role', 'alertdialog');
      dlg.style.maxWidth = '420px';
    }
    const cancelLogout = () => {
      closeLayer();
      if (prevFocus?.isConnected) prevFocus.focus();
    };
    $('mNo').onclick = cancelLogout;
    L.querySelector('.ov')?.addEventListener('click', (e) => {
      if (e.target === L.querySelector('.ov')) cancelLogout();
    });
    $('mNo').focus();
    $('mYes').onclick = () => {
      const prevUser = store.auth.currentUser;
      closeLayer();
      closeUserMenu();
      document.querySelector('.app')?.classList.remove('open');
      clearActiveSession();
      if (location.hash) history.replaceState(null, '', location.href.split('#')[0]);
      if (prevUser) {
        store.adminLog.unshift({
          at: now(),
          by: prevUser.name,
          action: 'Đăng xuất hệ thống',
          id: prevUser.id,
          name: prevUser.name,
          before: 'Đang đăng nhập',
          after: 'Đã hủy phiên',
        });
        store.persist();
      }
      redirectToLogin({ type: 'ok', msg: 'Đăng xuất thành công.' }, '', 'Đăng xuất thành công');
    };
  }

  /* --- Màn hình Đăng nhập / Kích hoạt / Quên mật khẩu --- */
  function openLogin(banner = null, prefillUser = '') {
    const { store } = CRM;
    clearLoginTimers();
    closeUserMenu();
    setAppLocked(true);
    document.querySelectorAll('.login').forEach((el) => el.remove());

    let remembered = '';
    try {
      remembered = localStorage.getItem(STORAGE_KEYS.AUTH_REMEMBER) || '';
    } catch {}
    const initialUser = prefillUser || remembered || '';
    const initialRemember = !!remembered;

    const d = document.createElement('div');
    d.className = 'login';
    d.setAttribute('role', 'main');
    d.innerHTML = `<div class="login-shell">
      <section class="login-hero" aria-label="Giới thiệu thương hiệu">
        <div>
          <div class="login-brand">
            ${ICONS.LOGIN_BRAND}
            <div class="login-brand-tx">Minh Anh<span>Education</span></div>
          </div>
          <div class="login-copy">
            <h1>Cùng Minh Anh<br>kiến tạo tương lai</h1>
            <p>Học tốt hơn – Phát triển hơn – Thành công hơn</p>
          </div>
        </div>
        <div class="login-art">${ICONS.LOGIN_ART}</div>
      </section>
      <section class="lcard" id="lCard"></section>
    </div>`;
    document.body.appendChild(d);

    const card = d.querySelector('#lCard');

    function renderSignIn(statusBanner = banner, userVal = initialUser, remVal = initialRemember) {
      clearLoginTimers();
      card.innerHTML = `
        <div class="lcard-head">
          <h2>Đăng nhập hệ thống</h2>
          <div class="lcard-sub">${esc(store.config.centre)}</div>
        </div>
        <div id="lBanner">${statusBanner ? alertHtml(statusBanner.type, statusBanner.msg) : ''}</div>
        <form id="lForm" novalidate>
          <div class="lfield">
            <label for="lu">Tên đăng nhập <i>*</i></label>
            <div class="linput" id="luWrap">
              ${ICONS.USER}
              <input id="lu" name="username" type="text" autocomplete="username" maxlength="100" placeholder="Nhập tên đăng nhập" value="${esc(userVal)}" aria-describedby="e_lu">
            </div>
            <div class="lerr" id="e_lu" role="alert"></div>
          </div>
          <div class="lfield">
            <label for="lp">Mật khẩu <i>*</i></label>
            <div class="linput" id="lpWrap">
              ${ICONS.LOCK}
              <input id="lp" name="password" type="password" autocomplete="current-password" maxlength="128" placeholder="Nhập mật khẩu" aria-describedby="e_lp">
              <button type="button" class="leye" id="lpEye" aria-label="Hiện mật khẩu" aria-pressed="false">${ICONS.EYE_OFF}</button>
            </div>
            <div class="lcaps" id="lCaps" hidden>⚠ Phím Caps Lock đang bật</div>
            <div class="lerr" id="e_lp" role="alert"></div>
          </div>
          <div class="lopts">
            <label class="lchk"><input type="checkbox" id="lRem" ${remVal ? 'checked' : ''}><span>Ghi nhớ đăng nhập</span></label>
            <button type="button" class="lforgot" id="lForgot">Quên mật khẩu?</button>
          </div>
          <button type="submit" class="lsubmit" id="lSub">Đăng nhập</button>
        </form>
        <details class="ldemo">
          <summary>Tài khoản trải nghiệm nhanh (Demo) ▾</summary>
          <div class="ldemo-grid">
            <button type="button" class="ldemo-btn" data-demo="mai.tt"><b>CSKH · Trịnh Tuyết Mai</b><span>mai.tt</span></button>
            <button type="button" class="ldemo-btn" data-demo="linh.nn"><b>Quản lý · Nguyễn Nhật Linh</b><span>linh.nn</span></button>
            <button type="button" class="ldemo-btn" data-demo="gv.demo"><b>Giáo viên · Nguyễn Phương Linh</b><span>gv.demo</span></button>
            <button type="button" class="ldemo-btn" data-demo="admin.demo"><b>Admin · Quản trị viên</b><span>admin.demo</span></button>
          </div>
          <div class="ldemo-note">Mật khẩu mặc định: <b>12345678</b></div>
        </details>`;

      const form = card.querySelector('#lForm');
      const lu = card.querySelector('#lu');
      const lp = card.querySelector('#lp');
      const luWrap = card.querySelector('#luWrap');
      const lpWrap = card.querySelector('#lpWrap');
      const eLu = card.querySelector('#e_lu');
      const eLp = card.querySelector('#e_lp');
      const lBanner = card.querySelector('#lBanner');
      const lSub = card.querySelector('#lSub');
      const lRem = card.querySelector('#lRem');

      bindPwToggle(card.querySelector('#lpEye'), lp);
      bindCaps(lp, card.querySelector('#lCaps'));

      lu.addEventListener('input', () => {
        luWrap.classList.remove('bad');
        lu.removeAttribute('aria-invalid');
        eLu.textContent = '';
      });
      lp.addEventListener('input', () => {
        lpWrap.classList.remove('bad');
        lp.removeAttribute('aria-invalid');
        eLp.textContent = '';
      });
      card.querySelector('#lForgot').onclick = () => renderForgot(lu.value.trim());
      card.querySelectorAll('[data-demo]').forEach((b) => {
        b.onclick = () => {
          lu.value = b.dataset.demo;
          lp.value = '12345678';
          luWrap.classList.remove('bad');
          lpWrap.classList.remove('bad');
          eLu.textContent = '';
          eLp.textContent = '';
          lBanner.innerHTML = '';
          lp.focus();
        };
      });

      form.onsubmit = (e) => {
        e.preventDefault();
        const u = lu.value.trim();
        const p = lp.value;
        lu.value = u;
        let errU = '';
        let errP = '';
        if (!u) errU = 'Vui lòng nhập tên đăng nhập.';
        else if (!/^[-a-zA-Z0-9._@]{4,100}$/.test(u))
          errU = 'Tên đăng nhập phải từ 4–100 ký tự, không dấu và không chứa khoảng trắng.';
        if (!p) errP = 'Vui lòng nhập mật khẩu.';
        else if (p.length < 6) errP = 'Mật khẩu phải có ít nhất 6 ký tự.';

        eLu.textContent = errU;
        luWrap.classList.toggle('bad', !!errU);
        lu.setAttribute('aria-invalid', errU ? 'true' : 'false');
        eLp.textContent = errP;
        lpWrap.classList.toggle('bad', !!errP);
        lp.setAttribute('aria-invalid', errP ? 'true' : 'false');
        if (errU || errP) {
          (errU ? lu : lp).focus();
          return;
        }

        lSub.disabled = true;
        lSub.innerHTML = '<span class="lspin" aria-hidden="true"></span> Đang xác thực...';
        lBanner.innerHTML = '';

        setTimeout(() => {
          const acc = store.findAccount(u);
          if (!acc || (acc.password || '12345678') !== p) {
            lSub.disabled = false;
            lSub.textContent = 'Đăng nhập';
            lBanner.innerHTML = alertHtml('err', 'Tên đăng nhập hoặc mật khẩu không chính xác.');
            lpWrap.classList.add('bad');
            lp.select();
            lp.focus();
            return;
          }
          if (acc.state === 'Đã khóa') {
            lSub.disabled = false;
            lSub.textContent = 'Đăng nhập';
            lBanner.innerHTML = alertHtml('err', 'Tài khoản này đã bị <b>khóa</b>. Vui lòng liên hệ Quản trị viên để được mở khóa.');
            return;
          }
          if (acc.state === 'Chưa kích hoạt') {
            lSub.disabled = false;
            lSub.textContent = 'Đăng nhập';
            lBanner.innerHTML = alertHtml(
              'warn',
              'Tài khoản <b>' +
                esc(acc.id) +
                '</b> chưa được kích hoạt. Vui lòng kích hoạt và đặt mật khẩu mới cho lần đăng nhập đầu tiên.<div style="margin-top:8px"><button type="button" class="btn sm p" id="lActNow">Kích hoạt ngay</button></div>'
            );
            card.querySelector('#lActNow').onclick = () => renderActivate(acc);
            return;
          }
          if (acc.role === 'Học sinh') {
            lSub.disabled = false;
            lSub.textContent = 'Đăng nhập';
            lBanner.innerHTML = alertHtml(
              'warn',
              'Tài khoản học sinh không đăng nhập tại cổng quản trị nội bộ. Vui lòng truy cập bằng link bài kiểm tra đầu vào do CSKH gửi.'
            );
            return;
          }
          if (!ROLE_CODE[acc.role]) {
            lSub.disabled = false;
            lSub.textContent = 'Đăng nhập';
            lBanner.innerHTML = alertHtml(
              'warn',
              `Vai trò <b>${esc(acc.role)}</b> chưa được cấp giao diện tác nghiệp trong phiên bản hiện tại. Vui lòng liên hệ Quản trị viên.`
            );
            return;
          }

          saveActiveSession(acc, lRem.checked);
          applyLoggedUser(acc, false);
          store.adminLog.unshift({
            at: now(),
            by: acc.name,
            action: 'Đăng nhập hệ thống',
            id: acc.id,
            name: acc.name,
            before: '',
            after: acc.role,
          });
          store.persist();
          clearLoginTimers();
          store.setFlashToast('Đăng nhập thành công · Xin chào ' + acc.name);
          const homeMod = store.S.role === 'A' ? 'accounts' : store.S.role === 'G' ? 'test' : 'customers';
          location.href = pageUrl(homeMod);
        }, 280);
      };

      setTimeout(() => {
        if (lu.value) lp.focus();
        else lu.focus();
      }, 40);
    }

    function renderActivate(acc) {
      clearLoginTimers();
      card.innerHTML = `
        <button type="button" class="lback" id="lBack">← Quay lại đăng nhập</button>
        <div class="lcard-head" style="margin-bottom:20px">
          <h2>Kích hoạt tài khoản</h2>
          <div class="lcard-sub">Đặt mật khẩu mới cho <b>${esc(acc.id)}</b> (${esc(acc.name)})</div>
        </div>
        <div id="aBanner"></div>
        <form id="aForm" novalidate>
          <div class="lfield">
            <label for="ap1">Mật khẩu mới <i>*</i></label>
            <div class="linput" id="ap1W">${ICONS.LOCK}<input id="ap1" type="password" autocomplete="new-password" placeholder="Tối thiểu 8 ký tự"><button type="button" class="leye" id="ap1E" aria-label="Hiện mật khẩu">${ICONS.EYE_OFF}</button></div>
            <div class="lpw-meter"><div class="lpw-bars" id="aBars"><i></i><i></i><i></i></div><div class="lpw-rules" id="aRules"><span id="arLen">• Tối thiểu 8 ký tự</span><span id="arCase">• Gồm chữ hoa và chữ thường</span><span id="arNum">• Có ít nhất 1 chữ số</span></div></div>
            <div class="lerr" id="e_ap1"></div>
          </div>
          <div class="lfield">
            <label for="ap2">Xác nhận mật khẩu mới <i>*</i></label>
            <div class="linput" id="ap2W">${ICONS.LOCK}<input id="ap2" type="password" autocomplete="new-password" placeholder="Nhập lại mật khẩu mới"><button type="button" class="leye" id="ap2E" aria-label="Hiện mật khẩu">${ICONS.EYE_OFF}</button></div>
            <div class="lerr" id="e_ap2"></div>
          </div>
          <button type="submit" class="lsubmit">Kích hoạt &amp; đăng nhập</button>
        </form>`;
      card.querySelector('#lBack').onclick = () => renderSignIn(null, acc.id);
      const p1 = card.querySelector('#ap1');
      const p2 = card.querySelector('#ap2');
      bindPwToggle(card.querySelector('#ap1E'), p1);
      bindPwToggle(card.querySelector('#ap2E'), p2);

      const updStrength = () => {
        const c = pwChecks(p1.value);
        const sc = pwScore(p1.value);
        card.querySelector('#aBars').className = 'lpw-bars' + (sc ? ' s' + sc : '');
        card.querySelector('#arLen').className = c.len ? 'ok' : '';
        card.querySelector('#arLen').textContent = (c.len ? '✓ ' : '• ') + 'Tối thiểu 8 ký tự';
        card.querySelector('#arCase').className = c.case ? 'ok' : '';
        card.querySelector('#arCase').textContent = (c.case ? '✓ ' : '• ') + 'Gồm chữ hoa và chữ thường';
        card.querySelector('#arNum').className = c.num ? 'ok' : '';
        card.querySelector('#arNum').textContent = (c.num ? '✓ ' : '• ') + 'Có ít nhất 1 chữ số';
      };

      p1.addEventListener('input', () => {
        updStrength();
        card.querySelector('#ap1W').classList.remove('bad');
        card.querySelector('#e_ap1').textContent = '';
      });
      p2.addEventListener('input', () => {
        card.querySelector('#ap2W').classList.remove('bad');
        card.querySelector('#e_ap2').textContent = '';
      });

      card.querySelector('#aForm').onsubmit = (e) => {
        e.preventDefault();
        const v1 = p1.value;
        const v2 = p2.value;
        const c = pwChecks(v1);
        let e1 = '';
        let e2 = '';
        if (!v1) e1 = 'Vui lòng nhập mật khẩu mới.';
        else if (!c.len || !c.case || !c.num) e1 = 'Mật khẩu phải đủ 8 ký tự, gồm chữ hoa, chữ thường và chữ số.';
        if (!v2) e2 = 'Vui lòng xác nhận mật khẩu mới.';
        else if (v1 !== v2) e2 = 'Mật khẩu xác nhận không khớp.';
        card.querySelector('#e_ap1').textContent = e1;
        card.querySelector('#ap1W').classList.toggle('bad', !!e1);
        card.querySelector('#e_ap2').textContent = e2;
        card.querySelector('#ap2W').classList.toggle('bad', !!e2);
        if (e1 || e2) {
          (e1 ? p1 : p2).focus();
          return;
        }
        acc.password = v1;
        acc.state = 'Hoạt động';
        store.adminLog.unshift({
          at: now(),
          by: acc.name,
          action: 'Kích hoạt tài khoản lần đầu',
          id: acc.id,
          name: acc.name,
          before: 'Chưa kích hoạt',
          after: 'Hoạt động',
        });
        store.persist();
        renderSignIn({ type: 'ok', msg: `Kích hoạt tài khoản <b>${esc(acc.id)}</b> thành công! Vui lòng đăng nhập bằng mật khẩu mới.` }, acc.id);
      };
      setTimeout(() => p1.focus(), 40);
    }

    function renderForgot(seedUser = '') {
      clearLoginTimers();
      const OTP_TTL_MS = 5 * 60 * 1000; // Mã OTP có hiệu lực trong 5 phút
      const RESEND_COOLDOWN_MS = 60 * 1000; // Nút Gửi lại mã kích hoạt sau 60 giây
      let step = 1;
      let targetAcc = null;
      let otpCode = '';
      let otpExpire = 0;
      let resendAt = 0;

      function generateOtp() {
        otpCode = String(Math.floor(100000 + Math.random() * 900000));
        otpExpire = Date.now() + OTP_TTL_MS;
        resendAt = Date.now() + RESEND_COOLDOWN_MS;
      }

      function drawStep() {
        clearLoginTimers();
        if (step === 1) {
          /* Bước 2-6: Màn hình yêu cầu khôi phục mật khẩu */
          card.innerHTML = `
            <button type="button" class="lback" id="fBack">← Quay lại đăng nhập</button>
            <div class="lcard-head" style="margin-bottom:22px">
              <h2>Khôi phục mật khẩu</h2>
              <div class="lcard-sub">Nhập Email hoặc Tên đăng nhập đã đăng ký để nhận mã xác nhận</div>
            </div>
            <form id="fForm1" novalidate>
              <div class="lfield">
                <label for="fu">Email / Tên đăng nhập <i>*</i></label>
                <div class="linput" id="fuW">${ICONS.USER}<input id="fu" type="text" maxlength="120" placeholder="VD: mai.tt hoặc mai.tt@example.test" value="${esc(seedUser)}" autocomplete="username"></div>
                <div class="lerr" id="e_fu" role="alert"></div>
              </div>
              <button type="submit" class="lsubmit" id="fSendBtn">Gửi mã xác nhận</button>
            </form>`;

          const fu = card.querySelector('#fu');
          const fuW = card.querySelector('#fuW');
          const eFu = card.querySelector('#e_fu');

          card.querySelector('#fBack').onclick = () => renderSignIn(null, fu.value.trim());
          fu.addEventListener('input', () => {
            fuW.classList.remove('bad');
            eFu.textContent = '';
          });

          card.querySelector('#fForm1').onsubmit = (e) => {
            e.preventDefault();
            const v = fu.value.trim();
            fu.value = v;

            /* Bước 5-6: Kiểm tra dữ liệu & sự tồn tại của tài khoản -> hiển thị lỗi dạng Toast */
            if (!v) {
              const msg = 'Vui lòng nhập Email hoặc Tên đăng nhập.';
              eFu.textContent = msg;
              fuW.classList.add('bad');
              toast(msg, 'err');
              fu.focus();
              return;
            }
            const acc = store.findAccount(v);
            if (!acc) {
              const msg = 'Tài khoản hoặc email không tồn tại trong hệ thống.';
              eFu.textContent = msg;
              fuW.classList.add('bad');
              toast(msg, 'err');
              fu.focus();
              return;
            }
            if (acc.state === 'Đã khóa') {
              const msg = 'Tài khoản này đang bị khóa. Vui lòng liên hệ Quản trị viên.';
              eFu.textContent = msg;
              fuW.classList.add('bad');
              toast(msg, 'err');
              fu.focus();
              return;
            }

            /* Bước 7: Tạo OTP 6 chữ số (hiệu lực 5 phút), gửi về Email đăng ký & chuyển màn hình nhập OTP + mật khẩu mới */
            targetAcc = acc;
            generateOtp();
            toast('Mã xác nhận đã được gửi đến email của bạn.', 'ok');
            step = 2;
            drawStep();
          };
          setTimeout(() => fu.focus(), 40);
        } else {
          /* Bước 7-13: Màn hình nhập mã xác nhận (OTP) và đặt lại mật khẩu mới */
          const targetEmail = targetAcc.email || 'email đã đăng ký';
          card.innerHTML = `
            <button type="button" class="lback" id="fBack">← Quay lại bước trước</button>
            <div class="lcard-head" style="margin-bottom:18px">
              <h2>Đặt lại mật khẩu</h2>
              <div class="lcard-sub">Mã xác nhận đã gửi tới <b>${esc(targetEmail)}</b></div>
            </div>
            <div id="fBanner">${alertHtml('info', `Mã OTP (mô phỏng Email): <b style="letter-spacing:2px;font-size:15px">${otpCode}</b> · Hiệu lực còn <b id="otpCd">05:00</b>.`)}</div>
            <form id="fForm2" novalidate>
              <div class="lfield">
                <label for="fOtp">Mã xác nhận (OTP) <i>*</i></label>
                <div class="linput" id="fOtpW">${ICONS.KEY}<input id="fOtp" type="text" inputmode="numeric" maxlength="6" placeholder="Nhập 6 chữ số OTP" autocomplete="one-time-code"><button type="button" class="lforgot" id="fResend" disabled style="padding:0 12px;font-size:12.5px;white-space:nowrap">Gửi lại mã (60s)</button></div>
                <div class="lerr" id="e_fOtp" role="alert"></div>
              </div>
              <div class="lfield">
                <label for="fp1">Mật khẩu mới <i>*</i></label>
                <div class="linput" id="fp1W">${ICONS.LOCK}<input id="fp1" type="password" autocomplete="new-password" maxlength="128" placeholder="Tối thiểu 8 ký tự"><button type="button" class="leye" id="fp1E" aria-label="Hiện mật khẩu" aria-pressed="false">${ICONS.EYE_OFF}</button></div>
                <div class="lcaps" id="fpCaps" hidden>⚠ Phím Caps Lock đang bật</div>
                <div class="lpw-meter"><div class="lpw-bars" id="fBars"><i></i><i></i><i></i></div><div class="lpw-rules"><span id="frLen">• Tối thiểu 8 ký tự (bắt buộc)</span><span id="frCase">• Nên gồm chữ hoa và chữ thường</span><span id="frNum">• Nên có ít nhất 1 chữ số</span></div></div>
                <div class="lerr" id="e_fp1" role="alert"></div>
              </div>
              <div class="lfield">
                <label for="fp2">Xác nhận mật khẩu mới <i>*</i></label>
                <div class="linput" id="fp2W">${ICONS.LOCK}<input id="fp2" type="password" autocomplete="new-password" maxlength="128" placeholder="Nhập lại mật khẩu mới"><button type="button" class="leye" id="fp2E" aria-label="Hiện mật khẩu" aria-pressed="false">${ICONS.EYE_OFF}</button></div>
                <div class="lerr" id="e_fp2" role="alert"></div>
              </div>
              <button type="submit" class="lsubmit" id="fConfirmBtn">Xác nhận</button>
            </form>`;

          const fOtp = card.querySelector('#fOtp');
          const fp1 = card.querySelector('#fp1');
          const fp2 = card.querySelector('#fp2');
          const fResend = card.querySelector('#fResend');

          bindPwToggle(card.querySelector('#fp1E'), fp1);
          bindPwToggle(card.querySelector('#fp2E'), fp2);
          bindCaps(fp1, card.querySelector('#fpCaps'));
          bindCaps(fp2, card.querySelector('#fpCaps'));

          const tickTimers = () => {
            const nowMs = Date.now();
            const otpRem = Math.max(0, Math.ceil((otpExpire - nowMs) / 1000));
            const cdEl = card.querySelector('#otpCd');
            if (cdEl) {
              if (otpRem > 0) {
                cdEl.textContent = String(Math.floor(otpRem / 60)).padStart(2, '0') + ':' + String(otpRem % 60).padStart(2, '0');
                cdEl.style.color = '';
              } else {
                cdEl.textContent = 'Đã hết hạn';
                cdEl.style.color = 'var(--red)';
              }
            }

            const resendRem = Math.max(0, Math.ceil((resendAt - nowMs) / 1000));
            if (fResend) {
              if (resendRem > 0) {
                fResend.disabled = true;
                fResend.textContent = `Gửi lại mã (${resendRem}s)`;
              } else {
                fResend.disabled = false;
                fResend.textContent = 'Gửi lại mã';
              }
            }
          };

          tickTimers();
          loginTimers.push(setInterval(tickTimers, 1000));

          card.querySelector('#fBack').onclick = () => {
            step = 1;
            seedUser = targetAcc.id;
            drawStep();
          };

          fResend.onclick = () => {
            if (Date.now() < resendAt) return;
            generateOtp();
            card.querySelector('#fBanner').innerHTML = alertHtml(
              'info',
              `Mã OTP mới (mô phỏng Email): <b style="letter-spacing:2px;font-size:15px">${otpCode}</b> · Hiệu lực còn <b id="otpCd">05:00</b>.`
            );
            tickTimers();
            fOtp.value = '';
            card.querySelector('#fOtpW').classList.remove('bad');
            card.querySelector('#e_fOtp').textContent = '';
            toast('Mã xác nhận đã được gửi đến email của bạn.', 'ok');
            fOtp.focus();
          };

          const updStrength = () => {
            const c = pwChecks(fp1.value);
            const sc = pwScore(fp1.value);
            card.querySelector('#fBars').className = 'lpw-bars' + (sc ? ' s' + sc : '');
            card.querySelector('#frLen').className = c.len ? 'ok' : '';
            card.querySelector('#frLen').textContent = (c.len ? '✓ ' : '• ') + 'Tối thiểu 8 ký tự (bắt buộc)';
            card.querySelector('#frCase').className = c.case ? 'ok' : '';
            card.querySelector('#frCase').textContent = (c.case ? '✓ ' : '• ') + 'Nên gồm chữ hoa và chữ thường';
            card.querySelector('#frNum').className = c.num ? 'ok' : '';
            card.querySelector('#frNum').textContent = (c.num ? '✓ ' : '• ') + 'Nên có ít nhất 1 chữ số';
          };

          fOtp.addEventListener('input', () => {
            fOtp.value = fOtp.value.replace(/\D/g, '');
            card.querySelector('#fOtpW').classList.remove('bad');
            card.querySelector('#e_fOtp').textContent = '';
          });
          fp1.addEventListener('input', () => {
            updStrength();
            card.querySelector('#fp1W').classList.remove('bad');
            card.querySelector('#e_fp1').textContent = '';
          });
          fp2.addEventListener('input', () => {
            card.querySelector('#fp2W').classList.remove('bad');
            card.querySelector('#e_fp2').textContent = '';
          });

          card.querySelector('#fForm2').onsubmit = (e) => {
            e.preventDefault();
            const code = fOtp.value.trim();
            const v1 = fp1.value;
            const v2 = fp2.value;
            let eo = '';
            let e1 = '';
            let e2 = '';

            /* Bước 10-11: Kiểm tra mã OTP và mật khẩu mới -> lỗi hiển thị dạng Toast */
            if (!code || code.length !== 6 || Date.now() > otpExpire || code !== otpCode) {
              eo = 'Mã xác nhận không hợp lệ hoặc đã hết hạn.';
            }
            if (!v1) {
              e1 = 'Vui lòng nhập mật khẩu mới.';
            } else if (v1.length < 8) {
              e1 = 'Mật khẩu mới phải có tối thiểu 8 ký tự.';
            }
            if (!v2) {
              e2 = 'Vui lòng xác nhận mật khẩu mới.';
            } else if (v1 !== v2) {
              e2 = 'Xác nhận mật khẩu mới không khớp.';
            }

            card.querySelector('#e_fOtp').textContent = eo;
            card.querySelector('#fOtpW').classList.toggle('bad', !!eo);
            card.querySelector('#e_fp1').textContent = e1;
            card.querySelector('#fp1W').classList.toggle('bad', !!e1);
            card.querySelector('#e_fp2').textContent = e2;
            card.querySelector('#fp2W').classList.toggle('bad', !!e2);

            if (eo || e1 || e2) {
              const firstErr = eo || e1 || e2;
              toast(firstErr, 'err');
              (eo ? fOtp : e1 ? fp1 : fp2).focus();
              return;
            }

            /* Bước 12-14: Cập nhật mật khẩu mới -> Toast thành công -> điều hướng về màn hình đăng nhập */
            targetAcc.password = v1;
            store.adminLog.unshift({
              at: now(),
              by: targetAcc.name,
              action: 'Khôi phục mật khẩu (Quên mật khẩu)',
              id: targetAcc.id,
              name: targetAcc.name,
              before: '',
              after: 'Đã cập nhật mật khẩu',
            });
            store.persist();
            clearLoginTimers();
            renderSignIn({ type: 'ok', msg: 'Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.' }, targetAcc.id);
            toast('Đặt lại mật khẩu thành công.', 'ok');
          };
          setTimeout(() => fOtp.focus(), 40);
        }
      }
      drawStep();
    }

    d.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && card.querySelector('.lback')) {
        e.preventDefault();
        card.querySelector('.lback').click();
      }
    });
    renderSignIn();
  }

  function bindAuthEvents() {
    $('uMenuBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleUserMenu();
    });
    $('uProfile')?.addEventListener('click', () => openProfileModal());
    $('uChangePw')?.addEventListener('click', () => openChangePasswordModal());
    $('uLogout')?.addEventListener('click', () => {
      closeUserMenu();
      confirmLogout();
    });
    $('bOut')?.addEventListener('click', () => confirmLogout());
    document.querySelector('.side .me')?.addEventListener('click', () => openProfileModal());
    document.addEventListener('click', (e) => {
      if (!$('userMenu')?.contains(e.target)) closeUserMenu();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !$('uDrop')?.hidden) {
        e.preventDefault();
        closeUserMenu();
        $('uMenuBtn')?.focus();
      }
    });
    window.addEventListener('storage', (e) => {
      const page = document.body?.dataset?.page;
      if (e.key === STORAGE_KEYS.AUTH_SESSION && !e.newValue && page !== 'login' && page !== 'studentTest' && !location.hash.startsWith('#test=')) {
        clearActiveSession();
        closeLayer();
        closeUserMenu();
        redirectToLogin({ type: 'info', msg: 'Phiên đăng nhập đã kết thúc từ một tab khác. Vui lòng đăng nhập lại.' });
      }
    });
  }

  CRM.modules.auth = {
    setAppLocked,
    closeUserMenu,
    toggleUserMenu,
    getEffectiveAccount,
    getActiveSession,
    clearActiveSession,
    saveActiveSession,
    applyLoggedUser,
    openProfileModal,
    openChangePasswordModal,
    confirmLogout,
    openLogin,
    redirectToLogin,
    bindAuthEvents,
  };
})();
