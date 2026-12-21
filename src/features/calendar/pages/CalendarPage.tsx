import { AlertTriangle, CalendarDays, Plus, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import { addMonthsToKey, parseDateKey } from '@/core/utils/date';
import { useHabits } from '@/features/habits/useHabits';
import { useToday } from '@/features/habits/useToday';
import type { AppView } from '@/app/navigation';
import { DayDetailPanel } from '../components/DayDetailPanel';
import { HabitHistorySection } from '../components/HabitHistorySection';
import { MonthCalendar } from '../components/MonthCalendar';
import { YearHeatmap } from '../components/YearHeatmap';

export interface CalendarPageProps {
  onNavigate: (view: AppView) => void;
}

type CalendarView = 'month' | 'year';

const VIEW_OPTIONS: ReadonlyArray<{ id: CalendarView; label: string }> = [
  { id: 'month', label: 'Mes' },
  { id: 'year', label: 'Año' },
];

export function CalendarPage({ onNavigate }: CalendarPageProps) {
  const { habits, entries, status, error, reload } = useHabits();
  const today = useToday();

  const [view, setView] = useState<CalendarView>('month');
  const [selectedDate, setSelectedDate] = useState(today);
  const [cursorDate, setCursorDate] = useState(today);
  const [year, setYear] = useState(() => parseDateKey(today).getFullYear());

  const todayYear = parseDateKey(today).getFullYear();

  const handleSelectDate = (dateKey: string) => {
    setSelectedDate(dateKey);
    setCursorDate(dateKey);
    setView('month');
  };

  const changeMonth = (nextCursor: string) => {
    setCursorDate(nextCursor);
    const nextMonth = nextCursor.slice(0, 7);
    if (nextMonth === today.slice(0, 7)) {
      setSelectedDate(today);
    } else {
      setSelectedDate(`${nextMonth}-01`);
    }
  };

  const handlePreviousMonth = () => changeMonth(addMonthsToKey(cursorDate, -1));
  const handleNextMonth = () => changeMonth(addMonthsToKey(cursorDate, 1));
  const handleToday = () => {
    setCursorDate(today);
    setSelectedDate(today);
  };

  const changeView = (nextView: CalendarView) => {
    setView(nextView);
    if (nextView === 'year') {
      setYear(parseDateKey(selectedDate).getFullYear());
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Calendario
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            Revisa tu constancia día a día, mes a mes y año a año. Todo lo que ves sale de tus
            registros guardados en este dispositivo.
          </p>
        </div>
        <div
          role="group"
          aria-label="Vista del calendario"
          className="inline-flex w-fit shrink-0 rounded-xl bg-surface p-1 shadow-sm ring-1 ring-line"
        >
          {VIEW_OPTIONS.map((option) => {
            const active = view === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => changeView(option.id)}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-semibold transition-colors',
                  active
                    ? 'bg-accent-soft text-accent-strong shadow-sm ring-1 ring-accent-line'
                    : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </header>

      {status === 'error' ? (
        <div
          role="alert"
          className="flex flex-col items-center rounded-[28px] border border-danger/30 bg-danger-soft px-6 py-12 text-center"
        >
          <span className="flex size-14 items-center justify-center rounded-2xl bg-surface text-danger shadow-card">
            <AlertTriangle aria-hidden="true" className="size-7" />
          </span>
          <h2 className="mt-4 text-lg font-bold tracking-tight text-ink">
            No pudimos cargar tu calendario
          </h2>
          <p className="mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
            {error ?? 'Ha ocurrido un error inesperado al leer tus datos.'}
          </p>
          <Button className="mt-5" onClick={reload}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Reintentar
          </Button>
        </div>
      ) : status === 'loading' ? (
        <div aria-busy="true" aria-label="Cargando calendario" className="space-y-4">
          <div className="h-96 animate-pulse rounded-[28px] border border-line bg-surface" />
          <div className="h-40 animate-pulse rounded-[28px] border border-line bg-surface" />
        </div>
      ) : habits.length === 0 ? (
        <section className="relative overflow-hidden rounded-[32px] border border-line bg-surface px-6 py-14 text-center shadow-card sm:px-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-20 -top-24 size-64 rounded-full bg-brand-300/20 blur-3xl dark:bg-brand-600/15"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -right-16 size-64 rounded-full bg-fuchsia-300/20 blur-3xl dark:bg-fuchsia-600/10"
          />
          <div className="relative">
            <div className="mx-auto flex size-16 items-center justify-center rounded-[1.5rem] bg-accent-soft text-accent ring-1 ring-accent-line">
              <CalendarDays aria-hidden="true" className="size-7" />
            </div>
            <h2 className="mt-5 text-xl font-bold tracking-tight text-ink">
              Tu calendario empieza con un hábito
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
              Aún no hay hábitos que mostrar. Crea uno y empieza a registrar tus días para ver
              aquí tu progreso mensual y anual.
            </p>
            <Button className="mt-6" onClick={() => onNavigate('habits')}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Ir a mis hábitos
            </Button>
          </div>
        </section>
      ) : (
        <>
          <div
            className={cn(
              'grid grid-cols-1 gap-5',
              view === 'month' && 'xl:grid-cols-[minmax(0,1fr)_22rem] xl:items-start',
            )}
          >
            {view === 'month' ? (
              <MonthCalendar
                monthKey={cursorDate}
                todayKey={today}
                selectedDate={selectedDate}
                habits={habits}
                entries={entries}
                onSelectDate={handleSelectDate}
                onPreviousMonth={handlePreviousMonth}
                onNextMonth={handleNextMonth}
                onToday={handleToday}
              />
            ) : (
              <YearHeatmap
                year={year}
                todayKey={today}
                selectedDate={selectedDate}
                habits={habits}
                entries={entries}
                onSelectDate={handleSelectDate}
                onPreviousYear={() => setYear((current) => current - 1)}
                onNextYear={() => setYear((current) => current + 1)}
                onCurrentYear={() => setYear(todayYear)}
              />
            )}
            <DayDetailPanel
              dateKey={selectedDate}
              todayKey={today}
              habits={habits}
              entries={entries}
            />
          </div>

          <HabitHistorySection habits={habits} entries={entries} />
        </>
      )}
    </div>
  );
}
