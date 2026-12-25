import { AppState, ConfigCheck } from './types';

const GIB = 1024 * 1024 * 1024;

export function getHubUri(state: AppState): string {
  const scheme = state.uhub.tls_require ? 'adcs' : state.uhub.tls_enable ? 'adcs' : 'adc';
  const host = state.uhub.hub_hostname.trim() || state.openwrt.router_host.trim() || '192.168.1.1';
  const port = state.openwrt.open_wan_port ? state.openwrt.wan_port : state.uhub.server_port;
  return `${scheme}://${host}:${port}`;
}

export function generateUhubConf(state: AppState): string {
  const u = state.uhub;
  const minShareBytes = Math.round(u.limit_min_share * GIB);
  const maxShareBytes = Math.round(u.limit_max_share * GIB);

  const lines: string[] = [
    `# Сгенерировано в uHub OpenWrt Studio`,
    `# Профиль: ${state.profileName}`,
    `# Путь на роутере: ${state.openwrt.base_dir}/uhub.conf`,
    ``,
    `# --- Идентичность хаба ---`,
    `hub_name = ${u.hub_name}`,
    `hub_description = ${u.hub_description}`,
    `hub_enabled = ${u.hub_enabled ? 'yes' : 'no'}`,
    `hub_hostname = ${u.hub_hostname || state.openwrt.router_host}`,
    ``,
    `# --- Сеть и буферы ---`,
    `server_bind_addr = ${u.server_bind_addr}`,
    `server_port = ${u.server_port}`,
  ];

  if (u.server_alt_ports.trim()) {
    lines.push(`server_alt_ports = ${u.server_alt_ports.trim()}`);
  }

  lines.push(
    `server_backlog = ${u.server_backlog}`,
    `max_users = ${u.max_users}`,
    `max_recv_buffer = ${u.max_recv_buffer}`,
    `max_send_buffer = ${u.max_send_buffer}`,
    `max_send_buffer_soft = ${u.max_send_buffer_soft}`,
    `max_http_buffer = ${u.max_http_buffer}`,
    ``,
    `# --- Регистрация и ограничения ---`,
    `registered_users_only = ${u.registered_users_only ? 'yes' : 'no'}`,
    `register_self = ${u.register_self ? 'yes' : 'no'}`,
    `obsolete_clients = ${u.obsolete_clients ? 'yes' : 'no'}`,
    `default_share_size = ${u.default_share_size}`,
    `limit_min_share = ${minShareBytes}`,
    `limit_max_share = ${maxShareBytes}`,
    `limit_min_slots = ${u.limit_min_slots}`,
    `limit_max_slots = ${u.limit_max_slots}`,
    `limit_max_hubs = ${u.limit_max_hubs}`,
    `limit_max_hubs_user = ${u.limit_max_hubs_user}`,
    `limit_max_hubs_reg = ${u.limit_max_hubs_reg}`,
    `limit_max_hubs_op = ${u.limit_max_hubs_op}`,
    `limit_min_nick_length = ${u.limit_min_nick_length}`,
    `limit_max_nick_length = ${u.limit_max_nick_length}`,
    ``,
    `# --- Шифрование TLS (ADCS) ---`,
    `tls_enable = ${u.tls_enable ? 'yes' : 'no'}`,
    `tls_require = ${u.tls_require ? 'yes' : 'no'}`,
    `tls_certificate = ${u.tls_certificate}`,
    `tls_private_key = ${u.tls_private_key}`,
    `tls_ciphersuite = ${u.tls_ciphersuite}`,
    `tls_version = ${u.tls_version}`,
    ``,
    `# --- Файлы и логирование ---`,
    `file_acl = ${u.file_acl}`,
    `file_plugins = ${u.file_plugins}`,
    `log_file = ${u.log_file}`,
    `log_verbosity = ${u.log_verbosity}`,
    ``,
    `# --- Системные сообщения ---`,
    `msg_hub_full = ${u.msg_hub_full}`,
    `msg_hub_disabled = ${u.msg_hub_disabled}`,
    `msg_hub_registered_only = ${u.msg_hub_registered_only}`,
    `msg_auth_invalid_password = ${u.msg_auth_invalid_password}`,
    `msg_auth_user_not_found = ${u.msg_auth_user_not_found}`,
    `msg_ban_permanently = ${u.msg_ban_permanently}`,
    `msg_ban_temporarily = ${u.msg_ban_temporarily}`
  );

  if (u.extra_lines.trim()) {
    lines.push(``, `# --- Пользовательские директивы ---`, u.extra_lines.trim());
  }

  return lines.join('\n') + '\n';
}

