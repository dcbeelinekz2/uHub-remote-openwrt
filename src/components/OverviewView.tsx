import { AlertTriangle, ArrowRight, CheckCircle2, Copy, Download, XCircle } from 'lucide-react';
import { AppState, ConfigCheck, NavSection } from '../types';
import { HUB_PRESETS } from '../defaults';
import { generateBundleScript, getHubUri } from '../generators';
import { copyToClipboard, downloadFile } from '../utils';

interface OverviewViewProps {
  state: AppState;
  checks: ConfigCheck[];
  onApplyPreset: (presetId: string) => void;
  onNavigate: (section: NavSection) => void;
  onNotify: (msg: string) => void;
  onOpenExport: () => void;
}

export function OverviewView({
  state,
  checks,
  onApplyPreset,
  onNavigate,
  onNotify,
  onOpenExport,
}: OverviewViewProps) {
  const uri = getHubUri(state);
  const activeUsers = state.users.filter((u) => u.enabled).length;
  const activeRules = state.rules.filter((r) => r.enabled).length;
  const activePlugins = state.plugins.filter((p) => p.enabled).length;
  const errors = checks.filter((c) => c.severity === 'error');
  const warnings = checks.filter((c) => c.severity === 'warning');

  const sshTarget = `${state.openwrt.ssh_user}@${state.openwrt.router_host}`;
  const sshPortFlag = state.openwrt.ssh_port !== 22 ? ` -p ${state.openwrt.ssh_port}` : '';
  const sshOneLiner = `scp${sshPortFlag} deploy-uhub.sh ${sshTarget}:/tmp/ && ssh${sshPortFlag} ${sshTarget} "sh /tmp/deploy-uhub.sh"`;

  const handleCopyUri = async () => {
    const ok = await copyToClipboard(uri);
    if (ok) onNotify(`Адрес скопирован: ${uri}`);
  };

  const handleCopySsh = async () => {
    const ok = await copyToClipboard(sshOneLiner);
    if (ok) onNotify('Команда SSH скопирована');
  };

  const handleDownloadBundle = () => {
    downloadFile('deploy-uhub.sh', generateBundleScript(state));
    onNotify('Скачан скрипт установки deploy-uhub.sh');
  };

  return (
    <div className="space-y-6">
      {/* Summary Header Card */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
              {state.uhub.hub_name}
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              {state.uhub.hub_description}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
              <button
                type="button"
                onClick={handleCopyUri}
                className="inline-flex items-center gap-1.5 font-medium text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
                title="Скопировать адрес хаба"
              >
                <span>{uri}</span>
                <Copy className="w-3.5 h-3.5" />
              </button>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span>{state.uhub.tls_require ? 'Только TLS (ADCS)' : state.uhub.tls_enable ? 'ADC + ADCS' : 'Без TLS (ADC)'}</span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span>{state.openwrt.firewall_engine === 'fw4' ? 'OpenWrt fw4 (nftables)' : 'OpenWrt fw3 (iptables)'}</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenExport}
              className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Экспорт / Импорт JSON
            </button>
            <button
              type="button"
              onClick={handleDownloadBundle}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Скачать deploy-uhub.sh</span>
            </button>
          </div>
        </div>

        {/* Clean metric strip */}
        <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Лимит пользователей</div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {state.uhub.max_users}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {state.uhub.registered_users_only ? 'Только по паролю' : 'Свободный вход'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Активные аккаунты</div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {activeUsers}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Всего в списке: {state.users.length}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Правила доступа ACL</div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {activeRules}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              Плагинов включено: {activePlugins}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Проверка конфигурации</div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-1">
              {errors.length > 0 ? (
                <span className="text-rose-600 dark:text-rose-400">{errors.length} ош.</span>
              ) : warnings.length > 0 ? (
                <span className="text-amber-600 dark:text-amber-400">{warnings.length} пред.</span>
              ) : (
                <span className="text-teal-700 dark:text-teal-400">OK</span>
              )}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {errors.length === 0 && warnings.length === 0
                ? 'Ошибок не найдено'
                : `Ошибок: ${errors.length} · Предупреждений: ${warnings.length}`}
            </div>
          </div>
        </div>
      </div>

      {/* Presets */}
      <section>
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Быстрые профили настроек
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Применяют готовые параметры сети, TLS и буферов
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {HUB_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset.id)}
              className="text-left border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-600 dark:hover:border-teal-500 rounded-lg p-4 transition-colors cursor-pointer group flex flex-col justify-between"
            >
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-teal-700 dark:group-hover:text-teal-400 transition-colors">
                  {preset.name}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {preset.description}
                </p>
              </div>
              <div className="mt-3 text-xs font-medium text-teal-700 dark:text-teal-400 inline-flex items-center gap-1">
                <span>Применить</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Two-column split: Checks + SSH deploy */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Автоматические проверки конфигурации
            </h3>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {checks.length} правил
            </span>
          </div>
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {checks.map((c) => {
              const Icon =
                c.severity === 'error'
                  ? XCircle
                  : c.severity === 'warning'
                  ? AlertTriangle
                  : CheckCircle2;
              const colorClass =
                c.severity === 'error'
                  ? 'text-rose-600 dark:text-rose-400'
                  : c.severity === 'warning'
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-teal-700 dark:text-teal-400';

              return (
                <li
                  key={c.id}
                  className="px-5 py-3.5 flex items-start justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${colorClass}`} />
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-slate-900 dark:text-slate-100">
                        {c.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {c.detail}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(c.section)}
                    className="text-xs font-medium text-teal-700 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer mt-0.5"
                  >
                    Открыть
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="xl:col-span-5 space-y-4">
          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Быстрое развёртывание по SSH
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              Скачайте <span className="font-mono text-slate-700 dark:text-slate-300">deploy-uhub.sh</span>, затем выполните команду на вашем компьютере для загрузки и запуска на роутере OpenWrt.
            </p>
            <div className="mt-3 p-3 rounded-md bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 font-mono text-[12px] text-slate-800 dark:text-slate-200 break-all leading-relaxed">
              {sshOneLiner}
            </div>
            <button
              type="button"
              onClick={handleCopySsh}
              className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Копировать команду</span>
            </button>
          </div>

          <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Структура файлов на роутере
            </h3>
            <dl className="space-y-2 text-xs font-mono">
              {[
                { label: 'Основной конфиг', path: `${state.openwrt.base_dir}/uhub.conf`, section: 'uhub' as NavSection },
                { label: 'Плагины', path: state.uhub.file_plugins, section: 'plugins' as NavSection },
                { label: 'Правила ACL', path: state.uhub.file_acl, section: 'rules' as NavSection },
                { label: 'База пользователей', path: state.uhub.user_db_file, section: 'users' as NavSection },
                { label: 'Лог-файл', path: state.uhub.log_file, section: 'uhub' as NavSection },
                { label: 'Init-скрипт procd', path: '/etc/init.d/uhub', section: 'openwrt' as NavSection },
              ].map((item) => (
                <div
                  key={item.path}
                  className="flex items-center justify-between gap-2 py-1 border-b border-slate-100 dark:border-slate-800/70 last:border-b-0"
                >
                  <dt className="font-sans text-slate-500 dark:text-slate-400 shrink-0">
                    {item.label}
                  </dt>
                  <dd className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onNavigate(item.section)}
                      className="text-slate-800 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-400 truncate max-w-full cursor-pointer"
                    >
                      {item.path}
                    </button>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </div>
    </div>
  );
}
