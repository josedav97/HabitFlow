import {
  ArrowRight,
  BarChart3,
  Minus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useHabits } from '@/features/habits/useHabits';
import { useToday } from '@/features/habits/useToday';
import {
  formatRateDelta,
  formatRatePercent,
  getComparisonLabel,
  getPeriodStatistics,
} from '../statisticsLogic';

export interface StatisticsSummaryCardProps {
  onOpenStatistics: () => void;
}

/** Resumen semanal de cumplimiento para el panel principal. */
export function StatisticsSummaryCard({ onOpenStatistics }: StatisticsSummaryCardProps) {
  const { habits, entries, status, error, reload } = useHabits();
  const today = useToday();

  const stats = getPeriodStatistics(habits, entries, 'week', today, today);
  const delta = stats.comparison.rateDeltaPoints;

  return (
    <section
      aria-labelledby="statistics-summary-title"
      className="rounded-[28px] border border-line bg-surface p-6 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
            <BarChart3 aria-hidden="true" className="size-5" />
          </span>
          <div>
            <h2 id="statistics-summary-title" className="text-base font-bold text-ink">
              Estadísticas de la semana
            </h2>
            <p className="text-xs leading-relaxed text-ink-muted">
              Cumplimiento real y comparación con la semana anterior.
            </p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={onOpenStatistics}>
          Ver estadísticas
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </div>

      {status === 'loading' ? (
        <div
          aria-busy="true"
          aria-label="Cargando estadísticas"
          className="mt-5 grid grid-cols-3 gap-3"
        >
          <div className="h-20 animate-pulse rounded-2xl bg-surface-muted" />
          <div className="h-20 animate-pulse rounded-2xl bg-surface-muted" />
          <div className="h-20 animate-pulse rounded-2xl bg-surface-muted" />
        </div>
      ) : status === 'error' ? (
        <div className="mt-5 flex flex-col items-start gap-3 rounded-2xl bg-danger-soft px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-danger-strong">
            {error ?? 'No se pudieron cargar tus estadísticas.'}
          </p>
          <Button variant="secondary" size="sm" onClick={reload}>
            <RefreshCw aria-hidden="true" className="size-4" />
            Reintentar
          </Button>
        </div>
      ) : habits.length === 0 ? (
        <p className="mt-5 rounded-2xl border border-dashed border-line-strong bg-surface-muted/60 px-4 py-5 text-center text-sm leading-relaxed text-ink-muted">
          Crea tu primer hábito para empezar a medir tu porcentaje de cumplimiento semanal.
        </p>
      ) : (
        <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
          <div className="min-w-0 rounded-2xl bg-surface-muted px-3 py-3 ring-1 ring-line">
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">
              Cumplimiento
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
              {formatRatePercent(stats.totals.rate)}
            </p>
            <p className="truncate text-[11px] text-ink-muted">{stats.period.label}</p>
          </div>
          <div className="min-w-0 rounded-2xl bg-surface-muted px-3 py-3 ring-1 ring-line">
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">
              Completados
            </p>
            <p className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
              {stats.totals.completed}
              <span className="ml-1 text-xs font-semibold text-ink-muted">
                / {stats.totals.expected}
              </span>
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              {stats.totals.habitCount}{' '}
              {stats.totals.habitCount === 1 ? 'hábito con datos' : 'hábitos con datos'}
            </p>
          </div>
          <div className="min-w-0 rounded-2xl bg-surface-muted px-3 py-3 ring-1 ring-line">
            <p className="text-[10px] font-bold uppercase tracking-wide text-ink-faint">
              Comparación
            </p>
            <p className="mt-1 flex items-center gap-1 text-2xl font-extrabold tracking-tight text-ink">
              {delta !== null && delta > 0 ? (
                <TrendingUp aria-hidden="true" className="size-5 text-success" />
              ) : delta !== null && delta < 0 ? (
                <TrendingDown aria-hidden="true" className="size-5 text-danger" />
              ) : delta === 0 ? (
                <Minus aria-hidden="true" className="size-5 text-ink-muted" />
              ) : null}
              <span className={delta === null ? 'text-ink-muted' : undefined}>
                {delta === null ? '—' : formatRateDelta(delta)}
              </span>
            </p>
            <p className="truncate text-[11px] text-ink-muted">
              {getComparisonLabel('week')}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
