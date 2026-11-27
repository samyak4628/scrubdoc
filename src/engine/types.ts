export type PIICategory =
  | 'EMAIL'
  | 'INDIAN_PHONE'
  | 'IP_ADDRESS'
  | 'PAN'
  | 'AADHAAR'
  | 'CREDIT_CARD';

export type RedactionMode = 'FULL_MASK' | 'PARTIAL_MASK' | 'PSEUDONYMIZATION';

export const REDACTION_MODE_LABELS: Record<RedactionMode, string> = {
  FULL_MASK: 'Full Mask',
  PARTIAL_MASK: 'Partial Mask',
  PSEUDONYMIZATION: 'Pseudonymization',
};

/**
 * Returns the human-readable display label for a redaction mode.
 */
export function getRedactionModeLabel(mode: RedactionMode): string {
  return REDACTION_MODE_LABELS[mode];
}

export interface CategoryMeta {
  id: PIICategory;
  label: string;
  shortLabel: string;
  description: string;
  validationMethod: string;
  defaultPrefix: string;
  badgeClass: string;
  highlightOriginalClass: string;
  highlightSanitizedClass: string;
  accentHex: string;
}

export const PII_CATEGORIES: Record<PIICategory, CategoryMeta> = {
  EMAIL: {
    id: 'EMAIL',
    label: 'Email Address',
    shortLabel: 'Email',
    description: 'RFC-5322 compatible email identifiers',
    validationMethod: 'Pattern & Domain Boundary',
    defaultPrefix: 'USER',
    badgeClass: 'text-[#C4B5FD] bg-[#8B5CF6]/15 border-[#8B5CF6]/30',
    highlightOriginalClass: 'bg-[#8B5CF6]/20 text-[#DDD6FE] border-b border-[#8B5CF6]/60',
    highlightSanitizedClass: 'bg-[#8B5CF6]/25 text-[#F5F3FF] border-b border-[#A855F7]',
    accentHex: '#8B5CF6',
  },
  INDIAN_PHONE: {
    id: 'INDIAN_PHONE',
    label: 'Indian Phone',
    shortLabel: 'Phone',
    description: 'Mobile numbers with +91, 0, or 10-digit format',
    validationMethod: 'TRAI Prefix [6-9] & Length',
    defaultPrefix: 'PHONE',
    badgeClass: 'text-sky-300 bg-sky-500/15 border-sky-400/30',
    highlightOriginalClass: 'bg-sky-500/20 text-sky-200 border-b border-sky-400/60',
    highlightSanitizedClass: 'bg-sky-500/25 text-sky-100 border-b border-sky-400',
    accentHex: '#38BDF8',
  },
  IP_ADDRESS: {
    id: 'IP_ADDRESS',
    label: 'IPv4 / IPv6',
    shortLabel: 'IP Address',
    description: 'Network endpoints in dotted-quad or hex notation',
    validationMethod: 'Octet & RFC-4291 Validation',
    defaultPrefix: 'IP',
    badgeClass: 'text-teal-300 bg-teal-500/15 border-teal-400/30',
    highlightOriginalClass: 'bg-teal-500/20 text-teal-200 border-b border-teal-400/60',
    highlightSanitizedClass: 'bg-teal-500/25 text-teal-100 border-b border-teal-400',
    accentHex: '#2DD4BF',
  },
  PAN: {
    id: 'PAN',
    label: 'PAN Card',
    shortLabel: 'PAN',
    description: 'Indian Permanent Account Number identifiers',
    validationMethod: 'Entity Type Code & Pattern',
    defaultPrefix: 'PAN',
    badgeClass: 'text-amber-300 bg-amber-500/15 border-amber-400/30',
    highlightOriginalClass: 'bg-amber-500/20 text-amber-200 border-b border-amber-400/60',
    highlightSanitizedClass: 'bg-amber-500/25 text-amber-100 border-b border-amber-400',
    accentHex: '#FBBF24',
  },
  AADHAAR: {
    id: 'AADHAAR',
    label: 'Aadhaar Number',
    shortLabel: 'Aadhaar',
    description: '12-digit UIDAI numbers verified by checksum',
    validationMethod: 'Verhoeff Checksum',
    defaultPrefix: 'AADHAAR',
    badgeClass: 'text-rose-300 bg-rose-500/15 border-rose-400/30',
    highlightOriginalClass: 'bg-rose-500/20 text-rose-200 border-b border-rose-400/60',
    highlightSanitizedClass: 'bg-rose-500/25 text-rose-100 border-b border-rose-400',
    accentHex: '#FB7185',
  },
  CREDIT_CARD: {
    id: 'CREDIT_CARD',
    label: 'Credit Card',
    shortLabel: 'Credit Card',
    description: '13–19 digit payment card numbers',
    validationMethod: 'Luhn Mod-10 Checksum',
    defaultPrefix: 'CARD',
    badgeClass: 'text-fuchsia-300 bg-fuchsia-500/15 border-fuchsia-400/30',
    highlightOriginalClass: 'bg-fuchsia-500/20 text-fuchsia-200 border-b border-fuchsia-400/60',
    highlightSanitizedClass: 'bg-fuchsia-500/25 text-fuchsia-100 border-b border-fuchsia-400',
    accentHex: '#E879F9',
  },
};

