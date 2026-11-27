import {
  buildAuditJsonExport,
  buildCsvExport,
  buildExportFileName,
  buildTxtExport,
} from './exports';
import {
  applyPartialMask,
  applyReplacementsRightToLeft,
  DEFAULT_ENGINE_SETTINGS,
  generateAuditReport,
  sanitizeDocument,
} from './piiEngine';
import { parseCSV } from './csv';
import { SAMPLE_DATASETS } from './samples';
import { ALL_CATEGORY_IDS, PIICategory, RedactionMode } from './types';
import {
  computeVerhoeffCheckDigit,
  validateIndianPhone,
  validateIPv4,
  validateIPv6,
  validateLuhn,
  validatePAN,
  validateVerhoeff,
} from './validators';

export interface VerificationTestCase {
  id: string;
  name: string;
  category: string;
  passed: boolean;
  durationMs: number;
  detail: string;
}

const ALL_ENABLED: Record<PIICategory, boolean> = {
  EMAIL: true,
  INDIAN_PHONE: true,
  IP_ADDRESS: true,
  PAN: true,
  AADHAAR: true,
  CREDIT_CARD: true,
};

function runSingleTest(
  id: string,
  name: string,
  category: string,
  fn: () => string
): VerificationTestCase {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  try {
    const detail = fn();
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      id,
      name,
      category,
      passed: true,
      durationMs: Math.max(0.1, Number((t1 - t0).toFixed(2))),
      detail,
    };
  } catch (err) {
    const t1 = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      id,
      name,
      category,
      passed: false,
      durationMs: Math.max(0.1, Number((t1 - t0).toFixed(2))),
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
}

