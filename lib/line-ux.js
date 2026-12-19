export const CATALOG = [
  {
    name: 'อมตะ ทีม',
    business: 'ขายและติดตั้งกล้องวงจรปิด ไม้กั้นรถ และระบบควบคุมการเข้าออก',
    next: 'แจ้งจำนวนจุด → นัดสำรวจระยะสาย → ส่งใบเสนอราคา → ติดตั้งและสอนใช้งาน',
    items: [
      ['กล้อง 4 จุด', 'ชุดกล้อง+เครื่องบันทึก 8,900 + ค่าติดตั้ง 3,000', '11,900 บาท', 'มีอุปกรณ์อยู่แล้ว หรืออยากได้ครบชุดครับผม'],
      ['ไม้กั้นรถ', 'ตัวไม้กั้น 19,500 + ค่าติดตั้ง 4,500', '24,000 บาท', 'ทางเข้ากว้างประมาณกี่เมตรครับผม']
    ]
  },
  {
    name: 'เอที ออล โซลูชั่น',
    business: 'ติดตั้งและซ่อมอินเทอร์เน็ต ชุดกระจายไวไฟ เดินสายแลน และจานดาวเทียม',
    next: 'สอบถามอาการ → ตรวจสัญญาณ → เสนอราคา → ทดสอบก่อนส่งมอบ',
    items: [
      ['Wi-Fi บ้านสองชั้น', 'ชุดกระจายสัญญาณไวไฟ 2,690 + ติดตั้ง 1,200', '3,890 บาท', 'ตอนนี้สัญญาณอ่อนที่ห้องไหนครับผม'],
      ['เดินสาย LAN', 'สาย+หัว 350 + ค่าแรง 550 (ไม่เกิน 15 เมตร)', '900 บาท/จุด', 'ต้องการเดินประมาณกี่จุดครับผม']
    ]
  },
  {
    name: 'จีรัง พร็อพเพอร์ตี้',
    business: 'โครงการบ้านจัดสรร ซื้อ-ขายบ้านเดี่ยว ทาวน์โฮม และคอนโดในชลบุรี',
    next: 'แจ้งงบและทำเล → เช็กยูนิตว่าง → นัดเข้าชมโครงการ → ยื่นสินเชื่อและทำสัญญา',
    items: [
      ['บ้านเดี่ยว 2 ชั้น', '3 ห้องนอน 2 ห้องน้ำ จอดรถ 2 คัน โซนอมตะ-ชลบุรี', 'เริ่ม 3.29 ล้านบาท', 'มองหาบ้านโซนไหน และตั้งงบประมาณไว้เท่าไหร่ครับผม'],
      ['ทาวน์โฮม / คอนโด', 'ทาวน์โฮม 2 ชั้น หรือคอนโดพร้อมอยู่ ใกล้นิคมอมตะซิตี้', 'เริ่ม 1.89 ล้านบาท', 'สนใจทาวน์โฮมหรือคอนโด และสะดวกชมโครงการวันไหนครับผม']
    ]
  }
];

export function officeTelUri() {
  return process.env.OFFICE_PHONE_URI || 'tel:0934322111';
}

export function clip(s, max) {
  const chars = [...String(s || '').trim()];
  return chars.length <= max ? chars.join('') : chars.slice(0, max - 1).join('') + '…';
}

function qr(label, text = label) {
  return { type: 'action', action: { type: 'message', label: clip(label, 18), text: clip(text, 300) } };
}

function quickReply(mode = 'default') {
  const sets = {
    default: [
      qr('📋 เมนู 3 ธุรกิจ', 'เมนู'),
      qr('📹 กล้อง 4 จุด', 'กล้อง 4 จุด'),
      qr('📶 ไวไฟสองชั้น', 'Wi-Fi บ้านสองชั้น'),
      qr('🏡 บ้านเดี่ยว', 'บ้านเดี่ยว 2 ชั้น'),
      qr('📞 คุยเจ้าหน้าที่', 'ติดต่อเจ้าหน้าที่')
    ],
    booking: [
      qr('🌅 พรุ่งนี้เช้า', 'สะดวกนัดช่วงพรุ่งนี้เช้าครับ'),
      qr('☀️ พรุ่งนี้บ่าย', 'สะดวกนัดช่วงพรุ่งนี้บ่ายครับ'),
      qr('📆 เสาร์-อาทิตย์', 'สะดวกนัดวันเสาร์-อาทิตย์ครับ'),
      qr('📞 ฝากเบอร์โทร', 'ฝากเบอร์ให้ทีมขายโทรกลับ'),
      qr('📋 เมนู 3 ธุรกิจ', 'เมนู')
    ],
    handover: [
      qr('🤖 เปิดบอตช่วยต่อ', 'เปิดบอต'),
      qr('📋 เมนู 3 ธุรกิจ', 'เมนู')
    ]
  };
  return { items: sets[mode] || sets.default };
}

