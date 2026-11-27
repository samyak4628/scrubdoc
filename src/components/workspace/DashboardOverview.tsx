import React from 'react';
import {
  ArrowRight,
  BarChart3,
  FileSearch,
  FileText,
  FlaskConical,
  ShieldCheck,
} from 'lucide-react';
import {
  ActivityMetadataEntry,
  getRedactionModeLabel,
  PII_CATEGORIES,
  SanitizationResult,
} from '../../engine/types';
import { AnimatedCounter } from '../AnimatedCounter';
import { WorkspaceTab } from './WorkspaceLayout';

interface DashboardOverviewProps {
  sessionActivities: ActivityMetadataEntry[];
  latestResult: SanitizationResult | null;
  onNavigate: (tab: WorkspaceTab) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  sessionActivities,
  latestResult,
  onNavigate,
}) => {
  const totalSessionDetections = sessionActivities.reduce(
    (sum, item) => sum + item.totalDetections,
    0
  );
  const totalUniqueValues = sessionActivities.reduce(
    (sum, item) => sum + item.uniqueSensitiveValues,
    0
  );
  const documentsProcessed = sessionActivities.length;
  const completionStatus = documentsProcessed > 0 ? '100% Sanitized' : 'Ready';

  return (
    <div className="space-y-6">
      {/* Workspace Intro Banner */}
      <section className="rounded-2xl border border-[#DCE4E8] bg-[#FFFFFF] p-6 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-medium tracking-tight text-[#0E272E]">
              Welcome to your <span className="italic font-normal">Privacy Workspace.</span>
            </h2>
            <p className="mt-1.5 text-sm text-[#52666D]">
              Your sensitive data, protected locally inside your browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('sanitizer')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium bg-[#0E272E] hover:bg-[#0D6E82] text-white transition-colors cursor-pointer shadow-[0_2px_8px_rgba(14,39,46,0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
            >
              <span>Sanitize Document</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tests')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#EEF3F5] text-[#0E272E] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
            >
              <FlaskConical className="w-4 h-4 text-[#0D6E82]" aria-hidden="true" />
              <span>Run Engine Tests</span>
            </button>
          </div>
        </div>
      </section>

      {/* Real Session Metrics Grid */}
      <section aria-label="Session Processing Statistics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
          <p className="text-xs font-medium text-[#52666D]">Total Detections (Session)</p>
          <div className="mt-2 text-3xl font-bold text-[#0E272E]">
            <AnimatedCounter value={totalSessionDetections} />
          </div>
          <p className="mt-1.5 text-xs text-[#52666D]">
            Derived from analyzed documents only
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
          <p className="text-xs font-medium text-[#52666D]">Unique Sensitive Values</p>
          <div className="mt-2 text-3xl font-bold text-[#0E272E]">
            <AnimatedCounter value={totalUniqueValues} />
          </div>
          <p className="mt-1.5 text-xs text-[#52666D]">
            Deduplicated per document scan
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
          <p className="text-xs font-medium text-[#52666D]">Documents Processed</p>
          <div className="mt-2 text-3xl font-bold text-[#0E272E]">
            <AnimatedCounter value={documentsProcessed} />
          </div>
          <p className="mt-1.5 text-xs text-[#52666D]">
            In active browser session
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
          <p className="text-xs font-medium text-[#52666D]">Redaction Completion Status</p>
          <div className="mt-2 flex items-center gap-2 text-2xl font-bold text-[#0D6E82]">
            <ShieldCheck className="w-5 h-5 text-[#0D6E82] shrink-0" />
            <span>{completionStatus}</span>
          </div>
          <p className="mt-1.5 text-xs text-[#52666D]">
            {latestResult
              ? `Last scan took ${latestResult.processingTimeMs} ms locally`
              : 'Awaiting first document analysis'}
          </p>
        </div>
      </section>

      {/* Recent Non-Sensitive Activity + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(14,39,46,0.05)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE4E8] flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-[#0E272E]">
                Recent Activity Metadata
              </h3>
              <p className="text-xs text-[#52666D] mt-0.5">
                Records non-sensitive counts only. Original document contents are never stored.
              </p>
            </div>
            {sessionActivities.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('audit')}
                className="text-xs font-semibold text-[#0D6E82] hover:text-[#095666] cursor-pointer whitespace-nowrap rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
              >
                View Audit →
              </button>
            )}
          </div>

          {sessionActivities.length === 0 ? (
            <div className="p-10 text-center">
              <div className="w-11 h-11 rounded-lg bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center mx-auto">
                <FileText className="w-5 h-5 text-[#0D6E82]" aria-hidden="true" />
              </div>
              <p className="mt-4 text-sm font-semibold text-[#0E272E]">
                No documents analyzed in this session yet
              </p>
              <p className="mt-1.5 text-xs text-[#52666D] max-w-sm mx-auto leading-relaxed">
                Open the Sanitizer to paste text, drop a TXT/CSV file, or test with sample data.
                All statistics on this dashboard update from real engine scans.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('sanitizer')}
                className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0D6E82] hover:bg-[#095666] text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
              >
                <span>Open Sanitizer</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-[#DCE4E8] text-xs text-[#52666D] bg-[#EEF3F5]">
                    <th className="py-3 px-5 font-semibold">Document</th>
                    <th className="py-3 px-4 font-semibold">Mode</th>
                    <th className="py-3 px-4 font-semibold">Categories</th>
                    <th className="py-3 px-4 font-semibold text-right">Detections</th>
                    <th className="py-3 px-5 font-semibold text-right">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE4E8]">
                  {sessionActivities.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F6F8F9] transition-colors">
                      <td className="py-3 px-5">
                        <div className="font-medium text-[#0E272E] truncate max-w-[180px]">
                          {entry.fileName}
                        </div>
                        <div className="text-[11px] text-[#52666D] font-mono tabular-nums">
                          {entry.format.toUpperCase()} · {entry.characterCount.toLocaleString()} chars
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#0E272E]">
                        {getRedactionModeLabel(entry.mode)}
                      </td>
                      <td className="py-3 px-4">
                        {entry.categoriesDetected.length > 0 ? (
                          <span className="text-xs text-[#52666D]">
                            {entry.categoriesDetected
                              .map((c) => PII_CATEGORIES[c].shortLabel)
                              .join(' · ')}
                          </span>
                        ) : (
                          <span className="text-xs text-[#52666D]">None detected</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-[#0E272E] tabular-nums">
                        {entry.totalDetections}
                      </td>
                      <td className="py-3 px-5 text-right font-mono text-xs text-[#52666D] tabular-nums">
                        {new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Quick Navigation Panel */}
        <section aria-label="Quick navigation" className="lg:col-span-4 space-y-4">
          <button
            type="button"
            onClick={() => onNavigate('sanitizer')}
            className="w-full text-left rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] hover:border-[#0D6E82] p-5 transition-colors cursor-pointer group shadow-[0_1px_2px_rgba(14,39,46,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center">
                <FileSearch className="w-4 h-4 text-[#0D6E82]" aria-hidden="true" />
              </div>
              <ArrowRight className="w-4 h-4 text-[#52666D] group-hover:text-[#0D6E82] transition-colors" aria-hidden="true" />
            </div>
            <h3 className="mt-3.5 text-sm font-semibold text-[#0E272E]">
              Interactive Document Sanitizer
            </h3>
            <p className="mt-1 text-xs text-[#52666D] leading-relaxed">
              Analyze plain text or structured CSV spreadsheets side by side.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="w-full text-left rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] hover:border-[#0D6E82] p-5 transition-colors cursor-pointer group shadow-[0_1px_2px_rgba(14,39,46,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center">
                <BarChart3 className="w-4 h-4 text-[#0D6E82]" aria-hidden="true" />
              </div>
              <ArrowRight className="w-4 h-4 text-[#52666D] group-hover:text-[#0D6E82] transition-colors" aria-hidden="true" />
            </div>
            <h3 className="mt-3.5 text-sm font-semibold text-[#0E272E]">
              Audit &amp; Compliance Exports
            </h3>
            <p className="mt-1 text-xs text-[#52666D] leading-relaxed">
              Inspect category distribution charts and export TXT, CSV, or zero-PII JSON audits.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('tests')}
            className="w-full text-left rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] hover:border-[#0D6E82] p-5 transition-colors cursor-pointer group shadow-[0_1px_2px_rgba(14,39,46,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
          >
            <div className="flex items-center justify-between">
              <div className="w-9 h-9 rounded-lg bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center">
                <FlaskConical className="w-4 h-4 text-[#0D6E82]" aria-hidden="true" />
              </div>
              <ArrowRight className="w-4 h-4 text-[#52666D] group-hover:text-[#0D6E82] transition-colors" aria-hidden="true" />
            </div>
            <h3 className="mt-3.5 text-sm font-semibold text-[#0E272E]">
              Verification Suite
            </h3>
            <p className="mt-1 text-xs text-[#52666D] leading-relaxed">
              Execute deterministic tests for Luhn, Verhoeff, IPv4/IPv6, PAN, and audit invariants.
            </p>
          </button>
        </section>
      </div>
    </div>
  );
};
