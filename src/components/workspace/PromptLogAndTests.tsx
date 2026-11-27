import React, { useEffect, useState } from 'react';
import { CheckCircle2, Play, ShieldAlert, Terminal, XCircle } from 'lucide-react';
import { runAllVerificationTests, VerificationTestCase } from '../../engine/testSuite';
import { SessionLogEntry } from '../../engine/types';

interface PromptLogAndTestsProps {
  sessionLogs: SessionLogEntry[];
  onRecordVerificationRun: (passedCount: number, totalCount: number) => void;
}

export const PromptLogAndTests: React.FC<PromptLogAndTestsProps> = ({
  sessionLogs,
  onRecordVerificationRun,
}) => {
  const [testResults, setTestResults] = useState<VerificationTestCase[]>([]);

  useEffect(() => {
    setTestResults(runAllVerificationTests());
  }, []);

  const handleRunTests = () => {
    const results = runAllVerificationTests();
    setTestResults(results);
    const passed = results.filter((r) => r.passed).length;
    onRecordVerificationRun(passed, results.length);
  };

  const passedCount = testResults.filter((t) => t.passed).length;

  return (
    <div className="space-y-6">
      {/* Engine Verification Suite */}
      <section className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(14,39,46,0.05)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE4E8] bg-[#EEF3F5] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#0E272E]">
              Client-Side Engine Verification Suite
            </h2>
            <p className="text-xs text-[#52666D] mt-0.5">
              Deterministic unit tests validating Luhn, Verhoeff, IPv4/IPv6, PAN, CSV preservation,
              and zero-PII audit invariants.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span
              aria-live="polite"
              className="font-mono text-xs font-semibold text-[#0E272E] tabular-nums"
            >
              {passedCount}/{testResults.length} Passing
            </span>
            <button
              type="button"
              onClick={handleRunTests}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#0D6E82] hover:bg-[#095666] text-white transition-colors cursor-pointer shadow-[0_1px_2px_rgba(14,39,46,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Run All Verification Tests</span>
            </button>
          </div>
        </div>

        <div className="divide-y divide-[#DCE4E8]">
          {testResults.map((tc) => (
            <div
              key={tc.id}
              className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F6F8F9] transition-colors"
            >
              <div className="flex items-start gap-3">
                {tc.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-[#0E272E]">{tc.name}</span>
                    <span className="text-[11px] text-[#52666D]">· {tc.category}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#52666D]">{tc.detail}</p>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 pl-7 sm:pl-0">
                <span className="font-mono text-xs text-[#52666D] tabular-nums">
                  {tc.durationMs} ms
                </span>
                <span
                  className={`font-mono text-xs font-semibold ${
                    tc.passed ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {tc.passed ? 'PASS' : 'FAIL'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Non-Sensitive Session Event Log */}
      <section className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(14,39,46,0.05)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE4E8] bg-[#EEF3F5] flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Terminal className="w-4 h-4 text-[#0D6E82]" />
            <div>
              <h2 className="text-base font-semibold text-[#0E272E]">
                Session Processing &amp; Policy Log
              </h2>
              <p className="text-xs text-[#52666D] mt-0.5">
                Metadata-only operational trace. Sensitive input text is never logged.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs text-[#52666D] tabular-nums">
            {sessionLogs.length} events
          </span>
        </div>

        {sessionLogs.length === 0 ? (
          <div className="p-8 text-center">
            <ShieldAlert className="w-6 h-6 text-[#52666D] mx-auto" />
            <p className="mt-2 text-xs text-[#52666D]">
              No session events logged yet. Run an analysis, export, or verification run to record
              non-sensitive operational metadata.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#DCE4E8] max-h-80 overflow-y-auto">
            {sessionLogs.map((log) => (
              <div
                key={log.id}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[#F6F8F9]"
              >
                <div className="flex items-start sm:items-center gap-3 min-w-0">
                  <span className="font-mono text-[11px] font-semibold text-[#0D6E82] shrink-0">
                    {log.eventType}
                  </span>
                  <div className="min-w-0">
                    <span className="font-medium text-[#0E272E]">{log.summary}</span>
                    <span className="text-[#52666D] ml-2">{log.details}</span>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[#52666D] tabular-nums shrink-0">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
