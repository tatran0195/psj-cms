// Fumadocs-style <TypeTable> — documents component props / API object fields.
//
//   <TypeTable
//     type={{
//       name:    { type: 'string', description: 'Display name', required: true },
//       ttl:     { type: 'number', description: 'Seconds to live', default: '3600' },
//       onSave:  { type: '(md: string) => void', description: 'Commit callback' },
//     }}
//   />

interface TypeEntry {
  type: string;
  description?: string;
  default?: string;
  required?: boolean;
}

interface TypeTableProps {
  type: Record<string, TypeEntry>;
}

export function TypeTable({ type }: TypeTableProps) {
  const entries = Object.entries(type ?? {});
  if (entries.length === 0) return null;

  return (
    <div className="my-5 overflow-x-auto rounded-lg border not-prose" style={{ borderColor: 'var(--color-border)' }}>
      <table className="w-full border-collapse text-left text-[13px]">
        <thead style={{ background: 'var(--color-surface-elevated)' }}>
          <tr>
            <th className="border-b px-3 py-2.5 font-semibold" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>Prop</th>
            <th className="border-b px-3 py-2.5 font-semibold" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>Type</th>
            <th className="border-b px-3 py-2.5 font-semibold" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-primary)' }}>Default</th>
          </tr>
        </thead>
        <tbody>
          {entries.map(([name, entry]) => (
            <tr key={name} className="align-top transition-colors hover:bg-[var(--color-surface-elevated)]/50">
              <td className="border-b px-3 py-2.5" style={{ borderColor: 'var(--color-border)' }}>
                <code className="font-mono text-[12px] font-semibold" style={{ color: 'var(--color-accent-teal)' }}>
                  {name}
                  {entry.required && <span style={{ color: '#f87171' }}>*</span>}
                </code>
                {entry.description && (
                  <p className="mt-1 text-[12px] leading-snug" style={{ color: 'var(--color-text-tertiary)' }}>
                    {entry.description}
                  </p>
                )}
              </td>
              <td className="border-b px-3 py-2.5" style={{ borderColor: 'var(--color-border)' }}>
                <code
                  className="rounded px-1.5 py-0.5 font-mono text-[11.5px]"
                  style={{ background: 'var(--color-accent-blue-bg)', color: 'var(--color-accent-blue)' }}
                >
                  {entry.type}
                </code>
              </td>
              <td className="border-b px-3 py-2.5 font-mono text-[12px]" style={{ borderColor: 'var(--color-border)', color: 'var(--color-text-secondary)' }}>
                {entry.default ?? <span style={{ color: 'var(--color-text-tertiary)' }}>—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
