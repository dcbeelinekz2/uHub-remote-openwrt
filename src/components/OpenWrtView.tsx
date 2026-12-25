import { useMemo, useState } from 'react';
import { AppState, FirewallEngine, LogMode, OpenWrtConfig, StorageMode } from '../types';
import {
  generateFirewallConfigSnippet,
  generateFirewallUci,
  generateInitScript,
  generateSysctlConf,
} from '../generators';
import { CodePreview } from './CodePreview';
import { Field, SectionBlock, ToggleRow, inputClass, monoInputClass } from './FormFields';

interface OpenWrtViewProps {
  state: AppState;
  onChange: (patch: Partial<OpenWrtConfig>) => void;
  onSyncLogPath: (logFile: string) => void;
  onNotify: (msg: string) => void;
}

type OutTab = 'uci' | 'firewall' | 'initd' | 'sysctl';

export function OpenWrtView({
  state,
  onChange,
  onSyncLogPath,
  onNotify,
}: OpenWrtViewProps) {
  const [outTab, setOutTab] = useState<OutTab>('uci');
  const o = state.openwrt;

  const num = (val: string, fallback = 0) => {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  };

  const handleLogModeChange = (mode: LogMode) => {
    onChange({ log_mode: mode });
    if (mode === 'tmp') {
      onSyncLogPath('/tmp/log/uhub.log');
    } else if (mode === 'extroot') {
      onSyncLogPath('/mnt/sda1/uhub/logs/uhub.log');
    } else {
      onSyncLogPath('/etc/uhub/uhub.log');
    }
  };

  const handleStorageModeChange = (mode: StorageMode) => {
    onChange({
      storage_mode: mode,
      base_dir: mode === 'extroot' ? '/mnt/sda1/uhub' : '/etc/uhub',
    });
  };

  const previewMeta = useMemo(() => {
    switch (outTab) {
      case 'uci':
        return {
          title: 'Команды UCI Firewall',
          path: o.firewall_engine === 'fw4' ? 'nftables (fw4)' : 'iptables (fw3)',
          filename: 'uhub-firewall-uci.sh',
          code: generateFirewallUci(state),
        };
      case 'firewall':
        return {
          title: '/etc/config/firewall',
          path: 'Фрагмент конфигурации',
          filename: 'firewall.uhub',
          code: generateFirewallConfigSnippet(state),
        };
      case 'initd':
        return {
          title: '/etc/init.d/uhub',
          path: 'OpenWrt procd service',
          filename: 'uhub',
          code: generateInitScript(state),
        };
      case 'sysctl':
        return {
          title: '/etc/sysctl.d/99-uhub.conf',
          path: 'Тюнинг TCP-стека',
          filename: '99-uhub.conf',
          code: generateSysctlConf(state),
        };
    }
  }, [outTab, state, o.firewall_engine]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-6 space-y-5">
        <SectionBlock
          title="Подключение к роутеру и Firewall"
          description="Выберите версию firewall OpenWrt и параметры публикации порта хаба."
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
            <Field label="IP / хост роутера">
              <input
                type="text"
                value={o.router_host}
                onChange={(e) => onChange({ router_host: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="SSH-пользователь">
              <input
                type="text"
                value={o.ssh_user}
                onChange={(e) => onChange({ ssh_user: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="SSH-порт">
              <input
                type="number"
                min={1}
                max={65535}
                value={o.ssh_port}
                onChange={(e) => onChange({ ssh_port: num(e.target.value, 22) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Движок firewall" className="sm:col-span-2">
              <select
                value={o.firewall_engine}
                onChange={(e) =>
                  onChange({ firewall_engine: e.target.value as FirewallEngine })
                }
                className={inputClass}
              >
                <option value="fw4">OpenWrt 22.03 / 23.05 / 24.10 — fw4 (nftables)</option>
                <option value="fw3">OpenWrt 21.02 и старше — fw3 (iptables)</option>
              </select>
            </Field>
            <Field label="Входящая зона">
              <input
                type="text"
                value={o.zone_name}
                onChange={(e) => onChange({ zone_name: e.target.value })}
                className={monoInputClass}
              />
            </Field>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 pt-2">
            <ToggleRow
              label="Открыть порт из внешней зоны (WAN)"
              description="Создаёт правило входящего доступа или проброс, если внешний порт отличается."
              checked={o.open_wan_port}
              onChange={(checked) => onChange({ open_wan_port: checked })}
            />
            <ToggleRow
              label="Защита от флуда (connlimit + rate limit)"
              description="Ограничивает число новых попыток и активных TCP-соединений с одного IP."
              checked={o.enable_antiflood}
              onChange={(checked) => onChange({ enable_antiflood: checked })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-3">
            <Field label="Внешний порт WAN">
              <input
                type="number"
                min={1}
                max={65535}
                value={o.wan_port}
                onChange={(e) => onChange({ wan_port: num(e.target.value, state.uhub.server_port) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Макс. коннектов с IP">
              <input
                type="number"
                min={1}
                max={100}
                value={o.connlimit_per_ip}
                onChange={(e) => onChange({ connlimit_per_ip: num(e.target.value, 5) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Лимит подключений / мин">
              <input
                type="number"
                min={1}
                max={1000}
                value={o.rate_limit_per_min}
                onChange={(e) => onChange({ rate_limit_per_min: num(e.target.value, 30) })}
                className={monoInputClass}
              />
            </Field>
          </div>
        </SectionBlock>

        <SectionBlock
          title="Память, логи и init-сервис procd"
          description="Настройка путей хранения, ротации логов и автоперезапуска при сбое."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Хранилище конфигов">
              <select
                value={o.storage_mode}
                onChange={(e) => handleStorageModeChange(e.target.value as StorageMode)}
                className={inputClass}
              >
                <option value="flash">Встроенная flash (/etc/uhub)</option>
                <option value="extroot">USB / extroot (/mnt/sda1/uhub)</option>
              </select>
            </Field>
            <Field label="Каталог uHub">
              <input
                type="text"
                value={o.base_dir}
                onChange={(e) => onChange({ base_dir: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Размещение логов">
              <select
                value={o.log_mode}
                onChange={(e) => handleLogModeChange(e.target.value as LogMode)}
                className={inputClass}
              >
                <option value="tmp">RAM /tmp/log (беречь flash)</option>
                <option value="extroot">USB /mnt/sda1/uhub/logs</option>
                <option value="flash">Flash /etc/uhub (не рекомендуется)</option>
              </select>
            </Field>
            <Field label="Лимит лог-файла (КБ)">
              <input
                type="number"
                min={64}
                step={64}
                value={o.max_log_kb}
                onChange={(e) => onChange({ max_log_kb: num(e.target.value, 512) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Лимит nofile (procd)">
              <input
                type="number"
                min={256}
                step={256}
                value={o.procd_nofile}
                onChange={(e) => onChange({ procd_nofile: num(e.target.value, 4096) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Пользователь процесса">
              <input
                type="text"
                value={o.run_user}
                onChange={(e) => onChange({ run_user: e.target.value })}
                className={monoInputClass}
              />
            </Field>
          </div>

          <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <ToggleRow
              label="Включить оптимизацию sysctl (99-uhub.conf)"
              description="Настраивает tcp_keepalive, somaxconn и syncookies под DC++ соединения."
              checked={o.enable_sysctl_tuning}
              onChange={(checked) => onChange({ enable_sysctl_tuning: checked })}
            />
          </div>
        </SectionBlock>

        <SectionBlock
          title="DDNS, резервные копии и Telegram"
          description="Значения подставляются автоматически во все полезные скрипты."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="DDNS-домен">
              <input
                type="text"
                value={o.ddns_domain}
                onChange={(e) => onChange({ ddns_domain: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Провайдер DDNS">
              <select
                value={o.ddns_provider}
                onChange={(e) =>
                  onChange({ ddns_provider: e.target.value as OpenWrtConfig['ddns_provider'] })
                }
                className={inputClass}
              >
                <option value="duckdns">DuckDNS</option>
                <option value="noip">No-IP</option>
                <option value="custom">Свой URL</option>
                <option value="none">Не использовать</option>
              </select>
            </Field>
            <Field label="Папка для бэкапов">
              <input
                type="text"
                value={o.backup_dir}
                onChange={(e) => onChange({ backup_dir: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Хранить бэкапы (дней)">
              <input
                type="number"
                min={1}
                max={365}
                value={o.backup_keep_days}
                onChange={(e) => onChange({ backup_keep_days: num(e.target.value, 14) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Удалённая копия (scp, опц.)" className="sm:col-span-2">
              <input
                type="text"
                value={o.backup_remote_target}
                onChange={(e) => onChange({ backup_remote_target: e.target.value })}
                placeholder="user@192.168.1.50:/volume1/backups/"
                className={monoInputClass}
              />
            </Field>
          </div>
        </SectionBlock>
      </div>

      <div className="xl:col-span-6 xl:sticky xl:top-20 space-y-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md overflow-x-auto">
          {[
            { id: 'uci', label: 'UCI Firewall' },
            { id: 'firewall', label: '/etc/config/firewall' },
            { id: 'initd', label: '/etc/init.d/uhub' },
            { id: 'sysctl', label: 'sysctl.conf' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOutTab(tab.id as OutTab)}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                outTab === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <CodePreview
          title={previewMeta.title}
          path={previewMeta.path}
          filename={previewMeta.filename}
          code={previewMeta.code}
          onNotify={onNotify}
          maxHeightClass="max-h-[calc(100vh-14rem)]"
        />
      </div>
    </div>
  );
}
