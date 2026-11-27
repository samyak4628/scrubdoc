import React from 'react';
import { Check, Copy, Download } from 'lucide-react';
import {
  ALL_CATEGORY_IDS,
  getRedactionModeLabel,
  PII_CATEGORIES,
  RedactionMode,
  SanitizationResult,
} from '../../engine/types';
import { AnimatedCounter } from '../AnimatedCounter';
import { CATEGORY_VISUAL_STYLES } from '../categoryStyles';

interface ComparisonDiffPanelProps {
  inputText: string;
  mode: RedactionMode;
  result: SanitizationResult;
  copied: boolean;
  onCopySanitized: () => void;
  onExportTxt: () => void;
  onExportCsv: () => void;
  onLoadSample: (index: number) => void;
}

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]';

export const ComparisonDiffPanel: React.FC<ComparisonDiffPanelProps> = ({
  inputText,
  mode,
  result,
  copied,
  onCopySanitized,
  onExportTxt,
  onExportCsv,
  onLoadSample,
}) => {
  const modeLabel = getRedactionModeLabel(mode);

  return (
    <section
      aria-label="Live side-by-side comparison"
      className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(14,39,46,0.05)] overflow-hidden"
    >
      {/* Comparison Header */}
      <div className="px-5 py-4 border-b border-[#DCE4E8] bg-[#EEF3F5] flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <h2 className="text-sm sm:text-base font-semibold text-[#0E272E]">
            Live Side-by-Side Comparison
          </h2>
          <div
            aria-live="polite"
            aria-atomic="true"
            className="flex items-center gap-3 text-xs text-[#52666D]"
          >
            <span>
              Detections:{' '}
              <strong className="font-mono text-[#0E272E]">
                <AnimatedCounter value={result.totalDetections} />
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Unique:{' '}
              <strong className="font-mono text-[#0E272E]">
                <AnimatedCounter value={result.uniqueSensitiveValues} />
              </strong>
            </span>
            <span className="sr-only">
              Active redaction strategy: {modeLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onCopySanitized}
            disabled={!result.sanitizedText}
            aria-label="Copy sanitized text to clipboard"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#F6F8F9] text-xs font-medium text-[#0E272E] disabled:opacity-40 transition-colors cursor-pointer ${FOCUS_RING}`}
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-[#0D6E82]" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-[#0D6E82]" aria-hidden="true" />
            )}
            <span>{copied ? 'Copied' : 'Copy Sanitized'}</span>
          </button>
          <button
            type="button"
            onClick={onExportTxt}
            disabled={!result.sanitizedText}
            aria-label="Export sanitized TXT file"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#F6F8F9] text-xs font-medium text-[#0E272E] disabled:opacity-40 transition-colors cursor-pointer ${FOCUS_RING}`}
          >
            <Download className="w-3.5 h-3.5 text-[#0D6E82]" aria-hidden="true" />
            <span>Export TXT</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            disabled={!result.sanitizedText}
            aria-label="Export sanitized CSV file"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#F6F8F9] text-xs font-medium text-[#0E272E] disabled:opacity-40 transition-colors cursor-pointer ${FOCUS_RING}`}
          >
            <Download className="w-3.5 h-3.5 text-[#0D6E82]" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Compact Category Legend */}
      <div className="px-5 py-2.5 border-b border-[#DCE4E8] bg-[#F6F8F9] flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#52666D]">
        {ALL_CATEGORY_IDS.map((catId) => {
          const meta = PII_CATEGORIES[catId];
          const style = CATEGORY_VISUAL_STYLES[catId];
          return (
            <span key={catId} className="inline-flex items-center gap-1.5">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: style.dotColor }}
                aria-hidden="true"
              />
              <span>{meta.shortLabel}</span>
            </span>
          );
        })}
      </div>

      {!inputText ? (
        <div className="p-12 text-center">
          <p className="text-sm font-semibold text-[#0E272E]">Ready for Local Sanitization</p>
          <p className="mt-1.5 text-xs text-[#52666D] max-w-md mx-auto">
            Paste text above, drop a TXT/CSV file, or load a sample dataset to inspect detected
            PII entities and sanitized output side by side.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onLoadSample(0)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold bg-[#0D6E82] hover:bg-[#095666] text-white cursor-pointer ${FOCUS_RING}`}
            >
              Load TXT Incident Sample
            </button>
            <button
              type="button"
              onClick={() => onLoadSample(1)}
              className={`px-4 py-2 rounded-lg text-xs font-semibold border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#EEF3F5] text-[#0E272E] cursor-pointer ${FOCUS_RING}`}
            >
              Load CSV Onboarding Sample
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE4E8]">
          {/* LEFT PANEL: Original Document */}
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#0E272E]">Original Document</span>
              <span className="text-[11px] font-mono text-[#52666D]">
                Highlighted Detections
              </span>
            </div>
            <div className="rounded-lg bg-[#F6F8F9] border border-[#DCE4E8] p-4 max-h-[460px] overflow-auto">
              <pre className="font-mono text-[13px] leading-6 whitespace-pre-wrap break-words text-[#0E272E]">
                {result.originalSegments.map((seg, idx) =>
                  seg.type === 'pii' && seg.category ? (
                    <span
                      key={seg.matchId ?? idx}
                      title={`${PII_CATEGORIES[seg.category].label} (${seg.validationMethod}) → ${seg.replacement}`}
                      className={`px-1 py-0.5 rounded-sm transition-colors ${CATEGORY_VISUAL_STYLES[seg.category].highlightOriginalClass}`}
                    >
                      {seg.text}
                    </span>
                  ) : (
                    <React.Fragment key={idx}>{seg.text}</React.Fragment>
                  )
                )}
              </pre>
            </div>
          </div>

          {/* RIGHT PANEL: Sanitized Document */}
          <div className="p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-[#0E272E]">Sanitized Document</span>
              <span className="text-[11px] font-mono font-medium text-[#0D6E82]">
                {modeLabel} Output
              </span>
            </div>
            <div className="rounded-lg bg-[#FFFFFF] border border-[#B2DFE7] p-4 max-h-[460px] overflow-auto">
              <pre className="font-mono text-[13px] leading-6 whitespace-pre-wrap break-words text-[#0E272E]">
                {result.sanitizedSegments.map((seg, idx) =>
                  seg.type === 'pii' && seg.category ? (
                    <span
                      key={seg.matchId ?? idx}
                      title={`${PII_CATEGORIES[seg.category].label} · ${seg.validationMethod}`}
                      className={`px-1 py-0.5 rounded-sm font-medium ${CATEGORY_VISUAL_STYLES[seg.category].highlightSanitizedClass}`}
                    >
                      {seg.text}
                    </span>
                  ) : (
                    <React.Fragment key={idx}>{seg.text}</React.Fragment>
                  )
                )}
              </pre>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
