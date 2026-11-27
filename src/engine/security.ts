export const MAX_UPLOAD_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_FILE_EXTENSIONS = ['.txt', '.csv'] as const;

export const ALLOWED_MIME_TYPES = new Set<string>([
  '',
  'text/plain',
  'text/csv',
  'application/csv',
  'application/vnd.ms-excel',
  'text/x-csv',
]);

export type FileValidationResult =
  | { ok: true }
  | { ok: false; title: string; message: string };

/**
 * Validates uploaded files against strict extension, MIME type, and 5 MB size limits.
 */
export function validateUploadedFile(file: {
  name: string;
  size: number;
  type?: string;
}): FileValidationResult {
  const lowerName = (file.name || '').trim().toLowerCase();
  const hasAllowedExt = ALLOWED_FILE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!lowerName || !hasAllowedExt) {
    return {
      ok: false,
      title: 'Unsupported file format',
      message: 'Only .txt and .csv files are permitted for local processing.',
    };
  }

  const rawMime = (file.type || '').trim().toLowerCase();
  const baseMime = rawMime.split(';')[0].trim();
  if (baseMime && !ALLOWED_MIME_TYPES.has(baseMime)) {
    return {
      ok: false,
      title: 'Blocked file MIME type',
      message: `MIME type "${baseMime}" is not permitted. Upload a plain text or CSV document.`,
    };
  }

  if (typeof file.size !== 'number' || file.size < 0 || file.size > MAX_UPLOAD_FILE_BYTES) {
    return {
      ok: false,
      title: 'File exceeds 5 MB limit',
      message: 'Please select a .txt or .csv document under 5 MB to keep browser processing fast and safe.',
    };
  }

  return { ok: true };
}

/**
 * Strips NUL (\0) bytes from untrusted input text or file contents.
 */
export function stripNullBytes(text: string): string {
  if (!text || !text.includes('\0')) return text;
  return text.replace(/\0/g, '');
}

/**
 * Validates URLs before navigation/rendering to block javascript:, data:, and vbscript: schemes.
 */
export function isSafeHttpOrRelativeUrl(rawUrl: string): boolean {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('#') || trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
