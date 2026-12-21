import { useContext } from 'react';
import { ProfilesContext } from './profilesContext';

export function useProfiles() {
  const context = useContext(ProfilesContext);
  if (!context) {
    throw new Error('useProfiles debe usarse dentro de <ProfilesProvider>.');
  }
  return context;
}
