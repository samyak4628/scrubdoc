import { parseCSV, serializeCSV } from './csv';
import {
  ALL_CATEGORY_IDS,
  AuditReport,
  EngineSettings,
  PII_CATEGORIES,
  PIICategory,
  PIIMatch,
  RedactionMode,
  SanitizationResult,
  TextSegment,
} from './types';
import { stripNullBytes } from './security';
import {
  normalizeIndianPhone,
  validateIndianPhone,
  validateIPv4,
  validateIPv6,
  validateLuhn,
  validatePAN,
  validateVerhoeff,
} from './validators';

export const DEFAULT_ENGINE_SETTINGS: EngineSettings = {
  defaultMode: 'PSEUDONYMIZATION',
  enabledCategories: {
    EMAIL: true,
    INDIAN_PHONE: true,
    IP_ADDRESS: true,
    PAN: true,
    AADHAAR: true,
    CREDIT_CARD: true,
  },
  strictLuhn: true,
  strictVerhoeff: true,
  pseudonymPrefixes: {
    EMAIL: 'USER',
    INDIAN_PHONE: 'PHONE',
    IP_ADDRESS: 'IP',
    PAN: 'PAN',
    AADHAAR: 'AADHAAR',
    CREDIT_CARD: 'CARD',
  },
};

interface CandidateMatch {
  category: PIICategory;
  start: number;
  end: number;
  originalValue: string;
  normalizedKey: string;
  validationMethod: string;
  priority: number;
}

/**
 * Returns true if the numeric token sits directly inside a longer digit-hyphen/space sequence
 * (e.g. a 16-digit non-Luhn ID such as 4928-1736-2511-9999 should not yield a 12-digit prefix).
 */
function hasAdjacentNumericGroup(text: string, start: number, end: number): boolean {
  const before2 = start >= 2 ? text.slice(start - 2, start) : '';
  const after2 = end + 2 <= text.length ? text.slice(end, end + 2) : '';
  return /^\d[ -]$/.test(before2) || /^[ -]\d$/.test(after2);
}

/**
 * Detects candidate PII spans across all enabled categories in a plain string.
 */
