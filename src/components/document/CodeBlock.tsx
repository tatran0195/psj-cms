import { useState, useCallback } from 'react';
import { Check, Copy } from 'lucide-react';

interface CodeBlockProps {
  language?: string;
  code: string;
}

// Lightweight token highlighter — colors keywords, strings, comments, numbers.
function highlight(code: string, language?: string): string {
  const lang = (language || '').toLowerCase();
  const isCodeLang = ['ts', 'tsx', 'js', 'jsx', 'typescript', 'javascript', 'bash', 'sh', 'json', 'http'].includes(lang);

  // Escape HTML first
  let out = code
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  if (!isCodeLang) return out;

  if (lang === 'json') {
    out = out
      .replace(/("(?:[^"\\]|\\.)*")(\s*:)/g, '<span class="text-blue-300">$1</span>$2')
      .replace(/:\s*("(?:[^"\\]|\\.)*")/g, ': <span class="text-green-300">$1</span>')
      .replace(/\b(true|false|null)\b/g, '<span class="text-orange-300">$1</span>')
      .replace(/\b(\d+\.?\d*)\b/g, '<span class="text-orange-300">$1</span>');
    return out;
  }

  if (lang === 'bash' || lang === 'sh') {
    out = out
      .replace(/(^|\n)(\s*#.*)/g, '$1<span class="text-slate-500">$2</span>')
      .replace(/(^|\n)(\$\s)/g, '$1<span class="text-teal-300">$2</span>')
      .replace(/("[^"]*")/g, '<span class="text-green-300">$1</span>');
    return out;
  }

  // TS/JS/HTTP-ish highlighting via placeholders to avoid nested matches.
  const placeholders: string[] = [];
  const stash = (html: string) => {
    placeholders.push(html);
    return `\u0000${placeholders.length - 1}\u0000`;
  };

  // Comments
  out = out.replace(/(\/\/[^\n]*)/g, (m) => stash(`<span class="text-slate-500">${m}</span>`));
  // Strings (single, double, template)
  out = out.replace(/(`[^`]*`|"[^"]*"|'[^']*')/g, (m) => stash(`<span class="text-green-300">${m}</span>`));

  // Keywords
  const keywords = ['const', 'let', 'var', 'function', 'return', 'await', 'async', 'import', 'from', 'export', 'default', 'if', 'else', 'for', 'while', 'new', 'class', 'extends', 'interface', 'type', 'enum', 'true', 'false', 'null', 'undefined', 'typeof'];
  out = out.replace(new RegExp(`\\b(${keywords.join('|')})\\b`, 'g'), '<span class="text-purple-400">$1</span>');
  // Booleans / numbers
  out = out.replace(/\b(\d+\.?\d*)\b/g, '<span class="text-orange-300">$1</span>');
  // Function calls
  out = out.replace(/\b([a-zA-Z_$][\w$]*)\s*(\()/g, '<span class="text-blue-300">$1</span>$2');

  // Restore placeholders
  out = out.replace(/\u0000(\d+)\u0000/g, (_m, i) => placeholders[Number(i)]);
  return out;
}

export function CodeBlock({ language, code }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }, [code]);

  const highlighted = highlight(code, language);

  return (
    <div className="group/code my-5 overflow-hidden rounded-lg border border-[#1e293b] bg-[#0d1117]" data-code-block>
      <div className="flex items-center justify-between border-b border-[#1e293b] px-4 py-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
          {language || 'text'}
        </span>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
          aria-label="Copy code"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed">
        <code
          className="font-mono text-slate-200"
          dangerouslySetInnerHTML={{ __html: highlighted }}
        />
      </pre>
    </div>
  );
}
