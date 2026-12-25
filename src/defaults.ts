import { AppState, HubPreset, UhubPlugin } from './types';

export const DEFAULT_PLUGINS: UhubPlugin[] = [
  {
    id: 'mod_logging',
    filename: 'mod_logging.so',
    label: 'Журнал событий',
    description: 'Запись подключений, отключений и действий операторов в лог-файл.',
    enabled: true,
    params: 'file=/tmp/log/uhub-events.log',
  },
  {
    id: 'mod_auth_sqlite',
    filename: 'mod_auth_sqlite.so',
    label: 'Авторизация SQLite',
    description: 'Проверка паролей и ролей зарегистрированных пользователей из базы SQLite.',
    enabled: true,
    params: 'file=/etc/uhub/users.db',
  },
  {
    id: 'mod_auth_simple',
    filename: 'mod_auth_simple.so',
    label: 'Простая авторизация',
    description: 'Текстовый файл пользователей (используется вместо SQLite на старых сборках).',
    enabled: false,
    params: 'file=/etc/uhub/users.conf',
  },
  {
    id: 'mod_welcome',
    filename: 'mod_welcome.so',
    label: 'Приветствие (MOTD)',
    description: 'Отправка текста motd.txt и правил чата каждому вошедшему пользователю.',
    enabled: true,
    params: 'file=/etc/uhub/motd.txt',
  },
  {
    id: 'mod_chat_history',
    filename: 'mod_chat_history.so',
    label: 'История чата',
    description: 'Показ последних сообщений общего чата при подключении к хабу.',
    enabled: true,
    params: 'max_messages=25',
  },
  {
    id: 'mod_no_guest_downloads',
    filename: 'mod_no_guest_downloads.so',
    label: 'Запрет скачивания гостям',
    description: 'Гости могут общаться в чате, но скачивать файлы могут только зарегистрированные.',
    enabled: false,
    params: '',
  },
  {
    id: 'mod_topic',
    filename: 'mod_topic.so',
    label: 'Топик хаба',
    description: 'Позволяет операторам менять тему/объявление хаба командой !topic.',
    enabled: true,
    params: '',
  },
  {
    id: 'mod_chat_only',
    filename: 'mod_chat_only.so',
    label: 'Только чат',
    description: 'Отключает файлообмен и поиск, оставляя только текстовый чат.',
    enabled: false,
    params: '',
  },
];

export const DEFAULT_MOTD = `==================================================
  Добро пожаловать на хаб: %h
  Ваш ник: %n  |  IP-адрес: %a
==================================================

Правила нашего DC++ хаба:
1. Уважайте участников: без спама, флуда и оскорблений.
2. Не перегружайте канал: оставляйте минимум 2 открытых слота.
3. Рекомендуемые клиенты: AirDC++, FlylinkDC++, ApexDC++.
4. По вопросам регистрации и прав обращайтесь к операторам.

Полезные команды в чате:
  !help       — список доступных команд
  !rules      — повторно показать правила
  !uptime     — время работы хаба
  !userlist   — информация об онлайне

Приятного обмена и общения!`;

