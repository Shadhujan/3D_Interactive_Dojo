import { createRoot } from 'react-dom/client';
import { ExperienceProvider } from '../../experience/ExperienceContext';
import { FidelityPreview } from './FidelityPreview';

createRoot(document.getElementById('roji-root')!).render(
  <ExperienceProvider><FidelityPreview /></ExperienceProvider>
);
