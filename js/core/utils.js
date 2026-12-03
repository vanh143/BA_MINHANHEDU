/* ==========================================================================
   CORE UTILS: Hàm tiện ích DOM, chuỗi, ngày giờ, chuẩn hóa & kiểm tra hợp lệ
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});

  const $ = (id) => document.getElementById(id);
  const pick = (id) => $(id)?.value?.trim() || '';

  const esc = (s) =>
    String(s ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[c]));

  const norm = (t) =>
    String(t ?? '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .replace(/\s+/g, ' ')
      .trim();

  const digits = (p) => String(p ?? '').replace(/\D/g, '');

  const pretty = (p) => {
    const d = digits(p);
    return d.length === 10 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : p;
  };

  const fmtD = (s) => (s ? s.split('-').reverse().join('/') : '—');
  const fdt = (s) => (s ? `${fmtD(s.slice(0, 10))} ${s.slice(11)}` : '—');

  const now = () => {
    const d = new Date();
    const z = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`;
  };

  const today = () => now().slice(0, 10);
  const ts = (v) => new Date(String(v).replace(' ', 'T')).getTime();

  const uid = (p) =>
    p + '-' + (globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + Math.random().toString(36).slice(2));

  const ini = (n) =>
    String(n || '?')
      .trim()
      .split(/\s+/)
      .slice(-2)
      .map((w) => w[0] || '?')
      .join('')
      .toUpperCase();

  const nameValid = (v) => /^[\p{L}\p{M} .'-]{2,100}$/u.test(v);

  const pwChecks = (pw) => ({
    len: pw.length >= 8,
    case: /[a-z]/.test(pw) && /[A-Z]/.test(pw),
    num: /\d/.test(pw),
  });

  const pwScore = (pw) => {
    const c = pwChecks(pw);
    return (c.len ? 1 : 0) + (c.case ? 1 : 0) + (c.num ? 1 : 0);
  };

  const copyBands = (b) => b.map((r) => ({ ...r }));

  const getRootPath = () => document.body?.dataset?.root || '..';

  function pageUrl(mod, params = {}, hash = '') {
    const file = CRM.cfg.PAGE_FILES[mod] || 'pages/customers.html';
    const base = `${getRootPath()}/${file}`;
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') qs.set(k, String(v));
    });
    const qStr = qs.toString();
    return `${base}${qStr ? '?' + qStr : ''}${hash ? '#' + hash : ''}`;
  }

  CRM.utils = {
    $,
    pick,
    esc,
    norm,
    digits,
    pretty,
    fmtD,
    fdt,
    now,
    today,
    ts,
    uid,
    ini,
    nameValid,
    pwChecks,
    pwScore,
    copyBands,
    getRootPath,
    pageUrl,
  };
})();
