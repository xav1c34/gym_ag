import * as React from 'react';
import { GripVertical } from 'lucide-react';
import { ModalDialog } from '@/components/ui/ModalDialog';
import { Button } from '@/components/ui/Button';
import type { SessionExerciseSnapshot } from '@/types';

interface Props {
  exercises: SessionExerciseSnapshot[];
  onJump: (id: string) => void;
  counts: Map<string, string>;
  onSave: (ids: string[]) => Promise<void>;
  onClose: () => void;
}

export function ExerciseOrderMenu({ exercises, onSave, onClose, counts, onJump }: Props) {
  const [sorting, setSorting] = React.useState(false);
  const [items, setItems] = React.useState(exercises);
  const [selected, setSelected] = React.useState<number | null>(null);
  const [target, setTarget] = React.useState<number | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const list = React.useRef<HTMLOListElement>(null);
  const drag = React.useRef<{ from: number; pointer: number; y: number; frame: number } | null>(null);

  function cancelDrag() {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
    drag.current = null;
    setTarget(null);
  }

  React.useEffect(() => () => {
    if (drag.current) cancelAnimationFrame(drag.current.frame);
  }, []);

  function move(from: number, to: number) {
    setSelected(null);
    if (from === to) return;
    const reordered = [...items];
    const [item] = reordered.splice(from, 1);
    reordered.splice(to, 0, item!);
    setItems(reordered);
  }

  function indexAt(y: number) {
    const rows = Array.from(list.current!.children);
    const index = rows.findIndex(row => y < row.getBoundingClientRect().bottom + 4);
    return index < 0 ? rows.length - 1 : index;
  }

  function track() {
    const current = drag.current;
    const container = list.current;
    if (!current || !container) return;
    const bounds = container.getBoundingClientRect();
    if (current.y < bounds.top + 32) container.scrollTop -= 7;
    else if (current.y > bounds.bottom - 32) container.scrollTop += 7;
    setTarget(indexAt(current.y));
    current.frame = requestAnimationFrame(track);
  }

  return (
    <ModalDialog open onClose={onClose} title="Порядок упражнений"
      className="exercise-order-menu"
      description={sorting ? "Выберите упражнение, затем новое место." : "Нажмите для перехода или перетащите за ручку."}>
      <ol ref={list} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain">
        {items.map((item, index) => {
          const picked = selected === index || drag.current?.from === index;
          return (
            <li key={item.id} className={`flex items-center rounded-2xl border ${picked
              ? 'border-[var(--accent)] bg-[var(--accent-muted)]'
              : 'border-[var(--border-subtle)] bg-[var(--bg-secondary)]'} ${
                target === index && !picked ? 'ring-2 ring-inset ring-[var(--accent)]' : ''
              }`}>
              <button type="button" disabled={saving} aria-pressed={picked}
                className="flex min-h-14 min-w-0 flex-1 items-center gap-3 px-3 text-left text-sm font-medium"
                onClick={() => {
                  if (!sorting) { onClose(); onJump(item.id); }
                  else if (selected === null) setSelected(index);
                  else move(selected, index);
                }}>
                <span className="font-bold tabular-nums text-[var(--accent-text)]">{index + 1}</span>
                <span className="min-w-0">{item.exerciseName}
                  <span className="block text-xs text-[var(--text-secondary)]">
                    {item.skipped ? 'Пропущено' : item.deferred ? 'Занято · ' : ''}{counts.get(item.id)}
                  </span>
                </span>
              </button>
              <button type="button" aria-label={`Перетащить ${item.exerciseName}`}
                disabled={saving}
                className="grid w-12 shrink-0 touch-none select-none place-items-center self-stretch cursor-grab text-[var(--text-secondary)] active:cursor-grabbing"
                onClick={e => { if (!e.detail) { setSorting(true); setSelected(index); } }}
                onPointerDown={e => {
                  if (!e.isPrimary || e.button !== 0 || drag.current) return;
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setSorting(true);
                  setSelected(null);
                  drag.current = { from: index, pointer: e.pointerId, y: e.clientY, frame: 0 };
                  track();
                }}
                onPointerMove={e => {
                  if (drag.current?.pointer === e.pointerId) drag.current.y = e.clientY;
                }}
                onPointerUp={e => {
                  if (drag.current?.pointer !== e.pointerId) return;
                  move(drag.current.from, indexAt(e.clientY));
                  cancelDrag();
                }}
                onPointerCancel={cancelDrag}
                onLostPointerCapture={cancelDrag}>
                <GripVertical aria-hidden="true" className="size-5 pointer-events-none" />
              </button>
            </li>
          );
        })}
      </ol>
      <p className="my-3 text-xs text-[var(--text-secondary)]" aria-live="polite">
        {error || (selected === null ? 'Изменится только текущая тренировка.' : 'Выберите новое место для упражнения №' + (selected + 1))}
      </p>
      <Button variant="secondary" className="mb-2 w-full" disabled={saving}
        onClick={() => {setSelected(null); setSorting(!sorting);}}>
        {sorting ? 'К навигации' : 'Переставить нажатием'}
      </Button>
      <Button className="w-full" disabled={saving} onClick={async () => {
        setSaving(true);
        try {
          await onSave(items.map(item => item.id));
          onClose();
        } catch {
          setError('Не удалось сохранить порядок. Закройте меню и повторите попытку.');
          setSaving(false);
        }
      }}>Сохранить порядок</Button>
    </ModalDialog>
  );
}
