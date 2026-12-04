/* ==========================================================================
   MODULE ACCOUNTS: Quản lý tài khoản nhân sự & học sinh (Admin)
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { ACC_ROLES, ROLE_MATRIX, ICONS } = CRM.cfg;
  const { $, pick, esc, norm, digits, fdt, now, nameValid } = CRM.utils;
  const { title, options, field, input, area, dl, footer, toast, modal, closeLayer, errors, ask, cancelDirty, getView, getLayer } = CRM.ui;

  const ROLE_FILTER_OPTS = [
    ['Quản trị viên', 'Quản trị viên'],
    ['Giáo viên', 'Giáo viên'],
    ['Nhân viên', 'Nhân viên'],
  ];

  function matchAccountRole(a, roleFilter) {
    if (!roleFilter) return true;
    if (roleFilter === 'Quản trị viên') return ['Admin', 'Quản trị viên'].includes(a.role);
    if (roleFilter === 'Giáo viên') return a.role === 'Giáo viên';
    if (roleFilter === 'Nhân viên') return ['Nhân viên', 'Quản lý', 'CSKH', 'Trợ giảng'].includes(a.role);
    return a.role === roleFilter;
  }

  function matchAccountKeyword(a, rawKeyword) {
    const kw = String(rawKeyword ?? '').trim();
    if (!kw) return true;
    const lowerKw = kw.toLowerCase();
    const normKw = norm(kw);
    const fields = [a.id, CRM.store.accName(a), a.email];
    return fields.some((f) => {
      const s = String(f ?? '');
      return s.toLowerCase().includes(lowerKw) || norm(s).includes(normKw);
    });
  }

  function accountPage() {
    const { store } = CRM;
    if (store.S.role !== 'A') return;
    store.seedAdmin();

    const F = store.filters;
    const V = getView();
    const keyword = String(F.accSearch || '').trim();
    const hasFilter = Boolean(keyword || F.accRole || F.accState);

    const staffAccounts = store.accounts.filter((a) => a.staff && a.role !== 'Học sinh');
    const r = staffAccounts.filter(
      (a) =>
        matchAccountKeyword(a, keyword) &&
        matchAccountRole(a, F.accRole) &&
        (!F.accState || a.state === F.accState)
    );

    V.innerHTML =
      title(
        'Quản lý tài khoản',
        'Quản lý tài khoản nhân sự · Theme 1',
        '<button class="btn p" id="addAccount">+ Thêm mới</button>'
      ) +
      `<div class="config-grid" style="margin-bottom:16px"><div class="card"><div class="mut">Tổng tài khoản</div><strong>${staffAccounts.length}</strong></div><div class="card"><div class="mut">Hoạt động</div><strong>${
        staffAccounts.filter((a) => a.state === 'Hoạt động').length
      }</strong></div><div class="card"><div class="mut">Đã khóa / chưa kích hoạt</div><strong style="color:#b45309">${
        staffAccounts.filter((a) => a.state !== 'Hoạt động').length
      }</strong></div></div><div class="card"><div class="filters"><div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="accSearch" type="search" maxlength="100" placeholder="Nhập tên đăng nhập, họ tên hoặc email..." value="${esc(
        keyword
      )}" autocomplete="off"></div>${options('accRole', ROLE_FILTER_OPTS, F.accRole, 'Tất cả vai trò')}${options(
        'accState',
        ['Hoạt động', 'Đã khóa', 'Chưa kích hoạt'],
        F.accState,
        'Tất cả trạng thái'
      )}<button type="button" class="btn p" id="findAcc">Tìm kiếm</button><button type="button" class="btn" id="clearAcc">Đặt lại</button></div><div class="tw"><table><thead><tr><th>Tên đăng nhập</th><th>Họ tên</th><th>Email / SĐT</th><th>Vai trò chính</th><th>Quyền bổ sung</th><th>Trạng thái</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead><tbody>${
        r.length
          ? r
              .map(
                (a) =>
                  `<tr><td><button class="lnk" data-av="${esc(a.id)}">${esc(a.id)}</button></td><td>${esc(store.accName(a))}</td><td>${esc(a.email) || '—'}<div class="mut">${
                    esc(a.phone) || '—'
                  }</div></td><td><span class="tag t3">${esc(a.role)}</span></td><td>${
                    esc(a.extra.join(', ')) || '—'
                  }</td><td><span class="tag ${a.state === 'Hoạt động' ? 't5' : 't4'}">${esc(a.state)}</span></td><td>${fdt(a.created)}</td><td><div class="acts"><button class="btn sm" data-av="${esc(a.id)}">Xem</button>${
                    a.staff ? `<button class="btn sm" data-ae="${esc(a.id)}">Sửa</button><button class="btn sm" data-ap="${esc(a.id)}">Phân quyền</button>` : ''
                  }<button class="btn sm ${a.state === 'Hoạt động' ? 'danger' : ''}" data-acc="${esc(a.id)}" ${
                    a.id === 'admin.demo' ? 'disabled title="Không khóa tài khoản Admin demo"' : ''
                  }>${a.state === 'Hoạt động' ? 'Khóa' : 'Mở khóa'}</button></div></td></tr>`
              )
              .join('')
          : '<tr><td colspan="8"><div class="empty">Không tìm thấy tài khoản phù hợp</div></td></tr>'
      }</tbody></table></div><div class="note">${
        hasFilter ? `Tìm thấy <b>${r.length}</b> / ${staffAccounts.length} tài khoản` : `Hiển thị ${r.length}/${staffAccounts.length} tài khoản`
      } · Đây là quản trị mô phỏng, dữ liệu lưu cục bộ trên trình duyệt.</div></div>`;

    $('addAccount').onclick = () => accountForm();
    const filter = () => {
      F.accSearch = pick('accSearch').slice(0, 100);
      F.accRole = pick('accRole');
      F.accState = pick('accState');
      accountPage();
    };
    $('findAcc').onclick = filter;
    $('accRole').onchange = filter;
    $('accState').onchange = filter;
    $('accSearch').onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        filter();
      }
    };
    $('clearAcc').onclick = () => {
      F.accSearch = F.accRole = F.accState = '';
      accountPage();
    };
    V.querySelectorAll('[data-av]').forEach((b) => {
      b.onclick = () => accountDetail(store.accounts.find((a) => a.id === b.dataset.av));
    });
    V.querySelectorAll('[data-ae]').forEach((b) => {
      b.onclick = () => accountForm(store.accounts.find((a) => a.id === b.dataset.ae));
    });
    V.querySelectorAll('[data-ap]').forEach((b) => {
      b.onclick = () => permissionForm(store.accounts.find((a) => a.id === b.dataset.ap));
    });
    V.querySelectorAll('[data-acc]').forEach((b) => {
      b.onclick = () => {
        const a = store.accounts.find((acc) => acc.id === b.dataset.acc);
        if (a.id === 'admin.demo') return;
        ask(
          `Xác nhận ${a.state === 'Hoạt động' ? 'khóa' : 'mở khóa'} tài khoản ${a.id}?`,
          () => {
            const old = a.state;
            a.state = old === 'Hoạt động' ? 'Đã khóa' : 'Hoạt động';
            store.adminAudit('Cập nhật trạng thái', a, old, a.state);
            CRM.router.render();
            toast('Đã cập nhật tài khoản');
          },
          () => {},
          'Lưu',
          'Hủy'
        );
      };
    });
  }

  function accountForm(a) {
    const { store } = CRM;
    const L = getLayer();
    if (store.S.role !== 'A') return;
    const edit = !!a;
    const roleOpts = edit
      ? [...new Set([...ROLE_FILTER_OPTS.map((o) => o[0]), ...ACC_ROLES.filter((r) => r !== 'Học sinh')])]
      : ROLE_FILTER_OPTS;

    modal(`<h3>${edit ? 'Chỉnh sửa' : 'Thêm'} tài khoản nhân sự</h3>
      <p class="sub">Điền đầy đủ thông tin nhân sự · Các trường có dấu <span class="warn">*</span> là bắt buộc</p>
      <div class="stack">
        <div class="sec">Thông tin tài khoản</div>
        <div class="g2">
          ${field('acName', 'Họ và tên', true, input('acName', a?.name || '', 'text', 100, 'placeholder="Nhập họ và tên đầy đủ"'))}
          ${field('acId', 'Tên đăng nhập', true, input('acId', a?.id || '', 'text', 50, edit ? 'disabled' : 'placeholder="Viết liền không dấu, tối thiểu 4 ký tự"'))}
          ${field('acEmail', 'Email', true, input('acEmail', a?.email || '', 'email', 150, 'placeholder="VD: nhanvien@minhanh.edu.vn"'))}
          ${field(
            'acPhone',
            'Số điện thoại',
            true,
            input('acPhone', digits(a?.phone || ''), 'tel', 10, 'inputmode="numeric" placeholder="Nhập 10 chữ số"'),
            edit ? 'Gồm 10 chữ số.' : 'Gồm 10 chữ số, đồng thời làm mật khẩu khởi tạo.'
          )}
        </div>
        <div class="sec">${edit ? 'Vai trò và trạng thái' : 'Vai trò và mật khẩu khởi tạo'}</div>
        <div class="g2">
          ${field('acRole', 'Vai trò', true, options('acRole', roleOpts, a?.role || '', '— Chọn vai trò —'))}
          ${
            edit
              ? field('acState', 'Trạng thái', true, options('acState', ['Hoạt động', 'Chưa kích hoạt', 'Đã khóa'], a?.state || 'Hoạt động'))
              : `<div class="fl">
                  <label for="acInitPw">Mật khẩu khởi tạo <i>*</i></label>
                  <div class="linput" id="acInitPwW" style="background:#f1f5f3">
                    <input id="acInitPw" type="password" value="" readonly tabindex="-1" placeholder="Tự động điền theo Số điện thoại" style="min-height:40px;padding:8px 12px;color:#475569;-webkit-text-fill-color:#475569;cursor:not-allowed">
                    <button type="button" class="leye" id="acInitPwE" style="height:40px" aria-label="Hiện mật khẩu" aria-pressed="false">${ICONS.EYE_OFF}</button>
                  </div>
                  <div class="e" id="e_acInitPw"></div>
                  <div class="h">Chế độ chỉ đọc (Read-only), tự động khớp với Số điện thoại.</div>
                </div>`
          }
        </div>
      </div>
      ${footer(edit ? 'Lưu thay đổi' : 'Lưu')}`);

    L.querySelector('.modal').style.width = '700px';
    if (a?.id === 'admin.demo') {
      $('acRole').disabled = true;
      if ($('acState')) $('acState').disabled = true;
    }

    /* Tự động đồng bộ Số điện thoại -> Mật khẩu khởi tạo (Read-only) */
    const phoneInp = $('acPhone');
    const initPwInp = $('acInitPw');
    if (phoneInp && initPwInp) {
      const syncInitPw = () => {
        const cleanPhone = phoneInp.value.replace(/\D/g, '').slice(0, 10);
        if (phoneInp.value !== cleanPhone) phoneInp.value = cleanPhone;
        initPwInp.value = cleanPhone;
        const errEl = $('e_acInitPw');
        if (errEl) errEl.textContent = '';
      };
      phoneInp.addEventListener('input', syncInitPw);
      syncInitPw();

      const pwEye = $('acInitPwE');
      if (pwEye) {
        pwEye.onclick = () => {
          const show = initPwInp.type === 'password';
          initPwInp.type = show ? 'text' : 'password';
          pwEye.innerHTML = show ? ICONS.EYE_ON : ICONS.EYE_OFF;
          pwEye.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
          pwEye.setAttribute('aria-pressed', String(show));
        };
      }
    }

    $('mC').onclick = cancelDirty(L);
    $('mS').onclick = () => {
      const name = pick('acName');
      const id = pick('acId');
      const email = pick('acEmail');
      const phone = pick('acPhone');
      const role = pick('acRole');
      const state = edit ? pick('acState') : 'Hoạt động';
      const initPw = !edit && initPwInp ? initPwInp.value : '';

      /* Bước 5-6: Kiểm tra dữ liệu đầu vào (bắt buộc & định dạng) */
      const inputErrors = {
        acName: !name ? 'Vui lòng nhập họ và tên.' : !nameValid(name) ? 'Họ và tên không hợp lệ.' : '',
        acId: !id
          ? 'Vui lòng nhập tên đăng nhập.'
          : !/[a-zA-Z0-9]/.test(id) || !/^[-a-zA-Z0-9._]{4,50}$/.test(id)
          ? 'Tên đăng nhập tối thiểu 4 ký tự, viết liền không dấu.'
          : '',
        acEmail: !email ? 'Vui lòng nhập email.' : !/^\S+@\S+\.\S+$/.test(email) ? 'Email không đúng định dạng.' : '',
        acPhone: !phone ? 'Vui lòng nhập số điện thoại.' : !/^\d{10}$/.test(phone) ? 'Số điện thoại phải gồm đúng 10 chữ số.' : '',
        acRole: !role ? 'Vui lòng chọn vai trò.' : '',
      };
      if (edit) {
        inputErrors.acState = !state ? 'Vui lòng chọn trạng thái.' : '';
      } else {
        inputErrors.acInitPw = initPw.length < 8 || initPw !== phone ? 'Mật khẩu khởi tạo phải tối thiểu 8 ký tự và khớp với Số điện thoại.' : '';
      }
      if (!errors(inputErrors)) return;

      /* Bước 7-8: Kiểm tra trùng lặp Tên đăng nhập / Email / Số điện thoại -> Toast lỗi */
      const dupId = store.accounts.some((b) => b !== a && b.id.toLowerCase() === id.toLowerCase());
      const dupEmail = store.accounts.some((b) => b !== a && b.email && b.email.toLowerCase() === email.toLowerCase());
      const dupPhone = store.accounts.some((b) => b !== a && digits(b.phone) && digits(b.phone) === digits(phone));
      if (dupId || dupEmail || dupPhone) {
        errors({
          acId: dupId ? 'Tên đăng nhập đã tồn tại.' : '',
          acEmail: dupEmail ? 'Email đã tồn tại.' : '',
          acPhone: dupPhone ? 'Số điện thoại đã tồn tại.' : '',
        });
        toast('Tên đăng nhập hoặc Email hoặc Số điện thoại đã tồn tại.', 'err');
        return;
      }

      /* Bước 9-11: Lưu tài khoản mới, đóng form, cập nhật bảng & Toast thành công */
      const before = edit ? JSON.stringify({ name: a.name, email: a.email, phone: a.phone, role: a.role, state: a.state }) : '';
      const obj = a || { id, staff: true, extra: [], created: now(), password: initPw };
      Object.assign(obj, { name, email, phone, role, state });
      obj.extra = obj.extra.filter((r) => r !== role);
      if (!edit) store.accounts.unshift(obj);
      store.adminAudit(edit ? 'Sửa tài khoản' : 'Tạo tài khoản', obj, before, JSON.stringify({ name, email, phone, role, state }));
      closeLayer();
      CRM.router.render();
      toast(edit ? 'Cập nhật tài khoản thành công.' : 'Thêm tài khoản thành công.', 'ok');
    };
  }

  function accountDetail(a) {
    if (!a) return;
    const { store } = CRM;
    modal(`<h3>Chi tiết tài khoản</h3>${dl([
      ['Tên đăng nhập', esc(a.id)],
      ['Họ tên', esc(store.accName(a))],
      ['Email', esc(a.email) || '—'],
      ['Số điện thoại', esc(a.phone) || '—'],
      ['Vai trò chính', esc(a.role)],
      ['Quyền bổ sung', esc(a.extra.join(', ')) || '—'],
      ['Trạng thái', esc(a.state)],
      ['Ngày tạo', fdt(a.created)],
    ])}<div class="sec" style="margin-top:20px">Quyền theo cấu hình</div><div class="stack">${[
      ...new Set([a.role, ...a.extra].flatMap((r) => ROLE_MATRIX[r] || [])),
    ]
      .map((r) => `<div>✓ ${esc(r)}</div>`)
      .join('')}</div><div class="row modal-foot"><div class="sp"></div><button class="btn" id="mC">Đóng</button>${
      a.staff ? '<button class="btn" id="acPerm">Phân quyền</button><button class="btn p" id="mS">Chỉnh sửa</button>' : ''
    }</div>`);
    $('mC').onclick = closeLayer;
    if ($('mS')) $('mS').onclick = () => accountForm(a);
    if ($('acPerm')) $('acPerm').onclick = () => permissionForm(a);
  }

  function permissionForm(a) {
    const { store } = CRM;
    const L = getLayer();
    if (store.S.role !== 'A' || !a?.staff) return;
    modal(`<h3>Cấp quyền bổ sung</h3><p><b>${esc(a.name)}</b> · ${esc(a.id)}</p><div class="alert a-ok">Vai trò chính: ${esc(
      a.role
    )}. Không thay đổi quyền chính tại đây.</div><div class="stack" style="margin-top:12px">${ACC_ROLES.filter(
      (r) => r !== a.role && r !== 'Học sinh' && r !== 'Admin'
    )
      .map(
        (r) =>
          `<label class="radio"><input type="checkbox" name="acExtra" value="${esc(r)}" ${a.extra.includes(r) ? 'checked' : ''}><div><b>${esc(
            r
          )}</b><div class="mut">${esc(ROLE_MATRIX[r].join(' · '))}</div></div></label>`
      )
      .join('')}</div>${field('permReason', 'Lý do cấp / thu hồi quyền', true, area('permReason', '', 500))}<p class="note">Quyền được lưu trong hồ sơ. Có thể kiểm tra quyền tổng hợp ở Chi tiết tài khoản. Các vai trò trên header vẫn là phiên mô phỏng độc lập, không phải xác thực thật.</p>${footer('Lưu phân quyền')}`);
    $('mC').onclick = cancelDirty(L);
    $('mS').onclick = () => {
      const reason = pick('permReason');
      if (!errors({ permReason: reason.length < 5 ? 'Nhập lý do từ 5 ký tự.' : '' })) return;
      const old = a.extra.join(', ');
      const v = [...L.querySelectorAll('[name=acExtra]:checked')].map((e) => e.value);
      a.extra = v;
      store.adminAudit('Cấp / thu hồi quyền · ' + reason, a, old, v.join(', '));
      closeLayer();
      CRM.router.render();
      toast('Đã lưu phân quyền');
    };
  }

  CRM.modules.accounts = {
    render: accountPage,
    accountForm,
    accountDetail,
    permissionForm,
  };
})();
