/* ==========================================================================
   CORE UI: Component giao diện dùng chung (modal, toast, confirm, form helpers)
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});
  const { ST, ICONS } = CRM.cfg;
  const { $, esc } = CRM.utils;

  const getView = () => $('view');
  const getLayer = () => $('layer');

  const tag = (i) => `<span class="tag t${i}">${ST[i]}</span>`;

  const levelBadge = (l) =>
    l
      ? `<span class="tag ${({ Yếu: 't4', 'Trung bình': 't1', Khá: 't3', Giỏi: 't5' }[l] || 't0')}">${esc(l)}</span>`
      : '<span class="nil">Chưa đánh giá</span>';

  const title = (h, s, action = '') =>
    `<div class="row page-title"><div><h1>${h}</h1><div class="sub">${s}</div></div><div class="sp"></div>${action}</div>`;

  const selX = (id, label, opts, val) =>
    `<select id="${id}" aria-label="${label}"><option value="">${label}</option>${opts
      .map((o) => {
        const a = Array.isArray(o) ? o : [o, o];
        return `<option value="${esc(a[0])}" ${String(val) === String(a[0]) ? 'selected' : ''}>${esc(a[1])}</option>`;
      })
      .join('')}</select>`;

  const options = (id, arr, val = '', label = '— Chọn —') => selX(id, label, arr, val);

  const field = (id, label, req, html, help = '') =>
    `<div class="fl"><label for="${id}">${label}${req ? ' <i>*</i>' : ' <small class="nil">(không bắt buộc)</small>'}</label>${html}<div class="e" id="e_${id}"></div>${help ? `<div class="h">${help}</div>` : ''}</div>`;

  const input = (id, val = '', type = 'text', max = 500, attrs = '') =>
    `<input id="${id}" type="${type}" value="${esc(val)}" maxlength="${max}" ${attrs}>`;

  const area = (id, val = '', max = 2000) =>
    `<textarea id="${id}" maxlength="${max}">${esc(val)}</textarea><div class="h count" data-count="${id}" data-max="${max}">${String(val).length}/${max} ký tự</div>`;

  const dl = (items) =>
    `<dl class="dl">${items.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;

  const footer = (save = 'Lưu') =>
    `<div class="row modal-foot"><div class="sp"></div><button class="btn" id="mC">Hủy</button><button class="btn p" id="mS">${save}</button></div>`;

  function alertHtml(type, msg) {
    if (!msg) return '';
    const ic = type === 'ok' ? ICONS.OK : type === 'warn' ? ICONS.WARN : type === 'info' ? ICONS.INFO : ICONS.ERR;
    return `<div class="lalert ${type}" role="alert" aria-live="polite">${ic}<div>${msg}</div></div>`;
  }

  let toastTimer = null;

  function toast(m, type = 'ok') {
    const ok = type === 'ok' ? CRM.store.persist() : true;
    document.querySelectorAll('.toast').forEach((e) => e.remove());
    if (toastTimer) clearTimeout(toastTimer);

    const icon = type === 'err' ? '✕ ' : type === 'warn' ? '⚠ ' : type === 'info' ? 'ℹ ' : '✓ ';
    const t = document.createElement('div');
    t.className = 'toast' + (type && type !== 'ok' ? ' ' + type : '');
    t.setAttribute('role', type === 'err' ? 'alert' : 'status');
    t.textContent = icon + m + (ok ? '' : ' · Không lưu được vào bộ nhớ trình duyệt');
    document.body.appendChild(t);
    toastTimer = setTimeout(() => {
      t.remove();
      toastTimer = null;
    }, 3000);
  }

  function modal(html) {
    const L = getLayer();
    L.innerHTML = `<div class="ov"><div class="modal" role="dialog" aria-modal="true" tabindex="-1">${html}</div></div>`;
    const f = L.querySelector('button,input');
    if (f) f.focus();
  }

  function closeLayer() {
    const L = getLayer();
    if (L) L.innerHTML = '';
    $('confirmLayer')?.remove();
  }

  function errors(er) {
    let first;
    Object.entries(er).forEach(([id, msg]) => {
      const e = $('e_' + id);
      const el = $(id);
      if (e) e.textContent = msg || '';
      if (el) el.classList.toggle('bad', !!msg);
      if (msg && !first) first = el;
    });
    first?.focus();
    return !first;
  }

  function wireCounts(root = getLayer()) {
    root.querySelectorAll('[data-count]').forEach((c) => {
      const i = $(c.dataset.count);
      i?.addEventListener('input', () => {
        c.textContent = `${i.value.length}/${c.dataset.max} ký tự`;
      });
    });
  }

  function ask(message, yes, no = () => {}, ok = 'Xác nhận', cancel = 'Ở lại') {
    $('confirmLayer')?.remove();
    const el = document.createElement('div');
    el.id = 'confirmLayer';
    el.className = 'ov confirm-layer';
    el.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true"><h3>Xác nhận thao tác</h3><p>${esc(message)}</p><div class="row modal-foot"><div class="sp"></div><button class="btn" data-no>${esc(cancel)}</button><button class="btn p" data-yes>${esc(ok)}</button></div></div>`;
    document.body.append(el);
    const prev = document.activeElement;
    const done = (fn) => {
      el.remove();
      fn();
      if (prev?.isConnected) prev.focus();
    };
    el.querySelector('[data-no]').onclick = () => done(no);
    el.querySelector('[data-yes]').onclick = () => done(yes);
    el.querySelector('[data-no]').focus();
  }

  function cancelDirty(root, cb = closeLayer) {
    const snapshot = () =>
      Array.from(root.querySelectorAll('input,select,textarea'))
        .map((e) => e.value + '|' + e.checked)
        .join('\u001f');
    const initial = snapshot();
    return () => {
      if (initial === snapshot()) cb();
      else ask('Bạn có chắc muốn hủy? Dữ liệu chưa lưu sẽ bị mất.', cb, () => {}, 'Hủy thay đổi', 'Tiếp tục nhập');
    };
  }

  function clearInline(e) {
    const el = e.target;
    if (el?.id) {
      el.classList.remove('bad');
      const err = $('e_' + el.id);
      if (err) err.textContent = '';
    }
  }

  CRM.ui = {
    getView,
    getLayer,
    tag,
    levelBadge,
    title,
    selX,
    options,
    field,
    input,
    area,
    dl,
    footer,
    alertHtml,
    toast,
    modal,
    closeLayer,
    errors,
    wireCounts,
    ask,
    cancelDirty,
    clearInline,
  };
})();
