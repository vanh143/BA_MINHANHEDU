/* ==========================================================================
   MODULE CUSTOMERS: Quản lý hồ sơ khách hàng (Danh sách, Online chờ tiếp nhận,
                     Thêm/Sửa, Chi tiết hồ sơ, Cập nhật trạng thái, Xuất Excel)
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { ST, KENH, CS, QH, TVK, ME, STATUS_TRANSITIONS } = CRM.cfg;
  const { $, pick, esc, norm, digits, pretty, fmtD, fdt, now, today, ini, nameValid } = CRM.utils;
  const { tag, levelBadge, selX, options, field, input, area, dl, footer, toast, modal, closeLayer, errors, wireCounts, cancelDirty, getView, getLayer } = CRM.ui;

  function rows() {
    const { store } = CRM;
    const S = store.S;
    const on = S.tab === 'online';
    let r = on ? store.pending() : store.D.slice();
    const q = norm(S.q);
    const qd = digits(S.q);
    if (q) {
      r = r.filter(
        (x) =>
          norm(`${x.id} ${x.hs} ${x.name} ${x.contact}`).includes(q) ||
          (qd.length >= 3 && digits(x.phone).includes(qd))
      );
    }
    if (!on) {
      if (S.fk) r = r.filter((x) => x.ch === S.fk);
      if (S.fg) r = r.filter((x) => String(x.grade) === S.fg);
      if (S.fs !== '') r = r.filter((x) => String(x.st) === S.fs);
    }
    if (on) {
      r.sort((a, b) => (a.created < b.created ? -1 : 1));
    } else {
      const [k, d] = S.sort;
      r.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * d);
    }
    return r;
  }

  function hasFilter() {
    const S = CRM.store.S;
    return S.q.trim() || (S.tab === 'all' ? S.fk || S.fg || S.fs !== '' : S.tab === 'tv' ? S.tk || S.tc : false);
  }

  /* --- Danh sách khách hàng --- */
  function vList() {
    const { store } = CRM;
    const S = store.S;
    const V = getView();
    const P = store.pending().length;

    V.innerHTML = `<div class="row"><div><h1>Quản lý khách hàng</h1><div class="sub">Hồ sơ khách hàng tư vấn và học sinh của trung tâm</div></div><div class="sp"></div>
      <button class="btn" id="bExp">⭳ Xuất Excel</button>${store.isC() ? '<button class="btn p" id="bAdd">+ Thêm khách hàng</button>' : ''}</div>
      <div class="card"><div class="tabs" role="tablist"><button class="tab ${S.tab === 'all' ? 'on' : ''}" data-tab="all">Tất cả hồ sơ</button>${store.isC() ? `<button class="tab ${S.tab === 'online' ? 'on' : ''}" data-tab="online">Hồ sơ online chờ tiếp nhận${P ? `<span class="cnt">${P}</span>` : ''}</button>` : ''}</div>
      <div class="filters"><div class="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="fq" type="search" placeholder="${S.tab !== 'tv' ? 'Tìm theo mã KH, họ tên, SĐT…' : 'Tìm theo mã KH, họ tên, nội dung tư vấn…'}" value="${esc(S.q)}" autocomplete="off"></div>
      ${
        S.tab === 'online'
          ? ''
          : S.tab === 'all'
          ? `${selX('fk', 'Tất cả kênh liên hệ', [...KENH, 'Form đăng ký online'], S.fk)}${selX(
              'fg',
              'Tất cả khối',
              [6, 7, 8, 9, 10, 11, 12].map((g) => [g, 'Lớp ' + g]),
              S.fg
            )}${selX(
              'fs',
              'Tất cả trạng thái',
              ST.map((x, i) => [i, x]),
              S.fs
            )}`
          : `${selX('tk', 'Tất cả kênh tư vấn', TVK, S.tk)}${selX('tc', 'Tất cả nhân viên', CS, S.tc)}`
      }
      <button class="btn sm" id="fClr" style="display:none">✕ Xóa bộ lọc</button></div><div id="tbl"></div></div>
      <div class="note">Dữ liệu mẫu được lưu trong trình duyệt. Tìm kiếm không phân biệt dấu. Đổi vai trò ở góc trên để xem quyền của CSKH và Quản lý.</div>`;

    const fq = $('fq');
    let comp = false;
    let tm;
    const apply = () => {
      S.q = fq.value;
      S.page = 1;
      drawTable();
    };
    fq.addEventListener('compositionstart', () => (comp = true));
    fq.addEventListener('compositionend', () => {
      comp = false;
      apply();
    });
    fq.addEventListener('input', () => {
      if (comp) return;
      clearTimeout(tm);
      tm = setTimeout(apply, 150);
    });
    ['fk', 'fg', 'fs', 'tk', 'tc'].forEach((k) => {
      const e = $(k);
      if (e)
        e.onchange = () => {
          S[k] = e.value;
          S.page = 1;
          drawTable();
        };
    });
    $('fClr').onclick = () => {
      Object.assign(S, { q: '', fk: '', fg: '', fs: '', tk: '', tc: '', page: 1 });
      vList();
    };
    const bA = $('bAdd');
    if (bA) bA.onclick = () => CRM.router.go('add');
    const bE = $('bExp');
    if (bE) bE.onclick = exportDlg;

    drawTable();
  }

  function drawTable() {
    const { store } = CRM;
    const S = store.S;
    const V = getView();
    store.refreshCold();

    const clr = $('fClr');
    if (clr) clr.style.display = hasFilter() ? '' : 'none';

    const pager = (n, tot, pages, unit) =>
      `<div class="pg"><span style="color:var(--mute);font-size:13px">${
        hasFilter() ? `Tìm thấy <b>${n}</b> / ${tot} ${unit}` : `Tổng: <b>${n}</b> ${unit}`
      }</span><div class="sp"></div>${Array.from(
        { length: pages },
        (_, i) => `<button class="${S.page === i + 1 ? 'on' : ''}" data-pg="${i + 1}">${i + 1}</button>`
      ).join('')}</div>`;

    const per = 8;
    const r = rows();
    const pages = Math.max(1, Math.ceil(r.length / per));
    if (S.page > pages) S.page = pages;
    const sl = r.slice((S.page - 1) * per, S.page * per);
    const on = S.tab === 'online';
    const th = (k, l) => `<th class="s" data-sort="${k}">${l}${S.sort[0] === k ? (S.sort[1] > 0 ? ' ↑' : ' ↓') : ''}</th>`;

    $('tbl').innerHTML = !r.length
      ? `<div class="empty">${
          hasFilter()
            ? 'Không tìm thấy hồ sơ phù hợp với điều kiện tìm kiếm/lọc'
            : on
            ? 'Không có hồ sơ chờ tiếp nhận'
            : 'Chưa có hồ sơ khách hàng'
        }</div>`
      : `<div class="tw"><table>
        ${
          on
            ? `<thead><tr><th>Mã KH</th><th>Họ tên học sinh</th><th>Khối</th><th>Người liên hệ</th><th>SĐT</th><th>Thời gian gửi form</th><th>Thao tác</th></tr></thead><tbody>
              ${sl
                .map(
                  (x) => `<tr><td><b>${x.id}</b></td><td>${esc(x.name || 'Chưa rõ tên học sinh')} ${store.samePhone(x).length ? '<span class="tag dup">Trùng SĐT</span>' : ''}</td><td>${x.grade ? 'Lớp ' + x.grade : 'Chưa rõ khối'}</td><td>${esc(x.contact)}</td><td>${esc(x.phone)}</td><td>${fdt(x.created)}</td>
                  <td><div class="acts"><button class="ib v" data-peek="${x.id}" title="Xem" aria-label="Xem hồ sơ ${x.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg></button><button class="btn p sm" data-recv="${x.id}">Tiếp nhận</button></div></td></tr>`
                )
                .join('')}`
            : `<thead><tr>${th('id', 'Mã KH')}${th('name', 'Họ tên học sinh')}${th('grade', 'Khối')}<th>Người liên hệ</th><th>SĐT</th><th>Kênh liên hệ</th><th>Trạng thái chăm sóc</th><th>CSKH phụ trách</th>${th('created', 'Ngày tạo')}<th>Liên hệ gần nhất</th><th>Ngày hẹn</th><th>Cảnh báo</th><th>Thao tác</th></tr></thead><tbody>
              ${sl
                .map((x) => {
                  const t = store.latest(x);
                  return `<tr><td><b>${x.id}</b></td><td>${x.cold ? '<span class="warn" title="Cảnh báo khách nguội">⚠</span> ' : ''}${esc(x.name || 'Chưa rõ tên học sinh')}</td><td>${x.grade ? 'Lớp ' + x.grade : 'Chưa rõ khối'}</td><td>${esc(x.contact)}</td><td>${esc(x.phone)}</td><td>${esc(x.ch)}</td><td>${tag(x.st)}</td><td>${esc(x.cs) || '—'}</td><td>${fmtD(x.created.slice(0, 10))}</td><td>${fdt(t?.t)}</td><td>${fmtD(t?.date)}</td><td>${store.alerts(x).map((a) => `<span class="tag t4">${a}</span>`).join(' ') || '—'}</td>
                  <td><div class="acts"><button class="ib v" data-open="${x.id}" title="Xem" aria-label="Xem hồ sơ ${x.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg></button>${store.isC() ? `<button class="ib e" data-edit="${x.id}" title="Sửa" aria-label="Sửa hồ sơ ${x.id}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.85.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.85Z"/></svg></button>` : ''}<button class="ib more" data-more="${x.id}" title="Thao tác khác" aria-label="Thao tác khác">⋮</button>${store.isC() && !store.isPend(x) ? `<button class="ib blue" data-quicktv="${x.id}" title="Thêm phiếu tư vấn">＋</button>` : ''}</div></td></tr>`;
                })
                .join('')}`
        }
        </tbody></table></div>${pager(r.length, on ? store.pending().length : store.D.length, pages, 'hồ sơ')}`;

    V.querySelectorAll('[data-more]').forEach((b) => {
      b.onclick = () => leadActions(store.byId(b.dataset.more));
    });
    V.querySelectorAll('[data-quicktv]').forEach((b) => {
      b.onclick = () => CRM.modules.consult.tvDlg(store.byId(b.dataset.quicktv));
    });
  }

  /* --- Menu thao tác nhanh của hồ sơ --- */
  function leadActions(x) {
    if (!x) return;
    const { store } = CRM;
    modal(`<h3>Thao tác · ${esc(x.id)}</h3><p>${esc(x.name || 'Chưa rõ tên học sinh')} · ${tag(x.st)}</p><div class="action-list"><button class="btn" id="laView">Xem hồ sơ</button><button class="btn" id="laHist">Lịch sử tư vấn</button><button class="btn" id="laTest">Kết quả test</button><button class="btn" id="laCare">Theo dõi CSKH</button>${
      store.isC()
        ? store.isPend(x)
          ? '<button class="btn p" id="laRecv">Tiếp nhận</button>'
          : '<button class="btn p" id="laAdd">Thêm phiếu tư vấn</button><button class="btn" id="laSt">Cập nhật trạng thái</button><button class="btn" id="laSend">Tạo link kiểm tra</button>'
        : ''
    }</div><button class="btn" id="mC" style="margin-top:12px">Đóng</button>`);
    $('mC').onclick = closeLayer;
    for (const [id, tab] of [
      ['laView', 'info'],
      ['laHist', 'tv'],
      ['laTest', 'test'],
      ['laCare', 'care'],
    ]) {
      $(id).onclick = () => CRM.router.go('detail', { id: x.id, dtab: tab });
    }
    if ($('laRecv')) $('laRecv').onclick = () => receive(x.id);
    if ($('laAdd')) $('laAdd').onclick = () => CRM.modules.consult.tvDlg(x);
    if ($('laSt')) $('laSt').onclick = () => statusDlg(x);
    if ($('laSend')) $('laSend').onclick = () => CRM.modules.testing.sendTest(x);
  }

  /* --- Xem nhanh & Tiếp nhận hồ sơ online --- */
  function peek(id) {
    const { store } = CRM;
    const L = getLayer();
    const x = store.byId(id);
    if (!x) return;
    const sp = store.samePhone(x);
    L.innerHTML = `<div class="ov" style="place-items:stretch end;padding:0"><div class="drawer" role="dialog" aria-modal="true">
      <div class="row"><b style="font-size:16px">${x.id} – ${esc(x.name || 'Chưa rõ tên học sinh')}</b><div class="sp"></div><button class="btn sm" id="dX" aria-label="Đóng">✕</button></div>
      <div style="margin:6px 0 14px">${tag(x.st)} <span style="color:var(--mute);font-size:12.5px">Gửi lúc ${x.created.slice(11)} ${fmtD(x.created.slice(0, 10))}</span></div>
      ${sp.length ? `<div class="alert a-warn" style="margin-bottom:12px"><b>Số điện thoại đã được dùng ở hồ sơ khác</b><br>${sp.map((y) => `${y.id} · ${esc(y.name)} · Lớp ${y.grade}`).join('<br>')}</div>` : ''}
      <div class="kv"><span>Ngày sinh</span><b>${fmtD(x.dob)}</b><span>Trường</span><b>${esc(x.school)}</b><span>Khối</span><b>${x.grade ? 'Lớp ' + x.grade : 'Chưa rõ khối'}</b><span>Nhu cầu</span><b>${x.need}</b><span>Người liên hệ</span><b>${esc(x.contact)} (${x.rel})</b><span>SĐT</span><b>${esc(x.phone)}</b><span>Ghi chú</span><b>${esc(x.note) || '—'}</b></div>
      <div class="row" style="margin-top:18px"><button class="btn" id="dE">Chỉnh sửa</button><div class="sp"></div><button class="btn p" id="dR">Tiếp nhận hồ sơ</button></div></div></div>`;
    $('dX').onclick = closeLayer;
    $('dE').onclick = () => CRM.router.go('edit', { id });
    $('dR').onclick = () => receive(id);
  }

  function receive(id, afterReceive = null) {
    const { store } = CRM;
    const x = store.byId(id);
    if (!store.isC() || !x || !store.isPend(x)) {
      toast('Hồ sơ không còn chờ tiếp nhận');
      return;
    }
    if (x.taken) {
      modal(`<h3>Không thể tiếp nhận</h3><p>Hồ sơ <b>${x.id}</b> đã được <b>${x.taken}</b> tiếp nhận lúc ${now().slice(11)}.</p><div class="row"><div class="sp"></div><button class="btn p" id="mOk">Đã hiểu</button></div>`);
      $('mOk').onclick = () => {
        x.cs = x.taken;
        x.recv = now();
        delete x.taken;
        store.persist();
        CRM.router.go('list');
      };
      return;
    }
    modal(`<h3>Tiếp nhận hồ sơ online</h3><p>${esc(x.id)} · ${esc(x.name || 'Chưa rõ tên học sinh')}</p>${
      store.samePhone(x).length ? '<div class="alert a-warn">Có hồ sơ dùng cùng số điện thoại. Kiểm tra trước khi tiếp nhận.</div>' : ''
    }<p>Nhân viên tiếp nhận: <b>${ME.C[1]}</b>. Trạng thái vẫn là Mới.</p>${footer(afterReceive ? 'Tiếp nhận và thêm phiếu' : 'Xác nhận tiếp nhận')}`);
    $('mC').onclick = closeLayer;
    $('mS').onclick = () => {
      if (!store.isPend(x)) return;
      x.cs = ME.C[1];
      x.recv = now();
      x.log.unshift([now(), ME.C[1], 'CSKH phụ trách', '(trống)', x.cs]);
      closeLayer();
      store.S.module = 'customers';
      CRM.router.render();
      store.persist();
      toast('Tiếp nhận hồ sơ thành công');
      if (!store.isPend(x) && typeof afterReceive === 'function') afterReceive();
    };
  }

  /* --- Thêm & Chỉnh sửa hồ sơ khách hàng --- */
  function vForm(x) {
    const { store } = CRM;
    const V = getView();
    const ed = !!x;
    const online = ed && x.ch === 'Form đăng ký online';
    const notRecv = online && !x.cs;
    const v = x ? { ...x } : { name: '', dob: '', school: '', grade: '', need: '', rel: '', contact: '', phone: '', addr: '', ch: '', cs: ME.C[1], note: '' };

    const sel = (id, opts, val, dis) =>
      `<select id="${id}" ${dis ? 'disabled' : ''}><option value="">— Chọn —</option>${opts
        .map((o) => {
          const a = Array.isArray(o) ? o : [o, o];
          return `<option ${String(val) === String(a[0]) ? 'selected' : ''} value="${esc(a[0])}">${esc(a[1])}</option>`;
        })
        .join('')}</select>`;

    const f = (id, l, req, inp, h = '') =>
      `<div class="fl"><label for="${id}">${l}${req ? ' <i>*</i>' : ' <small class="nil">(không bắt buộc)</small>'}</label>${inp}<div class="e" id="e_${id}"></div>${h ? `<div class="h">${h}</div>` : ''}</div>`;

    V.innerHTML = `<button class="btn sm" id="fBack">‹ Quay lại</button><h1 style="margin-top:10px">${ed ? 'Chỉnh sửa hồ sơ khách hàng' : 'Thêm hồ sơ khách hàng'}</h1>
      <div class="sub">Các trường có dấu <span class="warn">*</span> là bắt buộc. Có thể lưu hồ sơ chưa đầy đủ với SĐT và ít nhất một tên học sinh/người liên hệ, sau đó bổ sung qua phiếu tư vấn.${ed ? ` · Mã KH: <b>${x.id}</b>${x.hs ? ` · Mã HS: <b>${x.hs}</b>` : ''} · ${tag(x.st)}` : ''}</div>
      <div class="stack" id="frm">${ed && x.hs ? '<div class="alert a-ok">Hồ sơ đã có tài khoản học sinh. Đổi số điện thoại sẽ <b>không</b> tự đổi mật khẩu đăng nhập của học sinh.</div>' : ''}
      <div id="topMsg"></div>
      <div class="card"><div class="sec">Thông tin học sinh</div><div class="g3">
      ${f('name', 'Họ và tên học sinh', 0, `<input id="name" value="${esc(v.name)}" maxlength="100">`)}${f('dob', 'Ngày sinh', 0, `<input id="dob" type="date" value="${esc(v.dob)}">`)}${f('school', 'Trường đang học', 0, `<input id="school" value="${esc(v.school)}" maxlength="150">`)}
      ${f('grade', 'Khối lớp', 0, sel('grade', [6, 7, 8, 9, 10, 11, 12].map((g) => [g, 'Lớp ' + g]), v.grade))}${f('need', 'Nhu cầu học', 0, sel('need', ['Lớp thường', 'Lớp chuyên'], v.need))}</div></div>
      <div class="card"><div class="sec">Thông tin liên hệ</div><div class="g3">
      ${f('rel', 'Quan hệ với học sinh', 0, sel('rel', QH, v.rel))}${f('contact', 'Họ tên người liên hệ', 0, `<input id="contact" value="${esc(v.contact)}" maxlength="100">`)}${f('phone', 'Số điện thoại liên hệ', 1, `<input id="phone" inputmode="numeric" value="${esc(digits(v.phone))}" maxlength="10">`)}
      </div><div style="margin-top:14px">${f('addr', 'Địa chỉ', 0, `<input id="addr" maxlength="255" value="${esc(v.addr)}">`)}</div></div>
      <div class="card"><div class="sec">Thông tin tiếp nhận</div><div class="g2">
      ${f('ch', 'Kênh liên hệ', 1, online ? '<select id="ch" disabled><option>Form đăng ký online</option></select>' : sel('ch', KENH, v.ch), online ? 'Khóa vì hồ sơ đến từ form online' : '')}
      ${f('cs', 'CSKH phụ trách', !notRecv, notRecv ? '<select id="cs" disabled><option value="">(chưa tiếp nhận)</option></select>' : sel('cs', CS, v.cs), notRecv ? 'Gán qua nút "Tiếp nhận" ở tab hồ sơ online' : '')}
      </div><div style="margin-top:14px">${f('note', 'Ghi chú chi tiết yêu cầu', 0, `<textarea id="note" maxlength="1000">${esc(v.note)}</textarea>`)}</div></div>
      <div class="row"><div class="sp"></div><button class="btn" id="fCancel">Hủy</button><button class="btn p" id="fSave" ${ed ? 'disabled' : ''}>💾 Lưu</button></div></div>`;

    const ids = ['name', 'dob', 'school', 'grade', 'need', 'rel', 'contact', 'phone', 'addr', 'ch', 'cs', 'note'];
    const read = () => {
      const o = {};
      ids.forEach((k) => {
        o[k] = $(k).disabled ? (x ? x[k] : '') : $(k).value.trim();
      });
      return o;
    };
    const orig = JSON.stringify(read());
    const dirty = () => JSON.stringify(read()) !== orig;

    $('frm').addEventListener('input', (e) => {
      if (ed) $('fSave').disabled = !dirty();
      if (e.target.id === 'rel' || e.target.id === 'name') {
        if ($('rel').value === 'Học sinh tự đăng ký' && (!$('contact').value || e.target.id === 'rel')) {
          $('contact').value = $('name').value;
        }
      }
    });
    $('rel').addEventListener('change', () => {
      if ($('rel').value === 'Học sinh tự đăng ký') $('contact').value = $('name').value;
      if (ed) $('fSave').disabled = !dirty();
    });

    const back = () => (ed ? CRM.router.go('detail', { id: x.id }) : CRM.router.go('list'));
    const leave = () => {
      if (!dirty()) return back();
      modal('<h3>Dữ liệu chưa được lưu</h3><p>Bạn có chắc muốn thoát? Các thay đổi sẽ không được lưu.</p><div class="row"><div class="sp"></div><button class="btn" id="mNo">Ở lại</button><button class="btn p" id="mYes">Thoát</button></div>');
      $('mNo').onclick = closeLayer;
      $('mYes').onclick = back;
    };
    $('fBack').onclick = leave;
    $('fCancel').onclick = leave;

    $('fSave').onclick = () => {
      const o = read();
      const er = {};
      if (!o.name && !o.contact) er.name = 'Nhập tên học sinh hoặc tên người liên hệ';
      else if (o.name && (!nameValid(o.name) || /[0-9!@#$%^&*()_+=\[\]{};:"\\|,.<>\/?~]/.test(o.name))) er.name = 'Họ và tên không đúng định dạng';
      if (o.dob && o.dob >= today()) er.dob = 'Ngày sinh không hợp lệ';
      if (o.school.length > 150) er.school = 'Tên trường tối đa 150 ký tự';
      if (o.contact && !nameValid(o.contact)) er.contact = 'Họ tên người liên hệ không đúng định dạng';
      else if (!nameValid(o.contact)) er.contact = 'Họ tên người liên hệ không hợp lệ';
      if (!o.phone) er.phone = 'Số điện thoại không được để trống';
      else if (!/^0\d{9}$/.test(o.phone)) er.phone = 'Số điện thoại không đúng định dạng';
      if (!online && !o.ch) er.ch = 'Vui lòng chọn kênh liên hệ';
      if (!notRecv && !o.cs) er.cs = 'Vui lòng chọn CSKH phụ trách';
      if (o.addr.length > 255) er.addr = 'Vượt quá số ký tự cho phép';
      if (o.note.length > 1000) er.note = 'Vượt quá số ký tự cho phép';

      ids.forEach((k) => {
        $('e_' + k).textContent = er[k] || '';
        $(k).classList.toggle('bad', !!er[k]);
      });
      $('topMsg').innerHTML = '';
      if (Object.keys(er).length) {
        $(Object.keys(er)[0]).focus();
        return;
      }

      const others = store.D.filter((y) => !x || y.id !== x.id);
      const full = o.name && o.dob && others.find((y) => norm(y.name) === norm(o.name) && y.dob === o.dob && digits(y.phone) === o.phone);
      if (full) {
        $('topMsg').innerHTML = `<div class="alert a-err"><b>Hồ sơ khách hàng đã tồn tại (Mã: ${full.id})</b><br>Trùng Họ tên + Ngày sinh + SĐT. ${ed ? 'Không lưu thay đổi, vui lòng sửa lại.' : 'Không tạo hồ sơ mới.'} <button class="lnk" id="openDup">Mở hồ sơ ${full.id}</button></div>`;
        $('openDup').onclick = () => CRM.router.go('detail', { id: full.id, dtab: 'info' });
        scrollTo(0, 0);
        return;
      }

      const phoneChanged = !ed || o.phone !== digits(x.phone);
      const sp = phoneChanged ? others.filter((y) => digits(y.phone) === o.phone) : [];
      if (sp.length) {
        modal(`<h3>⚠ Số điện thoại đã được sử dụng</h3><p style="color:var(--mute)">SĐT <b>${pretty(o.phone)}</b> đang dùng cho hồ sơ khác. Nếu đây là gia đình nhiều con, chọn "Vẫn lưu".</p>
          <div class="tw"><table><thead><tr><th>Mã KH</th><th>Họ tên học sinh</th><th>Khối</th><th>Người liên hệ</th></tr></thead><tbody>${sp
            .map((y) => `<tr><td><b>${y.id}</b></td><td>${esc(y.name)}</td><td>Lớp ${y.grade}</td><td>${esc(y.contact)}</td></tr>`)
            .join('')}</tbody></table></div>
          <div class="row" style="margin-top:14px"><div class="sp"></div><button class="btn" id="mBack">Quay lại sửa</button><button class="btn p" id="mSave">Vẫn lưu</button></div>`);
        $('mBack').onclick = () => {
          closeLayer();
          $('phone').focus();
        };
        $('mSave').onclick = () => commit(o);
        return;
      }
      commit(o);
    };

    function commit(o) {
      o.phone = pretty(o.phone);
      o.grade = o.grade ? +o.grade : '';
      if (!ed) {
        const id = 'KH26' + String(++store.seq).padStart(4, '0');
        const n = store.makeCustomer(id, o.name, o.dob, o.school, o.grade, o.need, o.rel, o.contact, o.phone, o.addr, o.ch, o.cs, 0, now());
        n.note = o.note;
        n.log = [[now(), ME.C[1], 'Tạo hồ sơ', '', '']];
        store.D.unshift(n);
        CRM.router.go('detail', { id, dtab: 'info' });
        toast('Thêm hồ sơ khách hàng thành công');
        return;
      }
      const labels = {
        name: 'Họ tên',
        dob: 'Ngày sinh',
        school: 'Trường',
        grade: 'Khối',
        need: 'Nhu cầu học',
        rel: 'Quan hệ',
        contact: 'Người liên hệ',
        phone: 'SĐT',
        addr: 'Địa chỉ',
        ch: 'Kênh liên hệ',
        cs: 'CSKH phụ trách',
        note: 'Ghi chú',
      };
      Object.keys(labels).forEach((k) => {
        if (String(x[k] ?? '') !== String(o[k] ?? '') && !(k === 'ch' && online) && !(k === 'cs' && notRecv)) {
          x.log.unshift([now(), ME.C[1], labels[k], String(x[k] ?? ''), String(o[k] ?? '')]);
          x[k] = o[k];
        }
      });
      CRM.router.go('detail', { id: x.id, dtab: 'info' });
      toast('Cập nhật hồ sơ khách hàng thành công');
    }
  }

  /* --- Chi tiết hồ sơ khách hàng --- */
  function vDetail() {
    const { store } = CRM;
    const S = store.S;
    const V = getView();
    store.refreshCold();

    const x = store.byId(S.id);
    if (!x) {
      V.innerHTML = '<div class="card empty">Không tìm thấy hồ sơ<br><br><button class="btn" id="b0">Quay lại danh sách</button></div>';
      $('b0').onclick = () => CRM.router.go('list');
      return;
    }

    const sp = store.samePhone(x);
    const tabs = [
      ['info', 'Thông tin chung'],
      ['tv', `Lịch sử tư vấn (${x.tv.length})`],
      ['test', 'Kết quả test đầu vào'],
      ['log', `Nhật ký chỉnh sửa (${x.log.length})`],
      ['care', 'Theo dõi CSKH'],
    ];

    let body = '';
    if (S.dtab === 'info') {
      body = `<div class="dgrid"><div class="card sheet">
        <section><h4>Thông tin học sinh</h4>${dl([
          ['Họ và tên', esc(x.name)],
          ['Ngày sinh', fmtD(x.dob)],
          ['Trường đang học', esc(x.school)],
          ['Khối lớp', x.grade ? 'Lớp ' + x.grade : 'Chưa cập nhật'],
          ['Nhu cầu học', esc(x.need) || 'Chưa cập nhật'],
          ['Trình độ đầu vào', levelBadge(x.level)],
          ['Mục tiêu học', esc(x.goal) || 'Chưa cập nhật'],
        ])}</section>
        <section><h4>Thông tin liên hệ</h4>${dl([
          ['Người liên hệ', esc(x.contact)],
          ['Quan hệ', x.rel],
          ['Số điện thoại', esc(x.phone)],
          ['Địa chỉ', esc(x.addr) || '<span class="nil">Chưa có</span>'],
        ])}</section>
        <section><h4>Thông tin tiếp nhận</h4>${dl([
          ['Kênh liên hệ', esc(x.ch)],
          ['Ngày tạo', fdt(x.created)],
          ['Thời điểm tiếp nhận', x.recv ? fdt(x.recv) : '<span class="nil">Chưa tiếp nhận</span>'],
          ['CSKH phụ trách', esc(x.cs) || '<span class="nil">Chưa có</span>'],
        ])}</section></div>
        <aside class="aside"><div class="card"><h4>Ghi chú yêu cầu</h4><p class="memo">${esc(x.note) || '<span class="nil">Không có ghi chú</span>'}</p></div>
        <div class="card"><h4>Hồ sơ liên quan <span class="nil">· cùng SĐT</span></h4>${
          sp.length
            ? `<ul class="rel">${sp
                .map(
                  (y) =>
                    `<li><button class="relb" data-go="${y.id}"><span class="av sm">${ini(y.name)}</span><span><b>${esc(y.name)}</b><small>${y.id} · Lớp ${y.grade}</small></span>${tag(y.st)}</button></li>`
                )
                .join('')}</ul>`
            : '<p class="nil" style="margin:0">Không có hồ sơ dùng chung số điện thoại</p>'
        }</div></aside></div>`;
    } else if (S.dtab === 'tv') {
      body = `<div class="card"><div class="row"><div><b>Phiếu tư vấn (${x.tv.length})</b><div class="mut">Lưu toàn bộ các lần trao đổi với khách hàng.</div></div><div class="sp"></div></div>${
        store.isC() && store.isPend(x)
          ? '<div class="alert a-warn" style="margin-top:12px">Hồ sơ online chưa được tiếp nhận. Nhấn Thêm phiếu tư vấn ở đầu hồ sơ để xác nhận tiếp nhận trước khi mở phiếu.</div>'
          : ''
      }${
        x.tv.length
          ? CRM.modules.consult.tvTable(
              x.tv.map((t) => ({ ...t, x })),
              false
            )
          : `<div class="empty" style="padding:42px 16px"><div style="font-size:32px;color:var(--g);margin-bottom:8px">✎</div><b>Chưa có phiếu tư vấn nào</b><p>${
              store.isC() ? 'Nhấn Thêm phiếu tư vấn ở đầu hồ sơ để ghi nhận lần trao đổi đầu tiên.' : 'Hồ sơ chưa có lịch sử tư vấn.'
            }</p></div>`
      }</div>`;
    } else if (S.dtab === 'test') {
      body = `<div class="card">${
        store.isC() && !store.isPend(x)
          ? '<div class="row"><b>Kiểm tra đầu vào</b><div class="sp"></div><button class="btn p" id="newTest">Tạo link test</button></div>'
          : ''
      }${CRM.modules.testing.testTable(store.tests.filter((t) => t.kh === x.id))}</div>`;
    } else if (S.dtab === 'log') {
      body = `<div class="card">${
        x.log.length
          ? `<div class="tw"><table><thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Trường</th><th>Giá trị cũ → mới</th></tr></thead><tbody>${x.log
              .map(
                (l) =>
                  `<tr><td>${fdt(l[0])}</td><td>${esc(l[1])}</td><td>${esc(l[2])}</td><td>${
                    l[3] || l[4]
                      ? `<s style="color:var(--mute)">${esc(l[3]) || '(trống)'}</s> → <span style="font-weight:600">${esc(l[4])}</span>`
                      : '—'
                  }</td></tr>`
              )
              .join('')}</tbody></table></div>`
          : '<div class="empty">Chưa có thay đổi nào. Thử bấm "Chỉnh sửa", đổi một trường rồi lưu.</div>'
      }</div>`;
    } else if (S.dtab === 'care') {
      body = `<div class="card"><h4>Thông tin chăm sóc</h4>${dl([
        ['Cảnh báo', store.alerts(x).join(' · ') || 'Không có'],
        ['Lần liên hệ gần nhất', fdt(store.latest(x)?.t)],
        ['Phản hồi', esc(store.latest(x)?.reply) || '—'],
        ['Ngày liên hệ lại', fmtD(store.latest(x)?.date)],
        ['Trạng thái', tag(x.st)],
      ])}<p class="mut" style="margin-top:16px">Thông tin được tổng hợp tự động từ hồ sơ và lần tư vấn gần nhất. Xem các lần trao đổi tại tab Lịch sử tư vấn.</p></div>`;
    }

    const missing = store.isC() ? store.infoMissing(x) : [];
    const alertList = store.alerts(x);

    V.innerHTML = `<button class="btn sm" id="dBack">‹ Quay lại danh sách</button>
      <div class="card hero"><div class="av lg">${ini(x.name)}</div><div class="hm"><div class="row" style="gap:10px"><h1>${esc(x.name || 'Chưa rõ tên học sinh')}</h1>${tag(x.st)}</div>
      <div class="chips"><span>Mã KH <b>${x.id}</b></span>${x.hs ? `<span>Mã HS <b>${x.hs}</b></span>` : ''}<span>CSKH: ${esc(x.cs) || 'chưa có'}</span>${
        x.cold ? `<span class="cold">⚠ ${esc(alertList.join(' · '))}</span>` : ''
      }</div></div>
      ${
        store.isC()
          ? `<div class="row hb"><button class="btn" id="dEdit">✎ Chỉnh sửa</button>${
              store.isPend(x)
                ? '<button class="btn p" id="receiveDetail">Tiếp nhận hồ sơ</button>'
                : '<button class="btn p" id="dSt">⟳ Cập nhật trạng thái</button>'
            }<button class="btn" id="quickTV">+ Thêm phiếu tư vấn</button></div>`
          : ''
      }</div>
      ${missing.length ? `<div class="alert a-warn" style="margin-bottom:12px">Hồ sơ chưa đầy đủ: ${esc(missing.join(', '))}. Có thể bổ sung trong phiếu tư vấn.</div>` : ''}
      <div class="tabs">${tabs.map((t) => `<button class="tab ${S.dtab === t[0] ? 'on' : ''}" data-dt="${t[0]}">${t[1]}</button>`).join('')}</div>${body}`;

    $('dBack').onclick = () => CRM.router.go('list');
    V.querySelectorAll('[data-dt]').forEach((b) => {
      b.onclick = () => {
        S.dtab = b.dataset.dt;
        vDetail();
      };
    });
    V.querySelectorAll('[data-go]').forEach((b) => {
      b.onclick = () => CRM.router.go('detail', { id: b.dataset.go, dtab: 'info' });
    });

    if (S.dtab === 'tv') CRM.modules.consult.bindTV();
    if (S.dtab === 'test') {
      if ($('newTest')) $('newTest').onclick = () => CRM.modules.testing.sendTest(x);
      CRM.modules.testing.bindTests();
    }

    if (store.isC()) {
      $('dEdit').onclick = () => CRM.router.go('edit', { id: x.id });
      if ($('dSt')) $('dSt').onclick = () => statusDlg(x);
      if ($('receiveDetail')) $('receiveDetail').onclick = () => receive(x.id);
      $('quickTV').onclick = () =>
        store.isPend(x) ? receive(x.id, () => CRM.modules.consult.tvDlg(x)) : CRM.modules.consult.tvDlg(x);
    }
  }

  /* --- Cập nhật trạng thái chăm sóc --- */
  function changeStatus(x, n, reason) {
    CRM.store.changeStatus(x, n, reason);
  }

  function statusDlg(x) {
    const { store } = CRM;
    const L = getLayer();
    if (!store.isC() || store.isPend(x)) return;
    let allowed = (STATUS_TRANSITIONS[x.st] || []).slice();
    const graded = store.tests.some((t) => t.kh === x.id && t.state === 'Đã chấm');
    const consulted = store.tests.some((t) => t.kh === x.id && t.state === 'Đã chấm' && t.consulted);
    if (!graded) allowed = allowed.filter((n) => ![3, 4, 5].includes(n));
    if (!consulted) allowed = allowed.filter((n) => ![4, 5].includes(n));

    modal(`<h3>Cập nhật trạng thái chăm sóc</h3><p>${esc(`${x.id} · ${x.name}`)} · ${tag(x.st)}</p>
      <div class="alert a-warn">Chỉ chuyển theo luồng hợp lệ. Chờ làm test được thiết lập khi tạo link; Chờ phụ huynh xác nhận và Theo học cần bài test đã chấm và đã ghi nhận tư vấn kết quả. Theo học cần xác nhận lớp đã quyết định ngoài hệ thống.</div>
      ${field('stNew', 'Trạng thái mới', true, options('stNew', allowed.map((n) => [n, ST[n]])))}
      ${field('stReason', 'Lý do thay đổi', true, area('stReason', '', 500))}
      <div id="stClassBox" hidden>${field('stClass', 'Lớp đã xác nhận', true, input('stClass', x.className || '', 'text', 100))}</div>
      ${footer('Cập nhật')}`);
    wireCounts();
    $('stNew').onchange = () => {
      $('stClassBox').hidden = pick('stNew') !== '5';
    };
    $('mC').onclick = cancelDirty(L);
    $('mS').onclick = () => {
      const val = pick('stNew');
      const n = +val;
      const r = pick('stReason');
      if (
        !errors({
          stNew: !val || !allowed.includes(n) ? 'Vui lòng chọn trạng thái hợp lệ.' : '',
          stReason: r.length < 5 ? 'Lý do phải có ít nhất 5 ký tự.' : '',
          stClass: n === 5 && !pick('stClass') ? 'Vui lòng ghi lớp đã xác nhận.' : '',
        })
      ) {
        return;
      }
      if (n === 5) x.className = pick('stClass');
      changeStatus(x, n, r);
      closeLayer();
      CRM.router.render();
      toast('Cập nhật trạng thái thành công');
    };
  }

  /* --- Xuất Excel khách hàng --- */
  function exportDlg() {
    const { store } = CRM;
    const L = getLayer();
    modal(`<h3>Xuất danh sách khách hàng</h3><p>Xuất tệp Excel thật (.xlsx), không chứa mật khẩu hoặc học phí.</p>
      <label class="radio"><input type="radio" name="scope" value="filter" checked> Theo bộ lọc hiện tại (${rows().length} hồ sơ)</label>
      <label class="radio"><input type="radio" name="scope" value="all"> Toàn bộ (${store.D.length} hồ sơ)</label>
      ${footer('Xuất Excel')}`);
    $('mC').onclick = closeLayer;
    $('mS').onclick = () => {
      const r = L.querySelector('[name=scope]:checked').value === 'all' ? store.D : rows();
      if (!r.length) {
        alert('Không có dữ liệu để xuất');
        return;
      }
      CRM.exporter.xlsx('DanhSachKhachHang_' + today() + '.xlsx', [
        ['Mã KH', 'Mã HS', 'Họ tên học sinh', 'Ngày sinh', 'Trường', 'Khối', 'Nhu cầu', 'Quan hệ', 'Người liên hệ', 'SĐT', 'Địa chỉ', 'Kênh', 'CSKH', 'Trạng thái', 'Ngày tạo', 'Ghi chú'],
        ...r.map((x) => [x.id, x.hs, x.name, x.dob, x.school, x.grade, x.need, x.rel, x.contact, digits(x.phone), x.addr, x.ch, x.cs, ST[x.st], x.created, x.note]),
      ]);
      closeLayer();
      toast(`Đã tạo file Excel (${r.length} hồ sơ)`);
    };
  }

  function render() {
    const { store } = CRM;
    const S = store.S;
    if (S.tab === 'tv') S.tab = 'all';
    if (!store.isC() && (S.view === 'add' || S.view === 'edit')) S.view = 'list';
    if (!store.isC() && S.tab === 'online') S.tab = 'all';
    CRM.router.head();
    const views = {
      list: vList,
      add: () => vForm(null),
      edit: () => vForm(store.byId(S.id)),
      detail: vDetail,
    };
    views[S.view]?.();
  }

  CRM.modules.customers = {
    render,
    vList,
    drawTable,
    vForm,
    vDetail,
    peek,
    receive,
    leadActions,
    changeStatus,
    statusDlg,
    exportDlg,
  };
})();
