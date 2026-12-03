/* ==========================================================================
   CORE STATE: Dữ liệu mẫu, trạng thái ứng dụng, localStorage & logic miền dữ liệu
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  const { ST, CS, ME, RESULT, DEFAULT_BANDS, STORAGE_KEYS } = CRM.cfg;
  const { digits, now, today, ts, uid, copyBands } = CRM.utils;

  const makeCustomer = (
    id,
    name,
    dob,
    school,
    grade,
    need,
    rel,
    contact,
    phone,
    addr,
    ch,
    cs,
    st,
    created,
    extra = {}
  ) =>
    Object.assign(
      {
        id,
        name,
        dob,
        school,
        grade,
        need,
        rel,
        contact,
        phone,
        addr,
        ch,
        cs,
        st,
        created,
        note: '',
        hs: '',
        cold: false,
        recv: '',
        log: [],
        tv: [],
      },
      extra
    );

  const defaultCustomers = [
    makeCustomer('KH260059', 'Ngô Gia Hân', '2013-03-14', 'THCS Cầu Giấy', 8, 'Lớp thường', 'Mẹ', 'Trần Thị Thanh', '0912 888 102', '', 'Form đăng ký online', '', 0, '2026-11-28 20:15', {
      note: 'Muốn học tối thứ 3, 5.',
    }),
    makeCustomer('KH260058', 'Đinh Quang Huy', '2010-07-02', 'THPT Kim Liên', 11, 'Lớp chuyên', 'Học sinh tự đăng ký', 'Đinh Quang Huy', '0368 221 954', '', 'Form đăng ký online', '', 0, '2026-11-28 18:40', {
      taken: 'Lê Thu Hương',
    }),
    makeCustomer('KH260057', 'Ngô Gia Bảo', '2015-01-20', 'THCS Cầu Giấy', 6, 'Lớp thường', 'Mẹ', 'Trần Thị Thanh', '0912 888 102', '', 'Form đăng ký online', '', 0, '2026-11-28 09:05'),
    makeCustomer('KH260052', 'Lê Bảo Ngọc', '2014-06-21', 'THCS Nguyễn Trường Tộ', 7, 'Lớp thường', 'Bố', 'Lê Văn Tùng', '0912 345 678', '', 'Zalo', 'Trịnh Tuyết Mai', 1, '2026-11-24 09:05', {
      cold: true,
      recv: '2026-11-24 09:05',
      note: 'Muốn học cuối tuần, cùng lớp với chị.',
      tv: [
        {
          t: '2026-11-24 09:30',
          k: 'Zalo',
          cs: 'Trịnh Tuyết Mai',
          nd: 'Tư vấn lịch học lớp 7, gửi bảng học phí',
          kq: 'Khách hẹn trả lời sau',
          next: 'Gọi lại hỏi lịch học',
        },
      ],
    }),
    makeCustomer('KH260051', 'Trần Gia Huy', '2012-02-11', 'THCS Thành Công', 9, 'Lớp chuyên', 'Mẹ', 'Trần Thu Hằng', '0987 654 321', '', 'Facebook/Messenger', 'Trịnh Tuyết Mai', 2, '2026-11-24 08:10', {
      tv: [
        {
          t: '2026-11-24 10:00',
          k: 'Facebook/Messenger',
          cs: 'Trịnh Tuyết Mai',
          nd: 'Giới thiệu lớp chuyên 9',
          kq: 'Đồng ý làm test',
          next: 'Gửi link bài test',
        },
        {
          t: '2026-11-24 08:20',
          k: 'Facebook/Messenger',
          cs: 'Trịnh Tuyết Mai',
          nd: 'Hỏi nhu cầu, khối lớp của con',
          kq: 'Quan tâm lớp chuyên',
          next: 'Gửi thông tin lớp chuyên',
        },
      ],
    }),
    makeCustomer('KH260050', 'Phạm Thu Hà', '2010-09-30', 'THPT Việt Đức', 11, 'Lớp thường', 'Học sinh tự đăng ký', 'Phạm Thu Hà', '0365 112 233', '', 'Đến trực tiếp', 'Lê Thu Hương', 3, '2026-11-23 15:20', {
      tv: [
        {
          t: '2026-11-26 16:00',
          k: 'Điện thoại',
          cs: 'Lê Thu Hương',
          nd: 'Báo kết quả test 8.0, gợi ý lớp 11A khá',
          kq: 'Đã có kết quả, chờ xếp lớp',
          next: 'Xếp lớp và báo phụ huynh',
        },
        {
          t: '2026-11-23 15:30',
          k: 'Gặp trực tiếp',
          cs: 'Lê Thu Hương',
          nd: 'Tư vấn tại trung tâm, làm test đầu vào',
          kq: 'Đã làm test',
          next: 'Chờ giáo viên chấm',
        },
      ],
      test: ['8.0', 'Bài viết mạch lạc, cần luyện dẫn chứng'],
    }),
    makeCustomer('KH260049', 'Đỗ Minh Khang', '2015-04-05', 'THCS Ngô Sĩ Liên', 6, 'Lớp thường', 'Mẹ', 'Đỗ Thị Lan', '0904 778 899', '', 'Zalo', 'Lê Thu Hương', 4, '2026-11-22 11:00', {
      tv: [
        {
          t: '2026-11-27 19:10',
          k: 'Zalo',
          cs: 'Lê Thu Hương',
          nd: 'Báo kết quả test 6.5, đề xuất lớp 6 cơ bản tối thứ 2, 4',
          kq: 'Phụ huynh cân nhắc lịch',
          next: 'Nhắc lại sau 2 ngày',
        },
      ],
      test: ['6.5', 'Cần củng cố kỹ năng đọc hiểu'],
    }),
    makeCustomer('KH260047', 'Bùi Đức Mạnh', '2008-09-02', 'THPT Đống Đa', 12, 'Lớp chuyên', 'Học sinh tự đăng ký', 'Bùi Đức Mạnh', '0977 300 512', '12 ngõ 75 Thái Thịnh, Đống Đa', 'Facebook/Messenger', 'Lê Thu Hương', 5, '2026-11-20 10:00', {
      hs: 'HS260012',
      test: ['8.5', 'Lập luận tốt'],
      note: 'Mục tiêu thi khối C, cần luyện nghị luận xã hội.',
    }),
    makeCustomer('KH260046', 'Ngô Phương Thảo', '2011-12-12', 'THCS Láng Thượng', 10, 'Lớp thường', 'Bố', 'Ngô Văn Hải', '0915 667 120', '', 'Zalo', 'Trịnh Tuyết Mai', 6, '2026-11-19 14:30', {
      cold: true,
    }),
    makeCustomer('KH260045', 'Lê Bảo Châu', '2012-08-08', 'THCS Nguyễn Trường Tộ', 9, 'Lớp thường', 'Bố', 'Lê Văn Tùng', '0912 345 678', '', 'Zalo', 'Trịnh Tuyết Mai', 5, '2026-11-18 09:40', {
      hs: 'HS260011',
      test: ['7.5', 'Khá'],
    }),
    makeCustomer('KH260044', 'Trần Minh Quân', '2012-05-17', 'THCS Giảng Võ', 9, 'Lớp thường', 'Mẹ', 'Trần Thị Nga', '0981 456 123', '', 'Zalo', 'Trịnh Tuyết Mai', 1, '2026-11-17 16:00'),
    makeCustomer('KH260043', 'Vũ Hải Đăng', '2012-10-03', 'THCS Trưng Vương', 8, 'Lớp chuyên', 'Bố', 'Vũ Văn Nam', '0934 220 117', '', 'Khác', 'Phạm Quốc Bảo', 2, '2026-11-16 10:20'),
  ];

  const defaultExams = [
    {
      id: 'DE001',
      name: 'Đánh giá đầu vào Ngữ văn 9',
      grade: 9,
      need: 'Lớp thường',
      duration: 60,
      state: 'Đã duyệt',
      owner: ME.G[1],
      qs: [
        { text: 'Đọc một tác phẩm em yêu thích và trình bày thông điệp em rút ra.', max: 4 },
        { text: 'Viết đoạn văn nghị luận về ý nghĩa của việc đọc sách.', max: 6 },
      ],
    },
  ];

  const store = {
    D: defaultCustomers,
    seq: 60,
    hsSeq: 13,
    exams: defaultExams,
    tests: [],
    accounts: [],
    adminLog: [],
    config: { centre: 'Trung tâm Ngữ văn Minh Anh' },
    storageOK: true,

    /* Trạng thái điều hướng & bộ lọc toàn cục */
    S: {
      role: 'C',
      module: 'customers',
      view: 'list',
      tab: 'all',
      pend: false,
      tk: '',
      tc: '',
      q: '',
      fk: '',
      fg: '',
      fs: '',
      sort: ['created', -1],
      page: 1,
      id: null,
      dtab: 'info',
    },

    /* Trạng thái bộ lọc từng module */
    filters: {
      tvMode: 'history',
      tvSearch: '',
      tvChannel: '',
      tvStaff: '',
      tvResult: '',
      tvFrom: '',
      tvTo: '',
      tvPage: 1,
      careSearch: '',
      careType: '',
      careStaff: '',
      carePage: 1,
      examTab: 'tests',
      testFilter: '',
      testSearch: '',
      studentSearch: '',
      studentGrade: '',
      studentLevel: '',
      accSearch: '',
      accRole: '',
      accState: '',
      accTab: 'all',
    },

    /* Trạng thái phiên đăng nhập */
    auth: {
      currentUser: null,
      currentToken: null,
      allowLeave: false,
    },

    makeCustomer,
  };

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEYS.STORE,
        JSON.stringify({
          D: store.D,
          seq: store.seq,
          hsSeq: store.hsSeq,
          exams: store.exams,
          tests: store.tests,
          accounts: store.accounts,
          adminLog: store.adminLog,
          config: store.config,
        })
      );
      store.storageOK = true;
      return true;
    } catch {
      store.storageOK = false;
      return false;
    }
  }

  function loadStorage() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.STORE) || 'null');
      if (saved && Array.isArray(saved.D)) {
        store.D.splice(0, store.D.length, ...saved.D);
        store.seq = saved.seq;
        store.hsSeq = saved.hsSeq;
        store.exams = saved.exams || store.exams;
        store.tests = saved.tests || [];
        store.accounts = saved.accounts || [];
        store.adminLog = saved.adminLog || [];
        store.config = { ...store.config, ...saved.config };
      }
    } catch {
      store.storageOK = false;
    }

    store.config.levelRules ||= {
      version: 1,
      bands: copyBands(DEFAULT_BANDS),
      at: now(),
      by: 'Hệ thống (mẫu)',
      history: [],
    };

    /* Chuẩn hóa dữ liệu cũ & tạo bài test/tài khoản học sinh tương ứng */
    for (const x of store.D) {
      x.log ||= [];
      x.tv ||= [];
      for (const t of x.tv) {
        t.id ||= uid('TV');
        t.grade ||= x.grade;
        t.goal ||= x.need;
        t.need ||= ['Lớp thường', 'Lớp chuyên'].includes(t.level) ? t.level : x.need || '';
        t.created ||= t.t;
        t.reply ||= /hẹn trả lời|cân nhắc/i.test(t.kq) ? 'Chưa phản hồi' : 'Đã phản hồi';
        if (!RESULT.includes(t.kq)) {
          t.legacy = t.kq;
          t.kq = 'Khác';
          t.otherResult = t.legacy;
        }
        t.history ||= [];
        t.date ||= '';
      }
      if (x.hs && !store.accounts.some((a) => a.id === x.hs)) {
        store.accounts.push({ id: x.hs, name: x.name, role: 'Học sinh', state: 'Hoạt động' });
      }
      if (x.test && !store.tests.some((t) => t.kh === x.id)) {
        store.tests.push({
          id: uid('BT'),
          kh: x.id,
          exam: '',
          name: 'Bài kiểm tra đã lưu',
          state: 'Đã chấm',
          score: Number(x.test[0]),
          comment: x.test[1],
          created: x.created,
          submitted: x.created,
          grader: ME.G[1],
          answers: [],
          qs: [],
          consulted: true,
        });
      }
    }

    for (const t of store.tests) {
      if (t.state === 'Đã chấm' && !t.level) {
        assess(t);
        t.levelMigrated = true;
      }
    }
    for (const x of store.D) syncLevel(x);
  }

  /* --- Hàm truy vấn & nghiệp vụ lõi --- */
  const byId = (id) => store.D.find((x) => x.id === id);
  const isC = () => store.S.role === 'C';
  const isPend = (x) => x.ch === 'Form đăng ký online' && x.st === 0 && !x.cs;
  const pending = () => store.D.filter(isPend);
  const samePhone = (x) => store.D.filter((y) => y.id !== x.id && digits(y.phone) === digits(x.phone));
  const allTV = () => store.D.flatMap((x) => x.tv.map((t) => ({ ...t, x }))).sort((a, b) => (a.t < b.t ? 1 : -1));

  const latest = (x) =>
    x.tv
      .slice()
      .sort((a, b) => b.t.localeCompare(a.t) || String(b.created).localeCompare(String(a.created)) || b.id.localeCompare(a.id))[0];

  function alerts(x) {
    if (isPend(x) || [5, 6].includes(x.st)) return [];
    const t = latest(x);
    const a = [];
    const n = Date.now();
    const base = x.restart || x.recv || x.created;
    if ((!t || ts(t.t) < ts(base)) && n - ts(base) >= 86400000) a.push('CSKH chưa phản hồi');
    if (t && (!x.restart || ts(t.t) >= ts(x.restart))) {
      if (t.reply === 'Chưa phản hồi' && n - ts(t.t) >= 259200000) a.push('Khách chưa phản hồi');
      if (t.date && t.kq !== 'Khách từ chối') {
        if (t.date < today()) a.push('Quá lịch hẹn');
        else if (t.date === today()) a.push('Đến lịch hẹn');
      }
    }
    return a;
  }

  function refreshCold() {
    store.D.forEach((x) => {
      x.cold = alerts(x).length > 0;
    });
  }

  const infoMissing = (x) =>
    [
      ['name', 'Họ tên học sinh'],
      ['dob', 'Ngày sinh'],
      ['school', 'Trường'],
      ['grade', 'Khối lớp'],
      ['need', 'Nhu cầu học'],
      ['rel', 'Quan hệ'],
      ['contact', 'Người liên hệ'],
      ['phone', 'SĐT'],
    ]
      .filter(([k]) => !x[k])
      .map(([, n]) => n);

  function classify(score, bands = store.config.levelRules.bands) {
    if (score === null || score === undefined || score === '' || !Number.isFinite(Number(score)) || Number(score) < 0 || Number(score) > 10) {
      return '';
    }
    return [...bands].reverse().find((b) => Number(score) >= b.min)?.name || '';
  }

  function assess(t) {
    if (t.state !== 'Đã chấm') return;
    if (!t.levelRule) {
      t.levelRule = { version: store.config.levelRules.version, bands: copyBands(store.config.levelRules.bands) };
    }
    t.level = classify(t.score, t.levelRule.bands);
  }

  function latestGraded(x) {
    return store.tests
      .filter((t) => t.kh === x.id && t.state === 'Đã chấm')
      .sort(
        (a, b) =>
          String(b.submitted || b.created).localeCompare(String(a.submitted || a.created)) ||
          String(b.created).localeCompare(String(a.created))
      )[0];
  }

  function syncLevel(x) {
    const t = latestGraded(x);
    if (!t) return;
    const before = x.level || '';
    x.level = t.level || '';
    x.levelTest = t.id;
    x.levelVersion = t.levelRule?.version;
    if (before !== x.level) {
      x.log.unshift([now(), 'Hệ thống', `Trình độ đầu vào (theo bài ${t.id.slice(0, 12)})`, before, x.level]);
    }
    const a = store.accounts.find((acc) => acc.id === x.hs && acc.role === 'Học sinh');
    if (a) {
      a.level = x.level;
      a.levelTest = t.id;
      a.levelVersion = x.levelVersion;
    }
  }

  function adminAudit(action, a, before = '', after = '') {
    store.adminLog.unshift({
      at: now(),
      by: ME.A[1],
      action,
      id: a.id || a,
      name: a.name || '',
      before,
      after,
    });
    persist();
  }

  function seedAdmin() {
    const defaults = [
      ['admin.demo', 'Quản trị viên', 'Admin'],
      ['linh.nn', 'Nguyễn Nhật Linh', 'Quản lý'],
      ['mai.tt', 'Trịnh Tuyết Mai', 'CSKH'],
      ['huong.lt', 'Lê Thu Hương', 'CSKH'],
      ['bao.pq', 'Phạm Quốc Bảo', 'CSKH'],
      ['gv.demo', 'Nguyễn Phương Linh', 'Giáo viên'],
      ['tg.demo', 'Phạm Thùy Trang', 'Trợ giảng'],
    ];
    for (const [id, name, role] of defaults) {
      if (!store.accounts.some((a) => a.id === id)) {
        store.accounts.push({
          id,
          name,
          role,
          state: 'Hoạt động',
          email: `${id}@example.test`,
          phone: '',
          password: '12345678',
          extra: [],
          created: now(),
          staff: true,
        });
      }
    }
    store.accounts.forEach((a) => {
      a.extra ||= [];
      a.email ||= '';
      a.phone ||= '';
      a.password ||= '12345678';
      a.created ||= now();
      a.staff = a.role !== 'Học sinh';
    });
    store.accounts
      .filter((a) => a.role === 'CSKH' && a.state === 'Hoạt động')
      .forEach((a) => {
        if (!CS.includes(a.name)) CS.push(a.name);
      });
  }

  const accName = (a) => store.D.find((x) => x.hs === a.id)?.name || a.name || 'Chưa cập nhật';

  const findAccount = (identifier) => {
    const q = identifier.trim().toLowerCase();
    return store.accounts.find((a) => a.id.toLowerCase() === q || (a.email && a.email.toLowerCase() === q));
  };

  function changeStatus(x, n, reason) {
    const old = x.st;
    x.st = n;
    x.log.unshift([now(), ME.C[1], 'Trạng thái chăm sóc · ' + reason, ST[old], ST[n]]);
    if (n === 1 && old === 6) x.restart = now();
    if (n === 5 && !x.hs) {
      x.hs = 'HS26' + String(++store.hsSeq).padStart(4, '0');
      store.accounts.push({
        id: x.hs,
        name: x.name,
        role: 'Học sinh',
        state: 'Hoạt động',
        level: x.level || '',
        levelTest: x.levelTest,
        levelVersion: x.levelVersion,
      });
      x.log.unshift([now(), 'Hệ thống', 'Mã học sinh', '', x.hs]);
    }
  }

  function saveViewRole(role) {
    try {
      if (role) sessionStorage.setItem(STORAGE_KEYS.VIEW_ROLE, role);
      else sessionStorage.removeItem(STORAGE_KEYS.VIEW_ROLE);
    } catch {}
  }

  function getViewRole() {
    try {
      const r = sessionStorage.getItem(STORAGE_KEYS.VIEW_ROLE);
      return ['C', 'Q', 'G', 'A'].includes(r) ? r : null;
    } catch {
      return null;
    }
  }

  function setFlashToast(msg) {
    try {
      if (msg) sessionStorage.setItem(STORAGE_KEYS.FLASH_TOAST, msg);
    } catch {}
  }

  function popFlashToast() {
    try {
      const msg = sessionStorage.getItem(STORAGE_KEYS.FLASH_TOAST);
      if (msg) sessionStorage.removeItem(STORAGE_KEYS.FLASH_TOAST);
      return msg;
    } catch {
      return null;
    }
  }

  function setLoginBanner(banner, prefillUser = '') {
    try {
      sessionStorage.setItem(STORAGE_KEYS.LOGIN_BANNER, JSON.stringify({ banner, prefillUser }));
    } catch {}
  }

  function popLoginBanner() {
    try {
      const raw = sessionStorage.getItem(STORAGE_KEYS.LOGIN_BANNER);
      if (raw) sessionStorage.removeItem(STORAGE_KEYS.LOGIN_BANNER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  Object.assign(store, {
    persist,
    loadStorage,
    byId,
    isC,
    isPend,
    pending,
    samePhone,
    allTV,
    latest,
    alerts,
    refreshCold,
    infoMissing,
    classify,
    assess,
    latestGraded,
    syncLevel,
    adminAudit,
    seedAdmin,
    accName,
    findAccount,
    changeStatus,
    saveViewRole,
    getViewRole,
    setFlashToast,
    popFlashToast,
    setLoginBanner,
    popLoginBanner,
  });

  CRM.store = store;
})();