export const ALL_CATEGORY_IDS: PIICategory[] = [
  'EMAIL',
  'INDIAN_PHONE',
  'IP_ADDRESS',
  'PAN',
  'AADHAAR',
  'CREDIT_CARD',
];

export interface EngineSettings {
  defaultMode: RedactionMode;
  enabledCategories: Record<PIICategory, boolean>;
  strictLuhn: boolean;
  strictVerhoeff: boolean;
  pseudonymPrefixes: Record<PIICategory, string>;
}

export interface PIIMatch {
  id: string;
  category: PIICategory;
  start: number;
  end: number;
  originalValue: string;
  normalizedKey: string;
  replacement: string;
  validationMethod: string;
}

export interface TextSegment {
  type: 'plain' | 'pii';
  text: string;
  category?: PIICategory;
  replacement?: string;
  validationMethod?: string;
  matchId?: string;
}

export interface SanitizationResult {
  originalText: string;
  sanitizedText: string;
  matches: PIIMatch[];
  originalSegments: TextSegment[];
  sanitizedSegments: TextSegment[];
  categoryCounts: Record<PIICategory, number>;
  totalDetections: number;
  uniqueSensitiveValues: number;
  completionRate: number;
  mode: RedactionMode;
  enabledCategories: PIICategory[];
  isCsv: boolean;
  csvRowsProcessed?: number;
  processingTimeMs: number;
}

export interface AuditDetectionSummaryEntry {
  index: number;
  category: PIICategory;
  replacementToken: string;
  validationMethod: string;
  originalLength: number;
  spanOffset: { start: number; end: number };
}

export interface AuditReport {
  reportId: string;
  generatedAt: string;
  timestamps: {
    generatedAt: string;
    completedAt: string;
    processingTimeMs: number;
  };
  engine: string;
  processingEnvironment: 'client-browser-only';
  processingStatus: 'COMPLETED';
  outboundNetworkRequests: 0;
  privacyGuarantee: 'No original sensitive values or raw document contents are retained or exported in this audit artifact.';
  documentMetadata: {
    fileName: string;
    format: 'txt' | 'csv';
    characterCount: number;
    lineCount: number;
    csvRowsProcessed?: number;
  };
  configuration: {
    redactionMode: RedactionMode;
    enabledCategories: PIICategory[];
    strictLuhn: boolean;
    strictVerhoeff: boolean;
  };
  metrics: {
    totalDetections: number;
    uniqueSensitiveValues: number;
    redactionCompletionPercent: number;
    processingTimeMs: number;
  };
  categoryDistribution: Record<PIICategory, number>;
  redactedEntries: AuditDetectionSummaryEntry[];
}

export interface ActivityMetadataEntry {
  id: string;
  timestamp: string;
  fileName: string;
  format: 'txt' | 'csv';
  characterCount: number;
  totalDetections: number;
  uniqueSensitiveValues: number;
  mode: RedactionMode;
  categoriesDetected: PIICategory[];
}

export interface SessionLogEntry {
  id: string;
  timestamp: string;
  eventType: 'ANALYSIS' | 'EXPORT' | 'POLICY_UPDATE' | 'VERIFICATION';
  summary: string;
  details: string;
}
