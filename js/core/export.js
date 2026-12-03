/* ==========================================================================
   CORE EXPORT: Tạo và tải tệp Excel (.xlsx) tối giản, giữ nguyên số 0 đầu
   ========================================================================== */
(() => {
  const CRM = (window.CRM = window.CRM || {});

  function xlsx(name, rows) {
    const enc = new TextEncoder();
    const xml = (v) =>
      String(v ?? '')
        .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const col = (i) => {
      let s = '';
      for (i++; i; i = Math.floor((i - 1) / 26)) {
        s = String.fromCharCode(65 + ((i - 1) % 26)) + s;
      }
      return s;
    };

    const sheet =
      '<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' +
      rows
        .map(
          (r, i) =>
            `<row r="${i + 1}">${r
              .map((v, j) => `<c r="${col(j)}${i + 1}" t="inlineStr"><is><t xml:space="preserve">${xml(v)}</t></is></c>`)
              .join('')}</row>`
        )
        .join('') +
      '</sheetData></worksheet>';

    const files = {
      '[Content_Types].xml':
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels':
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml':
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Danh sách" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml': sheet,
    };

    const crc = (b) => {
      let c = -1;
      for (const v of b) {
        c ^= v;
        for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
      }
      return (c ^ -1) >>> 0;
    };

    const blocks = [];
    const cent = [];
    let off = 0;
    let sz = 0;

    for (const [p, s] of Object.entries(files)) {
      const n = enc.encode(p);
      const b = enc.encode(s);
      const c = crc(b);

      const h = new Uint8Array(30 + n.length);
      const v = new DataView(h.buffer);
      v.setUint32(0, 0x04034b50, true);
      v.setUint16(4, 20, true);
      v.setUint32(14, c, true);
      v.setUint32(18, b.length, true);
      v.setUint32(22, b.length, true);
      v.setUint16(26, n.length, true);
      h.set(n, 30);
      blocks.push(h, b);

      const j = new Uint8Array(46 + n.length);
      const w = new DataView(j.buffer);
      w.setUint32(0, 0x02014b50, true);
      w.setUint16(4, 20, true);
      w.setUint16(6, 20, true);
      w.setUint32(16, c, true);
      w.setUint32(20, b.length, true);
      w.setUint32(24, b.length, true);
      w.setUint16(28, n.length, true);
      w.setUint32(42, off, true);
      j.set(n, 46);
      cent.push(j);

      sz += j.length;
      off += h.length + b.length;
    }

    const end = new Uint8Array(22);
    const v = new DataView(end.buffer);
    v.setUint32(0, 0x06054b50, true);
    v.setUint16(8, cent.length, true);
    v.setUint16(10, cent.length, true);
    v.setUint32(12, sz, true);
    v.setUint32(16, off, true);

    const url = URL.createObjectURL(
      new Blob([...blocks, ...cent, end], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  CRM.exporter = { xlsx };
})();
