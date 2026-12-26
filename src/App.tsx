import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Menu } from 'lucide-react';
import { AppState, NavSection, OpenWrtConfig, UhubConfig } from './types';
import { HUB_PRESETS, INITIAL_STATE } from './defaults';
import { generateBundleScript, validateConfig } from './generators';
import { downloadFile } from './utils';
import { Sidebar } from './components/Sidebar';
import { OverviewView } from './components/OverviewView';
import { UhubConfigView } from './components/UhubConfigView';
import { UsersView } from './components/UsersView';
import { RulesView } from './components/RulesView';
import { PluginsMotdView } from './components/PluginsMotdView';
import { OpenWrtView } from './components/OpenWrtView';
import { ScriptsView } from './components/ScriptsView';
import { ExportModal } from './components/ExportModal';
import { Toast } from './components/Toast';

const STORAGE_KEY = 'uhub_openwrt_studio_state_v1';
const THEME_KEY = 'uhub_openwrt_studio_theme_v1';

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Обзор и проверки',
  uhub: 'Конфигурация uhub.conf',
  users: 'Пользователи и роли',
  rules: 'Правила доступа ACL',
  plugins: 'Плагины и приветствие',
  openwrt: 'OpenWrt, Firewall и procd',
  scripts: 'Полезные скрипты',
};

function loadInitialState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.uhub || !parsed.openwrt) return INITIAL_STATE;
    return {
      ...INITIAL_STATE,
      ...parsed,
      uhub: { ...INITIAL_STATE.uhub, ...parsed.uhub },
      openwrt: { ...INITIAL_STATE.openwrt, ...parsed.openwrt },
      users: Array.isArray(parsed.users) ? parsed.users : INITIAL_STATE.users,
      rules: Array.isArray(parsed.rules) ? parsed.rules : INITIAL_STATE.rules,
      plugins: Array.isArray(parsed.plugins) ? parsed.plugins : INITIAL_STATE.plugins,
      customScripts: Array.isArray(parsed.customScripts) ? parsed.customScripts : [],
    };
  } catch {
    return INITIAL_STATE;
  }
}

export default function App() {
  const [state, setState] = useState<AppState>(loadInitialState);
  const [active, setActive] = useState<NavSection>('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const [dark, setDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const checks = useMemo(() => validateConfig(state), [state]);
  const issueCount = useMemo(
    () => checks.filter((c) => c.severity === 'error' || c.severity === 'warning').length,
    [checks]
  );

  const updateUhub = useCallback((patch: Partial<UhubConfig>) => {
    setState((prev) => ({ ...prev, uhub: { ...prev.uhub, ...patch } }));
  }, []);

  const updateOpenWrt = useCallback((patch: Partial<OpenWrtConfig>) => {
    setState((prev) => ({ ...prev, openwrt: { ...prev.openwrt, ...patch } }));
  }, []);

  const handleApplyPreset = useCallback(
    (presetId: string) => {
      const preset = HUB_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setState((prev) => preset.apply(prev));
      notify(`Применён профиль: ${preset.name}`);
    },
    [notify]
  );

  const handleDownloadBundle = useCallback(() => {
    downloadFile('deploy-uhub.sh', generateBundleScript(state));
    notify('Скачан скрипт установки deploy-uhub.sh');
  }, [state, notify]);

  const handleConfirmReset = useCallback(() => {
    setState(INITIAL_STATE);
    setResetConfirmOpen(false);
    notify('Настройки сброшены к значениям по умолчанию');
  }, [notify]);

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        active={active}
        onSelect={setActive}
        issueCount={issueCount}
        dark={dark}
        onToggleTheme={() => setDark((d) => !d)}
        onReset={() => setResetConfirmOpen(true)}
        openMobile={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        profileName={state.profileName}
        hubPort={state.uhub.server_port}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Открыть меню"
              className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
                uHub OpenWrt
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-slate-900 dark:text-slate-100 truncate whitespace-nowrap">
                {SECTION_TITLES[active]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Экспорт
            </button>
            <button
              type="button"
              onClick={handleDownloadBundle}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Скачать пакет</span>
              <span className="sm:hidden">Пакет</span>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {active === 'overview' && (
            <OverviewView
              state={state}
              checks={checks}
              onApplyPreset={handleApplyPreset}
              onNavigate={setActive}
              onNotify={notify}
              onOpenExport={() => setExportOpen(true)}
            />
          )}
          {active === 'uhub' && (
            <UhubConfigView state={state} onChange={updateUhub} onNotify={notify} />
          )}
          {active === 'users' && (
            <UsersView
              state={state}
              onUpdateUsers={(users) => setState((prev) => ({ ...prev, users }))}
              onUpdateDbPath={(user_db_file) => updateUhub({ user_db_file })}
              onNotify={notify}
            />
          )}
          {active === 'rules' && (
            <RulesView
              state={state}
              onUpdateRules={(rules) => setState((prev) => ({ ...prev, rules }))}
              onNotify={notify}
            />
          )}
          {active === 'plugins' && (
            <PluginsMotdView
              state={state}
              onUpdatePlugins={(plugins) => setState((prev) => ({ ...prev, plugins }))}
              onUpdateMotd={(motd) => setState((prev) => ({ ...prev, motd }))}
              onNotify={notify}
            />
          )}
          {active === 'openwrt' && (
            <OpenWrtView
              state={state}
              onChange={updateOpenWrt}
              onSyncLogPath={(log_file) => updateUhub({ log_file })}
              onNotify={notify}
            />
          )}
          {active === 'scripts' && (
            <ScriptsView
              state={state}
              onUpdateCustomScripts={(customScripts) =>
                setState((prev) => ({ ...prev, customScripts }))
              }
              onNotify={notify}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 dark:border-slate-800 px-4 sm:px-6 lg:px-8 py-4">
          <div className="w-full max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>uHub OpenWrt Studio · Все настройки сохраняются локально в браузере</span>
            <span>
              Идея проекта: <span className="font-mono text-slate-700 dark:text-slate-300">dcbeelinekz</span>
            </span>
          </div>
        </footer>
      </div>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        state={state}
        onImportState={(next) => setState(next)}
        onNotify={notify}
      />

      {resetConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60"
          onClick={() => setResetConfirmOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="reset-dialog-title"
              className="text-sm font-semibold text-slate-900 dark:text-slate-100"
            >
              Сбросить все настройки?
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
              Текущий конфиг, список пользователей, правила ACL и добавленные вами скрипты будут заменены стандартными значениями.
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-3.5 py-1.5 text-xs font-medium rounded-md bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
              >
                Сбросить
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast message={toast} />
    </div>
  );
}
