import { createContext, useContext } from 'react';
import type { ExperienceState } from './ExperienceContext';

export const ExperienceContext = createContext<ExperienceState | null>(null);

export function useExperience() {
  const context = useContext(ExperienceContext);
  if (!context) throw new Error('ExperienceProvider is required.');
  return context;
}
