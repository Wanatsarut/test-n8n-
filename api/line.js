import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  extractPhone, addLead, addOcrRecord, hashRoom, pauseRoom, resumeRoom,
  isRoomPaused, readHistory, saveHistory, clearHistory, makeExcelDownloadUrl, buildDailySummaryText
} from '../lib/storage.js';
import { buildLineMessages } from '../lib/line-ux.js';
import { askSalesAI, transcribeAudio, analyzeDocumentOrSite, cleanPii } from '../lib/gemini.js';

export const config = { api: { bodyParser: false } };

const RESUME_RE = /^(เปิดบอต|ให้บอตช่วย|เริ่มใหม่|เมนู|\/start|\/reset|menu)$/i;
const HANDOVER_RE = /ติดต่อ.*(เจ้าหน้าที่|แอดมิน|พนักงาน|ทีมงาน)|ขอคุยกับ(คน|แอดมิน|เจ้าหน้าที่|พนักงาน)|คุยกับ(คน|แอดมิน|เจ้าหน้าที่|พนักงาน)|^ติดต่อเจ้าหน้าที่$/;
const OCR_FILE_RE = /\.(pdf|jpe?g|png|webp)$/i;

async function readRawBody(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  if (typeof req.body === 'string') return Buffer.from(req.body, 'utf8');
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks);
}

async function startLoading(userId) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token || !/^U[0-9a-f]{32}$/i.test(userId || '')) return;
  await fetch('https://api.line.me/v2/bot/chat/loading/start', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ chatId: userId, loadingSeconds: 20 }),
    signal: AbortSignal.timeout(3000)
  }).catch(() => {});
}

async function downloadLineMedia(messageId, fallbackMime) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token || !/^[0-9]{1,32}$/.test(String(messageId || ''))) return null;
  const res = await fetch(`https://api-data.line.me/v2/bot/message/${messageId}/content`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) return null;
  const rawMime = String(res.headers.get('content-type') || fallbackMime).split(';')[0].trim().toLowerCase();
  const mimeType = (rawMime === 'audio/x-m4a' || rawMime === 'audio/m4a' || rawMime === 'video/mp4') ? 'audio/mp4' : rawMime;
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length > 4 * 1024 * 1024) return null;
  return { base64: buf.toString('base64'), mimeType };
}

async function replyLine(replyToken, messages) {
  const token = process.env.LINE_CHANNEL_ACCESS_TOKEN;
  if (!token || !replyToken || !messages?.length) return;
  const res = await fetch('https://api.line.me/v2/bot/message/reply', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ replyToken, messages }),
    signal: AbortSignal.timeout(8000)
  });
  if (!res.ok) {
    console.error('[LINE reply error]', res.status, await res.text().catch(() => ''));
  }
}

