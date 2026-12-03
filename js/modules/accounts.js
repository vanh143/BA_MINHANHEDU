/* ==========================================================================
   MODULE ACCOUNTS: Quản lý tài khoản nhân sự & học sinh (Admin)
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { ACC_ROLES, ROLE_MATRIX } = CRM.cfg;
  const { $, pick, esc, norm, fdt, now, nameValid } = CRM.utils;
  const { levelBadge, title, options, field, input, area, dl, footer, toast, modal, closeLayer, errors, ask, cancelDirty, getView, getLayer } = CRM.ui;

  function accountPage() {
    const { store } = CRM;
    if (store.S.role !== 'A') return;
    store.seedAdmin();

    const F = store.filters;
    const V = getView();
    const r = store.accounts.filter(
      (a) =>
        (F.accTab === 'all' || (F.accTab === 'staff' ? a.staff : !a.staff)) &&
        (!F.accSearch || norm([a.id, store.accName(a), a.email, a.phone].join(' ')).includes(norm(F.accSearch))) &&
        (!F.accRole || a.role === F.accRole) &&
        (!F.accState || a.state === F.accState)
    );

    V.innerHTML =
      title(
        'Quản lý tài khoản',
        'Quản lý tài khoản nhân sự và học sinh · Theme 1',
        '<button class="btn" id="openConfig">⚙ Cấu hình & phân quyền</button><button class="btn p" id="addAccount">+ Thêm tài khoản nhân sự</button>'
      ) +
      `<div class="config-grid" style="margin-bottom:16px"><div class="card"><div class="mut">Tổng tài khoản</div><strong>${store.accounts.length}</strong></div><div class="card"><div class="mut">Hoạt động</div><strong>${
        store.accounts.filter((a) => a.state === 'Hoạt động').length
      }</strong></div><div class="card"><div class="mut">Đã khóa / chưa kích hoạt</div><strong style="color:#b45309">${
        store.accounts.filter((a) => a.state !== 'Hoạt động').length
      }</strong></div></div><div class="card"><div class="tabs">${[
        ['all', 'Tất cả'],
        ['staff', 'Nhân sự'],
        ['student', 'Học sinh'],
      ]
        .map(([k, l]) => `<button class="tab ${F.accTab === k ? 'on' : ''}" data-at="${k}">${l}</button>`)
        .join('')}</div><div class="filters"><div class="search"><input id="accSearch" placeholder="Tên đăng nhập, họ tên, email, SĐT" value="${esc(F.accSearch)}"></div>${options(
        'accRole',
        ACC_ROLES,
        F.accRole,
        'Tất cả vai trò'
      )}${options('accState', ['Hoạt động', 'Đã khóa', 'Chưa kích hoạt'], F.accState, 'Tất cả trạng thái')}<button class="btn" id="findAcc">Tìm</button><button class="btn" id="clearAcc">Đặt lại</button></div><div class="tw"><table><thead><tr><th>Tên đăng nhập</th><th>Họ tên</th><th>Email / SĐT</th><th>Vai trò chính</th><th>Trình độ đầu vào</th><th>Quyền bổ sung</th><th>Trạng thái</th><th>Ngày tạo</th><th>Thao tác</th></tr></thead><tbody>${r
        .map(
          (a) =>
            `<tr><td><button class="lnk" data-av="${esc(a.id)}">${esc(a.id)}</button></td><td>${esc(store.accName(a))}</td><td>${esc(a.email) || '—'}<div class="mut">${
              esc(a.phone) || '—'
            }</div></td><td><span class="tag t3">${esc(a.role)}</span></td><td>${a.role === 'Học sinh' ? levelBadge(a.level) : '—'}</td><td>${
              esc(a.extra.join(', ')) || '—'
            }</td><td><span class="tag ${a.state === 'Hoạt động' ? 't5' : 't4'}">${esc(a.state)}</span></td><td>${fdt(a.created)}</td><td><div class="acts"><button class="btn sm" data-av="${esc(a.id)}">Xem</button>${
              a.staff ? `<button class="btn sm" data-ae="${esc(a.id)}">Sửa</button><button class="btn sm" data-ap="${esc(a.id)}">Phân quyền</button>` : ''
            }<button class="btn sm ${a.state === 'Hoạt động' ? 'danger' : ''}" data-acc="${esc(a.id)}" ${
              a.id === 'admin.demo' ? 'disabled title="Không khóa tài khoản Admin demo"' : ''
            }>${a.state === 'Hoạt động' ? 'Khóa' : 'Kích hoạt'}</button></div></td></tr>`
        )
        .join('')}</tbody></table>${r.length ? '' : '<div class="empty">Không tìm thấy tài khoản phù hợp.</div>'}</div><div class="note">Hiển thị ${r.length}/${
        store.accounts.length
      } tài khoản · Tài khoản học sinh do hệ thống tạo từ hồ sơ Theo học. Đây là quản trị mô phỏng, không lưu mật khẩu thật.</div></div>`;

    $('openConfig').onclick = () => CRM.router.nav('config');
    $('addAccount').onclick = () => accountForm();
    V.querySelectorAll('[data-at]').forEach((b) => {
      b.onclick = () => {
        F.accTab = b.dataset.at;
        accountPage();
      };
    });
    const filter = () => {
      F.accSearch = pick('accSearch');
      F.accRole = pick('accRole');
      F.accState = pick('accState');
      accountPage();
    };
    $('findAcc').onclick = filter;
    $('accRole').onchange = filter;
    $('accState').onchange = filter;
    $('accSearch').onkeydown = (e) => {
      if (e.key === 'Enter') filter();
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
          `Xác nhận ${a.state === 'Hoạt động' ? 'khóa' : 'kích hoạt'} tài khoản ${a.id}?`,
          () => {
            const old = a.state;
            a.state = old === 'Hoạt động' ? 'Đã khóa' : 'Hoạt động';
            store.adminAudit('Cập nhật trạng thái', a, old, a.state);
            CRM.router.render();
            toast('Đã cập nhật tài khoản');
          },
          () => {},
          'Xác nhận',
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
    modal(`<h3>${edit ? 'Chỉnh sửa' : 'Thêm'} tài khoản nhân sự</h3><p class="sub">Tên đăng nhập duy nhất · (*) bắt buộc</p><div class="stack"><div class="sec">Thông tin tài khoản</div><div class="g2">${field(
      'acId',
      'Tên đăng nhập',
      true,
      input('acId', a?.id || '', 'text', 50, edit ? 'disabled' : 'placeholder="Ví dụ: mai.tt"')
    )}${field('acName', 'Họ tên', true, input('acName', a?.name || '', 'text', 100))}${field(
      'acEmail',
      'Email',
      true,
      input('acEmail', a?.email || '', 'email', 150)
    )}${field('acPhone', 'Số điện thoại', false, input('acPhone', a?.phone || '', 'tel', 10))}</div><div class="sec">Vai trò và trạng thái</div><div class="g2">${field(
      'acRole',
      'Vai trò chính',
      true,
      options('acRole', ACC_ROLES.filter((r) => r !== 'Học sinh'), a?.role || '')
    )}${field('acState', 'Trạng thái khởi tạo', true, options('acState', ['Chưa kích hoạt', 'Hoạt động', 'Đã khóa'], a?.state || 'Chưa kích hoạt'))}</div><div class="alert a-warn">Prototype không cấp mật khẩu thật. Tài khoản mới được quản lý và phân quyền trong dữ liệu cục bộ.</div></div>${footer(
      edit ? 'Lưu thay đổi' : 'Tạo tài khoản'
    )}`);
    L.querySelector('.modal').style.width = '700px';
    if (a?.id === 'admin.demo') {
      $('acRole').disabled = true;
      $('acState').disabled = true;
    }
    $('mC').onclick = cancelDirty(L);
    $('mS').onclick = () => {
      const id = pick('acId');
      const name = pick('acName');
      const email = pick('acEmail');
      const phone = pick('acPhone');
      const role = pick('acRole');
      const state = pick('acState');
      if (
        !errors({
          acId:
            !/[a-zA-Z0-9]/.test(id) || !/^[-a-zA-Z0-9._]{4,50}$/.test(id)
              ? 'Tên đăng nhập 4–50 ký tự, không dấu, không khoảng trắng.'
              : store.accounts.some((b) => b !== a && b.id.toLowerCase() === id.toLowerCase())
              ? 'Tên đăng nhập đã tồn tại.'
              : '',
          acName: !nameValid(name) ? 'Nhập họ tên hợp lệ.' : '',
          acEmail: !/^\S+@\S+\.\S+$/.test(email)
            ? 'Email không hợp lệ.'
            : store.accounts.some((b) => b !== a && b.email && b.email.toLowerCase() === email.toLowerCase())
            ? 'Email đã tồn tại.'
            : '',
          acPhone: phone && !/^0\d{9}$/.test(phone) ? 'SĐT gồm 10 chữ số bắt đầu bằng 0.' : '',
          acRole: !role ? 'Chọn vai trò.' : '',
          acState: !state ? 'Chọn trạng thái.' : '',
        })
      ) {
        return;
      }

      const before = edit ? JSON.stringify({ name: a.name, email: a.email, phone: a.phone, role: a.role, state: a.state }) : '';
      const obj = a || { id, staff: true, extra: [], created: now() };
      Object.assign(obj, { name, email, phone, role, state });
      obj.extra = obj.extra.filter((r) => r !== role);
      if (!edit) store.accounts.push(obj);
      store.adminAudit(edit ? 'Sửa tài khoản' : 'Tạo tài khoản', obj, before, JSON.stringify({ name, email, phone, role, state }));
      closeLayer();
      CRM.router.render();
      toast(edit ? 'Cập nhật tài khoản thành công' : 'Tạo tài khoản thành công');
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
      ['Trình độ đầu vào', a.role === 'Học sinh' ? levelBadge(a.level) : '—'],
      ['Khung đánh giá', a.levelVersion ? 'Phiên bản ' + a.levelVersion : '—'],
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
