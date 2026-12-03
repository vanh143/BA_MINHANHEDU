/* ==========================================================================
   MODULE PUBLIC REGISTER: Form đăng ký tư vấn trực tuyến (Demo khách hàng)
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { QH } = CRM.cfg;
  const { $, pick, norm, digits, pretty, now, today, nameValid, pageUrl } = CRM.utils;
  const { title, options, field, input, area, errors, wireCounts, getView } = CRM.ui;

  function publicPage() {
    const { store } = CRM;
    const V = getView();

    V.innerHTML =
      title('Đăng ký tư vấn trực tuyến', 'Mô phỏng form khách hàng chưa có tài khoản') +
      `<div class="card" style="max-width:900px;margin:auto"><div class="sec">Thông tin học sinh</div><div class="g3">${field(
        'pn',
        'Họ tên học sinh',
        true,
        input('pn', '', 'text', 100)
      )}${field('pd', 'Ngày sinh', true, input('pd', '', 'date'))}${field('ps', 'Trường đang học', true, input('ps', '', 'text', 150))}${field(
        'pg',
        'Khối lớp',
        true,
        options('pg', [6, 7, 8, 9, 10, 11, 12])
      )}${field('pneed', 'Nhu cầu học', true, options('pneed', ['Lớp thường', 'Lớp chuyên']))}</div><div class="sec" style="margin-top:20px">Thông tin liên hệ</div><div class="g3">${field(
        'pr',
        'Quan hệ',
        true,
        options('pr', QH)
      )}${field('pc', 'Họ tên người liên hệ', true, input('pc', '', 'text', 100))}${field('pp', 'Số điện thoại', true, input('pp', '', 'tel', 10))}</div>${field(
        'pa',
        'Địa chỉ',
        false,
        input('pa', '', 'text', 255)
      )}${field('pnote', 'Ghi chú yêu cầu', false, area('pnote', '', 1000))}<div class="row"><div class="sp"></div><button class="btn p" id="submitOnline">Gửi đăng ký</button></div><div id="publicResult"></div></div>`;

    wireCounts(V);
    $('pr').onchange = () => {
      if (pick('pr') === 'Học sinh tự đăng ký') $('pc').value = pick('pn');
    };
    $('pn').oninput = () => {
      if (pick('pr') === 'Học sinh tự đăng ký') $('pc').value = pick('pn');
    };

    $('submitOnline').onclick = () => {
      const n = pick('pn');
      const d = pick('pd');
      const s = pick('ps');
      const g = +pick('pg');
      const need = pick('pneed');
      const r = pick('pr');
      const c = pick('pc');
      const p = pick('pp');

      if (
        !errors({
          pn: !n || !nameValid(n) ? 'Nhập họ tên hợp lệ.' : '',
          pd: !d || d >= today() ? 'Ngày sinh phải trước hôm nay.' : '',
          ps: !s ? 'Nhập trường đang học.' : '',
          pg: !g ? 'Chọn khối lớp.' : '',
          pneed: !need ? 'Chọn nhu cầu.' : '',
          pr: !r ? 'Chọn quan hệ.' : '',
          pc: !c || !nameValid(c) ? 'Nhập họ tên người liên hệ.' : '',
          pp: !/^0\d{9}$/.test(p) ? 'SĐT phải có 10 chữ số bắt đầu bằng 0.' : '',
        })
      ) {
        return;
      }

      const dup = store.D.find((x) => norm(x.name) === norm(n) && x.dob === d && digits(x.phone) === p);
      if (dup) {
        $('publicResult').innerHTML =
          '<div class="alert a-warn">Thông tin đăng ký đã tồn tại. Trung tâm sẽ tiếp tục xử lý hồ sơ trước đó.</div>';
        return;
      }

      const id = 'KH26' + String(++store.seq).padStart(4, '0');
      const x = store.makeCustomer(id, n, d, s, g, need, r, c, pretty(p), pick('pa'), 'Form đăng ký online', '', 0, now());
      x.note = pick('pnote');
      x.log.push([now(), 'Hệ thống', 'Đăng ký online', '', '']);
      store.D.unshift(x);
      store.persist();

      V.innerHTML =
        title('Đăng ký thành công', 'Hồ sơ đã chuyển đến danh sách online chờ tiếp nhận') +
        `<div class="card"><div class="alert a-ok">Đã ghi nhận đăng ký. Mã hồ sơ: <b>${id}</b></div><p>CSKH sẽ liên hệ tư vấn. Bạn có thể chuyển vai trò CSKH và mở Quản lý khách hàng để thử tiếp nhận.</p><button class="btn p" id="nextPublic">Đến danh sách chờ</button></div>`;
      $('nextPublic').onclick = () => {
        store.saveViewRole('C');
        location.href = pageUrl('customers', { tab: 'online' });
      };
    };
  }

  CRM.modules.publicRegister = { render: publicPage };
})();
