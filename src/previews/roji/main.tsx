import { createRoot } from 'react-dom/client';
import { ExperienceProvider } from '../../experience/ExperienceContext';
import { RojiPreview } from './RojiPreview';

createRoot(document.getElementById('roji-root')!).render(
  <ExperienceProvider><RojiPreview /></ExperienceProvider>
);
