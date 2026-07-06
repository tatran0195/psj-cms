import { FileText, GraduationCap, Code2, Rocket, HelpCircle, FolderTree } from 'lucide-react';
import type { DocumentTemplate } from '../../core/types';
import { documentTemplates } from '../../shared/data';
import { cn } from '../../utils/cn';

const iconMap: Record<string, React.ReactNode> = {
  FileText: <FileText className="h-5 w-5" strokeWidth={1.75} />,
  GraduationCap: <GraduationCap className="h-5 w-5" strokeWidth={1.75} />,
  Code2: <Code2 className="h-5 w-5" strokeWidth={1.75} />,
  Rocket: <Rocket className="h-5 w-5" strokeWidth={1.75} />,
  HelpCircle: <HelpCircle className="h-5 w-5" strokeWidth={1.75} />,
  FolderTree: <FolderTree className="h-5 w-5" strokeWidth={1.75} />,
};

interface TemplateSelectorGridProps {
  mode: 'file' | 'folder';
  selected: string;
  onSelect: (id: string) => void;
}

export function TemplateSelectorGrid({ mode, selected, onSelect }: TemplateSelectorGridProps) {
  const templates = documentTemplates.filter((t) => t.type === mode);

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {templates.map((t: DocumentTemplate) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onSelect(t.id)}
          className={cn(
            'flex flex-col items-start gap-1.5 rounded-lg border p-3 text-left transition-all',
          )}
          style={{
            borderColor: selected === t.id ? 'var(--color-accent-teal)' : 'var(--color-border)',
            background: selected === t.id ? 'var(--color-accent-teal-bg)' : 'var(--color-bg)',
          }}
        >
          <span style={{ color: selected === t.id ? 'var(--color-accent-teal)' : 'var(--color-text-secondary)' }}>
            {iconMap[t.iconName] || <FileText className="h-5 w-5" />}
          </span>
          <span className="text-[12px] font-semibold" style={{ color: 'var(--color-text-primary)' }}>{t.label}</span>
          <span className="text-[10px] leading-snug" style={{ color: 'var(--color-text-tertiary)' }}>{t.description}</span>
        </button>
      ))}
    </div>
  );
}
