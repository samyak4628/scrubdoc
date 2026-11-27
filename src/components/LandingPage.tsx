import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Eye,
  FileCode2,
  FileSpreadsheet,
  Lock,
  Menu,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { sanitizeDocument } from '../engine/piiEngine';
import {
  ALL_CATEGORY_IDS,
  getRedactionModeLabel,
  PII_CATEGORIES,
  PIICategory,
  RedactionMode,
} from '../engine/types';
import { CATEGORY_VISUAL_STYLES } from './categoryStyles';
import { ScrubDocLogo } from './ScrubDocLogo';

interface LandingPageProps {
  onEnterWorkspace: (initialTab?: 'dashboard' | 'sanitizer' | 'audit' | 'tests' | 'settings') => void;
}

const LANDING_NAV_ITEMS: ReadonlyArray<{ label: string; id: string }> = [
  { label: 'Features', id: 'features' },
  { label: 'How it works', id: 'how-it-works' },
  { label: 'Security', id: 'security' },
  { label: 'Documentation', id: 'documentation' },
];

const PREVIEW_SAMPLE_TEXT = `Incident #409 — Account Escalation
Reporter: Ananya Rao (ananya.rao@finvault.in)
Contact: +91 98765 43210 | PAN: ABCPD1234F
Card: 4532-0151-1283-0366 | Node: 103.24.58.19
Follow-up sent to ananya.rao@finvault.in.`;

const PREVIEW_ENABLED: Record<PIICategory, boolean> = {
  EMAIL: true,
  INDIAN_PHONE: true,
  IP_ADDRESS: true,
  PAN: true,
  AADHAAR: true,
  CREDIT_CARD: true,
};

