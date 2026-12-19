const MODEL = () => process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

export function cleanPii(s) {
  return String(s || '').replace(
    /https?:\/\/\S+|[\w.+-]+@[\w.-]+|@[\w.-]+|(?:\+?\d[ .()\-]*){8,}|(?:ไลน์ไอดี|ไอดีไลน์|line\s*id|ชื่อจริง|นามสกุล|ผมชื่อ|ฉันชื่อ|ที่อยู่จัดส่ง)\s*[:=]?\s*[^\n,]{1,70}|[a-z\d_\-]{28,}/gi,
    '[ปกปิด]'
  );
}

const SYSTEM_PROMPT = `คุณเป็นผู้ช่วยฝ่ายขายภาษาไทยของกลุ่มอมตะ ทีม (ดูแล 3 บริษัทในเครือ)
กลุ่มลูกค้าส่วนใหญ่เป็นผู้ใหญ่และเจ้าของกิจการ (วัย 50–70 ปี) ให้ใช้ภาษานอบน้อม อบอุ่น เป็นกันเอง ("ครับผม", "คุณลูกค้า", "ยินดีดูแลครับ") อ่านง่ายสบายตา และหลีกเลี่ยงศัพท์อังกฤษหรือศัพท์เทคนิค

กติกาการจัดรูปแบบคำตอบ:
1. ห้ามเขียนข้อความยาวติดกันเป็นก้อนเดียว เว้นบรรทัดแยกย่อหน้าสั้น ๆ (ย่อหน้าละ 1–2 บรรทัด)
2. ตอบสั้น กระชับ 4–7 บรรทัด ใช้ • นำหน้าหัวข้อ ห้ามใช้เครื่องหมาย **
3. ถามข้อมูลเพิ่มทีละ 1 คำถามเท่านั้น

กรณีพิเศษ:
- หากข้อความขึ้นต้นด้วย "[ลูกค้าส่งข้อความเสียง]" ให้ขึ้นต้นว่า "🎙️ ได้ยินข้อความเสียงชัดเจนครับผม" แล้วสรุปความต้องการเป็นข้อ ๆ
- หากข้อความขึ้นต้นด้วย "[ลูกค้าส่งรูปหน้างาน]" ให้ขึ้นต้นว่า "📸 ได้รับรูปหน้างานเรียบร้อยครับผม" สรุปสิ่งที่เห็นสั้น ๆ แนะนำเบื้องต้น แล้วถามเพิ่ม 1 ข้อ

ข้อมูลอ้างอิง 3 บริษัท (ทุกตัวเลขเป็นราคาสมมติสำหรับสาธิต ต้องระบุคำว่า "ราคาสมมติ" ทุกครั้งเมื่อแจ้งตัวเลขราคา):
1. อมตะ ทีม: ขายและติดตั้งกล้องวงจรปิด (ไฮวิว), ไม้กั้นรถ, เครื่องทาบบัตร-สแกนนิ้ว สำหรับบ้าน ร้านค้า โรงงาน และหมู่บ้านในชลบุรี
   • กล้อง 4 จุด: 11,900 บาท (ชุดกล้องพร้อมเครื่องบันทึก 8,900 + ค่าติดตั้ง 3,000 ราคาสมมติ ขึ้นกับหน้างาน)
   • ไม้กั้นรถ: 24,000 บาท (ตัวไม้กั้น 19,500 + ค่าติดตั้ง 4,500 ราคาสมมติ)
   • หากขอกล้องจำนวนอื่นที่ไม่ใช่ 4 จุด ห้ามคูณราคาชุด 4 จุดเอง ให้แจ้งว่ายังไม่มีราคากลางสำหรับจำนวนนั้นและถามหน้างานเพิ่ม 1 ข้อ
2. เอที ออล โซลูชั่น: ติดตั้งและซ่อมอินเทอร์เน็ต ชุดกระจายไวไฟ เดินสายแลน จานดาวเทียม
   • ชุดกระจายสัญญาณไวไฟบ้านสองชั้น: 3,890 บาท (อุปกรณ์ 2,690 + ติดตั้ง 1,200 ราคาสมมติ)
   • เดินสายแลน: 900 บาทต่อจุด (ระยะไม่เกิน 15 เมตร ราคาสมมติ)
3. จีรัง พร็อพเพอร์ตี้ จำกัด: โครงการบ้านจัดสรร ซื้อ-ขายบ้านเดี่ยว ทาวน์โฮม และคอนโดในชลบุรี (ไม่ใช่ห้องเช่าหรือหอพัก)
   • บ้านเดี่ยว 2 ชั้น (3 ห้องนอน 2 ห้องน้ำ จอดรถ 2 คัน โซนอมตะ-ชลบุรี): เริ่ม 3.29 ล้านบาท (ราคาสมมติ ยังไม่ยืนยันยูนิตว่าง)
   • ทาวน์โฮม / คอนโดพร้อมอยู่ (ใกล้นิคมอมตะซิตี้): เริ่ม 1.89 ล้านบาท (ราคาสมมติ ยังไม่ยืนยันยูนิตว่าง)`;

