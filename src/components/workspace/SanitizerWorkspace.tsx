import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  EyeOff,
  FileSpreadsheet,
  FileText,
  Layers,
  Loader2,
  Play,
  Shield,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { SAMPLE_DATASETS } from '../../engine/samples';
import {
  ALL_CATEGORY_IDS,
  PII_CATEGORIES,
  PIICategory,
  RedactionMode,
  SanitizationResult,
} from '../../engine/types';
import { AnimatedCounter } from '../AnimatedCounter';
import { CATEGORY_VISUAL_STYLES } from '../categoryStyles';

interface SanitizerWorkspaceProps {
  inputText: string;
  fileName: string;
  isCsv: boolean;
  mode: RedactionMode;
  enabledCategories: Record<PIICategory, boolean>;
  result: SanitizationResult;
  onChangeInput: (text: string, opts?: { fileName?: string; isCsv?: boolean }) => void;
  onChangeMode: (mode: RedactionMode) => void;
  onToggleCategory: (category: PIICategory) => void;
  onAnalyzeDocument: () => void;
  onClearDocument: () => void;
  onExportTxt: () => void;
  onExportCsv: () => void;
  onNotify: (title: string, description?: string) => void;
}

const REDACTION_MODES: Array<{
  id: RedactionMode;
  title: string;
  subtitle: string;
  example: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'FULL_MASK',
    title: 'Full Mask',
    subtitle: 'Replace detected values with [REDACTED].',
    example: '[REDACTED]',
    icon: EyeOff,
  },
  {
    id: 'PARTIAL_MASK',
    title: 'Partial Mask',
    subtitle: 'Preserve limited verification context.',
    example: 'a***@finvault.in · ****-0366',
    icon: Shield,
  },
  {
    id: 'PSEUDONYMIZATION',
    title: 'Pseudonymization',
    subtitle: 'Replace repeated identities with consistent placeholders.',
    example: 'USER_01 · PHONE_01',
    icon: UserCheck,
  },
];

