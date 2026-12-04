/* ==========================================================================
   CORE CONFIG: Hằng số nghiệp vụ, phân quyền, điều hướng và SVG icons
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});

  const ST = [
    'Mới',
    'Đang tư vấn',
    'Chờ làm test',
    'Chờ xếp lớp',
    'Chờ phụ huynh xác nhận',
    'Theo học',
    'Không đăng ký',
  ];

  const KENH = ['Facebook/Messenger', 'Zalo', 'Đến trực tiếp', 'Khác'];
  const CS = ['Trịnh Tuyết Mai', 'Lê Thu Hương', 'Phạm Quốc Bảo'];
  const QH = ['Bố', 'Mẹ', 'Người giám hộ', 'Học sinh tự đăng ký'];
  const TVK = ['Zalo', 'Facebook/Messenger', 'Điện thoại', 'Gặp trực tiếp', 'Khác'];
  const RESULT = ['Quan tâm', 'Hẹn liên hệ lại', 'Đã gửi bài test', 'Khách từ chối', 'Chờ phản hồi', 'Khác'];
  const CHANNEL = ['Facebook', 'Zalo', 'Messenger', 'Điện thoại', 'Trực tiếp', 'Khác'];

  const ME = {
    C: ['TM', 'Trịnh Tuyết Mai', 'Chăm sóc khách hàng'],
    Q: ['NL', 'Nguyễn Nhật Linh', 'Quản lý'],
    G: ['GV', 'Nguyễn Phương Linh', 'Giáo viên'],
    A: ['AD', 'Quản trị viên', 'Admin'],
  };

  const DEFAULT_ME = {
    C: [...ME.C],
    Q: [...ME.Q],
    G: [...ME.G],
    A: [...ME.A],
  };

  const DEFAULT_BANDS = [
    { name: 'Yếu', min: 0 },
    { name: 'Trung bình', min: 5 },
    { name: 'Khá', min: 6.5 },
    { name: 'Giỏi', min: 8 },
  ];

  const PROFILE_FIELDS = [
    ['name', 'Họ tên học sinh', 'text', 100],
    ['dob', 'Ngày sinh', 'date', 0],
    ['school', 'Trường đang học', 'text', 150],
    ['rel', 'Quan hệ với học sinh', 'select', 0],
    ['contact', 'Họ tên người liên hệ', 'text', 100],
    ['phone', 'Số điện thoại liên hệ', 'tel', 10],
    ['addr', 'Địa chỉ', 'text', 255],
  ];

  const ACC_ROLES = ['Admin', 'Quản lý', 'CSKH', 'Giáo viên', 'Trợ giảng', 'Học sinh'];

  const ROLE_MATRIX = {
    Admin: ['Quản lý tài khoản', 'Cấu hình & phân quyền'],
    'Quản trị viên': ['Quản lý tài khoản', 'Cấu hình & phân quyền'],
    'Quản lý': ['Xem hồ sơ khách hàng', 'Xem lịch sử tư vấn', 'Duyệt đề', 'Phân công chấm bài', 'Xem học sinh'],
    CSKH: [
      'Thêm / sửa hồ sơ',
      'Tiếp nhận online',
      'Thêm / sửa phiếu tư vấn',
      'Theo dõi CSKH',
      'Tạo link test',
      'Xem kết quả test',
      'Quản lý học sinh',
    ],
    'Nhân viên': [
      'Thêm / sửa hồ sơ',
      'Tiếp nhận online',
      'Thêm / sửa phiếu tư vấn',
      'Theo dõi CSKH',
      'Tạo link test',
      'Xem kết quả test',
      'Quản lý học sinh',
    ],
    'Giáo viên': ['Soạn đề', 'Gửi duyệt', 'Chấm bài được phân công'],
    'Trợ giảng': ['Chấm bài nếu được phân công (chưa triển khai trong demo)'],
    'Học sinh': ['Làm bài và tra cứu kết quả qua link demo'],
  };

  const ROLE_CODE = { Admin: 'A', 'Quản trị viên': 'A', 'Quản lý': 'Q', CSKH: 'C', 'Nhân viên': 'C', 'Giáo viên': 'G' };
  const ROLE_LABEL = { A: 'Admin', Q: 'Quản lý', C: 'Chăm sóc khách hàng', G: 'Giáo viên' };

  const NAV_ITEMS = [
    ['overview', 'Tổng quan'],
    ['customers', 'Quản lý khách hàng'],
    ['consult', 'Lịch sử tư vấn'],
    ['test', 'Kiểm tra đầu vào'],
    ['students', 'Quản lý học sinh'],
    ['accounts', 'Quản lý tài khoản'],
    ['config', 'Cấu hình & phân quyền'],
    ['public', 'Đăng ký online (demo)'],
  ];

  const STATUS_TRANSITIONS = {
    0: [6],
    1: [2, 6],
    2: [1, 6],
    3: [1, 4, 6],
    4: [1, 3, 5, 6],
    5: [],
    6: [1],
  };

  const PAGE_FILES = {
    login: 'pages/login.html',
    overview: 'pages/overview.html',
    customers: 'pages/customers.html',
    consult: 'pages/consult.html',
    test: 'pages/testing.html',
    students: 'pages/students.html',
    accounts: 'pages/accounts.html',
    config: 'pages/config.html',
    public: 'pages/public-register.html',
    studentTest: 'pages/student-test.html',
  };

  const STORAGE_KEYS = {
    STORE: 'minhanh.crm.complete.v1',
    AUTH_SESSION: 'minhanh.crm.auth.session.v1',
    AUTH_REMEMBER: 'minhanh.crm.auth.remember.v1',
    VIEW_ROLE: 'minhanh.crm.view.role.v1',
    FLASH_TOAST: 'minhanh.crm.flash.toast.v1',
    LOGIN_BANNER: 'minhanh.crm.login.banner.v1',
  };

  const ICONS = {
    USER: '<svg class="lico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>',
    LOCK: '<svg class="lico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1" fill="currentColor" stroke="none"/></svg>',
    KEY: '<svg class="lico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="15" r="4"/><path d="m11 12 9-9m-3 3 2 2m-4-1 2 2"/></svg>',
    EYE_OFF: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-5 0-9.27-3.11-11-8a11.77 11.77 0 0 1 4.22-5.4"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c5 0 9.27 3.11 11 8a11.78 11.78 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M3 3l18 18"/></svg>',
    EYE_ON: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.8-7.5 10-7.5S22 12 22 12s-3.8 7.5-10 7.5S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    OK: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>',
    ERR: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 8v4m0 4h.01"/></svg>',
    WARN: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><path d="M12 9v4m0 4h.01"/></svg>',
    INFO: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4m0-4h.01"/></svg>',
    LOGIN_BRAND: `<svg class="login-brand-ic" viewBox="0 0 64 52" fill="none" aria-hidden="true">
<path d="M32 4 4 17.5 32 31l28-13.5L32 4Z" fill="#ffffff"/>
<path d="M13 24.5v12.8c0 3.2 8.5 8.2 19 8.2s19-5 19-8.2V24.5L32 33.7 13 24.5Z" fill="#a7f3d0"/>
<path d="M8.5 20.5v16.5" stroke="#fde047" stroke-width="3" stroke-linecap="round"/>
<circle cx="8.5" cy="39" r="3.4" fill="#fde047"/>
</svg>`,
    LOGIN_ART: `<svg viewBox="0 0 430 295" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<defs>
  <linearGradient id="bkBlue" x1="60" y1="130" x2="290" y2="210" gradientUnits="userSpaceOnUse"><stop stop-color="#38bdf8"/><stop offset="1" stop-color="#0284c7"/></linearGradient>
  <linearGradient id="bkGold" x1="55" y1="190" x2="310" y2="265" gradientUnits="userSpaceOnUse"><stop stop-color="#fbbf24"/><stop offset="1" stop-color="#d97706"/></linearGradient>
  <linearGradient id="capTop" x1="65" y1="75" x2="250" y2="145" gradientUnits="userSpaceOnUse"><stop stop-color="#334155"/><stop offset="1" stop-color="#0f172a"/></linearGradient>
  <linearGradient id="capBase" x1="100" y1="115" x2="218" y2="170" gradientUnits="userSpaceOnUse"><stop stop-color="#1e293b"/><stop offset="1" stop-color="#090e1a"/></linearGradient>
</defs>
<path d="M52 246c-32-24-35-72-2-99 24-20 58-22 86-42 35-25 84-30 125-11 26 12 46 34 75 41 37 9 67 42 54 78-11 31-43 52-78 58-68 12-194 14-260-25Z" fill="#a7f3d0" fill-opacity=".14"/>
<circle cx="352" cy="54" r="15" fill="#a7f3d0" fill-opacity=".18"/>
<circle cx="62" cy="112" r="7" fill="#6ee7b7" fill-opacity=".22"/>
<ellipse cx="206" cy="252" rx="158" ry="22" fill="#022c22" fill-opacity=".35"/>
<path d="M84 208c-38-18-56-56-48-84 28 6 56 36 60 76l-12 8Z" fill="#34d399"/>
<path d="M40 128c16 20 32 44 45 73" stroke="#065f46" stroke-width="2" stroke-opacity=".35" stroke-linecap="round"/>
<path d="M97 202c-20-32-18-76 3-101 23 19 30 57 14 96l-17 5Z" fill="#10b981"/>
<path d="M99 106c1 26-2 58-7 91" stroke="#ecfdf5" stroke-width="1.8" stroke-opacity=".45" stroke-linecap="round"/>
<path d="M76 226 196 263l128-40v-14l-128 39-120-36v14Z" fill="#d97706"/>
<path d="M84 198 196 232l122-37v28l-122 37-112-34v-28Z" fill="#f8fafc"/>
<path d="M196 232v28l122-37v-28l-122 37Z" fill="#e2e8f0"/>
<path d="M86 209l110 33 118-36M86 219l110 33 118-36" stroke="#cbd5e1" stroke-width="1.4"/>
<path d="M74 194 196 231l130-40-118-32-134 35Z" fill="url(#bkGold)"/>
<path d="M74 194v7l122 37 130-40v-7l-130 40-122-37Z" fill="#f59e0b"/>
<path d="M82 184 194 218l118-37v-12l-118 36-112-33v12Z" fill="#0369a1"/>
<path d="M90 158 194 190l112-34v25l-112 34-104-32v-25Z" fill="#ffffff"/>
<path d="M194 190v25l112-34v-25l-112 34Z" fill="#e2e8f0"/>
<path d="M92 169l102 31 108-33M92 178l102 31 108-33" stroke="#cbd5e1" stroke-width="1.4"/>
<path d="M80 154 194 189l120-37-110-31-124 33Z" fill="url(#bkBlue)"/>
<path d="M80 154v7l114 35 120-37v-7l-120 37-114-35Z" fill="#0284c7"/>
<path d="M107 109v43c0 12 24 22 54 22s54-10 54-22v-43H107Z" fill="url(#capBase)"/>
<path d="M107 148c14 11 33 16 54 16s40-5 54-16v5c0 12-24 21-54 21s-54-9-54-21v-5Z" fill="#020617" fill-opacity=".45"/>
<path d="M161 52 58 98l103 46 103-46-103-46Z" fill="url(#capTop)" stroke="#475569" stroke-width="1.2"/>
<path d="M58 98l103 46 103-46v6l-103 46-103-46v-6Z" fill="#0f172a"/>
<circle cx="161" cy="96" r="5" fill="#facc15"/>
<path d="M163 97c31 5 54 15 62 29 5 9 6 24 6 44" stroke="#facc15" stroke-width="3.6" stroke-linecap="round"/>
<circle cx="231" cy="171" r="4.5" fill="#eab308"/>
<path d="M226 174h10l3 29c-4 3-12 3-16 0l3-29Z" fill="#facc15"/>
<path d="M229 175l-1 28m4-28 1 28" stroke="#ca8a04" stroke-width="1.2" stroke-opacity=".55"/>
</svg>`,
  };

  CRM.cfg = {
    ST,
    KENH,
    CS,
    QH,
    TVK,
    RESULT,
    CHANNEL,
    ME,
    DEFAULT_ME,
    DEFAULT_BANDS,
    PROFILE_FIELDS,
    ACC_ROLES,
    ROLE_MATRIX,
    ROLE_CODE,
    ROLE_LABEL,
    NAV_ITEMS,
    PAGE_FILES,
    STATUS_TRANSITIONS,
    STORAGE_KEYS,
    ICONS,
  };
})();
