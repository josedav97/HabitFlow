import { ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/core/utils/cn';
import {
  formatRatePercent,
  type EvolutionPoint,
  type StatisticsPeriod,
} from '../statisticsLogic';

export interface EvolutionChartProps {
  points: readonly EvolutionPoint[];
  selectedStartKey: string;
  onSelectPeriod: (period: StatisticsPeriod) => void;
}

function getPointLabel(point: EvolutionPoint): string {
  const rateLabel =
    point.rate === null
      ? 'sin datos'
      : `${formatRatePercent(point.rate)} de cumplimiento, ${point.completed} de ${point.expected} completados`;
  return `${point.period.label}: ${rateLabel}${point.isCurrent ? ', periodo actual' : ''}`;
}

/** Gráfico de barras interactivo con la evolución del cumplimiento. */
export function EvolutionChart({
  points,
  selectedStartKey,
  onSelectPeriod,
}: EvolutionChartProps) {
  const lastIndex = Math.max(0, points.length - 1);
  const [activeIndex, setActiveIndex] = useState(lastIndex);
  const safeIndex = Math.min(activeIndex, lastIndex);
  const activePoint = points[safeIndex];

  if (!activePoint) return null;

  const activeIsSelected = activePoint.period.startKey === selectedStartKey;

  return (
    <section
      aria-labelledby="evolution-title"
      className="rounded-[28px] border border-line bg-surface p-5 shadow-card sm:p-6"
    >
      <div>
        <h2 id="evolution-title" className="text-lg font-bold tracking-tight text-ink">
          Evolución histórica
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-ink-muted">
          Cumplimiento de los últimos periodos. Pasa el cursor, enfoca o pulsa una barra para ver
          su detalle y cambiar de periodo.
        </p>
      </div>

      <div className="mt-5 rounded-2xl bg-surface-muted/60 p-3 ring-1 ring-line sm:p-4">
        <div className="flex gap-2 sm:gap-4">
          <div
            aria-hidden="true"
            className="flex h-44 shrink-0 flex-col justify-between pb-7 text-right text-[10px] font-semibold text-ink-faint sm:h-52"
          >
            <span>100 %</span>
            <span>50 %</span>
            <span>0 %</span>
          </div>

          <div className="min-w-0 flex-1">
            <div
              role="group"
              aria-label="Gráfico de evolución"
              className="relative flex h-44 items-end gap-1.5 border-b border-line-strong sm:h-52 sm:gap-3"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-line-subtle"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-line-subtle"
              />

              {points.map((point, index) => {
                const isSelected = point.period.startKey === selectedStartKey;
                const isActive = index === safeIndex;
                const height =
                  point.rate === null
                    ? '0%'
                    : `${Math.max(point.rate * 100, point.rate > 0 ? 4 : 0)}%`;

                return (
                  <button
                    key={point.period.startKey}
                    type="button"
                    aria-label={getPointLabel(point)}
                    aria-pressed={isSelected}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => {
                      setActiveIndex(index);
                      onSelectPeriod(point.period);
                    }}
                    className="group relative flex h-full min-w-0 flex-1 items-end justify-center rounded-t-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        'pointer-events-none absolute inset-x-0 bottom-0 top-0 rounded-t-lg transition-colors',
                        isActive && 'bg-accent-soft/60',
                      )}
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        'relative w-full max-w-10 rounded-t-md transition-all duration-300',
                        point.rate === null
                          ? 'bg-surface-strong'
                          : isSelected
                            ? 'bg-accent shadow-sm shadow-accent/30'
                            : isActive
                              ? 'bg-accent/65'
                              : 'bg-accent/35',
                      )}
                      style={{ height }}
                    />
                  </button>
                );
              })}
            </div>

            <div aria-hidden="true" className="mt-2 flex gap-1.5 sm:gap-3">
              {points.map((point) => {
                const isSelected = point.period.startKey === selectedStartKey;
                return (
                  <span
                    key={point.period.startKey}
                    className={cn(
                      'min-w-0 flex-1 truncate text-center text-[10px] font-semibold leading-tight',
                      isSelected ? 'text-accent-strong' : 'text-ink-faint',
                    )}
                  >
                    {point.period.chartLabel}
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div
        aria-live="polite"
        className="mt-4 flex flex-col gap-3 rounded-2xl border border-line bg-surface-muted/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-faint">
            {activePoint.period.label}
            {activePoint.isCurrent ? ' · Periodo actual' : ''}
          </p>
          <p className="mt-1 text-sm font-semibold text-ink">
            {activePoint.rate === null ? (
              'Sin datos en este periodo'
            ) : (
              <>
                {formatRatePercent(activePoint.rate)} de cumplimiento
                <span className="font-normal text-ink-muted">
                  {' '}
                  · {activePoint.completed} de {activePoint.expected} completados
                </span>
              </>
            )}
          </p>
          {activePoint.relapses > 0 ? (
            <p className="mt-0.5 text-xs font-medium text-danger-strong">
              {activePoint.relapses}{' '}
              {activePoint.relapses === 1 ? 'recaída registrada' : 'recaídas registradas'}
            </p>
          ) : null}
        </div>

        {activeIsSelected ? (
          <span className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-bold text-accent-strong ring-1 ring-accent-line">
            Periodo seleccionado
          </span>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            className="w-fit shrink-0"
            onClick={() => onSelectPeriod(activePoint.period)}
          >
            Ver este periodo
            <ChevronRight aria-hidden="true" className="size-4" />
          </Button>
        )}
      </div>
    </section>
  );
}
