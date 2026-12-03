/* ==========================================================================
   MODULE TESTING: Kiểm tra đầu vào (Ngân hàng đề, Tạo link bài test,
                   Phân công chấm bài, Chấm bài tự luận, Cổng làm bài học sinh)
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { ST, ME } = CRM.cfg;
  const { $, pick, esc, norm, digits, fdt, now, uid, pageUrl } = CRM.utils;
  const { levelBadge, title, options, field, input, area, dl, footer, toast, modal, closeLayer, errors, wireCounts, cancelDirty, getView, getLayer } = CRM.ui;

  function sendTest(x) {
    const { store } = CRM;
    if (!store.isC() || !x || store.isPend(x) || ![1, 2].includes(x.st)) {
      modal('<h3>Chưa thể tạo link</h3><p>Hồ sơ phải đã tiếp nhận, có tư vấn và ở trạng thái Đang tư vấn hoặc Chờ làm test.</p><button class="btn" id="mC">Đóng</button>');
      $('mC').onclick = closeLayer;
      return;
    }
    if (!x.name || !x.grade || !x.need || !/^0\d{9}$/.test(digits(x.phone))) {
      modal('<h3>Hồ sơ chưa đủ thông tin</h3><p>Cần tên học sinh, số điện thoại, khối lớp và nhu cầu học để tạo link test. Hãy cập nhật qua phiếu tư vấn hoặc hồ sơ.</p><button class="btn" id="mC">Đóng</button>');
      $('mC').onclick = closeLayer;
      return;
    }
    const e = store.exams.filter((ex) => ex.state === 'Đã duyệt' && ex.grade === x.grade && ex.need === x.need);
    if (!e.length) {
      modal('<h3>Chưa có đề phù hợp</h3><p>Giáo viên cần soạn đề đúng khối và loại lớp, Quản lý duyệt trước khi tạo link.</p><button class="btn" id="mC">Đóng</button>');
      $('mC').onclick = closeLayer;
      return;
    }

    modal(`<h3>Tạo link kiểm tra đầu vào</h3><p>${esc(`${x.id} · ${x.name}`)} · ${x.grade ? 'Lớp ' + x.grade : 'Chưa rõ khối'} · ${esc(x.need)}</p>${field(
      'sendExam',
      'Đề đã duyệt',
      true,
      options('sendExam', e.map((a) => [a.id, a.name]), e.length === 1 ? e[0].id : '')
    )}<p class="note">Link chỉ hoạt động trong trình duyệt chứa dữ liệu mẫu. CSKH gửi thủ công, không kết nối Zalo/email.</p>${footer('Tạo link')}`);
    $('mC').onclick = closeLayer;
    $('mS').onclick = () => {
      const ex = e.find((a) => a.id === pick('sendExam'));
      if (!errors({ sendExam: !ex ? 'Vui lòng chọn đề.' : '' }) || !ex) return;
      const exist = store.tests.find((t) => t.kh === x.id && ['Chờ làm bài', 'Đang làm'].includes(t.state));
      if (exist) {
        closeLayer();
        viewTest(exist);
        return;
      }
      const t = {
        id: uid('BT'),
        token: uid('link'),
        kh: x.id,
        exam: ex.id,
        name: ex.name,
        state: 'Chờ làm bài',
        created: now(),
        qs: JSON.parse(JSON.stringify(ex.qs)),
        duration: ex.duration,
        answers: [],
        consulted: false,
      };
      store.tests.push(t);
      if (x.st !== 2) store.changeStatus(x, 2, 'Tạo link kiểm tra');
      store.persist();
      closeLayer();
      CRM.router.render();
      viewTest(t);
    };
  }

  function testTable(r) {
    const { store } = CRM;
    return r.length
      ? `<div class="tw" style="margin-top:12px"><table><tr><th>Mã bài / Đề</th><th>Học sinh</th><th>Trạng thái</th><th>Thời điểm nộp</th><th>Người chấm</th><th>Điểm</th><th>Trình độ đầu vào</th><th>Tư vấn kết quả</th><th>Thao tác</th></tr>${r
          .map(
            (t) =>
              `<tr><td class="wrap"><button class="lnk" data-test="${t.id}">${esc(t.id.slice(0, 12))}</button><div class="mut">${esc(t.name)}</div></td><td>${esc(store.byId(t.kh)?.name)}<div class="mut">${esc(t.kh)}</div></td><td><span class="tag ${
                t.state === 'Đã chấm' ? 't5' : t.state === 'Đã nộp' ? 't1' : 't3'
              }">${t.state}</span></td><td>${fdt(t.submitted)}</td><td>${esc(t.grader) || '—'}</td><td>${t.state === 'Đã chấm' ? esc(t.score) : '—'}</td><td>${
                t.state === 'Đã chấm' ? levelBadge(t.level) : '—'
              }</td><td>${t.consulted ? 'Đã tư vấn' : '—'}</td><td><button class="btn sm" data-test="${t.id}">Xem / xử lý</button></td></tr>`
          )
          .join('')}</table></div>`
      : '<div class="empty">Chưa có bài kiểm tra phù hợp</div>';
  }

  function bindTests() {
    const { store } = CRM;
    const V = getView();
    V.querySelectorAll('[data-test]').forEach((b) => {
      b.onclick = () => viewTest(store.tests.find((t) => t.id === b.dataset.test));
    });
  }

  function testPage() {
    const { store } = CRM;
    const F = store.filters;
    const V = getView();

    const r = store.tests.filter(
      (t) =>
        (store.S.role !== 'G' || t.grader === ME.G[1]) &&
        (!F.testFilter || t.state === F.testFilter) &&
        (!F.testSearch || norm(`${t.id} ${t.kh} ${t.name} ${store.byId(t.kh)?.name}`).includes(norm(F.testSearch)))
    );

    V.innerHTML =
      title(
        'Kiểm tra đầu vào',
        'Quản lý đề, link bài test, phân công và chấm bài',
        store.isC()
          ? '<button class="btn p" id="newTestGlobal">+ Tạo link test</button>'
          : store.S.role === 'G'
          ? '<button class="btn p" id="newExam">+ Soạn đề</button>'
          : ''
      ) +
      `<div class="card"><div class="tabs"><button class="tab ${F.examTab === 'tests' ? 'on' : ''}" id="testTab">Danh sách bài kiểm tra</button><button class="tab ${F.examTab === 'exams' ? 'on' : ''}" id="examTab">Ngân hàng đề</button></div>${
        F.examTab === 'tests'
          ? `<div class="filters"><div class="search"><input id="testSearch" value="${esc(F.testSearch)}" placeholder="Mã bài, mã KH, tên HS..."></div>${options(
              'testFilter',
              ['Chờ làm bài', 'Đang làm', 'Đã nộp', 'Đã phân công', 'Đã chấm'],
              F.testFilter,
              'Tất cả trạng thái'
            )}<button class="btn sm" id="findTest">Tìm / lọc</button><button class="btn sm" id="clearTest">Đặt lại</button></div>${testTable(r)}`
          : `<div class="tw"><table><tr><th>Mã đề</th><th>Tên đề</th><th>Khối / Loại lớp</th><th>Thời lượng</th><th>Trạng thái</th><th>Người soạn</th><th>Thao tác</th></tr>${store.exams
              .map(
                (e) =>
                  `<tr><td>${esc(e.id)}</td><td class="wrap">${esc(e.name)}</td><td>${e.grade} · ${esc(e.need)}</td><td>${e.duration} phút</td><td><span class="tag ${
                    e.state === 'Đã duyệt' ? 't5' : 't1'
                  }">${e.state}</span></td><td>${esc(e.owner)}</td><td><button class="btn sm" data-exam="${e.id}">Xem / xử lý</button></td></tr>`
              )
              .join('')}</table></div>`
      }</div>`;

    $('testTab').onclick = () => {
      F.examTab = 'tests';
      testPage();
    };
    $('examTab').onclick = () => {
      F.examTab = 'exams';
      testPage();
    };
    if ($('newExam')) $('newExam').onclick = () => examForm();
    if ($('newTestGlobal')) {
      $('newTestGlobal').onclick = () => {
        modal(`<h3>Chọn khách hàng</h3>${field(
          'pickKH',
          'Khách hàng',
          true,
          options(
            'pickKH',
            store.D.filter((x) => !store.isPend(x) && [1, 2].includes(x.st)).map((x) => [x.id, `${x.id} · ${x.name}`])
          )
        )}${footer('Tiếp tục')}`);
        $('mC').onclick = closeLayer;
        $('mS').onclick = () => {
          const x = store.byId(pick('pickKH'));
          if (errors({ pickKH: !x ? 'Vui lòng chọn khách hàng.' : '' }) && x) sendTest(x);
        };
      };
    }
    if ($('findTest')) {
      $('findTest').onclick = () => {
        F.testSearch = pick('testSearch');
        F.testFilter = pick('testFilter');
        testPage();
      };
      $('clearTest').onclick = () => {
        F.testSearch = F.testFilter = '';
        testPage();
      };
    }
    V.querySelectorAll('[data-exam]').forEach((b) => {
      b.onclick = () => examView(store.exams.find((e) => e.id === b.dataset.exam));
    });
    bindTests();
  }

  function examForm(e) {
    const { store } = CRM;
    const L = getLayer();
    if (
      !(store.S.role === 'G' && (!e || (e.owner === ME.G[1] && ['Nháp', 'Trả lại'].includes(e.state)))) &&
      !(store.S.role === 'Q' && e && e.state === 'Chờ duyệt')
    ) {
      return;
    }

    let qs = e ? JSON.parse(JSON.stringify(e.qs)) : [{ text: '', max: 10 }];
    modal(`<h3>${e ? 'Chỉnh sửa đề' : 'Soạn đề kiểm tra'}</h3>${field('exName', 'Tên đề', true, input('exName', e?.name || '', 'text', 150))}<div class="g2">${field(
      'exG',
      'Khối lớp',
      true,
      options('exG', [6, 7, 8, 9, 10, 11, 12], e?.grade)
    )}${field('exNeed', 'Loại lớp', true, options('exNeed', ['Lớp thường', 'Lớp chuyên'], e?.need))}</div>${field(
      'exDur',
      'Thời lượng (phút)',
      true,
      input('exDur', e?.duration || 60, 'number', 3, 'min="1" max="180"')
    )}<div class="sec">Câu hỏi tự luận</div><div id="questions"></div><button class="btn sm" id="addQ">+ Thêm câu hỏi</button><div class="e" id="e_exQs"></div>${footer('Lưu đề')}`);
    L.querySelector('.modal').style.width = '740px';

    function sync() {
      qs = qs.map((q, i) => ({ text: pick('q' + i), max: Number(pick('p' + i)) }));
    }

    function draw() {
      $('questions').innerHTML = qs
        .map(
          (q, i) =>
            `<div class="card" style="margin-bottom:10px"><div class="row"><b>Câu ${i + 1}</b><div class="sp"></div><button class="btn sm" data-up="${i}" ${
              i === 0 ? 'disabled' : ''
            }>↑</button><button class="btn sm" data-del="${i}" ${qs.length === 1 ? 'disabled' : ''}>Xóa</button></div>${field(
              'q' + i,
              'Nội dung câu hỏi',
              true,
              area('q' + i, q.text, 3000)
            )}${field('p' + i, 'Điểm tối đa', true, input('p' + i, q.max, 'number', 3, 'min="0.25" max="10" step="0.25"'))}</div>`
        )
        .join('');
      L.querySelectorAll('[data-del]').forEach((b) => {
        b.onclick = () => {
          sync();
          qs.splice(+b.dataset.del, 1);
          draw();
        };
      });
      L.querySelectorAll('[data-up]').forEach((b) => {
        b.onclick = () => {
          sync();
          const i = +b.dataset.up;
          [qs[i - 1], qs[i]] = [qs[i], qs[i - 1]];
          draw();
        };
      });
      wireCounts();
    }

    draw();
    $('addQ').onclick = () => {
      sync();
      qs.push({ text: '', max: 0 });
      draw();
    };
    $('mC').onclick = cancelDirty(L);
    $('mS').onclick = () => {
      sync();
      const n = pick('exName');
      const g = +pick('exG');
      const need = pick('exNeed');
      const dur = +pick('exDur');
      const er = {
        exName: !n ? 'Nhập tên đề.' : '',
        exG: !g ? 'Chọn khối.' : '',
        exNeed: !need ? 'Chọn loại lớp.' : '',
        exDur: !Number.isInteger(dur) || dur < 1 || dur > 180 ? 'Thời lượng 1–180 phút.' : '',
      };
      qs.forEach((q, i) => {
        er['q' + i] = !q.text ? 'Nhập nội dung câu hỏi.' : '';
        er['p' + i] = !(q.max > 0 && q.max <= 10) ? 'Điểm phải lớn hơn 0 và tối đa 10.' : '';
      });
      const sum = qs.reduce((s, q) => s + q.max, 0);
      $('e_exQs').textContent = Math.abs(sum - 10) > 0.00001 ? 'Tổng điểm các câu phải bằng 10. Hiện tại: ' + sum : '';
      if (!errors(er) || Math.abs(sum - 10) > 0.00001) return;

      const v = { name: n, grade: g, need, duration: dur, qs };
      if (e) Object.assign(e, v);
      else store.exams.push({ ...v, id: uid('DE'), owner: ME.G[1], state: 'Nháp' });
      closeLayer();
      store.filters.examTab = 'exams';
      CRM.router.render();
      toast('Lưu đề thành công');
    };
  }

  function examView(e) {
    if (!e) return;
    const { store } = CRM;
    modal(`<h3>${esc(e.name)}</h3><p>${esc(e.id)} · Lớp ${e.grade} · ${esc(e.need)} · ${e.duration} phút · ${e.state}</p>${
      e.returnReason ? '<div class="alert a-warn">Lý do trả lại: ' + esc(e.returnReason) + '</div>' : ''
    }${e.qs
      .map((q, i) => `<div class="card" style="margin-bottom:10px"><b>Câu ${i + 1} · ${q.max} điểm</b><p>${esc(q.text)}</p></div>`)
      .join('')}<div class="row modal-foot"><button class="btn" id="mC">Đóng</button><div class="sp"></div>${
      store.S.role === 'G' && e.owner === ME.G[1] && ['Nháp', 'Trả lại'].includes(e.state)
        ? '<button class="btn" id="editEx">Sửa đề</button><button class="btn p" id="submitEx">Gửi duyệt</button>'
        : store.S.role === 'Q' && e.state === 'Chờ duyệt'
        ? '<button class="btn" id="editEx">Chỉnh sửa</button><button class="btn" id="returnEx">Trả lại</button><button class="btn p" id="approveEx">Duyệt đề</button>'
        : ''
    }</div>`);
    $('mC').onclick = closeLayer;
    if ($('editEx')) $('editEx').onclick = () => examForm(e);
    if ($('submitEx')) {
      $('submitEx').onclick = () => {
        e.state = 'Chờ duyệt';
        closeLayer();
        CRM.router.render();
        toast('Đã gửi đề duyệt');
      };
    }
    if ($('approveEx')) {
      $('approveEx').onclick = () => {
        if (!confirm('Duyệt và cho phép sử dụng đề này?')) return;
        e.state = 'Đã duyệt';
        closeLayer();
        CRM.router.render();
        toast('Đã duyệt đề');
      };
    }
    if ($('returnEx')) {
      $('returnEx').onclick = () => {
        const r = prompt('Lý do trả lại đề:');
        if (!r?.trim()) return;
        e.state = 'Trả lại';
        e.returnReason = r.trim();
        closeLayer();
        CRM.router.render();
        toast('Đã trả lại đề');
      };
    }
  }

  function viewTest(t) {
    if (!t) return;
    const { store } = CRM;
    const x = store.byId(t.kh);
    const link = t.token ? new URL(pageUrl('studentTest', {}, 'test=' + encodeURIComponent(t.token)), location.href).href : '';

    modal(`<h3>Chi tiết bài kiểm tra</h3><p>${esc(t.id)} · ${esc(x?.name)} · ${esc(t.state)}</p>${dl([
      ['Đề', esc(t.name)],
      ['Ngày tạo', fdt(t.created)],
      ['Ngày nộp', fdt(t.submitted)],
      ['Giáo viên', esc(t.grader) || '—'],
      ['Điểm', t.state === 'Đã chấm' ? esc(t.score) : '—'],
      ['Trình độ đầu vào', t.state === 'Đã chấm' ? levelBadge(t.level) : '—'],
      ['Khung đánh giá', t.levelRule ? 'Phiên bản ' + t.levelRule.version + (t.levelMigrated ? ' · dữ liệu mẫu' : '') : '—'],
      ['Nhận xét', t.state === 'Đã chấm' ? esc(t.comment) : '—'],
      ['Tư vấn kết quả', t.consulted ? 'Đã tư vấn' : 'Chưa tư vấn'],
    ])}${
      store.isC() && link
        ? `<div class="fl" style="margin-top:12px"><label>Link mô phỏng</label><input readonly id="testLink" value="${esc(link)}"><div class="h">Chỉ mở được trên cùng trình duyệt / vùng dữ liệu.</div></div>`
        : ''
    }<div class="row modal-foot"><button class="btn" id="mC">Đóng</button><div class="sp"></div>${
      store.isC() && link ? '<button class="btn" id="copyLink">Sao chép</button><button class="btn p" id="openTest">Mở link demo</button>' : ''
    }${store.S.role === 'Q' && ['Đã nộp', 'Đã phân công'].includes(t.state) ? '<button class="btn p" id="assignTest">Phân công</button>' : ''}${
      store.S.role === 'G' && t.grader === ME.G[1] && ['Đã phân công', 'Đã chấm'].includes(t.state)
        ? `<button class="btn p" id="gradeTest">${t.state === 'Đã chấm' ? 'Sửa kết quả' : 'Chấm bài'}</button>`
        : ''
    }${store.isC() && t.state === 'Đã chấm' && !t.consulted ? '<button class="btn p" id="consultResult">Ghi nhận đã tư vấn</button>' : ''}</div>`);

    $('mC').onclick = closeLayer;
    if ($('copyLink')) {
      $('copyLink').onclick = async () => {
        try {
          await navigator.clipboard.writeText(link);
          toast('Đã sao chép link');
        } catch {
          $('testLink').select();
          if (document.execCommand('copy')) toast('Đã sao chép link');
          else alert('Hãy sao chép link đã chọn bằng Ctrl+C.');
        }
      };
    }
    if ($('openTest')) {
      $('openTest').onclick = () => {
        closeLayer();
        location.href = pageUrl('studentTest', {}, 'test=' + encodeURIComponent(t.token));
      };
    }
    if ($('assignTest')) {
      $('assignTest').onclick = () => {
        modal(`<h3>Phân công chấm bài</h3>${field('grader', 'Giáo viên', true, options('grader', [ME.G[1]], t.grader))}${footer('Phân công')}`);
        $('mC').onclick = () => viewTest(t);
        $('mS').onclick = () => {
          if (!errors({ grader: !pick('grader') ? 'Chọn giáo viên.' : '' })) return;
          t.grader = pick('grader');
          t.state = 'Đã phân công';
          closeLayer();
          CRM.router.render();
          toast('Phân công thành công');
        };
      };
    }
    if ($('gradeTest')) $('gradeTest').onclick = () => gradeForm(t);
    if ($('consultResult')) {
      $('consultResult').onclick = () => {
        if (!confirm('Xác nhận đã trao đổi kết quả test với khách hàng?')) return;
        t.consulted = true;
        x.log.unshift([now(), ME.C[1], 'Tư vấn kết quả test', 'Chưa tư vấn', 'Đã tư vấn']);
        closeLayer();
        CRM.router.render();
        toast('Đã ghi nhận tư vấn kết quả');
      };
    }
  }

  function gradeForm(t) {
    const { store } = CRM;
    const L = getLayer();
    modal(`<h3>Chấm bài tự luận</h3><p>${esc(store.byId(t.kh)?.name)} · ${esc(t.name)}</p>${
      t.qs.length
        ? t.qs
            .map(
              (q, i) =>
                `<div class="card" style="margin-bottom:10px"><b>Câu ${i + 1} · tối đa ${q.max} điểm</b><p>${esc(q.text)}</p><div class="answer">${
                  esc(t.answers[i]) || '(Không trả lời)'
                }</div>${field('score' + i, 'Điểm câu ' + (i + 1), true, input('score' + i, t.marks?.[i] ?? '', 'number', 4, `min="0" max="${q.max}" step="0.25"`))}</div>`
            )
            .join('')
        : field('legacyScore', 'Điểm tổng', true, input('legacyScore', t.score ?? '', 'number', 4, 'min="0" max="10" step="0.25"'))
    }<div class="alert a-ok" id="gradePreview" style="margin:12px 0"></div>${field('testComment', 'Nhận xét', true, area('testComment', t.comment || '', 2000))}${
      t.state === 'Đã chấm' ? field('gradeReason', 'Lý do sửa kết quả', true, area('gradeReason', '', 500)) : ''
    }<div class="row modal-foot"><button class="btn" id="mC">Hủy</button><div class="sp"></div>${
      t.state !== 'Đã chấm' ? '<button class="btn" id="draftGrade">Lưu nháp</button>' : ''
    }<button class="btn p" id="mS">${t.state === 'Đã chấm' ? 'Lưu kết quả' : 'Công bố kết quả'}</button></div>`);
    L.querySelector('.modal').style.width = '780px';
    wireCounts();

    const preview = () => {
      const vals = t.qs.length ? t.qs.map((q, i) => pick('score' + i)) : [pick('legacyScore')];
      const valid = vals.every((v, i) => v !== '' && Number.isFinite(+v) && +v >= 0 && +v <= (t.qs[i]?.max || 10));
      const score = vals.reduce((a, b) => a + Number(b), 0);
      const rule = t.levelRule || store.config.levelRules;
      $('gradePreview').innerHTML =
        'Khung đánh giá v' +
        rule.version +
        ' · ' +
        (valid
          ? `Tổng điểm: <b>${score.toFixed(2).replace(/\.?0+$/, '')}/10</b> · Trình độ dự kiến: ${levelBadge(store.classify(score, rule.bands))}`
          : 'Nhập đủ điểm hợp lệ để xem trình độ dự kiến.');
    };
    L.querySelectorAll('[id^=score],#legacyScore').forEach((e) => e.addEventListener('input', preview));
    preview();

    $('mC').onclick = cancelDirty(L);
    const save = (publish) => {
      const marks = t.qs.length ? t.qs.map((q, i) => pick('score' + i)) : [pick('legacyScore')];
      const er = {};
      marks.forEach((m, i) => {
        const max = t.qs[i]?.max || 10;
        er[t.qs.length ? 'score' + i : 'legacyScore'] =
          (publish && !m) || (m && (Number(m) < 0 || Number(m) > max || !Number.isFinite(Number(m)))) ? 'Điểm phải từ 0 đến ' + max + '.' : '';
      });
      er.testComment = publish && !pick('testComment') ? 'Vui lòng nhập nhận xét.' : '';
      er.gradeReason = t.state === 'Đã chấm' && pick('gradeReason').length < 5 ? 'Nhập lý do từ 5 ký tự.' : '';
      if (!errors(er)) return;

      const score = marks.reduce((s, m) => s + Number(m), 0);
      const comment = pick('testComment');
      const x = store.byId(t.kh);
      if (t.state === 'Đã chấm') {
        x.log.unshift([now(), ME.G[1], 'Sửa kết quả test · ' + pick('gradeReason'), String(t.score), String(score)]);
      }
      t.marks = marks;
      t.comment = comment;
      if (publish) {
        t.score = score;
        t.state = 'Đã chấm';
        t.published = now();
        const oldLevel = t.level || '';
        store.assess(t);
        if (oldLevel !== t.level) x.log.unshift([now(), 'Hệ thống', 'Quy đổi trình độ v' + t.levelRule.version, oldLevel, t.level]);
        store.syncLevel(x);
        if (store.latestGraded(x) === t) x.test = [String(score), comment];
        x.log.unshift([now(), ME.G[1], 'Công bố kết quả kiểm tra', '', String(score)]);
        if (x.st === 2) {
          x.st = 3;
          x.log.unshift([now(), 'Hệ thống', 'Trạng thái chăm sóc', ST[2], ST[3]]);
        }
      }
      closeLayer();
      CRM.router.render();
      toast(publish ? 'Đã công bố kết quả' : 'Đã lưu nháp bài chấm');
    };
    $('mS').onclick = () => save(true);
    if ($('draftGrade')) $('draftGrade').onclick = () => save(false);
  }

  /* --- Cổng làm bài học sinh qua link #test=... --- */
  function publicTest(t) {
    const { store } = CRM;
    const V = getView();
    CRM.router.head();
    const x = store.byId(t.kh);

    V.innerHTML =
      title('Bài kiểm tra đầu vào', 'Cổng học sinh · ' + esc(t.name), '<button class="btn" id="exitPublic">Về hệ thống</button>') +
      `<div class="card" style="max-width:850px;margin:auto"><h4>${esc(x.name || 'Chưa rõ tên học sinh')} · ${esc(x.id)}</h4>${
        t.state === 'Đã chấm'
          ? `<div class="score"><div class="big">${esc(t.score)}<small>/10</small></div><div>${levelBadge(t.level)}<p>${esc(t.comment)}</p></div></div>`
          : ['Đã nộp', 'Đã phân công'].includes(t.state)
          ? '<div class="alert a-ok">Bài đã được nộp. Quay lại link này để tra cứu kết quả sau khi chấm.</div>'
          : `<div id="verify">${field('verifyName', 'Họ tên học sinh', true, input('verifyName'))}${field(
              'verifyPhone',
              'Số điện thoại đăng ký',
              true,
              input('verifyPhone', '', 'tel', 15)
            )}<button class="btn p" id="verifyGo">Xác nhận và làm bài</button></div><div id="testBody" hidden><div class="alert a-warn">Thời lượng đề: ${
              t.duration || 60
            } phút · Mô phỏng, không tự nộp theo đồng hồ.</div>${t.qs
              .map(
                (q, i) =>
                  `<div style="margin:16px 0"><b>Câu ${i + 1} (${q.max} điểm)</b><p>${esc(q.text)}</p>${field(
                    'ans' + i,
                    'Bài làm',
                    false,
                    area('ans' + i, t.answers[i] || '', 10000)
                  )}</div>`
              )
              .join('')}<div class="row"><button class="btn" id="saveAnswers">Lưu nháp</button><div class="sp"></div><button class="btn p" id="submitAnswers">Nộp bài</button></div></div>`
      }</div>`;

    $('exitPublic').onclick = () => {
      if (CRM.modules.auth.getActiveSession()) location.href = pageUrl('test');
      else location.href = pageUrl('login');
    };
    if ($('verifyGo')) {
      $('verifyGo').onclick = () => {
        if (
          !errors({
            verifyName: norm(pick('verifyName')) !== norm(x.name) ? 'Họ tên không khớp.' : '',
            verifyPhone: digits(pick('verifyPhone')) !== digits(x.phone) ? 'SĐT không khớp.' : '',
          })
        ) {
          return;
        }
        t.state = 'Đang làm';
        $('verify').hidden = true;
        $('testBody').hidden = false;
        store.persist();
        wireCounts(V);
      };
    }

    const save = (submit) => {
      if (submit && !confirm('Xác nhận nộp bài? Sau khi nộp không thể sửa bài làm.')) return;
      t.answers = t.qs.map((q, i) => pick('ans' + i));
      if (submit) {
        t.state = 'Đã nộp';
        t.submitted = now();
      }
      store.persist();
      if (submit) publicTest(t);
      toast(submit ? 'Đã nộp bài' : 'Đã lưu nháp');
    };
    if ($('saveAnswers')) $('saveAnswers').onclick = () => save(false);
    if ($('submitAnswers')) $('submitAnswers').onclick = () => save(true);
  }

  function hashRoute() {
    const { store } = CRM;
    const V = getView();
    const m = location.hash.match(/^#test=(.+)$/);
    const qToken = new URLSearchParams(location.search).get('token');
    const token = m ? decodeURIComponent(m[1]) : qToken;
    if (!token) return false;

    const t = store.tests.find((item) => item.token === token);
    CRM.modules.auth.setAppLocked(false);
    document.querySelectorAll('.login').forEach((el) => el.remove());

    if (t) {
      publicTest(t);
    } else {
      V.innerHTML = '<div class="card empty">Link không tồn tại trong dữ liệu trình duyệt này.<br><button class="btn" id="exitPublic">Quay lại</button></div>';
      $('exitPublic').onclick = () => {
        if (CRM.modules.auth.getActiveSession()) location.href = pageUrl('test');
        else location.href = pageUrl('login');
      };
    }
    return true;
  }

  CRM.modules.testing = {
    render: testPage,
    sendTest,
    testTable,
    bindTests,
    examForm,
    examView,
    viewTest,
    gradeForm,
    publicTest,
    hashRoute,
  };
})();