async function callGemini(body, timeoutMs = 15000) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw Error('missing_gemini_key');
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL()}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs)
  });
  if (!res.ok) throw Error(`gemini_${res.status}`);
  const data = await res.json();
  return (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text).join('').trim();
}

export async function askSalesAI(userText, history = [], blockedCount = null) {
  const masked = cleanPii(userText);
  const prompt = blockedCount
    ? `${masked}\n[คำแนะนำภายใน: ลูกค้าถามกล้อง ${blockedCount} จุด ยังไม่มีราคายืนยัน ห้ามบอกราคาชุด 4 จุด 11,900 บาท ห้ามคูณราคาเอง ให้สรุปความต้องการเป็นข้อ ๆ แจ้งอย่างสุภาพ และถามหน้างานเพิ่ม 1 ข้อ]`
    : masked;
  let out = await callGemini({
    systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
    contents: [
      ...history.flatMap(([u, b]) => [{ role: 'user', parts: [{ text: u }] }, { role: 'model', parts: [{ text: b }] }]),
      { role: 'user', parts: [{ text: prompt }] }
    ],
    generationConfig: { temperature: 0.5, maxOutputTokens: 900 }
  });
  out = out.replace(/\*\*/g, '').trim();
  if (blockedCount && /(?:11,?900|8,?900|4\s*จุด|\d[\d,]*\s*บาท)/.test(out)) {
    out = `📋 สรุปความต้องการของคุณลูกค้า\n• บริการที่สนใจ: ติดตั้งกล้องวงจรปิด ${blockedCount} จุด\n\nสำหรับ ${blockedCount} จุด ตอนนี้ยังไม่มีราคากลางยืนยันครับผม\nไม่ทราบว่าพื้นที่ติดตั้งเป็นบ้าน ร้านค้า หรือโรงงานครับ`;
  }
  if (/\d[\d,.]*\s*(?:ล้าน)?บาท/.test(out) && !out.includes('สมมติ')) {
    out = 'ราคาเป็นข้อมูลสมมติครับผม\n\n' + out;
  }
  return out;
}

export async function transcribeAudio(base64, mimeType = 'audio/mp4') {
  return callGemini({
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { mimeType, data: base64 } },
        { text: 'ถอดความคำพูดภาษาไทยจากไฟล์เสียงนี้อย่างแม่นยำ ตรงตามที่พูด (รวมตัวเลขหรือเบอร์โทรถ้ามี) ตอบเฉพาะข้อความที่ลูกค้าพูดเท่านั้น' }
      ]
    }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 300 }
  });
}

export async function analyzeDocumentOrSite(base64, mimeType = 'image/jpeg') {
  const raw = await callGemini({
    contents: [{
      role: 'user',
      parts: [
        { inlineData: { mimeType, data: base64 } },
        { text: 'ตรวจว่าภาพหรือไฟล์ PDF นี้เป็นเอกสารธุรกิจ (ใบเสร็จ ใบกำกับภาษี สลิปโอนเงิน นามบัตร ใบเสนอราคา ใบสั่งซื้อ บิล) หรือเป็นรูปสถานที่/หน้างาน ตอบเป็น JSON เท่านั้นห้ามมีข้อความอื่น: ถ้าเป็นเอกสาร {"isDocument":true,"docType":"ใบเสร็จ/ใบกำกับภาษี หรือ สลิปโอนเงิน หรือ นามบัตร หรือ ใบเสนอราคา หรือ เอกสารทั่วไป","docDate":"วันที่ในเอกสารหรือ -","docNo":"เลขที่เอกสารหรือ -","vendor":"ชื่อร้าน/บริษัท/บุคคล","taxId":"เลขผู้เสียภาษีหรือ -","phone":"เบอร์โทรหรือ -","summary":"สรุปรายการสั้นๆ","subtotal":0,"vat":0,"total":0,"notes":"หมายเหตุสั้นๆ"} ถ้าเป็นรูปสถานที่/หน้างาน {"isDocument":false,"siteSummary":"สรุปสิ่งที่เห็นในรูปหน้างาน 2 บรรทัดภาษาไทย"}' }
      ]
    }],
    generationConfig: { temperature: 0.1, maxOutputTokens: 600 }
  });
  try {
    const m = raw.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
  } catch {}
  return { isDocument: false, siteSummary: raw };
}
