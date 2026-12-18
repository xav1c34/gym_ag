import * as React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/db/database';
import { changeTrash, inspectDatabase, recentFinish, rememberFinish, undoAction } from '@/db/workoutSafety';
import { useAppStore } from '@/stores/appStore';
import { Button } from '@/components/ui/Button';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { formatRussianDate } from '@/utils/date';

export function IntegrityCheck() {
  const [report, setReport] = React.useState<Awaited<ReturnType<typeof inspectDatabase>>>();
  const [loading, setLoading] = React.useState(false);
  return <>
    <Button variant="secondary" disabled={loading} onClick={async () => {
      setLoading(true);
      try { setReport(await inspectDatabase()); }
      catch { window.alert('Не удалось проверить базу. Данные не изменены.'); }
      finally { setLoading(false); }
    }}>{loading ? 'Проверка…' : 'Проверить данные'}</Button>
    <ModalDialog open={!!report} onClose={() => setReport(undefined)} title="Проверка данных">
      {report && <div className="space-y-3 text-sm">
        <p>Тренировок с корзиной · {report.sessions} · Подходов · {report.sets}</p>
        <p>{report.problems.length ? 'Замечаний · ' + report.problems.length : 'Проблем не найдено'}</p>
        {report.problems.map((text, i) => <p key={i}>{text}</p>)}
        <p>Проверка ничего не меняет. Перед правками сохраните JSON-копию.</p>
      </div>}
    </ModalDialog>
  </>;
}

export function Recovery() {
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const trash = useLiveQuery(() => db.workoutSessions.where('status').equals('cancelled').toArray(), [], []);
  const active = useAppStore(s => s.activeSession);
  const { navigate, setActiveSession, refreshSettingsAndActive, pushToast } = useAppStore.getState();
  async function run(fn: () => Promise<void>) {
    setBusy(true);
    try { await fn(); }
    catch (e) { window.alert(e instanceof Error ? e.message : 'Операция отменена'); }
    finally { setBusy(false); }
  }
  return <div className="flex flex-wrap gap-2">
    <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>Корзина · {trash.length}</Button>
    {!active && recentFinish && <Button size="sm" variant="outline" disabled={busy} onClick={() => run(async () => {
      if (!recentFinish) return;
      const session = await undoAction(recentFinish);
      rememberFinish();
      setActiveSession(session);
      await refreshSettingsAndActive();
      navigate('/workout');
    })}>Отменить завершение</Button>}
    <ModalDialog open={open} title="Корзина" onClose={() => setOpen(false)}
      description="Здесь хранятся удалённые и отменённые тренировки до ручной очистки.">
      {!trash.length && <p>Корзина пуста</p>}
      {trash.toSorted((a,b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? '')).map(s =>
        <div key={s.id} className="space-y-2 border-b border-[var(--border-subtle)] py-3">
          <strong>{s.templateSnapshot.name}</strong>
          <p className="text-sm">{formatRussianDate(s.startedAt, 'd MMM yyyy HH:mm')} · {s.completedAt ? 'Завершена' : 'Не завершена'}</p>
          {s.deletedAt && <p className="text-xs">Удалена {formatRussianDate(s.deletedAt, 'd MMM yyyy HH:mm')}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={busy} onClick={() => run(async () => {
              const restored = await changeTrash(s.id, 'restore');
              if (restored?.status === 'active') {
                setActiveSession(restored);
                navigate('/workout');
              } else pushToast({ title: 'Тренировка восстановлена', tone: 'success' });
              setOpen(false);
            })}>Восстановить</Button>
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(async () => {
              if (window.confirm('Удалить тренировку «' + s.templateSnapshot.name + '» со всеми подходами навсегда? Вернуть её без копии будет невозможно.')) {
                await changeTrash(s.id, 'purge');
                if (recentFinish?.after.session.id === s.id) rememberFinish();
              }
            })}>Удалить навсегда</Button>
          </div>
        </div>)}
    </ModalDialog>
  </div>;
}
