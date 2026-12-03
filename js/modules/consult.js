/* ==========================================================================
   MODULE CONSULT: Tư vấn & chăm sóc khách hàng (Phiếu tư vấn, Lịch sử tư vấn,
                   Theo dõi CSKH & cảnh báo)
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { ST, CS, QH, ME, RESULT, CHANNEL, PROFILE_FIELDS } = CRM.cfg;
  const { $, pick, esc, norm, digits, pretty, fmtD, fdt, now, today, ts, uid, nameValid } = CRM.utils;
  const { tag, title, options, field, input, area, dl, footer, toast, modal, closeLayer, errors, wireCounts, ask, cancelDirty, getView, getLayer } = CRM.ui;

  function tvTable(r, global = true) {
    const { store } = CRM;
    return r.length
      ? `<div class="tw" style="margin-top:12px"><table><thead><tr><th>Mã phiếu / Thời gian</th>${global ? '<th>Khách hàng</th>' : ''}<th>Kênh</th><th>Nhu cầu / nội dung</th><th>Kết quả</th><th>Phản hồi</th><th>Ngày hẹn</th><th>Nhân viên</th><th>Thao tác</th></tr></thead><tbody>${r
          .map(
            (t) =>
              `<tr><td><button class="lnk" data-tv="${t.id}">${esc(t.id.slice(0, 11))}</button><div class="mut">${fdt(t.t)}</div></td>${
                global ? `<td><button class="lnk" data-kh="${t.x.id}">${esc(t.x.name)}</button><div class="mut">${t.x.id}</div></td>` : ''
              }<td>${esc(t.k)}${t.otherChannel ? ' · ' + esc(t.otherChannel) : ''}</td><td class="wrap"><b>${esc(t.need) || 'Chưa xác định'}</b><div>${esc(t.goal)}</div><div class="mut">${esc((t.nd || '').slice(0, 100))}</div></td><td class="wrap">${esc(t.kq)}${t.otherResult ? ' · ' + esc(t.otherResult) : ''}</td><td>${esc(t.reply)}</td><td>${fmtD(t.date)}</td><td>${esc(t.cs)}</td><td><div class="acts"><button class="btn sm" data-tv="${t.id}">Xem</button>${
                store.isC() && t.cs === ME.C[1] ? `<button class="btn sm" data-tve="${t.id}">Sửa</button>` : ''
              }</div></td></tr>`
          )
          .join('')}</tbody></table></div>`
      : '<div class="empty">Không có bản ghi tư vấn phù hợp</div>';
  }

  function locateTV(id) {
    for (const x of CRM.store.D) {
      const t = x.tv.find((item) => item.id === id);
      if (t) return [x, t];
    }
    return [];
  }

  function bindTV() {
    const V = getView();
    V.querySelectorAll('[data-tv]').forEach((b) => {
      b.onclick = () => viewTV(...locateTV(b.dataset.tv));
    });
    V.querySelectorAll('[data-tve]').forEach((b) => {
      b.onclick = () => tvDlg(...locateTV(b.dataset.tve));
    });
    V.querySelectorAll('[data-kh]').forEach((b) => {
      b.onclick = () => CRM.router.go('detail', { id: b.dataset.kh, dtab: 'info' });
    });
  }

  function viewTV(x, t) {
    const { store } = CRM;
    if (!x || !t || !['C', 'Q'].includes(store.S.role)) return;
    modal(`<h3>Chi tiết phiếu tư vấn</h3><div class="sub">${esc(t.id)} ${t.history.length ? ' · Đã chỉnh sửa' : ''}</div>${dl([
      ['Khách hàng', esc(`${x.id} – ${x.name}`)],
      ['Nhân viên', esc(t.cs)],
      ['Thời gian', fdt(t.t)],
      ['Kênh', esc(t.k + (t.otherChannel ? ' – ' + t.otherChannel : ''))],
      ['Khối lớp', esc(t.grade)],
      ['Nhu cầu học', esc(t.need) || '—'],
      ['Mục tiêu', esc(t.goal)],
      ['Nội dung', esc(t.nd) || '—'],
      ['Kết quả', esc(t.kq + (t.otherResult ? ' – ' + t.otherResult : ''))],
      ['Phản hồi', esc(t.reply)],
      ['Ngày hẹn', fmtD(t.date)],
      ['Ngày tạo', fdt(t.created)],
    ])}${
      t.profileSnapshot
        ? `<h4 style="margin-top:18px">Thông tin hồ sơ tại lần tư vấn</h4>${dl(PROFILE_FIELDS.map(([k, l]) => [l, esc(t.profileSnapshot[k]) || '—']))}`
        : ''
    }${
      t.history.length
        ? `<h4 style="margin-top:18px">Lịch sử chỉnh sửa</h4><div class="tw"><table><tr><th>Thời gian / Người sửa</th><th>Trường</th><th>Trước → Sau</th><th>Lý do</th></tr>${t.history
            .flatMap((h) =>
              h.changes.map(
                (c) =>
                  `<tr><td>${fdt(h.at)}<div>${esc(h.by)}</div></td><td>${esc(c[0])}</td><td class="wrap">${esc(c[1])} → ${esc(c[2])}</td><td class="wrap">${esc(h.reason)}</td></tr>`
              )
            )
            .join('')}</table></div>`
        : ''
    }<div class="row modal-foot"><button class="btn" id="openLead">Mở hồ sơ</button><div class="sp"></div><button class="btn" id="mC">Đóng</button>${
      store.isC() && t.cs === ME.C[1] ? '<button class="btn p" id="mS">Chỉnh sửa</button>' : ''
    }</div>`);
    $('mC').onclick = closeLayer;
    $('openLead').onclick = () => CRM.router.go('detail', { id: x.id, dtab: 'tv' });
    if ($('mS')) $('mS').onclick = () => tvDlg(x, t);
  }

  function profileEditor(x) {
    return `<div class="profile-fields"><div class="row"><b>Thông tin hồ sơ khách hàng</b><div class="sp"></div><span class="tag t1" id="tvMissing"></span></div><p class="profile-summary">Thông tin hiện tại tự điền. Bổ sung hoặc chỉnh sửa dữ liệu đã xác nhận trong lần tư vấn này. Không xóa thông tin cũ khi để trống.</p><div class="g2">${PROFILE_FIELDS.map(
      ([k, label, type, max]) =>
        field(
          'tvP_' + k,
          label,
          false,
          type === 'select'
            ? options('tvP_' + k, QH, x?.[k] || '')
            : input('tvP_' + k, k === 'phone' ? digits(x?.phone || '') : x?.[k] || '', type, max || 100)
        )
    ).join('')}</div></div>`;
  }

  function tvDlg(x, t = null) {
    const { store } = CRM;
    const L = getLayer();
    if (!store.isC() || (x && store.isPend(x)) || (t && t.cs !== ME.C[1])) {
      modal('<h3>Không có quyền thực hiện</h3><p>Hãy tiếp nhận hồ sơ trước. Chỉ nhân viên tạo phiếu được sửa.</p><button class="btn" id="mC">Đóng</button>');
      $('mC').onclick = closeLayer;
      return;
    }

    const d = t || {};
    const eligible = store.D.filter((y) => !store.isPend(y));
    const channel = CHANNEL.includes(d.k) ? d.k : d.k ? 'Khác' : '';

    modal(`<h3>${t ? 'Chỉnh sửa' : 'Thêm'} phiếu tư vấn</h3><p class="sub">US 3.1.1 / 3.1.3 · (*) Bắt buộc · Thông tin khách hàng được cập nhật cùng phiếu tư vấn</p><div class="stack"><div class="g2">${field(
      'tvX',
      'Khách hàng',
      true,
      x
        ? input('tvX', `${x.id} – ${x.name || x.contact || 'Chưa rõ tên'}`, 'text', 150, 'disabled')
        : options('tvX', eligible.map((y) => [y.id, `${y.id} – ${y.name || y.contact || 'Chưa rõ tên'}`]))
    )}${field('tvBy', 'Nhân viên (chỉ đọc)', false, input('tvBy', t?.cs || ME.C[1], 'text', 100, 'disabled'))}</div>${profileEditor(x)}<div class="sec">Thông tin trao đổi</div><div class="g2">${field(
      'tvT',
      'Thời gian trao đổi',
      true,
      input('tvT', (d.t || now()).replace(' ', 'T'), 'datetime-local')
    )}<div class="fl"><label for="tvK">Kênh liên lạc <i>*</i></label><div class="inline-other">${options('tvK', CHANNEL, channel)}<div id="tvKOther" ${channel !== 'Khác' ? 'hidden' : ''}>${input(
      'tvKO',
      d.otherChannel || (!CHANNEL.includes(d.k) ? d.k || '' : ''),
      'text',
      100,
      'placeholder="Nhập tên kênh khác *" aria-label="Tên kênh khác"'
    )}<div class="e" id="e_tvKO"></div></div></div><div class="e" id="e_tvK"></div><div class="h">Chọn Khác để nhập tên kênh ngay tại trường này.</div></div></div><div class="sec">Nhu cầu học tập</div><div class="g2">${field(
      'tvG',
      'Khối lớp',
      true,
      options('tvG', [6, 7, 8, 9, 10, 11, 12].map((n) => [n, 'Lớp ' + n]), d.grade || x?.grade || '')
    )}${field('tvL', 'Nhu cầu học', true, options('tvL', ['Lớp thường', 'Lớp chuyên'], d.need || x?.need || ''))}</div>${field(
      'tvGoal',
      'Mục tiêu học',
      true,
      area('tvGoal', d.goal || x?.goal || '', 500)
    )}${field('tvN', 'Nội dung trao đổi', false, area('tvN', d.nd || '', 2000))}<div class="sec">Kết quả tư vấn và liên hệ lại</div>${field(
      'tvR',
      'Kết quả tư vấn',
      true,
      options('tvR', RESULT, d.kq)
    )}<div id="tvROther">${field('tvRO', 'Thông tin kết quả khác', true, input('tvRO', d.otherResult || '', 'text', 100))}</div>${field(
      'tvReply',
      'Phản hồi của khách',
      true,
      options('tvReply', ['Đã phản hồi', 'Chưa phản hồi'], d.reply)
    )}${field(
      'tvDate',
      'Ngày liên hệ lại dự kiến',
      false,
      input('tvDate', d.date || '', 'date'),
      'Bắt buộc khi Hẹn liên hệ lại; từ hôm nay đến 365 ngày.'
    )}${t ? field('tvReason', 'Lý do chỉnh sửa', true, area('tvReason', '', 500)) : ''}${
      t
        ? '<label class="row"><input type="checkbox" id="tvSync"> Đồng thời cập nhật hồ sơ khách hàng từ phiếu đã sửa (chỉ chọn khi thông tin còn đúng hiện tại).</label>'
        : '<div class="alert a-ok">Khi lưu, thông tin đã bổ sung sẽ tự cập nhật vào hồ sơ khách hàng và nhật ký chỉnh sửa. Nguồn tiếp nhận ban đầu không thay đổi.</div>'
    }<div id="tvHint" class="alert a-warn" hidden></div></div>${footer(t ? 'Lưu thay đổi' : 'Lưu phiếu tư vấn')}`);

    L.querySelector('.modal').style.width = '860px';
    wireCounts();

    const selected = () => x || store.byId(pick('tvX'));
    function setMissing() {
      const y = selected();
      const n = y ? store.infoMissing(y).length : 0;
      $('tvMissing').textContent = y ? (n ? `Thiếu ${n} thông tin` : 'Đã đủ thông tin') : 'Chưa chọn hồ sơ';
      $('tvMissing').className = 'tag ' + (n ? 't1' : 't5');
    }

    function sync() {
      const k = pick('tvK');
      const r = pick('tvR');
      $('tvKOther').hidden = k !== 'Khác';
      $('tvROther').hidden = r !== 'Khác';
      if (k !== 'Khác') $('tvKO').value = '';
      if (r !== 'Khác') $('tvRO').value = '';
      $('tvDate').disabled = r === 'Khách từ chối';
      if (r === 'Khách từ chối') $('tvDate').value = '';
      $('tvDate').closest('.fl').querySelector('label').innerHTML =
        'Ngày liên hệ lại dự kiến ' + (r === 'Hẹn liên hệ lại' ? '<i>*</i>' : '<small class="nil">(không bắt buộc)</small>');
      const y = selected();
      $('tvHint').hidden = !y;
      $('tvHint').textContent = y ? 'Khách đang ở trạng thái ' + ST[y.st] : '';
      setMissing();
    }

    sync();
    $('mC').onclick = cancelDirty(L);
    if (!x) {
      $('tvX').onchange = () => {
        const y = selected();
        PROFILE_FIELDS.forEach(([k]) => {
          $('tvP_' + k).value = k === 'phone' ? digits(y?.phone || '') : y?.[k] || '';
        });
        $('tvG').value = y?.grade || '';
        $('tvL').value = y?.need || '';
        $('tvGoal').value = y?.goal || '';
        sync();
      };
    }
    $('tvK').onchange = () => {
      sync();
      if (pick('tvK') === 'Khác') $('tvKO').focus();
    };
    $('tvR').onchange = sync;

    $('mS').onclick = () => {
      const y = selected();
      const v = {
        t: pick('tvT').replace('T', ' '),
        k: pick('tvK'),
        otherChannel: pick('tvKO'),
        grade: +pick('tvG'),
        need: pick('tvL'),
        goal: pick('tvGoal'),
        nd: pick('tvN'),
        kq: pick('tvR'),
        otherResult: pick('tvRO'),
        reply: pick('tvReply'),
        date: pick('tvDate'),
      };
      const reason = pick('tvReason');
      const n = Date.now();
      const profile = {};
      PROFILE_FIELDS.forEach(([k]) => (profile[k] = pick('tvP_' + k)));
      profile.grade = v.grade;
      profile.need = v.need;
      profile.goal = v.goal;

      const er = {
        tvX: !y ? 'Vui lòng chọn khách hàng.' : '',
        tvT: !v.t
          ? 'Vui lòng chọn thời gian trao đổi.'
          : ts(v.t) > n + 60000
          ? 'Thời gian trao đổi không được lớn hơn thời điểm hiện tại.'
          : ts(v.t) < n - 30 * 86400000 && (!t || v.t !== t.t)
          ? 'Thời gian trao đổi không được sớm hơn 30 ngày.'
          : '',
        tvK: !v.k ? 'Vui lòng chọn kênh liên lạc.' : '',
        tvKO: v.k === 'Khác' && (!v.otherChannel || v.otherChannel.length > 100) ? 'Vui lòng nhập tên kênh khác từ 1–100 ký tự.' : '',
        tvG: !v.grade ? 'Vui lòng chọn khối lớp.' : '',
        tvL: !v.need ? 'Vui lòng chọn nhu cầu học.' : '',
        tvGoal: !v.goal ? 'Vui lòng nhập mục tiêu học.' : v.goal.length > 500 ? 'Mục tiêu học tối đa 500 ký tự.' : '',
        tvN: v.nd.length > 2000 ? 'Nội dung trao đổi tối đa 2000 ký tự.' : '',
        tvR: !v.kq ? 'Vui lòng chọn kết quả tư vấn.' : '',
        tvRO: v.kq === 'Khác' && !v.otherResult ? 'Vui lòng nhập thông tin kết quả tư vấn.' : '',
        tvReply: !v.reply
          ? 'Vui lòng chọn phản hồi của khách.'
          : (['Quan tâm', 'Khách từ chối'].includes(v.kq) && v.reply !== 'Đã phản hồi') || (v.kq === 'Chờ phản hồi' && v.reply !== 'Chưa phản hồi')
          ? 'Phản hồi không phù hợp với kết quả tư vấn.'
          : '',
        tvDate:
          v.kq === 'Hẹn liên hệ lại' && !v.date
            ? 'Vui lòng nhập ngày liên hệ lại dự kiến.'
            : v.date && (v.date < today() || ts(v.date) > n + 365 * 86400000) && (!t || v.date !== t.date)
            ? 'Ngày liên hệ lại phải từ hôm nay đến 365 ngày.'
            : '',
        tvReason: t && reason.length < 5 ? 'Lý do chỉnh sửa từ 5–500 ký tự.' : '',
      };

      for (const k of ['name', 'contact']) {
        er['tvP_' + k] = profile[k] && !nameValid(profile[k]) ? 'Họ tên từ 2–100 ký tự, không chứa số.' : '';
      }
      er.tvP_dob = profile.dob && profile.dob >= today() ? 'Ngày sinh phải trước ngày hiện tại.' : '';
      er.tvP_phone = profile.phone && !/^0\d{9}$/.test(profile.phone) ? 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.' : '';
      if (profile.rel === 'Học sinh tự đăng ký' && profile.name && profile.contact && norm(profile.name) !== norm(profile.contact)) {
        er.tvP_contact = 'Tên người liên hệ phải trùng tên học sinh tự đăng ký.';
      }
      if (!errors(er) || !y || store.isPend(y)) return;

      const doSync = !t || $('tvSync')?.checked;
      if (t && !doSync && PROFILE_FIELDS.some(([k]) => String(profile[k] || '') !== String(k === 'phone' ? digits(y.phone) : y[k] || ''))) {
        $('tvHint').hidden = false;
        $('tvHint').textContent = 'Bạn đã sửa thông tin hồ sơ. Chọn “Đồng thời cập nhật hồ sơ” nếu muốn lưu những thông tin này.';
        return;
      }

      if (profile.phone) profile.phone = pretty(profile.phone);
      const merged = { ...y };
      Object.entries(profile).forEach(([k, val]) => {
        if (val !== '' && val !== 0) merged[k] = val;
      });
      const dup =
        doSync &&
        merged.name &&
        merged.dob &&
        store.D.find((a) => a !== y && norm(a.name) === norm(merged.name) && a.dob === merged.dob && digits(a.phone) === digits(merged.phone));
      if (dup) {
        errors({ tvP_phone: 'Thông tin trùng hoàn toàn với hồ sơ ' + dup.id + '. Không lưu.' });
        return;
      }

      const fieldLabels = {
        t: 'Thời gian',
        k: 'Kênh',
        otherChannel: 'Kênh khác',
        grade: 'Khối lớp',
        need: 'Nhu cầu học',
        goal: 'Mục tiêu',
        nd: 'Nội dung',
        kq: 'Kết quả',
        otherResult: 'Kết quả khác',
        reply: 'Phản hồi',
        date: 'Ngày hẹn',
      };
      const changes = Object.keys(v)
        .filter((k) => String(t?.[k] ?? '') !== String(v[k] ?? ''))
        .map((k) => [fieldLabels[k], t?.[k] ?? '', v[k] ?? '']);

      const labels = Object.fromEntries(PROFILE_FIELDS.map(([k, l]) => [k, l]));
      Object.assign(labels, { grade: 'Khối lớp', need: 'Nhu cầu học', goal: 'Mục tiêu học' });
      const profileChanges = doSync
        ? Object.keys(profile).filter((k) => profile[k] !== '' && profile[k] !== 0 && String(y[k] ?? '') !== String(profile[k]))
        : [];

      const commit = () => {
        if (t) {
          if (!changes.length && !profileChanges.length) {
            $('tvHint').hidden = false;
            $('tvHint').textContent = 'Không có thay đổi nào để lưu.';
            return;
          }
          t.history.unshift({ at: now(), by: ME.C[1], reason, changes });
          Object.assign(t, v);
          t.profileSnapshot = { ...profile };
          y.log.unshift([now(), ME.C[1], 'Chỉnh sửa phiếu ' + t.id, '', reason]);
        } else {
          y.tv.push({ ...v, profileSnapshot: { ...profile }, id: uid('TV'), cs: ME.C[1], created: now(), history: [] });
          y.log.unshift([now(), ME.C[1], 'Thêm phiếu tư vấn', '', v.kq]);
          if (y.st === 0) {
            y.st = 1;
            y.log.unshift([now(), 'Hệ thống', 'Trạng thái chăm sóc', ST[0], ST[1]]);
          }
        }
        profileChanges.forEach((k) => {
          y.log.unshift([now(), ME.C[1], labels[k] + ' (qua phiếu tư vấn)', String(y[k] ?? ''), String(profile[k])]);
          y[k] = profile[k];
        });
        y.tv.sort((a, b) => b.t.localeCompare(a.t));
        closeLayer();
        CRM.router.render();
        toast(
          (t ? 'Cập nhật phiếu tư vấn thành công' : 'Thêm phiếu tư vấn thành công') +
            (profileChanges.length ? ` · Đã cập nhật ${profileChanges.length} trường hồ sơ` : '')
        );
      };

      const checkDuplicate = () => {
        if (y.tv.some((a) => a !== t && a.t === v.t && a.cs === ME.C[1] && a.nd === v.nd)) {
          ask('Đã tồn tại bản ghi tư vấn giống hệt. Bạn vẫn muốn lưu?', commit, () => {}, 'Vẫn lưu');
        } else {
          commit();
        }
      };

      const shared = doSync && digits(merged.phone) !== digits(y.phone) && store.D.filter((a) => a !== y && digits(a.phone) === digits(merged.phone));
      if (shared?.length) {
        ask('SĐT đang dùng cho ' + shared.map((a) => a.id).join(', ') + '. Xác nhận nếu đây là số liên hệ dùng chung.', checkDuplicate, () => {}, 'Vẫn lưu');
      } else {
        checkDuplicate();
      }
    };
  }

  /* --- Trang Tư vấn & Chăm sóc khách hàng --- */
  function consultPage() {
    const { store } = CRM;
    const F = store.filters;
    const V = getView();

    const r = store
      .allTV()
      .filter(
        (t) =>
          (!F.tvSearch || norm(`${t.id} ${t.x.id} ${t.x.name} ${t.nd} ${t.goal}`).includes(norm(F.tvSearch))) &&
          (!F.tvChannel || t.k === F.tvChannel) &&
          (!F.tvStaff || t.cs === F.tvStaff) &&
          (!F.tvResult || t.kq === F.tvResult) &&
          (!F.tvFrom || t.t.slice(0, 10) >= F.tvFrom) &&
          (!F.tvTo || t.t.slice(0, 10) <= F.tvTo)
      );

    const care = store.D.filter(
      (x) =>
        store.alerts(x).length &&
        (!F.careSearch ||
          norm(`${x.id} ${x.name} ${x.phone}`).includes(norm(F.careSearch)) ||
          (digits(F.careSearch).length >= 3 && digits(x.phone).includes(digits(F.careSearch)))) &&
        (!F.careType || store.alerts(x).includes(F.careType)) &&
        (!F.careStaff || x.cs === F.careStaff)
    );

    let pg = F.tvMode === 'history' ? F.tvPage : F.carePage;
    const total = F.tvMode === 'history' ? r.length : care.length;
    pg = Math.min(pg, Math.max(1, Math.ceil(total / 10)));
    if (F.tvMode === 'history') F.tvPage = pg;
    else F.carePage = pg;

    const alertTypes = ['CSKH chưa phản hồi', 'Khách chưa phản hồi', 'Quá lịch hẹn', 'Đến lịch hẹn'];

    V.innerHTML =
      title(
        'Tư vấn & chăm sóc khách hàng',
        'Lịch sử trao đổi, lịch hẹn và cảnh báo theo từng hồ sơ',
        store.isC() && F.tvMode === 'history' ? '<button class="btn p" id="tvGlobal">+ Thêm phiếu tư vấn</button>' : ''
      ) +
      `<div class="card"><div class="tabs"><button class="tab ${F.tvMode === 'history' ? 'on' : ''}" id="histTab">Lịch sử tư vấn</button><button class="tab ${F.tvMode === 'care' ? 'on' : ''}" id="careTab">Theo dõi CSKH <span class="cnt">${store.D.filter((x) => store.alerts(x).length).length}</span></button></div>${
        F.tvMode === 'history'
          ? `<div class="filters"><div class="search"><input id="tvSearch" placeholder="Mã phiếu, mã KH, tên, nội dung..." value="${esc(F.tvSearch)}"></div>${options('tvChannel', CHANNEL, F.tvChannel, 'Tất cả kênh')}${options('tvStaff', CS, F.tvStaff, 'Tất cả nhân viên')}${options('tvResult', RESULT, F.tvResult, 'Tất cả kết quả')}<label>Từ <input type="date" id="tvFrom" value="${F.tvFrom}"></label><label>Đến <input type="date" id="tvTo" value="${F.tvTo}"></label><button class="btn sm" id="applyTv">Tìm / lọc</button><button class="btn sm" id="resetTv">Đặt lại</button></div>${tvTable(
              r.slice((pg - 1) * 10, pg * 10)
            )}`
          : `<div class="g3" style="margin-bottom:16px">${alertTypes
              .map(
                (a) =>
                  `<button class="card stat mini-stat" data-alert="${a}"><span>${a}</span><strong>${store.D.filter((x) => store.alerts(x).includes(a)).length}</strong></button>`
              )
              .join('')}</div><div class="filters"><div class="search"><input id="careSearch" value="${esc(F.careSearch)}" placeholder="Tìm mã KH, tên, SĐT"></div>${options('careType', alertTypes, F.careType, 'Tất cả cảnh báo')}${options('careStaff', CS, F.careStaff, 'Tất cả CSKH')}<button class="btn sm" id="applyCare">Tìm / lọc</button><button class="btn sm" id="resetCare">Đặt lại</button></div>${
              care.length
                ? `<div class="tw"><table><tr><th>Khách hàng</th><th>SĐT / CSKH</th><th>Trạng thái</th><th>Liên hệ gần nhất</th><th>Ngày hẹn</th><th>Cảnh báo</th><th>Thao tác</th></tr>${care
                    .slice((pg - 1) * 10, pg * 10)
                    .map(
                      (x) =>
                        `<tr><td><button class="lnk" data-kh="${x.id}">${esc(x.name || 'Chưa rõ tên học sinh')}</button><div class="mut">${x.id} · ${x.grade ? 'Lớp ' + x.grade : 'Chưa rõ khối'}</div></td><td>${esc(x.phone)}<div class="mut">${esc(x.cs)}</div></td><td>${tag(x.st)}</td><td>${fdt(store.latest(x)?.t)}</td><td>${fmtD(store.latest(x)?.date)}</td><td class="wrap">${store
                          .alerts(x)
                          .map((a) => `<span class="tag t4">${a}</span>`)
                          .join(' ')}</td><td><button class="btn sm" data-care="${x.id}">Xem hồ sơ</button></td></tr>`
                    )
                    .join('')}</table></div>`
                : '<div class="empty">Không có khách hàng cần chăm sóc lại</div>'
            }`
      }<div class="pg"><span>${total} bản ghi · 10 dòng/trang</span><div class="sp"></div>${Array.from(
        { length: Math.max(1, Math.ceil(total / 10)) },
        (_, i) => `<button class="${pg === i + 1 ? 'on' : ''}" data-tvpg="${i + 1}">${i + 1}</button>`
      ).join('')}</div></div>`;

    $('histTab').onclick = () => {
      F.tvMode = 'history';
      consultPage();
    };
    $('careTab').onclick = () => {
      F.tvMode = 'care';
      consultPage();
    };
    if ($('tvGlobal')) $('tvGlobal').onclick = () => tvDlg();
    if ($('applyTv')) {
      $('applyTv').onclick = () => {
        const f = pick('tvFrom');
        const t = pick('tvTo');
        if (f && t && f > t) {
          alert('Từ ngày không được sau đến ngày');
          return;
        }
        F.tvSearch = pick('tvSearch');
        F.tvChannel = pick('tvChannel');
        F.tvStaff = pick('tvStaff');
        F.tvResult = pick('tvResult');
        F.tvFrom = f;
        F.tvTo = t;
        F.tvPage = 1;
        consultPage();
      };
      $('resetTv').onclick = () => {
        F.tvSearch = F.tvChannel = F.tvStaff = F.tvResult = F.tvFrom = F.tvTo = '';
        F.tvPage = 1;
        consultPage();
      };
    }
    if ($('applyCare')) {
      $('applyCare').onclick = () => {
        F.careSearch = pick('careSearch');
        F.careType = pick('careType');
        F.careStaff = pick('careStaff');
        F.carePage = 1;
        consultPage();
      };
      $('resetCare').onclick = () => {
        F.careSearch = F.careType = F.careStaff = '';
        F.carePage = 1;
        consultPage();
      };
    }
    V.querySelectorAll('[data-tvpg]').forEach((b) => {
      b.onclick = () => {
        if (F.tvMode === 'history') F.tvPage = +b.dataset.tvpg;
        else F.carePage = +b.dataset.tvpg;
        consultPage();
      };
    });
    V.querySelectorAll('[data-alert]').forEach((b) => {
      b.onclick = () => {
        F.careType = b.dataset.alert;
        F.carePage = 1;
        consultPage();
      };
    });
    V.querySelectorAll('[data-care]').forEach((b) => {
      b.onclick = () => CRM.router.go('detail', { id: b.dataset.care, dtab: 'care' });
    });
    bindTV();
  }

  CRM.modules.consult = {
    render: consultPage,
    tvTable,
    bindTV,
    viewTV,
    tvDlg,
  };
})();
