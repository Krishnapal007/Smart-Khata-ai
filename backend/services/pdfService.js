import PDFDocument from 'pdfkit';
import { formatINRPlain } from '../utils/money.js';
import { formatDateIN } from '../utils/dates.js';

const COLORS = { primary: '#3730A3', text: '#1F2937', muted: '#6B7280', line: '#E5E7EB', danger: '#B91C1C' };

/** Renders the customer statement as a PDF stream (returns a Buffer). */
export function renderStatementPDF({ shop, customer, summary, entries }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fillColor(COLORS.primary).fontSize(20).font('Helvetica-Bold').text('Smart Khata AI', { continued: false });
    doc.fillColor(COLORS.muted).fontSize(9).font('Helvetica').text('AI-Powered Udhaar & Customer Credit Management');
    doc.moveDown(0.6);
    doc.fillColor(COLORS.text).fontSize(14).font('Helvetica-Bold').text(shop.name || 'Shop');
    doc.fontSize(9).font('Helvetica').fillColor(COLORS.muted);
    if (shop.address) doc.text(shop.address);
    if (shop.phone || shop.email) doc.text([shop.phone, shop.email].filter(Boolean).join('  |  '));

    doc.moveDown(0.8);
    doc.strokeColor(COLORS.line).moveTo(48, doc.y).lineTo(547, doc.y).stroke();
    doc.moveDown(0.8);

    doc.fillColor(COLORS.text).fontSize(12).font('Helvetica-Bold').text('Statement of Account');
    doc.fontSize(9).font('Helvetica').fillColor(COLORS.muted).text(`Generated on ${formatDateIN(new Date())}`);
    doc.moveDown(0.5);

    doc.fillColor(COLORS.text).fontSize(10).font('Helvetica-Bold').text(customer.name);
    doc.font('Helvetica').fillColor(COLORS.muted).fontSize(9);
    if (customer.phone) doc.text(`Mobile: ${customer.phone}`);
    if (customer.address) doc.text(customer.address);

    doc.moveDown(0.8);
    const boxTop = doc.y;
    const boxW = (547 - 48) / 3;
    const cards = [
      ['Total Udhaar', formatINRPlain(summary.totalUdhaar)],
      ['Total Paid', formatINRPlain(summary.totalPaid)],
      ['Current Balance', formatINRPlain(summary.balance)],
    ];
    cards.forEach(([label, val], i) => {
      const x = 48 + i * boxW;
      doc.roundedRect(x, boxTop, boxW - 10, 46, 6).fillAndStroke('#F3F4F6', COLORS.line);
      doc.fillColor(COLORS.muted).fontSize(8).font('Helvetica').text(label, x + 10, boxTop + 8);
      doc.fillColor(i === 2 ? (summary.balance > 0 ? COLORS.danger : '#065F46') : COLORS.text).fontSize(13).font('Helvetica-Bold').text(val, x + 10, boxTop + 20);
    });
    doc.y = boxTop + 60;
    doc.moveDown(0.6);

    doc.fillColor(COLORS.text).fontSize(9).font('Helvetica-Bold').text(`Opening balance: ${formatINRPlain(summary.openingBalance)}`);
    doc.moveDown(0.6);

    const cols = [
      { label: 'Date', w: 70 },
      { label: 'Type', w: 65 },
      { label: 'Description', w: 210 },
      { label: 'Amount', w: 90 },
      { label: 'Balance', w: 90 },
    ];
    const startX = 48;
    let y = doc.y;
    const drawHeader = () => {
      doc.rect(startX, y, 499, 20).fill('#EEF2FF');
      let x = startX;
      doc.fillColor(COLORS.primary).fontSize(8.5).font('Helvetica-Bold');
      cols.forEach((c) => { doc.text(c.label, x + 6, y + 6, { width: c.w - 8 }); x += c.w; });
      y += 22;
    };
    drawHeader();

    let running = summary.openingBalance;
    doc.font('Helvetica').fontSize(8.5);
    for (const e of entries) {
      if (y > 760) { doc.addPage(); y = 48; drawHeader(); }
      running = e.type === 'UDHAAR' ? running + e.amount : running - e.amount;
      let x = startX;
      const row = [
        formatDateIN(e.date),
        e.type === 'UDHAAR' ? 'Udhaar' : 'Payment',
        e.description || (e.type === 'PAYMENT' ? `Payment (${e.paymentMethod || ''})` : '-'),
        (e.type === 'UDHAAR' ? '+' : '-') + formatINRPlain(e.amount),
        formatINRPlain(running),
      ];
      doc.fillColor(COLORS.text);
      row.forEach((v, i) => { doc.text(String(v), x + 6, y + 4, { width: cols[i].w - 8 }); x += cols[i].w; });
      doc.strokeColor(COLORS.line).moveTo(startX, y + 20).lineTo(startX + 499, y + 20).stroke();
      y += 22;
    }
    if (!entries.length) {
      doc.fillColor(COLORS.muted).text('No transactions recorded yet.', startX + 6, y + 6);
      y += 24;
    }

    doc.y = y + 16;
    doc.fontSize(8).fillColor(COLORS.muted).text('This is a system-generated statement from Smart Khata AI.', 48, doc.y, { align: 'center', width: 499 });

    doc.end();
  });
}