export const SanitizerWorkspace: React.FC<SanitizerWorkspaceProps> = ({
  inputText,
  fileName,
  isCsv,
  mode,
  enabledCategories,
  result,
  onChangeInput,
  onChangeMode,
  onToggleCategory,
  onAnalyzeDocument,
  onClearDocument,
  onExportTxt,
  onExportCsv,
  onNotify,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selectedSampleIdx, setSelectedSampleIdx] = useState(0);

  const handleFileRead = (file: File) => {
    const ext = file.name.toLowerCase();
    if (!ext.endsWith('.txt') && !ext.endsWith('.csv')) {
      onNotify('Unsupported file format', 'Please upload a .txt or .csv document.');
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      onNotify('Unable to read file', 'The selected file could not be read locally in your browser.');
    };
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      const csvMode = ext.endsWith('.csv');
      setCopied(false);
      onChangeInput(content, { fileName: file.name, isCsv: csvMode });
      onNotify('File loaded locally', `${file.name} (${content.length.toLocaleString()} characters)`);
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileRead(file);
  };

  const handleAnalyzeClick = () => {
    if (!inputText.trim()) {
      onNotify('No document content', 'Paste text, upload a file, or load sample data first.');
      return;
    }
    setIsAnalyzing(true);
    setTimeout(() => {
      onAnalyzeDocument();
      setIsAnalyzing(false);
    }, 150);
  };

  const handleLoadSample = (index?: number) => {
    const idx = typeof index === 'number' ? index : selectedSampleIdx;
    const sample = SAMPLE_DATASETS[idx] ?? SAMPLE_DATASETS[0];
    setSelectedSampleIdx((idx + 1) % SAMPLE_DATASETS.length);
    onChangeInput(sample.content, { fileName: sample.fileName, isCsv: sample.isCsv });
    onNotify('Sample dataset loaded', `${sample.label} ready for sanitization.`);
  };

  const handleCopySanitized = async () => {
    if (!result.sanitizedText) return;
    try {
      await navigator.clipboard.writeText(result.sanitizedText);
      setCopied(true);
      onNotify('Sanitized output copied', 'Copied safely to your clipboard.');
      setTimeout(() => setCopied(false), 1600);
    } catch {
      onNotify('Clipboard unavailable', 'Select and copy text directly from the right panel.');
    }
  };

  const lineCount = inputText ? inputText.split(/\r?\n/).length : 0;

  return (
    <div className="space-y-6">
      {/* INPUT & CONTROLS GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Input Editor Panel */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`xl:col-span-7 rounded-xl border bg-[#FFFFFF] flex flex-col shadow-[0_1px_2px_rgba(14,39,46,0.05)] transition-colors ${
            isDragging ? 'border-[#0D6E82] bg-[#E6F4F7]' : 'border-[#DCE4E8]'
          }`}
        >
          {/* Editor Toolbar */}
          <div className="px-5 py-3.5 border-b border-[#DCE4E8] bg-[#EEF3F5] flex flex-wrap items-center justify-between gap-3 rounded-t-xl">
            <div className="flex items-center gap-2.5 min-w-0">
              {isCsv ? (
                <FileSpreadsheet className="w-4 h-4 text-[#0D6E82] shrink-0" />
              ) : (
                <FileText className="w-4 h-4 text-[#0D6E82] shrink-0" />
              )}
              <span className="text-sm font-semibold text-[#0E272E] truncate max-w-[210px]">
                {fileName || 'untitled-document.txt'}
              </span>
              <span className="text-xs font-mono text-[#52666D] tabular-nums whitespace-nowrap">
                · {inputText.length.toLocaleString()} chars · {lineCount.toLocaleString()} lines
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.csv,text/plain,text/csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileRead(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#F6F8F9] text-xs font-medium text-[#0E272E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-[#0D6E82]" />
                <span>Upload TXT / CSV</span>
              </button>
              <button
                type="button"
                onClick={() => handleLoadSample()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#F6F8F9] text-xs font-medium text-[#0E272E] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5 text-[#0D6E82]" />
                <span>Load Sample Data</span>
              </button>
              <button
                type="button"
                onClick={onClearDocument}
                disabled={!inputText}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:border-rose-300 hover:bg-rose-50 text-xs font-medium text-[#52666D] hover:text-rose-700 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Textarea */}
          <div className="relative flex-1 p-4">
            <textarea
              value={inputText}
              onChange={(e) => onChangeInput(e.target.value)}
              placeholder="Paste sensitive logs, customer tickets, or drag and drop a .txt / .csv file here..."
              spellCheck={false}
              aria-label="Document input editor"
              className="w-full h-64 sm:h-72 resize-y rounded-lg bg-[#F6F8F9] border border-[#DCE4E8] focus:border-[#0D6E82] focus:bg-[#FFFFFF] focus:outline-none p-4 font-mono text-[13px] leading-6 text-[#0E272E] placeholder:text-[#52666D]/60 transition-colors"
            />
            {isDragging && (
              <div className="absolute inset-4 rounded-lg bg-[#E6F4F7]/95 border-2 border-dashed border-[#0D6E82] flex flex-col items-center justify-center pointer-events-none">
                <Upload className="w-8 h-8 text-[#0D6E82]" />
                <p className="mt-2 text-sm font-semibold text-[#0E272E]">
                  Drop TXT or CSV file to process locally
                </p>
              </div>
            )}
          </div>

          {/* Bottom Editor Action Bar */}
          <div className="px-5 py-3.5 border-t border-[#DCE4E8] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs text-[#52666D]">
              <span>Format:</span>
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[#EEF3F5] border border-[#DCE4E8]">
                <button
                  type="button"
                  onClick={() => onChangeInput(inputText, { isCsv: false })}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    !isCsv
                      ? 'bg-[#FFFFFF] text-[#0E272E] shadow-xs'
                      : 'text-[#52666D] hover:text-[#0E272E]'
                  }`}
                >
                  Plain Text
                </button>
                <button
                  type="button"
                  onClick={() => onChangeInput(inputText, { isCsv: true })}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    isCsv
                      ? 'bg-[#FFFFFF] text-[#0E272E] shadow-xs'
                      : 'text-[#52666D] hover:text-[#0E272E]'
                  }`}
                >
                  CSV Mode
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAnalyzeClick}
              disabled={isAnalyzing}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[#0D6E82] hover:bg-[#095666] text-white transition-colors cursor-pointer disabled:opacity-60 shadow-[0_1px_2px_rgba(14,39,46,0.08)]"
            >
              {isAnalyzing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Play className="w-4 h-4" />
              )}
              <span>{isAnalyzing ? 'Analyzing...' : 'Analyze & Record'}</span>
            </button>
          </div>
        </div>

        {/* Redaction Mode & Category Controls Panel */}
        <div className="xl:col-span-5 space-y-5">
          {/* 3 Redaction Mode Cards */}
          <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
            <h2 className="text-sm font-semibold text-[#0E272E] mb-3.5">
              Redaction Strategy
            </h2>
            <div className="space-y-2.5">
              {REDACTION_MODES.map((m) => {
                const selected = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeMode(m.id)}
                    className={`w-full text-left rounded-lg p-3.5 border transition-colors cursor-pointer flex items-start gap-3.5 ${
                      selected
                        ? 'bg-[#E6F4F7] border-[#0D6E82]'
                        : 'bg-[#F6F8F9] border-[#DCE4E8] hover:border-[#B2DFE7]'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 border ${
                        selected
                          ? 'bg-[#0D6E82] border-[#0D6E82] text-white'
                          : 'bg-[#FFFFFF] border-[#DCE4E8] text-[#52666D]'
                      }`}
                    >
                      <m.icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[#0E272E]">{m.title}</span>
                        <span className="font-mono text-[11px] text-[#52666D] truncate">
                          {m.example}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#52666D]">{m.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6 PII Category Toggles */}
          <div className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-5 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-sm font-semibold text-[#0E272E]">PII Categories</h2>
              <span className="text-xs font-mono text-[#52666D] tabular-nums">
                {ALL_CATEGORY_IDS.filter((c) => enabledCategories[c]).length}/6 active
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {ALL_CATEGORY_IDS.map((catId) => {
                const meta = PII_CATEGORIES[catId];
                const style = CATEGORY_VISUAL_STYLES[catId];
                const enabled = enabledCategories[catId];
                const count = result.categoryCounts[catId];

                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => onToggleCategory(catId)}
                    aria-pressed={enabled}
                    className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      enabled
                        ? 'bg-[#FFFFFF] border-[#0D6E82] text-[#0E272E]'
                        : 'bg-[#F6F8F9] border-[#DCE4E8] text-[#52666D]/60 hover:text-[#52666D]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: enabled ? style.dotColor : '#CBD6DC',
                        }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-medium truncate">{meta.shortLabel}</span>
                    </div>
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#0E272E]">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* LIVE SIDE-BY-SIDE COMPARISON */}
      <section className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(14,39,46,0.05)] overflow-hidden">
        {/* Comparison Header */}
        <div className="px-5 py-4 border-b border-[#DCE4E8] bg-[#EEF3F5] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="text-sm sm:text-base font-semibold text-[#0E272E]">
              Live Side-by-Side Comparison
            </h2>
            <div className="flex items-center gap-3 text-xs text-[#52666D]">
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
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopySanitized}
              disabled={!result.sanitizedText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#F6F8F9] text-xs font-medium text-[#0E272E] disabled:opacity-40 transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[#0D6E82]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#0D6E82]" />
              )}
              <span>{copied ? 'Copied' : 'Copy Sanitized'}</span>
            </button>
            <button
              type="button"
              onClick={onExportTxt}
              disabled={!result.sanitizedText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#F6F8F9] text-xs font-medium text-[#0E272E] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#0D6E82]" />
              <span>Export TXT</span>
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              disabled={!result.sanitizedText}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#F6F8F9] text-xs font-medium text-[#0E272E] disabled:opacity-40 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#0D6E82]" />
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
                onClick={() => handleLoadSample(0)}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#0D6E82] hover:bg-[#095666] text-white cursor-pointer"
              >
                Load TXT Incident Sample
              </button>
              <button
                type="button"
                onClick={() => handleLoadSample(1)}
                className="px-4 py-2 rounded-lg text-xs font-semibold border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#EEF3F5] text-[#0E272E] cursor-pointer"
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
                  {mode === 'FULL_MASK'
                    ? 'Full Mask Output'
                    : mode === 'PARTIAL_MASK'
                    ? 'Partial Mask Output'
                    : 'Pseudonymized Output'}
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
    </div>
  );
};
