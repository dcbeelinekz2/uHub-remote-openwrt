import { useMemo, useState } from 'react';
import { Copy, Plus, Search, Trash2 } from 'lucide-react';
import { AppState, CustomScript, ScriptCategory } from '../types';
import { buildBuiltInScripts } from '../scriptsLibrary';
import { copyToClipboard, uid } from '../utils';
import { CodePreview } from './CodePreview';
import { Field, inputClass, monoInputClass } from './FormFields';

interface ScriptsViewProps {
  state: AppState;
  onUpdateCustomScripts: (scripts: CustomScript[]) => void;
  onNotify: (msg: string) => void;
}

const CATEGORY_LABELS: Record<'all' | ScriptCategory, string> = {
  all: 'Все',
  deploy: 'Установка',
  security: 'Защита',
  monitoring: 'Мониторинг',
  maintenance: 'Обслуживание',
  users: 'Пользователи',
};

export function ScriptsView({
  state,
  onUpdateCustomScripts,
  onNotify,
}: ScriptsViewProps) {
  const builtIn = useMemo(() => buildBuiltInScripts(state), [state]);
  const allScripts = useMemo(
    () => [...builtIn, ...state.customScripts],
    [builtIn, state.customScripts]
  );

  const [selectedId, setSelectedId] = useState<string>(builtIn[0]?.id || 'install-uhub');
  const [category, setCategory] = useState<'all' | ScriptCategory>('all');
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);

  // New custom script form
  const [newTitle, setNewTitle] = useState('');
  const [newFilename, setNewFilename] = useState('');
  const [newCategory, setNewCategory] = useState<ScriptCategory>('maintenance');
  const [newDesc, setNewDesc] = useState('');
  const [newCron, setNewCron] = useState('');
  const [newContent, setNewContent] = useState('#!/bin/sh\n# Ваш скрипт для OpenWrt\n\n');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allScripts.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (!q) return true;
      return (
        s.title.toLowerCase().includes(q) ||
        s.filename.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [allScripts, category, search]);

  const activeScript = useMemo(
    () => allScripts.find((s) => s.id === selectedId) || filtered[0] || allScripts[0],
    [allScripts, filtered, selectedId]
  );

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    const filename = (newFilename.trim() || 'custom-script.sh').replace(/[^a-zA-Z0-9._-]/g, '-');
    if (!title) return;

    const item: CustomScript = {
      id: uid('scr'),
      title,
      filename: filename.endsWith('.sh') ? filename : `${filename}.sh`,
      category: newCategory,
      description: newDesc.trim() || 'Пользовательский скрипт OpenWrt.',
      cronHint: newCron.trim() || 'Запускается вручную по SSH',
      content: newContent,
      isCustom: true,
    };

    onUpdateCustomScripts([...state.customScripts, item]);
    setSelectedId(item.id);
    setCreating(false);
    setNewTitle('');
    setNewFilename('');
    setNewDesc('');
    setNewCron('');
    setNewContent('#!/bin/sh\n# Ваш скрипт для OpenWrt\n\n');
    onNotify(`Сохранён скрипт: ${item.filename}`);
  };

  const handleDeleteCustom = (id: string, filename: string) => {
    onUpdateCustomScripts(state.customScripts.filter((s) => s.id !== id));
    if (selectedId === id) {
      setSelectedId('install-uhub');
    }
    onNotify(`Удалён скрипт: ${filename}`);
  };

  const handleCopyCron = async (cronLine: string) => {
    const ok = await copyToClipboard(cronLine);
    if (ok) onNotify('Строка cron скопирована');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* Left list */}
      <div className="xl:col-span-5 space-y-4">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Найти скрипт..."
              className={`${inputClass} pl-9 py-1.5 text-xs`}
            />
          </div>
          <button
            type="button"
            onClick={() => setCreating((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Свой скрипт</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
          {(Object.keys(CATEGORY_LABELS) as Array<'all' | ScriptCategory>).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {creating && (
          <form
            onSubmit={handleCreateCustom}
            className="border border-teal-200 dark:border-teal-900/60 bg-white dark:bg-slate-900 rounded-lg p-4 space-y-3"
          >
            <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Новый пользовательский скрипт
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Название">
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Проверка диска USB"
                  className={`${inputClass} py-1.5 text-xs`}
                />
              </Field>
              <Field label="Имя файла">
                <input
                  type="text"
                  required
                  value={newFilename}
                  onChange={(e) => setNewFilename(e.target.value)}
                  placeholder="check-usb.sh"
                  className={`${monoInputClass} py-1.5 text-xs`}
                />
              </Field>
              <Field label="Категория">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as ScriptCategory)}
                  className={`${inputClass} py-1.5 text-xs`}
                >
                  {(Object.keys(CATEGORY_LABELS) as Array<'all' | ScriptCategory>)
                    .filter((k) => k !== 'all')
                    .map((k) => (
                      <option key={k} value={k}>
                        {CATEGORY_LABELS[k]}
                      </option>
                    ))}
                </select>
              </Field>
              <Field label="Подсказка cron (опц.)">
                <input
                  type="text"
                  value={newCron}
                  onChange={(e) => setNewCron(e.target.value)}
                  placeholder="0 * * * * ..."
                  className={`${monoInputClass} py-1.5 text-xs`}
                />
              </Field>
            </div>
            <Field label="Описание">
              <input
                type="text"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Что делает этот скрипт"
                className={`${inputClass} py-1.5 text-xs`}
              />
            </Field>
            <Field label="Содержимое (BusyBox ash)">
              <textarea
                rows={6}
                required
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                className={`${monoInputClass} text-xs resize-y`}
              />
            </Field>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreating(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-teal-700 hover:bg-teal-800 text-white cursor-pointer"
              >
                Сохранить скрипт
              </button>
            </div>
          </form>
        )}

        <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
              Скрипты не найдены.
            </div>
          ) : (
            filtered.map((script) => {
              const isSelected = activeScript?.id === script.id;
              return (
                <button
                  key={script.id}
                  type="button"
                  onClick={() => setSelectedId(script.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-teal-50/80 dark:bg-teal-500/10'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className={`text-[13px] font-semibold truncate ${
                          isSelected
                            ? 'text-teal-800 dark:text-teal-300'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {script.title}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {script.filename} · {CATEGORY_LABELS[script.category]}
                        {script.isCustom ? ' · свой' : ''}
                      </div>
                    </div>
                    {script.isCustom && (
                      <span
                        role="button"
                        tabIndex={0}
                        aria-label={`Удалить ${script.filename}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteCustom(script.id, script.filename);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.stopPropagation();
                            handleDeleteCustom(script.id, script.filename);
                          }
                        }}
                        className="p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                    {script.description}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right preview */}
      <div className="xl:col-span-7 xl:sticky xl:top-20 space-y-3">
        {activeScript && (
          <>
            <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {activeScript.title}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {activeScript.description}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                  <span>Запуск / cron:</span>
                  <span className="text-teal-700 dark:text-teal-400">{activeScript.cronHint}</span>
                  {activeScript.cronHint.includes('*') && (
                    <button
                      type="button"
                      onClick={() => handleCopyCron(activeScript.cronHint)}
                      className="inline-flex items-center gap-1 text-slate-500 hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>копировать</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            <CodePreview
              title={activeScript.filename}
              path="Параметры подставляются автоматически из текущего профиля"
              filename={activeScript.filename}
              code={activeScript.content}
              onNotify={onNotify}
              maxHeightClass="max-h-[calc(100vh-16rem)]"
            />
          </>
        )}
      </div>
    </div>
  );
}
