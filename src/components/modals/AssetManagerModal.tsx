import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tooltip from '@radix-ui/react-tooltip';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Search,
  Upload,
  Copy,
  Check,
  Image as ImageIcon,
  FileImage,
  FileVideo,
  FileText,
  FileArchive,
  Filter,
  Database,
  Download,
  MinusCircle,
} from 'lucide-react';
import type { MediaAsset } from '../../core/types';
import { cn } from '../../utils/cn';
import { ConfirmModal } from './ConfirmModal';
import { useToast } from '../ui/Toast';
import { registerAsset } from '../../shared/data/assetRegistry';

interface AssetManagerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assets: MediaAsset[];
  onDeleteAsset?: (hash: string) => void;
  onUpload?: (asset: MediaAsset) => void;
  currentMarkdown?: string;
}

type Scope = 'page' | 'all';
type FilterType = 'all' | 'image/png' | 'image/jpeg' | 'image/svg+xml' | 'application/pdf' | 'video' | 'other';

const filterPills: { id: FilterType; label: string; icon: React.ReactNode }[] = [
  { id: 'all', label: 'All Assets', icon: <Filter className="h-3 w-3" /> },
  { id: 'image/png', label: 'PNG', icon: <ImageIcon className="h-3 w-3" /> },
  { id: 'image/jpeg', label: 'JPEG', icon: <FileImage className="h-3 w-3" /> },
  { id: 'image/svg+xml', label: 'SVG', icon: <FileImage className="h-3 w-3" /> },
  { id: 'application/pdf', label: 'PDF', icon: <FileText className="h-3 w-3" /> },
  { id: 'video', label: 'Video', icon: <FileVideo className="h-3 w-3" /> },
];

