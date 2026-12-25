import { useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { AclRule, AppState, RuleAction, RuleTarget } from '../types';
import { generateRulesTxt } from '../generators';
import { uid } from '../utils';
import { CodePreview } from './CodePreview';
import { Field, SectionBlock, inputClass, monoInputClass } from './FormFields';

interface RulesViewProps {
  state: AppState;
  onUpdateRules: (rules: AclRule[]) => void;
  onNotify: (msg: string) => void;
}

const ACTION_LABELS: Record<RuleAction, string> = {
  allow: 'Разрешить (allow)',
  deny: 'Запретить (deny)',
  ban: 'Бан (ban)',
};

const TARGET_LABELS: Record<RuleTarget, string> = {
  ip: 'IP / CIDR',
  nick: 'Ник / маска',
  cid: 'CID клиента',
  client: 'User-Agent',
};

export function RulesView({ state, onUpdateRules, onNotify }: RulesViewProps) {
  const [action, setAction] = useState<RuleAction>('deny');
  const [target, setTarget] = useState<RuleTarget>('ip');
  const [value, setValue] = useState('');
  const [comment, setComment] = useState('');
  const [filterAction, setFilterAction] = useState<string>('all');

  const rulesText = useMemo(() => generateRulesTxt(state), [state]);

  const filtered = useMemo(
    () =>
      state.rules.filter((r) =>
        filterAction === 'all' ? true : r.action === filterAction
      ),
    [state.rules, filterAction]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const val = value.trim();
    if (!val) return;
    const rule: AclRule = {
      id: uid('rule'),
      action,
      target,
      value: val,
      comment: comment.trim(),
      enabled: true,
    };
    onUpdateRules([...state.rules, rule]);
    setValue('');
    setComment('');
    onNotify(`Добавлено правило: ${action}_${target} ${val}`);
  };

  const handleQuickTemplate = (preset: Omit<AclRule, 'id' | 'enabled'>) => {
    onUpdateRules([...state.rules, { ...preset, id: uid('rule'), enabled: true }]);
    onNotify(`Добавлен шаблон: ${preset.value}`);
  };

  const handleToggle = (id: string) => {
    onUpdateRules(
      state.rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const handleDelete = (id: string) => {
    onUpdateRules(state.rules.filter((r) => r.id !== id));
    onNotify('Правило удалено');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-7 space-y-5">
        <SectionBlock
          title="Добавить правило доступа (ACL)"
          description="Порядок строк важен: uHub проверяет правила сверху вниз. Используйте маски * и подсети CIDR."
        >
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <Field label="Действие" className="sm:col-span-3">
              <select
                value={action}
                onChange={(e) => setAction(e.target.value as RuleAction)}
                className={inputClass}
              >
                {(Object.keys(ACTION_LABELS) as RuleAction[]).map((a) => (
                  <option key={a} value={a}>
                    {ACTION_LABELS[a]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Критерий" className="sm:col-span-3">
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value as RuleTarget)}
                className={inputClass}
              >
                {(Object.keys(TARGET_LABELS) as RuleTarget[]).map((t) => (
                  <option key={t} value={t}>
                    {TARGET_LABELS[t]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Значение" className="sm:col-span-3">
              <input
                type="text"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={target === 'ip' ? '192.168.10.0/24' : '*bot*'}
                className={monoInputClass}
              />
            </Field>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Добавить</span>
              </button>
            </div>
            <Field label="Пояснение (будет комментарием в файле)" className="sm:col-span-12">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Например: запрет гостевой Wi-Fi подсети"
                className={inputClass}
              />
            </Field>
          </form>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Быстрые шаблоны:
            </span>
            <button
              type="button"
              onClick={() =>
                handleQuickTemplate({
                  action: 'allow',
                  target: 'ip',
                  value: '192.168.0.0/16',
                  comment: 'Все частные сети 192.168.x.x',
                })
              }
              className="text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
            >
              + LAN 192.168.0.0/16
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button
              type="button"
              onClick={() =>
                handleQuickTemplate({
                  action: 'allow',
                  target: 'ip',
                  value: '100.64.0.0/10',
                  comment: 'Tailscale / CGNAT подсеть',
                })
              }
              className="text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
            >
              + Tailscale 100.64.0.0/10
            </button>
            <span className="text-slate-300 dark:text-slate-700">·</span>
            <button
              type="button"
              onClick={() =>
                handleQuickTemplate({
                  action: 'deny',
                  target: 'client',
                  value: '*spam*',
                  comment: 'Блокировка спам-клиентов',
                })
              }
              className="text-[11px] font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
            >
              + Запрет спам-клиента
            </button>
          </div>
        </SectionBlock>

        <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 tabular-nums">
              Показано: {filtered.length} из {state.rules.length}
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
              {[
                { id: 'all', label: 'Все' },
                { id: 'allow', label: 'Allow' },
                { id: 'deny', label: 'Deny' },
                { id: 'ban', label: 'Ban' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterAction(t.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    filterAction === t.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Список правил пуст. Добавьте правило выше или выберите быстрый шаблон.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4 w-10">Вкл</th>
                    <th className="py-2.5 px-4">Директива</th>
                    <th className="py-2.5 px-4">Значение</th>
                    <th className="py-2.5 px-4">Комментарий</th>
                    <th className="py-2.5 px-4 w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
                  {filtered.map((rule) => {
                    const actionColor =
                      rule.action === 'allow'
                        ? 'text-teal-700 dark:text-teal-400'
                        : rule.action === 'ban'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-700 dark:text-amber-400';
                    return (
                      <tr
                        key={rule.id}
                        className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                          !rule.enabled ? 'opacity-55' : ''
                        }`}
                      >
                        <td className="py-2.5 px-4">
                          <input
                            type="checkbox"
                            checked={rule.enabled}
                            onChange={() => handleToggle(rule.id)}
                            aria-label={`Включить правило ${rule.value}`}
                            className="rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                          />
                        </td>
                        <td className={`py-2.5 px-4 font-mono text-xs font-medium whitespace-nowrap ${actionColor}`}>
                          {rule.action}_{rule.target}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {rule.value}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-[220px] truncate">
                          {rule.comment || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDelete(rule.id)}
                            aria-label={`Удалить правило ${rule.value}`}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="xl:col-span-5 xl:sticky xl:top-20">
        <CodePreview
          title="rules.txt"
          path={state.uhub.file_acl}
          filename="rules.txt"
          code={rulesText}
          onNotify={onNotify}
          maxHeightClass="max-h-[calc(100vh-11rem)]"
        />
      </div>
    </div>
  );
}
