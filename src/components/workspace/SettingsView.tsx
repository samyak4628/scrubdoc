import React from 'react';
import { Lock, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import {
  ALL_CATEGORY_IDS,
  EngineSettings,
  PII_CATEGORIES,
  PIICategory,
  RedactionMode,
} from '../../engine/types';

interface SettingsViewProps {
  settings: EngineSettings;
  onUpdateSettings: (next: EngineSettings) => void;
  onResetDefaults: () => void;
  onClearSessionHistory: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetDefaults,
  onClearSessionHistory,
}) => {
  const handlePrefixChange = (cat: PIICategory, value: string) => {
    const cleaned = value.toUpperCase().replace(/[^A-Z0-9_]/g, '').slice(0, 12);
    onUpdateSettings({
      ...settings,
      pseudonymPrefixes: {
        ...settings.pseudonymPrefixes,
        [cat]: cleaned || PII_CATEGORIES[cat].defaultPrefix,
      },
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Default Redaction Mode & Checksums */}
      <section className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-6 space-y-6 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#0E272E]">
              Sanitization Engine Preferences
            </h2>
            <p className="text-xs text-[#52666D] mt-0.5">
              Configure default redaction behavior and mathematical checksum strictness.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDefaults}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] hover:bg-[#EEF3F5] text-xs font-medium text-[#0E272E] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#0D6E82]" aria-hidden="true" />
            <span>Reset Defaults</span>
          </button>
        </div>

        {/* Default Mode */}
        <div>
          <span
            id="default-mode-label"
            className="block text-xs font-semibold text-[#0E272E] mb-2.5"
          >
            Default Redaction Mode
          </span>
          <div
            role="group"
            aria-labelledby="default-mode-label"
            className="grid grid-cols-1 sm:grid-cols-3 gap-3"
          >
            {(
              [
                { id: 'FULL_MASK', label: 'Full Mask' },
                { id: 'PARTIAL_MASK', label: 'Partial Mask' },
                { id: 'PSEUDONYMIZATION', label: 'Pseudonymization' },
              ] as Array<{ id: RedactionMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={settings.defaultMode === opt.id}
                onClick={() => onUpdateSettings({ ...settings, defaultMode: opt.id })}
                className={`px-4 py-2.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] focus-visible:ring-offset-2 ${
                  settings.defaultMode === opt.id
                    ? 'bg-[#0D6E82] border-[#0D6E82] text-white'
                    : 'bg-[#F6F8F9] border-[#DCE4E8] text-[#0E272E] hover:border-[#B2DFE7]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Strict Checksums */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#DCE4E8]">
          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, strictLuhn: !settings.strictLuhn })
            }
            aria-pressed={settings.strictLuhn}
            className="rounded-lg border border-[#DCE4E8] bg-[#F6F8F9] p-4 text-left hover:border-[#0D6E82] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0E272E]">
                Strict Luhn Mod-10 Validation
              </span>
              <span
                className={`font-mono text-xs font-semibold ${
                  settings.strictLuhn ? 'text-[#0D6E82]' : 'text-[#52666D]'
                }`}
              >
                {settings.strictLuhn ? 'ENABLED' : 'PATTERN ONLY'}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#52666D]">
              Prevents false positives on random 16-digit IDs by verifying payment card Luhn check
              digits.
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              onUpdateSettings({ ...settings, strictVerhoeff: !settings.strictVerhoeff })
            }
            aria-pressed={settings.strictVerhoeff}
            className="rounded-lg border border-[#DCE4E8] bg-[#F6F8F9] p-4 text-left hover:border-[#0D6E82] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0E272E]">
                Strict Verhoeff Checksum (Aadhaar)
              </span>
              <span
                className={`font-mono text-xs font-semibold ${
                  settings.strictVerhoeff ? 'text-[#0D6E82]' : 'text-[#52666D]'
                }`}
              >
                {settings.strictVerhoeff ? 'ENABLED' : 'PATTERN ONLY'}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#52666D]">
              Validates 12-digit UIDAI numbers using the official Dihedral D5 Verhoeff checksum.
            </p>
          </button>
        </div>
      </section>

      {/* Pseudonymization Prefix Customization */}
      <section className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-6 shadow-[0_1px_2px_rgba(14,39,46,0.05)]">
        <h2 className="text-base font-semibold text-[#0E272E]">
          Pseudonymization Placeholder Prefixes
        </h2>
        <p className="text-xs text-[#52666D] mt-0.5 mb-4">
          Customize deterministic token prefixes used in Pseudonymization mode (e.g. USER_01).
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ALL_CATEGORY_IDS.map((catId) => (
            <div
              key={catId}
              className="rounded-lg border border-[#DCE4E8] bg-[#F6F8F9] p-3.5"
            >
              <label
                htmlFor={`prefix-${catId}`}
                className="block text-xs font-medium text-[#52666D] mb-1.5"
              >
                {PII_CATEGORIES[catId].label}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id={`prefix-${catId}`}
                  type="text"
                  value={settings.pseudonymPrefixes[catId]}
                  onChange={(e) => handlePrefixChange(catId, e.target.value)}
                  className="w-full rounded-md bg-[#FFFFFF] border border-[#DCE4E8] focus:border-[#0D6E82] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] px-3 py-1.5 font-mono text-xs text-[#0E272E]"
                />
                <span className="font-mono text-xs text-[#52666D] shrink-0">_01</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Privacy & Session Controls */}
      <section className="rounded-xl border border-[#DCE4E8] bg-[#FFFFFF] p-6 shadow-[0_1px_2px_rgba(14,39,46,0.05)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#E6F4F7] border border-[#B2DFE7] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5 text-[#0D6E82]" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#0E272E] flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-[#0D6E82]" aria-hidden="true" />
              <span>Session Privacy Controls</span>
            </h2>
            <p className="mt-1 text-xs text-[#52666D] max-w-lg">
              ScrubDoc stores zero raw document data in localStorage, cookies, or external servers.
              Only non-sensitive session counters exist in memory.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClearSessionHistory}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-2"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Clear Session Metadata</span>
        </button>
      </section>
    </div>
  );
};
