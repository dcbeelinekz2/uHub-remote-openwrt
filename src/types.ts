export type NavSection =
  | 'overview'
  | 'uhub'
  | 'users'
  | 'rules'
  | 'plugins'
  | 'openwrt'
  | 'scripts';

export type UserRole = 'admin' | 'operator' | 'super' | 'user' | 'guest';

export interface HubUser {
  id: string;
  nick: string;
  role: UserRole;
  password: string;
  comment: string;
  enabled: boolean;
}

export type RuleAction = 'allow' | 'deny' | 'ban';
export type RuleTarget = 'ip' | 'nick' | 'cid' | 'client';

export interface AclRule {
  id: string;
  action: RuleAction;
  target: RuleTarget;
  value: string;
  comment: string;
  enabled: boolean;
}

export interface UhubPlugin {
  id: string;
  filename: string;
  label: string;
  description: string;
  enabled: boolean;
  params: string;
}

export interface UhubConfig {
  // Identity
  hub_name: string;
  hub_description: string;
  hub_enabled: boolean;
  hub_hostname: string;

  // Network
  server_bind_addr: string;
  server_port: number;
  server_alt_ports: string;
  server_backlog: number;
  max_users: number;
  max_recv_buffer: number;
  max_send_buffer: number;
  max_send_buffer_soft: number;
  max_http_buffer: number;
  max_chat_history: number;

  // Access & limits
  registered_users_only: boolean;
  register_self: boolean;
  obsolete_clients: boolean;
  default_share_size: number;
  limit_min_share: number; // in GiB for UI, converted to bytes in uhub.conf
  limit_max_share: number; // in GiB (0 = unlimited)
  limit_min_slots: number;
  limit_max_slots: number;
  limit_max_hubs: number;
  limit_max_hubs_user: number;
  limit_max_hubs_reg: number;
  limit_max_hubs_op: number;
  limit_min_nick_length: number;
  limit_max_nick_length: number;

  // TLS
  tls_enable: boolean;
  tls_require: boolean;
  tls_certificate: string;
  tls_private_key: string;
  tls_ciphersuite: string;
  tls_version: string;

  // Files & Logging
  user_db_file: string;
  file_acl: string;
  file_plugins: string;
  log_file: string;
  log_verbosity: number;

  // Messages
  msg_hub_full: string;
  msg_hub_disabled: string;
  msg_hub_registered_only: string;
  msg_auth_invalid_password: string;
  msg_auth_user_not_found: string;
  msg_ban_permanently: string;
  msg_ban_temporarily: string;

  // Extra custom directives
  extra_lines: string;
}

export type FirewallEngine = 'fw4' | 'fw3';
export type StorageMode = 'flash' | 'extroot';
export type LogMode = 'tmp' | 'flash' | 'extroot';

export interface OpenWrtConfig {
  router_host: string;
  ssh_user: string;
  ssh_port: number;
  firewall_engine: FirewallEngine;
  zone_name: string;
  open_wan_port: boolean;
  wan_port: number;
  enable_antiflood: boolean;
  connlimit_per_ip: number;
  rate_limit_per_min: number;
  storage_mode: StorageMode;
  base_dir: string;
  log_mode: LogMode;
  max_log_kb: number;
  ddns_domain: string;
  ddns_provider: 'none' | 'duckdns' | 'noip' | 'custom';
  run_user: string;
  procd_nofile: number;
  procd_respawn_threshold: number;
  procd_respawn_timeout: number;
  procd_respawn_retry: number;
  enable_sysctl_tuning: boolean;
  tg_bot_token_placeholder: string;
  tg_chat_id_placeholder: string;
  backup_dir: string;
  backup_keep_days: number;
  backup_remote_target: string;
}

export interface CustomScript {
  id: string;
  filename: string;
  title: string;
  category: ScriptCategory;
  description: string;
  cronHint: string;
  content: string;
  isCustom?: boolean;
}

export type ScriptCategory = 'deploy' | 'security' | 'monitoring' | 'maintenance' | 'users';

export interface AppState {
  profileName: string;
  uhub: UhubConfig;
  openwrt: OpenWrtConfig;
  users: HubUser[];
  rules: AclRule[];
  plugins: UhubPlugin[];
  motd: string;
  customScripts: CustomScript[];
}

export type CheckSeverity = 'error' | 'warning' | 'ok';

export interface ConfigCheck {
  id: string;
  severity: CheckSeverity;
  title: string;
  detail: string;
  section: NavSection;
}

export interface HubPreset {
  id: string;
  name: string;
  description: string;
  apply: (current: AppState) => AppState;
}
