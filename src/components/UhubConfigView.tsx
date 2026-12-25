import { useMemo } from 'react';
import { UhubConfig, AppState } from '../types';
import { generateUhubConf } from '../generators';
import { CodePreview } from './CodePreview';
import { Field, SectionBlock, ToggleRow, inputClass, monoInputClass } from './FormFields';

interface UhubConfigViewProps {
  state: AppState;
  onChange: (patch: Partial<UhubConfig>) => void;
  onNotify: (msg: string) => void;
}

export function UhubConfigView({ state, onChange, onNotify }: UhubConfigViewProps) {
  const u = state.uhub;
  const confText = useMemo(() => generateUhubConf(state), [state]);

  const num = (val: string, fallback = 0) => {
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-7 space-y-5">
        <SectionBlock
          title="Идентичность и статус хаба"
          description="Название, описание и доменное имя, отображаемые в клиентах DC++."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Название хаба (hub_name)">
              <input
                type="text"
                value={u.hub_name}
                onChange={(e) => onChange({ hub_name: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Адрес / домен (hub_hostname)">
              <input
                type="text"
                value={u.hub_hostname}
                onChange={(e) => onChange({ hub_hostname: e.target.value })}
                placeholder="hub.local или myhub.duckdns.org"
                className={monoInputClass}
              />
            </Field>
            <Field label="Описание хаба (hub_description)" className="sm:col-span-2">
              <input
                type="text"
                value={u.hub_description}
                onChange={(e) => onChange({ hub_description: e.target.value })}
                className={inputClass}
              />
            </Field>
          </div>
          <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <ToggleRow
              label="Хаб включён (hub_enabled)"
              description="Если выключено, пользователи увидят сообщение о техобслуживании."
              checked={u.hub_enabled}
              onChange={(checked) => onChange({ hub_enabled: checked })}
            />
          </div>
        </SectionBlock>

        <SectionBlock
          title="Сеть, порт и буферы памяти"
          description="Оптимизируйте размеры буферов под объём оперативной памяти вашего роутера OpenWrt."
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="Bind адрес" hint="any слушает все интерфейсы">
              <input
                type="text"
                value={u.server_bind_addr}
                onChange={(e) => onChange({ server_bind_addr: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Основной порт" hint="Обычно 1511 или 4111">
              <input
                type="number"
                min={1}
                max={65535}
                value={u.server_port}
                onChange={(e) => onChange({ server_port: num(e.target.value, 1511) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Доп. порты" hint="Через запятую, например 411">
              <input
                type="text"
                value={u.server_alt_ports}
                onChange={(e) => onChange({ server_alt_ports: e.target.value })}
                placeholder="не задано"
                className={monoInputClass}
              />
            </Field>
            <Field label="Макс. пользователей">
              <input
                type="number"
                min={1}
                max={10000}
                value={u.max_users}
                onChange={(e) => onChange({ max_users: num(e.target.value, 100) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="server_backlog">
              <input
                type="number"
                min={5}
                max={1024}
                value={u.server_backlog}
                onChange={(e) => onChange({ server_backlog: num(e.target.value, 50) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="max_recv_buffer (байт)">
              <input
                type="number"
                min={512}
                value={u.max_recv_buffer}
                onChange={(e) => onChange({ max_recv_buffer: num(e.target.value, 4096) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="max_send_buffer (байт)">
              <input
                type="number"
                min={4096}
                value={u.max_send_buffer}
                onChange={(e) => onChange({ max_send_buffer: num(e.target.value, 131072) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="max_send_buffer_soft (байт)">
              <input
                type="number"
                min={2048}
                value={u.max_send_buffer_soft}
                onChange={(e) => onChange({ max_send_buffer_soft: num(e.target.value, 98304) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="max_http_buffer (байт)">
              <input
                type="number"
                min={512}
                value={u.max_http_buffer}
                onChange={(e) => onChange({ max_http_buffer: num(e.target.value, 4096) })}
                className={monoInputClass}
              />
            </Field>
          </div>
        </SectionBlock>

        <SectionBlock
          title="Доступ, шара и ограничения клиентов"
          description="Требования к минимальной шаре (в ГиБ), слотам и длине ников."
        >
          <div className="divide-y divide-slate-100 dark:divide-slate-800 mb-4">
            <ToggleRow
              label="Только зарегистрированные пользователи"
              description="Закрытый режим (registered_users_only). Требует плагин авторизации."
              checked={u.registered_users_only}
              onChange={(checked) => onChange({ registered_users_only: checked })}
            />
            <ToggleRow
              label="Самостоятельная регистрация (register_self)"
              description="Разрешить гостям регистрировать свой ник командой !regme."
              checked={u.register_self}
              onChange={(checked) => onChange({ register_self: checked })}
            />
            <ToggleRow
              label="Разрешить устаревшие клиенты (obsolete_clients)"
              description="Полезно для совместимости со старыми версиями DC++."
              checked={u.obsolete_clients}
              onChange={(checked) => onChange({ obsolete_clients: checked })}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Field label="Мин. шара (ГиБ)" hint="0 = без лимита">
              <input
                type="number"
                min={0}
                value={u.limit_min_share}
                onChange={(e) => onChange({ limit_min_share: num(e.target.value, 0) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Макс. шара (ГиБ)" hint="0 = без лимита">
              <input
                type="number"
                min={0}
                value={u.limit_max_share}
                onChange={(e) => onChange({ limit_max_share: num(e.target.value, 0) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Мин. слотов">
              <input
                type="number"
                min={0}
                value={u.limit_min_slots}
                onChange={(e) => onChange({ limit_min_slots: num(e.target.value, 1) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Макс. слотов">
              <input
                type="number"
                min={0}
                value={u.limit_max_slots}
                onChange={(e) => onChange({ limit_max_slots: num(e.target.value, 20) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Макс. хабов (общ.)">
              <input
                type="number"
                min={0}
                value={u.limit_max_hubs}
                onChange={(e) => onChange({ limit_max_hubs: num(e.target.value, 15) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Хабов для user">
              <input
                type="number"
                min={0}
                value={u.limit_max_hubs_user}
                onChange={(e) => onChange({ limit_max_hubs_user: num(e.target.value, 10) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Мин. длина ника">
              <input
                type="number"
                min={1}
                max={64}
                value={u.limit_min_nick_length}
                onChange={(e) => onChange({ limit_min_nick_length: num(e.target.value, 2) })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Макс. длина ника">
              <input
                type="number"
                min={2}
                max={128}
                value={u.limit_max_nick_length}
                onChange={(e) => onChange({ limit_max_nick_length: num(e.target.value, 32) })}
                className={monoInputClass}
              />
            </Field>
          </div>
        </SectionBlock>

        <SectionBlock
          title="Шифрование TLS (ADCS)"
          description="Защита переписки, паролей и метаданных поиска между клиентом и хабом."
        >
          <div className="divide-y divide-slate-100 dark:divide-slate-800 mb-4">
            <ToggleRow
              label="Включить TLS (tls_enable)"
              description="Активирует поддержку подключений по протоколу adcs://."
              checked={u.tls_enable}
              onChange={(checked) => onChange({ tls_enable: checked })}
            />
            <ToggleRow
              label="Требовать TLS от всех (tls_require)"
              description="Запрещает обычные незашифрованные подключения adc://."
              checked={u.tls_require}
              onChange={(checked) => onChange({ tls_require: checked })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Путь к сертификату (tls_certificate)">
              <input
                type="text"
                value={u.tls_certificate}
                onChange={(e) => onChange({ tls_certificate: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Путь к приватному ключу (tls_private_key)">
              <input
                type="text"
                value={u.tls_private_key}
                onChange={(e) => onChange({ tls_private_key: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="tls_ciphersuite">
              <input
                type="text"
                value={u.tls_ciphersuite}
                onChange={(e) => onChange({ tls_ciphersuite: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Минимальная версия TLS">
              <select
                value={u.tls_version}
                onChange={(e) => onChange({ tls_version: e.target.value })}
                className={monoInputClass}
              >
                <option value="1.2">1.2 (рекомендуется)</option>
                <option value="1.3">1.3 (строгий режим)</option>
                <option value="1.0">1.0 (старые клиенты)</option>
              </select>
            </Field>
          </div>
        </SectionBlock>

        <SectionBlock
          title="Файлы, логирование и сообщения"
          description="Для защиты flash-памяти OpenWrt храните логи в /tmp/log/uhub.log или на USB."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
            <Field label="Лог-файл (log_file)">
              <input
                type="text"
                value={u.log_file}
                onChange={(e) => onChange({ log_file: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Уровень детализации (log_verbosity)">
              <select
                value={u.log_verbosity}
                onChange={(e) => onChange({ log_verbosity: num(e.target.value, 2) })}
                className={monoInputClass}
              >
                <option value={0}>0 — только критичные ошибки</option>
                <option value={1}>1 — ошибки и предупреждения</option>
                <option value={2}>2 — стандартный (рекомендуется)</option>
                <option value={3}>3 — подробный (info)</option>
                <option value={4}>4 — отладочный (debug)</option>
              </select>
            </Field>
            <Field label="Файл ACL (file_acl)">
              <input
                type="text"
                value={u.file_acl}
                onChange={(e) => onChange({ file_acl: e.target.value })}
                className={monoInputClass}
              />
            </Field>
            <Field label="Файл плагинов (file_plugins)">
              <input
                type="text"
                value={u.file_plugins}
                onChange={(e) => onChange({ file_plugins: e.target.value })}
                className={monoInputClass}
              />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Field label="Сообщение: хаб заполнен">
              <input
                type="text"
                value={u.msg_hub_full}
                onChange={(e) => onChange({ msg_hub_full: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Сообщение: хаб отключён">
              <input
                type="text"
                value={u.msg_hub_disabled}
                onChange={(e) => onChange({ msg_hub_disabled: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Сообщение: только для зарегистрированных">
              <input
                type="text"
                value={u.msg_hub_registered_only}
                onChange={(e) => onChange({ msg_hub_registered_only: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field label="Сообщение: неверный пароль">
              <input
                type="text"
                value={u.msg_auth_invalid_password}
                onChange={(e) => onChange({ msg_auth_invalid_password: e.target.value })}
                className={inputClass}
              />
            </Field>
            <Field
              label="Дополнительные директивы (добавляются в конец файла)"
              className="sm:col-span-2"
            >
              <textarea
                rows={3}
                value={u.extra_lines}
                onChange={(e) => onChange({ extra_lines: e.target.value })}
                placeholder="# Например: show_banner_sys_info = no"
                className={`${monoInputClass} resize-y`}
              />
            </Field>
          </div>
        </SectionBlock>
      </div>

      <div className="xl:col-span-5 xl:sticky xl:top-20">
        <CodePreview
          title="uhub.conf"
          path={`${state.openwrt.base_dir}/uhub.conf`}
          filename="uhub.conf"
          code={confText}
          onNotify={onNotify}
          maxHeightClass="max-h-[calc(100vh-11rem)]"
        />
      </div>
    </div>
  );
}
