import { useMemo, useState } from 'react';
import { AppState, UhubPlugin } from '../types';
import { generatePluginsConf } from '../generators';
import { CodePreview } from './CodePreview';
import { Field, SectionBlock, ToggleRow, monoInputClass } from './FormFields';

interface PluginsMotdViewProps {
  state: AppState;
  onUpdatePlugins: (plugins: UhubPlugin[]) => void;
  onUpdateMotd: (motd: string) => void;
  onNotify: (msg: string) => void;
}

export function PluginsMotdView({
  state,
  onUpdatePlugins,
  onUpdateMotd,
  onNotify,
}: PluginsMotdViewProps) {
  const [tab, setTab] = useState<'plugins' | 'motd'>('plugins');
  const pluginsConf = useMemo(() => generatePluginsConf(state), [state]);

  const motdRendered = useMemo(() => {
    return state.motd
      .replace(/%h/g, state.uhub.hub_name)
      .replace(/%n/g, state.users[0]?.nick || 'Ivan_LAN')
      .replace(/%a/g, '192.168.1.42')
      .replace(/%u/g, '12');
  }, [state.motd, state.uhub.hub_name, state.users]);

  const togglePlugin = (id: string, enabled: boolean) => {
    onUpdatePlugins(state.plugins.map((p) => (p.id === id ? { ...p, enabled } : p)));
  };

  const updateParams = (id: string, params: string) => {
    onUpdatePlugins(state.plugins.map((p) => (p.id === id ? { ...p, params } : p)));
  };

  return (
    <div className="space-y-5">
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md">
        <button
          type="button"
          onClick={() => setTab('plugins')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'plugins'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Плагины (plugins.conf)
        </button>
        <button
          type="button"
          onClick={() => setTab('motd')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
            tab === 'motd'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Приветствие (motd.txt)
        </button>
      </div>

      {tab === 'plugins' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-7">
            <SectionBlock
              title="Модули uHub (/usr/lib/uhub/)"
              description="Включайте только нужные плагины, чтобы экономить оперативную память роутера."
            >
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.plugins.map((plugin) => (
                  <div key={plugin.id} className="py-3 first:pt-0 last:pb-0">
                    <ToggleRow
                      label={`${plugin.label} (${plugin.filename})`}
                      description={plugin.description}
                      checked={plugin.enabled}
                      onChange={(next) => togglePlugin(plugin.id, next)}
                    />
                    {plugin.enabled && (
                      <div className="mt-2 max-w-md">
                        <Field label="Параметры модуля">
                          <input
                            type="text"
                            value={plugin.params}
                            onChange={(e) => updateParams(plugin.id, e.target.value)}
                            placeholder="без параметров"
                            className={`${monoInputClass} py-1.5 text-xs`}
                          />
                        </Field>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </SectionBlock>
          </div>
          <div className="xl:col-span-5 xl:sticky xl:top-20">
            <CodePreview
              title="plugins.conf"
              path={state.uhub.file_plugins}
              filename="plugins.conf"
              code={pluginsConf}
              onNotify={onNotify}
              maxHeightClass="max-h-[calc(100vh-11rem)]"
            />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          <div className="xl:col-span-6 space-y-4">
            <SectionBlock
              title="Редактор motd.txt"
              description="Поддерживаемые подстановки: %h название хаба · %n ник · %a IP-адрес · %u онлайн."
            >
              <textarea
                rows={16}
                value={state.motd}
                onChange={(e) => onUpdateMotd(e.target.value)}
                className={`${monoInputClass} leading-relaxed resize-y`}
              />
            </SectionBlock>
            <CodePreview
              title="Файл motd.txt"
              path={`${state.openwrt.base_dir}/motd.txt`}
              filename="motd.txt"
              code={state.motd}
              onNotify={onNotify}
              maxHeightClass="max-h-[260px]"
            />
          </div>
          <div className="xl:col-span-6 xl:sticky xl:top-20">
            <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Предпросмотр в клиенте DC++
                </span>
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  AirDC++ / FlylinkDC++
                </span>
              </div>
              <div className="p-5 bg-slate-50/40 dark:bg-slate-950/60 font-mono text-[12px] leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                <div className="text-teal-700 dark:text-teal-400 mb-2">
                  *** Подключено к {state.uhub.hub_name}...
                </div>
                <div className="text-slate-500 dark:text-slate-400 mb-3">
                  *** &lt;Hub-Security&gt;
                </div>
                <div>{motdRendered}</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
