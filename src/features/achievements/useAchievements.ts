import { useContext } from 'react';
import { AchievementsContext } from './achievementsContext';

export function useAchievements() {
  const context = useContext(AchievementsContext);
  if (!context) {
    throw new Error('useAchievements debe usarse dentro de <AchievementsProvider>.');
  }
  return context;
}