export function generatePluginsConf(state: AppState): string {
  const lines: string[] = [
    `# Конфигурация плагинов uHub`,
    `# Путь на роутере: ${state.uhub.file_plugins}`,
    `# Каталог модулей в OpenWrt: /usr/lib/uhub/`,
    ``,
  ];

  for (const p of state.plugins) {
    const prefix = p.enabled ? '' : '# ';
    const paramPart = p.params.trim() ? ` "${p.params.trim()}"` : '';
    lines.push(`# ${p.label}: ${p.description}`);
    lines.push(`${prefix}plugin /usr/lib/uhub/${p.filename}${paramPart}`);
    lines.push('');
  }

  return lines.join('\n');
}

export function generateRulesTxt(state: AppState): string {
  const lines: string[] = [
    `# Правила доступа ACL для uHub`,
    `# Путь на роутере: ${state.uhub.file_acl}`,
    `# Формат: allow|deny|ban <ip|nick|cid|client> <значение>`,
    ``,
  ];

  for (const r of state.rules) {
    const prefix = r.enabled ? '' : '# ';
    const directive = `${r.action}_${r.target}`;
    if (r.comment.trim()) {
      lines.push(`# ${r.comment.trim()}`);
    }
    lines.push(`${prefix}${directive} ${r.value.trim()}`);
    lines.push('');
  }

  if (state.rules.length === 0) {
    lines.push('# Правила не добавлены — разрешены все подключения.');
  }

  return lines.join('\n');
}