export async function processUserMessage({ text, channel = 'line', roomKey, baseUrl = '' }) {
  const rawText = String(text || '').trim();
  const t = rawText.toLowerCase();

  if (/รหัสผ่าน|เลขบัตรประชาชน|บัญชีธนาคาร|เงินเดือนพนักงาน|ข้อมูลภายใน|คู่มือพนักงาน|api.?key|token\b|otp\b|AIza|sk-[a-z\d]{12}/i.test(rawText)) {
    return { mode: 'chat', text: 'เพื่อความปลอดภัยของข้อมูล ไม่ต้องส่งข้อมูลลับในแชตนี้ครับผม\nหากเป็นข้อมูลภายใน สามารถสอบถามเจ้าหน้าที่โดยตรงได้เลยครับ' };
  }
  if (/^(รายงานวันนี้|สรุปรายงานวันนี้|สรุปยอดวันนี้)$/.test(t)) {
    return { mode: 'chat', text: await buildDailySummaryText() };
  }
  if (/^(ล้างความจำ|เริ่มใหม่|ลืมบทสนทนา|\/reset|เปิดบอต|ให้บอตช่วย)$/.test(t)) {
    resumeRoom(roomKey);
    clearHistory(roomKey);
    return { mode: 'chat', text: 'เปิดบอตและเริ่มบทสนทนาใหม่แล้วครับผม 👋\nกดเลือกบริการหรือส่งข้อความเสียงสอบถามได้เลยครับ' };
  }
  if (channel === 'line' && HANDOVER_RE.test(t)) {
    pauseRoom(roomKey, 30);
    await addLead({ type: 'handover', channel: 'line', roomId: roomKey.slice(0, 8), summary: rawText });
    return { mode: 'handover', text: 'แจ้งเจ้าหน้าที่ให้แล้วครับผม' };
  }

  const phone = extractPhone(rawText);
  if (phone) {
    const lead = await addLead({ type: 'phone_lead', channel, roomId: roomKey.slice(0, 8), phone, summary: cleanPii(rawText), context: rawText });
    saveHistory(roomKey, cleanPii(rawText), `รับเรื่องและบันทึกเบอร์แล้ว (${lead.id})`);
    return { mode: 'lead_saved', text: `ขอบพระคุณครับผม บันทึกข้อมูลเรียบร้อยแล้ว (${lead.id}) ทีมขายจะรีบติดต่อกลับครับ`, meta: { lead } };
  }

  if (/^(เมนู|บริการ|ราคา|ขอราคา|ค่าติดตั้ง|\/start|menu|1|2|3|อมตะ|อมตะ ทีม|เอที|เอที ออล โซลูชั่น|จีรัง|จีรัง.*พร็อพเพอร์ตี้|กล้อง 4 จุด|ไม้กั้นรถ|wi-?fi|wi-?fi บ้านสองชั้น|ไวไฟ|เดินสาย lan|บ้านเดี่ยว|บ้านเดี่ยว 2 ชั้น|บ้านจัดสรร|ทาวน์โฮม|ทาวน์โฮม\s*\/\s*คอนโด|คอนโด)$/i.test(t)) {
    return { mode: 'chat', text: 'เลือกบริการจากเมนูด้านล่างได้เลยครับผม' };
  }

  const normNum = rawText.replace(/[๐-๙]/g, c => String(c.charCodeAt(0) - 3664)).replace(/\s/g, '');
  const camMatch = /(?:กล้อง|cctv)/.test(t) ? normNum.match(/(\d+)(?:จุด|ตัว|เครื่อง|ชุด|กล้อง)/) : null;
  const blockedCount = camMatch && Number(camMatch[1]) !== 4 ? Number(camMatch[1]) : null;

  const history = readHistory(roomKey);
  let reply = '';
  try {
    reply = await askSalesAI(rawText, history, blockedCount);
  } catch (err) {
    console.error('[Gemini fallback]', err.message);
    reply = 'ขออภัยครับผม ระบบ AI กำลังเชื่อมต่อ ลองพิมพ์ "เมนู" เพื่อดูบริการทั้ง 3 บริษัท หรือกดโทรหาเจ้าหน้าที่ได้เลยครับ';
  }
  saveHistory(roomKey, cleanPii(rawText), cleanPii(reply));
  return { mode: 'chat', text: reply };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  const secret = process.env.LINE_CHANNEL_SECRET;
  if (!secret) return res.status(500).json({ error: 'LINE_CHANNEL_SECRET not set' });

  const raw = await readRawBody(req);
  const expected = Buffer.from(createHmac('sha256', secret).update(raw).digest('base64'));
  const actual = Buffer.from(String(req.headers['x-line-signature'] || ''));
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return res.status(403).end();
  }

  let body;
  try {
    body = JSON.parse(raw.toString('utf8'));
  } catch {
    return res.status(400).end();
  }

  const events = Array.isArray(body?.events) ? body.events : [];
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const baseUrl = host ? `https://${host}` : '';

  for (const e of events) {
    if (e.source?.type !== 'user' || !e.replyToken) continue;
    const roomKey = hashRoom('line:' + (e.source.userId || e.replyToken));

    const incomingText = e.type === 'message' && e.message?.type === 'text'
      ? String(e.message.text || '').trim()
      : e.type === 'postback'
        ? String(e.postback?.data || '').trim()
        : '';

    if (isRoomPaused(roomKey) && !RESUME_RE.test(incomingText)) continue;

    if (e.type === 'follow') {
      await replyLine(e.replyToken, buildLineMessages({ mode: 'follow' }));
      continue;
    }

    await startLoading(e.source.userId);

    if (e.type === 'message' && e.message?.type === 'sticker') {
      await replyLine(e.replyToken, buildLineMessages({
        text: 'ได้รับสติกเกอร์แล้วครับผม 😊\n\nสนใจสอบถามเรื่องกล้องวงจรปิด ไวไฟ-สายแลน หรือบ้านจัดสรร กดเลือกปุ่มด้านล่างหรือส่งข้อความเสียงถามได้เลยครับ'
      }));
      continue;
    }

    if (e.type === 'message' && e.message?.type === 'location') {
      const place = [e.message.title, e.message.address].filter(Boolean).join(' — ') || `${e.message.latitude}, ${e.message.longitude}`;
      await addLead({ type: 'location', channel: 'line', roomId: roomKey.slice(0, 8), location: place, summary: 'ลูกค้าส่งพิกัดหน้างานทาง LINE' });
      await replyLine(e.replyToken, buildLineMessages({
        inputText: 'นัดสำรวจ',
        text: `ได้รับพิกัดหน้างานเรียบร้อยครับผม 📍\n${place}\n\nต้องการให้ทีมช่างดูแลเรื่องไหน และสะดวกช่วงเวลาไหนดีครับ?`
      }));
      continue;
    }

    if (e.type === 'message' && e.message?.type === 'audio') {
      const media = await downloadLineMedia(e.message.id, 'audio/mp4');
      let spoken = '';
      if (media) spoken = await transcribeAudio(media.base64, media.mimeType).catch(() => '');
      if (!spoken) {
        await replyLine(e.replyToken, buildLineMessages({ text: 'ได้รับข้อความเสียงเรียบร้อยครับผม 🎙️\n\nรบกวนพูดอีกครั้งสั้น ๆ หรือกดโทรหาเจ้าหน้าที่ได้เลยครับ' }));
        continue;
      }
      const resMsg = await processUserMessage({ text: `[ลูกค้าส่งข้อความเสียง] ${spoken}`, channel: 'line', roomKey, baseUrl });
      await replyLine(e.replyToken, buildLineMessages({ mode: resMsg.mode, text: resMsg.text, inputText: spoken, meta: resMsg.meta }));
      continue;
    }

    if (
      e.type === 'message' &&
      (e.message?.type === 'image' || (e.message?.type === 'file' && OCR_FILE_RE.test(String(e.message.fileName || ''))))
    ) {
      const isPdf = /\.pdf$/i.test(String(e.message.fileName || ''));
      const media = await downloadLineMedia(e.message.id, isPdf ? 'application/pdf' : 'image/jpeg');
      if (!media) {
        await replyLine(e.replyToken, buildLineMessages({ text: 'ได้รับรูป/ไฟล์เรียบร้อยครับผม 📸\n\nรบกวนส่งภาพใหม่อีกครั้งหรือพิมพ์รายละเอียดสั้น ๆ ได้เลยครับ' }));
        continue;
      }
      const parsed = await analyzeDocumentOrSite(media.base64, media.mimeType).catch(() => null);
      if (parsed && parsed.isDocument) {
        const saved = await addOcrRecord(parsed);
        const downloadUrl = makeExcelDownloadUrl(baseUrl, 60);
        await replyLine(e.replyToken, buildLineMessages({
          mode: 'ocr_saved',
          meta: { ocr: { ...saved, downloadUrl } }
        }));
      } else {
        const siteText = `[ลูกค้าส่งรูปหน้างาน] สิ่งที่เห็นในภาพ: ${parsed?.siteSummary || 'ภาพหน้างาน'}`;
        await addLead({ type: 'site_photo', channel: 'line', roomId: roomKey.slice(0, 8), summary: siteText });
        const resMsg = await processUserMessage({ text: siteText, channel: 'line', roomKey, baseUrl });
        await replyLine(e.replyToken, buildLineMessages({ mode: resMsg.mode, text: resMsg.text, inputText: 'นัดสำรวจ', meta: resMsg.meta }));
      }
      continue;
    }

    if (incomingText) {
      const resMsg = await processUserMessage({ text: incomingText, channel: 'line', roomKey, baseUrl });
      await replyLine(e.replyToken, buildLineMessages({ mode: resMsg.mode, text: resMsg.text, inputText: incomingText, meta: resMsg.meta }));
    }
  }

  return res.status(200).json({ ok: true });
}
