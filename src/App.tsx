/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { LandingPage } from './components/LandingPage';
import { ToastContainer, ToastItem } from './components/Toast';
import { AuditDashboard } from './components/workspace/AuditDashboard';
import { DashboardOverview } from './components/workspace/DashboardOverview';
import { PromptLogAndTests } from './components/workspace/PromptLogAndTests';
import { SanitizerWorkspace } from './components/workspace/SanitizerWorkspace';
import { SettingsView } from './components/workspace/SettingsView';
import { WorkspaceLayout, WorkspaceTab } from './components/workspace/WorkspaceLayout';
import {
  buildAuditJsonExport,
  buildCsvExport,
  buildTxtExport,
} from './engine/exports';
import {
  DEFAULT_ENGINE_SETTINGS,
  sanitizeDocument,
} from './engine/piiEngine';
import { stripNullBytes } from './engine/security';
import {
  ActivityMetadataEntry,
  ALL_CATEGORY_IDS,
  EngineSettings,
  PIICategory,
  RedactionMode,
  SessionLogEntry,
} from './engine/types';

function triggerBrowserDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function App() {
  const [view, setView] = useState<'landing' | 'workspace'>('landing');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('dashboard');

  const [settings, setSettings] = useState<EngineSettings>(DEFAULT_ENGINE_SETTINGS);
  const [inputText, setInputText] = useState<string>('');
  const [fileName, setFileName] = useState<string>('untitled-document.txt');
  const [isCsv, setIsCsv] = useState<boolean>(false);
  const [mode, setMode] = useState<RedactionMode>(DEFAULT_ENGINE_SETTINGS.defaultMode);
  const [enabledCategories, setEnabledCategories] = useState<Record<PIICategory, boolean>>(
    DEFAULT_ENGINE_SETTINGS.enabledCategories
  );

  // Strictly non-sensitive metadata records only (zero document content stored)
  const [sessionActivities, setSessionActivities] = useState<ActivityMetadataEntry[]>([]);
  const [sessionLogs, setSessionLogs] = useState<SessionLogEntry[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((title: string, description?: string, tone: 'success' | 'info' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const appendLog = useCallback(
    (eventType: SessionLogEntry['eventType'], summary: string, details: string) => {
      const entry: SessionLogEntry = {
        id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp: new Date().toISOString(),
        eventType,
        summary,
        details,
      };
      setSessionLogs((prev) => [entry, ...prev.slice(0, 49)]);
    },
    []
  );

  const sanitizationResult = useMemo(
    () =>
      sanitizeDocument(inputText, mode, enabledCategories, {
        isCsv,
        settings,
      }),
    [inputText, mode, enabledCategories, isCsv, settings]
  );

  const handleEnterWorkspace = (tab: WorkspaceTab = 'dashboard') => {
    setActiveTab(tab);
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeInput = (
    text: string,
    opts?: { fileName?: string; isCsv?: boolean }
  ) => {
    setInputText(stripNullBytes(text));
    if (opts?.fileName !== undefined) setFileName(opts.fileName);
    if (opts?.isCsv !== undefined) setIsCsv(opts.isCsv);
  };

  const handleAnalyzeDocument = () => {
    const categoriesDetected = ALL_CATEGORY_IDS.filter(
      (cat) => sanitizationResult.categoryCounts[cat] > 0
    );

    const activity: ActivityMetadataEntry = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      fileName: fileName || 'pasted-document.txt',
      format: isCsv ? 'csv' : 'txt',
      characterCount: inputText.length,
      totalDetections: sanitizationResult.totalDetections,
      uniqueSensitiveValues: sanitizationResult.uniqueSensitiveValues,
      mode,
      categoriesDetected,
    };

    setSessionActivities((prev) => [activity, ...prev]);
    appendLog(
      'ANALYSIS',
      `Scanned ${activity.fileName}`,
      `${activity.totalDetections} detections (${activity.uniqueSensitiveValues} unique) via ${mode}`
    );
    pushToast(
      'Analysis complete',
      `Detected and sanitized ${sanitizationResult.totalDetections} sensitive entities locally.`
    );
  };

  const handleClearDocument = () => {
    setInputText('');
    setFileName('untitled-document.txt');
    setIsCsv(false);
    pushToast('Editor cleared', 'Input buffer wiped from browser memory.', 'info');
  };

  const handleToggleCategory = (cat: PIICategory) => {
    setEnabledCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  const handleExportTxt = () => {
    if (!sanitizationResult.sanitizedText) return;
    const artifact = buildTxtExport(sanitizationResult, fileName);
    triggerBrowserDownload(artifact.content, artifact.fileName, artifact.mimeType);
    appendLog('EXPORT', `Downloaded ${artifact.fileName}`, `Mode: ${mode}`);
    pushToast('Sanitized TXT downloaded', artifact.fileName);
  };

  const handleExportCsv = () => {
    if (!sanitizationResult.sanitizedText) return;
    const artifact = buildCsvExport(sanitizationResult, fileName);
    triggerBrowserDownload(artifact.content, artifact.fileName, artifact.mimeType);
    appendLog('EXPORT', `Downloaded ${artifact.fileName}`, `Format: CSV (${mode})`);
    pushToast('Sanitized CSV downloaded', artifact.fileName);
  };

  const handleExportAuditJson = () => {
    if (!inputText.trim()) return;
    const artifact = buildAuditJsonExport(sanitizationResult, fileName, settings);
    triggerBrowserDownload(artifact.content, artifact.fileName, artifact.mimeType);
    appendLog(
      'EXPORT',
      `Downloaded ${artifact.fileName}`,
      `${artifact.report.metrics.totalDetections} detections · Zero raw PII included`
    );
    pushToast('JSON Audit Report downloaded', `${artifact.fileName} (zero original PII included)`);
  };

  const handleUpdateSettings = (next: EngineSettings) => {
    setSettings(next);
    setMode(next.defaultMode);
    appendLog(
      'POLICY_UPDATE',
      'Updated sanitization engine settings',
      `Default: ${next.defaultMode} · Luhn: ${next.strictLuhn} · Verhoeff: ${next.strictVerhoeff}`
    );
    pushToast('Settings updated', 'Engine preferences applied immediately.');
  };

  const handleResetDefaults = () => {
    setSettings(DEFAULT_ENGINE_SETTINGS);
    setMode(DEFAULT_ENGINE_SETTINGS.defaultMode);
    setEnabledCategories(DEFAULT_ENGINE_SETTINGS.enabledCategories);
    appendLog('POLICY_UPDATE', 'Restored default engine settings', 'All checksums active');
    pushToast('Defaults restored', 'Standard detection & checksum policies active.');
  };

  const handleClearSessionHistory = () => {
    setSessionActivities([]);
    setSessionLogs([]);
    pushToast('Session metadata cleared', 'All activity counters reset to zero.', 'info');
  };

  const handleRecordVerificationRun = (passedCount: number, totalCount: number) => {
    appendLog(
      'VERIFICATION',
      `Executed engine test suite`,
      `${passedCount}/${totalCount} verification assertions passed`
    );
    pushToast(
      'Verification suite complete',
      `${passedCount}/${totalCount} engine assertions passed.`
    );
  };

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#0E272E] focus:text-white focus:text-xs focus:font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
      >
        Skip to main content
      </a>
      <AnimatePresence mode="wait">
        {view === 'landing' ? (
          <motion.div
            key="landing"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <LandingPage onEnterWorkspace={handleEnterWorkspace} />
          </motion.div>
        ) : (
          <motion.div
            key="workspace"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <WorkspaceLayout
              activeTab={activeTab}
              onSelectTab={setActiveTab}
              onExitToLanding={() => setView('landing')}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                >
                  {activeTab === 'dashboard' && (
                    <DashboardOverview
                      sessionActivities={sessionActivities}
                      latestResult={sessionActivities.length > 0 ? sanitizationResult : null}
                      onNavigate={setActiveTab}
                    />
                  )}

                  {activeTab === 'sanitizer' && (
                    <SanitizerWorkspace
                      inputText={inputText}
                      fileName={fileName}
                      isCsv={isCsv}
                      mode={mode}
                      enabledCategories={enabledCategories}
                      result={sanitizationResult}
                      onChangeInput={handleChangeInput}
                      onChangeMode={setMode}
                      onToggleCategory={handleToggleCategory}
                      onAnalyzeDocument={handleAnalyzeDocument}
                      onClearDocument={handleClearDocument}
                      onExportTxt={handleExportTxt}
                      onExportCsv={handleExportCsv}
                      onNotify={(t, d) => pushToast(t, d)}
                    />
                  )}

                  {activeTab === 'audit' && (
                    <AuditDashboard
                      result={sanitizationResult}
                      fileName={fileName}
                      settings={settings}
                      hasDocument={Boolean(inputText.trim())}
                      onGoToSanitizer={() => setActiveTab('sanitizer')}
                      onExportTxt={handleExportTxt}
                      onExportCsv={handleExportCsv}
                      onExportAuditJson={handleExportAuditJson}
                    />
                  )}

                  {activeTab === 'tests' && (
                    <PromptLogAndTests
                      sessionLogs={sessionLogs}
                      onRecordVerificationRun={handleRecordVerificationRun}
                    />
                  )}

                  {activeTab === 'settings' && (
                    <SettingsView
                      settings={settings}
                      onUpdateSettings={handleUpdateSettings}
                      onResetDefaults={handleResetDefaults}
                      onClearSessionHistory={handleClearSessionHistory}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </WorkspaceLayout>
          </motion.div>
        )}
      </AnimatePresence>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
