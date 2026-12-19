import JSZip from 'jszip';
import { toNum } from './storage.js';

const COLUMNS = [
  { key: 'id', title: 'รหัสเอกสาร', width: 16, type: 'str' },
  { key: 'scanned_at', title: 'วันเวลาที่สแกน', width: 20, type: 'str' },
  { key: 'doc_type', title: 'ประเภทเอกสาร', width: 22, type: 'str' },
  { key: 'doc_date', title: 'วันที่ในเอกสาร', width: 15, type: 'str' },
  { key: 'doc_no', title: 'เลขที่เอกสาร', width: 18, type: 'str' },
  { key: 'vendor', title: 'ชื่อร้าน / บริษัท / บุคคล', width: 28, type: 'str' },
  { key: 'tax_id', title: 'เลขผู้เสียภาษี', width: 18, type: 'str' },
  { key: 'phone', title: 'เบอร์ติดต่อ', width: 16, type: 'str' },
  { key: 'summary', title: 'รายการสรุป', width: 38, type: 'str' },
  { key: 'subtotal', title: 'ยอดก่อน VAT', width: 15, type: 'num' },
  { key: 'vat', title: 'VAT 7%', width: 13, type: 'num' },
  { key: 'total', title: 'ยอดสุทธิ (บาท)', width: 17, type: 'num' },
  { key: 'notes', title: 'หมายเหตุ', width: 26, type: 'str' }
];

function xmlEsc(s) {
  return String(s ?? '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function colLetter(n) {
  let s = '';
  let x = n + 1;
  while (x > 0) {
    const r = (x - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    x = Math.floor((x - 1) / 26);
  }
  return s;
}

export async function generateXlsxBuffer(records = []) {
  const zip = new JSZip();

  zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`);

  zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`);

  zip.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets><sheet name="OCR เอกสาร" sheetId="1" r:id="rId1"/></sheets>
</workbook>`);

  zip.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`);

  zip.file('xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts>
  <fonts count="3">
    <font><sz val="11"/><name val="Tahoma"/></font>
    <font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Tahoma"/></font>
    <font><b/><sz val="11"/><color rgb="FF103F36"/><name val="Tahoma"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF103F36"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFEFF8EF"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFD5E2DC"/></left>
      <right style="thin"><color rgb="FFD5E2DC"/></right>
      <top style="thin"><color rgb="FFD5E2DC"/></top>
      <bottom style="thin"><color rgb="FFD5E2DC"/></bottom>
    </border>
  </borders>
  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
  <cellXfs count="6">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
    <xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="top"/></xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf>
    <xf numFmtId="164" fontId="2" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>
  </cellXfs>
</styleSheet>`);

  const colsXml = COLUMNS.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.width}" customWidth="1"/>`).join('');
  const rows = [];
  rows.push(`<row r="1" ht="28" customHeight="1">${COLUMNS.map((c, i) =>
    `<c r="${colLetter(i)}1" t="inlineStr" s="1"><is><t>${xmlEsc(c.title)}</t></is></c>`
  ).join('')}</row>`);

  const ordered = [...records].reverse();
  ordered.forEach((rec, idx) => {
    const r = idx + 2;
    const cells = COLUMNS.map((c, ci) => {
      const ref = `${colLetter(ci)}${r}`;
      if (c.type === 'num') return `<c r="${ref}" s="3"><v>${toNum(rec[c.key])}</v></c>`;
      return `<c r="${ref}" t="inlineStr" s="2"><is><t>${xmlEsc(rec[c.key] || '-')}</t></is></c>`;
    }).join('');
    rows.push(`<row r="${r}">${cells}</row>`);
  });

  const totalRow = ordered.length + 2;
  const lastDataRow = Math.max(2, ordered.length + 1);
  const sumCells = COLUMNS.map((c, ci) => {
    const ref = `${colLetter(ci)}${totalRow}`;
    if (ci === 0) return `<c r="${ref}" t="inlineStr" s="4"><is><t>รวมทั้งหมด (${ordered.length} รายการ)</t></is></c>`;
    if (c.type === 'num') {
      const col = colLetter(ci);
      return `<c r="${ref}" s="5"><f>${ordered.length ? `SUM(${col}2:${col}${lastDataRow})` : '0'}</f></c>`;
    }
    return `<c r="${ref}" t="inlineStr" s="4"><is><t></t></is></c>`;
  }).join('');
  rows.push(`<row r="${totalRow}" ht="24" customHeight="1">${sumCells}</row>`);

  zip.file('xl/worksheets/sheet1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
  <cols>${colsXml}</cols>
  <sheetData>${rows.join('')}</sheetData>
</worksheet>`);

  return zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
}
