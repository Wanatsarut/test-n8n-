import { buildDailySummaryText } from '../lib/storage.js';

export default async function handler(req, res) {
  if (process.env.CRON_SECRET && req.headers.authorization !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const report = await buildDailySummaryText();
  const sent = [];

  if (process.env.OWNER_TELEGRAM_BOT_TOKEN && process.env.OWNER_TELEGRAM_CHAT_ID) {
    const r = await fetch(`https://api.telegram.org/bot${process.env.OWNER_TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: process.env.OWNER_TELEGRAM_CHAT_ID, text: report }),
      signal: AbortSignal.timeout(5000)
    }).catch(() => null);
    if (r?.ok) sent.push('telegram');
  }

  if (process.env.LINE_CHANNEL_ACCESS_TOKEN && process.env.OWNER_LINE_USER_ID) {
    const r = await fetch('https://api.line.me/v2/bot/message/push', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.LINE_CHANNEL_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        to: process.env.OWNER_LINE_USER_ID,
        messages: [{ type: 'text', text: report }]
      }),
      signal: AbortSignal.timeout(5000)
    }).catch(() => null);
    if (r?.ok) sent.push('line');
  }

  return res.status(200).json({ ok: true, sent, report });
}
