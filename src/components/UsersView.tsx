import { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { AppState, HubUser, UserRole } from '../types';
import { ROLE_LABELS } from '../defaults';
import { generateUsersCommands } from '../generators';
import { uid } from '../utils';
import { CodePreview } from './CodePreview';
import { Field, SectionBlock, inputClass, monoInputClass } from './FormFields';

interface UsersViewProps {
  state: AppState;
  onUpdateUsers: (users: HubUser[]) => void;
  onUpdateDbPath: (path: string) => void;
  onNotify: (msg: string) => void;
}

const ROLES: UserRole[] = ['admin', 'operator', 'super', 'user', 'guest'];

export function UsersView({
  state,
  onUpdateUsers,
  onUpdateDbPath,
  onNotify,
}: UsersViewProps) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [newNick, setNewNick] = useState('');
  const [newRole, setNewRole] = useState<UserRole>('user');
  const [newPass, setNewPass] = useState('');
  const [newComment, setNewComment] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.nick.toLowerCase().includes(q) ||
        u.comment.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
  }, [state.users, search, roleFilter]);

  const script = useMemo(() => generateUsersCommands(state), [state]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const nick = newNick.trim();
    if (!nick) return;
    if (state.users.some((u) => u.nick.toLowerCase() === nick.toLowerCase())) {
      onNotify(`Пользователь «${nick}» уже есть в списке`);
      return;
    }
    const created: HubUser = {
      id: uid('usr'),
      nick,
      role: newRole,
      password: newPass,
      comment: newComment.trim(),
      enabled: true,
    };
    onUpdateUsers([...state.users, created]);
    setNewNick('');
    setNewPass('');
    setNewComment('');
    onNotify(`Добавлен пользователь: ${nick}`);
  };

  const handleToggle = (id: string) => {
    onUpdateUsers(state.users.map((u) => (u.id === id ? { ...u, enabled: !u.enabled } : u)));
  };

  const handleRoleChange = (id: string, role: UserRole) => {
    onUpdateUsers(state.users.map((u) => (u.id === id ? { ...u, role } : u)));
  };

  const handleDelete = (id: string, nick: string) => {
    onUpdateUsers(state.users.filter((u) => u.id !== id));
    onNotify(`Удалён пользователь: ${nick}`);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className="xl:col-span-7 space-y-5">
        <SectionBlock
          title="Добавить учётную запись"
          description="Если оставить пароль пустым, скрипт uhub-passwd безопасно запросит его вручную в SSH."
        >
          <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <Field label="Ник в DC++" className="sm:col-span-3">
              <input
                type="text"
                required
                value={newNick}
                onChange={(e) => setNewNick(e.target.value)}
                placeholder="Ivan_LAN"
                className={inputClass}
              />
            </Field>
            <Field label="Роль" className="sm:col-span-3">
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as UserRole)}
                className={inputClass}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]} ({r})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Пароль (опц.)" className="sm:col-span-3">
              <input
                type="text"
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                placeholder="запросить в SSH"
                className={monoInputClass}
              />
            </Field>
            <div className="sm:col-span-3">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium rounded-md bg-teal-700 hover:bg-teal-800 dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Добавить</span>
              </button>
            </div>
            <Field label="Комментарий" className="sm:col-span-8">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Например: ноутбук в гостиной"
                className={inputClass}
              />
            </Field>
            <Field label="Путь к базе SQLite" className="sm:col-span-4">
              <input
                type="text"
                value={state.uhub.user_db_file}
                onChange={(e) => onUpdateDbPath(e.target.value)}
                className={monoInputClass}
              />
            </Field>
          </form>
        </SectionBlock>

        <section className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-lg overflow-hidden">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск по нику или заметке..."
                className={`${inputClass} pl-9 py-1.5 text-xs`}
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md overflow-x-auto">
              {[
                { id: 'all', label: 'Все' },
                { id: 'admin', label: 'Admin' },
                { id: 'operator', label: 'Op' },
                { id: 'super', label: 'Super' },
                { id: 'user', label: 'User' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    roleFilter === tab.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Пользователи по выбранному фильтру не найдены.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-4 w-10">Вкл</th>
                    <th className="py-2.5 px-4">Ник</th>
                    <th className="py-2.5 px-4">Роль</th>
                    <th className="py-2.5 px-4">Пароль</th>
                    <th className="py-2.5 px-4">Комментарий</th>
                    <th className="py-2.5 px-4 w-12 text-right"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-[13px]">
                  {filtered.map((user) => (
                    <tr
                      key={user.id}
                      className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors ${
                        !user.enabled ? 'opacity-55' : ''
                      }`}
                    >
                      <td className="py-2.5 px-4">
                        <input
                          type="checkbox"
                          checked={user.enabled}
                          onChange={() => handleToggle(user.id)}
                          aria-label={`Включить ${user.nick}`}
                          className="rounded border-slate-300 text-teal-700 focus:ring-teal-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-2.5 px-4 font-mono font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {user.nick}
                      </td>
                      <td className="py-2.5 px-4">
                        <select
                          value={user.role}
                          onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)}
                          className="text-xs font-mono px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-200 cursor-pointer"
                        >
                          {ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-500 dark:text-slate-400 font-mono whitespace-nowrap">
                        {user.password ? '••••••' : 'ввод в SSH'}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-[200px] truncate">
                        {user.comment || '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(user.id, user.nick)}
                          aria-label={`Удалить ${user.nick}`}
                          className="p-1.5 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      <div className="xl:col-span-5 xl:sticky xl:top-20">
        <CodePreview
          title="users-import.sh"
          path={`База: ${state.uhub.user_db_file}`}
          filename="users-import.sh"
          code={script}
          onNotify={onNotify}
          maxHeightClass="max-h-[calc(100vh-11rem)]"
        />
      </div>
    </div>
  );
}
