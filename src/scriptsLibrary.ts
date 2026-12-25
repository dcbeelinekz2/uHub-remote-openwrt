import { AppState, CustomScript } from './types';
import {
  generateBundleScript,
  generateFirewallUci,
  generateUsersCommands,
  getHubUri,
} from './generators';

export function buildBuiltInScripts(state: AppState): CustomScript[] {
  const u = state.uhub;
  const o = state.openwrt;
  const base = o.base_dir.replace(/\/+$/, '');
  const port = u.server_port;
  const hostname = u.hub_hostname || o.router_host;
  const uri = getHubUri(state);

  return [
    {
      id: 'install-uhub',
      filename: 'deploy-uhub.sh',
      title: 'Полная установка и деплой хаба',
      category: 'deploy',
      description:
        'Единый скрипт для OpenWrt: ставит пакеты, записывает uhub.conf, plugins.conf, rules.txt, motd.txt, init.d, sysctl и правила firewall.',
      cronHint: 'Запускается вручную один раз или после изменения профиля',
      content: generateBundleScript(state),
    },
    {
      id: 'uhub-watchdog',
      filename: 'uhub-watchdog.sh',
      title: 'Watchdog: автопроверка и перезапуск',
      category: 'monitoring',
      description:
        'Проверяет наличие процесса uHub и доступность TCP-порта. При зависании перезапускает сервис и пишет событие в logread.',
      cronHint: '*/5 * * * * /usr/local/bin/uhub-watchdog.sh',
      content: `#!/bin/sh
# Watchdog для uHub на OpenWrt (BusyBox ash)
# Рекомендуемый cron: */5 * * * * /usr/local/bin/uhub-watchdog.sh

PORT="${port}"
SERVICE="/etc/init.d/uhub"
TG_SCRIPT="/usr/local/bin/uhub-tg-notify.sh"
LOG_TAG="uhub-watchdog"

is_process_alive() {
    pidof uhub >/dev/null 2>&1
}

is_port_listening() {
    if command -v ss >/dev/null 2>&1; then
        ss -ltn | grep -q ":${port} "
    else
        netstat -ltn 2>/dev/null | grep -q ":${port} "
    fi
}

restart_hub() {
    reason="$1"
    logger -t "$LOG_TAG" "Перезапуск uHub: $reason"
    "$SERVICE" restart
    sleep 2
    if is_process_alive; then
        logger -t "$LOG_TAG" "uHub успешно восстановлен."
        [ -x "$TG_SCRIPT" ] && "$TG_SCRIPT" "⚠️ uHub перезапущен ($reason). Статус: OK."
    else
        logger -t "$LOG_TAG" "ОШИБКА: uHub не запустился после перезапуска!"
        [ -x "$TG_SCRIPT" ] && "$TG_SCRIPT" "🚨 ОШИБКА: uHub не удалось запустить ($reason)!"
    fi
}

if ! is_process_alive; then
    restart_hub "процесс uhub не найден"
    exit 0
fi

if ! is_port_listening; then
    restart_hub "порт ${port} не слушается"
    exit 0
fi
`,
    },
    {
      id: 'gen-tls',
      filename: 'gen-tls.sh',
      title: 'Генерация TLS-сертификата (SAN)',
      category: 'security',
      description:
        'Создаёт самоподписанный ECDSA/RSA сертификат с Subject Alternative Name для домена и IP роутера, выставляет права 600 и перезагружает uHub.',
      cronHint: 'Запускается вручную или раз в год перед истечением срока',
      content: `#!/bin/sh
# Генерация самоподписанного TLS-сертификата для uHub (ADCS)
# Требуется пакет: opkg install openssl-util

set -e

CERT="${u.tls_certificate}"
KEY="${u.tls_private_key}"
DOMAIN="${hostname}"
LAN_IP="${o.router_host}"
DAYS=825

mkdir -p "$(dirname "$CERT")" "$(dirname "$KEY")"

TMP_CNF="/tmp/uhub-openssl.cnf"
cat << EOF > "$TMP_CNF"
[req]
default_bits = 2048
prompt = no
default_md = sha256
x509_extensions = v3_req
distinguished_name = dn

[dn]
CN = $DOMAIN

[v3_req]
subjectAltName = @alt_names
basicConstraints = CA:FALSE
keyUsage = digitalSignature, keyEncipherment
extendedKeyUsage = serverAuth

[alt_names]
DNS.1 = $DOMAIN
IP.1 = $LAN_IP
EOF

openssl req -x509 -nodes -days "$DAYS" -newkey rsa:2048 \\
    -keyout "$KEY" -out "$CERT" -config "$TMP_CNF"

rm -f "$TMP_CNF"
chmod 600 "$KEY"
chmod 644 "$CERT"

echo "Сертификат создан: $CERT"
echo "Отпечаток SHA256 (для клиентов ADCS):"
openssl x509 -in "$CERT" -noout -fingerprint -sha256

/etc/init.d/uhub reload 2>/dev/null || /etc/init.d/uhub restart
`,
    },
    {
      id: 'uhub-backup',
      filename: 'uhub-backup.sh',
      title: 'Резервное копирование и ротация',
      category: 'maintenance',
      description:
        'Архивирует конфиги, базу users.db, правила ACL, MOTD и TLS-ключи в tar.gz с удалением старых копий и опциональной отправкой по scp.',
      cronHint: '0 4 * * * /usr/local/bin/uhub-backup.sh',
      content: `#!/bin/sh
# Бэкап конфигурации и базы пользователей uHub
# Рекомендуемый cron: 0 4 * * * /usr/local/bin/uhub-backup.sh

set -e

SRC_DIR="${base}"
BACKUP_DIR="${o.backup_dir}"
KEEP_DAYS=${o.backup_keep_days}
REMOTE_TARGET="${o.backup_remote_target}"
STAMP="$(date +%Y%m%d_%H%M%S)"
ARCHIVE="$BACKUP_DIR/uhub-backup-$STAMP.tar.gz"

mkdir -p "$BACKUP_DIR"

# Копируем основные файлы и init-скрипт
tar -czf "$ARCHIVE" \\
    "$SRC_DIR" \\
    /etc/init.d/uhub \\
    /etc/config/firewall \\
    2>/dev/null

chmod 600 "$ARCHIVE"
echo "Создан архив: $ARCHIVE ($(du -h "$ARCHIVE" | awk '{print $1}'))"

# Удаляем старые копии
find "$BACKUP_DIR" -name "uhub-backup-*.tar.gz" -mtime +"$KEEP_DAYS" -delete

# Необязательная отправка на удалённый сервер / NAS
if [ -n "$REMOTE_TARGET" ]; then
    scp -o BatchMode=yes "$ARCHIVE" "$REMOTE_TARGET" && \\
        logger -t uhub-backup "Бэкап отправлен на $REMOTE_TARGET"
fi

logger -t uhub-backup "Резервная копия готова: $ARCHIVE"
`,
    },
    {
      id: 'uhub-tg-notify',
      filename: 'uhub-tg-notify.sh',
      title: 'Уведомления и отчёт в Telegram',
      category: 'monitoring',
      description:
        'Отправляет произвольное сообщение или сводку по роутеру OpenWrt (аптайм, память, число подключённых клиентов к порту) в Telegram-бот.',
      cronHint: '0 9 * * * /usr/local/bin/uhub-tg-notify.sh',
      content: `#!/bin/sh
# Уведомления о состоянии uHub в Telegram (через curl или wget)
# Использование: uhub-tg-notify.sh "Текст сообщения"
# Без аргументов отправляет ежедневную сводку.

BOT_TOKEN="${o.tg_bot_token_placeholder}"
CHAT_ID="${o.tg_chat_id_placeholder}"
PORT="${port}"
HUB_NAME="${u.hub_name}"

if [ -n "$1" ]; then
    TEXT="$1"
else
    PID="$(pidof uhub | awk '{print $1}')"
    if [ -n "$PID" ]; then
        STATUS="Работает (PID $PID)"
        RSS_KB="$(awk '/VmRSS/ {print $2}' /proc/$PID/status 2>/dev/null || echo 0)"
    else
        STATUS="Остановлен"
        RSS_KB="0"
    fi

    if command -v ss >/dev/null 2>&1; then
        CLIENTS="$(ss -tn state established "( sport = :$PORT )" | tail -n +2 | wc -l)"
    else
        CLIENTS="$(netstat -tn 2>/dev/null | grep ":$PORT " | grep ESTABLISHED | wc -l)"
    fi

    UPTIME="$(uptime | sed 's/.*up //; s/, *load.*//')"
    MEM_FREE="$(awk '/MemAvailable/ {printf "%d MB", $2/1024}' /proc/meminfo 2>/dev/null)"

    TEXT="📡 ${u.hub_name}
Адрес: ${uri}
Статус: $STATUS
Клиентов онлайн: $CLIENTS
RAM процесса: \${RSS_KB} KB
Свободно RAM: $MEM_FREE
Uptime роутера: $UPTIME"
fi

API_URL="https://api.telegram.org/bot\${BOT_TOKEN}/sendMessage"

if command -v curl >/dev/null 2>&1; then
    curl -sS -X POST "$API_URL" \\
        --data-urlencode "chat_id=$CHAT_ID" \\
        --data-urlencode "text=$TEXT" >/dev/null
else
    logger -t uhub-tg "Установите curl: opkg install curl"
    exit 1
fi
`,
    },
    {
      id: 'uhub-logrotate',
      filename: 'uhub-logrotate.sh',
      title: 'Ротация логов (защита памяти)',
      category: 'maintenance',
      description:
        'Безопасно усекает лог-файл uHub при превышении лимита КБ (copytruncate), сохраняет предыдущую копию .old и отправляет SIGHUP.',
      cronHint: '0 * * * * /usr/local/bin/uhub-logrotate.sh',
      content: `#!/bin/sh
# Лёгкая ротация логов uHub для OpenWrt (без установки logrotate)
# Рекомендуемый cron: 0 * * * * /usr/local/bin/uhub-logrotate.sh

LOG_FILE="${u.log_file}"
MAX_KB=${o.max_log_kb}

[ -f "$LOG_FILE" ] || exit 0

SIZE_KB="$(du -k "$LOG_FILE" | awk '{print $1}')"

if [ "$SIZE_KB" -ge "$MAX_KB" ]; then
    logger -t uhub-logrotate "Ротация $LOG_FILE (\${SIZE_KB} KB >= \${MAX_KB} KB)"
    tail -n 500 "$LOG_FILE" > "\${LOG_FILE}.old"
    : > "$LOG_FILE"
    /etc/init.d/uhub reload 2>/dev/null || killall -HUP uhub 2>/dev/null || true
fi
`,
    },
    {
      id: 'uhub-antiflood',
      filename: 'uhub-antiflood.sh',
      title: 'Firewall и защита от флуда',
      category: 'security',
      description:
        'Применяет правила UCI firewall и ограничения одновременных TCP-сессий с одного IP для выбранного движка OpenWrt (fw4 / fw3).',
      cronHint: 'Запускается вручную или из /etc/firewall.user',
      content: `#!/bin/sh
# Применение правил firewall и анти-флуд лимитов для uHub

set -e

${generateFirewallUci(state).trimEnd()}

echo "Правила безопасности для порта ${port} применены."
`,
    },
    {
      id: 'uhub-diag',
      filename: 'uhub-diag.sh',
      title: 'Диагностика, подключения и логи',
      category: 'monitoring',
      description:
        'Выводит версию uHub, память процесса, открытые сокеты, топ IP-адресов по числу соединений, проверку сертификата и последние ошибки.',
      cronHint: 'Запускается вручную по SSH при проверке проблем',
      content: `#!/bin/sh
# Быстрая диагностика DC++ хаба uHub на OpenWrt

PORT="${port}"
CONF="${base}/uhub.conf"
LOG="${u.log_file}"
CERT="${u.tls_certificate}"

echo "=== uHub: общая информация ==="
uhub -v 2>&1 || true
echo "Ожидаемый адрес: ${uri}"
echo ""

echo "=== Процесс и память ==="
PID="$(pidof uhub | awk '{print $1}')"
if [ -n "$PID" ]; then
    echo "PID: $PID"
    grep -E 'State|VmSize|VmRSS|Threads' /proc/$PID/status 2>/dev/null || true
    echo "Открытых дескрипторов (FD): $(ls /proc/$PID/fd 2>/dev/null | wc -l)"
else
    echo "Процесс uhub НЕ ЗАПУЩЕН!"
fi
echo ""

echo "=== Прослушиваемые порты ==="
if command -v ss >/dev/null 2>&1; then
    ss -ltnp | grep -E ":$PORT|uhub" || echo "Порт $PORT не найден в списке."
else
    netstat -ltnp 2>/dev/null | grep -E ":$PORT|uhub" || echo "Порт $PORT не найден в списке."
fi
echo ""

echo "=== Топ IP по активным подключениям ==="
netstat -tn 2>/dev/null | grep ":$PORT " | grep ESTABLISHED \\
    | awk '{print $5}' | cut -d: -f1 | sort | uniq -c | sort -rn | head -n 10
echo ""

if [ -f "$CERT" ] && command -v openssl >/dev/null 2>&1; then
    echo "=== TLS-сертификат ==="
    openssl x509 -in "$CERT" -noout -subject -dates
    echo ""
fi

echo "=== Последние 15 строк лога ==="
[ -f "$LOG" ] && tail -n 15 "$LOG" || echo "Лог-файл отсутствует: $LOG"

echo ""
echo "=== Последние записи logread ==="
logread | grep uhub | tail -n 10 || true
`,
    },
    {
      id: 'users-import',
      filename: 'users-import.sh',
      title: 'Импорт пользователей (uhub-passwd)',
      category: 'users',
      description:
        'Создаёт базу пользователей SQLite (если её нет) и добавляет все активные учётные записи, указанные во вкладке «Пользователи».',
      cronHint: 'Запускается вручную по SSH при обновлении списка пользователей',
      content: generateUsersCommands(state),
    },
    {
      id: 'uhub-ddns-hook',
      filename: 'uhub-ddns-hook.sh',
      title: 'Хук DDNS и проверка внешней доступности',
      category: 'maintenance',
      description:
        'Проверяет смену внешнего IP-адреса, обновляет DDNS-домен и убеждается, что хаб отвечает по доменному имени.',
      cronHint: '*/15 * * * * /usr/local/bin/uhub-ddns-hook.sh',
      content: `#!/bin/sh
# Проверка внешнего IP и обновление DDNS для uHub
# Поддерживается DuckDNS / пользовательский URL

DOMAIN="${o.ddns_domain || hostname}"
TOKEN="ВАШ_DDNS_TOKEN"
CACHE_FILE="/tmp/uhub-last-ip"
PORT="${o.open_wan_port ? o.wan_port : port}"

CUR_IP="$(curl -sS --max-time 10 https://api.ipify.org 2>/dev/null || true)"
[ -n "$CUR_IP" ] || {
    logger -t uhub-ddns "Не удалось определить внешний IP"
    exit 1
}

LAST_IP=""
[ -f "$CACHE_FILE" ] && LAST_IP="$(cat "$CACHE_FILE")"

if [ "$CUR_IP" != "$LAST_IP" ]; then
    logger -t uhub-ddns "IP изменился: \${LAST_IP:-нет} -> $CUR_IP"
    echo "$CUR_IP" > "$CACHE_FILE"
${
  o.ddns_provider === 'duckdns'
    ? `    SUBDOMAIN="\${DOMAIN%%.duckdns.org}"
    curl -sS "https://www.duckdns.org/update?domains=$SUBDOMAIN&token=$TOKEN&ip=$CUR_IP" >/dev/null
    logger -t uhub-ddns "DuckDNS обновлён для $DOMAIN"`
    : `    # Замените на команду обновления вашего DDNS-провайдера:
    # curl -sS "https://example.com/update?host=$DOMAIN&ip=$CUR_IP" >/dev/null`
}
fi

# Быстрая проверка доступности порта через локальный интерфейс
if command -v nc >/dev/null 2>&1; then
    nc -z -w 3 127.0.0.1 "${port}" || logger -t uhub-ddns "Внимание: локальный порт ${port} недоступен!"
fi
`,
    },
  ];
}
