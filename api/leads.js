import { listLeads, listOcrRecords, buildDailySummaryText, makeExcelDownloadUrl, toNum } from '../lib/storage.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const [leads, ocr, dailyReport] = await Promise.all([
    listLeads(),
    listOcrRecords(),
    buildDailySummaryText()
  ]);
  const host = req.headers['x-forwarded-host'] || req.headers.host || '';
  const baseUrl = host ? `https://${host}` : '';
  const ocrSum = Math.round(ocr.reduce((a, r) => a + toNum(r.total), 0) * 100) / 100;
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).json({
    leads,
    ocrCount: ocr.length,
    ocrSum,
    excelUrl: makeExcelDownloadUrl(baseUrl, 30),
    dailyReport
  });
}
