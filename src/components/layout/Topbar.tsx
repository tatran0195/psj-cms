import { useState, useEffect } from 'react';
import * as Select from '@radix-ui/react-select';
import * as Tooltip from '@radix-ui/react-tooltip';
import { motion } from 'framer-motion';
import {
  BookOpen,
  Zap,
  Boxes,
  Rocket,
  Search,
  Image as ImageIcon,
  ChevronDown,
  Check,
  Globe,
  Menu,
  Shield,
  Settings2,
} from 'lucide-react';
import type { SectionId } from '../../core/types';
import { sectionConfig, mockBranches } from '../../shared/data';
import { cn } from '../../utils/cn';
import { ConfirmModal } from '../modals/ConfirmModal';

interface TopbarProps {
  activeSection: SectionId;
  onSectionChange: (section: SectionId) => void;
  onOpenAssets: () => void;
  onOpenSearch: () => void;
  onToggleMobileSidebar?: () => void;
  isClientRelease?: boolean;
  currentBranch?: string;
  onBranchChange?: (branch: string) => void;
  currentLocale?: 'en' | 'ja';
  onLocaleChange?: (locale: 'en' | 'ja') => void;
  pageAssetCount?: number;
}

const sections: { id: SectionId; icon: React.ReactNode }[] = [
  { id: 'guides', icon: <BookOpen className="h-4 w-4" strokeWidth={1.75} /> },
  { id: 'api', icon: <Zap className="h-4 w-4" strokeWidth={1.75} /> },
  { id: 'architecture', icon: <Boxes className="h-4 w-4" strokeWidth={1.75} /> },
  { id: 'release-notes', icon: <Rocket className="h-4 w-4" strokeWidth={1.75} /> },
];

const languages = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
];

function isMac() {
  if (typeof navigator === 'undefined') return false;
  return navigator.platform.toUpperCase().indexOf('MAC') >= 0;
}