function getAssetCategoryIcon(asset: MediaAsset) {
  if (asset.mime_type.startsWith('image/')) return <ImageIcon className="h-5 w-5" strokeWidth={1.75} />;
  if (asset.mime_type.startsWith('video/')) return <FileVideo className="h-5 w-5" strokeWidth={1.75} />;
  if (asset.mime_type.includes('pdf')) return <FileText className="h-5 w-5" strokeWidth={1.75} />;
  if (asset.mime_type.includes('zip') || asset.mime_type.includes('tar')) return <FileArchive className="h-5 w-5" strokeWidth={1.75} />;
  return <FileText className="h-5 w-5" strokeWidth={1.75} />;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getAssetGradient(hash: string): string {
  const hue = parseInt(hash.slice(0, 4), 16) % 360;
  return `linear-gradient(135deg, hsl(${hue}, 45%, 25%), hsl(${(hue + 40) % 360}, 45%, 15%))`;
}

interface CopyableButtonProps {
  onClick: (e: React.MouseEvent) => void | Promise<void>;
  copied: boolean;
  label: string;
  copiedLabel?: string;
  variant?: 'default' | 'teal' | 'blue';
}

function CopyableButton({ onClick, copied, label, copiedLabel, variant = 'default' }: CopyableButtonProps) {
  const variantStyles = {
    default: { bg: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' },
    teal: { bg: 'var(--color-accent-teal-bg)', color: 'var(--color-accent-teal)' },
    blue: { bg: 'var(--color-accent-blue-bg)', color: 'var(--color-accent-blue)' },
  };
  const s = variantStyles[variant];
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors"
      style={{ background: s.bg, color: s.color }}
      onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.8')}
      onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
    >
      {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
      <span>{copied ? (copiedLabel || 'Copied!') : label}</span>
    </button>
  );
}

function AssetCard({ asset, onDelete }: { asset: MediaAsset; onDelete: (asset: MediaAsset) => void }) {
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedUri, setCopiedUri] = useState(false);
  const [copiedPath, setCopiedPath] = useState(false);

  const copyMarkdown = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    const alt = asset.filename.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' ');
    await navigator.clipboard.writeText(`![${alt}](${asset.path})`);
    setCopiedMd(true);
    setTimeout(() => setCopiedMd(false), 1800);
  }, [asset]);

  const copyDataUri = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    const dataUri = `data:${asset.mime_type};base64,${asset.hash}...`;
    await navigator.clipboard.writeText(dataUri);
    setCopiedUri(true);
    setTimeout(() => setCopiedUri(false), 1800);
  }, [asset]);

  const copyPath = useCallback(async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(asset.path);
    setCopiedPath(true);
    setTimeout(() => setCopiedPath(false), 1800);
  }, [asset]);

  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.18 }}
      className="group relative overflow-hidden rounded-lg border transition-all hover:shadow-lg"
      style={{ borderColor: 'var(--color-border)', background: 'var(--color-surface)' }}>
      <div className="relative aspect-[4/3] w-full overflow-hidden" style={{ background: getAssetGradient(asset.hash) }}>
        {asset.base64_data && asset.mime_type.startsWith('image/') ? (
          <img src={asset.base64_data} alt={asset.filename} className="absolute inset-0 h-full w-full object-cover" />
        ) : asset.base64_data && asset.mime_type.startsWith('video/') ? (
          <video src={asset.base64_data} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover"
            onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
            onMouseLeave={(e) => { e.currentTarget.pause(); e.currentTarget.currentTime = 0; }} />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-2 text-white/60">
              <div style={{ color: 'white' }}>{getAssetCategoryIcon(asset)}</div>
              <span className="text-[10px] font-mono uppercase tracking-wider opacity-70">{asset.mime_type.split('/')[1]}</span>
            </div>
          </div>
        )}
        {asset.mime_type.startsWith('video/') && (
          <span className="absolute left-2 top-2 z-[1] inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold text-white" style={{ background: 'rgba(0,0,0,0.65)' }}>
            <FileVideo className="h-3 w-3" /> VIDEO
          </span>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-2 pt-6">
          <p className="truncate text-[11px] font-medium text-white" title={asset.filename}>{asset.filename}</p>
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-black/70 p-3 opacity-0 transition-opacity group-hover:opacity-100">
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-white/80">Quick Actions</p>
          <CopyableButton onClick={copyMarkdown} copied={copiedMd} label="Copy Markdown" copiedLabel="MD Copied!" variant="teal" />
          <CopyableButton onClick={copyPath} copied={copiedPath} label="Copy Path" copiedLabel="Path Copied!" variant="blue" />
          <CopyableButton onClick={copyDataUri} copied={copiedUri} label="Copy Base64 URI" copiedLabel="URI Copied!" />
          <button onClick={(e) => { e.stopPropagation(); onDelete(asset); }}
            className="mt-0.5 inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium transition-colors hover:bg-red-500/20 hover:text-red-300"
            style={{ color: 'rgba(255,255,255,0.7)' }}>
            <MinusCircle className="h-3 w-3" /><span>Remove Blob</span>
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between border-t px-2.5 py-2" style={{ borderColor: 'var(--color-border)' }}>
        <div className="flex flex-col leading-tight min-w-0">
          <span className="truncate text-[11px] font-medium" style={{ color: 'var(--color-text-primary)' }}>{asset.filename}</span>
          <span className="text-[10px]" style={{ color: 'var(--color-text-tertiary)' }}>{formatSize(asset.size_bytes)} &middot; {formatDate(asset.uploaded_at)}</span>
        </div>
        <Tooltip.Provider delayDuration={300}>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <button className="rounded p-1 transition-colors hover:bg-[var(--color-surface-elevated)]" style={{ color: 'var(--color-text-tertiary)' }} aria-label="Asset details">
                <Database className="h-3.5 w-3.5" />
              </button>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content className="rounded-md px-2 py-1.5 text-[10px] font-mono shadow-lg" style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-primary)' }} sideOffset={4}>
                SHA-256: {asset.hash}
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        </Tooltip.Provider>
      </div>
    </motion.div>
  );
}

