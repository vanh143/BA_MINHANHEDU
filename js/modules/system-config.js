/* ==========================================================================
   MODULE SYSTEM CONFIG: Cấu hình chung, phân quyền, nhật ký quản trị
                         và cấu hình khung đánh giá đầu vào (Admin)
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  CRM.modules = CRM.modules || {};

  const { ME, ACC_ROLES, ROLE_MATRIX, DEFAULT_BANDS } = CRM.cfg;
  const { $, pick, esc, fdt, now, copyBands } = CRM.utils;
  const { levelBadge, title, field, input, area, toast, errors, wireCounts, ask, cancelDirty, getView } = CRM.ui;

  function configPage() {
    const { store } = CRM;
    if (store.S.role !== 'A') return;
    const V = getView();

    V.innerHTML =
      title(
        'Cấu hình & phân quyền',
        'Cấu hình vai trò, quyền hạn và nhật ký quản trị',
        '<button class="btn" id="backAccounts">Quản lý tài khoản</button><button class="btn p" id="levelConfig">⚙ Cấu hình đánh giá đầu vào</button>'
      ) +
      `<div class="stack"><div class="card"><div class="sec">Cấu hình chung</div><div class="g2">${field(
        'cfgName',
        'Tên trung tâm',
        true,
        input('cfgName', store.config.centre, 'text', 150)
      )}<div class="fl"><label>Ngôn ngữ / Múi giờ (chỉ đọc)</label><input value="Tiếng Việt · GMT+7" disabled></div></div><div class="row" style="margin-top:12px"><div class="sp"></div><button class="btn" id="cfgCancel">Hủy thay đổi</button><button class="btn p" id="cfgSave">Lưu cấu hình</button></div></div><div class="card"><div class="sec">Ma trận quyền mặc định theo vai trò</div><p class="sub">Quyền gốc chỉ đọc theo phạm vi Theme 1–6. Cấp quyền bổ sung tại từng tài khoản nhân sự.</p><div class="tw"><table><thead><tr><th>Vai trò</th><th>Quyền chức năng</th></tr></thead><tbody>${ACC_ROLES.map(
        (r) => `<tr><td><b>${esc(r)}</b></td><td class="wrap" style="max-width:none">${esc(ROLE_MATRIX[r].join(' · '))}</td></tr>`
      ).join('')}</tbody></table></div></div><div class="card"><div class="sec">Nhật ký cấu hình và quản trị</div>${
        store.adminLog.length
          ? `<div class="tw"><table><thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Thao tác</th><th>Tài khoản / đối tượng</th><th>Trước → Sau</th></tr></thead><tbody>${store.adminLog
              .map(
                (l) =>
                  `<tr><td>${fdt(l.at)}</td><td>${esc(l.by)}</td><td class="wrap">${esc(l.action)}</td><td>${esc(l.id)}</td><td class="wrap">${
                    esc(l.before) || '—'
                  } → ${esc(l.after) || '—'}</td></tr>`
              )
              .join('')}</tbody></table></div>`
          : '<div class="empty">Chưa có thao tác quản trị.</div>'
      }</div></div>`;

    $('backAccounts').onclick = () => CRM.router.nav('accounts');
    $('levelConfig').onclick = () => levelConfigPage();
    $('cfgCancel').onclick = cancelDirty(V, configPage);
    $('cfgSave').onclick = () => {
      const val = pick('cfgName');
      if (!errors({ cfgName: !val ? 'Tên trung tâm không được để trống.' : '' })) return;
      const old = store.config.centre;
      store.config.centre = val;
      store.adminAudit('Cập nhật tên trung tâm', { id: 'SYSTEM', name: 'Cấu hình' }, old, val);
      CRM.router.render();
      toast('Đã lưu cấu hình');
    };
  }

  function levelConfigPage() {
    const { store } = CRM;
    if (store.S.role !== 'A') return;
    const V = getView();
    const rule = store.config.levelRules;

    V.innerHTML =
      title('Cấu hình đánh giá đầu vào', 'Quy đổi điểm bài kiểm tra sang trình độ học sinh · Theme 5', '<button class="btn" id="backLevel">‹ Cấu hình & phân quyền</button>') +
      `<div class="stack"><div class="card"><div class="row"><div><div class="sec">Khung điểm đang áp dụng</div><div class="mut">Phiên bản ${
        rule.version
      } · Cập nhật ${fdt(rule.at)} · ${esc(rule.by)}</div></div><div class="sp"></div><span class="tag t5">Đang áp dụng</span></div><div class="alert a-warn" style="margin:14px 0">Khung mẫu do nhóm thiết kế đề xuất. Admin điều chỉnh theo bảng quy đổi được Trung tâm xác nhận. Nhu cầu học (Lớp thường / Lớp chuyên) độc lập với trình độ.</div><div class="tw"><table><thead><tr><th>Mức đánh giá</th><th>Điểm từ (bao gồm)</th><th>Điểm đến</th></tr></thead><tbody>${rule.bands
        .map(
          (b, i) =>
            `<tr><td>${levelBadge(b.name)}</td><td>${
              i === 0 ? '<b>0</b>' : field('band' + i, 'Ngưỡng tối thiểu', true, input('band' + i, b.min, 'number', 5, 'min="0.01" max="10" step="0.01"'))
            }</td><td id="bandEnd${i}">${i < rule.bands.length - 1 ? 'Dưới ' + rule.bands[i + 1].min : '10 (bao gồm)'}</td></tr>`
        )
        .join('')}</tbody></table></div><div class="e" id="bandError" style="color:var(--red)"></div><p class="note">Các khoảng tự nối tiếp, không chồng lấn hoặc bỏ sót. Điểm bằng ngưỡng thuộc mức cao hơn.</p>${field(
        'bandReason',
        'Lý do thay đổi khung điểm',
        true,
        area('bandReason', '', 500)
      )}<div class="row" style="margin-top:12px"><button class="btn" id="bandReset">Khôi phục ngưỡng mẫu</button><div class="sp"></div><button class="btn" id="bandCancel">Hủy thay đổi</button><button class="btn p" id="bandSave">Lưu phiên bản mới</button></div></div><div class="card"><div class="sec">Kiểm tra thử quy đổi</div><div class="g2">${field(
        'trialScore',
        'Điểm kiểm tra (0–10)',
        true,
        input('trialScore', 7.5, 'number', 5, 'min="0" max="10" step="0.01"')
      )}<div><label>Kết quả dự kiến</label><div id="trialResult" style="margin-top:12px"></div></div></div><p class="note">Thử trên các ngưỡng đang nhập. Chưa lưu thì không ảnh hưởng bài test thật.</p></div><div class="card"><div class="sec">Quy trình áp dụng</div><p>Soạn đề → Duyệt đề → Gửi link → Nộp bài → Phân công → Chấm điểm → Công bố → Tự động quy đổi trình độ → Đồng bộ hồ sơ và tài khoản học sinh khi có mã HS.</p><p>Khung mới áp dụng khi công bố kết quả lần đầu. Bài đã công bố giữ phiên bản cũ, kể cả khi sửa điểm; không tự động đổi hàng loạt kết quả. Hồ sơ dùng bài đã chấm có ngày nộp gần nhất.</p></div><div class="card"><div class="sec">Lịch sử phiên bản</div>${
        rule.history?.length
          ? `<div class="tw"><table><tr><th>Phiên bản</th><th>Thời điểm</th><th>Người sửa</th><th>Ngưỡng</th><th>Lý do</th></tr>${rule.history
              .map(
                (h) =>
                  `<tr><td>v${h.version}</td><td>${fdt(h.at)}</td><td>${esc(h.by)}</td><td>${esc(
                    h.bands.map((b) => `${b.name}: ${b.min}`).join(' · ')
                  )}</td><td class="wrap">${esc(h.reason || '—')}</td></tr>`
              )
              .join('')}</table></div>`
          : '<div class="empty">Chưa có phiên bản trước.</div>'
      }</div></div>`;

    const draft = () => rule.bands.map((b, i) => ({ ...b, min: i === 0 ? 0 : pick('band' + i) === '' ? NaN : Number(pick('band' + i)) }));
    const valid = (b) => b.every((v, i) => Number.isFinite(v.min) && v.min >= 0 && v.min <= 10 && (i === 0 || v.min > b[i - 1].min));
    const show = () => {
      const b = draft();
      const v = valid(b);
      for (let i = 0; i < b.length - 1; i++) {
        $('bandEnd' + i).textContent = Number.isFinite(b[i + 1].min) ? 'Dưới ' + b[i + 1].min : '—';
      }
      $('bandError').textContent = v ? '' : 'Ngưỡng phải tăng dần, lớn hơn 0 và không vượt quá 10.';
      $('trialResult').innerHTML =
        v && pick('trialScore') !== '' && Number(pick('trialScore')) >= 0 && Number(pick('trialScore')) <= 10
          ? levelBadge(store.classify(Number(pick('trialScore')), b))
          : '<span class="warn">Nhập điểm và ngưỡng hợp lệ.</span>';
    };

    V.querySelectorAll('[id^=band]:not(button),#trialScore').forEach((e) => {
      if (e.tagName === 'INPUT') e.addEventListener('input', show);
    });
    show();
    wireCounts(V);

    $('bandReset').onclick = () => {
      DEFAULT_BANDS.slice(1).forEach((b, i) => {
        $('band' + (i + 1)).value = b.min;
      });
      show();
    };
    $('bandCancel').onclick = cancelDirty(V, levelConfigPage);
    $('backLevel').onclick = cancelDirty(V, configPage);
    $('bandSave').onclick = () => {
      const b = draft();
      const reason = pick('bandReason');
      if (!valid(b) || !errors({ bandReason: reason.length < 5 ? 'Nhập lý do từ 5 ký tự.' : '' })) {
        show();
        return;
      }
      if (JSON.stringify(b) === JSON.stringify(rule.bands)) {
        $('bandError').textContent = 'Chưa có thay đổi ngưỡng.';
        return;
      }
      ask(
        'Lưu phiên bản mới? Không thay đổi kết quả đã công bố.',
        () => {
          store.config.levelRules = {
            version: rule.version + 1,
            bands: b,
            at: now(),
            by: ME.A[1],
            reason,
            history: [
              { version: rule.version, bands: copyBands(rule.bands), at: rule.at, by: rule.by, reason: rule.reason },
              ...(rule.history || []),
            ],
          };
          store.adminAudit('Cấu hình khung điểm · ' + reason, { id: 'TEST_LEVEL' }, JSON.stringify(rule.bands), JSON.stringify(b));
          levelConfigPage();
          toast('Đã lưu khung đánh giá phiên bản ' + store.config.levelRules.version);
        },
        () => {},
        'Lưu phiên bản'
      );
    };
  }

  CRM.modules.systemConfig = {
    render: configPage,
    levelConfigPage,
  };
})();