function makeBubble(v, i) {
  return {
    type: 'bubble',
    size: 'kilo',
    header: {
      type: 'box',
      layout: 'vertical',
      backgroundColor: '#103F36',
      paddingAll: '14px',
      contents: [
        { type: 'text', text: `ธุรกิจที่ ${i + 1} • ราคาสมมติ`, size: 'xs', color: '#D5FFA0', weight: 'bold' },
        { type: 'text', text: v.name, size: 'lg', color: '#FFFFFF', weight: 'bold', margin: 'xs', wrap: true }
      ]
    },
    body: {
      type: 'box',
      layout: 'vertical',
      paddingAll: '14px',
      spacing: 'sm',
      contents: [
        { type: 'text', text: v.business, size: 'xs', color: '#456058', wrap: true },
        ...v.items.map(([title, desc, price]) => ({
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#EFF8EF',
          cornerRadius: '10px',
          paddingAll: '10px',
          contents: [
            {
              type: 'box',
              layout: 'horizontal',
              contents: [
                { type: 'text', text: title, weight: 'bold', size: 'sm', color: '#103F36', flex: 3, wrap: true },
                { type: 'text', text: price, weight: 'bold', size: 'sm', color: '#116653', align: 'end', flex: 2, wrap: true }
              ]
            },
            { type: 'text', text: desc, size: 'xs', color: '#456058', wrap: true, margin: 'xs' }
          ]
        }))
      ]
    },
    footer: {
      type: 'box',
      layout: 'vertical',
      spacing: 'xs',
      paddingAll: '12px',
      contents: [
        { type: 'button', style: 'primary', color: '#116653', height: 'sm', action: { type: 'message', label: clip('ดู ' + v.items[0][0], 18), text: v.items[0][0] } },
        { type: 'button', style: 'secondary', color: '#EFF8EF', height: 'sm', action: { type: 'message', label: clip('ดู ' + v.items[1][0], 18), text: v.items[1][0] } },
        { type: 'button', style: 'link', color: '#103F36', height: 'sm', action: { type: 'uri', label: '📞 โทรหาเจ้าหน้าที่', uri: officeTelUri() } }
      ]
    }
  };
}

function makeItemCard(idx) {
  const v = CATALOG[Math.floor(idx / 2)];
  const [title, desc, price, q] = v.items[idx % 2];
  return {
    type: 'flex',
    altText: `${v.name} • ${title} ${price} (ราคาสมมติ)`,
    contents: {
      type: 'bubble',
      size: 'kilo',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#103F36',
        paddingAll: '15px',
        contents: [
          { type: 'text', text: v.name, size: 'xs', color: '#D5FFA0', weight: 'bold' },
          { type: 'text', text: title, size: 'xl', color: '#FFFFFF', weight: 'bold', margin: 'xs', wrap: true }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '15px',
        spacing: 'sm',
        contents: [
          {
            type: 'box',
            layout: 'vertical',
            backgroundColor: '#EFF8EF',
            cornerRadius: '10px',
            paddingAll: '12px',
            contents: [
              { type: 'text', text: 'ราคาเริ่มต้น (ราคาสมมติ)', size: 'xs', color: '#456058' },
              { type: 'text', text: price, size: 'xxl', weight: 'bold', color: '#116653', margin: 'xs' },
              { type: 'text', text: desc, size: 'xs', color: '#103F36', wrap: true, margin: 'xs' }
            ]
          },
          { type: 'text', text: 'ขั้นตอน: ' + v.next, size: 'xs', color: '#456058', wrap: true },
          { type: 'text', text: '💬 ' + q, size: 'sm', weight: 'bold', color: '#103F36', wrap: true }
        ]
      },
      footer: {
        type: 'box',
        layout: 'vertical',
        spacing: 'xs',
        paddingAll: '12px',
        contents: [
          {
            type: 'button',
            style: 'primary',
            color: '#116653',
            height: 'sm',
            action: {
              type: 'message',
              label: idx < 4 ? 'ขอประเมินราคา' : 'นัดชม / ฝากเบอร์',
              text: idx < 4 ? `ขอประเมินราคา ${title}` : `ขอนัดเข้าชมโครงการ ${title}`
            }
          },
          { type: 'button', style: 'secondary', color: '#EFF8EF', height: 'sm', action: { type: 'uri', label: '📞 โทรหาเจ้าหน้าที่', uri: officeTelUri() } }
        ]
      }
    }
  };
}