export const LandingPage: React.FC<LandingPageProps> = ({ onEnterWorkspace }) => {
  const [previewMode, setPreviewMode] = useState<RedactionMode>('PSEUDONYMIZATION');
  const [activeNav, setActiveNav] = useState<string>('features');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const previewResult = useMemo(
    () => sanitizeDocument(PREVIEW_SAMPLE_TEXT, previewMode, PREVIEW_ENABLED),
    [previewMode]
  );

  const scrollToSection = (id: string) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#0E272E] overflow-x-clip">
      {/* Top Bar: Logo left, Segmented Pill Nav center, Pill CTA right */}
      <header className="sticky top-0 z-40 bg-[#F7F7F5]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-20 flex items-center justify-between gap-8">
          {/* Left: Brand */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('home');
            }}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] rounded-md"
          >
            <ScrubDocLogo />
          </a>

          {/* Center: Clean Floating Pill Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1 p-1 rounded-full bg-[#EFEFED]/90 border border-[#E2E6E8]"
          >
            {LANDING_NAV_ITEMS.map((item) => {
              const isSelected = activeNav === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isSelected ? 'location' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(item.id);
                  }}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] ${
                    isSelected
                      ? 'bg-[#FFFFFF] text-[#0E272E] shadow-[0_1px_3px_rgba(14,39,46,0.08)]'
                      : 'text-[#52666D] hover:text-[#0E272E]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Right: Pill Primary Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onEnterWorkspace('dashboard')}
              className="hidden sm:inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold bg-[#0E272E] hover:bg-[#0D6E82] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_2px_6px_rgba(14,39,46,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
            >
              <span>Open workspace</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden p-2 rounded-full border border-[#DCE4E8] bg-[#FFFFFF] text-[#0E272E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-[#DCE4E8] bg-[#FFFFFF] px-6 py-4 space-y-2"
          >
            {LANDING_NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="block w-full text-left py-2 text-sm font-medium text-[#52666D] hover:text-[#0E272E] rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onEnterWorkspace('dashboard');
              }}
              className="w-full mt-2 px-5 py-2.5 rounded-full text-sm font-semibold bg-[#0E272E] text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
            >
              Open workspace
            </button>
          </nav>
        )}
      </header>

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
      {/* HERO SECTION (Editorial Centered Serif + Orbital Frosted Cards) */}
      <section id="home" className="relative pt-8 pb-16 lg:pt-12 lg:pb-20 px-6">
        <div className="max-w-6xl mx-auto relative">
          {/* Upper-Right Circular Stamp Emblem (matches reference composition) */}
          <div
            className="hidden lg:flex absolute right-4 top-6 w-20 h-20 items-center justify-center select-none pointer-events-none"
            aria-hidden="true"
          >
            <svg viewBox="0 0 100 100" className="w-full h-full">
              <defs>
                <path
                  id="scrubdoc-stamp-circle"
                  d="M 50, 50 m -34, 0 a 34,34 0 1,1 68,0 a 34,34 0 1,1 -68,0"
                />
              </defs>
              <text
                fill="#52666D"
                fontSize="8.2"
                fontWeight="600"
                letterSpacing="2.1"
              >
                <textPath href="#scrubdoc-stamp-circle" startOffset="0%">
                  100% LOCAL · CLIENT SIDE ·
                </textPath>
              </text>
              <path
                d="M50 38L52.6 47.4L62 50L52.6 52.6L50 62L47.4 52.6L38 50L47.4 47.4L50 38Z"
                fill="#0E272E"
              />
              <circle cx="50" cy="50" r="2.2" fill="#F5B749" />
            </svg>
          </div>

          {/* Centered Editorial Headline & CTAs */}
          <div className="max-w-2xl mx-auto text-center relative z-10">
            <h1
              className="font-editorial text-[#0E272E] tracking-[-0.02em] leading-[1.03]"
              style={{ fontSize: 'clamp(2.75rem, 5.2vw, 4.35rem)', textWrap: 'balance' }}
            >
              <span className="block font-medium">Cleaner documents</span>
              <span className="block italic font-normal mt-0.5">for safer sharing.</span>
            </h1>

            <p className="mt-5 text-sm sm:text-base text-[#52666D] max-w-md mx-auto leading-relaxed">
              ScrubDoc helps you detect, mask, and pseudonymize sensitive PII directly in your
              browser — keeping private records completely local.
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => onEnterWorkspace('sanitizer')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-medium bg-[#0E272E] hover:bg-[#0D6E82] text-white transition-colors cursor-pointer whitespace-nowrap shadow-[0_8px_20px_rgba(14,39,46,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
              >
                <span>Start sanitizing</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('live-preview')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-medium bg-[#FFFFFF] border border-[#E2E6E8] hover:border-[#0D6E82]/50 text-[#0E272E] transition-colors cursor-pointer whitespace-nowrap shadow-[0_2px_6px_rgba(14,39,46,0.04)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
              >
                <Eye className="w-3.5 h-3.5 text-[#0D6E82]" aria-hidden="true" />
                <span>Live preview</span>
              </button>
            </div>
          </div>

          {/* Orbital Showcase Composition (Curved Connectors + Tilted Side Cards + Frosted Central Cluster) */}
          <div className="relative mt-8 lg:mt-4 min-h-[370px] sm:min-h-[410px] flex items-center justify-center">
            {/* Delicate Curved Connector Arcs */}
            <svg
              viewBox="0 0 1100 380"
              fill="none"
              className="hidden md:block pointer-events-none absolute inset-0 w-full h-full"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                d="M 140 85 C 165 280, 355 315, 520 265"
                stroke="#DCE2E5"
                strokeWidth="1.2"
              />
              <path
                d="M 960 110 C 930 290, 745 315, 580 265"
                stroke="#DCE2E5"
                strokeWidth="1.2"
              />
            </svg>

            {/* Left Tilted Floating Card */}
            <div className="hidden md:block absolute left-3 lg:left-10 top-6 z-20 -rotate-3 w-[195px] rounded-2xl bg-[#FFFFFF] border border-[#E6EAEB] p-4 shadow-[0_14px_34px_rgba(14,39,46,0.07)]">
              <div className="w-7 h-7 rounded-lg bg-[#F4F6F6] border border-[#E6EAEB] flex items-center justify-center mb-3">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#0E272E]" />
              </div>
              <p className="text-sm font-semibold text-[#0E272E] leading-snug">
                Turn raw logs into safe data.
              </p>
              <p className="mt-1.5 text-[11px] text-[#52666D] leading-relaxed">
                Detect emails, PAN, Aadhaar, cards &amp; IPs.
              </p>
            </div>

            {/* Right Tilted Floating Card */}
            <div className="hidden md:block absolute right-3 lg:right-10 top-12 z-20 rotate-3 w-[205px] rounded-2xl bg-[#FFFFFF] border border-[#E6EAEB] p-4 shadow-[0_14px_34px_rgba(14,39,46,0.07)]">
              <div className="flex items-center -space-x-1.5 mb-3">
                {(['EMAIL', 'PAN', 'AADHAAR'] as PIICategory[]).map((cat) => (
                  <span
                    key={cat}
                    className="w-6 h-6 rounded-full border-2 border-[#FFFFFF] flex items-center justify-center text-[9px] font-bold text-white"
                    style={{ backgroundColor: CATEGORY_VISUAL_STYLES[cat].dotColor }}
                  >
                    {PII_CATEGORIES[cat].shortLabel[0]}
                  </span>
                ))}
                <span className="w-6 h-6 rounded-full border-2 border-[#FFFFFF] bg-[#EEF3F5] text-[#0E272E] flex items-center justify-center text-[10px] font-semibold">
                  +3
                </span>
              </div>
              <p className="text-sm font-semibold text-[#0E272E] leading-snug">
                Sanitize, anytime, anywhere.
              </p>
              <p className="mt-1.5 text-[11px] text-[#52666D] leading-relaxed">
                100% browser-side across TXT and CSV.
              </p>
            </div>

            {/* Central Orbital Glass-Card Monolith */}
            <div className="relative z-10 w-full max-w-[600px] h-[340px] flex items-center justify-center">
              {/* Background Monochrome Slate Cards for Orbital Depth */}
              <div
                className="hidden sm:block absolute left-6 top-20 w-40 h-28 rounded-2xl bg-gradient-to-br from-[#23383F] to-[#0E272E] -rotate-12 opacity-90 shadow-lg p-3.5 border border-white/20"
                aria-hidden="true"
              >
                <div className="w-10 h-1.5 rounded-full bg-white/30 mb-2" />
                <div className="w-24 h-1.5 rounded-full bg-white/15 mb-1.5" />
                <div className="w-16 h-1.5 rounded-full bg-white/15" />
              </div>

              <div
                className="hidden sm:block absolute right-6 top-24 w-40 h-28 rounded-2xl bg-gradient-to-br from-[#1C3239] to-[#0B1F25] rotate-12 opacity-90 shadow-lg p-3.5 border border-white/20"
                aria-hidden="true"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="w-2 h-2 rounded-full bg-[#F5B749]" />
                  <span className="text-[9px] font-mono text-white/50">AUDIT.JSON</span>
                </div>
                <div className="w-20 h-1.5 rounded-full bg-white/25 mb-1.5" />
                <div className="w-14 h-1.5 rounded-full bg-white/15" />
              </div>

              {/* Central Vertical Monochrome Document-Shield Core */}
              <div className="relative w-52 h-64 rounded-3xl bg-gradient-to-b from-[#173A43] via-[#0E272E] to-[#091A1F] shadow-[0_24px_60px_rgba(14,39,46,0.22)] border border-white/15 flex flex-col items-center justify-center p-6 text-center">
                <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mb-3">
                  <ShieldCheck className="w-7 h-7 text-[#B2DFE7]" />
                </div>
                <p className="text-xs font-mono tracking-wider text-[#B2DFE7]">CLIENT SANDBOX</p>
                <p className="mt-1.5 text-sm font-medium text-white">Zero Server Uploads</p>
                <div className="mt-4 w-full space-y-1.5 opacity-60">
                  <div className="h-1.5 rounded-full bg-white/30 w-4/5 mx-auto" />
                  <div className="h-1.5 rounded-full bg-white/20 w-3/5 mx-auto" />
                </div>
              </div>

              {/* Frosted Glass Orbital Card 1 (Top-Left) */}
              <div className="absolute left-2 sm:left-14 top-7 sm:top-6 w-44 sm:w-48 rounded-2xl bg-white/85 backdrop-blur-md border border-white p-3.5 shadow-[0_12px_28px_rgba(14,39,46,0.10)] -rotate-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center shrink-0">
                    <Sparkles className="w-3.5 h-3.5 text-[#0D6E82]" />
                  </div>
                  <span className="text-xs font-semibold text-[#0E272E]">Detect</span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#52666D] pl-8">
                  Luhn &amp; Verhoeff verified
                </p>
              </div>

              {/* Frosted Glass Orbital Card 2 (Bottom-Left) */}
              <div className="absolute left-4 sm:left-16 bottom-6 w-44 sm:w-48 rounded-2xl bg-white/90 backdrop-blur-md border border-white p-3.5 shadow-[0_12px_28px_rgba(14,39,46,0.10)] -rotate-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-[#EEF2FF] border border-[#C7D2FE] flex items-center justify-center shrink-0">
                    <Lock className="w-3.5 h-3.5 text-[#4F46E5]" />
                  </div>
                  <span className="text-xs font-semibold text-[#0E272E]">Mask</span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#52666D] pl-8">
                  Full, partial &amp; aliases
                </p>
              </div>

              {/* Frosted Glass Orbital Card 3 (Middle-Right) */}
              <div className="absolute right-2 sm:right-12 top-24 sm:top-24 w-44 sm:w-48 rounded-2xl bg-white/88 backdrop-blur-md border border-white p-3.5 shadow-[0_12px_28px_rgba(14,39,46,0.10)] rotate-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 rounded-md bg-[#FEF7E6] border border-[#FDE68A] flex items-center justify-center shrink-0">
                    <FileCode2 className="w-3.5 h-3.5 text-[#D97706]" />
                  </div>
                  <span className="text-xs font-semibold text-[#0E272E]">Audit</span>
                </div>
                <p className="mt-1.5 text-[11px] text-[#52666D] pl-8">
                  Zero-PII JSON exports
                </p>
              </div>
            </div>

            {/* Bottom-Left Editorial Footnote */}
            <div className="hidden lg:block absolute left-2 bottom-2 max-w-[200px]">
              <div className="w-6 h-px bg-[#C5CFD4] mb-3" />
              <p className="text-xs text-[#52666D] leading-relaxed">
                Verified client-side with Luhn &amp; Verhoeff algorithms.
              </p>
              <div className="mt-2.5 flex items-center -space-x-1.5">
                {(['EMAIL', 'INDIAN_PHONE', 'IP_ADDRESS', 'CREDIT_CARD'] as PIICategory[]).map(
                  (cat) => (
                    <span
                      key={cat}
                      className="w-6 h-6 rounded-full border-2 border-[#F7F7F5] flex items-center justify-center text-[9px] font-mono font-bold text-white"
                      style={{ backgroundColor: CATEGORY_VISUAL_STYLES[cat].dotColor }}
                    >
                      {PII_CATEGORIES[cat].shortLabel[0]}
                    </span>
                  )
                )}
                <span className="w-6 h-6 rounded-full border-2 border-[#F7F7F5] bg-[#FFFFFF] text-[#0E272E] flex items-center justify-center text-[10px] font-semibold">
                  +2
                </span>
              </div>
            </div>

            {/* Bottom-Right Editorial Footnote */}
            <div className="hidden lg:block absolute right-2 bottom-2 text-left">
              <svg viewBox="0 0 20 20" className="w-4 h-4 mb-2" aria-hidden="true">
                <path
                  d="M10 1L12.1 7.9L19 10L12.1 12.1L10 19L7.9 12.1L1 10L7.9 7.9L10 1Z"
                  fill="#0E272E"
                />
              </svg>
              <div className="w-6 h-px bg-[#C5CFD4] mb-2.5" />
              <p className="text-xs text-[#52666D] leading-relaxed">
                Less exposure.
                <br />
                More privacy.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* LIVE INTERACTIVE WORKSPACE PREVIEW */}
      <section id="live-preview" className="pb-20 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="rounded-2xl border border-[#DCE4E8] bg-[#FFFFFF] shadow-[0_8px_30px_rgba(14,39,46,0.05)] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#DCE4E8] bg-[#EEF3F5]/80 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="text-xs font-semibold text-[#0E272E]">
                  ScrubDoc Interactive Sanitizer
                </span>
                <span className="text-xs text-[#52666D]">· Live Browser Engine</span>
              </div>

              <div
                role="tablist"
                aria-label="Redaction preview strategy"
                className="flex items-center gap-1 p-1 rounded-full bg-[#FFFFFF] border border-[#DCE4E8]"
              >
                {(
                  [
                    { id: 'FULL_MASK', label: 'Full Mask' },
                    { id: 'PARTIAL_MASK', label: 'Partial Mask' },
                    { id: 'PSEUDONYMIZATION', label: 'Pseudonymize' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={previewMode === m.id}
                    onClick={() => setPreviewMode(m.id)}
                    className={`px-3.5 py-1 rounded-full text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] ${
                      previewMode === m.id
                        ? 'bg-[#0E272E] text-white'
                        : 'text-[#52666D] hover:text-[#0E272E]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-live="polite">
                <div className="rounded-xl bg-[#F7F7F5] border border-[#DCE4E8] px-4 py-3">
                  <p className="text-xs text-[#52666D]">Detections Found</p>
                  <p className="text-xl font-bold text-[#0E272E] mt-1 tabular-nums">
                    {previewResult.totalDetections}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F7F5] border border-[#DCE4E8] px-4 py-3">
                  <p className="text-xs text-[#52666D]">Privacy Protection</p>
                  <p className="text-xl font-bold text-[#0D6E82] mt-1 tabular-nums">
                    {previewResult.completionRate}% Local
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F7F5] border border-[#DCE4E8] px-4 py-3">
                  <p className="text-xs text-[#52666D]">Unique Values</p>
                  <p className="text-xl font-bold text-[#0E272E] mt-1 tabular-nums">
                    {previewResult.uniqueSensitiveValues}
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F7F5] border border-[#DCE4E8] px-4 py-3">
                  <p className="text-xs text-[#52666D]">Active Strategy</p>
                  <p className="text-sm font-semibold text-[#0E272E] mt-2 truncate">
                    {getRedactionModeLabel(previewMode)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {ALL_CATEGORY_IDS.map((catId) => {
                  const meta = PII_CATEGORIES[catId];
                  const style = CATEGORY_VISUAL_STYLES[catId];
                  const count = previewResult.categoryCounts[catId];
                  return (
                    <span
                      key={catId}
                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7F7F5] border border-[#DCE4E8] text-xs text-[#52666D]"
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: style.dotColor }}
                        aria-hidden="true"
                      />
                      <span>{meta.shortLabel}</span>
                      <span className="font-mono font-semibold text-[#0E272E] tabular-nums">
                        {count}
                      </span>
                    </span>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border border-[#DCE4E8] bg-[#F7F7F5] p-4">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#DCE4E8]">
                    <span className="text-xs font-semibold text-[#0E272E]">Original Document</span>
                    <span className="text-[11px] font-mono text-[#52666D]">Raw Input</span>
                  </div>
                  <pre className="font-mono text-xs leading-6 whitespace-pre-wrap break-words text-[#0E272E]">
                    {previewResult.originalSegments.map((seg, i) =>
                      seg.type === 'pii' && seg.category ? (
                        <span
                          key={i}
                          className={`px-1 py-0.5 rounded-sm ${CATEGORY_VISUAL_STYLES[seg.category].highlightOriginalClass}`}
                        >
                          {seg.text}
                        </span>
                      ) : (
                        <React.Fragment key={i}>{seg.text}</React.Fragment>
                      )
                    )}
                  </pre>
                </div>

                <div className="rounded-xl border border-[#B2DFE7] bg-[#FFFFFF] p-4">
                  <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#DCE4E8]">
                    <span className="text-xs font-semibold text-[#0E272E]">Sanitized Output</span>
                    <span className="text-[11px] font-mono font-medium text-[#0D6E82]">
                      Ready to Share
                    </span>
                  </div>
                  <pre className="font-mono text-xs leading-6 whitespace-pre-wrap break-words text-[#0E272E]">
                    {previewResult.sanitizedSegments.map((seg, i) =>
                      seg.type === 'pii' && seg.category ? (
                        <span
                          key={i}
                          className={`px-1 py-0.5 rounded-sm font-medium ${CATEGORY_VISUAL_STYLES[seg.category].highlightSanitizedClass}`}
                        >
                          {seg.text}
                        </span>
                      ) : (
                        <React.Fragment key={i}>{seg.text}</React.Fragment>
                      )
                    )}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES SECTION */}
      <section id="features" className="py-20 px-6 border-t border-[#DCE4E8] bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#0D6E82]">
              Capabilities
            </p>
            <h2
              className="mt-2 font-editorial font-medium tracking-tight text-[#0E272E]"
              style={{ fontSize: 'clamp(2rem, 3.4vw, 2.75rem)', textWrap: 'balance' }}
            >
              Complete privacy, <span className="italic font-normal">without compromise.</span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#52666D] leading-relaxed">
              Precision pattern matching, checksum validation, and zero-PII audit exports inside your
              browser.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-6 gap-5">
            <div className="md:col-span-3 rounded-2xl border border-[#DCE4E8] bg-[#F7F7F5] p-6">
              <div className="w-9 h-9 rounded-xl bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center mb-4">
                <Sparkles className="w-4 h-4 text-[#0D6E82]" />
              </div>
              <h3 className="text-base font-semibold text-[#0E272E]">Intelligent PII Detection</h3>
              <p className="mt-2 text-sm text-[#52666D] leading-relaxed">
                Detect emails, Indian phone numbers, IPv4 &amp; IPv6 addresses, PAN, Aadhaar, and
                credit cards with Luhn Mod-10 and Verhoeff checksum verification.
              </p>
            </div>

            <div className="md:col-span-3 rounded-2xl border border-[#DCE4E8] bg-[#F7F7F5] p-6">
              <div className="w-9 h-9 rounded-xl bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center mb-4">
                <SlidersHorizontal className="w-4 h-4 text-[#0D6E82]" />
              </div>
              <h3 className="text-base font-semibold text-[#0E272E]">
                Three Powerful Redaction Modes
              </h3>
              <p className="mt-2 text-sm text-[#52666D] leading-relaxed">
                Switch between Full Mask, Partial Mask, and Consistent Pseudonymization (USER_01,
                PHONE_01) while preserving document readability.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-[#DCE4E8] bg-[#F7F7F5] p-6">
              <div className="w-9 h-9 rounded-xl bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center mb-4">
                <Eye className="w-4 h-4 text-[#0D6E82]" />
              </div>
              <h3 className="text-base font-semibold text-[#0E272E]">
                Real-Time Data Sanitization
              </h3>
              <p className="mt-2 text-sm text-[#52666D] leading-relaxed">
                Inspect original and sanitized text side by side with subtle category highlights and
                preserved line breaks.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-[#DCE4E8] bg-[#F7F7F5] p-6">
              <div className="w-9 h-9 rounded-xl bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center mb-4">
                <ShieldCheck className="w-4 h-4 text-[#0D6E82]" />
              </div>
              <h3 className="text-base font-semibold text-[#0E272E]">Privacy-First Architecture</h3>
              <p className="mt-2 text-sm text-[#52666D] leading-relaxed">
                Documents are processed entirely inside browser memory—zero uploads, zero remote AI,
                and zero raw data storage.
              </p>
            </div>

            <div className="md:col-span-2 rounded-2xl border border-[#DCE4E8] bg-[#F7F7F5] p-6">
              <div className="w-9 h-9 rounded-xl bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center mb-4">
                <FileSpreadsheet className="w-4 h-4 text-[#0D6E82]" />
              </div>
              <h3 className="text-base font-semibold text-[#0E272E]">Detailed Audit &amp; Export</h3>
              <p className="mt-2 text-sm text-[#52666D] leading-relaxed">
                Review category counts and download sanitized TXT, CSV, and zero-PII JSON audit
                reports in one click.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="py-20 px-6 border-t border-[#DCE4E8] bg-[#EEF3F5]">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#0D6E82]">
              Workflow
            </p>
            <h2
              className="mt-2 font-editorial font-medium tracking-tight text-[#0E272E]"
              style={{ fontSize: 'clamp(2rem, 3.4vw, 2.75rem)' }}
            >
              Three steps to <span className="italic font-normal">clean data.</span>
            </h2>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                step: '01',
                title: 'Upload Your Document',
                desc: 'Paste raw text, logs, or drag and drop TXT and CSV files directly into the workspace.',
              },
              {
                step: '02',
                title: 'Detect & Sanitize',
                desc: 'Verify sensitive identifiers with checksum validation and select your preferred redaction mode.',
              },
              {
                step: '03',
                title: 'Export Securely',
                desc: 'Download sanitized TXT, CSV, or zero-PII JSON audit reports without transmitting any data.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-[#DCE4E8] bg-[#FFFFFF] p-6 shadow-[0_1px_2px_rgba(14,39,46,0.05)] flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-xs font-semibold text-[#0D6E82]">
                    {item.step}
                  </span>
                  <h3 className="mt-3 text-lg font-semibold text-[#0E272E]">{item.title}</h3>
                  <p className="mt-2 text-sm text-[#52666D] leading-relaxed">{item.desc}</p>
                </div>
                <div className="mt-5 pt-3.5 border-t border-[#DCE4E8] text-xs font-mono text-[#52666D]">
                  Local Browser Execution
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECURITY SECTION */}
      <section id="security" className="py-20 px-6 border-t border-[#DCE4E8] bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#0D6E82]">
              Zero-Trust Execution
            </p>
            <h2
              className="mt-2 font-editorial font-medium tracking-tight text-[#0E272E]"
              style={{ fontSize: 'clamp(2rem, 3.4vw, 2.75rem)', textWrap: 'balance' }}
            >
              Your data <span className="italic font-normal">never leaves</span> your browser.
            </h2>
            <p className="mt-3.5 text-sm sm:text-base text-[#52666D] leading-relaxed max-w-xl">
              ScrubDoc eliminates transmission risk by design. Every regex classifier, Luhn check,
              Verhoeff checksum, and CSV parser executes strictly inside your active browser tab.
            </p>

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  title: 'Client-Side Processing',
                  text: 'Deterministic TypeScript engine runs locally in browser memory.',
                },
                {
                  title: 'No Document Uploads',
                  text: 'Files loaded via FileReader never touch a network socket.',
                },
                {
                  title: 'No External AI Processing',
                  text: 'Zero LLM API calls or third-party cloud inference.',
                },
                {
                  title: 'No Persistent Raw Storage',
                  text: 'Original documents are never saved to databases or audit artifacts.',
                },
              ].map((point) => (
                <div
                  key={point.title}
                  className="rounded-xl border border-[#DCE4E8] bg-[#F7F7F5] p-4"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#0E272E]">
                    <Check className="w-4 h-4 text-[#0D6E82] shrink-0" />
                    <span>{point.title}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#52666D] leading-relaxed">{point.text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="w-full h-full min-h-[300px] rounded-2xl border border-[#DCE4E8] bg-[#E6F4F7] p-8 flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 rounded-2xl bg-[#FFFFFF] border border-[#B2DFE7] shadow-[0_1px_2px_rgba(14,39,46,0.05)] flex items-center justify-center">
                <ShieldCheck className="w-10 h-10 text-[#0D6E82]" />
              </div>
              <p className="mt-5 text-base font-semibold text-[#0E272E]">
                Isolated Browser Sandbox
              </p>
              <p className="mt-1.5 text-xs text-[#52666D] max-w-xs leading-relaxed">
                All document inspection, masking, and JSON audit synthesis run offline-capable inside
                client memory.
              </p>
              <div className="mt-5 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFFFFF] border border-[#DCE4E8] text-xs font-mono text-[#0E272E]">
                <span className="w-2 h-2 rounded-full bg-[#F5B749]" aria-hidden="true" />
                <span>0 Outbound Document Requests</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DOCUMENTATION TABLE */}
      <section id="documentation" className="py-20 px-6 border-t border-[#DCE4E8] bg-[#F7F7F5]">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-[0.08em] uppercase text-[#0D6E82]">
                Technical Reference
              </p>
              <h2
                className="mt-2 font-editorial font-medium tracking-tight text-[#0E272E]"
                style={{ fontSize: 'clamp(1.75rem, 2.8vw, 2.25rem)' }}
              >
                Detection &amp; validation specification
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onEnterWorkspace('tests')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#EEF3F5] text-xs font-semibold text-[#0E272E] transition-colors cursor-pointer shadow-[0_1px_2px_rgba(14,39,46,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
            >
              <FileCode2 className="w-4 h-4 text-[#0D6E82]" aria-hidden="true" />
              <span>Run Live Verification Suite</span>
            </button>
          </div>

          <div className="mt-7 overflow-x-auto rounded-2xl border border-[#DCE4E8] bg-[#FFFFFF] shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DCE4E8] text-xs text-[#52666D] bg-[#EEF3F5]">
                  <th className="py-3.5 px-5 font-semibold">Category</th>
                  <th className="py-3.5 px-5 font-semibold">Validation Algorithm</th>
                  <th className="py-3.5 px-5 font-semibold">Partial Mask Example</th>
                  <th className="py-3.5 px-5 font-semibold">Pseudonym Format</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE4E8] text-xs sm:text-sm">
                {[
                  {
                    cat: 'Email Address',
                    algo: 'RFC-5322 boundary matching',
                    partial: 'a***@finvault.in',
                    pseudo: 'USER_01',
                  },
                  {
                    cat: 'Indian Phone',
                    algo: 'TRAI [6-9] prefix & 10-digit normalization',
                    partial: '+91 ******3210',
                    pseudo: 'PHONE_01',
                  },
                  {
                    cat: 'IPv4 / IPv6',
                    algo: 'Octet range (0–255) & RFC-4291 hex validation',
                    partial: '192.168.***.***',
                    pseudo: 'IP_01',
                  },
                  {
                    cat: 'PAN Card',
                    algo: '10-char alphanumeric + 4th entity code check',
                    partial: 'AB*****34F',
                    pseudo: 'PAN_01',
                  },
                  {
                    cat: 'Aadhaar Number',
                    algo: 'Verhoeff Dihedral D5 checksum (12 digits)',
                    partial: 'XXXX-XXXX-4321',
                    pseudo: 'AADHAAR_01',
                  },
                  {
                    cat: 'Credit Card',
                    algo: 'Luhn Mod-10 checksum (13–19 digits)',
                    partial: '****-****-****-0366',
                    pseudo: 'CARD_01',
                  },
                ].map((row) => (
                  <tr key={row.cat} className="hover:bg-[#F7F7F5] transition-colors">
                    <td className="py-3.5 px-5 font-medium text-[#0E272E]">{row.cat}</td>
                    <td className="py-3.5 px-5 text-[#52666D]">{row.algo}</td>
                    <td className="py-3.5 px-5 font-mono text-[#0E272E]">{row.partial}</td>
                    <td className="py-3.5 px-5 font-mono font-medium text-[#0D6E82]">{row.pseudo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="py-20 px-6 border-t border-[#DCE4E8] bg-[#FFFFFF]">
        <div className="max-w-4xl mx-auto rounded-3xl border border-[#B2DFE7] bg-[#E6F4F7] p-8 sm:p-12 text-center">
          <h2
            className="font-editorial font-medium tracking-tight text-[#0E272E]"
            style={{ fontSize: 'clamp(2rem, 3.4vw, 2.75rem)' }}
          >
            Take control <span className="italic font-normal">of your data.</span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#52666D] max-w-xl mx-auto">
            Launch the browser-based workspace to inspect, mask, pseudonymize, and audit sensitive
            documents with zero external exposure.
          </p>
          <div className="mt-7">
            <button
              type="button"
              onClick={() => onEnterWorkspace('sanitizer')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold bg-[#0E272E] hover:bg-[#0D6E82] text-white transition-colors cursor-pointer shadow-[0_6px_18px_rgba(14,39,46,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
            >
              <span>Start sanitizing</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
      </main>

      {/* FOOTER */}
      <footer className="border-t border-[#DCE4E8] py-8 px-6 bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <ScrubDocLogo size="sm" />
            <p className="mt-2 text-xs text-[#52666D]">
              100% browser-side PII detection and sanitization. Original documents never leave your
              device.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs text-[#52666D]">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-[#0E272E] cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('documentation')}
              className="hover:text-[#0E272E] cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
            >
              Documentation
            </button>
            <button
              type="button"
              onClick={() => onEnterWorkspace('sanitizer')}
              className="hover:text-[#0E272E] cursor-pointer rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
            >
              Workspace
            </button>
            <span className="text-[#DCE4E8]" aria-hidden="true">·</span>
            <span>© 2026 ScrubDoc</span>
          </div>
        </div>
      </footer>
    </div>
  );
};
