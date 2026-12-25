import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { copyToClipboard, countLines, downloadFile } from '../utils';

interface CodePreviewProps {
  title: string;
  path?: string;
  filename: string;
  code: string;
  onNotify?: (msg: string) => void;
  maxHeightClass?: string;
}

function renderLine(line: string, index: number) {
  const trimmed = line.trimStart();

  if (trimmed.startsWith('#')) {
    return (
      <span className="text-slate-500 dark:text-slate-500 italic">{line}</span>
    );
  }

  // UCI / shell variable assignment or config key = value
  const eqIdx = line.indexOf('=');
  if (
    eqIdx > 0 &&
    !trimmed.startsWith('uci ') &&
    !trimmed.startsWith('if ') &&
    !trimmed.startsWith('nft ') &&
    !trimmed.startsWith('iptables ') &&
    !trimmed.startsWith('echo ') &&
    !trimmed.startsWith('printf ')
  ) {
    const key = line.slice(0, eqIdx);
    const val = line.slice(eqIdx + 1);
    return (
      <>
        <span className="text-teal-700 dark:text-teal-300">{key}</span>
        <span className="text-slate-400">=</span>
        <span className="text-slate-800 dark:text-slate-100">{val}</span>
      </>
    );
  }

  // ACL / plugin directives
  const directiveMatch = line.match(
    /^(\s*)(plugin|allow_ip|deny_ip|ban_ip|allow_nick|deny_nick|ban_nick|allow_cid|deny_cid|ban_cid|allow_client|deny_client|ban_client|config|option)(\s+)(.*)$/
  );
  if (directiveMatch) {
    const [, indent, kw, space, rest] = directiveMatch;
    return (
      <>
        {indent}
        <span className="text-teal-700 dark:text-teal-300 font-medium">{kw}</span>
        {space}
        <span className="text-slate-800 dark:text-slate-100">{rest}</span>
      </>
    );
  }

  // Shell commands highlight
  if (
    trimmed.startsWith('uci ') ||
    trimmed.startsWith('nft ') ||
    trimmed.startsWith('iptables ') ||
    trimmed.startsWith('opkg ') ||
    trimmed.startsWith('procd_') ||
    trimmed.startsWith('openssl ') ||
    trimmed.startsWith('uhub-passwd ') ||
    trimmed.startsWith('sysctl ')
  ) {
    const spIdx = line.indexOf(' ');
    if (spIdx > 0) {
      return (
        <>
          <span className="text-amber-700 dark:text-amber-300 font-medium">
            {line.slice(0, spIdx)}
          </span>
          <span className="text-slate-800 dark:text-slate-100">
            {line.slice(spIdx)}
          </span>
        </>
      );
    }
  }

  // index used as key by caller
  void index;
  return <span className="text-slate-800 dark:text-slate-200">{line}</span>;
}

export function CodePreview({
  title,
  path,
  filename,
  code,
  onNotify,
  maxHeightClass = 'max-h-[600px]',
}: CodePreviewProps) {
  const [copied, setCopied] = useState(false);
  const lines = code.split('\n');
  const totalLines = countLines(code.trimEnd());

  const handleCopy = async () => {
    const ok = await copyToClipboard(code);
    if (ok) {
      setCopied(true);
      onNotify?.(`Скопировано: ${filename}`);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = () => {
    downloadFile(filename, code);
    onNotify?.(`Скачан файл: ${filename}`);
  };

  return (
    <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden flex flex-col">
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
            {title}
          </div>
          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
            {path ? `${path} · ` : ''}
            {totalLines} строк
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            <span>{copied ? 'Готово' : 'Копировать'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Скачать</span>
          </button>
        </div>
      </div>
      <div className={`overflow-auto bg-slate-50/40 dark:bg-slate-950/60 ${maxHeightClass}`}>
        <pre className="p-4 text-[12px] leading-[1.6] font-mono m-0">
          <code>
            {lines.map((line, i) => (
              <div key={i} className="flex">
                <span
                  className="select-none pr-4 text-right text-slate-400 dark:text-slate-600 tabular-nums shrink-0"
                  style={{ minWidth: '2.5rem' }}
                >
                  {i + 1}
                </span>
                <span className="whitespace-pre">{renderLine(line, i) || ' '}</span>
              </div>
            ))}
          </code>
        </pre>
      </div>
    </div>
  );
}