export const INITIAL_STATE: AppState = {
  profileName: 'Домашний OpenWrt хаб',
  uhub: {
    hub_name: 'OpenWrt LAN Hub',
    hub_description: 'Локальный DC++ хаб на базе uHub (OpenWrt)',
    hub_enabled: true,
    hub_hostname: 'hub.local',

    server_bind_addr: 'any',
    server_port: 1511,
    server_alt_ports: '',
    server_backlog: 50,
    max_users: 100,
    max_recv_buffer: 4096,
    max_send_buffer: 131072,
    max_send_buffer_soft: 98304,
    max_http_buffer: 4096,
    max_chat_history: 25,

    registered_users_only: false,
    register_self: false,
    obsolete_clients: false,
    default_share_size: 0,
    limit_min_share: 0,
    limit_max_share: 0,
    limit_min_slots: 1,
    limit_max_slots: 20,
    limit_max_hubs: 15,
    limit_max_hubs_user: 10,
    limit_max_hubs_reg: 12,
    limit_max_hubs_op: 25,
    limit_min_nick_length: 2,
    limit_max_nick_length: 32,

    tls_enable: true,
    tls_require: false,
    tls_certificate: '/etc/uhub/uhub.crt',
    tls_private_key: '/etc/uhub/uhub.key',
    tls_ciphersuite: 'HIGH:!aNULL:!MD5:!RC4',
    tls_version: '1.2',

    user_db_file: '/etc/uhub/users.db',
    file_acl: '/etc/uhub/rules.txt',
    file_plugins: '/etc/uhub/plugins.conf',
    log_file: '/tmp/log/uhub.log',
    log_verbosity: 2,

    msg_hub_full: 'Хаб заполнен. Попробуйте подключиться позже.',
    msg_hub_disabled: 'Хаб временно отключён на обслуживание.',
    msg_hub_registered_only: 'Доступ разрешён только зарегистрированным пользователям.',
    msg_auth_invalid_password: 'Неверный пароль. Проверьте настройки клиента.',
    msg_auth_user_not_found: 'Пользователь не найден в базе хаба.',
    msg_ban_permanently: 'Ваш адрес или ник заблокирован на хабе навсегда.',
    msg_ban_temporarily: 'Вы временно заблокированы на хабе.',

    extra_lines: '',
  },
  openwrt: {
    router_host: '192.168.1.1',
    ssh_user: 'root',
    ssh_port: 22,
    firewall_engine: 'fw4',
    zone_name: 'wan',
    open_wan_port: false,
    wan_port: 1511,
    enable_antiflood: true,
    connlimit_per_ip: 5,
    rate_limit_per_min: 30,
    storage_mode: 'flash',
    base_dir: '/etc/uhub',
    log_mode: 'tmp',
    max_log_kb: 512,
    ddns_domain: 'myhub.duckdns.org',
    ddns_provider: 'duckdns',
    run_user: 'root',
    procd_nofile: 4096,
    procd_respawn_threshold: 3600,
    procd_respawn_timeout: 5,
    procd_respawn_retry: 5,
    enable_sysctl_tuning: true,
    tg_bot_token_placeholder: 'ВАШ_BOT_TOKEN',
    tg_chat_id_placeholder: 'ВАШ_CHAT_ID',
    backup_dir: '/mnt/sda1/backups/uhub',
    backup_keep_days: 14,
    backup_remote_target: '',
  },
  users: [
    {
      id: 'u1',
      nick: 'Admin',
      role: 'admin',
      password: '',
      comment: 'Главный администратор хаба',
      enabled: true,
    },
    {
      id: 'u2',
      nick: 'Moderator',
      role: 'operator',
      password: '',
      comment: 'Оператор чата и модератор',
      enabled: true,
    },
    {
      id: 'u3',
      nick: 'NAS_Box',
      role: 'super',
      password: '',
      comment: 'Домашний файловый сервер с раздачей',
      enabled: true,
    },
    {
      id: 'u4',
      nick: 'GuestFriend',
      role: 'user',
      password: '',
      comment: 'Друг с доступом по паролю',
      enabled: true,
    },
  ],
  rules: [
    {
      id: 'r1',
      action: 'allow',
      target: 'ip',
      value: '192.168.1.0/24',
      comment: 'Основная домашняя подсеть LAN',
      enabled: true,
    },
    {
      id: 'r2',
      action: 'allow',
      target: 'ip',
      value: '10.8.0.0/24',
      comment: 'Клиенты WireGuard VPN',
      enabled: true,
    },
    {
      id: 'r3',
      action: 'deny',
      target: 'nick',
      value: '*spammer*',
      comment: 'Блокировка известных спам-ников',
      enabled: true,
    },
    {
      id: 'r4',
      action: 'ban',
      target: 'nick',
      value: 'admin_fake',
      comment: 'Запрет подделки администратора',
      enabled: true,
    },
  ],
  plugins: DEFAULT_PLUGINS,
  motd: DEFAULT_MOTD,
  customScripts: [],
};

