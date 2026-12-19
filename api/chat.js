import { hashRoom } from '../lib/storage.js';
import { CATALOG } from '../lib/line-ux.js';
import { processUserMessage } from './line.js';

function formatItem(idx) {
  const v = CATALOG[Math.floor(idx / 2)];
  const [title, desc, price, q] = v.items[idx % 2];
  return [
    `ตัวอย่างสมมติ • ${v.name}`,
    title,
    '',
    `• รายละเอียด: ${desc}`,
    `• ราคาเริ่มต้น: ${price} (ราคาสมมติ)`,
    `• ขั้นตอน: ${v.next}`,
    '',
    q
  ].join('\n');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const { text, sessionId } = req.body || {};
  if (typeof text !== 'string' || !text.trim() || text.length > 1000) {
    return res.status(400).json({ error: 'Invalid text' });
  }
  const t = text.trim().toLowerCase();
  if (/^(เมนู|บริการ|ราคา|ขอราคา|ค่าติดตั้ง|\/start|menu)$/.test(t)) {
    const out = [
      'สวัสดีครับผม ยินดีต้อนรับสู่กลุ่มอมตะ ทีม 👋 (ราคาสมมติสำหรับสาธิต)',
      '',
      ...CATALOG.map((v, i) => `${['1️⃣', '2️⃣', '3️⃣'][i]} ${v.name}\n• ${v.items.map(a => `${a[0]} (${a[2]})`).join('\n• ')}`),
      '',
      '🎙️ บน LINE สามารถกดไมค์ส่งข้อความเสียง หรือถ่ายรูปใบเสร็จ/สลิปลง Excel ได้ทันทีครับผม'
    ].join('\n');
    return res.status(200).json({ output: out });
  }
  if (/^กล้อง 4 จุด$/.test(t)) return res.status(200).json({ output: formatItem(0) });
  if (/^ไม้กั้นรถ$/.test(t)) return res.status(200).json({ output: formatItem(1) });
  if (/^(wi-?fi|wi-?fi บ้านสองชั้น|ไวไฟ)$/.test(t)) return res.status(200).json({ output: formatItem(2) });
  if (/^เดินสาย lan$/.test(t)) return res.status(200).json({ output: formatItem(3) });
  if (/^(บ้านเดี่ยว|บ้านเดี่ยว 2 ชั้น|บ้านจัดสรร)$/.test(t)) return res.status(200).json({ output: formatItem(4) });
  if (/^(ทาวน์โฮม|ทาวน์โฮม\s*\/\s*คอนโด|คอนโด)$/.test(t)) return res.status(200).json({ output: formatItem(5) });

  const roomKey = hashRoom('web:' + String(sessionId || 'demo').slice(0, 64));
  const result = await processUserMessage({ text, channel: 'web', roomKey });
  return res.status(200).json({ output: result.text });
}
