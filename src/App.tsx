import { ExperienceProvider } from './experience/ExperienceContext';
import { DojoExperience } from './components/DojoExperience';
import { UserInterface } from './components/UserInterface';

export default function App() {
  return (
    <ExperienceProvider>
      <main className="experience">
        <DojoExperience />
        <UserInterface />
      </main>
    </ExperienceProvider>
  );
}
