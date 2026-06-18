import PDFDocument from 'pdfkit';
import type { Response } from 'express';
import type { AuditRow } from './audit.service';

export function generateAuditPdf(res: Response, rows: AuditRow[]): void {
  const doc = new PDFDocument({
    size: 'A4',
    layout: 'landscape',
    margins: { top: 40, bottom: 40, left: 40, right: 40 },
    autoFirstPage: true,
  });

  doc.pipe(res);

  let pageNum = 1;
  const pageWidth = doc.page.width;
  const pageHeight = doc.page.height;
  const left = 40;
  const right = 40;
  const contentWidth = pageWidth - left - right;
  const tableTop = 96;
  const footerY = pageHeight - 36;
  const rowHeight = 34;
  const rowBottomLimit = footerY - 12;

  const columns = [
    { title: 'Fecha (GT)', x: left + 10, width: 105 },
    { title: 'Responsable', x: left + 120, width: 105 },
    { title: 'Evento', x: left + 230, width: 75 },
    { title: 'Modulo', x: left + 310, width: 120 },
    { title: 'Registro', x: left + 435, width: 155 },
    { title: 'Resumen del cambio', x: left + 595, width: contentWidth - 605 },
  ];

  const drawHeader = () => {
    doc.rect(left, 24, contentWidth, 44).fill('#1e293b');

    doc.fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(14)
      .text('Quetxal TV - Reporte de Auditoria Transaccional', left + 16, 31, {
        width: contentWidth - 32,
        lineBreak: false,
      });

    const nowStr = new Date().toLocaleString('es-GT', { timeZone: 'America/Guatemala' });
    doc.font('Helvetica')
      .fontSize(8)
      .fillColor('#94a3b8')
      .text(`Generado el: ${nowStr} (Hora local GT) | Total de registros: ${rows.length}`, left + 16, 50, {
        width: contentWidth - 32,
        lineBreak: false,
      });

    doc.rect(left, 78, contentWidth, 22).fill('#334155');

    doc.fillColor('#ffffff')
      .font('Helvetica-Bold')
      .fontSize(9);

    columns.forEach((column) => {
      doc.text(column.title, column.x, 85, {
        width: column.width,
        height: 10,
        lineBreak: false,
      });
    });
  };

  const drawFooter = () => {
    doc.lineCap('butt')
      .moveTo(left, footerY)
      .lineTo(pageWidth - right, footerY)
      .strokeColor('#e2e8f0')
      .lineWidth(0.5)
      .stroke();

    doc.fillColor('#64748b')
      .font('Helvetica')
      .fontSize(8);

    doc.text('Confidencial - Reporte de Auditoria de Sistemas', left, footerY + 8, {
      width: 320,
      lineBreak: false,
    });
    doc.text(`Pagina ${pageNum}`, pageWidth - right - 80, footerY + 8, {
      align: 'right',
      width: 80,
      lineBreak: false,
    });
  };

  drawHeader();

  let currentY = tableTop;

  rows.forEach((row, index) => {
    if (currentY + rowHeight > rowBottomLimit) {
      drawFooter();
      doc.addPage();
      pageNum++;
      drawHeader();
      currentY = tableTop;
    }

    doc.rect(left, currentY, contentWidth, rowHeight).fill(index % 2 === 0 ? '#f8fafc' : '#ffffff');

    doc.fillColor('#334155').font('Helvetica').fontSize(8);

    drawCell(row.occurred_at || '-', columns[0].x, currentY, columns[0].width);
    drawCell(row.user_id && row.user_id !== 'system' ? row.user_id : 'Sistema', columns[1].x, currentY, columns[1].width);

    let actionColor = '#334155';
    if (row.action === 'INSERT') actionColor = '#16a34a';
    else if (row.action === 'UPDATE') actionColor = '#d97706';
    else if (row.action === 'DELETE') actionColor = '#dc2626';

    doc.fillColor(actionColor).font('Helvetica-Bold');
    drawCell(actionLabel(row.action), columns[2].x, currentY, columns[2].width);

    doc.fillColor('#334155').font('Helvetica');
    drawCell(moduleLabel(row.table_name), columns[3].x, currentY, columns[3].width);
    drawCell(row.record_id || '-', columns[4].x, currentY, columns[4].width);
    drawCell(changeSummary(row), columns[5].x, currentY, columns[5].width);

    doc.lineCap('butt')
      .moveTo(left, currentY + rowHeight)
      .lineTo(pageWidth - right, currentY + rowHeight)
      .strokeColor('#f1f5f9')
      .lineWidth(0.5)
      .stroke();

    currentY += rowHeight;
  });

  drawFooter();
  doc.end();

  function drawCell(text: string, x: number, y: number, width: number): void {
    doc.text(text, x, y + 7, {
      width,
      height: rowHeight - 12,
      ellipsis: true,
      lineBreak: false,
    });
  }
}

function actionLabel(action: string): string {
  if (action === 'INSERT') return 'Creacion';
  if (action === 'UPDATE') return 'Actualizacion';
  if (action === 'DELETE') return 'Eliminacion';
  return action || '-';
}

function moduleLabel(tableName: string): string {
  const labels: Record<string, string> = {
    accounts: 'Cuentas',
    profiles: 'Perfiles',
    sessions: 'Sesiones',
    contents: 'Catalogo',
    ratings: 'Calificaciones',
  };
  return labels[tableName] ?? tableName ?? '-';
}

function changeSummary(row: AuditRow): string {
  if (row.action === 'INSERT') return 'Registro creado';
  if (row.action === 'DELETE') return 'Registro eliminado';
  return row.changed_fields || 'Registro actualizado';
}
