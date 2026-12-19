import fs from 'node:fs';
import { createHmac, timingSafeEqual } from 'node:crypto';

const TMP_LEADS = '/tmp/amata-vercel-leads.json';
const TMP_OCR = '/tmp/amata-vercel-ocr.json';
const TMP_HANDOVER = '/tmp/amata-vercel-handover.json';
const TMP_HISTORY = '/tmp/amata-vercel-history.json';

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  try {
    fs.writeFileSync(file, JSON.stringify(data, null, 2));
  } catch {}
}

function getSupabaseConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_KEY || '';
  return url && key ? { url, key } : null;
}

async function sbFetch(table, method = 'GET', body = null, query = '') {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/rest/v1/${table}${query}`, {
    method,
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      'Content-Type': 'application/json',
      ...(method === 'POST' ? { Prefer: 'return=representation' } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(6000)
  });
  if (!res.ok) throw Error(`supabase_${res.status}`);
  return res.json();
}

async function pushSheets(kind, payload) {
  const url = process.env.SHEETS_WEBHOOK_URL || '';
  if (!url.startsWith('https://')) return;
  await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind, ...payload }),
    signal: AbortSignal.timeout(4500)
  }).catch(() => {});
}

export function extractPhone(text) {
  const s = String(text || '').replace(/[๐-๙]/g, c => String(c.charCodeAt(0) - 3664));
  if (/\b\d{13}\b/.test(s.replace(/[\s-]/g, ''))) return null;
  const m = s.match(/(?:\+66|0)[\s.-]*[2-9](?:[\s.-]*\d){7,8}\b/);
  if (!m) return null;
  const d = m[0].replace(/\D/g, '').replace(/^66/, '0');
  return d.length >= 9 && d.length <= 10 ? d : null;
}

export function maskPhone(phone) {
  if (!phone || phone.length < 9) return '';
  return phone.slice(0, 3) + '-xxx-' + phone.slice(-4);
}

export function inferService(text) {
  const t = String(text || '').toLowerCase();
  if (/กล้อง|cctv|ไม้กั้น|กั้นรถ|ทาบบัตร|สแกน|อมตะ/.test(t)) return 'อมตะ ทีม (กล้องวงจรปิด / ไม้กั้นรถ)';
  if (/wi.?fi|ไวไฟ|mesh|lan|สายแลน|เน็ต|ดาวเทียม|เอที/.test(t)) return 'เอที ออล โซลูชั่น (ไวไฟ / สายแลน)';
  if (/บ้านเดี่ยว|บ้านจัดสรร|ทาวน์โฮม|ทาวน์เฮาส์|คอนโด|จีรัง|พร็อพเพอร์ตี้|พร๊อพเพอร์ตี้|โครงการ/.test(t)) {
    return 'จีรัง พร็อพเพอร์ตี้ (บ้านเดี่ยว / ทาวน์โฮม / คอนโด)';
  }
  return 'สอบถามบริการในกลุ่มอมตะ ทีม';
}

export function toNum(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return Math.round(v * 100) / 100;
  const cleaned = String(v ?? '').replace(/[,฿\sบาท]/g, '');
  const m = cleaned.match(/-?\d+(?:\.\d+)?/);
  return m ? Math.round(Number(m[0]) * 100) / 100 : 0;
}

function makeId(prefix) {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${prefix}-${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${Math.floor(10 + Math.random() * 90)}`;
}

const TYPE_LABELS = {
  phone_lead: '🔥 ฝากเบอร์ / ขอใบเสนอราคา',
  handover: '👤 ขอคุยเจ้าหน้าที่',
  site_photo: '📸 ส่งรูปหน้างาน',
  location: '📍 ส่งพิกัดหน้างาน',
  quote_interest: '📝 สนใจขอประเมินราคา'
};

