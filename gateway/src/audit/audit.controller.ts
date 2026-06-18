import {
  Controller,
  ForbiddenException,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { Parser } from 'json2csv';
import { AdminGuard, JwtAuthGuard } from '../common/auth.guard';
import { AuditService, type AuditRow } from './audit.service';
import { generateAuditPdf } from './audit-pdf.generator';

/** Columnas que se exportan al CSV */
const CSV_FIELDS: Array<{ label: string; value: keyof AuditRow }> = [
  { label: 'ID', value: 'id' },
  { label: 'Usuario', value: 'user_id' },
  { label: 'Acción', value: 'action' },
  { label: 'Tabla', value: 'table_name' },
  { label: 'Fecha (GT)', value: 'occurred_at' },
  { label: 'ID Registro', value: 'record_id' },
  { label: 'Campos Cambiados', value: 'changed_fields' },
];

@ApiTags('Admin — Auditoría')
@ApiBearerAuth('bearer')
@Controller()
export class AuditController {
  private readonly logger = new Logger(AuditController.name);

  constructor(private readonly auditService: AuditService) { }

  @Get('admin/reports/audit')
  @UseGuards(JwtAuthGuard, AdminGuard)
  @ApiOperation({
    summary: 'Exportar logs de auditoría',
    description:
      'Devuelve los registros de audit_logs de db_auth y db_catalog. ' +
      'format=csv → descarga .csv | format=pdf → pendiente | format=json (default) → JSON.',
  })
  @ApiQuery({ name: 'format', required: false, enum: ['csv', 'pdf', 'json'], example: 'csv' })
  @ApiQuery({ name: 'table_name', required: false, example: 'accounts' })
  @ApiQuery({ name: 'action', required: false, enum: ['INSERT', 'UPDATE', 'DELETE'] })
  @ApiQuery({ name: 'user_id', required: false })
  @ApiQuery({ name: 'from', required: false, description: 'ISO 8601 — fecha inicio', example: '2024-01-01' })
  @ApiQuery({ name: 'to', required: false, description: 'ISO 8601 — fecha fin', example: '2024-12-31' })
  @ApiQuery({ name: 'limit', required: false, example: 500 })
  @ApiQuery({ name: 'offset', required: false, example: 0 })
  async exportAudit(
    @Req() req: Request,
    @Res() res: Response,
    @Query('format') format = 'json',
    @Query('table_name') tableName?: string,
    @Query('action') action?: string,
    @Query('user_id') userId?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('limit') limit = '500',
    @Query('offset') offset = '0',
  ) {
    const user = (req as any).user;
    if (!user || user.role !== 'admin') {
      throw new ForbiddenException('Se requiere rol de administrador');
    }

    const rows = await this.auditService.findAll({
      table_name: tableName,
      action: action?.toUpperCase(),
      user_id: userId,
      from,
      to,
      limit: Math.min(Number(limit) || 500, 10_000),
      offset: Math.max(Number(offset) || 0, 0),
    });

    // ── JSON ──────────────────────────────────────────────────────────
    if (!format || format === 'json') {
      return res.status(HttpStatus.OK).json({
        total: rows.length,
        data: rows,
      });
    }

    // ── PDF ───────────────────────────────────────────────────────────
    if (format === 'pdf') {
      try {
        const filename = `auditoria_${new Date().toISOString().slice(0, 10)}.pdf`;
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('X-Total-Records', rows.length.toString());
        generateAuditPdf(res, rows);
        return;
      } catch (err) {
        this.logger.error('Error generating PDF', err);
        throw new HttpException(
          'Error generando el archivo PDF',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
    }

    // ── CSV ───────────────────────────────────────────────────────────
    if (format === 'csv') {
      try {
        const parser = new Parser<AuditRow>({
          fields: CSV_FIELDS as any,
          delimiter: ',',
          withBOM: true,   // BOM para que Excel abra UTF-8 correctamente
          defaultValue: '',
        });

        const csv = parser.parse(rows);
        const filename = `auditoria_${new Date().toISOString().slice(0, 10)}.csv`;

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('X-Total-Records', rows.length.toString());
        return res.status(HttpStatus.OK).end(csv);
      } catch (err) {
        this.logger.error('Error generating CSV', err);
        throw new HttpException(
          'Error generando el archivo CSV',
          HttpStatus.INTERNAL_SERVER_ERROR,
        );
      }
    }

    throw new HttpException(
      `Formato no soportado: "${format}". Use csv | pdf | json`,
      HttpStatus.BAD_REQUEST,
    );
  }
}