export function Topbar({
  activeSection,
  onSectionChange,
  onOpenAssets,
  onOpenSearch,
  onToggleMobileSidebar,
  isClientRelease = false,
  currentBranch = 'main',
  onBranchChange,
  currentLocale = 'en',
  onLocaleChange,
}: TopbarProps) {
  const [osModKey, setOsModKey] = useState('Ctrl');
  const [confirmPublish, setConfirmPublish] = useState(false);

  useEffect(() => {
    setOsModKey(isMac() ? '⌘' : 'Ctrl');
  }, []);

  const envBadge = isClientRelease ? (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-400 ring-1 ring-inset ring-emerald-500/30 glow-teal">
      <Shield className="h-3 w-3" />
      Offline Release Mode
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-400 ring-1 ring-inset ring-amber-500/30">
      <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-pulse" />
      Local DEV
    </span>
  );

  return (
    <Tooltip.Provider delayDuration={200} skipDelayDuration={100}>
      <header
        className="sticky top-0 z-40 flex h-14 items-center justify-between border-b px-4 lg:px-6 backdrop-blur-xl"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--color-bg) 85%, transparent)',
          borderColor: 'var(--color-border)',
        }}
      >
        {/* Left: Brand + mobile menu */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={onToggleMobileSidebar}
            className="lg:hidden rounded-md p-1.5 transition-colors hover:bg-[var(--color-surface-elevated)]"
            aria-label="Toggle navigation menu"
          >
            <Menu className="h-5 w-5" style={{ color: 'var(--color-text-secondary)' }} />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-blue-600 shadow-lg shadow-teal-500/20">
              <BookOpen className="h-4 w-4 text-white" strokeWidth={2} />
            </div>
            <div className="hidden sm:flex flex-col leading-none">
              <span className="text-[13px] font-bold tracking-tight" style={{ color: 'var(--color-text-primary)' }}>
                PSJ Docs
              </span>
              <span className="text-[10px] font-medium uppercase tracking-wider" style={{ color: 'var(--color-text-tertiary)' }}>
                Platform
              </span>
            </div>
          </div>

          <div className="hidden md:flex ml-2">{envBadge}</div>
        </div>

        {/* Center: Section Tabs (desktop) */}
        <nav className="hidden lg:flex flex-1 items-center justify-center gap-0.5 xl:gap-1 print:hidden" role="navigation" aria-label="Documentation sections">
          {sections.map((section) => {
            const cfg = sectionConfig[section.id];
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                onClick={() => onSectionChange(section.id)}
                className={cn(
                  'group relative flex items-center gap-1.5 rounded-md px-2 py-1.5 text-[12px] font-medium transition-all xl:px-3 xl:text-[13px]',
                  isActive ? 'text-[var(--color-accent-teal)]' : 'hover:text-[var(--color-text-primary)]'
                )}
                style={{ color: isActive ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)' }}
                aria-current={isActive ? 'page' : undefined}
              >
                {section.icon}
                <span className="whitespace-nowrap">{cfg.label}</span>
                {isActive && (
                  <motion.div
                    layoutId="section-indicator"
                    className="absolute bottom-0 left-1.5 right-1.5 h-0.5 rounded-full bg-[var(--color-accent-teal)]"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5">
          {/* Search — compact icon; ⌘K remains the primary entry */}
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <button
                onClick={onOpenSearch}
                className="rounded-md p-2 transition-colors hover:bg-[var(--color-surface-elevated)]"
                aria-label={`Search documentation (${osModKey}+K)`}
              >
                <Search className="h-4 w-4" style={{ color: 'var(--color-text-secondary)' }} />
              </button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                className="rounded-md px-2 py-1 text-xs shadow-lg"
                style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }}
                sideOffset={8}
              >
                Search ({osModKey}+K)
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>

          {/* Assets — opens page-scoped asset manager */}
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <button
                onClick={onOpenAssets}
                className="rounded-md p-2 transition-colors hover:bg-[var(--color-surface-elevated)]"
                aria-label="Page assets"
              >
                <ImageIcon className="h-4 w-4" strokeWidth={1.75} style={{ color: 'var(--color-text-secondary)' }} />
              </button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                className="rounded-md px-2 py-1 text-xs shadow-lg"
                style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }}
                sideOffset={8}
              >
                Assets on this page
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>

          {/* Version / Branch Selector */}
          <div className="hidden sm:block mx-1 h-5 w-px" style={{ background: 'var(--color-border)' }} />

          <Select.Root value={currentBranch} onValueChange={onBranchChange}>
            <Select.Trigger
              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)] outline-none"
              style={{ color: 'var(--color-text-secondary)' }}
              aria-label="Select documentation branch"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <Select.Value />
              <ChevronDown className="h-3.5 w-3.5 opacity-60" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Content
                position="popper"
                sideOffset={8}
                className="overflow-hidden rounded-lg border shadow-xl dialog-content"
                style={{
                  background: 'var(--color-surface)',
                  borderColor: 'var(--color-border)',
                  minWidth: '220px',
                }}
              >
                <Select.Viewport className="p-1">
                  <Select.Group>
                    <Select.Label
                      className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--color-text-tertiary)' }}
                    >
                      Document Branches
                    </Select.Label>
                    {mockBranches.map((b) => (
                      <Select.Item
                        key={b.name}
                        value={b.name}
                        className="relative flex cursor-pointer items-center justify-between rounded-md px-2 py-1.5 text-[12px] outline-none select-none data-[highlighted]:bg-[var(--color-accent-teal-bg)]"
                        style={{ color: 'var(--color-text-primary)' }}
                      >
                        <div className="flex items-center gap-2">
                          <Select.ItemIndicator>
                            <Check className="h-3.5 w-3.5" style={{ color: 'var(--color-accent-teal)' }} />
                          </Select.ItemIndicator>
                          <Select.ItemText>{b.name}</Select.ItemText>
                        </div>
                        {b.is_draft && (
                          <span
                            className="rounded-sm px-1.5 py-0.5 text-[10px] font-semibold"
                            style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#fbbf24' }}
                          >
                            Draft
                          </span>
                        )}
                      </Select.Item>
                    ))}
                  </Select.Group>
                  <div className="my-1 h-px" style={{ background: 'var(--color-border)' }} />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setConfirmPublish(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
                    style={{ color: 'var(--color-accent-teal)' }}
                  >
                    <Rocket className="h-3.5 w-3.5" />
                    Publish Branch...
                  </button>
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>

          {/* Language Switcher */}
          <Select.Root value={currentLocale} onValueChange={(v) => onLocaleChange?.(v as 'en' | 'ja')}>
            <Select.Trigger
              className="hidden sm:inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-[12px] transition-colors hover:bg-[var(--color-surface-elevated)] outline-none"
              style={{ color: 'var(--color-text-secondary)' }}
              aria-label="Select language"
            >
              <Globe className="h-3.5 w-3.5" />
              <span className="uppercase font-medium">{currentLocale}</span>
            </Select.Trigger>
            <Select.Portal>
              <Select.Content
                position="popper"
                sideOffset={8}
                className="overflow-hidden rounded-lg border shadow-xl dialog-content"
                style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)', minWidth: '150px' }}
              >
                <Select.Viewport className="p-1">
                  {languages.map((l) => (
                    <Select.Item
                      key={l.code}
                      value={l.code}
                      className="relative flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-[12px] outline-none select-none data-[highlighted]:bg-[var(--color-accent-teal-bg)]"
                      style={{ color: 'var(--color-text-primary)' }}
                    >
                      <Select.ItemIndicator>
                        <Check className="h-3.5 w-3.5" style={{ color: 'var(--color-accent-teal)' }} />
                      </Select.ItemIndicator>
                      <span>{l.flag}</span>
                      <Select.ItemText>{l.label}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>

          <div className="hidden sm:block mx-1 h-5 w-px" style={{ background: 'var(--color-border)' }} />

          {/* User avatar */}
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <button className="flex items-center gap-2 rounded-full p-0.5 transition-all hover:ring-2 hover:ring-[var(--color-accent-teal)]/40">
                <div
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white"
                  style={{ background: 'linear-gradient(135deg, #14b8a6, #3b82f6)' }}
                >
                  PSJ
                </div>
              </button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                className="rounded-md px-2 py-1.5 text-xs shadow-lg"
                style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }}
                sideOffset={8}
              >
                <div className="flex flex-col">
                  <span className="font-semibold">dev@psj.io</span>
                  <span className="text-[10px]" style={{ color: 'var(--color-accent-teal)' }}>Admin</span>
                </div>
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        </div>
      </header>

      {/* Section Tabs — small screens: horizontally scrollable strip under the topbar */}
      <nav
        className="flex items-center gap-1 overflow-x-auto border-b px-3 py-1.5 lg:hidden print:hidden"
        style={{
          borderColor: 'var(--color-border)',
          background: 'var(--color-surface)',
          scrollbarWidth: 'none',
        }}
        role="navigation"
        aria-label="Documentation sections"
      >
        {sections.map((section) => {
          const cfg = sectionConfig[section.id];
          const isActive = activeSection === section.id;
          return (
            <button
              key={section.id}
              onClick={() => onSectionChange(section.id)}
              className="relative flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors"
              style={{
                color: isActive ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)',
                background: isActive ? 'var(--color-accent-teal-bg)' : 'transparent',
              }}
              aria-current={isActive ? 'page' : undefined}
            >
              {section.icon}
              <span className="whitespace-nowrap">{cfg.label}</span>
            </button>
          );
        })}
      </nav>

      <ConfirmModal
        open={confirmPublish}
        onOpenChange={setConfirmPublish}
        title="Publish Branch to Offline Release Mode?"
        description={`Compile and promote branch '${currentBranch}' into an offline desktop distribution.`}
        details="🔒 IP Protection Audit: During publication, internal draft histories, unselected branch refs, and orphan content blobs are mathematically scrubbed via SHA-256 Garbage Collection for complete intellectual property protection."
        confirmLabel="Compile & Publish"
        variant="release"
        iconName="rocket"
        onConfirm={() => {
          console.log('Published release for branch:', currentBranch);
        }}
      />
    </Tooltip.Provider>
  );
}