function findCandidates(
  text: string,
  enabledSet: Set<PIICategory>,
  settings: EngineSettings
): CandidateMatch[] {
  const candidates: CandidateMatch[] = [];

  // 1. EMAIL (bounded local/label quantifiers & negative lookbehind prevent ReDoS backtracking)
  if (enabledSet.has('EMAIL')) {
    const emailRegex =
      /(?<![A-Za-z0-9._%+-])[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9-]{1,63}\.){1,10}[A-Za-z]{2,24}\b/g;
    let m: RegExpExecArray | null;
    while ((m = emailRegex.exec(text)) !== null) {
      candidates.push({
        category: 'EMAIL',
        start: m.index,
        end: m.index + m[0].length,
        originalValue: m[0],
        normalizedKey: m[0].toLowerCase(),
        validationMethod: PII_CATEGORIES.EMAIL.validationMethod,
        priority: 6,
      });
    }
  }

  // 2. CREDIT_CARD (13-19 digits with optional spaces/hyphens)
  if (enabledSet.has('CREDIT_CARD')) {
    const ccRegex = /(?<![A-Za-z0-9])(?:\d[ -]?){12,18}\d(?![A-Za-z0-9])/g;
    let m: RegExpExecArray | null;
    while ((m = ccRegex.exec(text)) !== null) {
      const val = m[0].trim();
      const digitsOnly = val.replace(/\D/g, '');
      if (digitsOnly.length < 13 || digitsOnly.length > 19) continue;

      const startOffset = m.index + m[0].indexOf(val);
      const endOffset = startOffset + val.length;
      if (hasAdjacentNumericGroup(text, startOffset, endOffset)) continue;

      const isValid = settings.strictLuhn ? validateLuhn(digitsOnly) : digitsOnly.length >= 13;
      if (isValid) {
        candidates.push({
          category: 'CREDIT_CARD',
          start: startOffset,
          end: endOffset,
          originalValue: val,
          normalizedKey: digitsOnly,
          validationMethod: settings.strictLuhn ? 'Luhn Mod-10 Checksum' : 'Card Digit Pattern',
          priority: 5,
        });
      }
    }
  }

  // 3. AADHAAR (12 digits starting with 2-9, optional single spaces/hyphens every 4 digits)
  if (enabledSet.has('AADHAAR')) {
    const aadhaarRegex = /(?<![A-Za-z0-9])[2-9]\d{3}[ -]?\d{4}[ -]?\d{4}(?![A-Za-z0-9])/g;
    let m: RegExpExecArray | null;
    while ((m = aadhaarRegex.exec(text)) !== null) {
      const val = m[0];
      const startOffset = m.index;
      const endOffset = m.index + val.length;
      if (hasAdjacentNumericGroup(text, startOffset, endOffset)) continue;

      const digitsOnly = val.replace(/\D/g, '');
      const isValid = settings.strictVerhoeff
        ? validateVerhoeff(digitsOnly)
        : /^[2-9]\d{11}$/.test(digitsOnly);
      if (isValid) {
        candidates.push({
          category: 'AADHAAR',
          start: startOffset,
          end: endOffset,
          originalValue: val,
          normalizedKey: digitsOnly,
          validationMethod: settings.strictVerhoeff ? 'Verhoeff Checksum' : '12-Digit UIDAI Pattern',
          priority: 4,
        });
      }
    }
  }

  // 4. PAN (5 letters + 4 digits + 1 letter, case-insensitive)
  if (enabledSet.has('PAN')) {
    const panRegex = /\b[A-Za-z]{5}[0-9]{4}[A-Za-z]\b/gi;
    let m: RegExpExecArray | null;
    while ((m = panRegex.exec(text)) !== null) {
      const val = m[0];
      if (validatePAN(val)) {
        candidates.push({
          category: 'PAN',
          start: m.index,
          end: m.index + val.length,
          originalValue: val,
          normalizedKey: val.toUpperCase(),
          validationMethod: PII_CATEGORIES.PAN.validationMethod,
          priority: 4,
        });
      }
    }
  }

  // 5. INDIAN_PHONE (+91, 91, 0, or 10 digits starting with 6-9)
  if (enabledSet.has('INDIAN_PHONE')) {
    const phoneRegex = /(?<![A-Za-z0-9.])(?:\+91[\s-]?|91[\s-]?|0)?[6-9]\d{4}[\s-]?\d{5}(?![A-Za-z0-9.])/g;
    let m: RegExpExecArray | null;
    while ((m = phoneRegex.exec(text)) !== null) {
      const val = m[0];
      const startOffset = m.index;
      const endOffset = m.index + val.length;
      const charBefore = startOffset > 0 ? text[startOffset - 1] : '';
      const charAfter = endOffset < text.length ? text[endOffset] : '';

      // Reject alphanumeric-hyphenated order/invoice IDs (e.g. ORD-9876543210 or 9876543210-INV)
      if (charBefore === '-' && /[A-Za-z0-9]/.test(text[startOffset - 2] ?? '')) continue;
      if (charAfter === '-' && /[A-Za-z0-9]/.test(text[endOffset + 1] ?? '')) continue;

      // Reject trailing/leading spaced digit chains (e.g. 4111 98765 43210 or 98765 43210 1234)
      if (hasAdjacentNumericGroup(text, startOffset, endOffset)) continue;

      // Reject non-Indian international prefixes like +44 9876543210 or +9876543210
      if (!val.startsWith('+')) {
        if (charBefore === '+') continue;
        const prefixWindow = text.slice(Math.max(0, startOffset - 6), startOffset);
        if (/\+\d{1,3}[\s-]+$/.test(prefixWindow)) continue;
      }

      if (validateIndianPhone(val)) {
        candidates.push({
          category: 'INDIAN_PHONE',
          start: startOffset,
          end: endOffset,
          originalValue: val,
          normalizedKey: normalizeIndianPhone(val),
          validationMethod: PII_CATEGORIES.INDIAN_PHONE.validationMethod,
          priority: 3,
        });
      }
    }
  }

  // 6. IP_ADDRESS (IPv4 and IPv6)
  if (enabledSet.has('IP_ADDRESS')) {
    const ipv4Regex = /(?<![A-Za-z0-9.])(?:\d{1,3}\.){3}\d{1,3}(?![A-Za-z0-9.])/g;
    let m: RegExpExecArray | null;
    while ((m = ipv4Regex.exec(text)) !== null) {
      const val = m[0];
      if (validateIPv4(val)) {
        candidates.push({
          category: 'IP_ADDRESS',
          start: m.index,
          end: m.index + val.length,
          originalValue: val,
          normalizedKey: val,
          validationMethod: 'IPv4 Octet Range (0–255)',
          priority: 2,
        });
      }
    }

    // IPv6 candidate tokens (hex + colons, at least 2 colons)
    const ipv6Regex = /(?<![0-9a-fA-F:])(?:[0-9a-fA-F]{0,4}:){2,7}[0-9a-fA-F]{0,4}(?:\.\d{1,3}\.\d{1,3}\.\d{1,3})?(?![A-Za-z0-9:.])/g;
    while ((m = ipv6Regex.exec(text)) !== null) {
      const val = m[0];
      if (val.length >= 3 && validateIPv6(val)) {
        candidates.push({
          category: 'IP_ADDRESS',
          start: m.index,
          end: m.index + val.length,
          originalValue: val,
          normalizedKey: val.toLowerCase(),
          validationMethod: 'IPv6 RFC-4291 Validation',
          priority: 2.5,
        });
      }
    }
  }

  return candidates;
}

