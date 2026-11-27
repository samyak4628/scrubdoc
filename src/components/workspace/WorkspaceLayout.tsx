import React, { useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  FileSearch,
  FlaskConical,
  LayoutDashboard,
  Lock,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { ScrubDocLogo } from '../ScrubDocLogo';

export type WorkspaceTab = 'dashboard' | 'sanitizer' | 'audit' | 'tests' | 'settings';

interface WorkspaceLayoutProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onExitToLanding: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  title: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'dashboard', label: 'Dashboard', title: 'Privacy Workspace', icon: LayoutDashboard },
  { id: 'sanitizer', label: 'Sanitizer', title: 'Document Sanitizer', icon: FileSearch },
  { id: 'audit', label: 'Audit Dashboard', title: 'Audit & Compliance Analytics', icon: BarChart3 },
  { id: 'tests', label: 'Prompt Log & Tests', title: 'Verification Suite & Session Log', icon: FlaskConical },
  { id: 'settings', label: 'Settings', title: 'Workspace Settings', icon: Settings },
];

export const WorkspaceLayout: React.FC<WorkspaceLayoutProps> = ({
  activeTab,
  onSelectTab,
  onExitToLanding,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeItem = NAV_ITEMS.find((n) => n.id === activeTab) ?? NAV_ITEMS[0];

  const handleSelect = (tab: WorkspaceTab) => {
    setMobileOpen(false);
    onSelectTab(tab);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#FFFFFF] border-r border-[#DCE4E8]">
        <div className="h-16 px-5 flex items-center justify-between border-b border-[#DCE4E8] shrink-0">
        <button
          type="button"
          onClick={onExitToLanding}
          className="cursor-pointer rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
          aria-label="Return to ScrubDoc landing page"
        >
          <ScrubDocLogo size="sm" />
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-md text-[#52666D] hover:text-[#0E272E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
          aria-label="Close navigation drawer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
        {NAV_ITEMS.map((item) => {
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82] ${
                isActive
                  ? 'bg-[#E6F4F7] text-[#0D6E82] border border-[#B2DFE7]'
                  : 'text-[#52666D] hover:text-[#0E272E] hover:bg-[#EEF3F5] border border-transparent'
              }`}
            >
              <item.icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-[#0D6E82]' : 'text-[#52666D]'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#DCE4E8] space-y-3 shrink-0">
        <div className="rounded-lg bg-[#EEF3F5] border border-[#DCE4E8] p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0E272E]">
            <Lock className="w-3.5 h-3.5 text-[#0D6E82] shrink-0" />
            <span>Client-Side Only</span>
          </div>
          <p className="mt-1 text-[11px] text-[#52666D] leading-relaxed">
            Documents stay in browser memory. Zero outbound requests.
          </p>
        </div>

        <button
          type="button"
          onClick={onExitToLanding}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium text-[#52666D] hover:text-[#0E272E] hover:bg-[#EEF3F5] border border-[#DCE4E8] bg-[#FFFFFF] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Back to Overview</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#0E272E] flex">
      {/* Desktop Fixed Sidebar */}
      <aside aria-label="Workspace sidebar" className="hidden lg:block w-[260px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation menu"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-[#0E272E]/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-[270px] max-w-[85vw] h-full z-10">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#F6F8F9]">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-7 border-b border-[#DCE4E8] bg-[#FFFFFF]/95 backdrop-blur-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#DCE4E8] bg-[#FFFFFF] text-[#0E272E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" aria-hidden="true" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold text-[#0E272E] truncate">
              {activeItem.title}
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-[#52666D] bg-[#EEF3F5] border border-[#DCE4E8] px-3 py-1.5 rounded-md">
              <Lock className="w-3.5 h-3.5 text-[#0D6E82]" aria-hidden="true" />
              <span>Local Browser Processing · Zero Server Uploads</span>
            </div>
            {activeTab !== 'sanitizer' && (
              <button
                type="button"
                onClick={() => onSelectTab('sanitizer')}
                className="px-4 py-2 rounded-full text-xs font-semibold bg-[#0E272E] hover:bg-[#0D6E82] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-[0_1px_2px_rgba(14,39,46,0.08)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D6E82]"
              >
                Open Sanitizer
              </button>
            )}
          </div>
        </header>

        <main id="main-content" tabIndex={-1} className="flex-1 p-4 sm:p-7 max-w-[1440px] w-full mx-auto focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
};
