import {
  FileCode2,
  LayoutDashboard,
  Moon,
  Puzzle,
  RotateCcw,
  Router,
  ShieldBan,
  Sliders,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { NavSection } from '../types';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  issueCount: number;
  dark: boolean;
  onToggleTheme: () => void;
  onReset: () => void;
  openMobile: boolean;
  onCloseMobile: () => void;
  profileName: string;
  hubPort: number;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Обзор и проверки', icon: LayoutDashboard },
  { id: 'uhub', label: 'Конфиг uhub.conf', icon: Sliders },
  { id: 'users', label: 'Пользователи', icon: Users },
  { id: 'rules', label: 'Правила ACL', icon: ShieldBan },
  { id: 'plugins', label: 'Плагины и MOTD', icon: Puzzle },
  { id: 'openwrt', label: 'OpenWrt и Firewall', icon: Router },
  { id: 'scripts', label: 'Скрипты', icon: FileCode2 },
];

export function Sidebar({
  active,
  onSelect,
  issueCount,
  dark,
  onToggleTheme,
  onReset,
  openMobile,
  onCloseMobile,
  profileName,
  hubPort,
}: SidebarProps) {
  const navContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2 px-5 h-16 border-b border-slate-200 dark:border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-teal-700 dark:bg-teal-600 flex items-center justify-center shrink-0">
            <Router className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap truncate">
            uHub Studio
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Закрыть меню"
          className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800/80">
        <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
          {profileName}
        </div>
        <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
          OpenWrt · TCP {hubPort}
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5" aria-label="Разделы">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-[13px] font-medium rounded-md transition-colors cursor-pointer text-left ${
                isActive
                  ? 'bg-teal-50 text-teal-800 dark:bg-teal-500/10 dark:text-teal-300'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate whitespace-nowrap">{item.label}</span>
              </span>
              {item.id === 'overview' && issueCount > 0 && (
                <span className="text-[11px] font-mono tabular-nums text-amber-700 dark:text-amber-400 shrink-0">
                  {issueCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-1 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 rounded-md transition-colors cursor-pointer"
        >
          {dark ? <Sun className="w-4 h-4 shrink-0" /> : <Moon className="w-4 h-4 shrink-0" />}
          <span className="whitespace-nowrap">{dark ? 'Светлая тема' : 'Тёмная тема'}</span>
        </button>
        <button
          type="button"
          onClick={onReset}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-[13px] font-medium text-slate-600 dark:text-slate-400 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50/70 dark:hover:bg-rose-500/10 rounded-md transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
          <span className="whitespace-nowrap">Сбросить настройки</span>
        </button>
        <div className="pt-2 px-3 border-t border-slate-100 dark:border-slate-800/80 text-[11px] text-slate-500 dark:text-slate-400">
          Идея: <span className="font-mono text-slate-700 dark:text-slate-300">dcbeelinekz</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[248px] shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>
      {openMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[268px] max-w-[85vw] h-full shadow-xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