/**
 * Deterministic priority-first overlap resolver:
 * 1. Sorts candidates by priority DESC, then span length DESC, then start ASC.
 * 2. Accepts candidates that do not intersect any already-accepted interval.
 * 3. Returns accepted matches sorted strictly by start ASC so offsets never collide.
 */
function resolveOverlaps(candidates: CandidateMatch[]): CandidateMatch[] {
  const byPriority = [...candidates].sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    const lenDiff = b.end - b.start - (a.end - a.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  const accepted: CandidateMatch[] = [];
  for (const candidate of byPriority) {
    const intersects = accepted.some(
      (existing) => candidate.start < existing.end && candidate.end > existing.start
    );
    if (!intersects) {
      accepted.push(candidate);
    }
  }

  return accepted.sort((a, b) => a.start - b.start);
}

/**
 * Produces partial masking while keeping minimal verification context
 * and guarding safely against short or malformed inputs.
 */
export function applyPartialMask(category: PIICategory, original: string): string {
  switch (category) {
    case 'EMAIL': {
      const atIdx = original.indexOf('@');
      if (atIdx < 0) return '*'.repeat(Math.max(4, original.length));
      if (atIdx <= 1) return `***${original.slice(atIdx)}`;
      return `${original[0]}***${original.slice(atIdx)}`;
    }
    case 'INDIAN_PHONE': {
      const digits = original.replace(/\D/g, '');
      if (digits.length <= 4) return '*'.repeat(Math.max(4, digits.length));
      const last4 = digits.slice(-4);
      if (original.trim().startsWith('+91')) {
        return `+91 ******${last4}`;
      }
      return `******${last4}`;
    }
    case 'IP_ADDRESS': {
      if (original.includes(':')) {
        const parts = original.split(':');
        if (parts[0] === '' && parts[1] === '') {
          return '::****';
        }
        const nonEmptyPrefix = parts.filter((p) => p !== '').slice(0, 2);
        if (nonEmptyPrefix.length >= 2) {
          return `${nonEmptyPrefix[0]}:${nonEmptyPrefix[1]}:****:****`;
        }
        return `${nonEmptyPrefix[0] || '*'}:****:****`;
      }
      const octets = original.split('.');
      if (octets.length < 4) return '***.***.***.***';
      return `${octets[0]}.${octets[1]}.***.***`;
    }
    case 'PAN': {
      const upper = original.trim().toUpperCase();
      if (upper.length <= 4) return '*'.repeat(Math.max(4, upper.length));
      if (upper.length < 8) return `${upper.slice(0, 1)}${'*'.repeat(upper.length - 2)}${upper.slice(-1)}`;
      return `${upper.slice(0, 2)}*****${upper.slice(7)}`;
    }
    case 'AADHAAR': {
      const digits = original.replace(/\D/g, '');
      if (digits.length <= 4) return '*'.repeat(Math.max(4, digits.length));
      return `XXXX-XXXX-${digits.slice(-4)}`;
    }
    case 'CREDIT_CARD': {
      const digits = original.replace(/\D/g, '');
      if (digits.length <= 4) return '*'.repeat(Math.max(4, digits.length));
      return `****-****-****-${digits.slice(-4)}`;
    }
  }
}

/**
 * Applies redaction replacements using original start/end character offsets
 * from right to left so earlier character offsets remain valid throughout.
 */
export function applyReplacementsRightToLeft(
  originalText: string,
  matches: ReadonlyArray<{ start: number; end: number; replacement: string }>
): string {
  const descending = [...matches].sort((a, b) => b.start - a.start);
  let output = originalText;
  for (const m of descending) {
    output = output.slice(0, m.start) + m.replacement + output.slice(m.end);
  }
  return output;
}

interface PseudonymState {
  counters: Record<PIICategory, number>;
  map: Map<string, string>;
}

function createPseudonymState(): PseudonymState {
  return {
    counters: {
      EMAIL: 0,
      INDIAN_PHONE: 0,
      IP_ADDRESS: 0,
      PAN: 0,
      AADHAAR: 0,
      CREDIT_CARD: 0,
    },
    map: new Map(),
  };
}

function resolveReplacement(
  candidate: CandidateMatch,
  mode: RedactionMode,
  settings: EngineSettings,
  pseudoState: PseudonymState
): string {
  if (mode === 'FULL_MASK') {
    return '[REDACTED]';
  }
  if (mode === 'PARTIAL_MASK') {
    return applyPartialMask(candidate.category, candidate.originalValue);
  }
  const compositeKey = `${candidate.category}::${candidate.normalizedKey}`;
  const existing = pseudoState.map.get(compositeKey);
  if (existing) return existing;

  pseudoState.counters[candidate.category] += 1;
  const count = pseudoState.counters[candidate.category];
  const prefix = settings.pseudonymPrefixes[candidate.category] || PII_CATEGORIES[candidate.category].defaultPrefix;
  const token = `${prefix}_${String(count).padStart(2, '0')}`;
  pseudoState.map.set(compositeKey, token);
  return token;
}

/**
 * Sanitizes a plain text block using a shared pseudonymization state and optional raw char index map.
 */
function processTextBlock(
  text: string,
  mode: RedactionMode,
  enabledSet: Set<PIICategory>,
  settings: EngineSettings,
  pseudoState: PseudonymState,
  rawCharIndices?: number[]
): {
  sanitizedText: string;
  matches: PIIMatch[];
  originalSegments: TextSegment[];
  sanitizedSegments: TextSegment[];
} {
  const candidates = findCandidates(text, enabledSet, settings);
  const resolved = resolveOverlaps(candidates);

  const matches: PIIMatch[] = [];
  const originalSegments: TextSegment[] = [];
  const sanitizedSegments: TextSegment[] = [];

  let cursor = 0;
  const localReplacements: Array<{ start: number; end: number; replacement: string }> = [];

  resolved.forEach((cand, idx) => {
    if (cand.start > cursor) {
      const plain = text.slice(cursor, cand.start);
      originalSegments.push({ type: 'plain', text: plain });
      sanitizedSegments.push({ type: 'plain', text: plain });
    }

    const absStart = rawCharIndices ? rawCharIndices[cand.start] : cand.start;
    const absEnd = rawCharIndices ? rawCharIndices[cand.end - 1] + 1 : cand.end;

    const replacement = resolveReplacement(cand, mode, settings, pseudoState);
    const matchId = `pii-${absStart}-${idx}`;

    matches.push({
      id: matchId,
      category: cand.category,
      start: absStart,
      end: absEnd,
      originalValue: cand.originalValue,
      normalizedKey: cand.normalizedKey,
      replacement,
      validationMethod: cand.validationMethod,
    });

    localReplacements.push({
      start: cand.start,
      end: cand.end,
      replacement,
    });

    originalSegments.push({
      type: 'pii',
      text: cand.originalValue,
      category: cand.category,
      replacement,
      validationMethod: cand.validationMethod,
      matchId,
    });

    sanitizedSegments.push({
      type: 'pii',
      text: replacement,
      category: cand.category,
      replacement,
      validationMethod: cand.validationMethod,
      matchId,
    });

    cursor = cand.end;
  });

  if (cursor < text.length) {
    const tail = text.slice(cursor);
    originalSegments.push({ type: 'plain', text: tail });
    sanitizedSegments.push({ type: 'plain', text: tail });
  }

  const sanitizedOutput = applyReplacementsRightToLeft(text, localReplacements);

  return {
    sanitizedText: sanitizedOutput,
    matches,
    originalSegments,
    sanitizedSegments,
  };
}

/**
 * Main sanitization entry point for both plain TXT and structured CSV documents.
 * Single source of truth for original highlighting, sanitized output, category counts, and audit report.
 */
export function sanitizeDocument(
  rawInputText: string,
  mode: RedactionMode,
  enabledCategories: Record<PIICategory, boolean>,
  options: {
    isCsv?: boolean;
    settings?: EngineSettings;
  } = {}
): SanitizationResult {
  const inputText = stripNullBytes(rawInputText);
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const settings = options.settings ?? DEFAULT_ENGINE_SETTINGS;
  const enabledList = ALL_CATEGORY_IDS.filter((c) => enabledCategories[c]);
  const enabledSet = new Set<PIICategory>(enabledList);
  const pseudoState = createPseudonymState();
  const isCsv = Boolean(options.isCsv);

  const categoryCounts: Record<PIICategory, number> = {
    EMAIL: 0,
    INDIAN_PHONE: 0,
    IP_ADDRESS: 0,
    PAN: 0,
    AADHAAR: 0,
    CREDIT_CARD: 0,
  };

  if (!inputText) {
    return {
      originalText: '',
      sanitizedText: '',
      matches: [],
      originalSegments: [],
      sanitizedSegments: [],
      categoryCounts,
      totalDetections: 0,
      uniqueSensitiveValues: 0,
      completionRate: 100,
      mode,
      enabledCategories: enabledList,
      isCsv,
      csvRowsProcessed: isCsv ? 0 : undefined,
      processingTimeMs: 0,
    };
  }

  if (isCsv) {
    const parsed = parseCSV(inputText);
    const sanitizedRows: string[][] = [];
    const allMatches: PIIMatch[] = [];
    const origSegs: TextSegment[] = [];
    const sanSegs: TextSegment[] = [];

    parsed.cellsWithOffsets.forEach((row, rIdx) => {
      const sanitizedRow: string[] = [];
      row.forEach((cellObj, cIdx) => {
        const cell = cellObj.value;
        const block = processTextBlock(
          cell,
          mode,
          enabledSet,
          settings,
          pseudoState,
          cellObj.rawCharIndices
        );
        sanitizedRow.push(block.sanitizedText);
        allMatches.push(...block.matches);

        const origNeedsQuotes = /[",\r\n]/.test(cell);
        if (origNeedsQuotes) {
          origSegs.push({ type: 'plain', text: '"' });
          block.originalSegments.forEach((s) =>
            origSegs.push(s.type === 'plain' ? { ...s, text: s.text.replace(/"/g, '""') } : s)
          );
          origSegs.push({ type: 'plain', text: '"' });
        } else {
          origSegs.push(...block.originalSegments);
        }

        const sanNeedsQuotes = /[",\r\n]/.test(block.sanitizedText);
        if (sanNeedsQuotes) {
          sanSegs.push({ type: 'plain', text: '"' });
          block.sanitizedSegments.forEach((s) =>
            sanSegs.push(s.type === 'plain' ? { ...s, text: s.text.replace(/"/g, '""') } : s)
          );
          sanSegs.push({ type: 'plain', text: '"' });
        } else {
          sanSegs.push(...block.sanitizedSegments);
        }

        if (cIdx < row.length - 1) {
          origSegs.push({ type: 'plain', text: ',' });
          sanSegs.push({ type: 'plain', text: ',' });
        }
      });

      sanitizedRows.push(sanitizedRow);
      if (rIdx < parsed.cellsWithOffsets.length - 1) {
        origSegs.push({ type: 'plain', text: parsed.lineEnding });
        sanSegs.push({ type: 'plain', text: parsed.lineEnding });
      }
    });

    const uniqueKeys = new Set<string>();
    allMatches.forEach((m) => {
      categoryCounts[m.category] += 1;
      uniqueKeys.add(`${m.category}::${m.normalizedKey}`);
    });

    const sanitizedText = serializeCSV(sanitizedRows, parsed.lineEnding);
    const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

    return {
      originalText: inputText,
      sanitizedText,
      matches: allMatches,
      originalSegments: origSegs,
      sanitizedSegments: sanSegs,
      categoryCounts,
      totalDetections: allMatches.length,
      uniqueSensitiveValues: uniqueKeys.size,
      completionRate: 100,
      mode,
      enabledCategories: enabledList,
      isCsv: true,
      csvRowsProcessed: parsed.rows.length,
      processingTimeMs: Math.max(1, Math.round(endTime - startTime)),
    };
  }

  const block = processTextBlock(inputText, mode, enabledSet, settings, pseudoState);
  const uniqueKeys = new Set<string>();
  block.matches.forEach((m) => {
    categoryCounts[m.category] += 1;
    uniqueKeys.add(`${m.category}::${m.normalizedKey}`);
  });

  const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    originalText: inputText,
    sanitizedText: block.sanitizedText,
    matches: block.matches,
    originalSegments: block.originalSegments,
    sanitizedSegments: block.sanitizedSegments,
    categoryCounts,
    totalDetections: block.matches.length,
    uniqueSensitiveValues: uniqueKeys.size,
    completionRate: 100,
    mode,
    enabledCategories: enabledList,
    isCsv: false,
    processingTimeMs: Math.max(1, Math.round(endTime - startTime)),
  };
}

/**
 * Generates a strict zero-PII JSON audit report.
 * Original sensitive values are NEVER included anywhere in the output.
 */
export function generateAuditReport(
  result: SanitizationResult,
  fileName: string,
  settings: EngineSettings
): AuditReport {
  const generatedAt = new Date().toISOString();
  const reportId = `SCRUB-${Date.now().toString(36).toUpperCase()}-${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  return {
    reportId,
    generatedAt,
    timestamps: {
      generatedAt,
      completedAt: generatedAt,
      processingTimeMs: result.processingTimeMs,
    },
    engine: 'ScrubDoc Client-Side PII Engine',
    processingEnvironment: 'client-browser-only',
    processingStatus: 'COMPLETED',
    outboundNetworkRequests: 0,
    privacyGuarantee:
      'No original sensitive values or raw document contents are retained or exported in this audit artifact.',
    documentMetadata: {
      fileName: fileName || 'pasted-document.txt',
      format: result.isCsv ? 'csv' : 'txt',
      characterCount: result.originalText.length,
      lineCount: result.originalText ? result.originalText.split(/\r?\n/).length : 0,
      ...(result.isCsv ? { csvRowsProcessed: result.csvRowsProcessed } : {}),
    },
    configuration: {
      redactionMode: result.mode,
      enabledCategories: result.enabledCategories,
      strictLuhn: settings.strictLuhn,
      strictVerhoeff: settings.strictVerhoeff,
    },
    metrics: {
      totalDetections: result.totalDetections,
      uniqueSensitiveValues: result.uniqueSensitiveValues,
      redactionCompletionPercent: result.completionRate,
      processingTimeMs: result.processingTimeMs,
    },
    categoryDistribution: { ...result.categoryCounts },
    redactedEntries: result.matches.map((m, index) => ({
      index: index + 1,
      category: m.category,
      replacementToken: m.replacement,
      validationMethod: m.validationMethod,
      originalLength: m.originalValue.length,
      spanOffset: { start: m.start, end: m.end },
    })),
  };
}