export function runAllVerificationTests(): VerificationTestCase[] {
  const results: VerificationTestCase[] = [];

  results.push(
    runSingleTest('luhn-check', 'Luhn Mod-10 Credit Card Validation & False Positives', 'Checksum Validators', () => {
      assert(validateLuhn('4532-0151-1283-0366'), 'Valid hyphenated Visa failed Luhn');
      assert(validateLuhn('4532 0151 1283 0366'), 'Valid spaced Visa failed Luhn');
      assert(validateLuhn('5425233430109903'), 'Valid compact Mastercard failed Luhn');
      assert(validateLuhn('378282246310005'), 'Valid 15-digit Amex failed Luhn');
      assert(!validateLuhn('4532-0151-1283-0367'), 'Corrupted check digit falsely passed Luhn');
      assert(!validateLuhn('1234567890123456'), 'Random non-Luhn 16-digit number passed Luhn');
      assert(!validateLuhn('1111111111111111'), 'All-identical digits falsely passed Luhn');

      const doc = 'Valid: 4532 0151 1283 0366 | Random16: 1234-5678-9012-3456 | Ref: CC4532015112830366';
      const res = sanitizeDocument(doc, 'FULL_MASK', ALL_ENABLED);
      assert(res.categoryCounts.CREDIT_CARD === 1, `Expected 1 card, got ${res.categoryCounts.CREDIT_CARD}`);
      assert(res.sanitizedText.includes('1234-5678-9012-3456'), 'Non-Luhn 16-digit number was redacted');
      assert(res.sanitizedText.includes('CC4532015112830366'), 'Alphanumeric ID falsely matched as card');
      return 'Validated spaced/hyphenated cards and rejected non-Luhn 16-digit & alphanumeric sequences.';
    })
  );

  results.push(
    runSingleTest('verhoeff-check', 'Verhoeff 12-Digit Aadhaar & Prefix Rejection', 'Checksum Validators', () => {
      const base = '49281736251';
      const check = computeVerhoeffCheckDigit(base);
      const validCompact = `${base}${check}`;
      const validSpaced = `${validCompact.slice(0, 4)} ${validCompact.slice(4, 8)} ${validCompact.slice(8, 12)}`;
      const validHyphen = `${validCompact.slice(0, 4)}-${validCompact.slice(4, 8)}-${validCompact.slice(8, 12)}`;
      const corrupted = `${base}${(check + 1) % 10}`;

      assert(validateVerhoeff(validCompact), 'Valid compact Aadhaar failed Verhoeff');
      assert(validateVerhoeff(validSpaced), 'Valid spaced Aadhaar failed Verhoeff');
      assert(validateVerhoeff(validHyphen), 'Valid hyphenated Aadhaar failed Verhoeff');
      assert(!validateVerhoeff(corrupted), 'Corrupted Verhoeff Aadhaar falsely accepted');

      const zeroPrefixBase = '01234567890';
      const zeroCheck = computeVerhoeffCheckDigit(zeroPrefixBase);
      assert(!validateVerhoeff(`${zeroPrefixBase}${zeroCheck}`), '0-prefixed 12-digit ID accepted');

      const onePrefixBase = '12345678901';
      const oneCheck = computeVerhoeffCheckDigit(onePrefixBase);
      assert(!validateVerhoeff(`${onePrefixBase}${oneCheck}`), '1-prefixed 12-digit ID accepted');

      const nonLuhn16 = `${validHyphen}-9999`;
      const res = sanitizeDocument(
        `Valid: ${validHyphen} | Bad16: ${nonLuhn16} | Bad0: ${zeroPrefixBase}${zeroCheck}`,
        'PSEUDONYMIZATION',
        ALL_ENABLED
      );
      assert(res.categoryCounts.AADHAAR === 1, `Expected 1 Aadhaar, got ${res.categoryCounts.AADHAAR}`);
      assert(res.sanitizedText.includes(nonLuhn16), '16-digit sequence was chopped into Aadhaar');
      return `Verified check digit ${check}, spaces/hyphens, 0/1-prefix rejection, and 16-digit boundary guard.`;
    })
  );

  results.push(
    runSingleTest('email-detection', 'RFC Email Detection & Boundary Integrity', 'Format Detectors', () => {
      const text = 'Reach out to aarav.sharma@finvault.in or ops+alerts@scrubdoc.security.';
      const res = sanitizeDocument(text, 'FULL_MASK', ALL_ENABLED);
      assert(res.categoryCounts.EMAIL === 2, `Expected 2 emails, got ${res.categoryCounts.EMAIL}`);
      assert(!res.sanitizedText.includes('aarav.sharma@finvault.in'), 'Email remained unredacted');
      return 'Detected 2 multi-segment email addresses and redacted both to [REDACTED].';
    })
  );

  results.push(
    runSingleTest('indian-phone', 'Indian Phone Formats & Order-ID Rejection', 'Format Detectors', () => {
      assert(validateIndianPhone('+91 98765 43210'), 'Failed +91 spaced phone');
      assert(validateIndianPhone('09876543210'), 'Failed leading-0 phone');
      assert(validateIndianPhone('9820112233'), 'Failed 10-digit phone');
      assert(!validateIndianPhone('5820112233'), 'Accepted invalid prefix 5');

      const doc = [
        'Primary: +91 98765 43210, Alt: 09876543210',
        'Order1: ORD9876543210 | Order2: ORD-9876543210 | Txn: 987654321000',
        'Foreign: +44 9876543210 | SpacedChain: 4111 98765 43210',
      ].join('\n');

      const res = sanitizeDocument(doc, 'PSEUDONYMIZATION', ALL_ENABLED);
      assert(res.categoryCounts.INDIAN_PHONE === 2, `Expected 2 phones, got ${res.categoryCounts.INDIAN_PHONE}`);
      assert(
        res.uniqueSensitiveValues === 1,
        `Expected 1 unique value, got ${res.uniqueSensitiveValues} (${res.matches.map((m) => `${m.category}:${m.originalValue}`).join(', ')})`
      );
      assert(res.sanitizedText.includes('ORD9876543210'), 'ORD-prefixed alphanumeric ID falsely matched');
      assert(res.sanitizedText.includes('ORD-9876543210'), 'ORD-hyphenated ID falsely matched');
      assert(res.sanitizedText.includes('+44 9876543210'), 'Foreign +44 number falsely matched');
      assert(res.sanitizedText.includes('4111 98765 43210'), 'Digit-space chain falsely matched');
      return 'Matched +91/0 variants consistently while rejecting order IDs, +44 numbers, and digit chains.';
    })
  );

  results.push(
    runSingleTest('ip-validation', 'IPv4 Octet Bounds & IPv6 Syntax Validation', 'Format Detectors', () => {
      assert(validateIPv4('0.0.0.0'), 'Boundary 0.0.0.0 rejected');
      assert(validateIPv4('255.255.255.255'), 'Boundary 255.255.255.255 rejected');
      assert(!validateIPv4('999.10.2.1'), 'Invalid octet 999 accepted');
      assert(!validateIPv4('192.168.01.1'), 'Leading-zero octet 01 accepted');
      assert(validateIPv6('2001:0db8:85a3:0000:0000:8a2e:0370:7334'), 'Full IPv6 rejected');
      assert(validateIPv6('2001:db8::ff00:42:8329'), 'Compressed IPv6 rejected');
      assert(validateIPv6('::1'), 'Loopback ::1 rejected');
      assert(validateIPv6('::ffff:192.0.2.128'), 'IPv4-mapped IPv6 rejected');
      assert(!validateIPv6('2001:::1'), 'Invalid triple-colon IPv6 accepted');
      assert(!validateIPv6('12:34:56'), 'Timestamp 12:34:56 accepted as IPv6');

      const res = sanitizeDocument(
        'Nodes: 10.0.4.12, ::ffff:192.0.2.128, and 2001:db8::ff00:42:8329 (invalid 999.10.2.1 & 12:34:56)',
        'PARTIAL_MASK',
        ALL_ENABLED
      );
      assert(res.categoryCounts.IP_ADDRESS === 3, `Expected 3 valid IPs, got ${res.categoryCounts.IP_ADDRESS}`);
      assert(res.sanitizedText.includes('999.10.2.1'), 'Invalid IPv4 999.10.2.1 was altered');
      assert(res.sanitizedText.includes('12:34:56'), 'Timestamp 12:34:56 was altered');
      return 'Validated 0–255 IPv4, full/compressed/mapped IPv6, and rejected 999.10.2.1 & timestamps.';
    })
  );

  results.push(
    runSingleTest('pan-detection', 'Case-Insensitive PAN Detection & Normalization', 'Format Detectors', () => {
      assert(validatePAN('ABCPD1234F'), 'Uppercase valid PAN rejected');
      assert(validatePAN('abcpd1234f'), 'Lowercase valid PAN rejected');
      assert(validatePAN('AbcPd1234f'), 'Mixed-case valid PAN rejected');
      assert(!validatePAN('ABCZE1234F'), 'Invalid 4th entity char Z accepted');

      const res = sanitizeDocument(
        'Upper: ABCPD1234F | Lower: abcpd1234f | Other: BTPPM4821K',
        'PSEUDONYMIZATION',
        ALL_ENABLED
      );
      assert(res.categoryCounts.PAN === 3, `Expected 3 PAN occurrences, got ${res.categoryCounts.PAN}`);
      assert(res.uniqueSensitiveValues === 2, `Expected 2 unique PANs, got ${res.uniqueSensitiveValues}`);
      assert(
        res.sanitizedText === 'Upper: PAN_01 | Lower: PAN_01 | Other: PAN_02',
        `Unexpected output: ${res.sanitizedText}`
      );
      return 'Matched lowercase/mixed-case PANs and normalized ABCPD1234F & abcpd1234f to PAN_01.';
    })
  );

  results.push(
    runSingleTest('mode-full-mask', 'Full Mask Mode & Adjacent Entity Preservation', 'Redaction Modes', () => {
      const base = '49281736251';
      const aadhaar = `${base}${computeVerhoeffCheckDigit(base)}`;
      const doc = `  a@b.co,+919876543210;10.0.0.1|ABCPD1234F|${aadhaar}|4532015112830366\r\n  End.`;
      const res = sanitizeDocument(doc, 'FULL_MASK', ALL_ENABLED);

      assert(res.totalDetections === 6, `Expected 6 adjacent entities, got ${res.totalDetections}`);
      assert(
        res.sanitizedText === '  [REDACTED],[REDACTED];[REDACTED]|[REDACTED]|[REDACTED]|[REDACTED]\r\n  End.',
        `Formatting/delimiters drifted: ${JSON.stringify(res.sanitizedText)}`
      );
      return 'Redacted all 6 adjacent PII classes to [REDACTED] while preserving spaces, punctuation, and CRLF.';
    })
  );

  results.push(
    runSingleTest('mode-partial-mask', 'Partial Mask Context & Short-String Safety', 'Redaction Modes', () => {
      const base = '49281736251';
      const aadhaar = `${base}${computeVerhoeffCheckDigit(base)}`;
      const doc = `Email: a@x.in | Phone: +91 98765 43210 | IP4: 192.168.14.228 | IP6: ::1 | PAN: abcpd1234f | UID: ${aadhaar} | CC: 4532-0151-1283-0366`;
      const res = sanitizeDocument(doc, 'PARTIAL_MASK', ALL_ENABLED);

      assert(res.totalDetections === 7, `Expected 7 detections, got ${res.totalDetections}`);
      assert(res.sanitizedText.includes('***@x.in'), 'Short local-part email partial mask failed');
      assert(res.sanitizedText.includes('+91 ******3210'), 'Phone partial mask failed');
      assert(res.sanitizedText.includes('192.168.***.***'), 'IPv4 partial mask failed');
      assert(res.sanitizedText.includes('::****'), 'IPv6 ::1 partial mask failed');
      assert(res.sanitizedText.includes('AB*****34F'), 'PAN partial mask failed');
      assert(res.sanitizedText.includes(`XXXX-XXXX-${aadhaar.slice(-4)}`), 'Aadhaar partial mask failed');
      assert(res.sanitizedText.includes('****-****-****-0366'), 'Card partial mask failed');

      // Guard short / malformed inputs directly without out-of-bounds errors
      assert(applyPartialMask('EMAIL', 'bad') === '****', 'Short malformed email leaked');
      assert(applyPartialMask('INDIAN_PHONE', '12') === '****', 'Short phone leaked');
      assert(applyPartialMask('PAN', 'AB') === '****', 'Short PAN leaked');
      assert(applyPartialMask('PAN', 'ABC123') === 'A****3', 'Medium PAN failed');
      assert(applyPartialMask('AADHAAR', '123') === '****', 'Short Aadhaar leaked');
      assert(applyPartialMask('CREDIT_CARD', '99') === '****', 'Short card leaked');
      assert(applyPartialMask('IP_ADDRESS', '1.2') === '***.***.***.***', 'Short IPv4 failed');
      return 'Verified all 6 category partial masks and zero out-of-bounds/leakage on short edge strings.';
    })
  );

  results.push(
    runSingleTest('mode-pseudonym-isolation', 'Consistent Pseudonymization & Document Session Reset', 'Redaction Modes', () => {
      const docA = [
        '1: Aarav@FinVault.in / aarav@finvault.in / ops@finvault.in',
        '2: +91 98765 43210 / 09876543210 / 9123456789',
        '3: 4532-0151-1283-0366 / 4532 0151 1283 0366',
        '4: 2001:DB8::1 / 2001:db8::1',
      ].join('\n');

      const resA = sanitizeDocument(docA, 'PSEUDONYMIZATION', ALL_ENABLED);
      assert(resA.sanitizedText.includes('1: USER_01 / USER_01 / USER_02'), 'Email normalization/counter failed');
      assert(resA.sanitizedText.includes('2: PHONE_01 / PHONE_01 / PHONE_02'), 'Phone normalization/counter failed');
      assert(resA.sanitizedText.includes('3: CARD_01 / CARD_01'), 'Card normalization/counter failed');
      assert(resA.sanitizedText.includes('4: IP_01 / IP_01'), 'IPv6 normalization/counter failed');

      // Loading a brand new document must reset all pseudonym counters back to _01
      const docB = 'New owner: ops@finvault.in and 9123456789';
      const resB = sanitizeDocument(docB, 'PSEUDONYMIZATION', ALL_ENABLED);
      assert(
        resB.sanitizedText === 'New owner: USER_01 and PHONE_01',
        `Pseudonym state leaked across documents: ${resB.sanitizedText}`
      );
      return 'Verified per-category counters, normalized alias reuse, and clean state reset on new documents.';
    })
  );

  results.push(
    runSingleTest('rtl-and-toggle-recalc', 'Right-to-Left Offset Splicing & Immediate Mode/Toggle Recalc', 'Engine Invariants', () => {
      const sample = '  Line 1:\tuser@x.com\n  Line 2: +91 98765 43210  ';
      const rtlDirect = applyReplacementsRightToLeft(sample, [
        { start: 10, end: 20, replacement: '[A]' },
        { start: 31, end: 46, replacement: '[BBBBB]' },
      ]);
      assert(rtlDirect === '  Line 1:\t[A]\n  Line 2: [BBBBB]  ', `RTL splice mismatch: ${rtlDirect}`);

      // Immediate recalculation when toggling categories or switching modes
      const rFull = sanitizeDocument(sample, 'FULL_MASK', ALL_ENABLED);
      const rPartial = sanitizeDocument(sample, 'PARTIAL_MASK', ALL_ENABLED);
      const rPhoneOnly = sanitizeDocument(sample, 'PSEUDONYMIZATION', {
        ...ALL_ENABLED,
        EMAIL: false,
      });

      assert(rFull.sanitizedText === '  Line 1:\t[REDACTED]\n  Line 2: [REDACTED]  ', 'Full recalc failed');
      assert(rPartial.sanitizedText === '  Line 1:\tu***@x.com\n  Line 2: +91 ******3210  ', 'Partial recalc failed');
      assert(rPhoneOnly.sanitizedText === '  Line 1:\tuser@x.com\n  Line 2: PHONE_01  ', 'Toggle recalc failed');
      assert(rPhoneOnly.totalDetections === 1 && rPhoneOnly.categoryCounts.EMAIL === 0, 'Disabled category leaked');
      assert(
        rPhoneOnly.sanitizedSegments.map((s) => s.text).join('') === rPhoneOnly.sanitizedText,
        'Segment output drifted from right-to-left sanitizedText'
      );
      return 'Verified right-to-left offset splicing, whitespace/tab preservation, and instant mode/toggle recalc.';
    })
  );

  results.push(
    runSingleTest('overlap-offsets', 'Overlap Priority Resolution & Exact Character Offsets', 'Engine Invariants', () => {
      const doc = 'Contact 9876543210@finvault.in or call +91-9876543210, repeat 9876543210@finvault.in.';
      const res = sanitizeDocument(doc, 'PSEUDONYMIZATION', ALL_ENABLED);

      assert(res.categoryCounts.EMAIL === 2, `Expected 2 emails, got ${res.categoryCounts.EMAIL}`);
      assert(res.categoryCounts.INDIAN_PHONE === 1, `Expected 1 phone, got ${res.categoryCounts.INDIAN_PHONE}`);
      assert(res.totalDetections === 3, `Expected 3 total detections, got ${res.totalDetections}`);
      assert(res.uniqueSensitiveValues === 2, `Expected 2 unique values, got ${res.uniqueSensitiveValues}`);

      for (let i = 0; i < res.matches.length; i++) {
        const m = res.matches[i];
        assert(doc.slice(m.start, m.end) === m.originalValue, `Offset mismatch at match ${i}`);
        if (i > 0) {
          assert(res.matches[i - 1].end <= m.start, `Overlapping matches at index ${i}`);
        }
      }
      return 'Resolved EMAIL > PHONE overlap deterministically with exact non-colliding start/end offsets.';
    })
  );

  results.push(
    runSingleTest('occurrence-vs-unique', 'Repeated Occurrences vs Unique Normalized Tracking', 'Engine Invariants', () => {
      const sample = SAMPLE_DATASETS[0].content;
      const res = sanitizeDocument(sample, 'PSEUDONYMIZATION', ALL_ENABLED);
      assert(res.sanitizedText.includes('USER_01'), 'Missing USER_01');
      assert(res.sanitizedText.includes('USER_02'), 'Missing USER_02');
      const user01Matches = res.sanitizedText.match(/USER_01/g) ?? [];
      assert(user01Matches.length === 2, `Expected USER_01 twice, found ${user01Matches.length}`);
      assert(res.totalDetections > res.uniqueSensitiveValues, 'Expected repeated occurrences > unique count');

      const sumCategories = ALL_CATEGORY_IDS.reduce((acc, c) => acc + res.categoryCounts[c], 0);
      const piiOrigSegments = res.originalSegments.filter((s) => s.type === 'pii').length;
      const piiSanSegments = res.sanitizedSegments.filter((s) => s.type === 'pii').length;
      assert(sumCategories === res.totalDetections, 'Category sum !== totalDetections');
      assert(piiOrigSegments === res.totalDetections, 'Original segments count drift');
      assert(piiSanSegments === res.totalDetections, 'Sanitized segments count drift');
      assert(res.sanitizedSegments.map((s) => s.text).join('') === res.sanitizedText, 'Segment text drift');
      return `Verified ${res.totalDetections} occurrences across ${res.uniqueSensitiveValues} unique values with zero UI/audit drift.`;
    })
  );

  results.push(
    runSingleTest('csv-preservation', 'RFC-4180 CSV Preservation & Exact Raw Offsets', 'CSV & Export', () => {
      const csvSample = SAMPLE_DATASETS[1].content;
      const res = sanitizeDocument(csvSample, 'FULL_MASK', ALL_ENABLED, { isCsv: true });
      assert(res.csvRowsProcessed === 3, `Expected 3 CSV rows, got ${res.csvRowsProcessed}`);
      const lines = res.sanitizedText.split('\n');
      assert(lines.length === 3, 'CSV line count altered');
      assert(lines[0].startsWith('customer_name,email,phone'), 'CSV header modified');
      assert(!res.sanitizedText.includes('meera.iyer@cloudpay.co.in'), 'CSV cell email leaked');
      assert(
        res.sanitizedSegments.map((s) => s.text).join('') === res.sanitizedText,
        'CSV sanitizedSegments drifted from sanitizedText'
      );

      for (const m of res.matches) {
        assert(
          csvSample.slice(m.start, m.end) === m.originalValue,
          `CSV raw offset mismatch for ${m.category}: got "${csvSample.slice(m.start, m.end)}"`
        );
      }
      return `Sanitized ${res.csvRowsProcessed} CSV rows and verified exact raw character offsets for all ${res.matches.length} matches.`;
    })
  );

  results.push(
    runSingleTest('csv-edge-cases', 'CSV Quoted Commas, Embedded Newlines & Row Integrity', 'CSV & Export', () => {
      const complexCsv = [
        '"Customer, Name","Primary Email","Notes, Multi-Line"',
        '"Rao, Ananya",ananya.rao@finvault.in,"Line 1, Mumbai\nCall +91 98765 43210, urgent"',
        '"Das, Kabir",kabir@cloudpay.co.in,"Quoted ""alias"" check, PAN ABCPD1234F"',
      ].join('\r\n');

      const res = sanitizeDocument(complexCsv, 'PSEUDONYMIZATION', ALL_ENABLED, { isCsv: true });
      assert(res.csvRowsProcessed === 3, `Expected 3 logical CSV rows, got ${res.csvRowsProcessed}`);
      const reparsed = parseCSV(res.sanitizedText);
      assert(reparsed.rows.length === 3, `Reparsed row count drifted: ${reparsed.rows.length}`);
      assert(reparsed.lineEnding === '\r\n', 'CRLF row separator was lost');
      assert(
        reparsed.rows[0].join('|') === 'Customer, Name|Primary Email|Notes, Multi-Line',
        'CSV header with quoted commas altered'
      );
      assert(
        reparsed.rows[1][2] === 'Line 1, Mumbai\nCall PHONE_01, urgent',
        `Embedded comma/newline cell corrupted: ${JSON.stringify(reparsed.rows[1][2])}`
      );
      assert(
        reparsed.rows[2][2] === 'Quoted "alias" check, PAN PAN_01',
        `Escaped quote cell corrupted: ${JSON.stringify(reparsed.rows[2][2])}`
      );
      assert(
        res.sanitizedSegments.map((s) => s.text).join('') === res.sanitizedText,
        'Complex CSV sanitizedSegments drifted from sanitizedText'
      );
      return 'Preserved headers, CRLF row endings, quoted commas, escaped quotes, and embedded line breaks cell-by-cell.';
    })
  );

  results.push(
    runSingleTest('diff-highlight-sync', 'Side-by-Side Diff Highlight & Engine Count Parity', 'CSV & Export', () => {
      const sample = SAMPLE_DATASETS[0].content;
      const res = sanitizeDocument(sample, 'PSEUDONYMIZATION', ALL_ENABLED);

      assert(res.originalSegments.map((s) => s.text).join('') === sample, 'Original segments lost text');
      assert(
        res.sanitizedSegments.map((s) => s.text).join('') === res.sanitizedText,
        'Sanitized segments lost text'
      );

      const origPii = res.originalSegments.filter((s) => s.type === 'pii');
      const sanPii = res.sanitizedSegments.filter((s) => s.type === 'pii');
      assert(origPii.length === res.matches.length, 'Original highlight count !== matches.length');
      assert(sanPii.length === res.matches.length, 'Sanitized highlight count !== matches.length');
      for (let i = 0; i < res.matches.length; i++) {
        assert(origPii[i].text === res.matches[i].originalValue, `Original highlight mismatch at ${i}`);
        assert(sanPii[i].text === res.matches[i].replacement, `Sanitized highlight mismatch at ${i}`);
        assert(origPii[i].category === sanPii[i].category, `Category mismatch at ${i}`);
      }
      return `Verified 1:1 diff highlight parity across ${res.matches.length} original and sanitized segments.`;
    })
  );

  results.push(
    runSingleTest('exports-verification', 'TXT, CSV & JSON Audit Export Filenames & Payloads', 'CSV & Export', () => {
      assert(
        buildExportFileName('kyc_escalation_log.txt', 'txt') === 'scrubdoc-sanitized-kyc_escalation_log.txt',
        'TXT filename prefix mismatch'
      );
      assert(
        buildExportFileName('onboarding_batch_q4.csv', 'csv') === 'scrubdoc-sanitized-onboarding_batch_q4.csv',
        'CSV filename prefix mismatch'
      );
      assert(
        buildExportFileName('onboarding_batch_q4.csv', 'audit') === 'scrubdoc-audit-onboarding_batch_q4.json',
        'Audit filename prefix mismatch'
      );

      const txtRes = sanitizeDocument(SAMPLE_DATASETS[0].content, 'PARTIAL_MASK', ALL_ENABLED);
      const txtExport = buildTxtExport(txtRes, 'kyc_escalation_log.txt');
      assert(txtExport.fileName === 'scrubdoc-sanitized-kyc_escalation_log.txt', 'TXT export filename wrong');
      assert(txtExport.content === txtRes.sanitizedText, 'TXT export content mismatch');

      const txtToCsv = buildCsvExport(txtRes, 'kyc_escalation_log.txt');
      assert(txtToCsv.fileName === 'scrubdoc-sanitized-kyc_escalation_log.csv', 'TXT->CSV filename wrong');
      const parsedFromTxt = parseCSV(txtToCsv.content);
      assert(parsedFromTxt.rows[0][0] === 'line_number' && parsedFromTxt.rows[0][1] === 'sanitized_content', 'TXT->CSV header missing');

      const csvRes = sanitizeDocument(SAMPLE_DATASETS[1].content, 'PSEUDONYMIZATION', ALL_ENABLED, { isCsv: true });
      const csvExport = buildCsvExport(csvRes, 'onboarding_batch_q4.csv');
      assert(csvExport.fileName === 'scrubdoc-sanitized-onboarding_batch_q4.csv', 'CSV export filename wrong');
      assert(parseCSV(csvExport.content).rows.length === 3, 'CSV export lost rows');

      const auditExport = buildAuditJsonExport(csvRes, 'onboarding_batch_q4.csv', DEFAULT_ENGINE_SETTINGS);
      assert(auditExport.fileName === 'scrubdoc-audit-onboarding_batch_q4.json', 'Audit JSON filename wrong');
      const parsedAudit = JSON.parse(auditExport.content);
      assert(parsedAudit.processingStatus === 'COMPLETED', 'Missing processingStatus');
      assert(parsedAudit.outboundNetworkRequests === 0, 'Expected 0 outbound requests');
      assert(typeof parsedAudit.generatedAt === 'string' && typeof parsedAudit.timestamps?.generatedAt === 'string', 'Missing timestamps');
      assert(parsedAudit.configuration.redactionMode === 'PSEUDONYMIZATION', 'Missing redactionMode');
      assert(parsedAudit.categoryDistribution.PAN === 2, 'Audit category count drift');
      return 'Verified scrubdoc-sanitized-*.txt/csv and scrubdoc-audit-*.json exports with full audit metadata.';
    })
  );

  results.push(
    runSingleTest('audit-zero-pii', 'Zero-PII Audit Report Invariant (All Modes)', 'Privacy & Compliance', () => {
      const sample = SAMPLE_DATASETS[0].content;
      const forbiddenTokens = [
        'aarav.sharma@finvault.in',
        'priya.nair@finvault.in',
        '98765 43210',
        '09876543210',
        'ABCPD1234F',
        '4532-0151-1283-0366',
        '192.168.14.228',
        '2001:0db8:85a3:0000:0000:8a2e:0370:7334',
      ];
      const modes: RedactionMode[] = ['FULL_MASK', 'PARTIAL_MASK', 'PSEUDONYMIZATION'];
      let verifiedEntries = 0;

      for (const m of modes) {
        const res = sanitizeDocument(sample, m, ALL_ENABLED);
        const report = generateAuditReport(res, 'kyc_escalation_log.txt', DEFAULT_ENGINE_SETTINGS);
        const serialized = JSON.stringify(report);
        for (const secret of forbiddenTokens) {
          assert(!serialized.includes(secret), `Audit report leaked sensitive value in ${m}: ${secret}`);
        }
        assert(report.processingStatus === 'COMPLETED', `Missing processingStatus in ${m}`);
        assert(report.configuration.redactionMode === m, `Mode mismatch in ${m}`);
        assert(Boolean(report.generatedAt), `Missing timestamp in ${m}`);
        assert(report.metrics.totalDetections === res.totalDetections, 'Audit total mismatch');
        assert(report.metrics.uniqueSensitiveValues === res.uniqueSensitiveValues, 'Audit unique mismatch');
        assert(report.redactedEntries.length === res.totalDetections, 'Audit entry count mismatch');
        assert(ALL_CATEGORY_IDS.every((c) => typeof report.categoryDistribution[c] === 'number'), 'Missing category');
        verifiedEntries = report.redactedEntries.length;
      }
      return `Verified ${verifiedEntries} audit entries across all 3 redaction modes match engine counts with zero raw PII.`;
    })
  );

  return results;
}
