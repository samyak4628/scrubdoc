import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { generateAuditReport } from '../../engine/piiEngine';
import {
  ALL_CATEGORY_IDS,
  EngineSettings,
  getRedactionModeLabel,
  PII_CATEGORIES,
  PIICategory,
  SanitizationResult,
} from '../../engine/types';
import { AnimatedCounter } from '../AnimatedCounter';
import { CATEGORY_VISUAL_STYLES } from '../categoryStyles';

interface AuditDashboardProps {
  result: SanitizationResult;
  fileName: string;
  settings: EngineSettings;
  hasDocument: boolean;
  onGoToSanitizer: () => void;
  onExportTxt: () => void;
  onExportCsv: () => void;
  onExportAuditJson: () => void;
}

export const AuditDashboard: React.FC<AuditDashboardProps> = ({
  result,
  fileName,
  settings,
  hasDocument,
  onGoToSanitizer,
  onExportTxt,
  onExportCsv,
  onExportAuditJson,
}) => {
  const [showJsonPreview, setShowJsonPreview] = useState(false);

  const auditReport = useMemo(
    () => generateAuditReport(result, fileName, settings),
    [result, fileName, settings]
  );

  const maxCategoryCount = Math.max(
    1,
    ...ALL_CATEGORY_IDS.map((c) => result.categoryCounts[c])
  );

  const donutSegments = useMemo(() => {
    const total = result.totalDetections;
    if (total === 0) return [];
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let cumulativeFraction = 0;

    return ALL_CATEGORY_IDS.filter((c) => result.categoryCounts[c] > 0).map((cat) => {
      const count = result.categoryCounts[cat];
      const fraction = count / total;
      const strokeLength = fraction * circumference;
      const dashOffset = -cumulativeFraction * circumference;
      cumulativeFraction += fraction;
      return {
        category: cat,
        count,
        percent: Math.round(fraction * 100),
        strokeLength,
        dashOffset,
        circumference,
        color: CATEGORY_VISUAL_STYLES[cat].barColor,
      };
    });
  }, [result]);

  if (!hasDocument) {
    return (
      <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-12 text-center shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
        <div className="w-12 h-12 rounded-xl bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6 text-[#0D6E82]" />
        </div>
        <h2 className="mt-4 text-lg font-semibold text-[#0E272E]">
          No Active Document to Audit
        </h2>
        <p className="mt-2 text-sm text-[#52666D] max-w-md mx-auto leading-relaxed">
          Load a document or sample dataset in the Sanitizer first. Once scanned, real category
          distributions, validation counts, and zero-PII audit exports appear here.
        </p>
        <button
          type="button"
          onClick={onGoToSanitizer}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#0D6E82] hover:bg-[#095666] text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
        >
          <span>Open Sanitizer</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
          <p className="text-xs font-medium text-[#52666D]">Total PII Detections</p>
          <p className="mt-2 text-3xl font-bold text-[#0E272E]">
            <AnimatedCounter value={result.totalDetections} />
          </p>
          <p className="mt-1.5 text-xs text-[#52666D] font-mono truncate">{fileName}</p>
        </div>

        <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
          <p className="text-xs font-medium text-[#52666D]">Unique Sensitive Values</p>
          <p className="mt-2 text-3xl font-bold text-[#0E272E]">
            <AnimatedCounter value={result.uniqueSensitiveValues} />
          </p>
          <p className="mt-1.5 text-xs text-[#52666D]">Canonicalized before replacement</p>
        </div>

        <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
          <p className="text-xs font-medium text-[#52666D]">Redaction Completion</p>
          <p className="mt-2 text-3xl font-bold text-[#0D6E82] tabular-nums">
            {result.completionRate}%
          </p>
          <p className="mt-1.5 text-xs text-[#52666D] font-mono tabular-nums">
            Processed in {result.processingTimeMs} ms
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
          <p className="text-xs font-medium text-[#52666D]">Selected Redaction Mode</p>
          <p className="mt-2 text-xl font-bold text-[#0E272E]">
            {getRedactionModeLabel(result.mode)}
          </p>
          <p className="mt-2 text-xs text-[#52666D]">
            {result.isCsv ? `CSV (${result.csvRowsProcessed ?? 0} rows)` : 'Plain Text Document'}
          </p>
        </div>
      </section>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Horizontal Category Distribution Bar Chart */}
        <section className="lg:col-span-7 rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-6 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
          <div className="flex items-center justify-between gap-4 mb-5">
            <div>
              <h2 className="text-base font-semibold text-[#0E272E]">
                Category Distribution
              </h2>
              <p className="text-xs text-[#52666D] mt-0.5">
                Live detection counts across enabled PII classifiers
              </p>
            </div>
            <span className="text-xs font-mono text-[#52666D] tabular-nums">
              {result.totalDetections} total
            </span>
          </div>

          <div className="space-y-4">
            {ALL_CATEGORY_IDS.map((catId) => {
              const meta = PII_CATEGORIES[catId];
              const style = CATEGORY_VISUAL_STYLES[catId];
              const count = result.categoryCounts[catId];
              const widthPct = result.totalDetections > 0 ? (count / maxCategoryCount) * 100 : 0;
              const sharePct =
                result.totalDetections > 0
                  ? Math.round((count / result.totalDetections) * 100)
                  : 0;

              return (
                <div key={catId}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#0E272E] flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: style.dotColor }}
                        aria-hidden="true"
                      />
                      {meta.label}
                    </span>
                    <span className="font-mono text-[#52666D] tabular-nums">
                      {count} ({sharePct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#EEF3F5] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: style.barColor,
                        opacity: count > 0 ? 1 : 0,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SVG Proportional Donut Chart */}
        <section className="lg:col-span-5 rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-6 shadow-[0_1px_2px_rgba(14,39,46,0.05)] flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#0E272E]">
              Composition Breakdown
            </h2>
            <p className="text-xs text-[#52666D] mt-0.5">
              Share of detected sensitive entities
            </p>
          </div>

          <div className="my-6 flex items-center justify-center">
            {result.totalDetections === 0 ? (
              <div className="w-40 h-40 rounded-full border-4 border-dashed border-[#DCE4E8] flex flex-col items-center justify-center text-center px-4">
                <span className="text-xs font-medium text-[#52666D]">0 Detections</span>
              </div>
            ) : (
              <div className="relative w-44 h-44 flex items-center justify-center">
                <svg
                  viewBox="0 0 140 140"
                  role="img"
                  aria-label={`Composition breakdown of ${result.totalDetections} detected PII entities: ${donutSegments
                    .map((s) => `${PII_CATEGORIES[s.category].shortLabel} ${s.percent}%`)
                    .join(', ')}`}
                  className="w-full h-full -rotate-90"
                >
                  <circle
                    cx="70"
                    cy="70"
                    r="56"
                    fill="none"
                    stroke="#EEF3F5"
                    strokeWidth="14"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.category}
                      cx="70"
                      cy="70"
                      r="56"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="14"
                      strokeDasharray={`${seg.strokeLength} ${seg.circumference}`}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-bold text-[#0E272E] tabular-nums">
                    {result.totalDetections}
                  </span>
                  <span className="text-[11px] text-[#52666D]">Entities</span>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            {ALL_CATEGORY_IDS.filter((c) => result.categoryCounts[c] > 0).map((cat) => (
              <div
                key={cat}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-[#F6F8F9] border border-[#DCE4E8]"
              >
                <span className="flex items-center gap-1.5 truncate text-[#52666D]">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: CATEGORY_VISUAL_STYLES[cat].dotColor }}
                  />
                  {PII_CATEGORIES[cat].shortLabel}
                </span>
                <span className="font-mono font-semibold text-[#0E272E] tabular-nums">
                  {result.categoryCounts[cat]}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* EXPORT CONTROLS & ZERO-PII AUDIT ARTIFACT */}
      <section className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-6 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#0D6E82]" />
              <h2 className="text-base font-semibold text-[#0E272E]">
                Secure Export &amp; Zero-PII Audit Report
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#52666D]">
              Audit reports record counts, offsets, validation methods, and replacement tokens
              only—original sensitive values are never included.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onExportTxt}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#EEF3F5] text-xs font-semibold text-[#0E272E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
            >
              <FileText className="w-4 h-4 text-[#0D6E82]" aria-hidden="true" />
              <span>Download TXT</span>
            </button>

            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#EEF3F5] text-xs font-semibold text-[#0E272E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#0D6E82]" aria-hidden="true" />
              <span>Download CSV</span>
            </button>

            <button
              type="button"
              onClick={onExportAuditJson}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D6E82] hover:bg-[#095666] text-xs font-semibold text-white transition-colors cursor-pointer shadow-[0_1px_2px_rgba(14,39,46,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download JSON Audit Report</span>
            </button>
          </div>
        </div>

        {/* Redacted Entries Table (Zero Raw PII) */}
        <div className="mt-6 border-t border-[#DCE4E8] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <h3 aria-live="polite" className="text-xs font-semibold text-[#0E272E]">
              Sanitized Detection Ledger ({auditReport.redactedEntries.length} entries · Raw PII
              excluded · <span className="font-mono text-[#0D6E82]">{auditReport.reportId}</span>)
            </h3>
            <button
              type="button"
              aria-expanded={showJsonPreview}
              onClick={() => setShowJsonPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D6E82] hover:text-[#095666] cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
            >
              <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showJsonPreview ? 'Hide JSON Preview' : 'Inspect JSON Audit Artifact'}</span>
            </button>
          </div>

          {showJsonPreview ? (
            <pre className="rounded-lg bg-[#F6F8F9] border border-[#DCE4E8] p-4 font-mono text-xs text-[#0E272E] max-h-80 overflow-auto leading-5">
              {JSON.stringify(auditReport, null, 2)}
            </pre>
          ) : auditReport.redactedEntries.length === 0 ? (
            <p className="text-xs text-[#52666D] py-4">
              No sensitive entities matched the currently enabled categories.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] max-h-72">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#DCE4E8] text-[#52666D] bg-[#EEF3F5]">
                    <th className="py-2.5 px-4 font-semibold">#</th>
                    <th className="py-2.5 px-4 font-semibold">Category</th>
                    <th className="py-2.5 px-4 font-semibold">Replacement Token</th>
                    <th className="py-2.5 px-4 font-semibold">Validation Method</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Span Offset</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4E8]">
                  {auditReport.redactedEntries.map((entry) => (
                    <tr key={entry.index} className="hover:bg-[#F6F8F9]">
                      <td className="py-2.5 px-4 font-mono text-[#52666D] tabular-nums">
                        {entry.index}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-[#0E272E]">
                        {PII_CATEGORIES[entry.category as PIICategory].label}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-medium text-[#0D6E82]">
                        {entry.replacementToken}
                      </td>
                      <td className="py-2.5 px-4 text-[#52666D]">{entry.validationMethod}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-[#52666D] tabular-nums">
                        {entry.spanOffset.start}–{entry.spanOffset.end}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
