import { listOcrRecords, verifyExcelQuery } from '../lib/storage.js';
import { generateXlsxBuffer } from '../lib/xlsx.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const { exp, sig } = req.query || {};
  if (!verifyExcelQuery(exp, sig)) {
    return res.status(403).json({ error: 'Invalid or expired download link' });
  }
  const records = await listOcrRecords();
  const buf = await generateXlsxBuffer(records);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="AMATA-OCR-Records.xlsx"');
  res.setHeader('Cache-Control', 'no-store');
  return res.status(200).send(buf);
}