export function AssetManagerModal({ open, onOpenChange, assets, onDeleteAsset, onUpload, currentMarkdown = '' }: AssetManagerModalProps) {
  const { addToast } = useToast();
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [isDragging, setIsDragging] = useState(false);
  const [assetToDelete, setAssetToDelete] = useState<MediaAsset | null>(null);
  const [uploadedAssets, setUploadedAssets] = useState<MediaAsset[]>([]);
  const [scope, setScope] = useState<Scope>('page');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const allAssets = useMemo(() => [...assets, ...uploadedAssets], [assets, uploadedAssets]);

  const pageAssetPaths = useMemo(() => {
    const paths: string[] = [];
    for (const match of currentMarkdown.matchAll(/!\[[^\]]*\]\((\/assets\/[^)\s]+)\)/g)) paths.push(match[1]);
    for (const match of currentMarkdown.matchAll(/\bsrc=["'](\/assets\/[^"']+)["']/g)) paths.push(match[1]);
    return paths;
  }, [currentMarkdown]);

  const pagePathSet = useMemo(() => new Set(pageAssetPaths), [pageAssetPaths]);
  const pageAssets = useMemo(() => allAssets.filter((a) => pagePathSet.has(a.path)), [allAssets, pagePathSet]);

  useEffect(() => {
    if (open) setScope(pageAssets.length > 0 ? 'page' : 'all');
  }, [open, pageAssets.length]);

  const scopedAssets = scope === 'page' ? pageAssets : allAssets;

  const filteredAssets = useMemo(() => {
    return scopedAssets.filter((a) => {
      const matchesSearch = search === '' || a.filename.toLowerCase().includes(search.toLowerCase()) || a.hash.toLowerCase().includes(search.toLowerCase());
      const matchesType = activeFilter === 'all' || (activeFilter === 'video' ? a.mime_type.startsWith('video/') : a.mime_type === activeFilter);
      return matchesSearch && matchesType;
    });
  }, [scopedAssets, search, activeFilter]);

  const processFile = useCallback(async (file: File) => {
    const arrayBuffer = await file.arrayBuffer();
    let hashHex: string;
    try {
      const digest = await crypto.subtle.digest('SHA-256', arrayBuffer);
      hashHex = Array.from(new Uint8Array(digest).slice(0, 8)).map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch { hashHex = Math.random().toString(16).slice(2, 10) + '-' + Date.now().toString(36); }

    const dataUri = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

    const path = `/assets/${file.name.replace(/\s+/g, '-')}`;
    const newAsset: MediaAsset = { hash: hashHex, filename: file.name, path, mime_type: file.type || 'application/octet-stream', size_bytes: file.size, uploaded_at: new Date().toISOString(), base64_data: dataUri };
    registerAsset(path, dataUri);
    setUploadedAssets((prev) => [...prev, newAsset]);
    onUpload?.(newAsset);
    addToast(`Uploaded "${file.name}" - ready to use in documents.`, 'success');
    return newAsset;
  }, [onUpload, addToast]);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); if (e.currentTarget === e.target) setIsDragging(false); }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(false);
    for (const file of Array.from(e.dataTransfer.files)) {
      if (file.type.startsWith('image/') || file.type.startsWith('video/') || file.type === 'application/pdf') processFile(file);
    }
  }, [processFile]);
  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    for (const file of Array.from(e.target.files || [])) processFile(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [processFile]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
        </Dialog.Overlay>
        <Dialog.Content asChild>
          <motion.div initial={{ opacity: 0, y: 20, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 20, scale: 0.98 }}
            transition={{ type: 'spring', damping: 30, stiffness: 280 }}
            className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[92vw] max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border shadow-2xl"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
            {/* Header */}
            <div className="flex items-center justify-between gap-2 border-b px-4 py-4 sm:px-6" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: 'var(--color-accent-teal-bg)' }}>
                  <ImageIcon className="h-5 w-5" style={{ color: 'var(--color-accent-teal)' }} strokeWidth={1.75} />
                </div>
                <div>
                  <Dialog.Title className="text-[15px] font-bold leading-tight" style={{ color: 'var(--color-text-primary)' }}>
                    {scope === 'page' ? 'Page Assets' : 'Asset Library'}
                  </Dialog.Title>
                  <Dialog.Description className="text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
                    {scope === 'page'
                      ? `${pageAssets.length} asset${pageAssets.length !== 1 ? 's' : ''} on this page`
                      : `${allAssets.length} media assets in library`}
                  </Dialog.Description>
                </div>
              </div>
              <Dialog.Close asChild>
                <button className="rounded-md p-2 transition-colors hover:bg-[var(--color-surface-elevated)]" style={{ color: 'var(--color-text-secondary)' }} aria-label="Close asset library">
                  <X className="h-5 w-5" />
                </button>
              </Dialog.Close>
            </div>

            {/* Scope tabs */}
            <div className="flex items-center gap-1 border-b px-4 pt-2 sm:px-6" style={{ borderColor: 'var(--color-border)' }}>
              {([
                { id: 'page' as Scope, label: `This page (${pageAssets.length})` },
                { id: 'all' as Scope, label: `All assets (${allAssets.length})` },
              ]).map((tab) => (
                <button key={tab.id} onClick={() => setScope(tab.id)}
                  className="relative px-3 py-2 text-[12px] font-medium transition-colors"
                  style={{ color: scope === tab.id ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }}
                  aria-pressed={scope === tab.id}>
                  {tab.label}
                  {scope === tab.id && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full" style={{ background: 'var(--color-accent-teal)' }} />}
                </button>
              ))}
            </div>

            {/* Search + Filters */}
            <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:px-6" style={{ borderColor: 'var(--color-border)' }}>
              <div className="relative flex flex-1 items-center gap-2 rounded-md border px-3 py-2" style={{ borderColor: 'var(--color-border)', background: 'var(--color-bg)' }}>
                <Search className="h-4 w-4" style={{ color: 'var(--color-text-tertiary)' }} />
                <input type="text" placeholder="Search by filename or hash..." value={search} onChange={(e) => setSearch(e.target.value)}
                  className="flex-1 bg-transparent text-[13px] outline-none placeholder:text-[var(--color-text-tertiary)]" style={{ color: 'var(--color-text-primary)' }} />
                {search && <button onClick={() => setSearch('')} className="rounded p-0.5 hover:bg-[var(--color-surface-elevated)]" style={{ color: 'var(--color-text-tertiary)' }}><X className="h-3.5 w-3.5" /></button>}
              </div>
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
                {filterPills.map((pill) => (
                  <button key={pill.id} onClick={() => setActiveFilter(pill.id)}
                    className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all', activeFilter === pill.id ? 'text-[var(--color-accent-teal)]' : 'hover:bg-[var(--color-surface-elevated)]')}
                    style={{ background: activeFilter === pill.id ? 'var(--color-accent-teal-bg)' : 'transparent', color: activeFilter === pill.id ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)' }}>
                    {pill.icon}{pill.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Upload drop zone */}
            <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
              className={cn('relative mx-4 mt-4 mb-2 flex flex-col items-center gap-3 rounded-lg border-2 border-dashed px-4 py-4 text-center transition-all sm:mx-6 sm:flex-row sm:text-left', isDragging ? 'border-[var(--color-accent-teal)] bg-[var(--color-accent-teal-bg)]' : '')}
              style={{ borderColor: isDragging ? 'var(--color-accent-teal)' : 'var(--color-border)', background: isDragging ? 'var(--color-accent-teal-bg)' : 'var(--color-bg)' }}>
              <Upload className="h-5 w-5 shrink-0" style={{ color: isDragging ? 'var(--color-accent-teal)' : 'var(--color-text-tertiary)' }} />
              <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
                <span className="text-[12px] font-medium" style={{ color: 'var(--color-text-primary)' }}>{isDragging ? 'Drop files to upload to SQLite' : 'Drag and drop files here'}</span>
                <span className="text-[11px]" style={{ color: 'var(--color-text-tertiary)' }}>PNG, JPG, SVG, PDF, MP4, WebM accepted</span>
              </div>
              <input ref={fileInputRef} type="file" multiple accept="image/png,image/jpeg,image/svg+xml,image/gif,image/webp,application/pdf,video/mp4,video/webm,video/ogg" onChange={handleFileSelect} className="hidden" aria-hidden="true" />
              <button onClick={() => fileInputRef.current?.click()} className="rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors sm:ml-auto" style={{ background: 'var(--color-accent-teal)', color: 'white' }}>Browse files</button>
            </div>

            {/* Asset grid */}
            <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
              {filteredAssets.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <ImageIcon className="mb-3 h-12 w-12 opacity-30" strokeWidth={1.5} style={{ color: 'var(--color-text-tertiary)' }} />
                  <p className="text-[13px] font-medium" style={{ color: 'var(--color-text-secondary)' }}>
                    {scope === 'page' ? "This page doesn't reference any assets" : 'No assets found'}
                  </p>
                  <p className="mt-1 text-[12px]" style={{ color: 'var(--color-text-tertiary)' }}>
                    {scope === 'page' ? 'Insert an image or video in the editor, or browse all stored assets.' : 'Try adjusting your search or upload new media files.'}
                  </p>
                  {scope === 'page' && allAssets.length > 0 && (
                    <button onClick={() => setScope('all')} className="mt-3 rounded-md border px-3 py-1.5 text-[12px] font-medium transition-colors hover:bg-[var(--color-surface-elevated)]"
                      style={{ borderColor: 'var(--color-border)', color: 'var(--color-accent-teal)' }}>
                      Browse all {allAssets.length} assets
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                  <AnimatePresence mode="popLayout">
                    {filteredAssets.map((asset) => (
                      <AssetCard key={asset.hash} asset={asset} onDelete={(a) => setAssetToDelete(a)} />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 border-t px-4 py-3 sm:px-6" style={{ borderColor: 'var(--color-border)' }}>
              <span className="text-[11px] leading-snug" style={{ color: 'var(--color-text-tertiary)' }}>
                Showing {filteredAssets.length} of {assets.length} assets
                <span className="hidden sm:inline"> &middot; Offline-ready: base64 embedded</span>
              </span>
              <button className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-colors"
                style={{ background: 'var(--color-surface-elevated)', color: 'var(--color-text-secondary)' }}>
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Download All</span>
              </button>
            </div>
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>

      <ConfirmModal
        open={!!assetToDelete}
        onOpenChange={(o) => !o && setAssetToDelete(null)}
        title="Delete SHA-256 Blob from Storage?"
        description={`Remove media asset "${assetToDelete?.filename}" from the SQLite blobs table.`}
        details="References to this asset path in markdown documents will render as broken links. The underlying content-addressed data URI will be marked for garbage collection."
        confirmLabel="Remove Blob"
        variant="danger"
        iconName="alert"
        onConfirm={() => {
          if (assetToDelete && onDeleteAsset) onDeleteAsset(assetToDelete.hash);
          setAssetToDelete(null);
        }}
      />
    </Dialog.Root>
  );
}