export function ocrCard({ record, count, sumTotal, downloadUrl }) {
  const fmt = n => Number(n || 0).toLocaleString('th-TH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const rows = [
    ['ประเภทเอกสาร', record.doc_type],
    ['ร้านค้า / บริษัท', record.vendor],
    ['วันที่เอกสาร', record.doc_date],
    ['เลขที่เอกสาร', record.doc_no],
    ['รายการสรุป', clip(record.summary, 90)]
  ];
  if (record.tax_id && record.tax_id !== '-') rows.push(['เลขผู้เสียภาษี', record.tax_id]);
  if (record.phone && record.phone !== '-') rows.push(['เบอร์ติดต่อ', record.phone]);
  const footer = [];
  if (downloadUrl && downloadUrl.startsWith('https://')) {
    footer.push({ type: 'button', style: 'primary', color: '#116653', height: 'sm', action: { type: 'uri', label: '📥 โหลดไฟล์ Excel', uri: downloadUrl } });
  }
  footer.push({ type: 'button', style: 'secondary', color: '#EFF8EF', height: 'sm', action: { type: 'message', label: '📋 เมนู 3 ธุรกิจ', text: 'เมนู' } });

  return {
    type: 'flex',
    altText: `อ่านเอกสารลง Excel แล้ว (${record.doc_type} • ${fmt(record.total)} บาท)`,
    contents: {
      type: 'bubble',
      size: 'kilo',
      header: {
        type: 'box',
        layout: 'vertical',
        backgroundColor: '#103F36',
        paddingAll: '14px',
        contents: [
          { type: 'text', text: `อ่านเอกสารลง Excel แล้ว • ${record.id}`, size: 'xs', color: '#D5FFA0', weight: 'bold' },
          { type: 'text', text: record.doc_type, size: 'lg', color: '#FFFFFF', weight: 'bold', margin: 'xs', wrap: true }
        ]
      },
      body: {
        type: 'box',
        layout: 'vertical',
        paddingAll: '14px',
        spacing: 'xs',
        contents: [
          {
            type: 'box',
            layout: 'vertical',
            backgroundColor: '#EFF8EF',
            cornerRadius: '10px',
            paddingAll: '10px',
            contents: [
              { type: 'text', text: 'ยอดสุทธิที่อ่านได้', size: 'xs', color: '#456058' },
              { type: 'text', text: `${fmt(record.total)} บาท`, size: 'xxl', weight: 'bold', color: '#116653' },
              ...(Number(record.vat) > 0 ? [{ type: 'text', text: `ก่อน VAT ${fmt(record.subtotal)} + VAT ${fmt(record.vat)} บาท`, size: 'xxs', color: '#456058' }] : [])
            ]
          },
          ...rows.map(([k, v]) => ({
            type: 'box',
            layout: 'horizontal',
            spacing: 'sm',
            margin: 'xs',
            contents: [
              { type: 'text', text: k, size: 'xs', color: '#567068', flex: 2 },
              { type: 'text', text: String(v || '-'), size: 'xs', color: '#103F36', weight: 'bold', flex: 3, wrap: true }
            ]
          })),
          { type: 'separator', color: '#E1EBE6', margin: 'sm' },
          { type: 'text', text: `📊 สะสมใน Excel แล้วทั้งหมด ${count} รายการ (รวม ${fmt(sumTotal)} บาท)`, size: 'xs', color: '#116653', weight: 'bold', wrap: true, margin: 'xs' }
        ]
      },
      footer: { type: 'box', layout: 'vertical', spacing: 'xs', paddingAll: '12px', contents: footer }
    }
  };
}