export function generateUsersCommands(state: AppState): string {
  const dbPath = state.uhub.user_db_file;
  const activeUsers = state.users.filter((u) => u.enabled);

  const lines: string[] = [
    `#!/bin/sh`,
    `# Создание базы и добавление пользователей uHub`,
    `# Выполните на роутере OpenWrt по SSH`,
    ``,
    `DB="${dbPath}"`,
    `mkdir -p "$(dirname "$DB")"`,
    ``,
    `if [ ! -f "$DB" ]; then`,
    `  echo "Инициализация базы $DB..."`,
    `  uhub-passwd "$DB" create`,
    `fi`,
    ``,
  ];

  if (activeUsers.length === 0) {
    lines.push(`echo "Активных пользователей нет."`);
  } else {
    for (const u of activeUsers) {
      const safeNick = u.nick.replace(/'/g, "'\\''");
      const safePass = u.password.trim();
      if (u.comment.trim()) {
        lines.push(`# ${u.comment.trim()} (${u.role})`);
      }
      if (safePass) {
        const escapedPass = safePass.replace(/'/g, "'\\''");
        lines.push(
          `printf '%s\\n%s\\n' '${escapedPass}' '${escapedPass}' | uhub-passwd "$DB" add '${safeNick}' ${u.role}`
        );
      } else {
        lines.push(`uhub-passwd "$DB" add '${safeNick}' ${u.role}`);
      }
      lines.push('');
    }
  }

  lines.push(`# Проверить список зарегистрированных пользователей:`);
  lines.push(`uhub-passwd "$DB" list`);

  return lines.join('\n') + '\n';
}

export function generateFirewallUci(state: AppState): string {
  const o = state.openwrt;
  const port = state.uhub.server_port;
  const extPort = o.wan_port || port;
  const isDifferent = extPort !== port;

  const lines: string[] = [
    `# Открытие порта uHub в OpenWrt (${o.firewall_engine === 'fw4' ? 'nftables / fw4' : 'iptables / fw3'})`,
    `# Выполните по SSH:`,
    ``,
  ];

  if (!o.open_wan_port) {
    lines.push(
      `# Внимание: открытие порта из WAN отключено.`,
      `# Хаб доступен только внутри LAN / VPN.`,
      `# Чтобы открыть локальный доступ из зоны ${o.zone_name}, включите переключатель "Открыть порт из WAN".`,
      ``,
      `# Разрешить трафик внутри LAN (обычно уже разрешено):`,
      `uci -q delete firewall.uhub_lan`,
      `uci set firewall.uhub_lan=rule`,
      `uci set firewall.uhub_lan.name='Allow-uHub-LAN'`,
      `uci set firewall.uhub_lan.src='lan'`,
      `uci set firewall.uhub_lan.proto='tcp'`,
      `uci set firewall.uhub_lan.dest_port='${port}'`,
      `uci set firewall.uhub_lan.target='ACCEPT'`,
      `uci commit firewall`,
      `/etc/init.d/firewall reload`
    );
    return lines.join('\n') + '\n';
  }

  if (isDifferent) {
    lines.push(
      `# Проброс внешнего порта ${extPort} -> локальный порт ${port}`,
      `uci -q delete firewall.uhub_redirect`,
      `uci set firewall.uhub_redirect=redirect`,
      `uci set firewall.uhub_redirect.name='uHub-DC-Redirect'`,
      `uci set firewall.uhub_redirect.src='${o.zone_name}'`,
      `uci set firewall.uhub_redirect.src_dport='${extPort}'`,
      `uci set firewall.uhub_redirect.dest='lan'`,
      `uci set firewall.uhub_redirect.dest_ip='${o.router_host}'`,
      `uci set firewall.uhub_redirect.dest_port='${port}'`,
      `uci set firewall.uhub_redirect.proto='tcp'`,
      `uci set firewall.uhub_redirect.target='DNAT'`
    );
  } else {
    lines.push(
      `# Разрешить входящий TCP-трафик на порт ${port} из зоны ${o.zone_name}`,
      `uci -q delete firewall.uhub_wan`,
      `uci set firewall.uhub_wan=rule`,
      `uci set firewall.uhub_wan.name='Allow-uHub-DC'`,
      `uci set firewall.uhub_wan.src='${o.zone_name}'`,
      `uci set firewall.uhub_wan.proto='tcp'`,
      `uci set firewall.uhub_wan.dest_port='${port}'`,
      `uci set firewall.uhub_wan.target='ACCEPT'`
    );
    if (o.enable_antiflood) {
      lines.push(
        `uci set firewall.uhub_wan.limit='${o.rate_limit_per_min}/minute'`,
        `uci set firewall.uhub_wan.limit_burst='15'`
      );
    }
  }

  lines.push(``, `uci commit firewall`, `/etc/init.d/firewall reload`);

  if (o.enable_antiflood && o.firewall_engine === 'fw4') {
    lines.push(
      ``,
      `# Дополнительно: лимит одновременных соединений с одного IP (nftables)`,
      `nft add table inet uhub_protect`,
      `nft 'add chain inet uhub_protect input { type filter hook input priority 0; policy accept; }'`,
      `nft flush chain inet uhub_protect input`,
      `nft add rule inet uhub_protect input tcp dport ${port} ct count over ${o.connlimit_per_ip} reject with tcp reset`
    );
  } else if (o.enable_antiflood && o.firewall_engine === 'fw3') {
    lines.push(
      ``,
      `# Дополнительно: лимит одновременных соединений с одного IP (iptables)`,
      `iptables -I input_wan_rule -p tcp --syn --dport ${port} -m connlimit --connlimit-above ${o.connlimit_per_ip} -j REJECT --reject-with tcp-reset`
    );
  }

  return lines.join('\n') + '\n';
}

export function generateFirewallConfigSnippet(state: AppState): string {
  const o = state.openwrt;
  const port = state.uhub.server_port;
  const extPort = o.wan_port || port;

  const lines = [`# Фрагмент для /etc/config/firewall`, ``];
  if (o.open_wan_port && extPort !== port) {
    lines.push(
      `config redirect 'uhub_redirect'`,
      `\toption name 'uHub-DC-Redirect'`,
      `\toption src '${o.zone_name}'`,
      `\toption src_dport '${extPort}'`,
      `\toption dest 'lan'`,
      `\toption dest_ip '${o.router_host}'`,
      `\toption dest_port '${port}'`,
      `\toption proto 'tcp'`,
      `\toption target 'DNAT'`
    );
  } else {
    lines.push(
      `config rule 'uhub_${o.open_wan_port ? 'wan' : 'lan'}'`,
      `\toption name 'Allow-uHub-${o.open_wan_port ? 'WAN' : 'LAN'}'`,
      `\toption src '${o.open_wan_port ? o.zone_name : 'lan'}'`,
      `\toption proto 'tcp'`,
      `\toption dest_port '${port}'`,
      `\toption target 'ACCEPT'`
    );
    if (o.open_wan_port && o.enable_antiflood) {
      lines.push(
        `\toption limit '${o.rate_limit_per_min}/minute'`,
        `\toption limit_burst '15'`
      );
    }
  }
  return lines.join('\n') + '\n';
}

export function generateInitScript(state: AppState): string {
  const o = state.openwrt;
  const base = o.base_dir.replace(/\/+$/, '');
  const logDir = state.uhub.log_file.substring(0, state.uhub.log_file.lastIndexOf('/')) || '/tmp/log';

  return `#!/bin/sh /etc/rc.common
# Инициализация uHub для OpenWrt (procd)
# Путь на роутере: /etc/init.d/uhub
# Включение автозапуска: chmod +x /etc/init.d/uhub && /etc/init.d/uhub enable

START=95
STOP=10
USE_PROCD=1

PROG="/usr/bin/uhub"
CONF="${base}/uhub.conf"
LOG_DIR="${logDir}"

start_service() {
    mkdir -p "$LOG_DIR"
    mkdir -p "${base}"

    [ -f "$CONF" ] || {
        logger -t uhub "Файл конфигурации не найден: $CONF"
        return 1
    }

    procd_open_instance "uhub"
    procd_set_param command "$PROG" -c "$CONF"
    procd_set_param file "$CONF" "${state.uhub.file_acl}" "${state.uhub.file_plugins}"
    procd_set_param user "${o.run_user}"
    procd_set_param limits nofile="${o.procd_nofile} ${o.procd_nofile}"
    procd_set_param respawn ${o.procd_respawn_threshold} ${o.procd_respawn_timeout} ${o.procd_respawn_retry}
    procd_set_param stdout 1
    procd_set_param stderr 1
    procd_close_instance
}

reload_service() {
    procd_send_signal uhub "*" HUP
}

service_triggers() {
    procd_add_reload_trigger "uhub"
}
`;
}

export function generateSysctlConf(state: AppState): string {
  const maxConns = Math.max(512, state.uhub.max_users * 12);
  return `# Оптимизация TCP-стека OpenWrt для DC++ хаба uHub
# Путь на роутере: /etc/sysctl.d/99-uhub.conf
# Применить: sysctl -p /etc/sysctl.d/99-uhub.conf

# Размер очереди входящих подключений
net.core.somaxconn = ${Math.max(128, state.uhub.server_backlog * 4)}
net.ipv4.tcp_max_syn_backlog = ${Math.max(256, state.uhub.server_backlog * 8)}

# Быстрое переиспользование TIME_WAIT сокетов
net.ipv4.tcp_tw_reuse = 1
net.ipv4.tcp_fin_timeout = 20

# Keepalive для обнаружения «зависших» DC++ клиентов
net.ipv4.tcp_keepalive_time = 120
net.ipv4.tcp_keepalive_intvl = 20
net.ipv4.tcp_keepalive_probes = 3

# Умеренные буферы для роутеров с ограниченной RAM
net.core.rmem_max = 262144
net.core.wmem_max = 262144

# Лимит таблицы conntrack (если позволяет память)
net.netfilter.nf_conntrack_max = ${Math.max(4096, maxConns * 4)}

# Защита от SYN-флуда
net.ipv4.tcp_syncookies = 1
`;
}

export function generateBundleScript(state: AppState): string {
  const base = state.openwrt.base_dir.replace(/\/+$/, '');
  const logDir = state.uhub.log_file.substring(0, state.uhub.log_file.lastIndexOf('/')) || '/tmp/log';

  return `#!/bin/sh
# Полный скрипт развёртывания uHub на OpenWrt
# Профиль: ${state.profileName}
# Запуск: sh deploy-uhub.sh

set -e

echo "==> Установка зависимостей..."
opkg update
opkg install uhub || true
${state.uhub.tls_enable ? 'opkg install openssl-util || true' : '# TLS выключен'}
${state.plugins.some((p) => p.enabled && p.id === 'mod_auth_sqlite') ? 'opkg install uhub-mod-auth sqlite3-cli || true' : ''}

echo "==> Создание каталогов..."
mkdir -p "${base}" "${logDir}"

echo "==> Запись ${base}/uhub.conf..."
cat << 'EOF_UHUB_CONF' > "${base}/uhub.conf"
${generateUhubConf(state).trimEnd()}
EOF_UHUB_CONF

echo "==> Запись ${state.uhub.file_plugins}..."
cat << 'EOF_PLUGINS' > "${state.uhub.file_plugins}"
${generatePluginsConf(state).trimEnd()}
EOF_PLUGINS

echo "==> Запись ${state.uhub.file_acl}..."
cat << 'EOF_RULES' > "${state.uhub.file_acl}"
${generateRulesTxt(state).trimEnd()}
EOF_RULES

echo "==> Запись ${base}/motd.txt..."
cat << 'EOF_MOTD' > "${base}/motd.txt"
${state.motd.trimEnd()}
EOF_MOTD

${
  state.uhub.tls_enable
    ? `if [ ! -f "${state.uhub.tls_certificate}" ] || [ ! -f "${state.uhub.tls_private_key}" ]; then
  echo "==> Генерация самоподписанного TLS-сертификата..."
  openssl req -x509 -newkey rsa:2048 -nodes \\
    -keyout "${state.uhub.tls_private_key}" \\
    -out "${state.uhub.tls_certificate}" \\
    -days 825 \\
    -subj "/CN=${state.uhub.hub_hostname || state.openwrt.router_host}"
  chmod 600 "${state.uhub.tls_private_key}"
fi`
    : '# TLS-сертификат не требуется'
}

echo "==> Запись /etc/init.d/uhub..."
cat << 'EOF_INIT' > /etc/init.d/uhub
${generateInitScript(state).trimEnd()}
EOF_INIT
chmod +x /etc/init.d/uhub

${
  state.openwrt.enable_sysctl_tuning
    ? `echo "==> Запись /etc/sysctl.d/99-uhub.conf..."
cat << 'EOF_SYSCTL' > /etc/sysctl.d/99-uhub.conf
${generateSysctlConf(state).trimEnd()}
EOF_SYSCTL
sysctl -p /etc/sysctl.d/99-uhub.conf || true`
    : '# sysctl тюнинг пропущен'
}

echo "==> Настройка firewall..."
${generateFirewallUci(state).trimEnd()}

echo "==> Включение и запуск сервиса uHub..."
/etc/init.d/uhub enable
/etc/init.d/uhub restart

echo ""
echo "Готово! Адрес хаба: ${getHubUri(state)}"
echo "Проверка статуса: /etc/init.d/uhub status && netstat -lntp | grep ${state.uhub.server_port}"
`;
}

export function validateConfig(state: AppState): ConfigCheck[] {
  const checks: ConfigCheck[] = [];
  const u = state.uhub;
  const o = state.openwrt;

  // TLS logic
  if (u.tls_require && !u.tls_enable) {
    checks.push({
      id: 'tls-mismatch',
      severity: 'error',
      title: 'Требуется TLS, но шифрование выключено',
      detail: 'Параметр tls_require=yes не сработает при tls_enable=no. Включите TLS или снимите обязательность.',
      section: 'uhub',
    });
  } else if (u.tls_enable) {
    checks.push({
      id: 'tls-ok',
      severity: 'ok',
      title: 'Шифрование ADCS/TLS настроено',
      detail: u.tls_require
        ? 'Принудительный TLS включён — незашифрованные подключения будут отклонены.'
        : 'Поддерживаются оба режима: adc:// и защищённый adcs://.',
      section: 'uhub',
    });
  }

  // Registered only vs auth plugin
  const hasAuthPlugin = state.plugins.some(
    (p) => p.enabled && (p.id === 'mod_auth_sqlite' || p.id === 'mod_auth_simple')
  );
  if (u.registered_users_only && !hasAuthPlugin) {
    checks.push({
      id: 'auth-plugin-missing',
      severity: 'error',
      title: 'Включён закрытый режим без плагина авторизации',
      detail: 'Активируйте mod_auth_sqlite.so или mod_auth_simple.so, иначе никто не сможет войти.',
      section: 'plugins',
    });
  }

  // Both auth plugins enabled
  const bothAuth =
    state.plugins.some((p) => p.enabled && p.id === 'mod_auth_sqlite') &&
    state.plugins.some((p) => p.enabled && p.id === 'mod_auth_simple');
  if (bothAuth) {
    checks.push({
      id: 'auth-duplicate',
      severity: 'warning',
      title: 'Включены сразу два плагина авторизации',
      detail: 'Оставьте только один (рекомендуется mod_auth_sqlite.so) во избежание конфликтов.',
      section: 'plugins',
    });
  }

  // Flash wear warning for logs
  if (u.log_file.startsWith('/etc/') || u.log_file.startsWith('/root/') || u.log_file.startsWith('/overlay/')) {
    checks.push({
      id: 'flash-wear',
      severity: 'warning',
      title: 'Лог-файл пишется во внутреннюю flash-память',
      detail: 'На роутерах OpenWrt это ускоряет износ памяти. Лучше указать /tmp/log/uhub.log или USB-накопитель.',
      section: 'uhub',
    });
  }

  // Send buffer sanity
  if (u.max_send_buffer_soft >= u.max_send_buffer) {
    checks.push({
      id: 'buffer-order',
      severity: 'warning',
      title: 'Некорректные буферы отправки',
      detail: 'max_send_buffer_soft должен быть меньше max_send_buffer (например, 75% от максимума).',
      section: 'uhub',
    });
  }

  // Registered only with zero enabled users
  const enabledAdmins = state.users.filter((usr) => usr.enabled && (usr.role === 'admin' || usr.role === 'operator'));
  if (u.registered_users_only && enabledAdmins.length === 0) {
    checks.push({
      id: 'no-admin',
      severity: 'warning',
      title: 'Нет активных администраторов или операторов',
      detail: 'Добавьте хотя бы одного пользователя с ролью admin для управления хабом.',
      section: 'users',
    });
  }

  // Public port without antiflood
  if (o.open_wan_port && !o.enable_antiflood) {
    checks.push({
      id: 'wan-no-antiflood',
      severity: 'warning',
      title: 'Порт открыт в WAN без защиты от флуда',
      detail: 'Рекомендуется включить ограничение соединений на IP в разделе OpenWrt.',
      section: 'openwrt',
    });
  }

  // Low port (< 1024) with non-root user
  if (u.server_port < 1024 && o.run_user !== 'root') {
    checks.push({
      id: 'priv-port',
      severity: 'error',
      title: 'Привилегированный порт без root-прав',
      detail: `Порт ${u.server_port} требует запуска от root или смены порта на 1511 / 4111.`,
      section: 'openwrt',
    });
  }

  // MOTD plugin check
  const welcomeEnabled = state.plugins.some((p) => p.enabled && p.id === 'mod_welcome');
  if (!welcomeEnabled && state.motd.trim().length > 0) {
    checks.push({
      id: 'motd-disabled',
      severity: 'warning',
      title: 'Текст MOTD заполнен, но плагин mod_welcome выключен',
      detail: 'Включите плагин приветствия, чтобы пользователи видели правила при входе.',
      section: 'plugins',
    });
  }

  // Users without password hint
  const noPassCount = state.users.filter((usr) => usr.enabled && !usr.password.trim()).length;
  if (noPassCount > 0 && hasAuthPlugin) {
    checks.push({
      id: 'users-manual-pass',
      severity: 'ok',
      title: `Пользователей с интерактивным вводом пароля: ${noPassCount}`,
      detail: 'В скрипте uhub-passwd пароли будут запрошены вручную при запуске в SSH (безопаснее, чем хранить в файле).',
      section: 'users',
    });
  }

  return checks;
}
