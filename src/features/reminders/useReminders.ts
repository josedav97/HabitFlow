import { useContext } from 'react';
import { RemindersContext } from './remindersContext';

export function useReminders() {
  const context = useContext(RemindersContext);
  if (!context) {
    throw new Error('useReminders debe usarse dentro de RemindersProvider.');
  }
  return context;
}