export const HUB_PRESETS: HubPreset[] = [
  {
    id: 'home-lan',
    name: 'Домашний LAN',
    description: 'Открытый вход в локальной сети без обязательного TLS и паролей.',
    apply: (current) => ({
      ...current,
      profileName: 'Домашний LAN хаб',
      uhub: {
        ...current.uhub,
        hub_name: 'OpenWrt LAN Hub',
        hub_hostname: 'hub.local',
        server_port: 1511,
        max_users: 50,
        registered_users_only: false,
        tls_enable: false,
        tls_require: false,
        limit_min_share: 0,
        limit_min_slots: 1,
        log_file: '/tmp/log/uhub.log',
      },
      openwrt: {
        ...current.openwrt,
        open_wan_port: false,
        wan_port: 1511,
        log_mode: 'tmp',
      },
    }),
  },
  {
    id: 'public-tls',
    name: 'Публичный с TLS',
    description: 'Выход в интернет через WAN, обязательный ADCS/TLS и анти-флуд.',
    apply: (current) => ({
      ...current,
      profileName: 'Публичный TLS хаб',
      uhub: {
        ...current.uhub,
        hub_name: 'OpenWrt Public ADCS Hub',
        hub_hostname: current.openwrt.ddns_domain || 'myhub.duckdns.org',
        server_port: 1511,
        max_users: 300,
        registered_users_only: false,
        tls_enable: true,
        tls_require: true,
        limit_min_share: 10,
        limit_min_slots: 2,
        log_file: '/tmp/log/uhub.log',
      },
      openwrt: {
        ...current.openwrt,
        open_wan_port: true,
        wan_port: 1511,
        enable_antiflood: true,
        connlimit_per_ip: 4,
        rate_limit_per_min: 20,
      },
    }),
  },
  {
    id: 'private-friends',
    name: 'Приватный для друзей',
    description: 'Только по логину и паролю, принудительное шифрование и без гостей.',
    apply: (current) => ({
      ...current,
      profileName: 'Приватный хаб (только свои)',
      uhub: {
        ...current.uhub,
        hub_name: 'Private Friends Hub',
        hub_hostname: current.openwrt.ddns_domain || 'private.duckdns.org',
        server_port: 4111,
        max_users: 40,
        registered_users_only: true,
        register_self: false,
        tls_enable: true,
        tls_require: true,
        limit_min_share: 0,
        limit_min_slots: 1,
      },
      openwrt: {
        ...current.openwrt,
        open_wan_port: true,
        wan_port: 4111,
        enable_antiflood: true,
        connlimit_per_ip: 3,
      },
      plugins: current.plugins.map((p) =>
        p.id === 'mod_auth_sqlite'
          ? { ...p, enabled: true }
          : p.id === 'mod_auth_simple'
          ? { ...p, enabled: false }
          : p
      ),
    }),
  },
  {
    id: 'low-ram',
    name: 'Легкий (128 MB RAM)',
    description: 'Минимальные буферы и логи в /tmp для компактных роутеров без USB.',
    apply: (current) => ({
      ...current,
      profileName: 'Экономный профиль (128 MB)',
      uhub: {
        ...current.uhub,
        max_users: 30,
        server_backlog: 20,
        max_recv_buffer: 2048,
        max_send_buffer: 65536,
        max_send_buffer_soft: 49152,
        max_http_buffer: 2048,
        max_chat_history: 10,
        log_file: '/tmp/log/uhub.log',
        log_verbosity: 1,
      },
      openwrt: {
        ...current.openwrt,
        storage_mode: 'flash',
        log_mode: 'tmp',
        max_log_kb: 256,
        procd_nofile: 1024,
      },
      plugins: current.plugins.map((p) =>
        p.id === 'mod_chat_history' ? { ...p, params: 'max_messages=10' } : p
      ),
    }),
  },
];

export const ROLE_LABELS: Record<string, string> = {
  admin: 'Администратор',
  operator: 'Оператор',
  super: 'Суперпользователь',
  user: 'Пользователь',
  guest: 'Гость',
};
