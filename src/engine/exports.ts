import { serializeCSV } from './csv';
import { generateAuditReport } from './piiEngine';
import { AuditReport, EngineSettings, SanitizationResult } from './types';

export interface ExportArtifact {
  fileName: string;
  content: string;
  mimeType: string;
}

export interface AuditJsonExportArtifact extends ExportArtifact {
  report: AuditReport;
}

function sanitizeBaseFileName(originalName: string): string {
  const withoutExt = (originalName || 'document').trim().replace(/\.(txt|csv|json)$/i, '');
  const cleaned = withoutExt
    .replace(/[^a-zA-Z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'document';
}

export function buildExportFileName(
  originalName: string,
  kind: 'txt' | 'csv' | 'audit'
): string {
  const base = sanitizeBaseFileName(originalName);
  if (kind === 'audit') {
    return `scrubdoc-audit-${base}.json`;
  }
  return `scrubdoc-sanitized-${base}.${kind}`;
}

export function buildTxtExport(
  result: SanitizationResult,
  originalFileName: string
): ExportArtifact {
  return {
    fileName: buildExportFileName(originalFileName, 'txt'),
    content: result.sanitizedText,
    mimeType: 'text/plain;charset=utf-8',
  };
}

export function buildCsvExport(
  result: SanitizationResult,
  originalFileName: string
): ExportArtifact {
  const lineEnding: '\r\n' | '\n' = result.originalText.includes('\r\n') ? '\r\n' : '\n';
  const content = result.isCsv
    ? result.sanitizedText
    : serializeCSV(
        [
          ['line_number', 'sanitized_content'],
          ...result.sanitizedText
            .split(/\r?\n/)
            .map((line, idx) => [String(idx + 1), line]),
        ],
        lineEnding
      );

  return {
    fileName: buildExportFileName(originalFileName, 'csv'),
    content,
    mimeType: 'text/csv;charset=utf-8',
  };
}

export function buildAuditJsonExport(
  result: SanitizationResult,
  originalFileName: string,
  settings: EngineSettings
): AuditJsonExportArtifact {
  const report = generateAuditReport(result, originalFileName, settings);
  return {
    fileName: buildExportFileName(originalFileName, 'audit'),
    content: JSON.stringify(report, null, 2),
    mimeType: 'application/json;charset=utf-8',
    report,
  };
}
