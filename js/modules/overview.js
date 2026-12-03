/* ==========================================================================
   MODULE OVERVIEW: Màn hình Tổng quan không gian tác nghiệp
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { title, getView } = CRM.ui;

  function renderOverview() {
    const { store } = CRM;
    const V = getView();
    const coldLeads = store.D.filter((x) => store.alerts(x).length);

    const cards =
      store.S.role === 'A'
        ? [['Tài khoản', store.accounts.length, 'accounts']]
        : store.S.role === 'G'
        ? [
            ['Bài chờ chấm', store.tests.filter((t) => t.state === 'Đã phân công').length, 'test'],
            ['Đề kiểm tra', store.exams.length, 'test'],
          ]
        : [
            ['Tổng hồ sơ', store.D.length, 'customers'],
            ['Online chờ tiếp nhận', store.pending().length, 'customers'],
            ['Cần chăm sóc lại', coldLeads.length, 'consult'],
            ['Bài kiểm tra', store.tests.length, 'test'],
            ['Học sinh theo học', store.D.filter((x) => x.st === 5).length, 'students'],
          ];

    V.innerHTML =
      title('Tổng quan', 'Không gian tác nghiệp · không phải dashboard báo cáo giai đoạn 2') +
      `<div class="g3">${cards
        .map(([l, n, m]) => `<button class="card stat" data-nav="${m}"><span>${l}</span><strong>${n}</strong><small>Mở danh sách →</small></button>`)
        .join('')}</div>` +
      `<div class="card" style="margin-top:16px"><h4>Luồng vận hành</h4><div class="process">${[
        'Tiếp nhận',
        'Tư vấn',
        'Tạo link test',
        'Nộp bài',
        'Chấm bài',
        'Xác nhận học',
      ]
        .map((s, i) => `<span><b>${i + 1}</b>${s}</span>`)
        .join('')}</div><p class="note">Dữ liệu mẫu và dữ liệu thao tác lưu trên trình duyệt hiện tại. Không nhập dữ liệu cá nhân thật.</p></div>`;

    V.querySelectorAll('[data-nav]').forEach((b) => {
      b.onclick = () => CRM.router.nav(b.dataset.nav);
    });
  }

  CRM.modules.overview = { render: renderOverview };
})();