export function buildLineMessages({ mode = 'chat', text = '', inputText = '', meta = {} }) {
  const t = String(inputText || '').trim().toLowerCase();
  const messages = [];
  let qrMode = 'default';

  if (mode === 'follow') {
    messages.push({
      type: 'text',
      text: 'สวัสดีครับผม ยินดีต้อนรับสู่กลุ่มอมตะ ทีม 👋\n\nกดเลือกดูบริการจากการ์ดด้านล่าง หรือกดไมค์ส่งข้อความเสียงสอบถามได้เลยครับ:\n• อมตะ ทีม — กล้องวงจรปิด / ไม้กั้นรถ\n• เอที ออล โซลูชั่น — ไวไฟ / สายแลน\n• จีรัง พร็อพเพอร์ตี้ — บ้านเดี่ยว / ทาวน์โฮม / คอนโด'
    });
    messages.push({ type: 'flex', altText: 'เมนูบริการ 3 ธุรกิจ • กลุ่มอมตะ ทีม (ราคาสมมติ)', contents: { type: 'carousel', contents: CATALOG.map(makeBubble) } });
  } else if (mode === 'ocr_saved' && meta.ocr) {
    messages.push(ocrCard(meta.ocr));
  } else if (mode === 'handover') {
    qrMode = 'handover';
    messages.push({
      type: 'flex',
      altText: 'แจ้งเจ้าหน้าที่ให้แล้วครับผม สามารถกดโทรออกได้ทันที',
      contents: {
        type: 'bubble',
        size: 'kilo',
        header: {
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#103F36',
          paddingAll: '14px',
          contents: [
            { type: 'text', text: 'ส่งต่อเจ้าหน้าที่เรียบร้อย', size: 'xs', color: '#D5FFA0', weight: 'bold' },
            { type: 'text', text: 'แจ้งทีมงานให้แล้วครับผม', size: 'lg', color: '#FFFFFF', weight: 'bold', margin: 'xs' }
          ]
        },
        body: {
          type: 'box',
          layout: 'vertical',
          paddingAll: '14px',
          contents: [{ type: 'text', text: 'คุณลูกค้าสามารถกดปุ่มโทรหาเจ้าหน้าที่ด้านล่าง หรือส่งข้อความเสียง / ฝากเบอร์ทิ้งไว้ได้เลยครับ', size: 'sm', color: '#103F36', wrap: true }]
        },
        footer: {
          type: 'box',
          layout: 'vertical',
          spacing: 'xs',
          paddingAll: '12px',
          contents: [
            { type: 'button', style: 'primary', color: '#116653', height: 'sm', action: { type: 'uri', label: '📞 โทรหาเจ้าหน้าที่', uri: officeTelUri() } },
            { type: 'button', style: 'secondary', color: '#EFF8EF', height: 'sm', action: { type: 'message', label: 'เปิดบอตช่วยต่อ', text: 'เปิดบอต' } }
          ]
        }
      }
    });
  } else if (mode === 'lead_saved' && meta.lead) {
    qrMode = 'booking';
    const l = meta.lead;
    messages.push({
      type: 'flex',
      altText: `บันทึกข้อมูลเรียบร้อย (${l.id}) ทีมงานจะรีบติดต่อกลับครับผม`,
      contents: {
        type: 'bubble',
        size: 'kilo',
        header: {
          type: 'box',
          layout: 'vertical',
          backgroundColor: '#116653',
          paddingAll: '14px',
          contents: [
            { type: 'text', text: 'สรุปข้อมูล • บันทึกเรื่องแล้ว', size: 'xs', color: '#D5FFA0', weight: 'bold' },
            { type: 'text', text: `รับเรื่องเรียบร้อย (${l.id})`, size: 'md', color: '#FFFFFF', weight: 'bold', margin: 'xs' }
          ]
        },
        body: {
          type: 'box',
          layout: 'vertical',
          paddingAll: '14px',
          spacing: 'xs',
          contents: [
            { type: 'text', text: `บริการ: ${l.service}`, size: 'sm', color: '#103F36', weight: 'bold', wrap: true },
            { type: 'text', text: `เบอร์ติดต่อ: ${l.phone_masked || '-'}`, size: 'sm', weight: 'bold', color: '#116653' },
            { type: 'text', text: `รายละเอียด: ${clip(l.summary, 110)}`, size: 'xs', color: '#456058', wrap: true },
            { type: 'separator', color: '#E1EBE6', margin: 'sm' },
            { type: 'text', text: 'ทีมขายได้รับเรื่องแล้วครับผม กดเลือกช่วงเวลาให้ติดต่อกลับด้านล่างได้เลยครับ', size: 'xs', color: '#456058', wrap: true, margin: 'xs' }
          ]
        },
        footer: {
          type: 'box',
          layout: 'vertical',
          paddingAll: '12px',
          contents: [{ type: 'button', style: 'link', color: '#103F36', height: 'sm', action: { type: 'uri', label: '📞 โทรหาเจ้าหน้าที่', uri: officeTelUri() } }]
        }
      }
    });
  } else if (/^(เมนู|บริการ|ราคา|ขอราคา|ค่าติดตั้ง|\/start|menu)$/.test(t)) {
    messages.push({ type: 'flex', altText: 'เมนูบริการ 3 ธุรกิจ • กลุ่มอมตะ ทีม (ราคาสมมติ)', contents: { type: 'carousel', contents: CATALOG.map(makeBubble) } });
  } else if (/^(1|อมตะ|อมตะ ทีม|amata)$/.test(t)) {
    qrMode = 'booking';
    messages.push({ type: 'flex', altText: 'อมตะ ทีม (ราคาสมมติ)', contents: makeBubble(CATALOG[0], 0) });
  } else if (/^(2|เอที|เอที ออล โซลูชั่น|at all)$/.test(t)) {
    qrMode = 'booking';
    messages.push({ type: 'flex', altText: 'เอที ออล โซลูชั่น (ราคาสมมติ)', contents: makeBubble(CATALOG[1], 1) });
  } else if (/^(3|จีรัง|จีรัง.*พร็อพเพอร์ตี้|จีรัง.*พร๊อพเพอร์ตี้|อสังหา)$/.test(t)) {
    qrMode = 'booking';
    messages.push({ type: 'flex', altText: 'จีรัง พร็อพเพอร์ตี้ (ราคาสมมติ)', contents: makeBubble(CATALOG[2], 2) });
  } else if (/^กล้อง 4 จุด$/.test(t)) {
    qrMode = 'booking';
    messages.push(makeItemCard(0));
  } else if (/^ไม้กั้นรถ$/.test(t)) {
    qrMode = 'booking';
    messages.push(makeItemCard(1));
  } else if (/^(wi-?fi|wi-?fi บ้านสองชั้น|ไวไฟ)$/.test(t)) {
    qrMode = 'booking';
    messages.push(makeItemCard(2));
  } else if (/^เดินสาย lan$/.test(t)) {
    qrMode = 'booking';
    messages.push(makeItemCard(3));
  } else if (/^(บ้านเดี่ยว|บ้านเดี่ยว 2 ชั้น|บ้านจัดสรร)$/.test(t)) {
    qrMode = 'booking';
    messages.push(makeItemCard(4));
  } else if (/^(ทาวน์โฮม|ทาวน์โฮม\s*\/\s*คอนโด|คอนโด)$/.test(t)) {
    qrMode = 'booking';
    messages.push(makeItemCard(5));
  } else {
    messages.push({ type: 'text', text: clip(text || 'ยินดีดูแลครับผม พิมพ์ "เมนู" เพื่อดูบริการทั้ง 3 บริษัทได้เลยครับ', 4900) });
    if (/นัด|ชมโครงการ|สำรวจ|ประเมิน|ใบเสนอ|สะดวก|เวลา|พรุ่งนี้/.test(inputText + ' ' + text)) qrMode = 'booking';
  }

  messages[messages.length - 1].quickReply = quickReply(qrMode);
  return messages.slice(0, 5);
}
