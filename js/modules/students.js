/* ==========================================================================
   MODULE STUDENTS: Quản lý học sinh (Danh sách theo học, lọc & xuất Excel)
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { DEFAULT_BANDS } = CRM.cfg;
  const { $, pick, esc, norm, digits } = CRM.utils;
  const { levelBadge, title, options, toast, getView } = CRM.ui;

  function studentPage() {
    const { store } = CRM;
    const F = store.filters;
    const V = getView();

    const r = store.D.filter(
      (x) =>
        x.st === 5 &&
        (!F.studentLevel || (F.studentLevel === 'none' ? !x.level : x.level === F.studentLevel)) &&
        (!F.studentGrade || String(x.grade) === F.studentGrade) &&
        (!F.studentSearch || norm(`${x.hs} ${x.name} ${x.phone}`).includes(norm(F.studentSearch)))
    );

    V.innerHTML =
      title('Quản lý học sinh', 'Danh sách hồ sơ có trạng thái Theo học · Theme 6', '<button class="btn" id="expStudent">⭳ Xuất Excel</button>') +
      `<div class="card"><div class="filters"><div class="search"><input id="studentSearch" value="${esc(F.studentSearch)}" placeholder="Mã HS, họ tên, SĐT"></div>${options(
        'studentGrade',
        [6, 7, 8, 9, 10, 11, 12],
        F.studentGrade,
        'Tất cả khối'
      )}${options('studentLevel', [...DEFAULT_BANDS.map((b) => b.name), ['none', 'Chưa đánh giá']], F.studentLevel, 'Tất cả trình độ')}<button class="btn sm" id="findStudent">Tìm / lọc</button><button class="btn sm" id="clearStudent">Đặt lại</button></div><div class="tw"><table><tr><th>Mã HS</th><th>Họ tên</th><th>Khối</th><th>Lớp xác nhận</th><th>SĐT</th><th>Điểm test</th><th>Trình độ đầu vào</th><th>Tài khoản</th><th>Thao tác</th></tr>${r
        .map(
          (x) =>
            `<tr><td>${esc(x.hs)}</td><td>${esc(x.name || 'Chưa rõ tên học sinh')}</td><td>${x.grade}</td><td>${esc(x.className) || '—'}</td><td>${esc(x.phone)}</td><td>${
              esc(x.test?.[0]) || '—'
            }</td><td>${levelBadge(x.level)}</td><td>${esc(store.accounts.find((a) => a.id === x.hs)?.state) || '—'}</td><td><button class="btn sm" data-kh="${
              x.id
            }">Xem hồ sơ</button></td></tr>`
        )
        .join('')}</table>${!r.length ? '<div class="empty">Không tìm thấy học sinh</div>' : ''}</div></div>`;

    $('findStudent').onclick = () => {
      F.studentSearch = pick('studentSearch');
      F.studentGrade = pick('studentGrade');
      F.studentLevel = pick('studentLevel');
      studentPage();
    };
    $('clearStudent').onclick = () => {
      F.studentSearch = F.studentGrade = F.studentLevel = '';
      studentPage();
    };
    $('expStudent').onclick = () => {
      if (!r.length) return alert('Không có dữ liệu để xuất');
      CRM.exporter.xlsx('DanhSachHocSinh.xlsx', [
        ['Mã HS', 'Mã KH', 'Họ tên', 'Khối', 'Lớp', 'SĐT', 'Điểm test', 'Trình độ đầu vào', 'Phiên bản khung'],
        ...r.map((x) => [x.hs, x.id, x.name, x.grade, x.className || '', digits(x.phone), x.test?.[0] || '', x.level || '', x.levelVersion || '']),
      ]);
      toast('Đã tạo file Excel');
    };
    V.querySelectorAll('[data-kh]').forEach((b) => {
      b.onclick = () => CRM.router.go('detail', { id: b.dataset.kh, dtab: 'info' });
    });
  }

  CRM.modules.students = { render: studentPage };
})();
