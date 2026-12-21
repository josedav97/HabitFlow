import { useEffect, useState } from 'react';
import { toDateKey } from '@/core/utils/date';

/**
 * Devuelve la fecha local de hoy (`YYYY-MM-DD`) y se actualiza sola al pasar
 * la medianoche, para que el panel del día no se quede con el día anterior.
 */
export function useToday(): string {
  const [today, setToday] = useState(() => toDateKey(new Date()));

  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      2,
    );
    const delay = Math.max(1000, nextMidnight.getTime() - now.getTime());
    const timer = window.setTimeout(() => {
      setToday(toDateKey(new Date()));
    }, delay);
    return () => window.clearTimeout(timer);
  }, [today]);

  return today;
}