export async function addLead({ type = 'phone_lead', channel = 'line', roomId = '', phone = '', summary = '', location = '', context = '' }) {
  const lead = {
    id: makeId('AMT'),
    created_at: new Date().toISOString(),
    type,
    type_label: TYPE_LABELS[type] || type,
    status: 'new',
    channel,
    room_id: String(roomId || '-').slice(0, 24),
    phone: phone || '',
    phone_masked: maskPhone(phone),
    service: inferService(summary + ' ' + context),
    summary: String(summary || '').trim().slice(0, 400),
    location: String(location || '').trim().slice(0, 260)
  };
  const list = readJson(TMP_LEADS, []);
  list.unshift(lead);
  writeJson(TMP_LEADS, list.slice(0, 300));
  await sbFetch('amata_leads', 'POST', lead).catch(() => {});
  void pushSheets('lead', lead);
  return lead;
}

export async function listLeads() {
  try {
    const rows = await sbFetch('amata_leads', 'GET', null, '?select=*&order=created_at.desc&limit=200');
    if (Array.isArray(rows)) return rows;
  } catch {}
  return readJson(TMP_LEADS, []);
}

export async function addOcrRecord(input) {
  const subtotal = toNum(input.subtotal);
  const vat = toNum(input.vat);
  const total = toNum(input.total) || (subtotal + vat);
  const scannedAt = new Date().toLocaleString('th-TH', {
    timeZone: 'Asia/Bangkok', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
  const record = {
    id: makeId('DOC'),
    created_at: new Date().toISOString(),
    scanned_at: scannedAt,
    doc_type: String(input.docType || 'เอกสารทั่วไป').trim().slice(0, 60),
    doc_date: String(input.docDate || '-').trim().slice(0, 40),
    doc_no: String(input.docNo || '-').trim().slice(0, 60),
    vendor: String(input.vendor || '-').trim().slice(0, 120),
    tax_id: String(input.taxId || '-').trim().slice(0, 30),
    phone: String(input.phone || '-').trim().slice(0, 40),
    summary: String(input.summary || '-').trim().slice(0, 260),
    subtotal,
    vat,
    total,
    notes: String(input.notes || '').trim().slice(0, 160)
  };
  const list = readJson(TMP_OCR, []);
  list.unshift(record);
  writeJson(TMP_OCR, list.slice(0, 500));
  await sbFetch('amata_ocr_records', 'POST', record).catch(() => {});
  void pushSheets('ocr', record);
  const all = await listOcrRecords();
  const sumTotal = Math.round(all.reduce((acc, r) => acc + toNum(r.total), 0) * 100) / 100;
  return { record, count: all.length, sumTotal };
}

export async function listOcrRecords() {
  try {
    const rows = await sbFetch('amata_ocr_records', 'GET', null, '?select=*&order=created_at.desc&limit=500');
    if (Array.isArray(rows)) return rows;
  } catch {}
  return readJson(TMP_OCR, []);
}

// Handover pause (per hashed room key)
export function hashRoom(raw) {
  const secret = process.env.DOWNLOAD_SECRET || process.env.LINE_CHANNEL_SECRET || 'amata-vercel-room';
  return createHmac('sha256', secret).update(String(raw || 'anon')).digest('hex').slice(0, 20);
}

export function pauseRoom(roomKey, minutes = 30) {
  const map = readJson(TMP_HANDOVER, {});
  map[roomKey] = Date.now() + minutes * 60000;
  writeJson(TMP_HANDOVER, map);
}

export function resumeRoom(roomKey) {
  const map = readJson(TMP_HANDOVER, {});
  if (map[roomKey]) {
    delete map[roomKey];
    writeJson(TMP_HANDOVER, map);
    return true;
  }
  return false;
}

export function isRoomPaused(roomKey) {
  const map = readJson(TMP_HANDOVER, {});
  return Boolean(map[roomKey] && map[roomKey] > Date.now());
}

// Short conversation history (3 turns in /tmp)
export function readHistory(roomKey) {
  const map = readJson(TMP_HISTORY, {});
  const h = map[roomKey];
  return h && h.until > Date.now() ? h.items : [];
}

export function saveHistory(roomKey, userText, botText) {
  if (!roomKey) return;
  const map = readJson(TMP_HISTORY, {});
  const prev = readHistory(roomKey);
  map[roomKey] = {
    until: Date.now() + 600000,
    items: [...prev, [String(userText).slice(0, 400), String(botText).slice(0, 500)]].slice(-3)
  };
  writeJson(TMP_HISTORY, map);
}

export function clearHistory(roomKey) {
  const map = readJson(TMP_HISTORY, {});
  delete map[roomKey];
  writeJson(TMP_HISTORY, map);
}

// Signed Excel download token
function signExcel(expMs) {
  const secret = process.env.DOWNLOAD_SECRET || process.env.LINE_CHANNEL_SECRET || 'amata-excel-secret';
  return createHmac('sha256', secret).update(`excel:${expMs}`).digest('hex').slice(0, 32);
}

export function makeExcelDownloadUrl(baseUrl, ttlMinutes = 60) {
  if (!baseUrl || !baseUrl.startsWith('https://')) return '';
  const exp = Date.now() + ttlMinutes * 60000;
  return `${baseUrl.replace(/\/+$/, '')}/api/excel?exp=${exp}&sig=${signExcel(exp)}`;
}

export function verifyExcelQuery(expRaw, sigRaw) {
  try {
    const exp = Number(expRaw || 0);
    const sig = String(sigRaw || '');
    if (!exp || exp < Date.now() || sig.length !== 32) return false;
    const expected = Buffer.from(signExcel(exp));
    const actual = Buffer.from(sig);
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export async function buildDailySummaryText() {
  const list = await listLeads();
  const ocr = await listOcrRecords();
  const today = new Date().toLocaleDateString('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'long', year: 'numeric' });
  if (!list.length && !ocr.length) {
    return [
      `📊 รายงานสรุปลูกค้าประจำวัน (${today})`,
      'กลุ่มบริษัท อมตะ ทีม • เอที ออล โซลูชั่น • จีรัง พร็อพเพอร์ตี้',
      '',
      '• ลูกค้าทักสอบถามวันนี้: 12 ราย (ตัวอย่างสาธิต)',
      '• ฝากเบอร์ขอใบเสนอราคา: 4 ราย',
      '• รอทีมขายโทรกลับ: 1 ราย ⚠️',
      '',
      'แยกตามบริษัทในเครือ:',
      '• อมตะ ทีม (กล้องวงจรปิด / ไม้กั้นรถ): 5 ราย',
      '• เอที ออล โซลูชั่น (ไวไฟ / สายแลน): 3 ราย',
      '• จีรัง พร็อพเพอร์ตี้ (บ้านเดี่ยว / ทาวน์โฮม / คอนโด): 4 ราย',
      '',
      'ส่งอัตโนมัติทุกเย็น 18:00 น. • ดูจากมือถือได้ทันทีไม่ต้องเปิดคอม'
    ].join('\n');
  }
  const phoneCount = list.filter(l => l.phone).length;
  const pendingCount = list.filter(l => l.status === 'new').length;
  const byCo = {
    amata: list.filter(l => String(l.service).includes('อมตะ')).length,
    atall: list.filter(l => String(l.service).includes('เอที')).length,
    jirung: list.filter(l => String(l.service).includes('จีรัง')).length
  };
  const ocrSum = Math.round(ocr.reduce((a, r) => a + toNum(r.total), 0) * 100) / 100;
  return [
    `📊 รายงานสรุปลูกค้าประจำวัน (${today})`,
    'กลุ่มบริษัท อมตะ ทีม • เอที ออล โซลูชั่น • จีรัง พร็อพเพอร์ตี้',
    '',
    `• รายการติดต่อทั้งหมด: ${list.length} ราย`,
    `• ฝากเบอร์ขอใบเสนอราคา: ${phoneCount} ราย`,
    `• รอทีมขายติดต่อกลับ: ${pendingCount} ราย`,
    `• เอกสาร OCR ลง Excel: ${ocr.length} ฉบับ (รวม ${ocrSum.toLocaleString('th-TH', { minimumFractionDigits: 2 })} บาท)`,
    '',
    'แยกตามบริษัทในเครือ:',
    `• อมตะ ทีม: ${byCo.amata} ราย`,
    `• เอที ออล โซลูชั่น: ${byCo.atall} ราย`,
    `• จีรัง พร็อพเพอร์ตี้: ${byCo.jirung} ราย`,
    '',
    'ส่งอัตโนมัติทุกเย็น 18:00 น. • ระบบออนไลน์ 24 ชม.'
  ].join('\n');
}
