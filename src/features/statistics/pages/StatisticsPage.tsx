import {
  Activity,
  AlertTriangle,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Info,
  Minus,
  Plus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import { useHabits } from '@/features/habits/useHabits';
import { useToday } from '@/features/habits/useToday';
import type { AppView } from '@/app/navigation';
import { EvolutionChart } from '../components/EvolutionChart';
import { HabitRanking } from '../components/HabitRanking';
import { HabitStatsList } from '../components/HabitStatsList';
import {
  canGoToNextPeriod,
  formatCompletedDelta,
  formatRateDelta,
  formatRatePercent,
  getComparisonLabel,
  getCurrentPeriod,
  getEvolutionSeries,
  getPeriodForDate,
  getPeriodStatistics,
  shiftPeriod,
  type StatisticsPeriod,
  type StatisticsPeriodType,
} from '../statisticsLogic';

export interface StatisticsPageProps {
  onNavigate: (view: AppView) => void;
}

const PERIOD_OPTIONS: ReadonlyArray<{ id: StatisticsPeriodType; label: string }> = [
  { id: 'week', label: 'Semanal' },
  { id: 'month', label: 'Mensual' },
];

export function StatisticsPage({ onNavigate }: StatisticsPageProps) {
  const { habits, entries, status, error, reload } = useHabits();
  const today = useToday();
  const [periodType, setPeriodType] = useState<StatisticsPeriodType>('week');
  const [anchorKey, setAnchorKey] = useState(today);

  const period = useMemo(
    () => getPeriodForDate(periodType, anchorKey),
    [periodType, anchorKey],
  );
  const currentPeriod = useMemo(
    () => getCurrentPeriod(periodType, today),
    [periodType, today],
  );
  const isCurrent = period.startKey === currentPeriod.startKey;
  const canGoNext = canGoToNextPeriod(period, today);

  const stats = useMemo(
    () => getPeriodStatistics(habits, entries, periodType, anchorKey, today),
    [habits, entries, periodType, anchorKey, today],
  );
  const evolution = useMemo(
    () => getEvolutionSeries(habits, entries, periodType, anchorKey, today),
    [habits, entries, periodType, anchorKey, today],
  );

  const changePeriodType = (nextType: StatisticsPeriodType) => {
    if (nextType === periodType) return;
    setPeriodType(nextType);
    setAnchorKey(today);
  };

  const handlePrevious = () => setAnchorKey(shiftPeriod(period, -1).startKey);
  const handleNext = () => {
    if (canGoNext) setAnchorKey(shiftPeriod(period, 1).startKey);
  };
  const handleCurrent = () => setAnchorKey(today);
  const handleSelectPeriod = (selected: StatisticsPeriod) =>
    setAnchorKey(selected.startKey);

  const previousLabel = periodType === 'week' ? 'Semana anterior' : 'Mes anterior';
  const nextLabel = periodType === 'week' ? 'Semana siguiente' : 'Mes siguiente';
  const delta = stats.comparison.rateDeltaPoints;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
            Estadísticas
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-[15px]">
            Porcentajes de cumplimiento, comparaciones, hábitos más constantes y evolución
            histórica, calculados a partir de tus registros reales.
          </p>
        </div>
        <div
          role="group"
          aria-label="Periodo de estadísticas"
          className="inline-flex w-fit shrink-0 rounded-xl bg-surface p-1 shadow-sm ring-1 ring-line"
        >
          {PERIOD_OPTIONS.map((option) => {
            const active = periodType === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => changePeriodType(option.id)}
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
            No pudimos cargar tus estadísticas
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
        <div aria-busy="true" aria-label="Cargando estadísticas" className="space-y-4">
          <div className="h-24 animate-pulse rounded-[28px] border border-line bg-surface" />
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="h-32 animate-pulse rounded-[24px] border border-line bg-surface" />
            <div className="h-32 animate-pulse rounded-[24px] border border-line bg-surface" />
            <div className="h-32 animate-pulse rounded-[24px] border border-line bg-surface" />
          </div>
          <div className="h-80 animate-pulse rounded-[28px] border border-line bg-surface" />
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
              <BarChart3 aria-hidden="true" className="size-7" />
            </div>
            <h2 className="mt-5 text-xl font-bold tracking-tight text-ink">
              Tus estadísticas empiezan con un hábito
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
              Aún no hay datos que analizar. Crea tu primer hábito y empieza a registrar tus días
              para ver aquí tu cumplimiento y tu evolución.
            </p>
            <Button className="mt-6" onClick={() => onNavigate('habits')}>
              <Plus aria-hidden="true" className="size-4" strokeWidth={2.5} />
              Ir a mis hábitos
            </Button>
          </div>
        </section>
      ) : (
        <>
          <section
            aria-label="Selector de periodo"
            className="flex flex-col gap-3 rounded-[24px] border border-line bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-5"
          >
            <div className="flex items-center gap-2 sm:gap-3">
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label={previousLabel}
                onClick={handlePrevious}
              >
                <ChevronLeft aria-hidden="true" className="size-4" />
              </Button>
              <div className="min-w-0 flex-1 px-1 text-center sm:px-2">
                <p className="flex items-center justify-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-faint">
                  <CalendarDays aria-hidden="true" className="size-3.5" />
                  {periodType === 'week' ? 'Semana seleccionada' : 'Mes seleccionado'}
                </p>
                <h2 className="mt-0.5 text-base font-bold tracking-tight text-ink sm:text-lg">
                  {period.label}
                </h2>
              </div>
              <Button
                variant="secondary"
                size="icon-sm"
                aria-label={nextLabel}
                onClick={handleNext}
                disabled={!canGoNext}
              >
                <ChevronRight aria-hidden="true" className="size-4" />
              </Button>
            </div>

            {isCurrent ? (
              <span className="inline-flex w-fit shrink-0 items-center gap-1.5 self-center rounded-full bg-accent-soft px-3 py-1 text-xs font-bold text-accent-strong ring-1 ring-accent-line sm:self-auto">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
                Periodo actual
              </span>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                className="w-fit shrink-0 self-center sm:self-auto"
                onClick={handleCurrent}
              >
                Volver al periodo actual
              </Button>
            )}
          </section>

          <section
            aria-label="Resumen de estadísticas"
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <article className="rounded-[24px] border border-line bg-surface p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                  <BarChart3 aria-hidden="true" className="size-5" />
                </span>
                <h2 className="text-sm font-bold text-ink">Cumplimiento</h2>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">
                {formatRatePercent(stats.totals.rate)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {stats.hasData
                  ? `${stats.totals.completed} de ${stats.totals.expected} completados`
                  : 'Sin datos en este periodo'}
              </p>
              <div
                role="progressbar"
                aria-label="Cumplimiento del periodo"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={stats.totals.rate === null ? 0 : Math.round(stats.totals.rate * 100)}
                className="mt-3 h-2 overflow-hidden rounded-full bg-surface-strong"
              >
                <div
                  className="h-full rounded-full bg-accent"
                  style={{
                    width: `${stats.totals.rate === null ? 0 : Math.round(stats.totals.rate * 100)}%`,
                  }}
                />
              </div>
            </article>

            <article className="rounded-[24px] border border-line bg-surface p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span
                  className={cn(
                    'flex size-10 shrink-0 items-center justify-center rounded-2xl',
                    stats.comparison.trend === 'up'
                      ? 'bg-success-soft text-success'
                      : stats.comparison.trend === 'down'
                        ? 'bg-danger-soft text-danger'
                        : 'bg-surface-strong text-ink-muted',
                  )}
                >
                  {stats.comparison.trend === 'up' ? (
                    <TrendingUp aria-hidden="true" className="size-5" />
                  ) : stats.comparison.trend === 'down' ? (
                    <TrendingDown aria-hidden="true" className="size-5" />
                  ) : (
                    <Minus aria-hidden="true" className="size-5" />
                  )}
                </span>
                <h2 className="text-sm font-bold text-ink">Comparación</h2>
              </div>
              <p
                className={cn(
                  'mt-3 text-3xl font-extrabold tracking-tight',
                  delta === null
                    ? 'text-ink-muted'
                    : delta > 0
                      ? 'text-success-strong'
                      : delta < 0
                        ? 'text-danger-strong'
                        : 'text-ink',
                )}
              >
                {delta === null ? '—' : formatRateDelta(delta)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {getComparisonLabel(periodType)}
                {stats.comparison.rateDeltaPoints !== null
                  ? ` · ${formatCompletedDelta(stats.comparison.completedDelta)}`
                  : ' · sin datos comparables'}
              </p>
            </article>

            <article className="rounded-[24px] border border-line bg-surface p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success">
                  <Activity aria-hidden="true" className="size-5" />
                </span>
                <h2 className="text-sm font-bold text-ink">Actividad</h2>
              </div>
              <p className="mt-3 text-3xl font-extrabold tracking-tight text-ink">
                {stats.totals.habitCount}
                <span className="ml-1.5 text-sm font-semibold text-ink-muted">
                  {stats.totals.habitCount === 1 ? 'hábito' : 'hábitos'}
                </span>
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {stats.hasData
                  ? `${stats.totals.missed} sin completar · ${stats.totals.relapses} ${
                      stats.totals.relapses === 1 ? 'recaída' : 'recaídas'
                    }`
                  : 'Sin actividad registrada'}
              </p>
            </article>
          </section>

          {!stats.hasData ? (
            <section
              aria-label="Periodo sin datos"
              className="flex flex-col items-center rounded-[28px] border border-dashed border-line-strong bg-surface px-6 py-10 text-center shadow-card"
            >
              <span className="flex size-12 items-center justify-center rounded-2xl bg-surface-muted text-ink-faint ring-1 ring-line">
                <CalendarDays aria-hidden="true" className="size-6" />
              </span>
              <h2 className="mt-4 text-lg font-bold tracking-tight text-ink">
                Sin datos en este periodo
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-ink-muted">
                No hubo hábitos activos ni registros en estas fechas. Puedes elegir otro periodo
                en el gráfico o volver al periodo actual.
              </p>
              {!isCurrent ? (
                <Button className="mt-5" onClick={handleCurrent}>
                  Volver al periodo actual
                </Button>
              ) : null}
            </section>
          ) : null}

          <EvolutionChart
            key={`${periodType}-${period.startKey}`}
            points={evolution}
            selectedStartKey={period.startKey}
            onSelectPeriod={handleSelectPeriod}
          />

          {stats.hasData ? (
            <>
              <HabitRanking habits={habits} ranking={stats.ranking} />
              <HabitStatsList
                habits={habits}
                byHabit={stats.byHabit}
                previousByHabit={stats.previousByHabit}
                periodType={periodType}
              />
            </>
          ) : null}

          <p className="flex items-start gap-2 rounded-2xl border border-line bg-surface-muted/60 px-4 py-3 text-xs leading-relaxed text-ink-muted">
            <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-accent" />
            <span>
              El porcentaje compara los registros completados con los días u objetivos esperados
              hasta hoy. El día de hoy pendiente no resta, los hábitos de días concretos solo
              cuentan sus días y los de veces por semana prorratean su objetivo. Las recaídas
              cuentan como oportunidad no completada.
            </span>
          </p>
        </>
      )}
    </div>
  );
}
