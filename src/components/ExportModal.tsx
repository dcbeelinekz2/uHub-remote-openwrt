import { useRef, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { AppState } from '../types';
import { generateBundleScript, generateUhubConf, generatePluginsConf, generateRulesTxt, generateInitScript } from '../generators';
import { downloadFile } from '../utils';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  state: AppState;
  onImportState: (next: AppState) => void;
  onNotify: (msg: string) => void;
}

export function ExportModal({
  open,
  onClose,
  state,
  onImportState,
  onNotify,
}: ExportModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  if (!open) return null;

  const handleExportJson = () => {
    const payload = JSON.stringify(state, null, 2);
    downloadFile('uhub-openwrt-profile.json', payload, 'application/json;charset=utf-8');
    onNotify('Профиль сохранён в uhub-openwrt-profile.json');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || !parsed.uhub || !parsed.openwrt || !Array.isArray(parsed.users)) {
          setImportError('Неверный формат JSON-профиля uHub Studio.');
          return;
        }
        onImportState(parsed as AppState);
        onNotify(`Загружен профиль: ${parsed.profileName || file.name}`);
        onClose();
      } catch {
        setImportError('Не удалось разобрать JSON-файл.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="export-modal-title"
            className="text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            Экспорт и импорт конфигурации
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
              Скачать отдельные файлы
            </div>
            <div className="grid grid-cols-2 gap-2">
              {[
                {
                  name: 'deploy-uhub.sh',
                  desc: 'Полный установщик',
                  action: () => downloadFile('deploy-uhub.sh', generateBundleScript(state)),
                },
                {
                  name: 'uhub.conf',
                  desc: 'Основной конфиг',
                  action: () => downloadFile('uhub.conf', generateUhubConf(state)),
                },
                {
                  name: 'plugins.conf',
                  desc: 'Список плагинов',
                  action: () => downloadFile('plugins.conf', generatePluginsConf(state)),
                },
                {
                  name: 'rules.txt',
                  desc: 'Правила доступа ACL',
                  action: () => downloadFile('rules.txt', generateRulesTxt(state)),
                },
                {
                  name: 'motd.txt',
                  desc: 'Приветствие чата',
                  action: () => downloadFile('motd.txt', state.motd),
                },
                {
                  name: 'uhub (init.d)',
                  desc: 'Скрипт procd',
                  action: () => downloadFile('uhub', generateInitScript(state)),
                },
              ].map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => {
                    item.action();
                    onNotify(`Скачан файл: ${item.name}`);
                  }}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-md border border-slate-200 dark:border-slate-700 hover:border-teal-600 dark:hover:border-teal-500 text-left transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-mono font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {item.desc}
                    </div>
                  </div>
                  <Download className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Резервная копия профиля (JSON)
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Сохраните все настройки, пользователей, правила ACL и свои скрипты в один JSON-файл, чтобы перенести их на другой компьютер.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Экспортировать JSON</span>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Импортировать JSON</span>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportFile}
                className="hidden"
              />
            </div>
            {importError && (
              <p className="text-xs text-rose-600 dark:text-rose-400">{importError}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
