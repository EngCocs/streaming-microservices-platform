import PDFDocument from 'pdfkit';
import type { Response } from 'express';
import type { AuditRow } from './audit.service';

export function generateAuditPdf(res: Response, rows: AuditRow[]): void {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margins: { top: 40, bottom: 40, left: 40, right: 40 },
  });

  doc.pipe(res);

  let pageNum = 1;

  const drawHeader = () => {
    doc.rect(40, 20, 761.89, 45).fill('#1e293b');

    doc.fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(14)
      .text('Quetxal TV - Reporte de Auditoria Transaccional', 55, 27);

    const nowStr = new Date().toLocaleString('es-GT', { timeZone: 'America/Guatemala' });
    doc.font('Helvetica')
      .fontSize(8)
      .fillColor('#94a3b8')
      .text(`Generado el: ${nowStr} (Hora local GT) | Total de registros: ${rows.length}`, 55, 45);

    const headerY = 75;
    doc.rect(40, headerY, 761.89, 20).fill('#334155');

    doc.fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(9);

    doc.text('Fecha (GT)', 50, headerY + 6, { width: 110 });
    doc.text('Usuario', 165, headerY + 6, { width: 110 });
    doc.text('Accion', 280, headerY + 6, { width: 60 });
    doc.text('Tabla', 345, headerY + 6, { width: 85 });
    doc.text('ID Registro', 435, headerY + 6, { width: 155 });
    doc.text('Campos Cambiados', 595, headerY + 6, { width: 200 });
  };

  const drawFooter = () => {
    const footerY = 560;
    doc.lineCap('butt')
      .moveTo(40, footerY)
      .lineTo(801.89, footerY)
      .strokeColor('#e2e8f0')
      .lineWidth(0.5)
      .stroke();

    doc.fillColor('#64748b')
      .font('Helvetica')
      .fontSize(8);

    doc.text('Confidencial - Reporte de Auditoria de Sistemas', 40, footerY + 8);
    doc.text(`Pagina ${pageNum}`, 750, footerY + 8, { align: 'right', width: 50 });
  };

  drawHeader();
  drawFooter();

  let currentY = 100;

  rows.forEach((row, index) => {
    const recordIdText = row.record_id || '-';
    const changedFieldsText = row.changed_fields || '-';

    const textHeightOpts = { fontSize: 8, font: 'Helvetica' };
    const dateHeight = doc.heightOfString(row.occurred_at, { width: 110, ...textHeightOpts });
    const userHeight = doc.heightOfString(row.user_id || 'system', { width: 110, ...textHeightOpts });
    const actionHeight = doc.heightOfString(row.action || '', { width: 60, ...textHeightOpts });
    const tableHeight = doc.heightOfString(row.table_name || '', { width: 85, ...textHeightOpts });
    const recordHeight = doc.heightOfString(recordIdText, { width: 155, ...textHeightOpts });
    const changesHeight = doc.heightOfString(changedFieldsText, { width: 200, ...textHeightOpts });

    const rowHeight = Math.max(dateHeight, userHeight, actionHeight, tableHeight, recordHeight, changesHeight) + 8;

    if (currentY + rowHeight > 540) {
      doc.addPage();
      pageNum++;
      drawHeader();
      drawFooter();
      currentY = 100;
    }

    if (index % 2 === 0) {
      doc.rect(40, currentY, 761.89, rowHeight).fill('#f8fafc');
    } else {
      doc.rect(40, currentY, 761.89, rowHeight).fill('#ffffff');
    }

    doc.fillColor('#334155').font('Helvetica').fontSize(8);

    doc.text(row.occurred_at, 50, currentY + 4, { width: 110 });
    doc.text(row.user_id || 'system', 165, currentY + 4, { width: 110 });

    let actionColor = '#334155';
    if (row.action === 'INSERT') actionColor = '#16a34a';
    else if (row.action === 'UPDATE') actionColor = '#d97706';
    else if (row.action === 'DELETE') actionColor = '#dc2626';

    doc.fillColor(actionColor).font('Helvetica-Bold');
    doc.text(row.action || '', 280, currentY + 4, { width: 60 });

    doc.fillColor('#334155').font('Helvetica');
    doc.text(row.table_name || '', 345, currentY + 4, { width: 85 });
    doc.text(recordIdText, 435, currentY + 4, { width: 155, lineBreak: true });
    doc.text(changedFieldsText, 595, currentY + 4, { width: 200, lineBreak: true });

    doc.lineCap('butt')
      .moveTo(40, currentY + rowHeight)
      .lineTo(801.89, currentY + rowHeight)
      .strokeColor('#f1f5f9')
      .lineWidth(0.5)
      .stroke();

    currentY += rowHeight;
  });

  doc.end();
}
